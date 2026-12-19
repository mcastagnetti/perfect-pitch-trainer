# 04. Gamification

Goal: make coming back every day easy and rewarding, without rewarding speed or guessing. There are **no points (XP)**: speed bonuses push users to answer fast, which hurts listening quality.

Rules live in pure TypeScript (`src/core/gamification`), tested like the learning model.

## Days

A "day" is the user's local calendar day (device time zone), from 00:00 to 23:59.

A session counts for the day it started, even if it ends after midnight. Day differences are counted on the calendar, so DST changes never add or remove a day. If the clock moves back to before the last counted day (travelling west), nothing is missed and nothing is counted twice.

## Daily goal

- Goal: **3 completed sessions per day** by default, configurable from 1 to 10.
- Shown as a ring on the Home screen and on the session summary.
- Only completed sessions count (see [02-exercise-flow.md](02-exercise-flow.md)).
- Reaching the goal triggers a short celebration (mascot, confetti).

## Streak

- A day counts for the streak when the user completed **at least 1 session** that day. The daily goal is a target, not a requirement, so a busy day does not break the streak.
- The streak is the number of consecutive counted days, including today if already counted.
- The streak is evaluated when the app opens and after each session.

## Jokers

- The user earns **1 joker per 7 consecutive counted days** (on days 7, 14, 21...).
- At most **2 jokers** held at once. Earning one while holding 2 does nothing.
- When the app detects missed days since the last counted day, it spends one joker per missed day, oldest first. A day saved by a joker keeps the streak alive but does not increase it.
- If there are not enough jokers for all missed days, the streak resets to 0 and no joker is spent: all jokers held are kept.
- Each missed day is settled once: a day saved by a joker is never paid again on a later check.
- A message explains what happened ("A joker saved your 12-day streak!"): on Home when found on app open, on the session summary when found at the end of a session.

## Progress wheel

A circle of 12 segments, one per pitch class, in chromatic order, each with its note color ([05-ui-ux.md](05-ui-ux.md)).

Segment states for the current voice count:

| State | Look |
| --- | --- |
| Not in pool | Light grey |
| In pool, not mastered | Colored outline |
| Mastered | Filled with the note color |
| Fragile | Filled, with a small warning dot |

Three concentric rings show 1, 2 and 3 voices, the outer ring being 1 voice. Rings above the current voice count stay grey until polyphony is reached. Rings below it show every note as mastered. Fragile notes are flagged on the current ring only, and a fragile pool note shows as fragile whether or not it is mastered.

Color is never the only carrier: note names are written around the wheel, states differ by fill, outline and dot, and the wheel has a text alternative listing the notes by state. Pure logic: `masteredNotes` and `progressWheel` in `src/core/learning`.

## Badges

Earned once, stored with their date. Shown on a Badges screen and announced on the session summary.

| Id | Name (EN) | Condition |
| --- | --- | --- |
| `first-session` | First steps | Complete a first session |
| `first-perfect` | Perfect ear | 100 % on a session of at least 20 questions |
| `note-3` | Trio | 3 single-voice notes mastered |
| `note-6` | Half way | 6 single-voice notes mastered |
| `note-9` | Almost there | 9 single-voice notes mastered |
| `note-12` | Full circle | 12 single-voice notes mastered |
| `poly-2` | Two at once | Reach 2 voices |
| `poly-2-full` | Harmonist | All 12 notes mastered at 2 voices |
| `poly-3` | Triads | Reach 3 voices |
| `poly-3-full` | Chord master | All 12 notes mastered at 3 voices |
| `streak-7` | One week | 7-day streak |
| `streak-30` | One month | 30-day streak |
| `streak-100` | Hundred days | 100-day streak |
| `goal-7` | Dedicated | Daily goal reached 7 days in a row |
| `timbre-triangle` | New sound | Triangle timbre unlocked |
| `timbre-sawtooth` | Buzzing | Sawtooth timbre unlocked |
| `timbre-sine` | Pure tone | Sine timbre unlocked |
| `anchors-3` | Memory palace | Anchors written for 3 notes |
| `comeback` | Comeback | A fragile note is no longer fragile |

Evaluation rules:

- Badges are checked when a session completes, when a level-up is accepted (mastered notes, voices and timbres change then) and silently on app open, so progress saved before a badge existed is credited without an announcement. A quit session earns nothing. Anchors, written in Settings, count at the next session end.
- Mastered notes and voices are read from the current stage ([01-learning-model.md](01-learning-model.md)). `poly-3-full` is the exception: stage `(3, 12)` has no level-up to accept, so it is earned there once the level-up criterion is met.
- `first-perfect`: every answer of a completed session is right and the session has at least 20 answered questions.
- `streak-*`: the streak value after the session, a streak lost later does not remove the badge.
- `goal-7`: the daily goal was reached on each of the last 7 days, today or the session day included. Past days are compared with the current goal setting.
- `comeback`: the session's answers moved a note from fragile to not fragile.
- The summary lists the badges earned by the session (and by accepting its level-up) with the celebrating mascot. The mascot priority on the summary is level-up, badge, daily goal, joker saved, then accuracy.

## Mascot

A simple SVG character (a tuning fork with a face, final design open) with 4 expressions:

| Expression | When |
| --- | --- |
| Idle | Home, waiting for an answer |
| Happy | Correct answer, good session (≥ 80 %) |
| Encouraging | Wrong answer, session under 80 %, streak lost |
| Celebrating | Level-up, badge, daily goal reached, joker saving the streak |

While a sound plays in a session, the mascot shows a listening state (sound waves, vibrating fork) on top of its expression. Short CSS animations (bounce, wiggle), disabled with `prefers-reduced-motion`. The mascot never mocks the user. Messages are drawn from a small pool per situation, in both languages.
