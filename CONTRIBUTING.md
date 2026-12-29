# Contributing to YetiLens

Thanks for helping improve YetiLens!

## Local setup

1. Install dependencies: `npm install`
2. Start the dev server: `npm run dev`
3. Build before submitting a PR: `npm run build`

## Guidelines

- Keep PRs small and focused on one fix or rule improvement.
- Never commit API keys, secrets, or local `.env` files.
- If adding or modifying a detection rule in `src/lib/analyzer.ts`, include a real Mainnet or Testnet Package ID you tested against.
- Keep ABI-only limitations honest: do not claim bytecode-level guarantees from normalized ABI names alone.
