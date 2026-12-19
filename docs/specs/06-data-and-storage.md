# 06. Data and storage

All data is stored locally in the browser with **IndexedDB** (through the `idb` library). No account, no server.

## Repository layer

The app never talks to IndexedDB directly. It uses repository interfaces in `src/storage`:

```ts
interface Repositories {
  settings: SettingsRepository
  progress: ProgressRepository
  answers: AnswerRepository
  sessions: SessionRepository
  gamification: GamificationRepository
  // Import and reset only: replaces every store as one operation (one IndexedDB transaction).
  replaceAllData(data: BackupData): Promise<void>
}
```

Implementations:

- `IndexedDbRepositories`: the v1 production implementation.
- `InMemoryRepositories`: for tests.
- Later, an online implementation (a remote database with accounts) can be added behind the same interfaces without touching the core or the UI.

## Data model

```ts
type PitchClass = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11
type Timbre = 'piano' | 'triangle' | 'sawtooth' | 'sine'

interface Settings {
  locale: 'fr' | 'en'
  notation: 'solfege' | 'letters'
  blackKeys: 'sharps' | 'both'
  sessionLength: number         // 10..40, default 20
  dailyGoal: number             // 1..10, default 3
  timbreMode: { kind: 'progressive' } | { kind: 'forced'; timbre: Timbre }
  earCleaner: 'notes' | 'noise' | 'off'
  coloredButtons: boolean       // default false
  feedbackSounds: boolean
  haptics: boolean
  volume: number                // 0..1, default 0.8
  anchors: Partial<Record<PitchClass, string>>
  onboardingDone: boolean
}

interface Progress {
  noteOrder: PitchClass[]       // 12 items, see 01-learning-model.md
  stage: Stage
  stageHistory: { stage: Stage; reachedAt: string }[] // ISO dates
  pendingLevelUp: boolean       // user qualified but declined, cleared when no longer qualified
}

interface AnswerRecord {
  id: string
  sessionId: string
  answeredAt: string            // ISO date time
  stage: Stage
  target: PitchClass[]          // 1 to 3 items
  midiNotes: number[]           // as played
  timbre: Timbre
  answer: PitchClass[]
  correct: boolean              // whole question
  reactionMs: number
}

interface SessionRecord {
  id: string
  startedAt: string
  endedAt: string | null
  plannedLength: number
  answeredCount: number
  correctCount: number
  completed: boolean
  day: string                   // local day, YYYY-MM-DD
}

interface GamificationState {
  streak: number
  lastCountedDay: string | null // YYYY-MM-DD
  jokers: number                // 0..2
  badges: { id: string; earnedAt: string }[]
  unlockedTimbres: Timbre[]
}
```

Notes:

- `AnswerRecord` is append-only and is the source of truth for all statistics. Derived values (accuracy, fragile notes, mastered notes) are computed by the core, not stored, except what is needed for speed later.
- A `SessionRecord` is written when the session starts and updated after each answer. A session that does not reach its end (quit, or the page closed) stays `completed: false`; its answers are kept.
- If storage fails (private browsing, quota), the app keeps working in memory and logs the error.
- Expected volume: about 60 to 200 answers per day, a few tens of thousands per year. IndexedDB handles that easily; queries use an index on `answeredAt` and on `stage`.

## IndexedDB schema

Database `chromatone`, version 1:

| Store | Key | Indexes |
| --- | --- | --- |
| `settings` | single record `'settings'` | |
| `progress` | single record `'progress'` | |
| `gamification` | single record `'gamification'` | |
| `answers` | `id` | `answeredAt`, `sessionId` |
| `sessions` | `id` | `day` |

Schema changes go through IndexedDB version upgrades with explicit migration functions.

## Export and import

- **Export** (Settings > Data): downloads `chromatone-backup-YYYY-MM-DD.json` containing all stores:

  ```json
  { "app": "chromatone", "schemaVersion": 1, "exportedAt": "...", "data": { "settings": {}, "progress": {}, "gamification": {}, "answers": [], "sessions": [] } }
  ```

- **Import**: pick a file, validate it (app name, schema version, shape), show a summary ("312 sessions, stage 2 voices / 5 notes, exported on ..."), then **replace** all local data after confirmation. The replacement is all or nothing: every store is written in a single IndexedDB transaction, so a failure part way leaves all the previous data untouched. Older schema versions are migrated; newer ones are refused with a message.
- A store that was never saved is exported as `null` (the `answers` and `sessions` stores as `[]`) and restores as empty. Fields the app does not know are kept as they are.
- Settings are validated leniently: only `locale` is required, other fields are checked when present, and the settings store fills the rest with defaults. All other stores are checked field by field.
- Migrations are pure functions on the file's `data`, applied one version at a time before validation. `schemaVersion` is shared by the IndexedDB schema and the backup file.
- **Reset**: deletes everything after a confirmation that names what will be lost and suggests exporting first. Like import, it is all or nothing.

## Persistence

Call `navigator.storage.persist()` after the first completed session so the browser is less likely to evict data (mainly on iOS).
