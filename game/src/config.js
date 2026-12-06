// Every tuning number, colour and name in one place. The world is a fixed
// 5200 by 3800 stretch of space; the camera follows the ship, so no rule
// below depends on the window size. The canvas is drawn at 1280 by 720
// logical pixels and scaled to fit the browser window.
export const VIEW = { width: 1280, height: 720 };
export const WORLD = { width: 5200, height: 3800 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The seed that grows the same cluster every visit, so screenshots repeat. */
export const DEFAULT_SEED = 20261204;

export const SHIP = {
  radius: 14,
  thrust: 360,
  turn: 6.0,
  maxSpeed: 320,
  drag: 0.18,
  fuelMax: 100,
  thrustDrain: 1.0,
  scanCost: 2,
  scanRange: 460,
  surveyRange: 46,
  surveyMaxSpeed: 70,
};

export const GAME = {
  planets: 9,
  fuelCells: 7,
  asteroids: 46,
  stars: 2,
  scanCooldown: 0.9,
  logLines: 6,
  refuelRate: 30,
  dockRange: 90,
};

/** What a surveyed world is worth, and what the final score adds for fuel left. */
export const SCORE = { survey: 1000, scan: 150, cell: 50, fuelPerUnit: 12 };

export const PALETTE = {
  space: '#070a18',
  nebulaA: '#1b2a5e',
  nebulaB: '#3d1e5a',
  nebulaC: '#0e3a44',
  panel: 'rgba(10, 16, 34, 0.93)',
  panelEdge: '#2c3f6e',
  text: '#e8eefc',
  muted: '#93a1c4',
  bright: '#ffd166',
  fuel: '#4cc9f0',
  fuelLow: '#ef476f',
  ship: '#f4f6fb',
  flame: '#ffb703',
  scan: '#80ed99',
  logGood: '#80ed99',
  logWarn: '#ffd166',
  logBad: '#ef476f',
  station: '#ffd166',
};

/** The cluster's worlds: name, kind, colour, ring, and what it yields. */
export const PLANETS = [
  { name: 'Emberfall', kind: 'lava world', base: '#e4572e', land: '#f3a712', resource: 'Ferrite', amount: 42, blurb: 'Rivers of cooling basalt under a thin orange sky.' },
  { name: 'Tideglass', kind: 'ocean world', base: '#2a9d8f', land: '#8ecae6', resource: 'Water ice', amount: 58, blurb: 'One unbroken sea, glass-calm at the poles.' },
  { name: 'Hollow Choir', kind: 'ice moon', base: '#a8dadc', land: '#e0fbfc', resource: 'Xenocrystals', amount: 23, blurb: 'Frozen caverns hum when the sun rises.' },
  { name: 'Rusthaven', kind: 'desert world', base: '#bc6c25', land: '#dda15e', resource: 'Ferrite', amount: 37, blurb: 'Dune seas hide the wrecks of an older survey.' },
  { name: 'Verdant Reel', kind: 'jungle world', base: '#588157', land: '#a3b18a', resource: 'Biomass', amount: 49, blurb: 'Canopy continents breathe in slow green waves.' },
  { name: 'Gallowglass', kind: 'gas giant', base: '#7b5ea7', land: '#b8a9d9', resource: 'Helium-3', amount: 64, blurb: 'Storm bands wider than moons, rich in light gas.' },
  { name: 'Pale Lantern', kind: 'barren rock', base: '#8d99ae', land: '#edf2f4', resource: 'Xenocrystals', amount: 19, blurb: 'A cratered lantern with no air and bright veins.' },
  { name: 'Sable Drift', kind: 'carbon world', base: '#3d405b', land: '#6d6875', resource: 'Helium-3', amount: 31, blurb: 'Black diamond sands under a violet dusk.' },
  { name: 'First Light', kind: 'terraformed world', base: '#40916c', land: '#b7e4c7', resource: 'Biomass', amount: 55, blurb: 'Young fields, new rivers, and a beacon still warm.' },
];

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
export const MONO = '"SF Mono", "Cascadia Mono", Consolas, monospace';

/** Where the best survey is kept between visits (this browser only). */
export const BEST_KEY = 'starlight-cartographer.best';
