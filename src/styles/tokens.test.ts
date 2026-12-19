import { describe, expect, it } from 'vitest';
import { noteColor, noteInk, PITCH_CLASS_COUNT } from '../core/music/note-colors';
import tokens from './tokens.css?raw';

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
    'note color %i matches core and its ink has at least 3:1 contrast',
    (pc) => {
      expect(tokens).toContain(`--note-${pc}: ${noteColor(pc)};`);
      expect(tokens).toContain(`--note-${pc}-ink: ${noteInk(pc)};`);

      const bg = luminance(hslToHex(noteColor(pc)));
      const ink = luminance(noteInk(pc));
      const contrast = (Math.max(bg, ink) + 0.05) / (Math.min(bg, ink) + 0.05);
      expect(contrast).toBeGreaterThanOrEqual(3);
    },
  );

  it.each(['color-primary', 'radius-md', 'space-4', 'font-family', 'font-size-md'])(
    'defines --%s',
    (name) => {
      expect(tokens).toContain(`--${name}:`);
    },
  );
});
