// Starfall Survey — game loop, HUD wiring and screen flow.
// Title -> playing -> paused -> won / lost, with restart.
import { createWorld, startGame, updateWorld, scanTarget } from './world.js';
import { createInput } from './input.js';
import { drawScene, drawMinimap, cameraFor } from './render.js';
import { createSound } from './sound.js';
import { applyShot } from './shots.js';
import { formatClock } from './log.js';
import { MISSION, FUEL, SCAN } from './config.js';

const VW = 1280;
const VH = 800;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const minimap = document.getElementById('minimap');
const mctx = minimap.getContext('2d');

const el = (id) => document.getElementById(id);
const hud = {
  fuelBar: el('fuel-bar'),
  fuelText: el('fuel-text'),
  dataText: el('data-text'),
  chartedText: el('charted-text'),
  timeText: el('time-text'),
  objective: el('objective'),
  logList: el('log-list'),
  scanBtn: el('scan-btn'),
  hint: el('hint'),
  title: el('title-screen'),
  paused: el('pause-screen'),
  end: el('end-screen'),
  endTitle: el('end-title'),
  endStats: el('end-stats'),
  startBtn: el('start-btn'),
  resumeBtn: el('resume-btn'),
  restartBtn: el('restart-btn'),
};

const sound = createSound();
const input = createInput(canvas);
const state = createWorld(20261204);
let last = performance.now();
let scanHeld = false;

// Shot staging (?shot=title|flight|scan|victory) for screenshots.
const shot = new URLSearchParams(location.search).get('shot');
if (shot && shot !== 'title') {
  hud.title.classList.add('hidden');
  applyShot(state, shot);
  if (state.status === 'title') state.status = 'playing';
}

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function updateHud() {
  hud.fuelBar.style.width = `${state.fuel}%`;
  hud.fuelBar.classList.toggle('low', state.fuel < 25);
  hud.fuelText.textContent = `FUEL ${Math.round(state.fuel)}%`;
  hud.dataText.textContent = `DATA ${state.data}`;
  hud.chartedText.textContent = `CHARTED ${state.charted}/${MISSION.planetsToChart}`;
  hud.timeText.textContent = `T-${formatClock(state.timeLeft)}`;
  hud.timeText.classList.toggle('low', state.timeLeft < 60);
  hud.objective.textContent =
    state.status === 'won' ? 'MISSION COMPLETE'
    : state.status === 'lost' ? 'MISSION FAILED'
    : state.charted >= MISSION.planetsToChart
      ? 'ALL WORLDS CHARTED — RETURN TO MERIDIAN STATION'
      : `CHART ALL ${MISSION.planetsToChart} WORLDS — ${MISSION.planetsToChart - state.charted} TO GO`;

  const items = state.log.map((e) => `<li><span class="log-t">${formatClock(e.t)}</span> ${e.text}</li>`).join('');
  if (hud.logList.dataset.html !== items) {
    hud.logList.innerHTML = items;
    hud.logList.dataset.html = items;
  }

  const target = state.status === 'playing' ? scanTarget(state) : null;
  const scanning = Boolean(state.scan);
  hud.scanBtn.disabled = !target && !scanning;
  hud.scanBtn.textContent = scanning
    ? `SCANNING… ${Math.round(state.scan.progress * 100)}%`
    : target
      ? `SCAN ${target.target.name.toUpperCase()}  [E]`
      : 'SCAN  [E]';
  hud.hint.textContent = state.status !== 'playing' ? ''
    : target ? `In range of ${target.target.name} — press E or SCAN`
    : state.autopilot ? 'Autopilot engaged — S to brake, click anywhere to retarget'
    : 'W thrust · A/D steer · S brake · Shift boost · Click a planet to fly there';
}

function showEnd() {
  hud.end.classList.remove('hidden');
  if (state.status === 'won') {
    hud.endTitle.textContent = 'SECTOR CHARTED';
    hud.endTitle.className = 'win';
  } else {
    hud.endTitle.textContent = state.lostReason === 'fuel' ? 'ADRIFT — OUT OF FUEL' : 'TIME EXPIRED';
    hud.endTitle.className = 'lose';
  }
  hud.endStats.innerHTML =
    `Score <b>${state.score}</b> · Data <b>${state.data}</b> · Worlds charted <b>${state.charted}/${MISSION.planetsToChart}</b>` +
    ` · Scans <b>${state.stats.scans}</b> · Distance flown <b>${Math.round(state.stats.distance / 100) / 10}k</b>` +
    ` · Time <b>${formatClock(state.time)}</b>`;
}

let endShown = false;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  // One-shot keys.
  if (input.pressed('Enter')) {
    if (state.status === 'title') begin();
    else if (state.status === 'won' || state.status === 'lost') restart();
  }
  if (input.pressed('KeyP') && (state.status === 'playing' || state.status === 'paused')) {
    state.status = state.status === 'playing' ? 'paused' : 'playing';
    hud.paused.classList.toggle('hidden', state.status !== 'paused');
  }
  if (input.pressed('KeyM')) sound.toggleMute();
  if (input.pressed('KeyR') && (state.status === 'won' || state.status === 'lost')) restart();

  // Scan button / E key.
  const eHeld = input.keys.has('KeyE');
  if (eHeld && !scanHeld) { scanHeld = true; }
  if (!eHeld) scanHeld = false;

  // Mouse clicks: buttons first, then the canvas sets autopilot.
  const click = input.takeClick();
  if (click && state.status === 'playing') {
    const view = cameraFor(state, VW, VH);
    const wx = click.x + view.x;
    const wy = click.y + view.y;
    // A planet (or the station) becomes the autopilot target; empty space a waypoint.
    let target = null;
    for (const p of state.planets) {
      if (dist(wx, wy, p.x, p.y) < p.r + 40) { target = { x: p.x, y: p.y, label: p.name }; break; }
    }
    if (!target) {
      for (const a of state.anomalies) {
        if (dist(wx, wy, a.x, a.y) < 60) { target = { x: a.x, y: a.y, label: a.name }; break; }
      }
    }
    if (!target && dist(wx, wy, state.station.x, state.station.y) < 90) {
      target = { x: state.station.x, y: state.station.y, label: state.station.name };
    }
    if (!target) {
      for (const d of state.depots) {
        if (dist(wx, wy, d.x, d.y) < 70) { target = { x: d.x, y: d.y, label: d.name }; break; }
      }
    }
    state.autopilot = target || { x: wx, y: wy, label: 'waypoint' };
  }

  if (state.status === 'playing') {
    const ctl = input.read();
    ctl.scan = scanHeld || hud.scanBtn.dataset.pressed === '1';
    updateWorld(state, ctl, dt, sound);
  } else {
    updateWorld(state, { thrust: false, left: false, right: false, brake: false, boost: false, scan: false }, dt, null);
  }

  if ((state.status === 'won' || state.status === 'lost') && !endShown && !shot) {
    endShown = true;
    showEnd();
  }

  const view = cameraFor(state, VW, VH);
  drawScene(ctx, state, view, VW, VH, now / 1000);
  drawMinimap(mctx, state, minimap.width, minimap.height);
  updateHud();
  requestAnimationFrame(frame);
}

function begin() {
  sound.unlock();
  hud.title.classList.add('hidden');
  startGame(state);
}

function restart() {
  location.reload();
}

hud.startBtn.addEventListener('click', begin);
hud.resumeBtn.addEventListener('click', () => {
  state.status = 'playing';
  hud.paused.classList.add('hidden');
});
hud.restartBtn.addEventListener('click', restart);
hud.scanBtn.addEventListener('mousedown', () => { hud.scanBtn.dataset.pressed = '1'; });
hud.scanBtn.addEventListener('mouseup', () => { hud.scanBtn.dataset.pressed = '0'; });
hud.scanBtn.addEventListener('mouseleave', () => { hud.scanBtn.dataset.pressed = '0'; });

// Test hook: the play-test driver drives the game through this.
window.__game = { state, startGame, updateWorld, scanTarget, begin };

updateHud();
requestAnimationFrame(frame);
