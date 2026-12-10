// render.js — draws the ASCII map, panels, choice list, legend, log and outcome.
import { W, H, regionNumberAt, regionLabel, regionName, REGION_FLAVOUR } from './regions.js';
import { GEAR, packSummary, gearLine } from './gear.js';
import { ENEMY_KINDS, INTENTS, intentText } from './enemies.js';
import { nearestEnemy, tacticalOptions } from './combat.js';

const TILE_CLASS = { '#': 'cliff', '^': 'peak', '.': 'trail', ',': 'scree', '*': 'ice', '~': 'water', '=': 'bridge', v: 'chasm', D: 'dark', '!': 'avalanche', G: 'gate', '&': 'quest', '%': 'quest' };
export const LEGEND = '@ you · G gate home · # cliff ^ peak · . trail , scree * ice ~ meltwater = bridge v chasm D dark ! avalanche · &/% quest · w/g/r/X/B beasts (intent ! > + ~ ? <)';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function mapHtml(state) {
  const cells = new Map();
  for (const i of state.items) cells.set(i.x + ',' + i.y, { ch: GEAR[i.id].glyph, cls: 'gear' });
  for (const e of state.enemies) cells.set(e.x + ',' + e.y, { ch: ENEMY_KINDS[e.kind].glyph, cls: 'beast', intent: INTENTS[e.intent].icon });
  let html = '';
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (x === state.player.x && y === state.player.y) { html += '<span class="you">@</span>'; continue; }
      const c = cells.get(x + ',' + y);
      if (c) { html += `<span class="${c.cls}">${c.ch}${c.intent ? `<i>${c.intent}</i>` : ''}</span>`; continue; }
      const t = state.grid[y][x];
      html += `<span class="${TILE_CLASS[t] || 'trail'}">${t === ' ' ? '&nbsp;' : esc(t)}</span>`;
    }
    html += '\n';
  }
  return html;
}
export function panelHtml(state) {
  const p = state.player, region = regionNumberAt(p.x, p.y), q = state.quest;
  const near = nearestEnemy(state, 4), opts = tacticalOptions(state);
  const phase = state.phase === 'out' ? 'OUTBOUND — climb to Region 9' : state.phase === 'return' ? 'RETURN — the pass has CHANGED, get home to G' : state.phase.toUpperCase();
  let h = `<div class="box questbox"><b>SEED ${esc(state.seed)}</b> · Turn ${state.turn} · ${phase}<br>`;
  h += `<b>${regionLabel(region)}</b> — ${REGION_FLAVOUR[region]}<br>`;
  h += `HP <b>${Math.max(0, p.hp)}/${p.maxHp}</b> · Stamina <b>${p.stam}/${p.maxStam}</b> · Stones <b>${p.stones}</b><br>`;
  h += `<span class="quest">QUEST (one per seed): ${q.verb} — ${q.thing}, Region 9 ${q.done ? '✓ DONE, return home' : ''}</span><br>`;
  h += `<span class="clue">${esc(state.clue)}</span></div>`;
  h += `<div class="box"><b>PACK ${p.pack.length}/4 slots</b> (E take/swap · U use salve)<br>`;
  h += packSummary(p).map((s, i) => `${i + 1}. ${esc(s)}`).join('<br>');
  if (p.pack.length) h += '<br>' + p.pack.map((id) => `<span class="dim">${esc(gearLine(id))}</span>`).join('<br>');
  h += '</div>';
  if (near && opts) {
    h += `<div class="box choice"><b>ENCOUNTER — your tactical choice</b><br>${esc(intentText(near.enemy))}<br>`;
    h += opts.map((o) => `<b>[${o.key}] ${o.name}</b> — ${esc(o.text)}`).join('<br>');
    h += '<br><span class="dim">Or move (arrows/WASD/vi) — bump to strike. Intent icons: ! strike &gt; charge + brace ~ hex ? steal</span></div>';
  } else {
    h += `<div class="box"><b>No beast near.</b> Move: arrows / WASD / vi-keys (hjkl yubn) · . wait · E take gear · U salve · 1-5 tactics in a fight.</div>`;
  }
  if (state.changes.length) h += `<div class="box changed"><b>THE PASS HAS CHANGED</b><br>${state.changes.map(esc).join('<br>')}</div>`;
  h += `<div class="box log">${state.log.slice(-4).map(esc).join('<br>')}</div>`;
  return h;
}
export function regionStripHtml(state) {
  const here = regionNumberAt(state.player.x, state.player.y);
  let h = '<div class="strip">';
  for (let n = 1; n <= 9; n++) h += `<span class="${n === here ? 'here' : ''}">${n} ${regionName(n)}</span>${n < 9 ? ' → ' : ''}`;
  return h + '</div>';
}
export function outcomeHtml(state) {
  if (state.phase !== 'won' && state.phase !== 'dead') return '';
  const p = state.player;
  return `<div class="outcome ${state.phase}"><h2>${state.phase === 'won' ? '★ RUN COMPLETE — HOME ALIVE ★' : '† RUN ENDED — THE MOUNTAIN WINS †'}</h2>` +
    `<p>${esc(state.outcome || '')}</p><p>Seed ${esc(state.seed)} · Quest: ${state.quest.verb} (${state.quest.done ? 'done' : 'not done'}) · Turns ${state.turn} · HP ${Math.max(0, p.hp)}/${p.maxHp}</p>` +
    `<p>Pack carried home: ${p.pack.length ? p.pack.map((id) => GEAR[id].name).join(', ') : 'empty'}</p><p>Press R for a new run, or enter a seed.</p></div>`;
}
export function renderAll(state, els) {
  els.map.innerHTML = mapHtml(state);
  els.panel.innerHTML = panelHtml(state);
  els.strip.innerHTML = regionStripHtml(state);
  els.outcome.innerHTML = outcomeHtml(state);
}
