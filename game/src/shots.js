// shots.js — ?shot= scenes: real game states staged for the four screenshots.
import { regionCentre } from './regions.js';
import { completeQuest } from './combat.js';
import { tileAt, isRock } from './world.js';

function place(state, x, y) { // nudge to a walkable tile near (x,y)
  for (let r = 0; r < 8; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    const nx = x + dx, ny = y + dy;
    if (!isRock(tileAt(state, nx, ny)) && tileAt(state, nx, ny) !== 'v' && tileAt(state, nx, ny) !== '!') { state.player.x = nx; state.player.y = ny; return; }
  }
}
export function applyShot(state, shot) {
  const p = state.player;
  if (shot === 'encounter') { // cover: mid-climb fight, choice panel open, pack decisions visible
    const c = regionCentre(5); place(state, c.x - 4, c.y);
    p.pack = ['crampons', 'lantern', 'rope', 'salve']; p.hp = 14; p.stam = 7; p.stones = 2; state.turn = 87;
    const goat = state.enemies.find((e) => e.kind === 'goat') || state.enemies[0];
    goat.x = p.x + 1; goat.y = p.y; goat.intent = 'charge'; goat.hp = 6;
    const wolf = state.enemies.find((e) => e.kind === 'wolf');
    if (wolf) { wolf.x = p.x - 3; wolf.y = p.y - 2; wolf.intent = 'strike'; }
    state.log.push('Cliff Goat paws the planks: intent > CHARGE. Shove it off the bridge, sidestep, brace, strike or throw?');
  } else if (shot === 'map') { // quest/clue/gear legibility, early climb
    const c = regionCentre(3); place(state, c.x - 3, c.y + 1);
    p.pack = ['rope', 'stones' in p ? 'cloak' : 'cloak', 'salve']; p.hp = 18; p.stam = 8; state.turn = 34;
    state.log.push('Pack 3/4: one slot left. Crampons ahead gate the ice — what will you drop?');
  } else if (shot === 'return') { // quest done, pass changed, heading home
    completeQuest(state);
    const c = regionCentre(5); place(state, c.x + 5, c.y + 3);
    p.pack = ['crampons', 'lantern', 'ward', 'axe']; p.hp = 11; p.stam = 5; state.turn = 164;
    const wolf = state.enemies[0]; wolf.x = p.x - 2; wolf.y = p.y + 1; wolf.intent = 'strike';
    state.log.push('Avalanche buried the bridge ! — the scree detour , is the only way home.');
  } else if (shot === 'end') { // outcome screen after a won run
    completeQuest(state);
    p.x = state.start.x; p.y = state.start.y;
    p.pack = ['crampons', 'lantern', 'rope', 'ward']; p.hp = 9; p.stam = 4; state.turn = 201;
    state.phase = 'won';
    state.outcome = `HOME ALIVE. ${state.quest.verb}: done, and the changed pass crossed back in 201 turns.`;
  }
  return state;
}
