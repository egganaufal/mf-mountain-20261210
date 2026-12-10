// regions.js — the nine named regions of the pass, numbered along the climbing snake 1..9.
export const COLS = 3, ROWS = 3, RW = 18, RH = 10;
export const W = COLS * RW, H = ROWS * RH; // 54 x 30 map
// Snake numbering: bottom row 1-2-3, middle row 6-5-4, top row 7-8-9 (the climb zigzags).
const NUMBER_AT = [[7, 8, 9], [6, 5, 4], [1, 2, 3]]; // [row from top][col]
export const REGION_NAMES = {
  1: 'Trailhead Pines', 2: 'Meltwater Ford', 3: 'Scree Apron',
  4: 'Windgap Shelf', 5: 'The Narrow Bridge', 6: 'Lantern Hollow',
  7: 'Icefall Steps', 8: 'Curse Stones', 9: 'Summit Shrine',
};
export const REGION_FLAVOUR = {
  1: 'pines and the gate home', 2: 'cold streams cross the trail', 3: 'loose scree slides underfoot',
  4: 'wind shoves the unwary', 5: 'one plank wide over the drop', 6: 'a hollow dark at noon',
  7: 'blue ice, polished by storms', 8: 'old stones mutter hexes', 9: 'the pass tops out here',
};
export function regionNumberAt(x, y) {
  const col = Math.min(COLS - 1, Math.max(0, Math.floor(x / RW)));
  const row = Math.min(ROWS - 1, Math.max(0, Math.floor(y / RH)));
  return NUMBER_AT[row][col];
}
export function regionCentre(n) {
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++)
    if (NUMBER_AT[r][c] === n) return { x: c * RW + (RW >> 1), y: r * RH + (RH >> 1) };
  return { x: 0, y: 0 };
}
export function regionName(n) { return REGION_NAMES[n]; }
export function regionLabel(n) { return `Region ${n}/9 — ${REGION_NAMES[n]}`; }
