# 00. Overview

ChromaTone is a mobile-first web app to train **absolute pitch** (also called perfect pitch): naming a note by ear, without any reference note.

## Goal

Help adults build reliable recognition of the 12 pitch classes through short, frequent, low-friction training sessions, then extend it to several notes played at once (polyphony).

The design follows what works in adult absolute pitch training studies (Van Hedger et al. 2019, Wong et al. 2020): a small set of notes at first, notes added one at a time when accuracy is high, daily short practice, and interference between trials so the learner cannot rely on relative pitch.

## Audience

- The author first, but usable by anyone.
- No account, no backend: all data stays in the browser (see [06-data-and-storage.md](06-data-and-storage.md)).
- Musicians and non-musicians alike: no music reading, no piano keyboard knowledge required.

## Principles

1. **Phone first.** Every screen is designed for a phone held in one hand, then adapted to desktop.
2. **Never discourage.** Short sessions, no level loss, streak jokers, encouraging feedback. A missed day or a bad session must not feel like a failure.
3. **Train the ear, not tricks.** Every mechanic is checked against "can the user answer by comparing with the previous note, a color or a position instead of hearing the pitch?". If yes, the mechanic is changed.
4. **Small sessions.** Several sessions of about 2 minutes beat one long session.
5. **Pure learning core.** The learning rules live in a framework-free TypeScript module, fully unit tested (see [07-tech-architecture.md](07-tech-architecture.md)).

## v1 scope

- Identification exercise: a note (or a chord of 2 or 3 notes) is played, the user taps its name(s).
- Progressive pool of notes, polyphony after the 12 single notes are mastered ([01-learning-model.md](01-learning-model.md)).
- Session flow with feedback and "ear cleaner" interference ([02-exercise-flow.md](02-exercise-flow.md)).
- Sampled piano plus 3 synthetic timbres unlocked over time ([03-audio.md](03-audio.md)).
- Daily goal, streak with jokers, badges, progress wheel, mascot ([04-gamification.md](04-gamification.md)).
- Onboarding, settings, personal anchors, stats ([05-ui-ux.md](05-ui-ux.md)).
- Local storage with JSON export and import ([06-data-and-storage.md](06-data-and-storage.md)).
- French and English UI.
- Installable PWA, works offline.
- Hosted on GitHub Pages.

## Out of scope for v1

See [08-roadmap.md](08-roadmap.md): singing with the microphone, placement test, push notifications, online sync, more sampled instruments, octave identification, dark mode.

## Glossary

| Term | Meaning |
| --- | --- |
| Pitch class | A note name regardless of octave (C, C♯, ..., B). 12 in total. Also called *chroma*. |
| Pool | The ordered set of pitch classes the user is currently trained on. |
| Voices | Number of notes played at the same time in one question (1, 2 or 3). |
| Stage | A pair (voices, pool size). The user's level. |
| Session | A short series of questions (20 by default). |
| Question | One play of a target note or chord followed by one answer. |
| Ear cleaner | A short burst of random notes played between questions to erase pitch memory of the previous question. |
| Anchor | A personal memory aid attached to a pitch class ("the first note of song X"). |
| Fragile note | A note in the pool whose recent accuracy dropped below 70 %. |
| Joker | A token that protects the streak for one missed day. |
