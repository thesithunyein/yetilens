// Vercel Serverless Function: POST /api/analyze
// Calls Google Gemini API server-side so GEMINI_API_KEY is never exposed to browsers.

const ALLOWED_LEVELS = new Set(["Low", "Medium", "High", "Critical"]);

function buildFallbackSummary({ packageId, network, flags, modules, riskLevel }) {
  const safeLevel = ALLOWED_LEVELS.has(riskLevel) ? riskLevel : "Medium";
  const modCount = Array.isArray(modules) ? modules.length : 0;
  const flagCount = Array.isArray(flags) ? flags.length : 0;

  if (flagCount === 0) {
    return `YetiLens inspected ${modCount} Move module(s) for package ${packageId} on Sui ${network} and found no obvious AdminCap, UpgradeCap, mint/burn/freeze, unguarded shared mutation, or unrestricted withdrawal signatures. Automated ABI analysis checks public interfaces rather than full runtime bytecode semantics, so always verify audits and source code before committing funds. Overall risk level: ${safeLevel}.`;
  }

  const topNames = [...new Set(flags.map((f) => `${f.title} (${f.location})`))].slice(0, 4);
  return [
    `YetiLens inspected ${modCount} Move module(s) for package ${packageId} on Sui ${network} and detected ${flagCount} notable risk flag(s).`,
    `Key items include ${topNames.join(", ")}.`,
    `These patterns highlight where privileged capabilities, package upgrades, supply controls, or mutable state entry points could impact users if held by a single wallet or left unguarded.`,
    `Before interacting, verify on a Sui explorer whether sensitive capabilities are renounced, locked in a timelock, or managed by a trusted multisig.`,
    `Overall risk level: ${safeLevel}.`
  ].join(" ");
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed. Use POST." });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
    const { packageId, network = "mainnet", flags = [], modules = [], riskLevel = "Low" } = body;

    if (!packageId || typeof packageId !== "string") {
      return res.status(400).json({ error: "packageId is required." });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

    if (!apiKey) {
      return res.status(200).json({
        summary: buildFallbackSummary({ packageId, network, flags, modules, riskLevel }),
        source: "deterministic-fallback",
        note: "Static rule summary active."
      });
    }

    const formattedFlags =
      Array.isArray(flags) && flags.length > 0
        ? flags.map((f) => `- [${f.severity}] ${f.title} at ${f.location}: ${f.detail}`).join("\n")
        : "None detected";

    const formattedModules =
      Array.isArray(modules) && modules.length > 0
        ? modules.map((m) => (typeof m === "string" ? m : m.name)).join(", ")
        : "None";

    const prompt = [
      "You are a Sui Move security analyst.",
      "",
      `Package ID: ${packageId}`,
      `Detected Risk Flags:\n${formattedFlags}`,
      `Modules found: ${formattedModules}`,
      "",
      "Write a clear, plain-English security summary in 4-6 sentences.",
      "Explain the risks in simple language that normal users can understand.",
      "Do not invent risks that are not listed.",
      "End with the overall risk level: Low, Medium, High, or Critical."
    ].join("\n");

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.2,
          maxOutputTokens: 320
        }
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      return res.status(200).json({
        summary: buildFallbackSummary({ packageId, network, flags, modules, riskLevel }),
        source: "deterministic-fallback",
        note: `Gemini API returned ${response.status}; fell back to deterministic summary. ${errText.slice(0, 120)}`
      });
    }

    const data = await response.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();

    if (!text) {
      return res.status(200).json({
        summary: buildFallbackSummary({ packageId, network, flags, modules, riskLevel }),
        source: "deterministic-fallback",
        note: "Gemini returned an empty response; showing deterministic summary."
      });
    }

    return res.status(200).json({
      summary: text,
      source: "gemini-live",
      model
    });
  } catch (err) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : "Failed to analyze package."
    });
  }
}
