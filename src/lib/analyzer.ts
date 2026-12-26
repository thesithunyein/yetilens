import type { SuiMoveNormalizedModules, SuiMoveNormalizedType } from "@mysten/sui/client";
import type { AnalysisResult, ModuleSummary, RiskFlag, RiskLevel, SuiNetwork } from "./types";

const ADMIN_REGEX = /(admin|owner|operator|governor|manager|auth|controller|role|super|guardian)cap$/i;
const UPGRADE_REGEX = /upgrade(cap|ticket|receipt)?/i;
const MINT_BURN_FREEZE_REGEX = /(mint|burn|freeze|pause|blacklist|deny_list|treasurycap|supply|confiscat)/i;
const TREASURY_REGEX = /(withdraw|drain|sweep|rescue|collect_fee|take_fee|emergency_withdraw|public_transfer|transfer_all)/i;

const SYSTEM_MUT_EXCLUSIONS = new Set(["TxContext", "Coin", "Balance", "Clock", "Random", "UID"]);

function extractStructName(type: SuiMoveNormalizedType): string | null {
  if (typeof type === "string") return null;
  if ("Reference" in type) return extractStructName(type.Reference);
  if ("MutableReference" in type) return extractStructName(type.MutableReference);
  if ("Vector" in type) return extractStructName(type.Vector);
  if ("Struct" in type) return type.Struct.name;
  return null;
}

function isMutableReference(type: SuiMoveNormalizedType): boolean {
  return typeof type === "object" && type !== null && "MutableReference" in type;
}

function scoreSeverity(severity: RiskLevel): number {
  switch (severity) {
    case "Critical":
      return 35;
    case "High":
      return 22;
    case "Medium":
      return 12;
    case "Low":
      return 5;
  }
}

function computeRiskLevel(score: number, flags: RiskFlag[]): RiskLevel {
  const hasCritical = flags.some((f) => f.severity === "Critical");
  const hasHigh = flags.some((f) => f.severity === "High");

  if (score >= 70 || (hasCritical && flags.length >= 2)) return "Critical";
  if (score >= 42 || hasCritical || flags.filter((f) => f.severity === "High").length >= 2) {
    return "High";
  }
  if (score >= 16 || hasHigh || flags.length >= 2) return "Medium";
  return "Low";
}

export function analyzeMoveModules(
  packageId: string,
  network: SuiNetwork,
  modules: SuiMoveNormalizedModules,
  latencyMs: number
): AnalysisResult {
  const flags: RiskFlag[] = [];
  const moduleSummaries: ModuleSummary[] = [];
  const seenKeys = new Set<string>();

  let totalStructs = 0;
  let totalFunctions = 0;
  let totalEntryFunctions = 0;

  const pushFlag = (flag: Omit<RiskFlag, "id">) => {
    const dedupeKey = `${flag.category}:${flag.location}:${flag.title}`;
    if (seenKeys.has(dedupeKey)) return;
    seenKeys.add(dedupeKey);
    flags.push({ ...flag, id: `flag-${flags.length + 1}` });
  };

  for (const [moduleName, mod] of Object.entries(modules)) {
    const structNames = Object.keys(mod.structs ?? {});
    const exposedFns = Object.entries(mod.exposedFunctions ?? {});
    const entryFns = exposedFns.filter(([, fn]) => fn.isEntry || fn.visibility === "Public");

    totalStructs += structNames.length;
    totalFunctions += exposedFns.length;
    totalEntryFunctions += entryFns.length;

    const keyStructs = new Set(
      Object.entries(mod.structs ?? {})
        .filter(([, st]) => st.abilities?.abilities?.includes("Key"))
        .map(([name]) => name)
    );

    moduleSummaries.push({
      name: moduleName,
      structCount: structNames.length,
      exposedFunctionCount: exposedFns.length,
      entryFunctionCount: entryFns.length,
      structs: structNames.slice(0, 12),
      entryFunctions: entryFns.map(([name]) => name).slice(0, 12)
    });

    // 1. Struct-level checks: AdminCap, UpgradeCap, TreasuryCap/Freeze state
    for (const [structName] of Object.entries(mod.structs ?? {})) {
      const location = `${moduleName}::${structName}`;
      if (ADMIN_REGEX.test(structName) && !UPGRADE_REGEX.test(structName)) {
        pushFlag({
          category: "admin_cap",
          title: "Admin capability detected",
          severity: "High",
          location,
          detail:
            "Defines a privileged capability object that can gate critical configuration or administrative actions.",
          evidence: `struct ${structName}`
        });
      }

      if (UPGRADE_REGEX.test(structName)) {
        pushFlag({
          category: "upgrade_cap",
          title: "Upgrade authority detected",
          severity: "High",
          location,
          detail:
            "Package exposes or handles upgrade capability structures, which can allow bytecode changes if held by a single key.",
          evidence: `struct ${structName}`
        });
      }

      if (/treasurycap|denylist|freeze|mintcap|burncap/i.test(structName)) {
        pushFlag({
          category: "mint_burn_freeze",
          title: "Mint, burn, or freeze capability",
          severity: "High",
          location,
          detail:
            "Contains a supply or account-restriction capability that could mint new units, burn balances, or block user access.",
          evidence: `struct ${structName}`
        });
      }
    }

    // 2. Function-level checks
    for (const [fnName, fn] of exposedFns) {
      if (fn.visibility !== "Public" && !fn.isEntry) continue;
      const location = `${moduleName}::${fnName}`;
      const paramTypes = fn.parameters ?? [];

      // UpgradeCap parameter in exposed function
      const usesUpgradeCap = paramTypes.some((p) => {
        const s = extractStructName(p);
        return s ? UPGRADE_REGEX.test(s) : false;
      });
      if (usesUpgradeCap || (UPGRADE_REGEX.test(fnName) && /upgrade|migrate|set_version/i.test(fnName))) {
        pushFlag({
          category: "upgrade_cap",
          title: "Upgrade or migration entry point",
          severity: "High",
          location,
          detail:
            "Exposes an upgrade or migration pathway. Verify whether upgrade authority is burned or locked behind multisig/timelock.",
          evidence: `public fn ${fnName}(...)`
        });
      }

      // AdminCap usage in exposed function
      const adminParam = paramTypes
        .map((p) => extractStructName(p))
        .find((s) => s && ADMIN_REGEX.test(s) && !UPGRADE_REGEX.test(s));
      if (adminParam) {
        pushFlag({
          category: "admin_cap",
          title: "Privileged admin function",
          severity: "Medium",
          location,
          detail: `Requires ${adminParam} to execute. Centralizes control with whoever holds that capability.`,
          evidence: `${fnName}(${adminParam})`
        });
      }

      // Mint / Burn / Freeze authority
      if (MINT_BURN_FREEZE_REGEX.test(fnName)) {
        const severity: RiskLevel = /mint|freeze|blacklist|confiscat/i.test(fnName)
          ? "High"
          : "Medium";
        pushFlag({
          category: "mint_burn_freeze",
          title: "Supply or restriction function",
          severity,
          location,
          detail:
            "Callable function name indicates minting, burning, pausing, or account restriction authority.",
          evidence: `public fn ${fnName}(...)`
        });
      }

      // Public/entry functions mutating shared/key objects
      const mutableKeyParams = paramTypes
        .filter((p) => isMutableReference(p))
        .map((p) => extractStructName(p))
        .filter(
          (name): name is string =>
            Boolean(name) && keyStructs.has(name!) && !SYSTEM_MUT_EXCLUSIONS.has(name!)
        );

      if (mutableKeyParams.length > 0 && (fn.isEntry || fn.visibility === "Public")) {
        const hasCapGuard = Boolean(adminParam || usesUpgradeCap);
        pushFlag({
          category: "shared_object_mutation",
          title: hasCapGuard ? "Admin-gated object mutation" : "Public mutable object state",
          severity: hasCapGuard ? "Low" : "Medium",
          location,
          detail: hasCapGuard
            ? `Mutates ${mutableKeyParams.join(", ")} using a capability parameter.`
            : `Exposed function takes a mutable reference to ${mutableKeyParams.join(", ")} without an obvious capability parameter in its signature.`,
          evidence: `${fnName}(&mut ${mutableKeyParams[0]})`
        });
      }

      // Unrestricted transfer or treasury withdrawal
      if (TREASURY_REGEX.test(fnName)) {
        const hasCapGuard = Boolean(adminParam || usesUpgradeCap);
        pushFlag({
          category: "treasury_transfer",
          title: hasCapGuard
            ? "Privileged treasury withdrawal"
            : "Unrestricted transfer or withdraw name",
          severity: hasCapGuard ? "High" : "Critical",
          location,
          detail: hasCapGuard
            ? "Allows a capability holder to move funds or treasury assets out of the package."
            : "Exposes a withdraw, sweep, or transfer function without an explicit AdminCap or OwnerCap parameter in the signature.",
          evidence: `public fn ${fnName}(...)`
        });
      }
    }
  }

  // Cap flags for UI clarity while keeping highest-severity findings first
  const severityOrder: Record<RiskLevel, number> = {
    Critical: 0,
    High: 1,
    Medium: 2,
    Low: 3
  };
  flags.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);

  // Raw score capped at 100
  const rawScore = flags.reduce((acc, f) => acc + scoreSeverity(f.severity), 0);
  const score = Math.min(100, rawScore);
  const riskLevel = computeRiskLevel(score, flags);

  const previewEntries = Object.entries(modules).slice(0, 6);
  const rawAbiPreview: Record<string, unknown> = Object.fromEntries(
    previewEntries.map(([name, mod]) => [
      name,
      {
        structs: Object.keys(mod.structs ?? {}),
        exposedFunctions: Object.keys(mod.exposedFunctions ?? {})
      }
    ])
  );

  return {
    packageId,
    network,
    riskLevel,
    score,
    flags: flags.slice(0, 18),
    modules: moduleSummaries,
    totalStructs,
    totalFunctions,
    totalEntryFunctions,
    latencyMs,
    scannedAt: new Date().toISOString(),
    rawAbiPreview
  };
}

export function buildDeterministicSummary(result: AnalysisResult): string {
  const modCount = result.modules.length;
  const flagCount = result.flags.length;
  if (flagCount === 0) {
    return `YetiLens scanned ${modCount} Move module(s) for package ${result.packageId} on Sui ${result.network} and detected no obvious AdminCap, UpgradeCap, mint/burn/freeze, unguarded mutable object, or treasury withdrawal signatures. Because automated ABI analysis only inspects exposed module interfaces and not full runtime logic, you should still review source code and audits before depositing funds. Overall risk level: ${result.riskLevel}.`;
  }

  const topCategories = Array.from(new Set(result.flags.map((f) => f.title))).slice(0, 4);
  const hasCritical = result.flags.some((f) => f.severity === "Critical");
  const hasAdminOrUpgrade = result.flags.some(
    (f) => f.category === "admin_cap" || f.category === "upgrade_cap"
  );

  const sentence1 = `YetiLens scanned ${modCount} Move module(s) for package ${result.packageId} on Sui ${result.network} and flagged ${flagCount} notable interface pattern(s).`;
  const sentence2 = `The main findings include: ${topCategories.join(", ")}.`;
  const sentence3 = hasAdminOrUpgrade
    ? "Presence of privileged capabilities means the holder may be able to change rules, update package behavior, or alter sensitive state unless protected by multisig or timelocks."
    : "No explicit admin or upgrade capability structs were seen in the exposed ABI, though exposed mutable state functions can still change shared protocol state.";
  const sentence4 = hasCritical
    ? "At least one exposed transfer or withdrawal signature appears without an obvious capability guard in the parameter list, which warrants immediate manual inspection before interacting."
    : "Review each flagged function signature on an explorer to confirm whether permissions are enforced internally and whether critical capabilities have been burned or renounced.";
  const sentence5 = `Overall risk level: ${result.riskLevel}.`;

  return [sentence1, sentence2, sentence3, sentence4, sentence5].join(" ");
}
