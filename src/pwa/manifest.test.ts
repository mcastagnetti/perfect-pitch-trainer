import tokens from '@/styles/tokens.css?raw';
import { describe, expect, it } from 'vitest';
import { manifest } from './manifest';

function token(name: string): string {
  const match = new RegExp(`--${name}:\\s*(#[0-9a-f]{6})`, 'i').exec(tokens);
  if (!match?.[1]) throw new Error(`Token --${name} not found`);
  return match[1];
}

describe('web manifest', () => {
  it('installs as a standalone portrait app', () => {
    expect(manifest.display).toBe('standalone');
    expect(manifest.orientation).toBe('portrait');
  });

  it('takes its colors from the design tokens', () => {
    expect(manifest.theme_color).toBe(token('color-primary'));
    expect(manifest.background_color).toBe(token('color-bg'));
  });

  it('ships 192, 512 and maskable icons', () => {
    const find = (sizes: string, purpose: string) =>
      manifest.icons.find((icon) => icon.sizes === sizes && icon.purpose === purpose);
    expect(find('192x192', 'any')).toBeDefined();
    expect(find('512x512', 'any')).toBeDefined();
    expect(find('512x512', 'maskable')).toBeDefined();
  });
});
