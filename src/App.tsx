import { useRef, useState, type FormEvent } from "react";
import { AlertCircle, ArrowRight, Loader2, Search, Snowflake } from "lucide-react";
import { Navbar } from "./components/Navbar";
import { ResultsCard } from "./components/ResultsCard";
import { RiskScenarios } from "./components/RiskScenarios";
import { FaqSection } from "./components/FaqSection";
import { analyzeMoveModules, buildDeterministicSummary } from "./lib/analyzer";
import { fetchNormalizedModules } from "./lib/sui";
import type { AiSummaryResult, AnalysisResult, SuiNetwork } from "./lib/types";

const HERO_VIDEO_URL =
  "https://res.cloudinary.com/gaanqpbt/video/upload/v1794409104/Hero-Video-comp.mp4";

const SAMPLE_PACKAGES: Array<{ label: string; id: string; network: SuiNetwork }> = [
  { label: "LOFI Token (Mainnet)", id: "0xf22da9a24ad027cccb5f2d496cbe91de953d363513db08a3a734d361c7c17503", network: "mainnet" },
  { label: "Sui Framework (0x2)", id: "0x2", network: "mainnet" },
  { label: "Sui System (0x3)", id: "0x3", network: "mainnet" },
  {
    label: "Lofi Slide (Testnet)",
    id: "0x4a41b5bc80946af797f4d48642f4d3083865126f11c7c7cc12c1702495241db3",
    network: "testnet"
  }
];

const CHECK_CARDS = [
  { code: "2.1", title: "AdminCap", desc: "Owner & operator capability structs" },
  { code: "2.2", title: "UpgradeCap", desc: "Bytecode upgrade & migration paths" },
  { code: "2.3", title: "Mint & Burn", desc: "Supply authority & TreasuryCap checks" },
  { code: "2.4", title: "Freeze Rules", desc: "Pause, deny-list & account locks" },
  { code: "2.5", title: "Shared Mut", desc: "Public mutable object state entries" },
  { code: "2.6", title: "Treasury", desc: "Unguarded transfer & withdraw calls" }
];

const MARQUEE_ITEMS = [
  "AdminCap Detection",
  "UpgradeCap Custody",
  "TreasuryCap & Mint",
  "Freeze & Deny Lists",
  "Shared Object Mutation",
  "Withdraw Path Checks",
  "Live Sui Mainnet RPC",
  "Executive Risk Brief"
];

const TRUST_POINTS = [
  {
    n: "1.",
    title: "Zero wallet signing",
    desc: "YetiLens never asks for wallet connections, private keys, or transaction approvals. Every scan is strictly read-only."
  },
  {
    n: "2.",
    title: "Direct RPC inspection",
    desc: "Module interfaces are pulled live from official Sui Mainnet and Testnet full nodes with latency shown on every report."
  },
  {
    n: "3.",
    title: "Server-side keys only",
    desc: "Language analysis runs server-side through /api/analyze so credentials never reach the browser."
  },
  {
    n: "4.",
    title: "Transparent fallbacks",
    desc: "If live summarization is unavailable, YetiLens falls back transparently to its deterministic rule summary."
  }
];

export function App() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [network, setNetwork] = useState<SuiNetwork>("mainnet");
  const [packageId, setPackageId] = useState("");
  const [scanning, setScanning] = useState(false);
  const [scanStep, setScanStep] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [aiSummary, setAiSummary] = useState<AiSummaryResult | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiLatencyMs, setAiLatencyMs] = useState<number | null>(null);

  const focusScanner = () => {
    document.getElementById("scanner")?.scrollIntoView({ behavior: "smooth" });
    window.setTimeout(() => inputRef.current?.focus(), 250);
  };

  const runScan = async (targetId: string, targetNet: SuiNetwork) => {
    setError(null);
    setResult(null);
    setAiSummary(null);
    setAiLatencyMs(null);
    setScanning(true);
    setScanStep(`Fetching normalized modules from Sui ${targetNet}...`);

    try {
      const { packageId: normalizedId, modules, latencyMs } = await fetchNormalizedModules(
        targetId,
        targetNet
      );
      setScanStep("Running deterministic risk engine...");
      const analysis = analyzeMoveModules(normalizedId, targetNet, modules, latencyMs);
      setResult(analysis);
      setScanning(false);
      setScanStep(null);

      window.setTimeout(() => {
        document.getElementById("results")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 120);

      setAiLoading(true);
      const aiStart = performance.now();
      try {
        const res = await fetch("/api/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            packageId: analysis.packageId,
            network: analysis.network,
            riskLevel: analysis.riskLevel,
            flags: analysis.flags,
            modules: analysis.modules.map((m) => m.name)
          })
        });
        setAiLatencyMs(Math.round(performance.now() - aiStart));

        if (res.ok) {
          const data = (await res.json()) as AiSummaryResult;
          setAiSummary(data);
        } else {
          setAiSummary({
            summary: buildDeterministicSummary(analysis),
            source: "deterministic-fallback",
            note: "Live summary endpoint unavailable; showing deterministic rule summary."
          });
        }
      } catch {
        setAiLatencyMs(Math.round(performance.now() - aiStart));
        setAiSummary({
          summary: buildDeterministicSummary(analysis),
          source: "deterministic-fallback",
          note: "Using client-side deterministic summary."
        });
      } finally {
        setAiLoading(false);
      }
    } catch (err) {
      setScanning(false);
      setScanStep(null);
      setAiLoading(false);
      setError(err instanceof Error ? err.message : "Failed to scan package.");
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void runScan(packageId, network);
  };

  const handleSample = (sample: { id: string; network: SuiNetwork }) => {
    setNetwork(sample.network);
    setPackageId(sample.id);
    document.getElementById("scanner")?.scrollIntoView({ behavior: "smooth" });
    void runScan(sample.id, sample.network);
  };

  const altNetwork: SuiNetwork = network === "mainnet" ? "testnet" : "mainnet";

  return (
    <div className="min-h-screen bg-obsidian text-white">
      <Navbar onFocusScanner={focusScanner} />

      {/* HERO SECTION */}
      <section
        id="scanner"
        className="ankar-mesh grain-overlay relative flex min-h-[92vh] flex-col justify-between overflow-hidden px-4 pb-12 pt-28 sm:px-8"
      >
        <video
          autoPlay
          loop
          muted
          playsInline
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-30 mix-blend-screen"
        >
          <source src={HERO_VIDEO_URL} type="video/mp4" />
        </video>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-obsidian/50 via-obsidian/40 to-obsidian"
        />

        <div className="relative z-10 mx-auto flex w-full max-w-4xl flex-col items-center text-center">
          <div className="mono-label mb-6 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/[0.06] px-3.5 py-1.5 text-[11px] text-slate-200 backdrop-blur">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
            Live Move package risk intelligence
          </div>

          <h1 className="serif-display text-5xl font-normal leading-[1.03] text-white sm:text-7xl">
            Scan any
            <br />
            Sui Package
          </h1>

          <p className="mt-5 max-w-xl text-sm leading-relaxed text-slate-200/90 sm:text-base">
            Paste any Package ID to inspect capabilities, upgrade authority, shared-object
            mutations, and withdrawal paths in seconds.
          </p>

          <form onSubmit={handleSubmit} className="mt-9 w-full">
            <div className="flex flex-col gap-2.5 rounded-3xl border border-white/20 bg-black/45 p-2.5 shadow-2xl backdrop-blur-xl transition focus-within:border-white/40 sm:flex-row sm:items-center sm:rounded-full sm:p-2">
              <div className="flex shrink-0 items-center rounded-full border border-white/15 bg-white/5 p-1">
                {(["mainnet", "testnet"] as SuiNetwork[]).map((net) => (
                  <button
                    key={net}
                    type="button"
                    onClick={() => setNetwork(net)}
                    className={`mono-label rounded-full px-3.5 py-1.5 text-[11px] uppercase transition ${
                      network === net
                        ? "bg-white text-slate-950"
                        : "text-slate-300 hover:text-white"
                    }`}
                  >
                    {net}
                  </button>
                ))}
              </div>

              <div className="flex min-w-0 flex-1 items-center gap-2 px-3">
                <Search className="h-4 w-4 shrink-0 text-slate-400" />
                <input
                  ref={inputRef}
                  type="text"
                  value={packageId}
                  onChange={(e) => setPackageId(e.target.value)}
                  placeholder="Paste Sui Package ID (e.g. 0x2 or 0x...)"
                  aria-label="Sui Package ID"
                  className="mono-label w-full bg-transparent py-2 text-sm text-white placeholder:text-slate-400 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={scanning || !packageId.trim()}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-medium text-slate-950 transition hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {scanning ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Scanning...
                  </>
                ) : (
                  <>
                    Scan
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
          </form>

          {scanning && scanStep && (
            <div className="mono-label mt-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/40 px-4 py-1.5 text-[11px] text-slate-200 backdrop-blur">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-400" />
              <span>{scanStep}</span>
            </div>
          )}

          <p className="mono-label mt-4 max-w-2xl text-[11px] text-slate-300/85">
            Deterministic ABI rules first, then plain-English summary with exact module citations. Zero wallet. Mainnet &amp; Testnet.
          </p>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <span className="mono-label text-[11px] text-slate-400">Try:</span>
            {SAMPLE_PACKAGES.map((sample) => (
              <button
                key={sample.label}
                type="button"
                onClick={() => handleSample(sample)}
                className="mono-label rounded-full border border-white/15 bg-white/[0.05] px-3 py-1 text-[11px] text-slate-200 transition hover:border-white/35 hover:bg-white/10"
              >
                {sample.label}
              </button>
            ))}
          </div>

          <a
            href="https://hackathon.lofitheyeti.com/"
            target="_blank"
            rel="noreferrer"
            className="mono-label mt-5 inline-flex items-center gap-2 rounded-full border border-sky-300/25 bg-sky-400/10 px-3.5 py-1 text-[11px] text-sky-200 transition hover:border-sky-300/50 hover:bg-sky-400/20"
          >
            <Snowflake className="h-3.5 w-3.5 text-sky-300" />
            <span>CLAY Hackathon III &middot; AI Product &middot; Lofi &times; Sui</span>
          </a>

          {error && (
            <div
              role="alert"
              className="mt-6 flex w-full flex-col gap-3 rounded-2xl border border-red-400/40 bg-red-950/60 p-4 text-left backdrop-blur sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-3">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-300" />
                <div>
                  <p className="text-sm font-medium text-red-100">Scan could not finish</p>
                  <p className="mt-1 text-xs text-red-200/90">{error}</p>
                </div>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                {packageId.trim() && (
                  <button
                    type="button"
                    onClick={() => {
                      setNetwork(altNetwork);
                      void runScan(packageId, altNetwork);
                    }}
                    className="mono-label rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-[11px] text-white transition hover:bg-white/20"
                  >
                    Try on {altNetwork}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleSample(SAMPLE_PACKAGES[0])}
                  className="mono-label rounded-full bg-white px-3 py-1.5 text-[11px] font-medium text-slate-950 transition hover:bg-slate-200"
                >
                  Try 0x2 on Mainnet
                </button>
              </div>
            </div>
          )}

          {result && (
            <ResultsCard
              result={result}
              aiSummary={aiSummary}
              aiLoading={aiLoading}
              aiLatencyMs={aiLatencyMs}
            />
          )}
        </div>

        {/* Moving Marquee Strip */}
        <div className="relative z-10 mx-auto mt-14 w-full max-w-5xl overflow-hidden rounded-full border border-white/15 bg-white/[0.04] py-3 backdrop-blur">
          <div className="marquee-track flex items-center gap-8 px-4">
            {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
              <span
                key={`${item}-${idx}`}
                className="mono-label inline-flex shrink-0 items-center gap-2 text-[11px] uppercase text-slate-200/85"
              >
                <span className="h-1 w-1 rounded-full bg-rose-300" />
                {item}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* LIGHT EDITORIAL SECTION + LIVE ANIMATED SVG SIGNAL TOPOLOGY */}
      <section id="checks" className="bg-mist px-4 py-24 text-ink sm:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
            <div>
              <p className="mono-label mb-3 text-xs uppercase text-slate-500">
                What YetiLens inspects
              </p>
              <h2 className="serif-display text-4xl leading-tight text-slate-950 sm:text-5xl">
                Clarity before you sign.
              </h2>
              <div className="mt-8 space-y-6 border-t border-slate-200 pt-6">
                {[
                  {
                    n: "1.",
                    title: "Flag privileged capabilities",
                    desc: "Highlights AdminCap, UpgradeCap, TreasuryCap, mint, burn, and freeze structures before they surprise users."
                  },
                  {
                    n: "2.",
                    title: "Inspect public state mutation",
                    desc: "Checks exposed entry functions that take mutable references to key objects or resemble unguarded withdrawal paths."
                  },
                  {
                    n: "3.",
                    title: "Readable risk briefs",
                    desc: "Turns dense Move signatures into a clear 4 to 6 sentence safety brief backed by exact module locations."
                  }
                ].map((item) => (
                  <div key={item.n} className="flex gap-4">
                    <span className="mono-label pt-1 text-xs text-slate-400">{item.n}</span>
                    <div>
                      <h3 className="serif-display text-2xl text-slate-950">{item.title}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-slate-600">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="ankar-card-mesh grain-overlay relative overflow-hidden rounded-3xl p-8 text-white shadow-xl sm:p-10">
              <div className="relative z-10 flex h-full min-h-[340px] flex-col justify-between">
                <div className="mono-label flex items-center justify-between text-[11px] uppercase text-white/75">
                  <span className="inline-flex items-center gap-2">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-300" />
                    Signal Topology
                  </span>
                  <span>Read-only</span>
                </div>
                <svg
                  viewBox="0 0 420 180"
                  className="my-6 w-full"
                  role="img"
                  aria-label="Animated YetiLens analysis signal diagram"
                >
                  <line
                    x1="28"
                    y1="90"
                    x2="392"
                    y2="90"
                    stroke="rgba(255,255,255,0.65)"
                    strokeWidth="1.5"
                  />
                  <path
                    id="branchTop"
                    d="M210 90 C235 90, 245 36, 285 28"
                    fill="none"
                    stroke="rgba(255,255,255,0.45)"
                    strokeDasharray="3 4"
                  />
                  <path
                    id="branchBottom"
                    d="M210 90 C235 90, 255 144, 305 152"
                    fill="none"
                    stroke="rgba(255,255,255,0.45)"
                    strokeDasharray="3 4"
                  />
                  <circle r="3.5" fill="#FDE047">
                    <animateMotion dur="2.6s" repeatCount="indefinite" path="M28 90 L210 90 L388 90" />
                  </circle>
                  <circle r="2.8" fill="#FDA4AF">
                    <animateMotion dur="3.1s" repeatCount="indefinite" path="M210 90 C235 90, 245 36, 285 28" />
                  </circle>
                  <circle r="2.8" fill="#93C5FD">
                    <animateMotion dur="3.5s" repeatCount="indefinite" path="M210 90 C235 90, 255 144, 305 152" />
                  </circle>
                  <circle cx="285" cy="28" r="16" fill="none" stroke="rgba(255,255,255,0.45)" strokeDasharray="3 3" />
                  <circle cx="305" cy="152" r="16" fill="none" stroke="rgba(255,255,255,0.45)" strokeDasharray="3 3" />
                  <circle cx="210" cy="90" r="22" fill="rgba(255,255,255,0.35)" className="pulse-ring" />
                  <circle cx="210" cy="90" r="17" fill="#FFFFFF" />
                  <polygon points="392,90 384,85 384,95" fill="rgba(255,255,255,0.9)" />
                </svg>
                <div className="flex flex-wrap gap-2">
                  {["Low", "Medium", "High", "Critical"].map((lvl) => (
                    <span
                      key={lvl}
                      className="mono-label rounded-full border border-white/25 bg-black/25 px-3 py-1 text-[11px]"
                    >
                      {lvl}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* INTERACTIVE 5-TAB EXPANDING ACCORDION */}
      <RiskScenarios onQuickScan={handleSample} />

      {/* LIFECYCLE BAND */}
      <section id="lifecycle" className="bg-mist px-4 pb-24 text-ink sm:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <h2 className="serif-display text-4xl text-slate-950 sm:text-5xl">
              From Package ID
              <br />
              to safety brief.
            </h2>
            <p className="max-w-sm text-sm leading-relaxed text-slate-600">
              Every scan reads live Move module interfaces from Sui full nodes and maps findings
              to clear human guidance.
            </p>
          </div>

          <div className="grid gap-4 lg:grid-cols-12">
            <div className="flex flex-col justify-between rounded-3xl bg-crimson p-7 text-white lg:col-span-3">
              <div className="mono-label border-b border-white/25 pb-3 text-[11px] uppercase">
                Stage 1
              </div>
              <div className="mt-10">
                <h3 className="serif-display text-3xl">Fetch</h3>
                <p className="mt-3 text-sm leading-relaxed text-white/85">
                  Reads normalized Move modules directly via official Sui Mainnet or Testnet RPC.
                </p>
              </div>
            </div>

            <div className="rounded-3xl bg-indigoDeep p-7 text-white lg:col-span-6">
              <div className="mono-label border-b border-white/25 pb-3 text-[11px] uppercase">
                Stage 2
              </div>
              <h3 className="serif-display mt-6 text-3xl">Detect &amp; Score</h3>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {CHECK_CARDS.map((card) => (
                  <div
                    key={card.code}
                    className="rounded-2xl border border-white/20 bg-white/[0.06] p-4 transition hover:bg-white/[0.12]"
                  >
                    <span className="mono-label text-[10px] text-white/60">{card.code}</span>
                    <p className="serif-display mt-1 text-xl">{card.title}</p>
                    <p className="mt-1 text-xs text-white/75">{card.desc}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-3xl bg-slate-950 p-7 text-white lg:col-span-3">
              <div className="mono-label border-b border-white/20 pb-3 text-[11px] uppercase">
                Stage 3
              </div>
              <div className="mt-10">
                <h3 className="serif-display text-3xl">Explain</h3>
                <p className="mt-3 text-sm leading-relaxed text-slate-300">
                  Produces a concise security brief with exact module references and a copyable report.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* TRUST & SECURITY SECTION */}
      <section id="security" className="bg-mist px-4 pb-24 text-ink sm:px-8">
        <div className="mx-auto max-w-6xl border-t border-slate-300/70 pt-16">
          <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
            <div>
              <p className="mono-label mb-3 inline-flex items-center gap-2 text-xs text-slate-500">
                <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
                Verification &amp; Trust
              </p>
              <h2 className="serif-display text-4xl leading-[1.08] text-slate-950 sm:text-6xl">
                Built for packages
                <br />
                you can&apos;t afford
                <br />
                to guess on.
              </h2>
              <div className="mt-7 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={focusScanner}
                  className="rounded-full bg-[#92b4ec] px-5 py-2.5 text-xs font-medium text-slate-950 transition hover:bg-[#7da5e6]"
                >
                  Open Scanner
                </button>
                <a
                  href="#checks"
                  className="rounded-full bg-[#92b4ec]/80 px-5 py-2.5 text-xs font-medium text-slate-950 transition hover:bg-[#7da5e6]"
                >
                  Read Inspection Rules
                </a>
              </div>
            </div>

            <p className="max-w-md text-sm leading-relaxed text-slate-700 lg:ml-auto">
              YetiLens inspects live Sui Move package interfaces without touching user wallets or
              exposing credentials. Every finding cites the exact module and function signature
              behind the score so teams can verify claims independently.
            </p>
          </div>

          <div className="mt-14 grid gap-8 border-t border-slate-300/70 pt-10 md:grid-cols-2">
            {TRUST_POINTS.map((point) => (
              <div key={point.n} className="grid grid-cols-[28px_1fr] gap-3 sm:grid-cols-[32px_180px_1fr]">
                <span className="mono-label pt-1 text-xs text-slate-500">{point.n}</span>
                <h3 className="serif-display text-2xl leading-tight text-slate-950">
                  {point.title}
                </h3>
                <p className="col-start-2 text-sm leading-relaxed text-slate-600 sm:col-start-3">
                  {point.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ ACCORDION */}
      <FaqSection />

      {/* FOOTER */}
      <footer className="ankar-mesh grain-overlay relative overflow-hidden px-4 pb-10 pt-20 text-white sm:px-8">
        <div className="relative z-10 mx-auto max-w-6xl">
          <div className="flex flex-col items-start justify-between gap-6 border-b border-white/20 pb-14 md:flex-row md:items-center">
            <h2 className="serif-display text-4xl sm:text-6xl">Inspect before you trust.</h2>
            <button
              type="button"
              onClick={focusScanner}
              className="rounded-full border border-white/30 bg-white/10 px-6 py-3 text-sm font-medium text-white backdrop-blur transition hover:bg-white hover:text-slate-950"
            >
              Scan a Package
            </button>
          </div>

          <div className="mt-10 grid gap-8 text-xs text-slate-300 sm:grid-cols-3">
            <div className="flex items-center gap-3 text-white">
              <img src="/logo.svg" alt="YetiLens logo" className="h-6 w-6 rounded-md" />
              <span className="font-semibold uppercase tracking-wide">YetiLens</span>
              <span className="text-white/30">&times;</span>
              <span className="inline-flex items-center gap-1.5 text-slate-200" aria-label="Sui Network">
                <svg
                  viewBox="0 0 24 30"
                  className="h-4 w-3.5 text-[#4DA2FF]"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M12.6 1.2a.8.8 0 0 0-1.2 0C8.4 4.8 2 12.8 2 18.8 2 24.4 6.5 29 12 29s10-4.6 10-10.2c0-6-6.4-14-9.4-17.6ZM12 26c-3.9 0-7-3.2-7-7.1 0-3.1 2.7-7.5 7-13 4.3 5.5 7 9.9 7 13 0 3.9-3.1 7.1-7 7.1Zm3.1-9.2c-.4-.6-.9-1.2-1.4-1.8-.3-.4-.9-.4-1.2 0-.5.6-1 1.2-1.4 1.8-.8 1.2-1.1 2.3-.7 3.5.4 1.2 1.5 2 2.8 2 1.8 0 3.1-1.6 2.9-3.4-.1-.7-.4-1.4-1-2.1Z" />
                </svg>
                <span className="font-medium tracking-wide">Sui</span>
              </span>
            </div>
            <div className="mono-label space-y-2">
              <p>Read-only Sui Move ABI inspection</p>
              <p>MIT &middot; No wallets or logins required</p>
            </div>
            <div className="mono-label sm:text-right">
              <p>
                Built for CLAY Hackathon III &middot; AI Product track &middot;{" "}
                <a
                  href="https://x.com/lofitheyeti"
                  target="_blank"
                  rel="noreferrer"
                  className="underline decoration-white/30 underline-offset-4 hover:text-white"
                >
                  @lofitheyeti
                </a>
              </p>
            </div>
          </div>

          <div
            aria-hidden="true"
            className="serif-display mt-10 select-none text-center text-6xl font-medium tracking-widest text-white/[0.08] sm:text-[140px] sm:leading-none"
          >
            YETILENS
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
