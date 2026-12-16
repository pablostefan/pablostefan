// Header art: a phone assembled from contribution squares. The app parts on
// its screen start loose around it and snap into place ("loose parts become
// product"). Returns a 40x40 grid of { k: palette key, part: index | null }.
export function phoneArt() {
  const N = 40;
  const g = Array.from({ length: N }, () => Array(N).fill(null));
  let part = null;
  const set = (x, y, k) => { if (x >= 0 && x < N && y >= 0 && y < N) g[y][x] = { k, part }; };
  const rect = (x0, y0, x1, y1, k) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, k); };

  // Body with rounded corners, frame on its edge, side buttons.
  const L = 10, R = 29, T = 1, B = 38;
  rect(L, T, R, B, 'body');
  for (const [x, y] of [[L, T], [R, T], [L, B], [R, B], [L + 1, T], [R - 1, T], [L, T + 1], [R, T + 1], [L + 1, B], [R - 1, B], [L, B - 1], [R, B - 1]]) g[y][x] = null;
  for (let y = T; y <= B; y++) for (let x = L; x <= R; x++) {
    if (!g[y][x]) continue;
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => !g[y + dy]?.[x + dx])) g[y][x] = { k: 'frame', part: null };
  }
  rect(L - 1, 8, L - 1, 10, 'frame');
  rect(L - 1, 13, L - 1, 17, 'frame');
  rect(R + 1, 11, R + 1, 16, 'frame');

  // Screen, island, status bar.
  rect(12, 3, 27, 36, 'screen');
  rect(17, 4, 22, 5, 'body');
  rect(13, 4, 14, 4, 'ui2');
  rect(25, 4, 26, 4, 'ui2');

  const parts = [];
  const piece = (dx, dy, rot, draw) => { part = parts.length; parts.push({ dx, dy, rot }); draw(); part = null; };

  // 0. Flutter logo.
  piece(-118, -10, -14, () => {
    const logo = [
      '......aaa',
      '.....aaa.',
      '....aaa..',
      '...aaa...',
      '..aaa....',
      '.aaa..aaa',
      '..a..aaa.',
      '....aaa..',
      '.....ddd.',
      '......ddd',
    ];
    logo.forEach((row, y) => [...row].forEach((c, x) => c !== '.' && set(15 + x, 8 + y, c === 'a' ? 'accent' : 'accentDim')));
  });
  // 1-3. List rows.
  [[21, 118, -18, 10], [25, -112, 24, -8], [29, 112, 40, 12]].forEach(([y, dx, dy, rot], i) =>
    piece(dx, dy, rot, () => {
      rect(13, y, 14, y + 1, i === 0 ? 'accent' : 'ui2');
      rect(16, y, 25, y, 'ui2');
      rect(16, y + 1, 21, y + 1, 'ui1');
    }));
  // 4. Tab bar.
  piece(0, 70, 0, () => {
    rect(13, 32, 26, 32, 'ui1');
    [14, 18, 22, 25].forEach((x, i) => rect(x, 34, x, 34, i === 0 ? 'accent' : 'ui2'));
  });

  // A few spare parts that never made it in.
  [[3, 6, 'ui1'], [5, 31, 'ui1'], [36, 5, 'ui1'], [34, 34, 'ui1'], [37, 20, 'accentDim']].forEach(([x, y, k]) => set(x, y, k));
  return { size: N, cells: g, parts };
}
