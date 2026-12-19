# ChromaTone

Train your **perfect pitch** (absolute pitch) with short daily sessions on your phone.

A note is played, you name it. You start with 2 notes and add one each time you reach 90 % accuracy, until you recognize all 12. Then the same with 2 and 3 notes played together.

> Status: specification phase. The app is not built yet.

## Specs

- [00. Overview](docs/specs/00-overview.md)
- [01. Learning model](docs/specs/01-learning-model.md)
- [02. Exercise flow](docs/specs/02-exercise-flow.md)
- [03. Audio](docs/specs/03-audio.md)
- [04. Gamification](docs/specs/04-gamification.md)
- [05. UI and UX](docs/specs/05-ui-ux.md)
- [06. Data and storage](docs/specs/06-data-and-storage.md)
- [07. Technical architecture](docs/specs/07-tech-architecture.md)
- [08. Roadmap](docs/specs/08-roadmap.md)

## Stack

Vue 3, TypeScript, Vite, Pinia, vue-i18n, Tone.js, IndexedDB, PWA. Deployed on GitHub Pages.

## Development

Requires Node 22 or later and pnpm.

```sh
pnpm install
pnpm dev        # dev server
pnpm lint       # ESLint + Prettier check
pnpm typecheck  # vue-tsc
pnpm test       # Vitest
pnpm build      # typecheck + production build in dist/
```

Deployed to https://mcastagnetti.github.io/perfect-pitch-trainer/ from `main` (GitHub Pages, GitHub Actions).

## License

Code: [MIT](LICENSE).

Piano samples: [Salamander Grand Piano](https://archive.org/details/SalamanderGrandPianoV3) by Alexander Holm, licensed under [CC-BY 3.0](https://creativecommons.org/licenses/by/3.0/). The files in `public/samples/piano/` come from the mp3 set published by Tone.js (`https://tonejs.github.io/audio/salamander/`), re-encoded to mono 128 kbps and trimmed to 2 s with a fade out.
