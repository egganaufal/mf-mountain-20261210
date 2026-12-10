// gear.js — pack gear: each piece gates a danger, and each carries a tradeoff.
export const PACK_SLOTS = 4;
export const GEAR = {
  crampons: { glyph: 'c', name: 'Crampons', gates: 'ice * (no slide)', cost: 'heavy: -1 stamina/turn on scree' },
  lantern:  { glyph: 'L', name: 'Lantern', gates: 'dark hollow D', cost: 'its light draws beasts (+aggro)' },
  rope:     { glyph: 'r', name: 'Rope', gates: 'chasm v (rig a crossing)', cost: 'bulky: takes a slot, no combat use' },
  ward:     { glyph: 'W', name: 'Salt Ward', gates: 'curse stones % & hexes', cost: 'crumbles after blocking 3 hexes' },
  axe:      { glyph: 'A', name: 'Ice Axe', gates: 'nothing — pure fight', cost: '+2 strike dmg, heavy on scree' },
  cloak:    { glyph: 'C', name: 'Storm Cloak', gates: 'windgap gusts', cost: 'hooded: -1 throw accuracy (dmg)' },
  salve:    { glyph: 'S', name: 'Pine Salve', gates: 'wounds (use: heal 6)', cost: 'one use, then gone' },
  stones:   { glyph: 'o', name: 'Stone Pouch', gates: 'range (+4 throw stones)', cost: 'rattles: beasts notice you sooner' },
};
// Which gear each gated terrain demands, and what happens without it.
export const GATE_FOR = { '*': 'crampons', D: 'lantern', v: 'rope', '%': 'ward' };
export function hasGear(player, id) { return player.pack.includes(id); }
export function gearLine(id) { const g = GEAR[id]; return `${g.glyph} ${g.name} — gates ${g.gates}; ${g.cost}`; }
export function packSummary(player) {
  const slots = [];
  for (let i = 0; i < PACK_SLOTS; i++) slots.push(player.pack[i] ? GEAR[player.pack[i]].name : '· empty ·');
  return slots;
}
// Taking gear when the pack is full swaps out slot 1 onto the ground: a real choice.
export function takeGear(state, item) {
  const p = state.player;
  if (item.id === 'stones') { p.stones += 4; state.log.push('Stone pouch: +4 throw stones.'); return 'taken'; }
  if (p.pack.length < PACK_SLOTS) { p.pack.push(item.id); state.log.push(`Took ${GEAR[item.id].name} (${p.pack.length}/${PACK_SLOTS} slots).`); return 'taken'; }
  const dropped = p.pack[0];
  p.pack[0] = item.id;
  item.id = dropped;
  state.log.push(`Pack full (${PACK_SLOTS}/${PACK_SLOTS}) — swapped out ${GEAR[dropped].name} for ${GEAR[p.pack[0]].name}.`);
  return 'swapped';
}
