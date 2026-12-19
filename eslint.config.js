import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import pluginVue from 'eslint-plugin-vue';
import globals from 'globals';
import tseslint from 'typescript-eslint';

// Browser-only globals: anything the DOM adds on top of plain JS and Node.
const domGlobals = [
  ...Object.keys(globals.browser).filter(
    (name) => !(name in globals.node) && !(name in globals.builtin) && !(name in globals.es2021),
  ),
  // Recent Node versions define these too, but core must not touch them.
  'navigator',
  'fetch',
];

const frameworkPatterns = [
  'vue',
  'vue/*',
  'vue-*',
  '@vue/*',
  'pinia',
  'tone',
  'tone/*',
  'idb',
  'idb/*',
  'fake-indexeddb',
  'fake-indexeddb/*',
  '@/**',
];

// Relative imports must stay inside src/core: forbid climbing out of it at each depth.
function coreBoundary(depth) {
  const up = '../'.repeat(depth + 1);
  return {
    files: [`src/core/${'*/'.repeat(depth)}*.ts`],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: frameworkPatterns, message: 'src/core must stay pure TypeScript.' },
            { group: [`${up}**`], message: 'src/core cannot import from other src folders.' },
          ],
        },
      ],
    },
  };
}

export default tseslint.config(
  { ignores: ['dist', 'dev-dist', 'coverage', 'node_modules', '.claude'] },
  js.configs.recommended,
  tseslint.configs.recommended,
  pluginVue.configs['flat/recommended'],
  {
    files: ['**/*.vue'],
    languageOptions: { parserOptions: { parser: tseslint.parser } },
  },
  {
    languageOptions: {
      globals: { ...globals.browser, ...globals.node, __APP_VERSION__: 'readonly' },
    },
  },
  coreBoundary(0),
  coreBoundary(1),
  coreBoundary(2),
  coreBoundary(3),
  {
    files: ['src/core/**/*.ts'],
    rules: {
      'no-restricted-globals': [
        'error',
        ...domGlobals.map((name) => ({
          name,
          message: 'No DOM access in src/core. Inject what you need.',
        })),
      ],
      'no-restricted-properties': [
        'error',
        { object: 'Math', property: 'random', message: 'Inject the RNG (src/core/random.ts).' },
        { object: 'Date', property: 'now', message: 'Inject a clock.' },
      ],
    },
  },
  prettier,
);
