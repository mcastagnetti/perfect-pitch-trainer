# 08. Roadmap

## v1 milestones

Each milestone is one branch and one pull request, reviewed and tested before merging.

| # | Milestone | Content | Done when |
| --- | --- | --- | --- |
| M1 | Scaffold | Vite + Vue + TS, Pinia, Router, vue-i18n (fr, en), ESLint, Prettier, Vitest, design tokens, CI and deploy workflows, placeholder Home | The placeholder app is live on GitHub Pages and CI passes |
| M2 | Learning core | `src/core/music` and `src/core/learning` with full tests ([01](01-learning-model.md)) | All rules covered by passing tests |
| M3 | Audio | `AudioEngine`, Salamander subset, synth timbres, ear cleaner, cues, fake engine ([03](03-audio.md)) | A debug page plays every timbre, chord and cleaner mode on a phone |
| M4 | Session and storage | Repositories (IndexedDB + in memory), Session screen, answer grid, feedback, summary, level-up proposal ([02](02-exercise-flow.md), [06](06-data-and-storage.md)) | A full session can be played on a phone and progress survives a reload |
| M5 | Gamification | Days, streak, jokers, badges, daily goal, progress wheel, mascot ([04](04-gamification.md)) | Rules tested, Home and summary show them |
| M6 | Onboarding, settings, stats | Onboarding, Settings (incl. anchors, export, import, reset), Progress and Badges screens ([05](05-ui-ux.md)) | Every setting works and a backup can be restored on another device |
| M7 | PWA and polish | Manifest, icons, offline precache, update prompt, accessibility pass, reduced motion | Installable, a session works in airplane mode, Lighthouse PWA and accessibility checks pass |

## Later (v2 and beyond)

- **Singing mode**: a note name is shown, the user sings it, pitch is detected with the microphone.
- **Placement test** for users who already have some absolute pitch.
- **Reminders** through push notifications.
- **Online sync** with accounts, behind the existing repository interfaces.
- **More sampled instruments** (guitar, strings, voice).
- **Octave identification** as an optional advanced mode.
- **Dark mode**.
- **Per-timbre statistics** in the Progress screen.
- **More languages**.

## Open questions

- Final mascot design and name.
- Exact color values per note after a contrast check.
- Whether the ear cleaner should adapt (for example shorter at early stages).
