// main.js — boot: read seed/shot from the URL, generate the pass, wire keys, render.
import { generateWorld } from './world.js';
import { playerAction } from './combat.js';
import { renderAll, LEGEND } from './render.js';
import { bindKeys } from './input.js';
import { applyShot } from './shots.js';

const params = new URLSearchParams(location.search);
let seed = params.get('seed') || 'MOUNTAIN-7';
let state = generateWorld(seed);
if (params.get('shot')) applyShot(state, params.get('shot'));
const els = {
  map: document.getElementById('map'), panel: document.getElementById('panel'),
  strip: document.getElementById('strip'), outcome: document.getElementById('outcome'),
};
document.getElementById('legend').textContent = LEGEND;
const seedInput = document.getElementById('seed');
seedInput.value = seed;
function draw() { renderAll(state, els); }
function newRun(newSeed) { seed = newSeed || seed; state = generateWorld(seed); seedInput.value = seed; draw(); }
bindKeys((action) => { playerAction(state, action); draw(); }, () => newRun(seed));
document.getElementById('go').addEventListener('click', () => newRun(seedInput.value.trim() || 'MOUNTAIN-7'));
document.getElementById('random').addEventListener('click', () => newRun('SEED-' + Math.floor(Math.random() * 99999)));
draw();
