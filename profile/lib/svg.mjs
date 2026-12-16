import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import subsetFont from 'subset-font';

const require = createRequire(import.meta.url);

// Núcleo palette (same tokens as pablostefan.com.br). Dark is the main look;
// light exists so the profile still reads on GitHub's light theme.
export const THEMES = {
  dark: {
    card: '#0A0C10',
    tile: '#11141A',
    border: '#2A2F38',
    ink: '#ECEBE6',
    muted: '#8A93A1',
    accent: '#FF5A1F',
    glow: '#FFB08A',
    empty: '#161A21',
    // contribution levels: empty, 1..4
    levels: ['#161A21', '#4A1E0F', '#8A2F12', '#D9461A', '#FF7A45'],
    // header art: a phone made of squares
    art: { frame: '#4A5160', body: '#1D2128', screen: '#0E1014', ui1: '#252A33', ui2: '#3D4450', accent: '#FF5A1F', accentDim: '#8A2F12', glow: '#FFC2A3' },
    langs: ['#FF5A1F', '#FF9A6B', '#A8360E', '#ECEBE6', '#8A93A1', '#3A4150'],
  },
  light: {
    card: '#F6F4EF',
    tile: '#EEEBE4',
    border: '#DCD7CD',
    ink: '#0A0C10',
    muted: '#5D6572',
    accent: '#FF5A1F',
    glow: '#FFD2BD',
    empty: '#E6E2DA',
    levels: ['#E6E2DA', '#FCD3BF', '#F8A27D', '#FF5A1F', '#B83A0C'],
    art: { frame: '#8A919C', body: '#D9D5CD', screen: '#FFFFFF', ui1: '#ECE9E3', ui2: '#C9CDD4', accent: '#FF5A1F', accentDim: '#FDBB9C', glow: '#FFF1EA' },
    langs: ['#FF5A1F', '#F7A07C', '#8E2B09', '#0A0C10', '#5D6572', '#C5CAD2'],
  },
};

const FONT_FILES = {
  'mono-400': '@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff2',
  'mono-500': '@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-500-normal.woff2',
  'sans-300': '@fontsource/hanken-grotesk/files/hanken-grotesk-latin-300-normal.woff2',
  'sans-400': '@fontsource/hanken-grotesk/files/hanken-grotesk-latin-400-normal.woff2',
  'sans-500': '@fontsource/hanken-grotesk/files/hanken-grotesk-latin-500-normal.woff2',
};
const FAMILY = { mono: 'Plex', sans: 'Hanken' };
const fontCache = new Map();

export const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * One SVG card. Collects the text it draws so each card embeds only the
 * glyphs it needs (GitHub loads README images without outside files).
 */
export class Card {
  constructor(width, height, theme, { title, period = 12 } = {}) {
    Object.assign(this, { width, height, theme, title, period });
    this.used = new Map(); // font key -> Set(chars)
    this.css = [];
    this.parts = [];
    this.delayClasses = new Map();
  }

  /** <text>. font: 'mono' | 'sans'. */
  text(x, y, str, { font = 'mono', weight = 400, size = 13, fill = this.theme.ink, anchor, cls, ls, extra = '' } = {}) {
    const key = `${font}-${weight}`;
    if (!this.used.has(key)) this.used.set(key, new Set());
    for (const ch of String(str)) this.used.get(key).add(ch);
    const a = anchor ? ` text-anchor="${anchor}"` : '';
    const c = cls ? ` class="${cls}"` : '';
    const l = ls != null ? ` letter-spacing="${ls}"` : '';
    return `<text x="${r(x)}" y="${r(y)}" font-family="${FAMILY[font]}${key}" font-weight="${weight}" font-size="${size}" fill="${fill}"${a}${c}${l}${extra}>${esc(str)}</text>`;
  }

  /** Class name carrying an animation-delay, shared by everything with that delay. */
  delay(seconds) {
    const s = Math.round(seconds * 100) / 100;
    if (!this.delayClasses.has(s)) this.delayClasses.set(s, `d${this.delayClasses.size}`);
    return this.delayClasses.get(s);
  }

  add(...p) {
    this.parts.push(...p);
    return this;
  }

  /** Card frame: background, border, optional terminal-like title. */
  frame() {
    const t = this.theme;
    const out = [`<rect x="0.5" y="0.5" width="${this.width - 1}" height="${this.height - 1}" rx="14" fill="${t.card}" stroke="${t.border}"/>`];
    if (this.title) {
      out.push(`<rect x="24" y="24" width="8" height="8" rx="1.5" fill="${t.accent}"/>`);
      out.push(this.text(42, 32.5, this.title, { size: 12, fill: t.muted, ls: 0.6 }));
    }
    return out.join('');
  }

  async render({ sample = false } = {}) {
    const t = this.theme;
    if (sample) this.parts.push(this.text(this.width - 24, 32.5, 'SAMPLE DATA', { size: 11, fill: t.accent, anchor: 'end', ls: 1 }));
    const body = this.parts.join('');
    const faces = [];
    for (const [key, chars] of this.used) {
      const sub = await subsetGlyphs(key, [...chars].join(''));
      faces.push(`@font-face{font-family:${FAMILY[key.split('-')[0]]}${key};src:url(data:font/woff2;base64,${sub}) format('woff2');font-weight:${key.split('-')[1]}}`);
    }
    const delays = [...this.delayClasses].map(([s, c]) => `.${c}{animation-delay:${s}s}`).join('');
    const css = [
      ...faces,
      `.a{animation-duration:${this.period}s;animation-iteration-count:infinite;animation-fill-mode:both;animation-timing-function:cubic-bezier(.2,.7,.1,1);transform-box:fill-box;transform-origin:center}`,
      ...this.css,
      delays,
      '@media (prefers-reduced-motion:reduce){.a,.a *{animation:none!important}}',
    ].join('');
    return [
      `<svg xmlns="http://www.w3.org/2000/svg" width="${this.width}" height="${this.height}" viewBox="0 0 ${this.width} ${this.height}" role="img">`,
      `<style>${css}</style>`,
      this.frame(),
      body,
      '</svg>',
    ].join('');
  }
}

async function subsetGlyphs(key, chars) {
  const cacheKey = `${key}:${chars}`;
  if (fontCache.has(cacheKey)) return fontCache.get(cacheKey);
  const buf = await readFile(require.resolve(FONT_FILES[key]));
  const out = (await subsetFont(buf, chars + ' ', { targetFormat: 'woff2' })).toString('base64');
  fontCache.set(cacheKey, out);
  return out;
}

export const r = (n) => Math.round(n * 100) / 100;

/** Keyframes shared by most cards: build, hold, clear. Times are % of the loop. */
export const KF = {
  pop: '@keyframes pop{0%{opacity:0;transform:scale(.2)}4%{opacity:1;transform:scale(1)}84%{opacity:1;transform:scale(1)}90%,100%{opacity:0;transform:scale(.2)}}',
  fade: '@keyframes fade{0%{opacity:0;transform:translateY(6px)}5%{opacity:1;transform:none}84%{opacity:1;transform:none}90%,100%{opacity:0}}',
  flip: '@keyframes flip{0%{opacity:0;transform:scaleX(0)}5%{opacity:1;transform:scaleX(1)}84%{opacity:1;transform:scaleX(1)}90%,100%{opacity:0;transform:scaleX(0)}}',
  drop: '@keyframes drop{0%{opacity:0;transform:translateY(-70px)}5%{opacity:1;transform:none}84%{opacity:1;transform:none}90%,100%{opacity:0;transform:translateY(8px)}}',
};

/** Text wrapping by character count (fonts are not measured server side). */
export function wrap(str, max) {
  const lines = [];
  let line = '';
  for (const w of str.split(/\s+/)) {
    if ((line + ' ' + w).trim().length > max) {
      lines.push(line);
      line = w;
    } else line = (line + ' ' + w).trim();
  }
  if (line) lines.push(line);
  return lines;
}
