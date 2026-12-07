// Starfall Survey — canvas rendering. Everything is drawn in code: a
// parallax starfield, nebula clouds, procedural planets, the surveyor ship,
// thrust particles, scan pulses and the discovery banner.
import { WORLD, SCAN } from './config.js';
import { makeRandom, range } from './random.js';

// Pre-built background layers, generated once from the seed.
function buildStars(seed) {
  const rng = makeRandom(seed);
  const layers = [];
  for (let layer = 0; layer < 3; layer++) {
    const stars = [];
    const count = [380, 240, 130][layer];
    for (let i = 0; i < count; i++) {
      stars.push({
        x: rng() * WORLD.width, y: rng() * WORLD.height,
        r: range(rng, 0.7, 1.4 + layer * 0.6),
        a: range(rng, 0.5, 1.0),
        tw: range(rng, 0.5, 2.5),
      });
    }
    layers.push({ depth: [0.15, 0.35, 0.6][layer], stars });
  }
  const nebulae = [];
  const hues = [210, 265, 190, 320, 235];
  for (let i = 0; i < 7; i++) {
    nebulae.push({
      x: range(rng, 300, WORLD.width - 300), y: range(rng, 300, WORLD.height - 300),
      r: range(rng, 380, 720), hue: hues[i % hues.length], a: range(rng, 0.08, 0.15),
    });
  }
  return { layers, nebulae };
}

let starsCache = null;
function starsFor(seed) {
  if (!starsCache || starsCache.seed !== seed) starsCache = { seed, ...buildStars(seed) };
  return starsCache;
}

export function cameraFor(state, vw, vh) {
  const s = state.ship;
  const cx = Math.max(vw / 2, Math.min(WORLD.width - vw / 2, s.x));
  const cy = Math.max(vh / 2, Math.min(WORLD.height - vh / 2, s.y));
  return { x: cx - vw / 2, y: cy - vh / 2 };
}

function planetGradient(ctx, p) {
  const g = ctx.createRadialGradient(p.x - p.r * 0.35, p.y - p.r * 0.4, p.r * 0.1, p.x, p.y, p.r);
  g.addColorStop(0, lighten(p.color, 0.55));
  g.addColorStop(0.45, p.color);
  g.addColorStop(1, darken(p.color, 0.55));
  return g;
}

function lighten(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, ((n >> 16) & 255) + 255 * f);
  const g = Math.min(255, ((n >> 8) & 255) + 255 * f);
  const b = Math.min(255, (n & 255) + 255 * f);
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}

function darken(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) * (1 - f);
  const g = ((n >> 8) & 255) * (1 - f);
  const b = (n & 255) * (1 - f);
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}

function drawPlanet(ctx, p, time) {
  // Atmosphere glow.
  const glow = ctx.createRadialGradient(p.x, p.y, p.r * 0.8, p.x, p.y, p.r * 1.7);
  glow.addColorStop(0, p.color + '44');
  glow.addColorStop(1, p.color + '00');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.r * 1.7, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = planetGradient(ctx, p);
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
  ctx.fill();

  // Kind-specific surface marks.
  ctx.save();
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
  ctx.clip();
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  if (p.kind === 'gas') {
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + i * p.r * 0.32, p.r * 0.95, p.r * 0.14, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Rings.
    ctx.strokeStyle = 'rgba(230,210,160,0.55)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.r * 1.7, p.r * 0.42, -0.18, 0, Math.PI * 2);
    ctx.stroke();
  } else if (p.kind === 'ocean') {
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath(); ctx.ellipse(p.x - p.r * 0.3, p.y - p.r * 0.25, p.r * 0.5, p.r * 0.2, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(p.x + p.r * 0.35, p.y + p.r * 0.3, p.r * 0.4, p.r * 0.16, 0.3, 0, Math.PI * 2); ctx.fill();
  } else if (p.kind === 'ice' || p.kind === 'crystal') {
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    for (let i = 0; i < 5; i++) {
      const a = i * 1.256 + 0.4;
      ctx.beginPath();
      ctx.moveTo(p.x + Math.cos(a) * p.r * 0.2, p.y + Math.sin(a) * p.r * 0.2);
      ctx.lineTo(p.x + Math.cos(a + 0.5) * p.r * 0.7, p.y + Math.sin(a + 0.5) * p.r * 0.7);
      ctx.lineTo(p.x + Math.cos(a + 1.1) * p.r * 0.35, p.y + Math.sin(a + 1.1) * p.r * 0.35);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    // Craters for desert, volcanic, barren, jungle.
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    const craters = [[-0.3, -0.2, 0.22], [0.25, 0.15, 0.3], [0.05, -0.45, 0.16], [-0.45, 0.35, 0.18]];
    for (const [cx, cy, cr] of craters) {
      ctx.beginPath();
      ctx.arc(p.x + cx * p.r, p.y + cy * p.r, cr * p.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // Charted checkmark, or a soft "uncharted" shimmer.
  if (p.charted) {
    ctx.fillStyle = '#7dffb0';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('✓', p.x, p.y - p.r - 16);
  }
}

function drawShip(ctx, state, time) {
  const s = state.ship;
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(s.angle);
  // Engine flame.
  if (s.thrusting) {
    const len = s.boosting ? 34 + Math.random() * 14 : 20 + Math.random() * 8;
    const g = ctx.createLinearGradient(-12, 0, -12 - len, 0);
    g.addColorStop(0, s.boosting ? '#ffe9a8' : '#9fe2ff');
    g.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-12, -5);
    ctx.lineTo(-12 - len, 0);
    ctx.lineTo(-12, 5);
    ctx.closePath();
    ctx.fill();
  }
  // Hull: a sleek surveyor with a sensor dish.
  ctx.fillStyle = '#dfe9f2';
  ctx.strokeStyle = '#7fa8c9';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-8, -9);
  ctx.lineTo(-13, -4);
  ctx.lineTo(-13, 4);
  ctx.lineTo(-8, 9);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#37c8e8';
  ctx.beginPath();
  ctx.arc(2, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();
  // Sensor dish.
  ctx.strokeStyle = '#ffd27a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(-14, 0, 6, -1.1, 1.1, true);
  ctx.stroke();
  ctx.restore();
}

function drawStation(ctx, x, y, r, name, time, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(time * 0.12);
  ctx.strokeStyle = color || '#8fd0ff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55);
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    ctx.stroke();
  }
  ctx.fillStyle = color || '#8fd0ff';
  ctx.beginPath();
  ctx.arc(0, 0, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#cfe6ff';
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(name, x, y + r + 20);
}

export function drawScene(ctx, state, view, vw, vh, time) {
  const { layers, nebulae } = starsFor(state.seed);
  // Space.
  ctx.fillStyle = '#04060f';
  ctx.fillRect(0, 0, vw, vh);

  ctx.save();
  ctx.translate(-view.x, -view.y);

  // Nebulae (world-locked, very faint).
  for (const n of nebulae) {
    const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
    g.addColorStop(0, `hsla(${n.hue},70%,55%,${n.a})`);
    g.addColorStop(1, 'hsla(0,0%,0%,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Parallax starfield.
  for (const layer of layers) {
    const ox = view.x * (1 - layer.depth);
    const oy = view.y * (1 - layer.depth);
    for (const st of layer.stars) {
      const sx = st.x - ox;
      const sy = st.y - oy;
      if (sx < view.x - 10 || sx > view.x + vw + 10 || sy < view.y - 10 || sy > view.y + vh + 10) continue;
      const tw = 0.75 + 0.25 * Math.sin(time * st.tw + st.x);
      ctx.globalAlpha = st.a * tw;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(sx, sy, st.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;

  // Survey ping: a ripple that marks the next uncharted world.
  if (state.ping) {
    const pulse = 1 + 0.15 * Math.sin(time * 5);
    ctx.strokeStyle = 'rgba(125,255,176,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(state.ping.x, state.ping.y, 70 * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#7dffb0';
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('NEXT SURVEY TARGET', state.ping.x, state.ping.y - 84);
  }

  // Scan pulses.
  for (const p of state.pulses) {
    ctx.strokeStyle = `rgba(125,255,176,${Math.max(0, p.life)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Planets, anomalies, stations.
  for (const p of state.planets) drawPlanet(ctx, p, time);
  for (const a of state.anomalies) {
    if (a.found) continue;
    const pulse = 0.6 + 0.4 * Math.sin(time * 3);
    ctx.strokeStyle = `rgba(255,210,122,${pulse})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(a.x, a.y, 16 + 4 * Math.sin(time * 2), 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffd27a';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', a.x, a.y);
  }
  drawStation(ctx, state.station.x, state.station.y, state.station.r, state.station.name, time, '#8fd0ff');
  for (const d of state.depots) drawStation(ctx, d.x, d.y, d.r, d.name, time, '#ffb27a');

  // Planet labels.
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  for (const p of state.planets) {
    ctx.fillStyle = p.charted ? '#9fe8bb' : '#e8f2ff';
    ctx.fillText(p.charted ? `${p.name} ✓` : p.name, p.x, p.y + p.r + 18);
  }

  // Scan channel ring around the ship's target.
  if (state.scan) {
    const t = state.scan.target;
    ctx.strokeStyle = 'rgba(125,255,176,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(t.x, t.y, (t.r || 20) + 26, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * state.scan.progress);
    ctx.stroke();
    ctx.fillStyle = '#7dffb0';
    ctx.font = '600 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`SCANNING ${t.name.toUpperCase()}… ${Math.round(state.scan.progress * 100)}%`, t.x, t.y - (t.r || 20) - 34);
  }

  // Thrust particles.
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  drawShip(ctx, state, time);

  // Scan-range hint ring when near an uncharted world.
  const near = state.planets.find((p) => !p.charted && Math.hypot(state.ship.x - p.x, state.ship.y - p.y) < SCAN.range + p.r * 0.4 + 60);
  if (near && !state.scan) {
    ctx.strokeStyle = 'rgba(125,255,176,0.45)';
    ctx.setLineDash([8, 8]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(near.x, near.y, near.r + SCAN.range * 0.4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.restore();

  // Discovery banner.
  if (state.banner) {
    const age = state.banner.until - state.time;
    const alpha = Math.min(1, age / 0.6);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(4,10,24,0.72)';
    const bw = 560;
    ctx.fillRect((vw - bw) / 2, 84, bw, 74);
    ctx.strokeStyle = '#37c8e8';
    ctx.lineWidth = 1.5;
    ctx.strokeRect((vw - bw) / 2, 84, bw, 74);
    ctx.fillStyle = '#ffd27a';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(state.banner.title, vw / 2, 116);
    ctx.fillStyle = '#d7ecff';
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText(state.banner.sub, vw / 2, 142);
    ctx.globalAlpha = 1;
  }
}

// A small sector map for the HUD: station, depots, planets, ship, ping.
export function drawMinimap(ctx, state, w, h) {
  ctx.fillStyle = 'rgba(4,10,24,0.85)';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(140,190,255,0.5)';
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, w - 1, h - 1);
  const sx = w / WORLD.width;
  const sy = h / WORLD.height;
  const px = (x) => x * sx;
  const py = (y) => y * sy;
  for (const d of state.depots) {
    ctx.fillStyle = '#ffb27a';
    ctx.fillRect(px(d.x) - 2, py(d.y) - 2, 4, 4);
  }
  ctx.fillStyle = '#8fd0ff';
  ctx.beginPath();
  ctx.arc(px(state.station.x), py(state.station.y), 4, 0, Math.PI * 2);
  ctx.fill();
  for (const p of state.planets) {
    ctx.fillStyle = p.charted ? '#7dffb0' : '#e8f2ff';
    ctx.beginPath();
    ctx.arc(px(p.x), py(p.y), p.charted ? 3 : 4, 0, Math.PI * 2);
    ctx.fill();
  }
  if (state.ping) {
    ctx.strokeStyle = '#7dffb0';
    ctx.beginPath();
    ctx.arc(px(state.ping.x), py(state.ping.y), 7, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Ship.
  ctx.fillStyle = '#ffd27a';
  const s = state.ship;
  ctx.beginPath();
  ctx.arc(px(s.x), py(s.y), 3.5, 0, Math.PI * 2);
  ctx.fill();
  // Viewport box.
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  const vw = 1280 * sx;
  const vh = 800 * sy;
  ctx.strokeRect(px(s.x) - vw / 2, py(s.y) - vh / 2, vw, vh);
}
