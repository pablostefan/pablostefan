// Header art: a phone assembled from contribution squares, with a few loose
// parts still floating around it ("loose parts become product").
// Returns a 40x40 grid of palette keys (null = empty square).
export function phoneArt() {
  const N = 40;
  const g = Array.from({ length: N }, () => Array(N).fill(null));
  const set = (x, y, k) => { if (x >= 0 && x < N && y >= 0 && y < N) g[y][x] = k; };
  const rect = (x0, y0, x1, y1, k) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, k); };

  // Body with rounded corners, then the frame on its edge.
  const L = 10, R = 29, T = 1, B = 38;
  rect(L, T, R, B, 'body');
  for (const [x, y] of [[L, T], [R, T], [L, B], [R, B], [L + 1, T], [R - 1, T], [L, T + 1], [R, T + 1], [L + 1, B], [R - 1, B], [L, B - 1], [R, B - 1]]) g[y][x] = null;
  for (let y = T; y <= B; y++) for (let x = L; x <= R; x++) {
    if (!g[y][x]) continue;
    const edge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => !g[y + dy]?.[x + dx]);
    if (edge) g[y][x] = 'frame';
  }
  // Side buttons.
  rect(L - 1, 8, L - 1, 10, 'frame');
  rect(L - 1, 13, L - 1, 17, 'frame');
  rect(R + 1, 11, R + 1, 16, 'frame');

  // Screen.
  rect(12, 3, 27, 36, 'screen');
  rect(17, 4, 22, 5, 'body'); // island

  // App UI: status bar, hero card, list, tab bar.
  rect(13, 4, 14, 4, 'ui2');
  rect(25, 4, 26, 4, 'ui2');
  rect(13, 8, 26, 16, 'accent');
  // Chart inside the hero card.
  [[15, 14], [16, 13], [17, 14], [18, 12], [19, 12], [20, 11], [21, 12], [22, 10], [23, 10], [24, 9]].forEach(([x, y]) => {
    set(x, y, 'glow');
    for (let yy = y + 1; yy <= 15; yy++) set(x, yy, 'accentDim');
  });
  [19, 23, 27].forEach((y) => {
    rect(13, y, 14, y + 1, y === 19 ? 'accent' : 'ui2');
    rect(16, y, 25, y, 'ui2');
    rect(16, y + 1, 21, y + 1, 'ui1');
  });
  rect(13, 31, 26, 31, 'ui1');
  [14, 18, 22, 25].forEach((x, i) => rect(x, 34, x, 34, i === 0 ? 'accent' : 'ui2'));

  // Loose parts that have not snapped in yet.
  [[2, 6, 'accent'], [3, 7, 'accentDim'], [5, 3, 'ui2'], [1, 14, 'ui1'], [4, 20, 'accent'], [6, 26, 'ui2'], [2, 31, 'accentDim'], [5, 35, 'ui1'],
   [35, 4, 'ui2'], [37, 9, 'accent'], [33, 18, 'accentDim'], [36, 22, 'ui1'], [38, 28, 'accent'], [34, 33, 'ui2'], [37, 36, 'accentDim'], [32, 7, 'ui1']]
    .forEach(([x, y, k]) => set(x, y, k));
  return { size: N, cells: g };
}
