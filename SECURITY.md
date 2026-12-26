# Security Policy

## Architecture Boundaries

- **Read-only by design:** YetiLens never connects user wallets, requests signatures, handles private keys, or submits blockchain transactions.
- **No browser-side API secrets:** When live summarization is enabled, `GEMINI_API_KEY` is read strictly inside the server-side `/api/analyze` function and never shipped in frontend assets.
- **Scope limitation:** Automated Move ABI inspection highlights public struct and function interface patterns. It does not perform full formal verification, dynamic fuzzing, or economic exploit modeling.

## Reporting Issues

If you discover a security flaw or false-negative bypass in the rule engine, please open a private report or GitHub issue with:

1. Affected Package ID and network (`mainnet` or `testnet`).
2. Expected vs. observed risk flag output.
3. Steps to reproduce cleanly.
