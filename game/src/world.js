// Starfall Survey — the simulation. No DOM in here: the world is pure state
// plus an update step, so it can be driven by the game loop, by scripted
// screenshots, and by tests alike.
import { WORLD, SHIP, FUEL, SCAN, MISSION, PLANETS, ANOMALIES, STATION, DEPOTS } from './config.js';
import { addLog } from './log.js';

export function createWorld(seed) {
  return {
    seed,
    time: 0,
    timeLeft: MISSION.timeLimit,
    fuel: FUEL.max,
    data: 0,
    charted: 0,
    status: 'title', // title | playing | paused | won | lost
    lostReason: null, // 'fuel' | 'time'
    ship: {
      x: STATION.x + 90, y: STATION.y + 60, vx: 0, vy: 0,
      angle: -Math.PI / 2, thrusting: false, boosting: false,
    },
    planets: PLANETS.map((p) => ({ ...p, charted: false })),
    anomalies: ANOMALIES.map((a) => ({ ...a, found: false })),
    station: { ...STATION },
    depots: DEPOTS.map((d) => ({ ...d })),
    log: [],
    scan: null, // { kind: 'planet'|'anomaly', target, progress }
    autopilot: null, // { x, y, label }
    particles: [],
    pulses: [],
    banner: null, // { title, sub, until }
    ping: null, // { x, y, until } — the survey ping that reveals the next world
    adrift: 0, // seconds spent with an empty tank
    stats: { scans: 0, distance: 0, boosts: 0 },
    score: 0,
  };
}

export function startGame(state) {
  state.status = 'playing';
  addLog(state, 'Survey launch from Meridian Station. Chart all 8 worlds, then come home.');
}

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function nearestUncharted(state) {
  return state.planets.find((p) => !p.charted) || null;
}

function showBanner(state, title, sub, seconds) {
  state.banner = { title, sub, until: state.time + (seconds || 3.2) };
}

function finishScan(state) {
  const scan = state.scan;
  if (!scan) return;
  state.scan = null;
  state.fuel = Math.max(0, state.fuel - FUEL.scanCost);
  state.stats.scans++;
  if (scan.kind === 'planet') {
    const p = scan.target;
    p.charted = true;
    state.charted++;
    state.data += p.data;
    addLog(state, `Charted ${p.name} — ${p.blurb} (+${p.data} data)`);
    showBanner(state, `${p.name.toUpperCase()} CHARTED`, `${p.kind} world surveyed  ·  +${p.data} data  ·  ${state.charted}/${MISSION.planetsToChart} worlds`, 3.4);
    const next = nearestUncharted(state);
    if (next) {
      state.ping = { x: next.x, y: next.y, until: state.time + 6 };
      addLog(state, `Survey ping: next uncharted world is ${next.name}.`);
    } else {
      showBanner(state, 'SECTOR CHARTED', 'All 8 worlds surveyed. Return to Meridian Station to finish the mission.', 4);
      addLog(state, 'All worlds charted. Head home to Meridian Station.');
    }
  } else {
    const a = scan.target;
    a.found = true;
    state.data += a.data;
    addLog(state, `Anomaly logged: ${a.name} — ${a.blurb} (+${a.data} data)`);
    showBanner(state, 'ANOMALY LOGGED', `${a.name}  ·  +${a.data} data`, 3.2);
  }
}

function dockedAt(state) {
  const s = state.ship;
  if (dist(s.x, s.y, state.station.x, state.station.y) < FUEL.dockRange) return state.station;
  for (const d of state.depots) {
    if (dist(s.x, s.y, d.x, d.y) < FUEL.dockRange) return d;
  }
  return null;
}

function angleTo(ax, ay, bx, by) {
  return Math.atan2(by - ay, bx - ax);
}

function angleDiff(a, b) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

// One simulation step. `input` is { thrust, left, right, brake, boost, scan }.
// `sfx` is an optional sound object; the world never requires it.
export function updateWorld(state, input, dt, sfx) {
  // Ambient motion keeps running on every screen: particles fade, banners age.
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0) state.particles.splice(i, 1);
  }
  for (let i = state.pulses.length - 1; i >= 0; i--) {
    const p = state.pulses[i];
    p.r += p.speed * dt;
    p.life -= dt;
    if (p.life <= 0) state.pulses.splice(i, 1);
  }
  if (state.banner && state.time >= state.banner.until) state.banner = null;
  if (state.ping && state.time >= state.ping.until) state.ping = null;

  if (state.status !== 'playing') return;

  state.time += dt;
  state.timeLeft -= dt;
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    state.status = 'lost';
    state.lostReason = 'time';
    state.score = state.data;
    if (sfx) sfx.lose();
    addLog(state, 'Mission window closed. The Reach keeps its secrets — for now.');
    return;
  }

  const ship = state.ship;
  const wasDocked = dockedAt(state);

  // Autopilot: steer toward the target and burn until close, then hold.
  let thrust = input.thrust;
  let boost = input.boost;
  if (state.autopilot && !input.brake) {
    const t = state.autopilot;
    const d = dist(ship.x, ship.y, t.x, t.y);
    const want = angleTo(ship.x, ship.y, t.x, t.y);
    const diff = angleDiff(ship.angle, want);
    ship.angle += Math.max(-SHIP.turn * dt, Math.min(SHIP.turn * dt, diff));
    if (d > 110) thrust = true;
    else {
      thrust = false;
      if (Math.hypot(ship.vx, ship.vy) < 12) state.autopilot = null;
    }
    if (Math.abs(diff) > 0.5) thrust = false;
  }

  if (input.left) ship.angle -= SHIP.turn * dt;
  if (input.right) ship.angle += SHIP.turn * dt;
  if (input.brake) {
    ship.vx *= Math.max(0, 1 - 2.4 * dt);
    ship.vy *= Math.max(0, 1 - 2.4 * dt);
    if (Math.hypot(ship.vx, ship.vy) < 4) { ship.vx = 0; ship.vy = 0; }
  }

  const canBurn = state.fuel > 0;
  const boosting = Boolean(boost && canBurn && thrust);
  ship.thrusting = Boolean(thrust && canBurn);
  ship.boosting = boosting;
  if (ship.thrusting) {
    const accel = boosting ? SHIP.boost : SHIP.thrust;
    ship.vx += Math.cos(ship.angle) * accel * dt;
    ship.vy += Math.sin(ship.angle) * accel * dt;
    state.fuel -= (boosting ? FUEL.boostDrain : FUEL.thrustDrain) * dt;
    if (boosting) state.stats.boosts++;
    // Exhaust particles trail the nozzle.
    const bx = ship.x - Math.cos(ship.angle) * 16;
    const by = ship.y - Math.sin(ship.angle) * 16;
    for (let i = 0; i < (boosting ? 3 : 1); i++) {
      state.particles.push({
        x: bx + (Math.random() - 0.5) * 6, y: by + (Math.random() - 0.5) * 6,
        vx: -Math.cos(ship.angle) * (boosting ? 220 : 140) + (Math.random() - 0.5) * 40,
        vy: -Math.sin(ship.angle) * (boosting ? 220 : 140) + (Math.random() - 0.5) * 40,
        life: 0.45, maxLife: 0.45, color: boosting ? '#ffd27a' : '#7ad9ff', size: boosting ? 3.2 : 2.2,
      });
    }
    if (sfx && Math.random() < dt * 8) sfx.thrust();
  }
  if (state.fuel <= 0) {
    state.fuel = 0;
    state.adrift += dt;
    if (state.adrift > 5) {
      state.status = 'lost';
      state.lostReason = 'fuel';
      state.score = state.data;
      if (sfx) sfx.lose();
      addLog(state, 'Fuel exhausted. The surveyor drifts silent among the stars.');
      return;
    }
  } else {
    state.adrift = 0;
  }

  // Drag and speed cap, then integrate.
  const damp = Math.max(0, 1 - SHIP.drag * dt);
  ship.vx *= damp;
  ship.vy *= damp;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  const ox = ship.x;
  const oy = ship.y;
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  state.stats.distance += Math.hypot(ship.x - ox, ship.y - oy);

  // Soft bounce at the sector edge.
  if (ship.x < 40) { ship.x = 40; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > WORLD.width - 40) { ship.x = WORLD.width - 40; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < 40) { ship.y = 40; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > WORLD.height - 40) { ship.y = WORLD.height - 40; ship.vy = -Math.abs(ship.vy) * 0.5; }

  // Storm halos drain fuel.
  for (const p of state.planets) {
    if (p.hazard === 'storm' && dist(ship.x, ship.y, p.x, p.y) < p.r + 130) {
      state.fuel = Math.max(0, state.fuel - FUEL.hazardDrain * dt);
    }
  }

  // Docking refuels.
  const dock = dockedAt(state);
  if (dock && Math.hypot(ship.vx, ship.vy) < FUEL.dockSpeed) {
    if (state.fuel < FUEL.max) {
      state.fuel = Math.min(FUEL.max, state.fuel + FUEL.refillRate * dt);
      if (!wasDocked && sfx) sfx.dock();
    }
    // Coming home with a full chart wins the mission.
    if (dock === state.station && state.charted >= MISSION.planetsToChart) {
      state.status = 'won';
      state.score = state.data + Math.round(state.timeLeft) + Math.round(state.fuel);
      if (sfx) sfx.win();
      addLog(state, `Mission complete. Sector charted — score ${state.score}.`);
      return;
    }
  }

  // Scanning: E (or the SCAN button) starts a channel near a world or anomaly.
  if (input.scan && !state.scan) {
    let target = null;
    let kind = null;
    for (const p of state.planets) {
      if (!p.charted && dist(ship.x, ship.y, p.x, p.y) < SCAN.range + p.r * 0.4) { target = p; kind = 'planet'; break; }
    }
    if (!target) {
      for (const a of state.anomalies) {
        if (!a.found && dist(ship.x, ship.y, a.x, a.y) < SCAN.range) { target = a; kind = 'anomaly'; break; }
      }
    }
    if (target) {
      state.scan = { kind, target, progress: 0 };
      // A scan holds the ship still: kill the autopilot so it cannot drag
      // the ship out of range mid-channel.
      state.autopilot = null;
      state.pulses.push({ x: target.x, y: target.y, r: 10, speed: 90, life: 1.2 });
      if (sfx) sfx.scanTick();
    }
  }
  if (state.scan) {
    const t = state.scan.target;
    const range = state.scan.kind === 'planet' ? SCAN.range + t.r * 0.4 : SCAN.range;
    if (dist(ship.x, ship.y, t.x, t.y) > range + 50) {
      state.scan = null;
      addLog(state, 'Scan interrupted — drifted out of range.');
    } else {
      state.scan.progress += dt / SCAN.channel;
      if (Math.random() < dt * 2) state.pulses.push({ x: t.x, y: t.y, r: 8, speed: 70, life: 0.9 });
      if (state.scan.progress >= 1) {
        if (sfx) sfx.discover();
        finishScan(state);
      }
    }
  }
}

// Nearest scannable thing, for the SCAN button label and hints.
export function scanTarget(state) {
  const s = state.ship;
  for (const p of state.planets) {
    if (!p.charted && dist(s.x, s.y, p.x, p.y) < SCAN.range + p.r * 0.4) return { kind: 'planet', target: p };
  }
  for (const a of state.anomalies) {
    if (!a.found && dist(s.x, s.y, a.x, a.y) < SCAN.range) return { kind: 'anomaly', target: a };
  }
  return null;
}
