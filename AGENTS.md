# AGENTS.md

Rules for coding agents working on ChromaTone.

## Source of truth

- `docs/specs/` defines the behavior. Read the relevant spec before changing code.
- A behavior change updates the spec in the same pull request. Never let code and specs drift.
- If a spec is ambiguous or contradicts itself, ask instead of guessing.

## Architecture

- `src/core` is pure TypeScript: no import from Vue, Tone.js, `idb`, the DOM or any other `src/` folder. Inject randomness and time (RNG, clock) so it stays deterministic.
- Components never call `src/audio` or `src/storage` directly: they go through Pinia stores.
- Every user-facing string goes through vue-i18n, in both `fr.json` and `en.json`.

## Product rules

- Phone first: check every screen at 375 px wide before desktop.
- Never add a mechanic that lets the user answer without hearing the pitch (position, color, comparison with the previous note). See principle 3 in `00-overview.md`.
- No speed-based rewards.

## Workflow

- One branch and one pull request per milestone of `docs/specs/08-roadmap.md`.
- Before opening a PR: `pnpm lint`, `pnpm typecheck`, `pnpm test` and `pnpm build` pass.
- Code, comments and commits in English. Comments only for non-obvious constraints.
