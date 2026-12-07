// Screenshot staging for ?shot=. Each shot drives the real simulation into
// a representative state, then the game renders it like any other frame —
// these are real renders of the game's own code, not mockups.
import { updateWorld, startGame } from './world.js';
import { addLog } from './log.js';

function idleInput() {
  return { thrust: false, left: false, right: false, brake: false, boost: false, scan: false };
}

function flyToward(state, tx, ty, seconds) {
  // Steer the ship at a target for a while, using the real autopilot.
  state.autopilot = { x: tx, y: ty, label: 'staging' };
  const steps = Math.round(seconds * 60);
  for (let i = 0; i < steps; i++) updateWorld(state, idleInput(), 1 / 60, null);
  state.autopilot = null;
}

function chartPlanet(state, id) {
  const p = state.planets.find((q) => q.id === id);
  if (!p || p.charted) return;
  // Fly in, then run a real scan channel to completion.
  flyToward(state, p.x, p.y, 9);
  state.ship.x = p.x + 90;
  state.ship.y = p.y + 40;
  state.ship.vx = 0;
  state.ship.vy = 0;
  state.scan = { kind: 'planet', target: p, progress: 0 };
  const steps = Math.round(2.6 * 60);
  for (let i = 0; i < steps; i++) updateWorld(state, idleInput(), 1 / 60, null);
}

export function applyShot(state, name) {
  if (name === 'title') return; // title screen as-is
  startGame(state);
  if (name === 'flight') {
    // Three worlds charted, mid-route to the fourth, log full of finds.
    // The autopilot stays engaged so the ship keeps thrusting on the live loop.
    chartPlanet(state, 'theros');
    chartPlanet(state, 'kessil');
    chartPlanet(state, 'varn');
    state.ship.x = 2400;
    state.ship.y = 700;
    state.ship.vx = 150;
    state.ship.vy = -30;
    state.autopilot = { x: 3300, y: 760, label: 'Iolanthe' };
    addLog(state, 'Course set for Iolanthe. Three worlds charted — five to go.');
    return;
  }
  if (name === 'scan') {
    chartPlanet(state, 'theros');
    chartPlanet(state, 'kessil');
    // Park beside Iolanthe with a scan channel halfway done.
    const p = state.planets.find((q) => q.id === 'iolanthe');
    state.ship.x = p.x + 110;
    state.ship.y = p.y + 60;
    state.ship.vx = 0;
    state.ship.vy = 0;
    state.ship.angle = Math.atan2(p.y - state.ship.y, p.x - state.ship.x);
    state.scan = { kind: 'planet', target: p, progress: 0.30 };
    for (let i = 0; i < 12; i++) updateWorld(state, idleInput(), 1 / 60, null);
    state.scan = { kind: 'planet', target: p, progress: 0.30 };
    return;
  }
  if (name === 'victory') {
    for (const p of state.planets) {
      if (!p.charted) {
        p.charted = true;
        state.charted++;
        state.data += p.data;
      }
    }
    addLog(state, 'All 8 worlds charted. Sector survey complete.');
    state.ship.x = state.station.x + 70;
    state.ship.y = state.station.y + 30;
    state.ship.vx = 0;
    state.ship.vy = 0;
    state.status = 'won';
    state.score = state.data + Math.round(state.timeLeft) + Math.round(state.fuel);
    state.banner = { title: 'SECTOR CHARTED', sub: `All 8 worlds surveyed  ·  Score ${state.score}  ·  Docked at Meridian Station`, until: 99999 };
    return;
  }
}
