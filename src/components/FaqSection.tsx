import { useState } from "react";
import { Plus } from "lucide-react";

const FAQ_ITEMS = [
  {
    q: "Does YetiLens require a wallet connection or transaction signing?",
    a: "No. Every scan is strictly read-only. YetiLens queries normalized Move module interfaces directly from Sui Mainnet or Testnet full nodes without touching wallets, keys, or user funds."
  },
  {
    q: "What is the difference between Live analysis and Static analysis?",
    a: "When the server-side summarization endpoint has an active API key, YetiLens generates a contextual narrative brief labeled Live analysis. When running without a key or offline, it transparently switches to its deterministic rule summary labeled Static analysis."
  },
  {
    q: "How are Low, Medium, High, and Critical risk levels calculated?",
    a: "YetiLens inspects struct abilities and public or entry function signatures across five rule groups: AdminCap controls, UpgradeCap authority, mint/burn/freeze capabilities, mutable shared or key object parameters, and unguarded withdrawal or transfer paths. Higher-severity matches raise the 0 to 100 score and overall rating."
  },
  {
    q: "Does YetiLens replace a full smart contract audit or formal verification?",
    a: "No. ABI-level inspection flags surface permissions and centralization patterns quickly, not deep business-logic bugs or economic exploits. Always review verified source code, capability custody, and independent audits before deploying capital."
  },
  {
    q: "Which Sui networks and Package IDs are supported?",
    a: "Both Sui Mainnet and Sui Testnet are supported. Paste any published package ID starting with 0x (including system packages like 0x2 or custom testnet deployments) and click Scan."
  }
];

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section id="faq" className="bg-mist px-4 pb-24 text-ink sm:px-8">
      <div className="mx-auto max-w-6xl border-t border-slate-300/70 pt-16">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="mono-label mb-3 inline-flex items-center gap-2 text-xs uppercase text-slate-500">
              <span className="h-1.5 w-1.5 rounded-full bg-slate-900" />
              FAQ
            </p>
            <h2 className="serif-display text-4xl leading-tight text-slate-950">
              Common questions.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              Scope, scoring rules, and security boundaries for every scan.
            </p>
          </div>

          <div className="divide-y divide-slate-300/70 border-y border-slate-300/70 lg:col-span-8">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openIndex === idx;
              return (
                <div key={item.q} className="py-5">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenIndex(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 text-left"
                  >
                    <span className="serif-display text-xl text-slate-950 sm:text-2xl">
                      {item.q}
                    </span>
                    <Plus
                      className={`h-5 w-5 shrink-0 text-slate-500 transition-transform duration-300 ${
                        isOpen ? "rotate-45 text-slate-950" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600">
                      {item.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
