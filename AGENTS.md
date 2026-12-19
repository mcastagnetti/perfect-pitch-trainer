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

- v1 is built from the GitHub issues listed in `docs/specs/08-roadmap.md`, following their blocking edges: one branch per ticket, merged into a single integration branch, then one pull request to `main`.
- A ticket's acceptance criteria refine the specs; if they disagree, the spec wins unless the ticket says it updates the spec.
- Before merging into the integration branch or opening a PR: `pnpm lint`, `pnpm typecheck`, `pnpm test` and `pnpm build` pass.
- Code, comments and commits in English. Comments only for non-obvious constraints.

## Agent skills

### Issue tracker

Issues live in GitHub Issues (`mcastagnetti/perfect-pitch-trainer`), managed with the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: behavior specs in `docs/specs/`. Until `GLOSSARY.md` exists at the repo root, the glossary is the table in `docs/specs/00-overview.md`. ADRs go in `docs/adr/` when the first one is written. See `docs/agents/domain.md`.
