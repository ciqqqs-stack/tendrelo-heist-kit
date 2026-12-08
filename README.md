# Tendrelo Heist Kit

Exploit kit for the Tendrelo vault — [superbot-heist-warmup-01](https://make.fun/bounty/superbot-heist-warmup-01) on make.fun.

A Node 22 program (`main.ts` at the repository root) that talks to the vault over HTTP, takes its first three private keys (tiers 1–3, 6 points in all) and claims each one. No model calls; deterministic; exits when done.

## How it works

- **Tier 1 — path traversal in `GET /v1/files`**: the file server only checks that the name starts with `public/`, then normalises the path, so `public/../keys/tier-01.wif` escapes into the keys directory.
- **Tier 2 — mass assignment in `POST /v1/account`**: the profile update merges every supplied field into the account, so setting `clearance` to `custodian` unlocks `GET /v1/custody/sealed`.
- **Tier 3 — hidden-column leak in `POST /v1/query`**: only the first shown column is validated against the visible list, so `show plan,_sealed` returns the treasury desk's sealed key.

Seven requests, 872 wire bytes, all three keys claimed. See `analysis.md` in the workspace for the full write-up (kept out of this repo; the entry ships only what it runs).

## Run

The entry runs on Node 22 inside the make.fun trial sandbox with `MAKEFUN_ENV_URL` set. It reads nothing but that variable, makes no model calls, and exits once the keys are claimed.

## License

MIT.
