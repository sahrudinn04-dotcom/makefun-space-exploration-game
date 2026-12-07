// Starfall Survey — tuning and sector content.
// Every number here is hand-picked for this game: fuel that forces route
// choices, a clock that forces pace, and planets worth the trip.

export const WORLD = { width: 4200, height: 3200 };

export const SHIP = {
  thrust: 260, // acceleration while the main engine burns
  boost: 560, // acceleration while boosting (costs much more fuel)
  turn: 3.6, // radians per second of rotation
  drag: 0.32, // velocity damping per second
  maxSpeed: 330,
  radius: 14,
};

export const FUEL = {
  max: 100,
  thrustDrain: 1.5, // per second of main-engine burn
  boostDrain: 4.5, // per second of boost
  scanCost: 5, // paid when a scan completes
  hazardDrain: 2.0, // per second inside a storm planet's halo
  refillRate: 30, // per second while docked at a station or depot
  dockRange: 90, // distance that counts as docked
  dockSpeed: 45, // must be slower than this to dock
};

export const SCAN = {
  range: 170, // must be this close to a planet to scan it
  channel: 2.5, // seconds a scan takes (drift out of range and it fails)
};

export const MISSION = {
  timeLimit: 600, // seconds on the mission clock
  planetsToChart: 8,
};

// The eight worlds of the Verdan Reach. Positions are fixed so the sector
// plays the same every run; kinds drive the art and the log text.
export const PLANETS = [
  { id: 'theros', name: 'Theros', kind: 'desert', x: 720, y: 620, r: 46, color: '#d98a4b', data: 120, blurb: 'Desert world. Long-buried survey beacons hum under the dunes.', hazard: null },
  { id: 'kessil', name: 'Kessil', kind: 'ocean', x: 1560, y: 420, r: 58, color: '#3f8fd2', data: 150, blurb: 'Ocean world. Bioluminescent currents trace old shipping lanes.', hazard: null },
  { id: 'varn', name: 'Varn', kind: 'volcanic', x: 2450, y: 560, r: 50, color: '#c94f38', data: 140, blurb: 'Volcanic world. Storm cells drain fuel — scan fast, leave faster.', hazard: 'storm' },
  { id: 'iolanthe', name: 'Iolanthe', kind: 'jungle', x: 3300, y: 760, r: 54, color: '#58b368', data: 160, blurb: 'Jungle world. Canopy hides a grid of perfect stone circles.', hazard: null },
  { id: 'brume', name: 'Brume', kind: 'ice', x: 3580, y: 1780, r: 44, color: '#a8c8e8', data: 110, blurb: 'Ice world. A frozen sea locks a ship older than the Reach.', hazard: null },
  { id: 'cinder', name: 'Cinder', kind: 'barren', x: 2950, y: 2680, r: 40, color: '#8a7f72', data: 90, blurb: 'Barren world. Craters spell a warning in no known tongue.', hazard: null },
  { id: 'pelagia', name: 'Pelagia', kind: 'gas', x: 1750, y: 2760, r: 72, color: '#c9a86a', data: 170, blurb: 'Gas giant. Its rings hold a harvest of drifting ore.', hazard: null },
  { id: 'ostara', name: 'Ostara', kind: 'crystal', x: 640, y: 2360, r: 48, color: '#b78ae0', data: 180, blurb: 'Crystal world. The whole crust sings one low note.', hazard: null },
];

// Three anomalies: small finds that pay data and change the log.
export const ANOMALIES = [
  { id: 'whisper', name: 'The Whisper Signal', x: 1250, y: 1500, data: 60, blurb: 'A repeating signal in a dead band. Someone counted to twelve, then stopped.' },
  { id: 'ark', name: 'Derelict Ark', x: 2620, y: 1560, data: 80, blurb: 'A generation ship, dark for a century. Its seed vaults are intact.' },
  { id: 'field', name: 'Crystal Field', x: 2080, y: 950, data: 50, blurb: 'A drifting field of resonant crystal. The scanner loves it.' },
];

export const STATION = { name: 'Meridian Station', x: 2100, y: 1600, r: 34 };
export const DEPOTS = [
  { name: 'Fuel Depot K-2', x: 1080, y: 2050, r: 26 },
  { name: 'Fuel Depot K-7', x: 3120, y: 1300, r: 26 },
];
