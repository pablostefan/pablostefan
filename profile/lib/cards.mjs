import { createHash } from 'node:crypto';
import * as icons from 'simple-icons';
import { Card, KF, r, wrap } from './svg.mjs';
import { pixelWord } from './pixelfont.mjs';

const anim = (name, delayCls) => `a ${name} ${delayCls}`;

// Seeded random so the "random" contribution graph is the same on every run
// (a new commit every day only when real numbers change).
function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

/* ───────────────────────── 1. Header ───────────────────────── */
export function header(theme, cfg, art) {
  const c = new Card(1280, 420, theme, { period: 13 });
  c.css.push(KF.pop, KF.fade,
    '@keyframes bg{0%{opacity:0}3%{opacity:1}20%{opacity:1}30%{opacity:.28}84%{opacity:.28}90%,100%{opacity:0}}',
    `@keyframes sweep{0%,30%{transform:translateX(-260px)}46%,100%{transform:translateX(900px)}}`,
    '.pop{animation-name:pop}.fade{animation-name:fade}.bg{animation-name:bg}.sweep{animation-name:sweep;transform-box:view-box}');
  const t = theme;
  const out = [];

  // Art: a 40x40 grid of squares, 9px pitch. Screen parts fly in and snap.
  const fx = 30, fy = 30, fp = 9, fs = 7.6;
  const N = art.size;
  const groups = art.parts.map(() => []);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const cell = art.cells[y][x];
      const px = fx + x * fp, py = fy + y * fp;
      if (!cell || cell.part != null) {
        out.push(`<rect x="${px}" y="${py}" width="${fs}" height="${fs}" rx="1.6" fill="${t.empty}"/>`);
      }
      if (!cell) continue;
      if (cell.part != null) {
        groups[cell.part].push(`<rect x="${px}" y="${py}" width="${fs}" height="${fs}" rx="1.6" fill="${t.art[cell.k]}"/>`);
      } else {
        const d = c.delay(0.15 + (y * 1.4 + Math.abs(x - 19.5)) * 0.022);
        out.push(`<rect class="${anim('pop', d)}" x="${px}" y="${py}" width="${fs}" height="${fs}" rx="1.6" fill="${t.art[cell.k]}"/>`);
      }
    }
  }
  art.parts.forEach((p, i) => {
    const off = `translate(${p.dx}px,${p.dy}px) rotate(${p.rot}deg)`;
    c.css.push(`@keyframes fly${i}{0%{opacity:0;transform:${off} scale(.5)}5%{opacity:1;transform:${off}}14%{transform:${off}}24%{transform:none}84%{opacity:1;transform:none}90%,100%{opacity:0;transform:none}}.fly${i}{animation-name:fly${i}}`);
    out.push(`<g class="${anim('fly' + i, c.delay(1.2 + i * 0.35))}">${groups[i].join('')}</g>`);
  });

  // Name on a contribution graph.
  const gx = 436, gy = 62, gp = 16, gs = 13, cols = 49, rows = 9;
  const word = pixelWord(cfg.headerName);
  const off = { x: 1, y: 1 };
  const lit = new Set(word.cells.map((p) => `${p.x + off.x},${p.y + off.y}`));
  const rand = rng(cfg.username.length * 7919 + 17);
  const nameRects = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const px = gx + x * gp, py = gy + y * gp;
      const v = rand();
      const lvl = v < 0.42 ? 0 : v < 0.68 ? 1 : v < 0.86 ? 2 : v < 0.96 ? 3 : 4;
      const d = c.delay(0.1 + rand() * 0.9);
      out.push(`<rect class="${anim('bg', d)}" style="opacity:.28" x="${px}" y="${py}" width="${gs}" height="${gs}" rx="2.4" fill="${t.levels[lvl]}"/>`);
      if (lit.has(`${x},${y}`)) {
        nameRects.push(`<rect x="${px}" y="${py}" width="${gs}" height="${gs}" rx="2.4"/>`);
        const nd = c.delay(2.1 + x * 0.06 + y * 0.012);
        out.push(`<rect class="${anim('pop', nd)}" x="${px}" y="${py}" width="${gs}" height="${gs}" rx="2.4" fill="${t.accent}"/>`);
      }
    }
  }
  // Soft light sweeping across the lit squares.
  out.push(`<defs><clipPath id="nm">${nameRects.join('')}</clipPath><linearGradient id="sw" x1="0" x2="1"><stop offset="0" stop-color="${t.glow}" stop-opacity="0"/><stop offset=".5" stop-color="${t.glow}" stop-opacity=".95"/><stop offset="1" stop-color="${t.glow}" stop-opacity="0"/></linearGradient></defs>`);
  out.push(`<g clip-path="url(#nm)"><rect class="a sweep ${c.delay(0)}" x="${gx}" y="${gy}" width="180" height="${rows * gp}" fill="url(#sw)" transform="translate(-260 0)"/></g>`);

  // Role, place, tagline.
  const ty = gy + rows * gp + 58;
  const fd = c.delay(2.6);
  out.push(`<g class="${anim('fade', fd)}">`);
  out.push(c.text(gx + 1, ty, cfg.role, { font: 'sans', weight: 400, size: 34, ls: -0.6 }));
  out.push(c.text(gx + 2, ty + 38, `@ ${cfg.company}  ·  ${cfg.location}`, { size: 15, fill: t.muted, ls: 0.4 }));
  out.push('</g>');
  out.push(`<g class="${anim('fade', c.delay(3.1))}">`);
  out.push(`<rect x="${gx + 2}" y="${ty + 66}" width="10" height="10" rx="2" fill="${t.accent}"/>`);
  out.push(c.text(gx + 22, ty + 76, cfg.tagline, { size: 15, fill: t.accent, ls: 0.3 }));
  out.push('</g>');
  out.push(c.text(1250, 46, `github.com/${cfg.username}`, { size: 12, fill: t.muted, anchor: 'end', ls: 0.6 }));
  return c.add(...out);
}

/* ───────────────────────── 2. About: git log ───────────────────────── */
export function about(theme, cfg) {
  const rows = cfg.about;
  const lh = 46;
  const top = 78;
  const h = top + rows.length * lh + 22;
  const c = new Card(1280, h, theme, { title: 'git log --graph --oneline --author=pablo', period: 12 });
  const t = theme;
  const len = (rows.length - 1) * lh;
  c.css.push(KF.fade, KF.pop,
    `@keyframes draw{0%{stroke-dashoffset:${len}}22%{stroke-dashoffset:0}84%{stroke-dashoffset:0;opacity:1}90%,100%{stroke-dashoffset:0;opacity:0}}`,
    `.fade{animation-name:fade}.pop{animation-name:pop}.draw{animation-name:draw;stroke-dasharray:${len};animation-timing-function:linear}`);
  const x0 = 46;
  const out = [`<line class="a draw ${c.delay(0.2)}" x1="${x0}" y1="${top}" x2="${x0}" y2="${top + len}" stroke="${t.accent}" stroke-width="2"/>`];
  rows.forEach((row, i) => {
    const y = top + i * lh;
    const d = c.delay(0.2 + i * 0.36);
    const hash = createHash('sha1').update(row.message).digest('hex').slice(0, 7);
    out.push(`<rect class="${anim('pop', d)}" x="${x0 - 7}" y="${y - 7}" width="14" height="14" rx="3" fill="${i === 0 ? t.accent : t.card}" stroke="${t.accent}" stroke-width="2"/>`);
    out.push(`<g class="${anim('fade', d)}">`);
    out.push(c.text(x0 + 30, y + 5, hash, { size: 15, fill: t.accent }));
    let mx = x0 + 30 + 7 * 9.1 + 16;
    if (i === 0) {
      out.push(c.text(mx, y + 5, '(HEAD -> main)', { size: 15, fill: t.muted, weight: 500 }));
      mx += 14 * 9.1 + 14;
    }
    out.push(c.text(mx, y + 5, row.message, { font: 'sans', size: 19, weight: 400 }));
    out.push(c.text(1250, y + 5, row.when, { size: 13, fill: t.muted, anchor: 'end', ls: 0.5 }));
    out.push('</g>');
  });
  return c.add(...out);
}

/* ───────────────────────── 3. Stack ───────────────────────── */
export function stack(theme, cfg) {
  const per = 8, size = 138, gap = 14;
  const rowsN = Math.ceil(cfg.stack.length / per);
  const top = 60;
  const c = new Card(1280, top + rowsN * (size + gap) + 16, theme, { title: 'cat stack.lock', period: 12 });
  const t = theme;
  c.add(`<rect x="1164" y="25" width="7" height="7" rx="1.4" fill="${t.accent}"/>`, c.text(1250, 32.5, 'EVERY DAY', { size: 11, fill: t.muted, anchor: 'end', ls: 1 }));
  c.css.push(KF.flip, '.flip{animation-name:flip}');
  const x0 = (1280 - (per * size + (per - 1) * gap)) / 2;
  const out = [];
  cfg.stack.forEach((s, i) => {
    const col = i % per, row = Math.floor(i / per);
    const x = x0 + col * (size + gap), y = top + row * (size + gap);
    const d = c.delay(0.2 + i * 0.12);
    out.push(`<g class="${anim('flip', d)}">`);
    out.push(`<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="10" fill="${t.tile}" stroke="${t.border}"/>`);
    if (s.daily) out.push(`<rect x="${x + 12}" y="${y + 12}" width="6" height="6" rx="1.2" fill="${t.accent}"/>`);
    out.push(iconAt(s.icon, x + size / 2 - 22, y + 32, 44, s.daily ? t.accent : t.ink, c));
    out.push(c.text(x + size / 2, y + size - 22, s.name, { size: 13, fill: s.daily ? t.ink : t.muted, anchor: 'middle', ls: 0.4 }));
    out.push('</g>');
  });
  return c.add(...out);
}

function iconAt(slug, x, y, size, fill, card) {
  const key = 'si' + slug.charAt(0).toUpperCase() + slug.slice(1);
  const ic = icons[key];
  if (ic) return `<g transform="translate(${r(x)} ${r(y)}) scale(${r(size / 24)})"><path d="${ic.path}" fill="${fill}"/></g>`;
  // Not in simple-icons (e.g. LinkedIn): a simple drawn mark.
  const label = slug === 'linkedin' ? 'in' : slug.slice(0, 2);
  return `<rect x="${r(x + 1)}" y="${r(y + 1)}" width="${size - 2}" height="${size - 2}" rx="${size * 0.18}" fill="none" stroke="${fill}" stroke-width="${r(size / 14)}"/>` +
    card.text(x + size / 2, y + size * 0.72, label, { font: 'sans', weight: 500, size: size * 0.55, fill, anchor: 'middle' });
}

/* ───────────────────────── 4. Stats ───────────────────────── */
export function stats(theme, data, sample) {
  const c = new Card(630, 380, theme, { title: 'git shortlog -sn --all', period: 12 });
  const t = theme;
  c.css.push(KF.drop, KF.fade, '.drop{animation-name:drop}.fade{animation-name:fade}');
  const items = [
    ['commits', data.totals.commits],
    ['pull requests', data.totals.pullRequests],
    ['issues', data.totals.issues],
    ['stars', data.totals.stars],
    ['repos', data.totals.repos],
  ];
  const max = Math.max(...items.map((i) => i[1]), 1);
  const bw = 3, bs = 17, bg = 3, maxRows = 9;
  const tw = bw * bs + (bw - 1) * bg;
  const span = (630 - 60) / items.length;
  const base = 318;
  const out = [];
  items.forEach(([label, n], i) => {
    const blocks = n <= 0 ? 0 : Math.max(1, Math.round((Math.log10(n + 1) / Math.log10(max + 1)) * bw * maxRows));
    const cx = 30 + span * i + span / 2;
    const x0 = cx - tw / 2;
    for (let b = 0; b < blocks; b++) {
      const row = Math.floor(b / bw), col = b % bw;
      const y = base - (row + 1) * (bs + bg);
      const lvl = Math.min(4, 1 + Math.floor((row / maxRows) * 4));
      const d = c.delay(0.2 + i * 0.25 + b * 0.05);
      out.push(`<rect class="${anim('drop', d)}" x="${r(x0 + col * (bs + bg))}" y="${y}" width="${bs}" height="${bs}" rx="2.6" fill="${t.levels[lvl]}"/>`);
    }
    if (!blocks) out.push(`<rect x="${r(x0)}" y="${base - bs - bg}" width="${tw}" height="${bs}" rx="2.6" fill="none" stroke="${t.border}" stroke-dasharray="3 3"/>`);
    const topY = base - Math.ceil(blocks / bw) * (bs + bg) - (blocks ? 14 : 34);
    out.push(`<g class="${anim('fade', c.delay(0.5 + i * 0.25 + blocks * 0.05))}">`);
    out.push(c.text(cx, topY, fmt(n), { font: 'sans', weight: 400, size: 28, anchor: 'middle', ls: -0.5 }));
    out.push('</g>');
    out.push(c.text(cx, base + 30, label.toUpperCase(), { size: 10.5, fill: t.muted, anchor: 'middle', ls: 1 }));
  });
  return c.add(...out);
}

const fmt = (n) => (n >= 10000 ? (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k' : n.toLocaleString('en-US'));

/* ───────────────────────── 5. Languages ───────────────────────── */
export function languages(theme, data, cfg) {
  const c = new Card(630, 380, theme, { title: 'linguist --breakdown', period: 12 });
  const t = theme;
  c.css.push(KF.pop, KF.fade, '.pop{animation-name:pop}.fade{animation-name:fade}');
  const entries = Object.entries(data.languages).sort((a, b) => b[1] - a[1]);
  const total = entries.reduce((a, e) => a + e[1], 0) || 1;
  const top = entries.slice(0, 5);
  const rest = entries.slice(5).reduce((a, e) => a + e[1], 0);
  const list = top.map(([n, v]) => ({ name: n, v }));
  if (rest) list.push({ name: 'Other', v: rest });
  // Largest remainder, so the squares add up to exactly 100.
  const raw = list.map((l) => (l.v / total) * 100);
  const sq = raw.map(Math.floor);
  let left = 100 - sq.reduce((a, b) => a + b, 0);
  raw.map((v, i) => [v - Math.floor(v), i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => left-- > 0 && sq[i]++);
  list.forEach((l, i) => Object.assign(l, { squares: sq[i], color: cfg.languageColors?.[l.name] ?? t.langs[l.name === 'Other' ? 5 : i] }));

  const out = [];
  const gx = 30, gy = 66, p = 26, s = 22;
  let k = 0;
  list.forEach((l) => {
    for (let j = 0; j < l.squares; j++, k++) {
      const x = k % 10, y = Math.floor(k / 10);
      out.push(`<rect class="${anim('pop', c.delay(0.2 + k * 0.028))}" x="${gx + x * p}" y="${gy + y * p}" width="${s}" height="${s}" rx="3" fill="${l.color}"/>`);
    }
  });
  const lx = 330;
  list.forEach((l, i) => {
    const y = 84 + i * 44;
    out.push(`<g class="${anim('fade', c.delay(0.4 + i * 0.3))}">`);
    out.push(`<rect x="${lx}" y="${y - 11}" width="12" height="12" rx="2.4" fill="${l.color}"/>`);
    out.push(c.text(lx + 24, y, l.name, { font: 'sans', size: 18 }));
    out.push(c.text(600, y, `${l.squares}%`, { size: 14, fill: t.muted, anchor: 'end' }));
    out.push('</g>');
  });
  out.push(c.text(lx, 352, '1 SQUARE = 1% OF PUBLIC CODE', { size: 10, fill: t.muted, ls: 0.8 }));
  return c.add(...out);
}

/* ───────────────────────── 6. Streak ───────────────────────── */
export function streak(theme, data) {
  const c = new Card(1280, 300, theme, { title: 'git log --since="1 year ago" | streak', period: 14 });
  const t = theme;
  c.css.push(KF.pop, KF.fade,
    '@keyframes lit{0%{opacity:0;transform:scale(.4)}3%{opacity:1;transform:scale(1.25)}6%{transform:scale(1)}84%{opacity:1;transform:scale(1)}90%,100%{opacity:0}}',
    '.pop{animation-name:pop}.fade{animation-name:fade}.lit{animation-name:lit}');
  const days = data.calendar;
  const nz = days.map((d) => d.count).filter((n) => n > 0).sort((a, b) => a - b);
  const q = (f) => nz[Math.min(nz.length - 1, Math.floor(nz.length * f))] ?? 1;
  const [q1, q2, q3] = [q(0.25), q(0.5), q(0.75)];
  const level = (n) => (n <= 0 ? 0 : n <= q1 ? 1 : n <= q2 ? 2 : n <= q3 ? 3 : 4);

  const s = calcStreaks(days);
  const gx = 30, gy = 86, p = 16.6, cs = 13.4;
  const firstDow = new Date(days[0].date + 'T00:00:00Z').getUTCDay();
  const longest = new Set(s.longest.days);
  const out = [];
  let lastMonth = -1;
  days.forEach((d, i) => {
    const idx = i + firstDow;
    const col = Math.floor(idx / 7), row = idx % 7;
    const x = gx + col * p, y = gy + row * p;
    const m = new Date(d.date + 'T00:00:00Z').getUTCMonth();
    if (row === 0 && m !== lastMonth && col < 52) {
      lastMonth = m;
      out.push(c.text(x, gy - 12, MONTHS[m], { size: 10.5, fill: t.muted, ls: 0.6 }));
    }
    out.push(`<rect class="${anim('pop', c.delay(0.1 + col * 0.03 + row * 0.01))}" x="${r(x)}" y="${r(y)}" width="${cs}" height="${cs}" rx="2.2" fill="${t.levels[level(d.count)]}"/>`);
    if (longest.has(d.date)) {
      const k = s.longest.days.indexOf(d.date);
      out.push(`<rect class="${anim('lit', c.delay(2.4 + k * Math.min(0.35, 4 / s.longest.days.length)))}" x="${r(x - 1.5)}" y="${r(y - 1.5)}" width="${cs + 3}" height="${cs + 3}" rx="3" fill="${t.glow}" stroke="${t.accent}" stroke-width="1.5"/>`);
    }
  });

  const sx = 1000;
  const block = (y, value, label, sub, accent, d) =>
    `<g class="${anim('fade', c.delay(d))}">` +
    c.text(sx, y, value, { font: 'sans', weight: 400, size: 34, fill: accent ? t.accent : t.ink, ls: -0.6 }) +
    c.text(sx + 2, y + 20, label.toUpperCase(), { size: 10.5, fill: t.muted, ls: 0.9 }) +
    (sub ? c.text(1250, y, sub, { size: 11.5, fill: t.muted, anchor: 'end' }) : '') +
    '</g>';
  out.push(`<line x1="${sx - 26}" y1="70" x2="${sx - 26}" y2="270" stroke="${t.border}"/>`);
  out.push(block(104, fmt(s.total), 'contributions, last year', '', false, 0.6));
  out.push(block(174, `${s.current.length}d`, 'current streak', range(s.current), false, 1.0));
  out.push(block(244, `${s.longest.days.length}d`, 'longest streak', range({ start: s.longest.days[0], end: s.longest.days.at(-1) }), true, 1.4));

  const ly = gy + 7 * p + 26;
  out.push(c.text(gx, ly, 'LESS', { size: 10, fill: t.muted, ls: 0.8 }));
  t.levels.forEach((col, i) => out.push(`<rect x="${gx + 40 + i * 16}" y="${ly - 10}" width="12" height="12" rx="2" fill="${col}"/>`));
  out.push(c.text(gx + 40 + 5 * 16 + 6, ly, 'MORE', { size: 10, fill: t.muted, ls: 0.8 }));
  out.push(`<rect x="${gx + 190}" y="${ly - 11.5}" width="15" height="15" rx="3" fill="${t.glow}" stroke="${t.accent}" stroke-width="1.5"/>`);
  out.push(c.text(gx + 214, ly, 'LONGEST STREAK', { size: 10, fill: t.muted, ls: 0.8 }));
  return c.add(...out);
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function range(s) {
  if (!s.start) return '—';
  const f = (d) => { const x = new Date(d + 'T00:00:00Z'); return `${MONTHS[x.getUTCMonth()]} ${x.getUTCDate()}`; };
  return s.start === s.end ? f(s.start) : `${f(s.start)} – ${f(s.end)}`;
}

export function calcStreaks(days) {
  let best = [], cur = [];
  for (const d of days) {
    if (d.count > 0) {
      cur.push(d.date);
      if (cur.length > best.length) best = [...cur];
    } else cur = [];
  }
  // Current streak: counts today only if it already has contributions.
  let i = days.length - 1;
  if (days[i]?.count === 0) i--;
  let len = 0;
  while (i - len >= 0 && days[i - len].count > 0) len++;
  const current = len ? { start: days[i - len + 1].date, end: days[i].date, length: len } : { length: 0 };
  return { total: days.reduce((a, d) => a + d.count, 0), longest: { days: best }, current };
}

/* ───────────────────────── 7. Projects ───────────────────────── */
export function projectsHeading(theme, cfg) {
  const c = new Card(1280, 74, theme, { period: 12 });
  const t = theme;
  c.css.push(KF.pop, '.pop{animation-name:pop}');
  const out = [
    `<rect x="24" y="31" width="8" height="8" rx="1.5" fill="${t.accent}"/>`,
    c.text(42, 41, 'ls ~/projects --featured', { size: 14, fill: t.ink, ls: 0.4 }),
    c.text(1250, 41, `${cfg.projects.length} repos`, { size: 12, fill: t.muted, anchor: 'end', ls: 0.6 }),
  ];
  for (let i = 0; i < 24; i++) {
    out.push(`<rect class="${anim('pop', c.delay(0.2 + i * 0.05))}" x="${700 + i * 18}" y="30" width="12" height="12" rx="2" fill="${t.levels[1 + ((i * 7) % 4)]}"/>`);
  }
  return c.add(...out);
}

export function project(theme, p, i) {
  const c = new Card(630, 210, theme, { period: 12 });
  const t = theme;
  c.css.push(KF.fade, KF.pop, '.fade{animation-name:fade}.pop{animation-name:pop}');
  const out = [];
  out.push(c.text(28, 52, p.name, { font: 'sans', weight: 500, size: 24, ls: -0.3 }));
  out.push(c.text(602, 50, '↗', { font: 'sans', size: 20, fill: t.accent, anchor: 'end' }));
  wrap(p.description, 66).slice(0, 3).forEach((line, k) => out.push(c.text(28, 86 + k * 22, line, { font: 'sans', size: 15.5, fill: t.muted })));
  const by = 178;
  out.push(`<rect x="28" y="${by - 10}" width="11" height="11" rx="2" fill="${t.accent}"/>`);
  out.push(c.text(46, by, p.language, { size: 12.5 }));
  let x = 46 + p.language.length * 7.6 + 22;
  for (const tag of p.tags) {
    const w = tag.length * 6.6 + 18;
    out.push(`<rect x="${r(x)}" y="${by - 15}" width="${r(w)}" height="21" rx="4" fill="none" stroke="${t.border}"/>`);
    out.push(c.text(x + 9, by, tag, { size: 11, fill: t.muted }));
    x += w + 8;
  }
  for (let k = 0; k < 8; k++) {
    out.push(`<rect class="${anim('pop', c.delay(0.3 + i * 0.2 + k * 0.08))}" x="${600 - (7 - k) * 13 - 10}" y="${by - 10}" width="10" height="10" rx="2" fill="${t.levels[k < 2 + i ? 3 : 1]}"/>`);
  }
  return c.add(...out);
}

/* ───────────────────────── 8. Links ───────────────────────── */
export function link(theme, l, i) {
  const c = new Card(300, 96, theme, { period: 12 });
  const t = theme;
  c.css.push(KF.pop, '.pop{animation-name:pop}');
  const out = [iconAt(l.icon, 24, 34, 28, t.accent, c)];
  out.push(c.text(68, 46, l.name, { font: 'sans', weight: 500, size: 19 }));
  out.push(c.text(68, 66, l.label, { size: 11.5, fill: t.muted }));
  for (let k = 0; k < 3; k++) out.push(`<rect class="${anim('pop', c.delay(0.4 + i * 0.25 + k * 0.12))}" x="${250 + k * 9}" y="20" width="6" height="6" rx="1.2" fill="${t.levels[2 + k]}"/>`);
  return c.add(...out);
}

/* ───────────────────────── 9. Footer ───────────────────────── */
export function footer(theme) {
  const c = new Card(1280, 150, theme, { period: 12 });
  const t = theme;
  const n = 62;
  c.css.push(KF.pop, KF.fade,
    '@keyframes type{0%{transform:scaleX(1)}12%{transform:scaleX(0)}84%{transform:scaleX(0);opacity:1}90%,100%{transform:scaleX(1);opacity:1}}',
    '.pop{animation-name:pop}.fade{animation-name:fade}.type{animation-name:type;transform-origin:right;animation-timing-function:steps(22)}');
  const out = [];
  out.push(c.text(30, 52, '$', { size: 16, fill: t.accent }));
  out.push(c.text(50, 52, 'git push origin main', { size: 16 }));
  // A cover that shrinks to reveal the command one character at a time.
  out.push(`<rect class="a type ${c.delay(0.1)}" style="transform:scaleX(0)" x="48" y="34" width="200" height="24" fill="${t.card}"/>`);
  const by = 76;
  for (let k = 0; k < n; k++) {
    out.push(`<rect class="${anim('pop', c.delay(1.5 + k * 0.045))}" x="${30 + k * 19}" y="${by}" width="15" height="15" rx="2.4" fill="${t.levels[Math.min(4, 1 + Math.floor((k / n) * 4))]}"/>`);
  }
  out.push(`<g class="${anim('fade', c.delay(1.5 + n * 0.045))}">`);
  out.push(c.text(1250, by + 13, '100%', { size: 13, fill: t.muted, anchor: 'end' }));
  out.push('</g>');
  out.push(`<g class="${anim('fade', c.delay(1.8 + n * 0.045))}">`);
  out.push(c.text(30, 124, 'Everything up-to-date', { size: 15, fill: t.accent }));
  out.push(c.text(1250, 124, 'pablostefan.com.br', { size: 12, fill: t.muted, anchor: 'end', ls: 0.6 }));
  out.push('</g>');
  return c.add(...out);
}

/* ───────────────────────── Morphix: visual diff ───────────────────────── */
// A component drawn in squares on main and on a branch, and the squares that
// changed: what Morphix shows in review before a merge.
export function morphix(theme) {
  const W = 22, H = 13;
  const draw = (variant) => {
    const g = Array.from({ length: H }, () => Array(W).fill('tile'));
    const rect = (x0, y0, x1, y1, k) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) g[y][x] = k; };
    rect(1, 1, 3, 3, 'accent'); // avatar
    rect(5, 1, 16, 1, 'ui2'); // title
    rect(5, 3, variant ? 14 : 11, 3, 'ui1'); // subtitle
    rect(1, 6, 20, 6, 'ui1'); // divider
    const bw = variant ? 11 : 9;
    rect(1, 8, bw, 11, 'accent'); // button
    rect(3, 9, bw - 2, 10, 'glow'); // label
    if (variant) for (const [x, y] of [[1, 8], [bw, 8], [1, 11], [bw, 11]]) g[y][x] = 'tile'; // rounded corners
    rect(14, 9, 20, 10, variant ? 'accentDim' : 'ui2'); // switch track
    rect(variant ? 19 : 14, 8, variant ? 20 : 15, 11, variant ? 'accent' : 'ui1'); // knob
    return g;
  };
  const a = draw(false), b = draw(true);
  const changed = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (a[y][x] !== b[y][x]) changed.push([x, y]);
  const pct = ((changed.length / (W * H)) * 100).toFixed(1);

  const c = new Card(1280, 340, theme, { title: 'morphix diff main..feat/button-radius', period: 12 });
  const t = theme;
  const pal = { ...t.art, tile: t.tile };
  c.css.push(KF.pop, KF.fade,
    '@keyframes lit{0%{opacity:0;transform:scale(.3)}3%{opacity:1;transform:scale(1.35)}6%{transform:scale(1)}84%{opacity:1;transform:scale(1)}90%,100%{opacity:0}}',
    `@keyframes scan{0%,36%{opacity:0;transform:translateY(0)}38%{opacity:1}52%{opacity:1;transform:translateY(${H * 14}px)}54%,100%{opacity:0;transform:translateY(${H * 14}px)}}`,
    '.pop{animation-name:pop}.fade{animation-name:fade}.lit{animation-name:lit}.scan{animation-name:scan;animation-timing-function:linear;transform-box:view-box}');
  const p = 14, s = 11.6, py = 96;
  const xs = [40, 486, 932];
  const out = [];
  const labels = ['MAIN', 'FEAT/BUTTON-RADIUS', `DIFF · ${changed.length} SQUARES`];
  labels.forEach((l, i) => out.push(c.text(xs[i], py - 14, l, { size: 11, fill: i === 2 ? t.accent : t.muted, ls: 1 })));
  [a, b].forEach((grid, i) => {
    grid.forEach((row, y) => row.forEach((k, x) => {
      const d = c.delay(0.2 + i * 1.1 + (x + y) * 0.025);
      out.push(`<rect class="${anim('pop', d)}" x="${xs[i] + x * p}" y="${py + y * p}" width="${s}" height="${s}" rx="2" fill="${pal[k]}"/>`);
    }));
  });
  // Diff panel: the unchanged component as a faint ghost, changes lit.
  b.forEach((row, y) => row.forEach((k, x) => {
    out.push(`<rect x="${xs[2] + x * p}" y="${py + y * p}" width="${s}" height="${s}" rx="2" fill="${pal[k]}" opacity=".16"/>`);
  }));
  changed.forEach(([x, y], i) => {
    out.push(`<rect class="${anim('lit', c.delay(4.6 + y * 0.12 + i * 0.01))}" x="${xs[2] + x * p}" y="${py + y * p}" width="${s}" height="${s}" rx="2" fill="${t.accent}"/>`);
  });
  out.push(`<rect class="a scan ${c.delay(0)}" style="opacity:0" x="${xs[2] - 6}" y="${py - 2}" width="${W * p + 10}" height="2" fill="${t.accent}"/>`);
  // Arrows between panels.
  [xs[0] + W * p + 34, xs[1] + W * p + 34].forEach((x, i) => {
    for (let k = 0; k < 5; k++) out.push(`<rect class="${anim('pop', c.delay(1 + i * 1.6 + k * 0.08))}" x="${x + k * 14}" y="${py + 6 * p}" width="8" height="8" rx="1.6" fill="${t.levels[1 + Math.min(3, k)]}"/>`);
  });
  out.push(`<g class="${anim('fade', c.delay(5.4))}">`);
  out.push(c.text(40, 312, 'Visual review before merge: engineering, design and product look at the same diff.', { font: 'sans', size: 16, fill: t.muted }));
  out.push(c.text(1250, 312, `${pct}% of the component changed`, { size: 12.5, fill: t.accent, anchor: 'end' }));
  out.push('</g>');
  return c.add(...out);
}
