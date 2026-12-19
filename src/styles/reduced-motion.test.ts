import { describe, expect, it } from 'vitest';

const sources = import.meta.glob(['../**/*.vue', '../**/*.css'], {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

// Color fades are fine as they are. Keyframes, transitions that move things and <Transition> need a reduced block.
const MOVES = /@keyframes|transition:[^;]*(transform|stroke-dashoffset)|<Transition/;

describe('reduced motion (spec 05)', () => {
  const animated = Object.entries(sources).filter(([, css]) => MOVES.test(css));

  it('finds the animated components', () => {
    expect(animated.length).toBeGreaterThan(5);
  });

  it.each(animated.map(([path]) => path))('%s handles prefers-reduced-motion', (path) => {
    expect(sources[path]).toContain('@media (prefers-reduced-motion: reduce)');
  });

  it('keeps no transform in the reduced blocks (fades only)', () => {
    for (const css of Object.values(sources)) {
      const blocks = css.match(/@media \(prefers-reduced-motion: reduce\) \{[\s\S]*?\n\}/g) ?? [];
      for (const block of blocks) expect(block).not.toMatch(/(?<![-\w])transform:(?!\s*none)/);
    }
  });
});
