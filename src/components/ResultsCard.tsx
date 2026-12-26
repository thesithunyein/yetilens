import { useState } from "react";
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  ShieldCheck,
  Sparkles
} from "lucide-react";
import { getExplorerUrl } from "../lib/sui";
import { formatReportMarkdown } from "../lib/report";
import type { AiSummaryResult, AnalysisResult } from "../lib/types";
import { RiskBadge } from "./RiskBadge";

interface ResultsCardProps {
  result: AnalysisResult;
  aiSummary: AiSummaryResult | null;
  aiLoading: boolean;
}

export function ResultsCard({ result, aiSummary, aiLoading }: ResultsCardProps) {
  const [copied, setCopied] = useState(false);
  const [showRaw, setShowRaw] = useState(false);

  const handleCopy = async () => {
    const report = formatReportMarkdown(result, aiSummary);
    await navigator.clipboard.writeText(report);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <section
      aria-live="polite"
      className="results-panel mt-8 w-full rounded-3xl p-6 text-left shadow-2xl sm:p-8"
    >
      {/* Top Summary Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-start">
        <div className="min-w-0">
          <div className="mono-label mb-2 flex flex-wrap items-center gap-2 text-[11px] uppercase text-slate-300">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-400" />
            <span>Sui {result.network}</span>
            <span className="text-white/25">/</span>
            <span>{result.latencyMs} ms</span>
            <span className="text-white/25">/</span>
            <span>Score {result.score}/100</span>
          </div>
          <h2 className="serif-display text-2xl text-white sm:text-3xl">
            Package Risk Report
          </h2>
          <a
            href={getExplorerUrl(result.packageId, result.network)}
            target="_blank"
            rel="noreferrer"
            className="mono-label mt-2 inline-flex max-w-full items-center gap-1.5 break-all text-xs text-slate-300 transition hover:text-white"
          >
            <span className="truncate">{result.packageId}</span>
            <ExternalLink className="h-3.5 w-3.5 shrink-0" />
          </a>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-3">
          <RiskBadge level={result.riskLevel} size="lg" />
          <button
            type="button"
            onClick={handleCopy}
            className="mono-label inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-4 py-2 text-xs text-white transition hover:bg-white/15"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied" : "Copy Report"}
          </button>
        </div>
      </div>

      {/* Metrics Strip */}
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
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

      {/* Plain-English AI Safety Summary */}
      <div className="mt-6 rounded-2xl border border-white/15 bg-gradient-to-br from-indigoDeep/40 via-slate-900/70 to-crimson/20 p-5 sm:p-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-rose-300" />
            <span className="mono-label text-xs uppercase text-slate-200">
              Security Summary
            </span>
          </div>
          <span className="mono-label rounded-full border border-white/15 bg-black/30 px-2.5 py-0.5 text-[10px] text-slate-300">
            {aiLoading
              ? "Analyzing..."
              : aiSummary?.source === "gemini-live"
                ? "Live analysis"
                : "Static analysis"}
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
            Report generated {new Date(result.scannedAt).toLocaleString()} via live Sui{" "}
            {result.network} RPC +{" "}
            {aiSummary?.source === "gemini-live" ? "Gemini live analysis" : "static rule summary"}.
          </p>
        )}
      </div>

      {/* Risk Flags */}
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
                  {flag.location} <span className="text-white/30">·</span> {flag.evidence}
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
          <pre className="mono-label mt-3 max-h-72 overflow-auto rounded-2xl border border-white/10 bg-black/50 p-4 text-[11px] leading-relaxed text-slate-200">
            {JSON.stringify(result.rawAbiPreview, null, 2)}
          </pre>
        )}
      </div>
    </section>
  );
}
