# 05. UI and UX

## Layout principles

- **Phone first**: designed for 360 to 430 px wide portrait screens, then centered in a max 480 px column on desktop.
- One-hand use: primary actions and the answer grid sit in the bottom half of the screen.
- Touch targets at least 48 x 48 px.
- Respect safe areas (`env(safe-area-inset-*)`) for installed PWA mode.
- Keyboard support on desktop: answer buttons have shortcuts (`1` to `9`, `0`, `-`, `=` in pool order), `Enter` validates or continues.

## Visual style

- **Light, bright and playful**: rounded shapes, bold friendly typography, vivid colors, soft shadows, small animations (in the spirit of language learning apps).
- Light theme only in v1. Dark mode is in the roadmap.
- Respect `prefers-reduced-motion`: animations reduced to simple fades.

## Note colors

Each pitch class has a fixed color, hue evenly spread around the color wheel: `hue = pitchClass * 30` degrees, saturated and bright (for example `hsl(hue, 75%, 55%)`, adjusted per hue for contrast).

| C | C♯ | D | D♯ | E | F | F♯ | G | G♯ | A | A♯ | B |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 0° | 30° | 60° | 90° | 120° | 150° | 180° | 210° | 240° | 270° | 300° | 330° |

Used on the progress wheel, per-note stats and feedback.

**Not on answer buttons by default**: the setting "Colored answer buttons" is off by default, so users answer by sound, not by a color they recall. Color is never the only carrier of information (names are always shown).

## Notation

- Naming: **solfège** (Do, Ré, Mi, Fa, Sol, La, Si) or **letters** (C, D, E, F, G, A, B). Default follows the UI language: French uses solfège, English uses letters.
- Black keys: **sharps only** (Do♯, default) or **both** (Do♯/Ré♭).

## Answer grid

- Shows **only the notes of the current pool**, in chromatic order, as large rounded buttons with the note name.
- The grid adapts to the pool size: 2 buttons side by side, up to a 3 x 4 grid for 12 notes.
- No piano keyboard: it suggests positions and intervals, and penalizes non-pianists.
- Polyphony: buttons toggle (shortcut keys too) and stay highlighted while selected. Under the grid, "N notes" and a Validate button, enabled with exactly N selected (`Enter` validates). Wrong feedback marks buttons correct (filled green), wrong (filled red) and missed (dashed green outline).

## Screens

### Onboarding (first launch, 3 screens)

1. **Welcome**: the mascot introduces ChromaTone and absolute pitch in two sentences. Language picker.
2. **How it works**: start with 2 notes, add one when you reach 90 %, short sessions every day.
3. **Setup**: volume check (play a note, "I can hear it"), notation choice, optional starting pair. Button "Start my first session" (this also unlocks audio).

### Home

- Mascot with a greeting.
- Streak counter and jokers held.
- Daily goal ring (sessions done / goal).
- Progress wheel (compact).
- Current stage label ("4 notes", "2 voices, 6 notes").
- Big "Start" button.
- Bottom navigation: Home, Progress, Badges, Settings.

### Session

See [02-exercise-flow.md](02-exercise-flow.md). Top: progress bar and close button. Middle: mascot and a "listening" animation while the sound plays. Bottom: answer grid.

### Session summary

See [02-exercise-flow.md](02-exercise-flow.md). The level-up proposal is a modal on top of the summary, with the new note's name and color and two buttons: "Add [note]" and "Keep practicing". When the next stage changes the voice count, the modal offers "N notes at once" instead of a note.

### Progress

- Full progress wheel with its legend and the current stage label.
- Accuracy per note of the current pool at the current voice count, over the last 7 and 30 days (calendar days, today included). A note not heard in the period shows "Not heard".
- Accuracy per day chart (last 30 days, all answers): one bar per practiced day, a dashed reference line at 90 % (the level-up threshold), axis labels in percent. Days without answers have no bar.
- Confusion matrix (heard in rows, answered in columns) for the current pool, at the current voice count. Only mix-ups are counted (same rule as the session summary, see [02-exercise-flow.md](02-exercise-flow.md)), so the diagonal is empty. Every cell with a count shows the number, with a red intensity as a secondary cue. Phone first: a 12 x 12 table fits 375 px.
- Stage history: date each stage was reached, newest first. The starting stage has no entry.
- Before the first answer, the stats sections show an empty message instead.

### Badges

Grid of all badges, earned ones in color with their date, others greyed with their condition.

### Settings

- Session length (10 to 40)
- Daily goal (1 to 10)
- Language (Français, English). Changing it also switches the notation, unless the user already picked a notation other than the default of the previous language
- Notation and black key naming
- Timbre mode (progressive mix or forced, with the timbre)
- Ear cleaner (random notes, noise, off)
- Colored answer buttons (off by default)
- Feedback sounds and haptics
- Volume
- Starting pair (only editable at stage `(1, 2)`)
- **Anchors**: one free text field per pitch class, with an example placeholder ("First note of a song you know by heart")
- Data: export, import, reset all (with confirmation)
- About (a sub screen of Settings, `/settings/about`): version, licenses, Salamander attribution, link to the GitHub repo

Settings apply immediately and are saved on every change. The bottom navigation is hidden during a session.

## Internationalization

- Languages: French and English. Default from `navigator.language`, French for `fr*`, English otherwise.
- No hard-coded user-facing string in components: everything goes through vue-i18n message files (`src/i18n/fr.json`, `src/i18n/en.json`).
- Adding a language means adding one message file and one entry in the language list.

## Accessibility

- All buttons have accessible names (note names spelled out for screen readers: "C sharp", "Do dièse"). Note names shown inside sentences or labels keep the symbol on screen and read the spelled-out form.
- Contrast at least WCAG AA for text (4.5:1), including the ink on each note color, and 3:1 for focus rings and graphics that carry meaning.
- Feedback is announced through one shared `aria-live` region (polite, atomic) mounted in the app shell: the question and its position, the verdict with the spelled-out target and answer, the introduction of a new note, the summary and the badges earned.
- Modal dialogs (leave the session, level-up) move focus inside, keep Tab inside and give focus back when they close.
- Every screen has a level-one heading, visually hidden when the design has none.
- `prefers-reduced-motion`: nothing moves (no bounce, wiggle, slide, scale or progress animation). The mascot's sound waves and confetti, speech bubbles and badges only fade.
