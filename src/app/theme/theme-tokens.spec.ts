/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Guards the color tokens declared in `src/styles.css`: the WCAG AA contrast of
 * every pair the "Accessible palette" requirement names, in both themes, and
 * that the dark override and the no-script fallback can't drift apart.
 *
 * Values are read from the CSS itself, so no color can change unnoticed.
 */

type Declarations = ReadonlyMap<string, string>;
type Rgb = readonly [number, number, number];

const STYLES = readFileSync(join(process.cwd(), 'src/styles.css'), 'utf8');
const TAILWIND_THEME = readFileSync(
  join(process.cwd(), 'node_modules/tailwindcss/theme.css'),
  'utf8',
);

/** Body of the block opened by the first match of `selector` (braces balanced). */
function blockBody(css: string, selector: RegExp): string {
  const match = selector.exec(css);
  if (!match) {
    throw new Error(`No block matches ${selector}`);
  }
  const open = css.indexOf('{', match.index + match[0].length - 1);
  let depth = 0;
  for (let i = open; i < css.length; i++) {
    if (css[i] === '{') depth++;
    if (css[i] === '}' && --depth === 0) {
      return css.slice(open + 1, i);
    }
  }
  throw new Error(`Unbalanced block for ${selector}`);
}

/** Custom properties declared directly in `body` (nested blocks ignored). */
function customProperties(body: string): Declarations {
  const flat = body.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\{[^{}]*\}/g, '');
  const declarations = new Map<string, string>();
  for (const [, name, value] of flat.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
    declarations.set(name, value.trim());
  }
  return declarations;
}

function themeBlocks(css: string) {
  return {
    light: customProperties(blockBody(css, /@theme\s*\{/)),
    dark: customProperties(blockBody(css, /:root\[data-theme='dark'\]\s*\{/)),
    fallback: customProperties(
      blockBody(
        blockBody(css, /@media\s*\(prefers-color-scheme:\s*dark\)\s*\{/),
        /:root:not\(\[data-theme\]\)\s*\{/,
      ),
    ),
  };
}

const PALETTE = customProperties(blockBody(TAILWIND_THEME, /@theme[^{]*\{/));

/** Resolves `var(--x)` chains against the Tailwind palette to a concrete color. */
function resolve(value: string): string {
  for (let depth = 0; depth < 10; depth++) {
    const ref = /^var\((--[\w-]+)\)$/.exec(value);
    if (!ref) {
      return value;
    }
    const next = PALETTE.get(ref[1]);
    if (next === undefined) {
      throw new Error(`Unknown palette variable ${ref[1]}`);
    }
    value = next;
  }
  throw new Error(`Variable chain too deep: ${value}`);
}

/** Linear-light sRGB of a `#rgb`, `#rrggbb` or `oklch(L% C H)` color, clipped to the gamut. */
function toLinearRgb(color: string): Rgb {
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(color);
  if (hex) {
    const digits = hex[1].length === 3 ? [...hex[1]].map((d) => d + d) : hex[1].match(/../g)!;
    const [r, g, b] = digits.map((d) => parseInt(d, 16) / 255).map(srgbToLinear);
    return [r, g, b];
  }
  const oklch = /^oklch\(\s*([\d.]+)%\s+([\d.]+)\s+([\d.]+)\s*\)$/.exec(color);
  if (oklch) {
    const l = Number(oklch[1]) / 100;
    const c = Number(oklch[2]);
    const h = (Number(oklch[3]) * Math.PI) / 180;
    return oklabToLinearRgb(l, c * Math.cos(h), c * Math.sin(h));
  }
  throw new Error(`Unsupported color: ${color}`);
}

function srgbToLinear(v: number): number {
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
}

function oklabToLinearRgb(l: number, a: number, b: number): Rgb {
  const l_ = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m_ = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s_ = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const clip = (v: number) => Math.min(1, Math.max(0, v));
  return [
    clip(4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_),
    clip(-1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_),
    clip(-0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_),
  ];
}

/** WCAG 2.x contrast ratio between two colors. */
function contrast(first: string, second: string): number {
  const luminance = ([r, g, b]: Rgb) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const [high, low] = [luminance(toLinearRgb(first)), luminance(toLinearRgb(second))].sort(
    (x, y) => y - x,
  );
  return (high + 0.05) / (low + 0.05);
}

const SURFACES = ['surface', 'surface-raised'];

/** [foreground, background, minimum ratio] from the "Accessible palette" requirement. */
const PAIRS: readonly (readonly [string, string, number])[] = [
  ...['text', 'text-muted', 'accent', 'accent-hover', 'error'].flatMap((fg) =>
    SURFACES.map((bg) => [fg, bg, 4.5] as const),
  ),
  ['on-accent', 'accent', 4.5],
  ['on-accent', 'accent-hover', 4.5],
  ...['focus', 'border-control'].flatMap((fg) => SURFACES.map((bg) => [fg, bg, 3] as const)),
];

const TOKENS = [
  'surface',
  'surface-raised',
  'text',
  'text-muted',
  'accent',
  'accent-hover',
  'on-accent',
  'focus',
  'border',
  'border-control',
  'error',
];

describe('color tokens', () => {
  const blocks = themeBlocks(STYLES);

  it('declares every token in the light and the dark theme', () => {
    for (const token of TOKENS) {
      expect(blocks.light.has(`--color-${token}`), `light --color-${token}`).toBe(true);
      expect(blocks.dark.has(`--color-${token}`), `dark --color-${token}`).toBe(true);
    }
  });

  for (const theme of ['light', 'dark'] as const) {
    describe(`${theme} theme contrast`, () => {
      // Dark inherits from light any token it doesn't override.
      const value = (token: string) =>
        resolve(blocks[theme].get(`--color-${token}`) ?? blocks.light.get(`--color-${token}`)!);

      it.each(PAIRS)('%s on %s is at least %d:1', (fg, bg, minimum) => {
        expect(contrast(value(fg), value(bg))).toBeGreaterThanOrEqual(minimum);
      });
    });
  }

  it('dark override and no-script fallback declare the same tokens and values', () => {
    expect(Object.fromEntries(blocks.fallback)).toEqual(Object.fromEntries(blocks.dark));
  });
});

describe('contrast helpers', () => {
  it('matches known WCAG ratios', () => {
    expect(contrast('#fff', '#000')).toBeCloseTo(21, 5);
    expect(contrast('#ffffff', '#767676')).toBeCloseTo(4.54, 2);
  });

  it('converts Tailwind oklch colors close to their sRGB hex', () => {
    // slate-400 is #90a1b9; its ratio on white is 2.6x:1 (too low for control borders).
    expect(contrast(resolve('var(--color-slate-400)'), '#fff')).toBeCloseTo(
      contrast('#90a1b9', '#fff'),
      1,
    );
  });

  it('detects drift between the dark block and the fallback', () => {
    const drifted = STYLES.replace(
      /(:root:not\(\[data-theme\]\)\s*\{[\s\S]*?--color-accent:\s*)[^;]+/,
      '$1var(--color-teal-400)',
    );
    const { dark, fallback } = themeBlocks(drifted);
    expect(Object.fromEntries(fallback)).not.toEqual(Object.fromEntries(dark));
  });

  it('detects a failing color', () => {
    const failing = STYLES.replace(
      /(@theme\s*\{[\s\S]*?--color-text-muted:\s*)[^;]+/,
      '$1var(--color-slate-400)',
    );
    const muted = resolve(themeBlocks(failing).light.get('--color-text-muted')!);
    expect(contrast(muted, resolve('var(--color-white)'))).toBeLessThan(4.5);
  });
});
