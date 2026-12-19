# 08. Roadmap

## v1 tickets

v1 is built from GitHub issues, each a vertical slice with blocking edges. Each ticket gets its own branch, merged into one integration branch, then a single pull request to `main`. The issue is the reference for scope and acceptance criteria; this table is an index.

| Issue | Title | Blocked by | Specs |
| --- | --- | --- | --- |
| [#1](https://github.com/mcastagnetti/perfect-pitch-trainer/issues/1) | Scaffold and deploy a placeholder app | None | 07 |
| [#2](https://github.com/mcastagnetti/perfect-pitch-trainer/issues/2) | Tracer bullet: one in-memory session at stage (1, 2), piano only | #1 | 01, 02, 03, 05 |
| [#3](https://github.com/mcastagnetti/perfect-pitch-trainer/issues/3) | Persist sessions, answers and progress in IndexedDB | #2 | 06 |
| [#4](https://github.com/mcastagnetti/perfect-pitch-trainer/issues/4) | Level-up proposal and new note introduction | #3 | 01 |
| [#5](https://github.com/mcastagnetti/perfect-pitch-trainer/issues/5) | Weighted target selection and fragile notes | #3 | 01 |
| [#6](https://github.com/mcastagnetti/perfect-pitch-trainer/issues/6) | Settings screen, bottom navigation and About | #3 | 05, 06 |
| [#7](https://github.com/mcastagnetti/perfect-pitch-trainer/issues/7) | Ear cleaner between questions | #2, #6 | 02, 03 |
| [#8](https://github.com/mcastagnetti/perfect-pitch-trainer/issues/8) | Synth timbres, unlocks and timbre mode | #4, #6, #7 | 03 |
| [#9](https://github.com/mcastagnetti/perfect-pitch-trainer/issues/9) | Polyphony: 2 and 3 voices | #4, #5, #10 | 01, 02 |
| [#10](https://github.com/mcastagnetti/perfect-pitch-trainer/issues/10) | Anchors | #4, #6 | 01, 02, 05 |
| [#11](https://github.com/mcastagnetti/perfect-pitch-trainer/issues/11) | Streak, jokers and daily goal | #3 | 04 |
| [#12](https://github.com/mcastagnetti/perfect-pitch-trainer/issues/12) | Mascot | #2 | 04 |
| [#13](https://github.com/mcastagnetti/perfect-pitch-trainer/issues/13) | Progress wheel | #4, #5 | 04 |
| [#14](https://github.com/mcastagnetti/perfect-pitch-trainer/issues/14) | Badges | #5, #8, #10, #11 | 04 |
| [#15](https://github.com/mcastagnetti/perfect-pitch-trainer/issues/15) | Progress screen and confusions | #5, #13 | 02, 05 |
| [#16](https://github.com/mcastagnetti/perfect-pitch-trainer/issues/16) | Onboarding | #6 | 05 |
| [#17](https://github.com/mcastagnetti/perfect-pitch-trainer/issues/17) | Export, import and reset | #6 | 06 |
| [#18](https://github.com/mcastagnetti/perfect-pitch-trainer/issues/18) | Session edge cases | #8 | 02 |
| [#19](https://github.com/mcastagnetti/perfect-pitch-trainer/issues/19) | PWA and offline | #2 | 07 |
| [#20](https://github.com/mcastagnetti/perfect-pitch-trainer/issues/20) | Accessibility and reduced motion pass | #7, #9, #12 to #19 | 05 |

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
