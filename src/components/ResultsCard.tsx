import { useState } from "react";
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  Info,
  ShieldCheck,
  Sparkles
} from "lucide-react";
import { getExplorerUrl } from "../lib/sui";
import { formatReportMarkdown } from "../lib/report";
import type { AiSummaryResult, AnalysisResult, RiskLevel } from "../lib/types";
import { RiskBadge } from "./RiskBadge";

interface ResultsCardProps {
  result: AnalysisResult;
  aiSummary: AiSummaryResult | null;
  aiLoading: boolean;
  aiLatencyMs?: number | null;
}

const SCORE_BAR_CLASS: Record<RiskLevel, string> = {
  Low: "bg-emerald-400",
  Medium: "bg-amber-400",
  High: "bg-orange-400",
  Critical: "bg-rose-500"
};

export function ResultsCard({ result, aiSummary, aiLoading, aiLatencyMs }: ResultsCardProps) {
  const [copied, setCopied] = useState(false);
  const [showRaw, setShowRaw] = useState(false);

  const handleCopy = async () => {
    const report = formatReportMarkdown(result, aiSummary);
    await navigator.clipboard.writeText(report);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const isLiveAi = aiSummary?.source === "gemini-live";
  const modelLabel = aiSummary?.model || "gemini-3.5-flash-lite";
  const topFindings = result.flags.slice(0, 4);
  const scorePct = Math.max(4, Math.min(100, result.score));

  return (
    <section
      id="results"
      aria-live="polite"
      className="results-panel mt-8 w-full scroll-mt-24 rounded-3xl p-6 text-left shadow-2xl sm:p-8"
    >
      {/* Hero Results Header: Score + Badge + Primary Copy CTA */}
      <div className="flex flex-col justify-between gap-6 border-b border-white/10 pb-6 lg:flex-row lg:items-center">
        <div className="min-w-0 flex-1">
          <div className="mono-label mb-2 flex flex-wrap items-center gap-2 text-[11px] uppercase text-slate-300">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-400" />
            <span>Live from Sui {result.network} fullnode</span>
            <span className="text-white/25">/</span>
            <span>{result.latencyMs} ms</span>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-baseline gap-1.5">
              <span className="serif-display text-5xl leading-none text-white sm:text-6xl">
                {result.score}
              </span>
              <span className="mono-label text-xs text-slate-400">/100</span>
            </div>
            <RiskBadge level={result.riskLevel} size="lg" />
          </div>

          <div className="mt-3 h-2 w-full max-w-xs overflow-hidden rounded-full bg-white/10">
            <div
              className={`h-full rounded-full transition-all duration-500 ${SCORE_BAR_CLASS[result.riskLevel]}`}
              style={{ width: `${scorePct}%` }}
            />
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <a
              href={getExplorerUrl(result.packageId, result.network)}
              target="_blank"
              rel="noreferrer"
              className="mono-label inline-flex max-w-full items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3 py-1 text-[11px] text-slate-200 transition hover:border-white/35 hover:text-white"
            >
              <span className="max-w-[220px] truncate sm:max-w-xs">{result.packageId}</span>
              <ExternalLink className="h-3 w-3 shrink-0" />
              <span className="hidden text-slate-400 sm:inline">Explorer</span>
            </a>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-xs font-semibold text-slate-950 shadow-lg transition hover:bg-slate-200"
          >
            {copied ? (
              <Check className="h-4 w-4 text-emerald-600" />
            ) : (
              <Copy className="h-4 w-4" />
            )}
            {copied ? "Copied Markdown Report" : "Copy Markdown Report"}
          </button>
        </div>
      </div>

      {/* Key Findings Snapshot (Directly Under Hero) */}
      <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5">
        <p className="mono-label mb-3 text-[11px] uppercase text-slate-300">
          Key Findings ({result.flags.length})
        </p>
        {topFindings.length === 0 ? (
          <p className="flex items-center gap-2 text-sm text-emerald-200">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
            No privileged capability, upgrade, mint/burn/freeze, or unguarded withdraw signatures detected.
          </p>
        ) : (
          <ul className="space-y-2">
            {topFindings.map((flag) => (
              <li
                key={`key-${flag.id}`}
                className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-100 sm:text-sm"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${SCORE_BAR_CLASS[flag.severity]}`} />
                  <span className="font-medium text-white">{flag.title}</span>
                  <code className="mono-label truncate rounded bg-white/10 px-1.5 py-0.5 text-[11px] text-rose-200">
                    {flag.location}
                  </code>
                </span>
                <RiskBadge level={flag.severity} />
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Metrics Strip */}
      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Modules", value: result.modules.length },
          { label: "Structs", value: result.totalStructs },
          { label: "Exposed Fns", value: result.totalFunctions },
          { label: "Risk Flags", value: result.flags.length }
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3"
          >
            <p className="mono-label text-[10px] uppercase text-slate-400">{item.label}</p>
            <p className="serif-display mt-1 text-2xl text-white">{item.value}</p>
          </div>
        ))}
      </div>

      {/* Plain-English Security Summary with Unmistakable Live / Fallback Label */}
      <div className="mt-6 rounded-2xl border border-white/15 bg-gradient-to-br from-indigoDeep/40 via-slate-900/70 to-crimson/20 p-5 sm:p-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-rose-300" />
            <span className="mono-label text-xs uppercase text-slate-200">
              Plain-English Security Summary
            </span>
          </div>
          <span
            className={`mono-label inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] ${
              aiLoading
                ? "border-white/15 bg-black/30 text-slate-300"
                : isLiveAi
                  ? "border-emerald-400/35 bg-emerald-500/15 text-emerald-200"
                  : "border-amber-400/35 bg-amber-500/15 text-amber-200"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                aiLoading
                  ? "animate-pulse bg-slate-300"
                  : isLiveAi
                    ? "bg-emerald-400"
                    : "bg-amber-400"
              }`}
            />
            {aiLoading
              ? "Generating live summary..."
              : isLiveAi
                ? `Live analysis \u00B7 ${modelLabel}${aiLatencyMs ? ` \u00B7 ${aiLatencyMs} ms` : ""}`
                : "Static fallback"}
          </span>
        </div>

        {aiLoading ? (
          <div className="space-y-2.5">
            <div className="h-3.5 w-full animate-pulse rounded bg-white/10" />
            <div className="h-3.5 w-11/12 animate-pulse rounded bg-white/10" />
            <div className="h-3.5 w-4/5 animate-pulse rounded bg-white/10" />
          </div>
        ) : (
          <p className="text-sm leading-relaxed text-slate-100 sm:text-[15px]">
            {aiSummary?.summary}
          </p>
        )}

        {!aiLoading && aiSummary?.note && (
          <p className="mono-label mt-3 text-[11px] text-slate-400">{aiSummary.note}</p>
        )}
        {!aiLoading && (
          <p className="mono-label mt-3 text-[10px] text-slate-400">
            Scanned {new Date(result.scannedAt).toLocaleString()} &middot; Sui {result.network} RPC
            ({result.latencyMs} ms) &middot;{" "}
            {isLiveAi ? `Gemini live (${modelLabel})` : "deterministic rule summary"}.
          </p>
        )}
      </div>

      {/* Compact Scope & Honesty Strip */}
      <div className="mt-4 grid gap-3 rounded-2xl border border-white/10 bg-white/[0.02] p-4 text-xs sm:grid-cols-2">
        <div className="flex items-start gap-2">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
          <div>
            <p className="mono-label text-[10px] uppercase text-emerald-300">Covers</p>
            <p className="mt-0.5 text-slate-300">
              AdminCap, UpgradeCap, mint/burn/freeze authorities, mutable shared objects, and exposed withdraw/transfer paths.
            </p>
          </div>
        </div>
        <div className="flex items-start gap-2">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
          <div>
            <p className="mono-label text-[10px] uppercase text-slate-400">Does not cover</p>
            <p className="mt-0.5 text-slate-400">
              Full bytecode semantics, runtime exploit simulation, economic attacks, or off-chain multisig custody status.
            </p>
          </div>
        </div>
      </div>

      {/* Detailed Risk Flags with Explicit Detection Basis */}
      <div className="mt-7">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="mono-label text-xs uppercase text-slate-300">
            Detected Risk Flags ({result.flags.length})
          </h3>
        </div>

        {result.flags.length === 0 ? (
          <div className="flex items-start gap-3 rounded-2xl border border-emerald-400/25 bg-emerald-500/10 p-4">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-300" />
            <div>
              <p className="text-sm font-medium text-emerald-100">
                No obvious privileged or unrestricted patterns found
              </p>
              <p className="mt-1 text-xs leading-relaxed text-emerald-200/80">
                Exposed Move ABI interfaces did not match AdminCap, UpgradeCap, mint/burn/freeze,
                unguarded mutable object, or treasury withdrawal rules. Always verify source code
                and runtime logic before sending funds.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {result.flags.map((flag) => (
              <div
                key={flag.id}
                className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 transition hover:border-white/20"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <AlertTriangle className="h-4 w-4 shrink-0 text-amber-300" />
                    <span className="text-sm font-medium text-white">{flag.title}</span>
                  </div>
                  <RiskBadge level={flag.severity} />
                </div>
                <p className="mono-label mt-2 text-xs text-rose-200/90">
                  {flag.location} <span className="text-white/30">&middot;</span>{" "}
                  <span className="text-slate-400">Detection basis:</span> {flag.evidence}
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300 sm:text-[13px]">
                  {flag.detail}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Collapsible Raw Module ABI Inspector */}
      <div className="mt-6 border-t border-white/10 pt-5">
        <button
          type="button"
          onClick={() => setShowRaw((prev) => !prev)}
          className="mono-label inline-flex items-center gap-2 text-xs text-slate-300 transition hover:text-white"
        >
          {showRaw ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          {showRaw ? "Hide raw Move module ABI" : "Inspect raw Move module ABI (first 6 modules)"}
        </button>

        {showRaw && (
          <pre className="mono-label mt-3 max-h-72 overflow-auto rounded-2xl border border-white/10 bg-black/50 p-4 text-[11px] leading-relaxed text-emerald-100/90">
            {JSON.stringify(result.rawAbiPreview, null, 2)}
          </pre>
        )}
      </div>

      {/* Trust Footer Line */}
      <p className="mono-label mt-5 border-t border-white/10 pt-4 text-[10px] text-slate-400">
        MIT open analyzer &middot; Server-side Gemini only &middot; No wallet or user data stored
      </p>
    </section>
  );
}
