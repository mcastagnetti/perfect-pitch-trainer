# 02. Exercise flow

## Session

- A session has a fixed number of questions: **20 by default**, configurable from 10 to 40 (step 5).
- It starts from the Home screen with a single "Start" button. This tap also unlocks audio on mobile browsers.
- A progress bar shows `n / N`.
- The user can quit at any time (close button, with confirmation). Answers already given are kept and count for the learning model; the session is marked incomplete and does **not** count toward the daily goal.
- If the stage just changed, the session starts with the new note introduction ([01-learning-model.md](01-learning-model.md)).

## Question lifecycle

```
play target -> wait for answer -> feedback -> ear cleaner -> next question
```

### 1. Play target

- The target note or chord is played once (about 1.2 s).
- No replay button: the user answers from a single hearing.
- No time limit. Reaction time is recorded for stats but never scored.
- Answer buttons are enabled as soon as the sound starts.

### 2. Answer

- Single voice: tapping a note button answers immediately.
- Polyphony: the screen shows "N notes". The user toggles exactly N buttons, then taps "Validate". Validate is disabled until N notes are selected.

### 3. Feedback

Correct:

- Green flash on the answered button(s), happy mascot, short success sound or haptic (if available).
- Moves on automatically after about 0.6 s.

Wrong (single voice):

- The correct note's name is shown, with its color ([05-ui-ux.md](05-ui-ux.md)).
- The app plays the **target note again**, then the **note the user picked**, in the same octave, labeled, so the user hears the difference.
- If the correct note has an anchor, it is shown ("Remember: ...").
- Encouraging mascot.
- A "Continue" button moves on. No auto-advance, so the user has time to listen.

Wrong (polyphony):

- Each button is marked: correct (selected and in the target), wrong (selected, not in the target), missed (in the target, not selected).
- The app plays the target chord again, then each target note alone, from the lowest, as voiced in the chord, labeled.
- Anchors of missed notes are shown.
- "Continue" button.

### 4. Ear cleaner

Played between the feedback and the next target, so the next note cannot be compared with the previous one.

| Mode | Behavior |
| --- | --- |
| Random notes (default) | About 8 short notes (150 ms each) with random pitch classes, including notes outside the pool, in random octaves over the full range, total about 1.5 s, followed by 400 ms of silence. |
| Noise | 1.5 s of pink noise with a short fade in and out, then 400 ms of silence. |
| Off | 1 s of silence. |

The ear cleaner is not played before the first question of a session nor after the last one.

## Session summary

Shown when the last question is answered:

- Accuracy of the session, with the mascot's reaction.
- Accuracy per note of the pool (colored bars), fragile notes flagged.
- Top 3 confusions ("You heard A as G 3 times"), hidden when the session had no mix-up. A mix-up is a wrong answer where exactly one target note was missed and exactly one wrong note was picked: every single-voice miss, and chords with one wrong note. Wrong answers with several missed or several wrong notes are not counted, because which note was heard as which is ambiguous.
- Daily goal progress and streak update ([04-gamification.md](04-gamification.md)).
- Badges earned during the session.
- Level-up proposal if the user qualifies ([01-learning-model.md](01-learning-model.md)).
- Buttons: "Another session" and "Home".

## Edge cases

- **Audio not ready** (samples still loading): the Start button shows a loading state; if samples fail or are still loading after 15 s, the session falls back to the triangle synth and a notice is shown.
- **App backgrounded mid-question**: on return, the current question is replayed (it was not answered). Reaction time restarts at the replay. An interrupted ear cleaner is skipped, a correct-answer delay resumes, a wrong-answer replay is not repeated.
- **iOS silent switch** can mute web audio. If the first session gets no answer within 10 s (time in the background not counted), show a hint "No sound? Check silent mode and volume." until the first answer.
