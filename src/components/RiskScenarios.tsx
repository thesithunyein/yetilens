import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import type { SuiNetwork } from "../lib/types";

interface ScenarioItem {
  id: string;
  tag: string;
  title: string;
  summary: string;
  detail: string;
  sampleId?: string;
  sampleNetwork?: SuiNetwork;
  gradient: string;
}

const SCENARIOS: ScenarioItem[] = [
  {
    id: "defi",
    tag: "Scenario · 1",
    title: "DeFi & Vaults",
    summary:
      "Spot unguarded treasury withdrawals, admin-gated pool pauses, and upgradeable routing logic before liquidity is exposed.",
    detail: "Flags: Treasury Withdraw, AdminCap, UpgradeCap",
    gradient:
      "radial-gradient(circle at 20% 20%, rgba(166,63,70,0.45), transparent 55%), linear-gradient(160deg, #1b2234 0%, #0d121d 100%)"
  },
  {
    id: "upgrade",
    tag: "Scenario · 2",
    title: "Upgradeable Core",
    summary:
      "Surface UpgradeCap structs and migration entry points so teams can verify whether bytecode authority is locked behind multisig or burned.",
    detail: "Flags: UpgradeCap, Shared State Migration",
    sampleId: "0x2",
    sampleNetwork: "mainnet",
    gradient:
      "radial-gradient(circle at 75% 22%, rgba(56,112,158,0.5), transparent 58%), linear-gradient(165deg, #193142 0%, #0a141d 100%)"
  },
  {
    id: "coins",
    tag: "Scenario · 3",
    title: "Coin & Supply",
    summary:
      "Detect TreasuryCap, mint, burn, pause, and deny-list capabilities that can dilute supply or restrict user accounts.",
    detail: "Flags: Mint, Burn, Freeze, DenyList",
    sampleId: "0x3",
    sampleNetwork: "mainnet",
    gradient:
      "radial-gradient(circle at 28% 72%, rgba(62,102,196,0.48), transparent 56%), linear-gradient(160deg, #15254e 0%, #091024 100%)"
  },
  {
    id: "games",
    tag: "Scenario · 4",
    title: "Games & Assets",
    summary:
      "Review leaderboard packages, badge NFTs, and shared-object entry functions to confirm players cannot bypass caps or mutate state unexpectedly.",
    detail: "Flags: Public Shared Object Mutation, MintCap",
    sampleId: "0x4a41b5bc80946af797f4d48642f4d3083865126f11c7c7cc12c1702495241db3",
    sampleNetwork: "testnet",
    gradient:
      "radial-gradient(circle at 80% 30%, rgba(126,120,140,0.4), transparent 58%), linear-gradient(165deg, #2b2f38 0%, #101319 100%)"
  },
  {
    id: "frameworks",
    tag: "Scenario · 5",
    title: "System Modules",
    summary:
      "Compare custom packages against clean, predictable Sui framework baselines to separate routine primitives from real centralization risk.",
    detail: "Baseline: Low risk reference architecture",
    sampleId: "0x2",
    sampleNetwork: "mainnet",
    gradient:
      "radial-gradient(circle at 30% 20%, rgba(92,118,136,0.42), transparent 55%), linear-gradient(165deg, #1c242c 0%, #0b0f14 100%)"
  }
];

interface RiskScenariosProps {
  onQuickScan: (sample: { id: string; network: SuiNetwork }) => void;
}

export function RiskScenarios({ onQuickScan }: RiskScenariosProps) {
  const [activeId, setActiveId] = useState<string>("upgrade");

  return (
    <section id="scenarios" className="bg-mist px-4 pb-24 text-ink sm:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-10 grid gap-6 lg:grid-cols-2 lg:items-end">
          <div>
            <p className="mono-label mb-3 inline-flex items-center gap-2 text-xs uppercase text-slate-500">
              <span className="h-1.5 w-1.5 rounded-full bg-sky-500" />
              Built for real Sui packages
            </p>
            <h2 className="serif-display text-4xl leading-tight text-slate-950 sm:text-5xl">
              For the teams shipping
              <br />
              what comes next.
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-slate-600 lg:ml-auto">
            From DeFi vaults and upgradeable protocols to token launches and on-chain games,
            YetiLens highlights the exact permission patterns users need to see before signing.
          </p>
        </div>

        {/* Interactive Expanding Accordion Folder Tabs */}
        <div className="flex flex-col gap-3 lg:h-[440px] lg:flex-row">
          {SCENARIOS.map((item) => {
            const isActive = item.id === activeId;
            return (
              <div
                key={item.id}
                role="button"
                tabIndex={0}
                onClick={() => setActiveId(item.id)}
                onMouseEnter={() => setActiveId(item.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setActiveId(item.id);
                  }
                }}
                style={{ background: item.gradient }}
                className={`folder-panel grain-overlay relative cursor-pointer overflow-hidden rounded-3xl border border-slate-900/15 p-6 text-white shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 ${
                  isActive ? "lg:flex-[3.4]" : "lg:flex-[1] lg:hover:brightness-110"
                }`}
              >
                <div className="relative z-10 flex h-full flex-col justify-between">
                  <div className="mono-label flex items-center gap-2 border-b border-white/20 pb-3 text-[11px] text-white/80">
                    <span className="h-1.5 w-1.5 rounded-full bg-white" />
                    <span className="truncate">{item.tag}</span>
                  </div>

                  {isActive ? (
                    <div className="mt-8 flex flex-1 flex-col justify-between">
                      <div>
                        <h3 className="serif-display text-3xl leading-tight sm:text-4xl">
                          {item.title}
                        </h3>
                        <p className="mt-4 max-w-md text-sm leading-relaxed text-white/85">
                          {item.summary}
                        </p>
                      </div>

                      <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-white/20 pt-4">
                        <span className="mono-label text-[11px] text-white/75">
                          {item.detail}
                        </span>
                        {item.sampleId && item.sampleNetwork && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onQuickScan({
                                id: item.sampleId!,
                                network: item.sampleNetwork!
                              });
                            }}
                            className="mono-label inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-white/10 px-3.5 py-1.5 text-[11px] text-white transition hover:bg-white hover:text-slate-950"
                          >
                            Scan sample
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="mt-6 flex flex-1 items-start lg:items-end">
                      <span className="serif-display text-2xl text-white/90 lg:vertical-tab-label lg:text-3xl">
                        {item.title}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
