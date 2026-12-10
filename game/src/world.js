// world.js — seeded generation of the nine-region pass, its one quest, clue and gear.
import { makeRng, compass } from './rng.js';
import { W, H, regionCentre, regionNumberAt, regionName } from './regions.js';
import { makeEnemy } from './enemies.js';

export const QUESTS = {
  relic: { glyph: '&', verb: 'Recover the relic', thing: 'the Sun Relic', gate: 'crampons', gateWhy: 'it glints beyond blue ice — crampons bite there' },
  curse: { glyph: '%', verb: 'Break the curse', thing: 'the Curse Stones', gate: 'ward', gateWhy: 'hexes guard it — carry a salt ward' },
  beast: { glyph: 'B', verb: 'Drive out the beast', thing: 'the Summit Beast', gate: 'axe', gateWhy: 'it lairs past the dark — light and an axe help' },
};
const TERRAIN_BY_REGION = { 1: '.', 2: '~', 3: ',', 4: '.', 5: '=', 6: 'D', 7: '*', 8: ',', 9: '*' };

export function tileAt(state, x, y) {
  if (x < 0 || y < 0 || x >= W || y >= H) return '#';
  return state.grid[y][x];
}
export function setTile(state, x, y, t) { if (x >= 0 && y >= 0 && x < W && y < H) state.grid[y][x] = t; }
export function isRock(t) { return t === '#' || t === '^'; }

function carve(state, x, y, t = '.') { if (!isRock(tileAt(state, x, y)) || true) setTile(state, x, y, t); }
function carveRoom(state, rng, cx, cy, rx, ry) {
  for (let y = cy - ry; y <= cy + ry; y++) for (let x = cx - rx; x <= cx + rx; x++) {
    const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
    if (d <= 1 && rng.chance(0.92)) carve(state, x, y);
  }
}
function carveCorridor(state, rng, a, b) { // L-shaped, 2 wide: regions stay connected
  let { x, y } = a;
  const step = () => { carve(state, x, y); carve(state, x + 1, y); carve(state, x, y + 1); };
  while (x !== b.x) { step(); x += Math.sign(b.x - x); }
  while (y !== b.y) { step(); y += Math.sign(b.y - y); }
  step();
}
function scatterTerrain(state, rng) {
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    if (state.grid[y][x] !== '.') continue;
    const r = regionNumberAt(x, y), t = TERRAIN_BY_REGION[r];
    if (t !== '.' && rng.chance(0.34)) state.grid[y][x] = t;
    else if (rng.chance(0.05)) state.grid[y][x] = ',';
  }
  // The narrow bridge: region 5's middle row is planks over a chasm.
  const c5 = regionCentre(5);
  for (let x = c5.x - 7; x <= c5.x + 7; x++) { setTile(state, x, c5.y, '='); setTile(state, x, c5.y - 1, 'v'); setTile(state, x, c5.y + 1, 'v'); }
}
function freeTileNear(state, rng, cx, cy, taken) {
  for (let tries = 0; tries < 200; tries++) {
    const x = cx + rng.int(-6, 6), y = cy + rng.int(-3, 3), t = tileAt(state, x, y);
    if (!isRock(t) && t !== 'v' && !taken.has(x + ',' + y)) { taken.add(x + ',' + y); return { x, y }; }
  }
  return { x: cx, y: cy };
}

export function generateWorld(seed) {
  const rng = makeRng(seed);
  const grid = Array.from({ length: H }, () => Array(W).fill('#'));
  const state = { seed, rng, grid, turn: 1, phase: 'out', log: [], changes: [], items: [], enemies: [] };
  for (let i = 0; i < 45; i++) setTile(state, rng.int(0, W - 1), rng.int(0, H - 1), '^');
  const centres = {};
  for (let n = 1; n <= 9; n++) {
    centres[n] = regionCentre(n);
    carveRoom(state, rng, centres[n].x, centres[n].y, 8, 4);
    carveRoom(state, rng, centres[n].x + rng.int(-4, 4), centres[n].y + rng.int(-2, 2), 5, 3);
  }
  for (let n = 1; n < 9; n++) carveCorridor(state, rng, centres[n], centres[n + 1]); // snake path 1→9
  carveCorridor(state, rng, centres[2], centres[5]); carveCorridor(state, rng, centres[4], centres[7]); // shortcuts
  scatterTerrain(state, rng);
  const taken = new Set();
  const start = { x: centres[1].x - 5, y: centres[1].y + 2 };
  taken.add(start.x + ',' + start.y);
  setTile(state, start.x, start.y, 'G');
  state.start = start;
  state.player = { x: start.x, y: start.y, hp: 20, maxHp: 20, stam: 10, maxStam: 10, pack: [], stones: 3, wardCharges: 3, braced: false };
  // Exactly one quest per seed, always at the summit end of the pass.
  const questType = ['relic', 'curse', 'beast'][Math.abs([...String(seed)].reduce((s, c) => s + c.charCodeAt(0), 0)) % 3];
  const q = QUESTS[questType];
  const target = freeTileNear(state, rng, centres[9].x + 3, centres[9].y - 1, taken);
  state.quest = { type: questType, ...q, x: target.x, y: target.y, region: 9, done: false };
  if (questType !== 'beast') setTile(state, target.x, target.y, q.glyph);
  const dir = compass(target.x - start.x, target.y - start.y);
  state.clue = `TRUE CLUE: ${q.thing} lies ${dir}, in Region 9 (${regionName(9)}); ${q.gateWhy}.`;
  // Gear is seeded along the climb so the gate gear is findable before its danger.
  const gearPlan = [['crampons', 3], ['lantern', 4], ['rope', 2], ['ward', 6], ['axe', 5], ['cloak', 4], ['salve', 2], ['stones', 1], ['salve', 7]];
  for (const [id, region] of gearPlan) {
    const p = freeTileNear(state, rng, centres[region].x, centres[region].y, taken);
    state.items.push({ id, x: p.x, y: p.y });
  }
  const kinds = ['wolf', 'goat', 'raven', 'wolf', 'wraith', 'goat', 'wolf', 'raven', 'wraith'];
  kinds.forEach((kind, i) => {
    const p = freeTileNear(state, rng, centres[2 + (i % 7)].x, centres[2 + (i % 7)].y, taken);
    state.enemies.push(makeEnemy(rng, kind, p.x, p.y));
  });
  if (questType === 'beast') state.enemies.push(makeEnemy(rng, 'beast', target.x, target.y));
  state.log.push(`Seed ${seed}: ${q.verb} — ${q.thing}, Region 9. Then come back alive.`);
  state.log.push(state.clue);
  return state;
}

// The return journey: completing the quest changes the pass behind you.
export function changeThePass(state) {
  const rng = state.rng, changes = [];
  const c5 = regionCentre(5), c2 = regionCentre(2), c4 = regionCentre(4);
  for (let x = c5.x - 3; x <= c5.x + 3; x++) setTile(state, x, c5.y, '!'); // avalanche buries the bridge
  for (let x = c5.x - 6; x <= c5.x + 6; x++) setTile(state, x, c5.y + 3, ','); // a scree detour opens below it
  changes.push('AVALANCHE ! buried the Narrow Bridge (Region 5) — a scree detour , opened below it');
  let flooded = 0;
  for (let y = 0; y < H && flooded < 46; y++) for (let x = 0; x < W && flooded < 46; x++)
    if (state.grid[y][x] === '.' && regionNumberAt(x, y) <= 3 && rng.chance(0.3)) { state.grid[y][x] = '~'; flooded++; }
  changes.push('MELTWATER ~ flooded the low trail (Regions 1-3): wading costs stamina');
  for (let i = 0; i < 4; i++) {
    const c = regionCentre(3 + i * 2), p = { x: c.x + rng.int(-4, 4), y: c.y + rng.int(-2, 2) };
    if (!isRock(tileAt(state, p.x, p.y))) state.enemies.push(makeEnemy(rng, rng.pick(['wolf', 'goat', 'wraith']), p.x, p.y));
  }
  changes.push('BEASTS MIGRATED onto the home trail — new intents to read');
  changes.push('STORM: wind gusts shove you every 3rd turn (cloak resists)');
  state.changes = changes; state.phase = 'return'; state.storm = true;
  state.log.push('Quest done. The mountain answers: the pass has CHANGED. Get home to G.');
  return changes;
}
export function reachableRegions(state) { // flood fill from start; used by tests and the map panel
  const seen = new Set([state.start.x + ',' + state.start.y]), queue = [state.start], regions = new Set();
  while (queue.length) {
    const { x, y } = queue.pop(); regions.add(regionNumberAt(x, y));
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, k = nx + ',' + ny;
      if (!seen.has(k) && !isRock(tileAt(state, nx, ny)) && tileAt(state, nx, ny) !== 'v') { seen.add(k); queue.push({ x: nx, y: ny }); }
    }
  }
  return regions;
}
