// STELLAR DRIFT: Echoes of the Virelia Reach — v2 (rebuild)
// config.js — ONE source of truth: palette tokens, tuning, world data,
// upgrades, and all interface copy. No literal colour or font family lives
// in any other file: everything draws from TOKENS below (Hallmark floor:
// every colour and font goes through a token).

export const TOKENS = {
  // Ink-navy space: deep, never pure black; quiet chrome (unslop).
  bg: '#0a0e1a',
  bgDeep: '#060913',
  panel: '#101728',
  panelLine: 'rgba(148, 178, 222, 0.22)',
  ink: '#e8eef7',        // primary text
  inkDim: '#9fb0c8',     // secondary text
  inkFaint: '#5f7089',   // muted text
  amber: '#ffb454',      // THE accent: fuel, He-3, the one number that matters
  teal: '#57d9c5',       // scan, bearings, charted
  rose: '#f27d8a',       // danger, hull damage
  gold: '#e8c268',       // xenocrystals
  violet: '#b79cff',     // data / echoes (muted, never a gradient)
  fontUi: '"Segoe UI", "Helvetica Neue", Arial, sans-serif',
  fontMono: '"Cascadia Code", "SF Mono", Consolas, monospace',
};

export const TUNE = {
  worldW: 4800,
  worldH: 3400,
  viewW: 1280,
  viewH: 720,
  thrust: 260,          // px/s^2
  turnRate: 3.4,        // radians per second
  thrustFuel: 1.9,      // fuel burned per second of thrust
  maxSpeed: 340,
  drag: 0.12,           // gentle velocity decay per second
  shipRadius: 14,
  scanCost: 3,
  scanRange: 900,       // base reveal radius
  scanCooldown: 1.2,
  startFuel: 100,
  maxFuel: 100,
  startHull: 100,
  maxHull: 100,
  winHe3: 40,
  dockRadius: 120,
  asteroidDamage: 12,
  asteroidInvuln: 1.0, // seconds of grace after a hit
  flareDamagePerSec: 9,
  discoveryFuelBack: 8,
  discoveryData: 2,    // every world also yields this much survey data
};

// Sectors are geography, not locks: the further the ring, the longer the
// route and the thinner the fuel. The HUD names the ring the ship is in.
export const SECTORS = [
  { x0: 0,    x1: 2000, name: 'INNER REACH' },
  { x0: 2000, x1: 3400, name: 'THE SHALLOWS' },
  { x0: 3400, x1: 4800, name: 'THE FAR DARK' },
];

export const UPGRADES = [
  { id: 'tank',   key: '1', name: 'Tank +40',      cost: 6, desc: 'Fuel capacity 100 -> 140, refilled now' },
  { id: 'engine', key: '2', name: 'Engine Mk II',  cost: 8, desc: 'Thrust +25%, fuel burn -20%' },
  { id: 'scan',   key: '3', name: 'Scanner array', cost: 5, desc: 'Scan range +60%, scan cost 3 -> 2' },
  { id: 'shield', key: '4', name: 'Hull plating',  cost: 7, desc: 'Hull +25 now, max hull 100 -> 125' },
];

// Twelve worlds in three rings. Each world yields Helium-3 plus its own
// specialty (xenocrystals or survey data), a discovery line for the log,
// and one Echo fragment from the lost expedition Meridian. Positions are
// hand-placed, never random, so routes are real decisions and screenshots
// are reproducible. He-3 across all twelve totals 56; the win needs 40.
export const WORLDS = [
  // Ring 1 — Inner Reach (home waters, gentle)
  { id: 'virelia',  name: 'VIRELIA',      sub: 'Garden world',     x: 900,  y: 700,  r: 46, color: '#6fbf73', ring: false, he3: 6, xeno: 0, data: 2,  echo: 'Meridian log 011: Virelia green from orbit. First footfall in a year. — Capt. I. Okafor' },
  { id: 'kethra',   name: 'KETHRA',       sub: 'Dust basins',      x: 1500, y: 1150, r: 40, color: '#d8a35f', ring: false, he3: 3, xeno: 4, data: 0,  echo: 'Meridian log 014: Kethra crystal sings when the sun hits it. We took four shards. — Dr. L. Voss' },
  { id: 'solmire',  name: 'SOLMIRE',      sub: 'Salt flats',       x: 700,  y: 1500, r: 38, color: '#e8e2c8', ring: true,  he3: 4, xeno: 0, data: 5,  echo: 'Meridian log 019: Solmire flats hold a signal grid older than us. We mapped it. — Dr. L. Voss' },
  { id: 'nyx',      name: 'NYX HOLLOW',   sub: 'Signal anomaly',   x: 1300, y: 1900, r: 34, color: '#b79cff', ring: false, he3: 3, xeno: 0, data: 6,  echo: 'Meridian log 023: Nyx answers back. A signal that answers back. We are leaving a beacon. — Capt. I. Okafor' },
  // Ring 2 — The Shallows (asteroid country)
  { id: 'aurora',   name: 'AURORA REEF',  sub: 'Ice reef',         x: 2300, y: 800,  r: 44, color: '#7fd4e8', ring: true,  he3: 7, xeno: 0, data: 0,  echo: 'Meridian log 031: Aurora ice hides gas pockets. Rich. The reef sings at night. — Eng. M. Park' },
  { id: 'cinder',   name: 'CINDER FORGE', sub: 'Derelict station', x: 2900, y: 1400, r: 42, color: '#f2b04d', ring: false, he3: 4, xeno: 5, data: 0,  echo: 'Meridian log 034: Cinder Forge — a dead station, still warm. RELIC recovered: star-chart. — Eng. M. Park' },
  { id: 'talos',    name: 'TALOS',        sub: 'Iron ridges',      x: 2100, y: 2100, r: 40, color: '#c98a7a', ring: false, he3: 3, xeno: 5, data: 0,  echo: 'Meridian log 038: Talos iron is pure enough to print hull plates. We filled the hold. — Eng. M. Park' },
  { id: 'lumen',    name: 'LUMEN DEEP',   sub: 'Glow kelp seas',   x: 2800, y: 2400, r: 36, color: '#57d9c5', ring: true,  he3: 4, xeno: 0, data: 6,  echo: 'Meridian log 042: Lumen kelp glows in patterns. Not random. It is writing. — Dr. L. Voss' },
  // Ring 3 — The Far Dark (long routes, thin fuel)
  { id: 'tomb',     name: 'THE QUIET TOMB', sub: 'Signal anomaly', x: 3900, y: 900,  r: 48, color: '#f27da8', ring: false, he3: 5, xeno: 0, data: 8,  echo: 'Meridian log 051: The Tomb is a signal that answers back. We are going in. — Capt. I. Okafor' },
  { id: 'halcyon',  name: 'HALCYON',      sub: 'Storm marble',     x: 4300, y: 1700, r: 44, color: '#8fb8e8', ring: true,  he3: 8, xeno: 0, data: 0,  echo: 'Meridian log 055: Halcyon storms throw lightning sideways. The gas is worth it. — Eng. M. Park' },
  { id: 'vestige',  name: 'VESTIGE',      sub: 'Ruined ringworld', x: 3600, y: 2500, r: 50, color: '#d8c98a', ring: true,  he3: 4, xeno: 6, data: 0,  echo: 'Meridian log 058: Vestige ring is dead, but its vaults are full. Take what you can carry. — Capt. I. Okafor' },
  { id: 'meridian', name: 'MERIDIAN',     sub: 'Last known position', x: 4300, y: 2900, r: 42, color: '#e8eef7', ring: false, he3: 5, xeno: 0, data: 10, echo: 'Meridian log 061 (final): If you read this, we found the source. Chart it. Bring it home. — Capt. I. Okafor' },
];

export const RELAYS = [
  { id: 'relay-a', name: 'RELAY KEPLER',   x: 1850, y: 1550, r: 30 },
  { id: 'relay-b', name: 'RELAY FARLIGHT', x: 3350, y: 1950, r: 30 },
];

export const ASTEROID_FIELDS = [
  { x: 2400, y: 1750, r: 420, count: 14 },
  { x: 3650, y: 1450, r: 380, count: 12 },
  { x: 4100, y: 2400, r: 360, count: 12 },
];

export const FLARE_ZONES = [
  { x: 3150, y: 900,  r: 300 },
  { x: 3950, y: 2900, r: 280 },
];

export const HOME = { x: 420, y: 480, r: 40, name: 'HOME BEACON' };

export const COPY = {
  title: 'STELLAR DRIFT',
  subtitle: 'Echoes of the Virelia Reach',
  mission: 'Chart all 12 worlds. Bring home 40 He-3.',
  win: 'ALL 12 WORLDS CHARTED — SIGNAL BROUGHT HOME',
  loseFuel: 'ADRIFT — the tank ran dry with the chart unfinished.',
  loseHull: 'HULL BREACH — the Drift broke apart in the dark.',
  controls: 'W thrust · A/D steer · S brake · E scan / dock · mouse: hold to fly · P pause · R fly again',
};
