export type SuiNetwork = "mainnet" | "testnet";

export type RiskLevel = "Low" | "Medium" | "High" | "Critical";

export type FlagCategory =
  | "admin_cap"
  | "upgrade_cap"
  | "mint_burn_freeze"
  | "shared_object_mutation"
  | "treasury_transfer";

export interface RiskFlag {
  id: string;
  category: FlagCategory;
  title: string;
  severity: RiskLevel;
  location: string;
  detail: string;
  evidence: string;
}

export interface ModuleSummary {
  name: string;
  structCount: number;
  exposedFunctionCount: number;
  entryFunctionCount: number;
  structs: string[];
  entryFunctions: string[];
}

export interface AnalysisResult {
  packageId: string;
  network: SuiNetwork;
  riskLevel: RiskLevel;
  score: number;
  flags: RiskFlag[];
  modules: ModuleSummary[];
  totalStructs: number;
  totalFunctions: number;
  totalEntryFunctions: number;
  latencyMs: number;
  scannedAt: string;
  rawAbiPreview: Record<string, unknown>;
}

export interface AiSummaryResult {
  summary: string;
  source: "gemini-live" | "deterministic-fallback";
  model?: string;
  note?: string;
}
