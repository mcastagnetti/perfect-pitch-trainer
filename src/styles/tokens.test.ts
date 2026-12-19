import { describe, expect, it } from 'vitest';
import { noteColor, noteInk, PITCH_CLASS_COUNT } from '../core/music/note-colors';
import tokens from './tokens.css?raw';

function token(name: string): string {
  const value = tokens.match(new RegExp(`--${name}:\\s*(#[0-9a-f]{6});`, 'i'))?.[1];
  if (!value) throw new Error(`--${name} is not a hex token`);
  return value;
}

function contrastOf(foreground: string, background: string): number {
  const [a, b] = [luminance(foreground), luminance(background)];
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)) as [
    number,
    number,
    number,
  ];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function hslToHex(hsl: string): string {
  const [h, s, l] = (hsl.match(/[\d.]+/g) ?? []).map(Number) as [number, number, number];
  const a = (s / 100) * Math.min(l / 100, 1 - l / 100);
  const channel = (n: number) => {
    const k = (n + h / 30) % 12;
    const v = l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(v * 255)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${channel(0)}${channel(8)}${channel(4)}`;
}

describe('design tokens', () => {
  it.each(Array.from({ length: PITCH_CLASS_COUNT }, (_, pc) => pc))(
    'note color %i matches core and its ink has at least 4.5:1 contrast',
    (pc) => {
      expect(tokens).toContain(`--note-${pc}: ${noteColor(pc)};`);
      expect(tokens).toContain(`--note-${pc}-ink: ${noteInk(pc)};`);

      const bg = luminance(hslToHex(noteColor(pc)));
      const ink = luminance(noteInk(pc));
      const contrast = (Math.max(bg, ink) + 0.05) / (Math.min(bg, ink) + 0.05);
      expect(contrast).toBeGreaterThanOrEqual(4.5);
    },
  );

  it.each(['color-primary', 'radius-md', 'space-4', 'font-family', 'font-size-md'])(
    'defines --%s',
    (name) => {
      expect(tokens).toContain(`--${name}:`);
    },
  );

  // WCAG AA: 4.5:1 for text, 3:1 for graphics (spec 05, Accessibility).
  describe('contrast', () => {
    const textOnSurfaces = [
      'color-text',
      'color-text-muted',
      'color-primary',
      'color-error',
      'color-success',
    ];
    const surfaces = ['color-bg', 'color-surface'];
    const pairs = textOnSurfaces.flatMap((fg) => surfaces.map((bg) => [fg, bg] as const));
    pairs.push(
      ['color-on-primary', 'color-primary'],
      ['color-on-primary', 'color-primary-strong'],
      ['color-on-primary', 'color-success'],
      ['color-on-primary', 'color-error'],
    );

    it.each(pairs)('%s on %s has at least 4.5:1', (fg, bg) => {
      expect(contrastOf(token(fg), token(bg))).toBeGreaterThanOrEqual(4.5);
    });

    it('the focus ring and the fragile marker have at least 3:1 on the surface', () => {
      expect(contrastOf(token('color-focus'), token('color-surface'))).toBeGreaterThanOrEqual(3);
      expect(contrastOf(token('color-warning'), token('color-surface'))).toBeGreaterThanOrEqual(3);
    });
  });
});
