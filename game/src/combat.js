// combat.js — turns, movement, terrain effects and the tactical choice in every encounter.
import { tileAt, setTile, isRock, changeThePass } from './world.js';
import { ENEMY_KINDS, rollIntent } from './enemies.js';
import { GEAR, hasGear, takeGear } from './gear.js';

export function enemyAt(state, x, y) { return state.enemies.find((e) => e.x === x && e.y === y); }
export function nearestEnemy(state, maxDist = 4) {
  let best = null, bd = 1e9;
  for (const e of state.enemies) { const d = Math.abs(e.x - state.player.x) + Math.abs(e.y - state.player.y); if (d < bd) { bd = d; best = e; } }
  return bd <= maxDist ? { enemy: best, dist: bd } : null;
}
// The choice panel: five real options whose value depends on the telegraphed intent + terrain.
export function tacticalOptions(state) {
  const near = nearestEnemy(state, 4);
  if (!near) return null;
  const { enemy: e, dist } = near, p = state.player, k = ENEMY_KINDS[e.kind];
  const ground = tileAt(state, e.x, e.y);
  const shoveNote = ground === '=' ? 'shove it off the bridge: fall!' : ground === '*' ? 'shove it skidding on ice' : ground === ',' ? 'shove it down the scree' : 'shove it back 2 tiles';
  return [
    { key: '1', name: 'STRIKE', text: `${3 + (hasGear(p, 'axe') ? 2 : 0)} dmg${e.intent === 'brace' ? ' (halved: it braces +)' : ''}, then eat its ${e.intent}` },
    { key: '2', name: 'BRACE', text: `halve its ${k.dmg} dmg, regain 3 stamina` },
    { key: '3', name: 'SHOVE', text: `${shoveNote}${dist > 1 ? ' (needs adjacency)' : ''}` },
    { key: '4', name: 'THROW STONE', text: `${2 - (hasGear(p, 'cloak') ? 1 : 0)} dmg at range, ${p.stones} stones left, no counter` },
    { key: '5', name: 'SIDESTEP/WAIT', text: e.intent === 'charge' ? 'its charge > misses a sidestep!' : 'let its intent spend itself, heal 1 stamina' },
  ];
}
function hurt(state, dmg, why) {
  const p = state.player;
  if (p.braced) { dmg = Math.ceil(dmg / 2); state.log.push(`Braced: ${why} halved to ${dmg}.`); }
  p.hp -= dmg; state.log.push(`${why}: -${dmg} HP (${Math.max(0, p.hp)}/${p.maxHp}).`);
  if (p.hp <= 0) { state.phase = 'dead'; state.outcome = `Died in the pass on turn ${state.turn}. The mountain keeps the quest.`; }
}
function damageEnemy(state, e, dmg, why) {
  if (e.intent === 'brace' && why === 'strike') { dmg = Math.ceil(dmg / 2); state.log.push('It braced +: strike halved.'); }
  e.hp -= dmg; state.log.push(`${why} hits ${ENEMY_KINDS[e.kind].name} for ${dmg} (HP ${Math.max(0, e.hp)}/${e.maxHp}).`);
  if (e.hp <= 0) {
    state.enemies = state.enemies.filter((x) => x !== e);
    state.log.push(`${ENEMY_KINDS[e.kind].name} is driven off.`);
    if (e.kind === 'beast') completeQuest(state);
  }
}
export function completeQuest(state) {
  if (state.quest.done) return;
  state.quest.done = true;
  state.log.push(`QUEST COMPLETE: ${state.quest.verb} — done. Now return to G (Region 1).`);
  changeThePass(state);
}
export function playerAction(state, action) { // action: {type:'move',dx,dy} | {type:'tactical',key} | {type:'wait'|'take'|'use'}
  if (state.phase === 'dead' || state.phase === 'won') return;
  const p = state.player; p.braced = false;
  let spent = true;
  if (action.type === 'move') spent = tryMove(state, action.dx, action.dy);
  else if (action.type === 'tactical') spent = tactical(state, action.key);
  else if (action.type === 'take') {
    const item = state.items.find((i) => i.x === p.x && i.y === p.y);
    if (item) { if (takeGear(state, item) === 'taken') state.items = state.items.filter((i) => i !== item); }
    else state.log.push('No gear here to take (E).');
  } else if (action.type === 'use') {
    if (hasGear(p, 'salve')) { p.pack = p.pack.filter((g) => g !== 'salve'); p.hp = Math.min(p.maxHp, p.hp + 6); state.log.push('Pine salve: +6 HP.'); }
    else state.log.push('No salve to use (U).');
  } else state.log.push('You wait, watching the intents.');
  if (spent && state.phase !== 'dead') enemyTurn(state);
  state.turn++;
  checkQuestTile(state); checkHome(state);
}
function tryMove(state, dx, dy) {
  const p = state.player, nx = p.x + dx, ny = p.y + dy, t = tileAt(state, nx, ny);
  const foe = enemyAt(state, nx, ny);
  if (foe) { damageEnemy(state, foe, 3 + (hasGear(p, 'axe') ? 2 : 0), 'strike'); return true; }
  if (isRock(t)) { state.log.push('Cliff #. No way through.'); return false; }
  if (t === '!') { state.log.push('Avalanche rubble ! blocks the old way — find the detour.'); return false; }
  if (t === 'v' && !hasGear(p, 'rope')) { state.log.push('Chasm v: without a rope this is death. Gear gates danger.'); return false; }
  if (t === 'D' && !hasGear(p, 'lantern')) { state.log.push('Dark hollow D: no lantern, no entry. Gear gates danger.'); return false; }
  if (t === '%' && state.quest.type !== 'curse' && !hasGear(p, 'ward')) { hurt(state, 2, 'Curse stones % hex you (a ward would gate this)'); }
  p.x = nx; p.y = ny;
  if (t === 'v') state.log.push('Rope rigged: you cross the chasm v.');
  if (t === '*') {
    if (hasGear(p, 'crampons')) state.log.push('Crampons bite the ice *. Steady.');
    else { const sx = nx + dx, sy = ny + dy; if (!isRock(tileAt(state, sx, sy))) { p.x = sx; p.y = sy; } state.log.push('Ice *! No crampons — you slide a tile.'); }
  }
  if (t === ',') { const cost = 1 + ((hasGear(p, 'crampons') || hasGear(p, 'axe')) ? 1 : 0); p.stam = Math.max(0, p.stam - cost); state.log.push(`Scree , costs ${cost} stamina${cost > 1 ? ' (heavy gear)' : ''}.`); }
  if (t === '~') { p.stam = Math.max(0, p.stam - 1); state.log.push('Meltwater ~: wading costs 1 stamina.'); }
  if (t === '=' ) state.log.push('Narrow bridge =: one plank wide. A shove here is fatal.');
  const item = state.items.find((i) => i.x === p.x && i.y === p.y);
  if (item) state.log.push(`Gear here: ${GEAR[item.id].name} — press E to take (${p.pack.length}/4 slots).`);
  return true;
}
function tactical(state, key) {
  const near = nearestEnemy(state, 4), p = state.player;
  if (!near) { state.log.push('No beast near: no tactical choice to make.'); return false; }
  const e = near.enemy;
  if (key === '1') { if (near.dist > 1) { state.log.push('Strike needs adjacency — move in or throw.'); return false; } damageEnemy(state, e, 3 + (hasGear(p, 'axe') ? 2 : 0), 'strike'); }
  else if (key === '2') { p.braced = true; p.stam = Math.min(p.maxStam, p.stam + 3); state.log.push('You brace behind your pack: next hit halved, +3 stamina.'); }
  else if (key === '3') {
    if (near.dist > 1) { state.log.push('Shove needs adjacency.'); return false; }
    const dx = Math.sign(e.x - p.x), dy = Math.sign(e.y - p.y), ground = tileAt(state, e.x, e.y);
    let nx = e.x + dx * 2, ny = e.y + dy * 2;
    if (ground === '=' || tileAt(state, nx, ny) === 'v') { damageEnemy(state, e, 6, 'shove off the drop'); }
    else if (!isRock(tileAt(state, nx, ny))) { e.x = nx; e.y = ny; damageEnemy(state, e, ground === '*' || ground === ',' ? 3 : 1, 'shove'); }
    else damageEnemy(state, e, 2, 'shove into cliff');
  }
  else if (key === '4') {
    if (p.stones <= 0) { state.log.push('No stones left to throw.'); return false; }
    p.stones--; damageEnemy(state, e, 2 - (hasGear(p, 'cloak') ? 1 : 0), 'thrown stone');
  }
  else if (key === '5') { p.stam = Math.min(p.maxStam, p.stam + 1); state.log.push(e.intent === 'charge' ? 'Sidestep! Its charge > thunders past.' : 'You wait out its intent.'); if (e.intent === 'charge') e.intent = 'brace'; }
  return true;
}
function enemyTurn(state) {
  const p = state.player, rng = state.rng;
  if (state.storm && state.turn % 3 === 0 && !hasGear(p, 'cloak')) {
    const nx = p.x + 1; if (!isRock(tileAt(state, nx, p.y))) { p.x = nx; state.log.push('Storm gust shoves you east (a cloak would resist).'); }
  }
  for (const e of [...state.enemies]) {
    const d = Math.abs(e.x - p.x) + Math.abs(e.y - p.y), aggro = hasGear(p, 'lantern') || hasGear(p, 'stones') ? 7 : 5;
    if (d > aggro) continue;
    if (d === 1) {
      const k = ENEMY_KINDS[e.kind];
      if (e.intent === 'strike' || e.intent === 'charge') hurt(state, k.dmg, `${k.name} ${e.intent}s`);
      else if (e.intent === 'hex') {
        if (hasGear(p, 'ward') && p.wardCharges > 0) { p.wardCharges--; state.log.push(`Salt ward blocks the hex (${p.wardCharges} charges left).`); }
        else { p.stam = Math.max(0, p.stam - 3); state.log.push('Hex ~ drains 3 stamina (a ward would gate this).'); }
      }
      else if (e.intent === 'steal') { if (p.stones > 0) { p.stones--; state.log.push('Thief Raven steals a stone!'); } e.intent = 'flee'; }
      else if (e.intent === 'flee') { e.x += Math.sign(e.x - p.x); }
      if (state.phase === 'dead') return;
      e.intent = rollIntent(rng, e.kind);
    } else if (e.intent !== 'flee') {
      const dx = Math.sign(p.x - e.x), dy = Math.sign(p.y - e.y);
      const moves = Math.abs(p.x - e.x) > Math.abs(p.y - e.y) ? [[dx, 0], [0, dy]] : [[0, dy], [dx, 0]];
      for (const [mx, my] of moves) { const nx = e.x + mx, ny = e.y + my; if (!isRock(tileAt(state, nx, ny)) && tileAt(state, nx, ny) !== 'v' && !enemyAt(state, nx, ny)) { e.x = nx; e.y = ny; break; } }
    }
  }
}
function checkQuestTile(state) {
  const p = state.player;
  if (!state.quest.done && p.x === state.quest.x && p.y === state.quest.y && state.quest.type !== 'beast') {
    if (state.quest.type === 'curse' && !hasGear(p, 'ward')) { state.log.push('The curse repels you: bring a salt ward.'); return; }
    completeQuest(state);
  }
}
function checkHome(state) {
  const p = state.player;
  if (state.phase === 'return' && p.x === state.start.x && p.y === state.start.y) {
    state.phase = 'won';
    state.outcome = `HOME ALIVE. ${state.quest.verb}: done, and the changed pass crossed back in ${state.turn} turns.`;
  }
}
