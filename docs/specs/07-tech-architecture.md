# 07. Technical architecture

## Stack

| Concern | Choice |
| --- | --- |
| Language | TypeScript (strict) |
| UI framework | Vue 3 (Composition API, `<script setup>`) |
| Build | Vite |
| State | Pinia |
| Routing | Vue Router (hash history, works on GitHub Pages without rewrites) |
| i18n | vue-i18n |
| Audio | Tone.js |
| Storage | IndexedDB through `idb` |
| PWA | vite-plugin-pwa (Workbox) |
| Unit tests | Vitest |
| Component tests | Vitest + @vue/test-utils (key components only) |
| Lint and format | ESLint (flat config, typescript-eslint, eslint-plugin-vue) + Prettier |
| Package manager | pnpm |
| Node | 22 or later |

## Source layout

```
src/
  core/                 # pure TypeScript, no Vue, Tone.js, idb or DOM import
    music/              # pitch classes, MIDI, notation names
    learning/           # stages, pool, criteria, target selection, voicing
    gamification/       # days, streak, jokers, badges
    random.ts           # seedable RNG
  audio/                # AudioEngine interface, Tone.js implementation, fake for tests
  storage/              # repository interfaces, IndexedDB and in-memory implementations
  services/             # AppServices (audio, haptics, rng, clock, ids) provided to stores
  stores/               # Pinia stores wiring core + audio + storage
  views/                # route-level screens
  components/           # UI components (AnswerGrid, ProgressWheel, Mascot...)
  composables/          # shared component logic (note names in the user's notation)
  testing/              # test helpers: fake services, test Pinia, mountWithApp
  i18n/                 # fr.json, en.json, setup
  styles/               # design tokens, global styles
  main.ts
public/
  samples/piano/        # Salamander subset
  icons/                # PWA icons
docs/specs/             # these specs
```

### Dependency rules

- `core` imports nothing outside `core`. Enforced with an ESLint `no-restricted-imports` rule.
- `audio` and `storage` may import types from `core`, never from `stores`, `views` or `components`.
- Components get data through stores or props, never by calling `audio` or `storage` directly.
- Side effects (audio engine, haptics, RNG, clock, id generator) reach stores through `AppServices`, provided once in `main.ts` and injected in Pinia setup stores, so tests swap them for fakes.

## Testing

- `core`: exhaustive unit tests, deterministic thanks to the injected RNG. Target close to 100 % line coverage. Key scenarios: level-up criterion edge cases, no-repeat rules, voicing range, fragility, streak and jokers across missed days and time zones.
- `storage`: tests against `fake-indexeddb`, including export, import and migrations.
- Components: tests for the answer grid (single and multi select) and the session flow with the fake audio engine.
- End-to-end tests (Playwright) are not in v1.

## PWA

- Manifest: name "ChromaTone", short name "ChromaTone", `display: standalone`, portrait, theme and background colors from the design tokens, icons 192, 512 and maskable.
- Precache the app shell and all piano samples.
- Update strategy: "prompt to reload" when a new version is available (a small banner), never reload in the middle of a session.
- The banner (Reload / Later) is hidden while a session is running (question or feedback phase) and shows again once it ends. Icons are rasterized from `public/icons/*.svg` with `pnpm icons`.

## Deployment

- GitHub Pages at `https://mcastagnetti.github.io/perfect-pitch-trainer/`. Vite `base` is `/perfect-pitch-trainer/`.
- GitHub Actions:
  - `ci.yml` on pull requests and pushes: install, lint, type check, test, build.
  - `deploy.yml` on push to `main`: build and publish with `actions/deploy-pages`.

## Conventions

- Code, comments, commits and specs in English. UI strings in `src/i18n` only.
- Specs in `docs/specs` are the source of truth: a change of behavior updates the relevant spec in the same pull request.
- Work is split into the GitHub issues listed in [08-roadmap.md](08-roadmap.md).
