/**
 * M-501 design-system guards: one token file, Geist only, no emoji or purple neon, GPU-only motion,
 * reduced-motion support, WCAG contrast on the core pairs, and the light-by-default header.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { App, DEFAULT_THEME, INFLECTION_URL } from '../App';
import { GUIDE_STEPS, QuickGuide } from '../components/QuickGuide';

const SRC = join(process.cwd(), 'src');
const read = (...p: string[]) => readFileSync(join(SRC, ...p), 'utf8');
const stripComments = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '');
const TOKENS = stripComments(read('styles', 'tokens.css'));
const APP_CSS = stripComments(read('styles', 'app.css'));

function files(dir: string, ext: RegExp): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? files(p, ext) : ext.test(p) ? [p] : [];
  });
}
const UI_FILES = files(join(SRC, 'components'), /\.tsx$/).concat(join(SRC, 'App.tsx'));

function block(css: string, selector: string): string {
  const start = css.indexOf(`${selector} {`);
  if (start < 0) throw new Error(`missing ${selector}`);
  return css.slice(start, css.indexOf('\n}', start));
}

function tokenValue(css: string, name: string): string {
  const m = new RegExp(`--${name}:\\s*([^;]+);`).exec(css);
  if (!m?.[1]) throw new Error(`missing --${name}`);
  return m[1].trim();
}

function luminance(hex: string): number {
  const n = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (b ?? 0);
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return ((hi ?? 0) + 0.05) / ((lo ?? 0) + 0.05);
}

describe('Single-file semantic theme (tokens.css)', () => {
  const light = block(TOKENS, ':root');
  const dark = block(TOKENS, ":root[data-theme='dark']");

  it('defines the Archival Editorial Light palette', () => {
    expect(tokenValue(light, 'bg')).toBe('#F6F5F1');
    expect(tokenValue(light, 'surface')).toBe('#FFFFFF');
    expect(tokenValue(light, 'surface-2')).toBe('#ECEAE3');
    expect(tokenValue(light, 'ink')).toBe('#14161A');
    expect(tokenValue(light, 'muted')).toBe('#5A616E');
    expect(tokenValue(light, 'accent')).toBe('#B8432B');
    expect([tokenValue(light, 'green'), tokenValue(light, 'amber'), tokenValue(light, 'red')]).toEqual(['#2E7D5B', '#B07D22', '#B83B2A']);
  });

  it('defines the Obsidian Dark palette matching Inflection', () => {
    expect(tokenValue(dark, 'bg')).toBe('#0F1115');
    expect(tokenValue(dark, 'surface')).toBe('#161920');
    expect(tokenValue(dark, 'surface-2')).toBe('#1D212B');
    expect(tokenValue(dark, 'ink')).toBe('#ECEAE4');
    expect(tokenValue(dark, 'accent')).toBe('#C84B31');
    expect([tokenValue(dark, 'green'), tokenValue(dark, 'amber'), tokenValue(dark, 'red')]).toEqual(['#4E9A76', '#C99A3E', '#D15340']);
  });

  it('keeps hex, rgba, font stacks and easing curves out of app.css and every component', () => {
    const banned = /#[0-9a-fA-F]{3,8}\b|rgba?\(|cubic-bezier\(|font-family:(?!\s*var\()/;
    expect(banned.test(APP_CSS)).toBe(false);
    const offenders = UI_FILES.filter((f) => /#[0-9a-fA-F]{6}\b|rgba?\(|cubic-bezier\(/.test(readFileSync(f, 'utf8')));
    expect(offenders).toEqual([]);
  });

  it('uses Geist and Geist Mono, never Inter or a serif display face', () => {
    expect(tokenValue(light, 'sans')).toMatch(/^'Geist Sans'/);
    expect(tokenValue(light, 'mono')).toMatch(/^'Geist Mono'/);
    for (const text of [TOKENS, APP_CSS, read('main.tsx'), ...UI_FILES.map((f) => readFileSync(f, 'utf8'))]) {
      expect(text).not.toMatch(/\bInter\b/);
      expect(text).not.toMatch(/var\(--serif\)/);
    }
    expect(read('main.tsx')).toMatch(/@fontsource\/geist-sans/);
    expect(read('main.tsx')).toMatch(/@fontsource\/geist-mono/);
    expect(APP_CSS).toMatch(/font-variant-numeric:\s*tabular-nums/);
  });

  it('has no purple or neon hues in any token', () => {
    const hexes = TOKENS.match(/#[0-9A-Fa-f]{6}\b/g) ?? [];
    expect(hexes.length).toBeGreaterThan(30);
    for (const hex of hexes) {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const sat = max === 0 ? 0 : (max - min) / max;
      let hue = 0;
      if (max !== min) {
        if (max === r) hue = (60 * ((g - b) / (max - min)) + 360) % 360;
        else if (max === g) hue = 60 * ((b - r) / (max - min)) + 120;
        else hue = 60 * ((r - g) / (max - min)) + 240;
      }
      const purple = hue >= 255 && hue <= 330 && sat > 0.2;
      expect(purple, `${hex} reads as purple`).toBe(false);
    }
    expect(APP_CSS).not.toMatch(/linear-gradient|radial-gradient|0 0 \d+px var\(--accent\)/);
  });

  it('meets WCAG AA (4.5:1) on the core text pairs in both themes', () => {
    for (const theme of [light, dark]) {
      const v = (n: string) => tokenValue(theme, n);
      expect(contrast(v('ink'), v('bg'))).toBeGreaterThanOrEqual(4.5);
      expect(contrast(v('muted'), v('bg'))).toBeGreaterThanOrEqual(4.5);
      expect(contrast(v('muted'), v('surface'))).toBeGreaterThanOrEqual(4.5);
      expect(contrast(v('muted'), v('surface-2'))).toBeGreaterThanOrEqual(4.5);
      expect(contrast(v('accent-text'), v('surface'))).toBeGreaterThanOrEqual(4.5);
      expect(contrast(v('accent-text'), v('bg'))).toBeGreaterThanOrEqual(4.5);
      expect(contrast(v('accent-ink'), v('accent'))).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe('Anti-slop: no emoji or dingbats in UI chrome', () => {
  it('uses inline SVG icons instead of emoji, dingbats and geometric glyphs', () => {
    const glyphs = /[\u{2600}-\u{27BF}\u{25A0}-\u{25FF}\u{1F300}-\u{1FAFF}\u{1F600}-\u{1F64F}\u{2B00}-\u{2BFF}]/u;
    const offenders = UI_FILES.filter((f) => glyphs.test(readFileSync(f, 'utf8')));
    expect(offenders).toEqual([]);
  });
});

describe('Emil Kowalski motion physics', () => {
  it('only ever transitions or animates transform and opacity', () => {
    const transitions = [...APP_CSS.matchAll(/transition:\s*([^;]+);/g)].map((m) => m[1] ?? '');
    expect(transitions.length).toBeGreaterThan(3);
    for (const t of transitions) {
      for (const part of t.split(',')) expect(part.trim().split(/\s+/)[0], t).toMatch(/^(transform|opacity)$/);
    }
    const frames = [...APP_CSS.matchAll(/@keyframes [\w-]+ \{([\s\S]*?)\n\}/g)].map((m) => m[1] ?? '');
    expect(frames.length).toBeGreaterThanOrEqual(4);
    for (const f of frames) {
      const props = [...f.matchAll(/^\s+([a-z-]+):/gm)].map((m) => m[1]);
      for (const p of props) expect(p).toMatch(/^(transform|opacity)$/);
    }
  });

  it('never scales from zero and uses the 0.97 press and 0.96 entrance', () => {
    expect(`${TOKENS}${APP_CSS}`).not.toMatch(/scale\(0\)/);
    expect(tokenValue(TOKENS, 'press-scale')).toBe('0.97');
    expect(tokenValue(TOKENS, 'press-ms')).toBe('120ms');
    expect(tokenValue(TOKENS, 'enter-scale')).toBe('0.96');
    expect(tokenValue(TOKENS, 'ease-out')).toBe('cubic-bezier(0.23, 1, 0.32, 1)');
    expect(APP_CSS).toMatch(/button:active:not\(:disabled\) \{\s*transform: scale\(var\(--press-scale\)\);/);
    expect(APP_CSS).toMatch(/animation: slide-in-right var\(--drawer-ms\)/);
  });

  it('respects prefers-reduced-motion by zeroing every duration and scale', () => {
    const m = /@media \(prefers-reduced-motion: reduce\) \{([\s\S]*?)\n\}/.exec(TOKENS);
    expect(m).not.toBeNull();
    const body = m?.[1] ?? '';
    for (const [k, v] of [['press-ms', '0ms'], ['enter-ms', '0ms'], ['drawer-ms', '0ms'], ['stagger-ms', '0ms'], ['press-scale', '1'], ['enter-scale', '1']]) {
      expect(body).toContain(`--${k}: ${v};`);
    }
  });
});

describe('Header, onboarding and the Inflection bridge', () => {
  it('defaults to the light theme', () => {
    expect(DEFAULT_THEME).toBe('light');
  });

  it('renders the Quick guide button, the theme toggle and a safe Inflection link', () => {
    const html = renderToString(createElement(App));
    expect(html).toContain('Quick guide');
    expect(html).toContain('aria-label="Switch to dark theme"');
    expect(INFLECTION_URL).toBe('https://sjonnala.github.io/inflection/');
    expect(html).toMatch(/<a class="chrome-link" href="https:\/\/sjonnala\.github\.io\/inflection\/" target="_blank" rel="noopener noreferrer">/);
    expect(html).not.toMatch(/[\u{2600}-\u{27BF}]/u);
  });

  it('explains the five areas in the 60-second guide as an accessible modal', () => {
    expect(GUIDE_STEPS.map((s) => s.title)).toEqual(['Mind map', '104 concepts', '5 labs', 'Case Gym', 'ELT playbook and routine']);
    const words = GUIDE_STEPS.map((s) => s.body).join(' ').split(/\s+/).length;
    expect(words).toBeLessThanOrEqual(220);
    const html = renderToString(createElement(QuickGuide, { onClose: () => {} }));
    expect(html).toContain('role="dialog"');
    expect(html).toContain('aria-modal="true"');
    expect(html).toContain('aria-label="Close quick guide"');
  });

  it('gives every lab the 40/60 input-rail and output-canvas split', () => {
    expect(block(APP_CSS, '.lab-columns')).toContain('grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);');
    for (const f of ['LinkerSandbox', 'DcfStudio', 'CapTableLab', 'OpsBottleneckLab', 'UnitEconomicsLab']) {
      expect(read('components', `${f}.tsx`), f).toContain('className="lab-columns"');
    }
  });
});
