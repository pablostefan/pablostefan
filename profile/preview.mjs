// Local preview: the README's cards in dark and light at GitHub's README width.
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const md = await readFile(path.join(dir, '..', 'README.md'), 'utf8');
const body = (mode) => md
  .replace(/<!--.*?-->/gs, '')
  .replace(/<source[^>]*>/g, '')
  .replaceAll('./profile/cards/light/', `./cards/${mode}/`);
const page = `<!doctype html><meta charset="utf-8"><title>Profile preview</title>
<style>body{margin:0;display:flex;gap:40px;padding:40px;background:#888;font-family:sans-serif}
.col{width:830px;padding:24px;border-radius:8px}.dark{background:#0d1117}.light{background:#fff}
p{margin:0 0 12px}img{vertical-align:top}h2{font:600 14px sans-serif;margin:0 0 16px}.dark h2{color:#e6edf3}</style>
<div class="col dark"><h2>dark</h2>${body('dark')}</div><div class="col light"><h2>light</h2>${body('light')}</div>`;
await writeFile(path.join(dir, 'preview.html'), page);
console.log('Open profile/preview.html');
