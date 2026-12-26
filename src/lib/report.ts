import type { AiSummaryResult, AnalysisResult } from "./types";

export function formatReportMarkdown(
  result: AnalysisResult,
  aiSummary: AiSummaryResult | null
): string {
  const lines: string[] = [
    `# YetiLens Security Report`,
    ``,
    `- **Package ID:** \`${result.packageId}\``,
    `- **Network:** Sui ${result.network}`,
    `- **Risk Level:** **${result.riskLevel}** (Score: ${result.score}/100)`,
    `- **Modules:** ${result.modules.length} | **Structs:** ${result.totalStructs} | **Exposed Functions:** ${result.totalFunctions}`,
    `- **Scan Latency:** ${result.latencyMs} ms`,
    `- **Timestamp:** ${result.scannedAt}`,
    ``,
    `## Security Summary (${aiSummary?.source === "gemini-live" ? "Live analysis" : "Static analysis"})`,
    aiSummary?.summary ?? "Summary unavailable.",
    ``,
    `## Detected Risk Flags (${result.flags.length})`
  ];

  if (result.flags.length === 0) {
    lines.push("- No high-risk ABI patterns detected.");
  } else {
    for (const flag of result.flags) {
      lines.push(
        `- **[${flag.severity}] ${flag.title}** at \`${flag.location}\` (${flag.evidence}): ${flag.detail}`
      );
    }
  }

  lines.push(``, `---`, `Generated with YetiLens | Built for CLAY Hackathon III`);
  return lines.join("\n");
}
