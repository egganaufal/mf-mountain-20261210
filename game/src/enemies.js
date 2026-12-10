// enemies.js — ordinary beasts of the pass, each telegraphing its next intent.
export const ENEMY_KINDS = {
  wolf:   { glyph: 'w', name: 'Pass Wolf', hp: 7, dmg: 3, note: 'circles, then lunges' },
  goat:   { glyph: 'g', name: 'Cliff Goat', hp: 9, dmg: 4, note: 'charges in a straight line' },
  raven:  { glyph: 'r', name: 'Thief Raven', hp: 4, dmg: 1, note: 'steals a stone, then flees' },
  wraith: { glyph: 'X', name: 'Stone Wraith', hp: 8, dmg: 2, note: 'hexes: drains stamina' },
  beast:  { glyph: 'B', name: 'The Summit Beast', hp: 16, dmg: 5, note: 'the quest beast — drive it out' },
};
// Intent icons are shown over/near each beast so the player can plan around them.
export const INTENTS = {
  strike: { icon: '!', label: 'STRIKE next turn' },
  charge: { icon: '>', label: 'CHARGE (sidestep dodges)' },
  brace:  { icon: '+', label: 'BRACE (halves your hit)' },
  hex:    { icon: '~', label: 'HEX (stamina drain)' },
  steal:  { icon: '?', label: 'STEAL a stone' },
  flee:   { icon: '<', label: 'FLEEING' },
};
export function makeEnemy(rng, kind, x, y) {
  const k = ENEMY_KINDS[kind];
  return { kind, x, y, hp: k.hp, maxHp: k.hp, intent: rollIntent(rng, kind), intentTurns: 0 };
}
export function rollIntent(rng, kind) {
  if (kind === 'goat') return rng.pick(['charge', 'charge', 'strike', 'brace']);
  if (kind === 'raven') return rng.pick(['steal', 'flee', 'strike']);
  if (kind === 'wraith') return rng.pick(['hex', 'hex', 'strike', 'brace']);
  if (kind === 'beast') return rng.pick(['strike', 'charge', 'strike', 'brace']);
  return rng.pick(['strike', 'strike', 'brace', 'charge']);
}
export function intentText(e) {
  const k = ENEMY_KINDS[e.kind], i = INTENTS[e.intent];
  return `${k.glyph} ${k.name} HP ${e.hp}/${e.maxHp} — intent ${i.icon} ${i.label} (${k.dmg} dmg)`;
}
