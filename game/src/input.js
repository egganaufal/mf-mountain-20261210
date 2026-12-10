// input.js — keyboard turns: arrows, WASD and vi-keys, plus tactic/gear keys.
const MOVES = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
  k: [0, -1], j: [0, 1], h: [-1, 0], l: [1, 0],
  y: [-1, -1], u: [1, -1], b: [-1, 1], n: [1, 1],
};
export function keyToAction(key) {
  if (MOVES[key]) return { type: 'move', dx: MOVES[key][0], dy: MOVES[key][1] };
  if (['1', '2', '3', '4', '5'].includes(key)) return { type: 'tactical', key };
  if (key === 'e' || key === 'E') return { type: 'take' };
  if (key === 'U') return { type: 'use' };
  if (key === '.' || key === ' ') return { type: 'wait' };
  return null;
}
export function bindKeys(onAction, onRestart) {
  window.addEventListener('keydown', (ev) => {
    if (ev.target && ev.target.tagName === 'INPUT') return;
    if (ev.key === 'r' || ev.key === 'R') { onRestart(); return; }
    const action = keyToAction(ev.key);
    if (action) { ev.preventDefault(); onAction(action); }
  });
}
