# YetiLens

**Zero-wallet, read-only Move package risk scanner for Sui Mainnet and Testnet.**

Paste any Sui Package ID to inspect privileged capabilities, upgrade authority, supply/restriction controls, mutable shared-object entry points, and withdrawal paths directly from live **Sui GraphQL RPC**. Deterministic ABI rules run first, then a server-side **Gemini 3.5 Flash-Lite** endpoint translates flagged signatures into a plain-English risk brief with exact module citations and one-click Markdown export.

- **Live app:** https://yetilens.sithunyein.com
- **58s demo:** https://youtu.be/0PVPGq4lDRg
- **Repository:** https://github.com/thesithunyein/yetilens
- **Track:** CLAY Hackathon III (Lofi the Yeti x Sui) · AI Product
- **License:** MIT

## For judges

Verify the full live pipeline in under 30 seconds (no wallet, login, or extension needed):

1. Open [yetilens.sithunyein.com](https://yetilens.sithunyein.com) on **Mainnet**.
2. Click **LOFI Token (Mainnet)** (`0xf22da9a24ad027cccb5f2d496cbe91de953d363513db08a3a734d361c7c17503`).
3. Confirm the live **Sui GraphQL RPC** scan returns **22/100 (Medium)** with flag `LOFI::mint` and a **plain-English summary** badged `Live analysis · gemini-3.5-flash-lite`.
4. Click **Copy Markdown Report** and expand **Inspect raw Move ABI**.
5. Repeat on **Sui Framework (0x2)** or switch to **Testnet** and click **Lofi Slide (Testnet)**.

## The problem

Most Sui users and builders sign transactions against Move packages without reading raw module ABIs or checking which privileged capabilities exist. Explorers expose low-level structs and functions, but answering basic safety questions ("Is there an `AdminCap`?", "Can supply be minted or accounts frozen?", "Are shared objects mutated without a capability parameter?") still takes manual code inspection.

At the same time, passing raw smart contract source or blind prompts straight to an LLM produces inconsistent, unverifiable claims.

## What YetiLens is

YetiLens is a lightweight, read-only web scanner that separates **deterministic evidence extraction** from **AI explanation**:

1. **Fetch live ABI:** Queries Sui Foundation's public **GraphQL RPC** (`graphql.mainnet.sui.io/graphql` and `graphql.testnet.sui.io/graphql`) with pagination for multi-module packages like `0x2`.
2. **Analyze deterministically:** Runs static rule checks across every normalized module, struct, ability, visibility, and parameter signature to compute a transparent 0-100 risk score and severity band (`Low`, `Medium`, `High`, `Critical`).
3. **Explain in plain English:** Sends only the normalized flags and module metadata to a **Cloudflare Worker** (`/api/analyze`), which calls **Gemini 3.5 Flash-Lite** server-side and returns a readable 4-6 sentence risk brief. If no API key is configured or an upstream outage occurs, it degrades cleanly to a deterministic rule summary.

## Why it matters

- **Verifiable first, AI second:** Every AI sentence is grounded in concrete flags surfaced by deterministic rules and paired with an expandable **Raw ABI** view.
- **No wallet friction:** Completely read-only. Users never connect a wallet or sign anything to inspect a package.
- **Post-deprecation ready:** Built against **Sui GraphQL RPC** after Sui disabled legacy public JSON-RPC full nodes in July 2026.
- **Zero client key exposure:** `GEMINI_API_KEY` lives exclusively as a Cloudflare Worker secret, never in browser bundles.

## Who it is for

- **Sui users and traders** checking a new token, NFT, or game package before connecting a wallet.
- **Hackathon judges and reviewers** triaging unfamiliar Sui Move packages quickly.
- **Move developers and auditors** grabbing a shareable Markdown ABI risk brief and capability inventory in seconds.

## Architecture

```mermaid
flowchart LR
  User["Browser (React + Vite)"] -->|"POST GraphQL query (package.modules)"| GQL["Sui Public GraphQL RPC<br/>Mainnet / Testnet"]
  GQL -->|"Normalized modules, structs, fns"| Analyzer["Deterministic Rule Engine<br/>(src/lib/analyzer.ts)"]
  Analyzer -->|"Risk score + exact flags"| UI["ResultsCard + Raw ABI<br/>+ Copy Markdown Report"]
  Analyzer -->|"POST /api/analyze (flags + metadata)"| Worker["Cloudflare Worker<br/>(worker.js -> functions/api/analyze.js)"]
  Worker -->|"Server-side secret GEMINI_API_KEY"| Gemini["Gemini 3.5 Flash-Lite<br/>(source: gemini-live)"]
  Worker -.->|"Graceful fallback if unavailable"| Fallback["Deterministic Rule Summary<br/>(source: deterministic-fallback)"]
  Gemini --> UI
  Fallback --> UI
```

## Detection checks & scoring

| Check category | Signal inspected in normalized ABI | Default severity |
| --- | --- | --- |
| Privileged capability | Structs matching `AdminCap` / owner authority patterns | High |
| Upgrade authority | Exposed functions taking `UpgradeCap` / upgrade paths | High |
| Supply or restriction | Public/entry functions matching mint, burn, pause, freeze, deny | High |
| Mutable shared state | Public/entry functions taking `&mut` key-ability objects without a cap | Medium |
| Withdrawal / transfer | Unrestricted transfer or withdraw function signatures | Critical / High |

Scores combine weighted flags into `Low`, `Medium`, `High`, or `Critical` bands.

## Verified live examples

| Sample | Network | Package ID | What it demonstrates |
| --- | --- | --- | --- |
| LOFI Token (Mainnet) | Mainnet | `0xf22da9a24ad027cccb5f2d496cbe91de953d363513db08a3a734d361c7c17503` | Single-module token scan, `LOFI::mint` ABI flag, live Gemini brief |
| Sui Framework (0x2) | Mainnet | `0x2` | Multi-page GraphQL pagination (69 modules, 928 exposed functions) |
| Sui System (0x3) | Mainnet | `0x3` | Core system module capability surface |
| Lofi Slide (Testnet) | Testnet | Quick-try preset | Multi-network Testnet scan with `AdminCap` + badge mint flags |

## Project structure

```text
yetilens/
├── worker.js                     # Cloudflare Worker entry point (/api/analyze + static assets)
├── wrangler.jsonc                # Cloudflare Workers configuration (ASSETS -> ./dist)
├── functions/
│   └── api/
│       └── analyze.js            # Server-side Gemini 3.5 Flash-Lite handler + fallback
├── src/
│   ├── App.tsx                   # Hero scanner, network toggle, quick-try presets, sections
│   ├── components/
│   │   ├── ResultsCard.tsx       # Risk score hero, live-AI badge, findings, Raw ABI, export
│   │   ├── RiskScenarios.tsx     # Interactive scenario quick-scan cards
│   │   └── FaqSection.tsx        # Scope and live-vs-static analysis FAQ
│   └── lib/
│       ├── sui.ts                # Sui GraphQL RPC client + Move repr type parser
│       ├── analyzer.ts           # Deterministic ABI rule engine + score calculator
│       ├── report.ts             # One-click Markdown security report generator
│       └── types.ts              # Shared TypeScript interfaces
├── index.html
├── package.json
└── README.md
```

## Run locally

```bash
npm install
npm run dev
```

## Build & deploy (Cloudflare Workers)

1. Build the frontend:
   ```bash
   npm run build
   ```
2. Store your Gemini API key as a Cloudflare Worker secret (optional; falls back cleanly to static summaries without it):
   ```bash
   npx wrangler secret put GEMINI_API_KEY
   ```
3. Deploy:
   ```bash
   npx wrangler deploy
   ```

## Limitations & honest scope

- **ABI surface only:** YetiLens inspects normalized Move module interfaces, struct abilities, and function signatures. It does **not** decompile or execute Move bytecode, simulate transactions, or verify off-chain multisig custody.
- **Name-level heuristics:** Some legitimate patterns trigger conservative flags. For example, `LOFI::mint` appears as `public fn mint(...)` in the normalized ABI without revealing One-Time-Witness (OTW) or destroyed-`TreasuryCap` guarantees inside function bodies. Always verify custody and source code on a Sui explorer before interacting.
- **Not a formal audit:** Use YetiLens as a fast pre-check before signing or diving deeper into full audits.
