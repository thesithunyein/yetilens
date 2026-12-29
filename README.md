<p align="center">
  <img src="./public/logo.svg" width="84" height="84" alt="YetiLens Logo" />
</p>

<h1 align="center">YetiLens</h1>

<p align="center">
  <strong>Security intelligence for Sui Move.</strong><br />
  Paste any Sui Mainnet or Testnet Package ID to inspect privileged capabilities, upgrade authority, and withdrawal controls with a concise risk brief.
</p>

<p align="center">
  <strong>Live App:</strong> <a href="https://yetilens.sithunyein.com/">yetilens.sithunyein.com</a> ·
  <strong>GitHub:</strong> <a href="https://github.com/thesithunyein/yetilens">thesithunyein/yetilens</a> ·
  <strong>Track:</strong> AI Product (CLAY Hackathon III)
</p>

<p align="center">
  <img alt="Track" src="https://img.shields.io/badge/CLAY_Hackathon_III-AI_Product-0A0E17?style=flat-square" />
  <img alt="Network" src="https://img.shields.io/badge/Sui-Mainnet_%26_Testnet-1B2E6B?style=flat-square" />
  <img alt="License" src="https://img.shields.io/badge/License-MIT-A63F46?style=flat-square" />
  <img alt="Read-only" src="https://img.shields.io/badge/Mode-Read--only-10B981?style=flat-square" />
</p>

## For judges

- **Live app:** https://yetilens.sithunyein.com
- **Track:** AI Product (CLAY Hackathon III, Lofi the Yeti x Sui)
- **Fastest live check (no wallet needed):**
  1. Keep **Mainnet** selected and click **LOFI Token (Mainnet)** (`0xf22da9a24ad027cccb5f2d496cbe91de953d363513db08a3a734d361c7c17503`) or **Sui Framework (0x2)**.
  2. Check the **Security Summary** badge: `Live analysis · gemini-3.5-flash-lite` confirms a live server-side Gemini call (not canned output).
  3. Inspect **Key Findings**, open **Raw ABI**, and test **Copy Report**.
- **Hosting:** Cloudflare Workers Free with server-side `/api/analyze` and deterministic fallback when no API key is configured.

## 60-Second Verification Loop

1. Open the live web app (or run locally via `npm install && npm run dev`).
2. Keep **Mainnet** selected and click **Sui Framework (0x2)** or paste any published Sui Package ID.
3. Review the **Risk Level badge** (`Low` / `Medium` / `High` / `Critical`), module metrics, and detected flags with exact `module::identifier` citations.
4. Read the **Security Summary** (labeled `Live analysis` when `GEMINI_API_KEY` is configured on the server, or `Static analysis` when running in deterministic fallback mode).
5. Expand **Inspect raw Move module ABI** to verify the underlying Sui RPC data, then click **Copy Report** to export a Markdown brief.

## Problem, Who & Why

- **Problem:** Everyday Sui users and builders interact with published Move packages without knowing whether a package holds an `UpgradeCap`, mint/freeze authority, or unguarded withdrawal entry points. Raw block-explorer ABIs are difficult to read under time pressure.
- **Who it helps:** Retail users checking a protocol before signing, hackathon judges screening submissions, and developers performing fast pre-review sanity checks on testnet or mainnet packages.
- **Why this design:** Zero wallet connections, zero stored user data, fast read-only JSON-RPC checks, and transparent reporting of what automated ABI inspection can and cannot confirm.

## Architecture

```mermaid
flowchart LR
  User["User / Judge Browser"] --> UI["YetiLens UI (Vite + React + TS)"]
  UI -->|"sui_getNormalizedMoveModulesByPackage"| RPC["Sui Fullnode RPC (Mainnet / Testnet)"]
  RPC -->|"Normalized Move ABI"| Analyzer["Deterministic Risk Engine (src/lib/analyzer.ts)"]
  Analyzer -->|"Flags + Modules + Score"| UI
  Analyzer -->|"POST /api/analyze"| API["Cloudflare Worker (/api/analyze)"]
  API -->|"GEMINI_API_KEY set"| Gemini["Google Gemini API"]
  API -->|"No key / offline"| Fallback["Deterministic Summary Fallback"]
  Gemini --> UI
  Fallback --> UI
```

## Risk Detection Matrix

| Category | What It Checks | Typical Severity |
|---|---|---|
| **Admin Capabilities** | `AdminCap`, `OwnerCap`, `OperatorCap`, `ManagerCap`, and role-gated admin functions | `High` / `Medium` |
| **Upgrade Authority** | `UpgradeCap`, `UpgradeTicket`, and upgrade or migration entry points | `High` |
| **Mint, Burn & Freeze** | `TreasuryCap`, `MintCap`, `BurnCap`, `DenyList`, pause, and account restriction names | `High` / `Medium` |
| **Mutable Shared / Key State** | Public or entry functions taking `&mut` references to `key` structs (excluding system helpers) | `Medium` / `Low` |
| **Treasury & Withdrawals** | `withdraw`, `drain`, `sweep`, `rescue`, `public_transfer` patterns with or without capability guards | `Critical` / `High` |

### Risk Score Thresholds

| Level | Trigger Condition |
|---|---|
| **Low** | Score `< 16`, no `High`/`Critical` flags, fewer than 2 findings |
| **Medium** | Score `16–41`, or 1 `High` flag, or 2+ lower findings |
| **High** | Score `42–69`, or 1 `Critical` flag, or 2+ `High` flags |
| **Critical** | Score `70+`, or `Critical` flag combined with additional findings |

## Honest Scope: What Is Live vs. Out of Scope

| Capability | Status |
|---|---|
| Live Sui Mainnet & Testnet RPC fetching (`@mysten/sui`) | **Live** |
| Deterministic 5-category Move ABI scanner + raw ABI inspector | **Live** |
| One-click Markdown report copy | **Live** |
| Server-side Gemini summary (`POST /api/analyze`) | **Live when `GEMINI_API_KEY` is set; honest static fallback otherwise** |
| Full formal verification / runtime bytecode simulation | **Out of scope** (clearly disclosed) |
| Wallet connect / signing / user accounts | **None (strictly read-only)** |

## Project Structure

```text
yetilens/
├── api/
│   └── analyze.js            # Serverless Gemini endpoint + deterministic fallback
├── public/
│   └── logo.svg              # Clean monochrome prism vector logo
├── src/
│   ├── components/
│   │   ├── FaqSection.tsx    # Compact scope & scoring FAQ accordion
│   │   ├── Navbar.tsx        # Floating glass pill navigation
│   │   ├── ResultsCard.tsx   # Risk badge, metrics, summary, flags & ABI inspector
│   │   ├── RiskBadge.tsx     # High-contrast severity badge
│   │   └── RiskScenarios.tsx # Interactive 5-panel expanding scenario accordion
│   ├── lib/
│   │   ├── analyzer.ts       # 5-category Move ABI risk engine & scoring
│   │   ├── report.ts         # Markdown report formatter
│   │   ├── sui.ts            # SuiClient RPC fetcher & ID validator
│   │   └── types.ts          # Strict TypeScript interfaces
│   ├── App.tsx               # Main layout, scanner hero, topology & trust sections
│   ├── index.css             # Mesh animations, marquee & editorial styling
│   └── main.tsx              # React entrypoint
├── .env.example              # Optional GEMINI_API_KEY documentation
├── LICENSE                   # MIT License
├── README.md                 # Judge-ready documentation
├── SECURITY.md               # Security posture & disclosure policy
├── worker.js                 # Cloudflare Worker entry point (/api/analyze + static assets)
└── package.json              # Vite + React + TypeScript + @mysten/sui
```

## Local Development

```bash
npm install
npm run dev
```

Verify TypeScript and production bundle:

```bash
npm run build
```

## Deploy to Cloudflare Workers

1. Push this repo to GitHub.
2. Deploy with Wrangler (`npx wrangler deploy`), pointing static assets to `dist/` and entry to `worker.js`.
3. Set secrets in Cloudflare Workers:
   - `GEMINI_API_KEY` (optional; enables `gemini-live` summaries)
   - `GEMINI_MODEL` (default: `gemini-3.5-flash-lite`)
4. `/api/analyze` handles server-side summarization while keeping API keys off the client.

1. Push this repository to GitHub (public).
3. *(Optional)* Add environment variables for live AI summaries:
   - `GEMINI_API_KEY` = your Google Gemini API key
   - `GEMINI_MODEL` = `gemini-3.5-flash-lite`

## Security & License

Read [SECURITY.md](./SECURITY.md) for architecture boundaries and reporting guidelines. Released under the [MIT License](./LICENSE).
