// The Veil Reach cluster: two suns, nine worlds, a home station, drifting
// fuel cells and an asteroid belt, all placed from one seed so the map is
// the same every visit. A world is charted in two steps: scan it from range
// to learn what it holds, then fly in slow and survey it to collect it.
import { GAME, PLANETS, WORLD } from './config.js';
import { range } from './random.js';

export const EVENT_SCANNED = 1;
export const EVENT_SURVEYED = 2;
export const EVENT_CELL = 4;
export const EVENT_HIT = 8;
export const EVENT_COMPLETE = 16;
export const EVENT_STRANDED = 32;

/** A world's live state: what the ship has learned and taken from it. */
function makePlanet(def, x, y, radius, ring, random) {
  return {
    ...def,
    x,
    y,
    radius,
    ring,
    scanned: false,
    surveyed: false,
    spin: random() * Math.PI * 2,
    spinSpeed: range(random, -0.05, 0.05),
  };
}

export function createCluster(random) {
  const planets = [];
  // Worlds sit on a loose ring around the cluster's heart so the route
  // between them is a decision, not a straight line.
  const cx = WORLD.width / 2;
  const cy = WORLD.height / 2;
  for (let i = 0; i < GAME.planets; i += 1) {
    const angle = (i / GAME.planets) * Math.PI * 2 + range(random, -0.18, 0.18);
    const dist = range(random, 950, 1750);
    const x = cx + Math.cos(angle) * dist;
    const y = cy + Math.sin(angle) * dist * 0.78;
    planets.push(makePlanet(
      PLANETS[i],
      Math.max(220, Math.min(WORLD.width - 220, x)),
      Math.max(220, Math.min(WORLD.height - 220, y)),
      range(random, 52, 92),
      i === 5, // Gallowglass, the gas giant, wears a ring.
      random,
    ));
  }

  const station = { x: cx, y: cy, radius: 34, name: 'Port Meridian' };
  const suns = [
    { x: cx - 620, y: cy - 480, radius: 150, hue: '#ffb703' },
    { x: cx + 700, y: cy + 520, radius: 110, hue: '#fb8500' },
  ];

  const cells = [];
  for (let i = 0; i < GAME.fuelCells; i += 1) {
    cells.push({
      x: range(random, 300, WORLD.width - 300),
      y: range(random, 300, WORLD.height - 300),
      taken: false,
      pulse: random() * Math.PI * 2,
    });
  }

  const asteroids = [];
  for (let i = 0; i < GAME.asteroids; i += 1) {
    const angle = random() * Math.PI * 2;
    const dist = range(random, 1900, 2300);
    asteroids.push({
      x: cx + Math.cos(angle) * dist,
      y: cy + Math.sin(angle) * dist * 0.8,
      radius: range(random, 10, 26),
      spin: random() * Math.PI * 2,
      spinSpeed: range(random, -0.3, 0.3),
    });
  }

  // The starfield behind everything: three depths of stars, fixed by seed.
  const stars = [];
  for (let layer = 0; layer < 3; layer += 1) {
    const count = [260, 140, 70][layer];
    for (let i = 0; i < count; i += 1) {
      stars.push({
        x: random() * WORLD.width,
        y: random() * WORLD.height,
        size: [1, 1.6, 2.4][layer],
        twinkle: random() * Math.PI * 2,
        layer,
      });
    }
  }

  const state = {
    planets,
    station,
    suns,
    cells,
    asteroids,
    stars,
    time: 0,
    score: 0,
    charted: 0,
    log: [],
    complete: false,
    stranded: false,
  };
  return state;
}

/** A mission-clock stamp, mm:ss, for the discovery log. */
export function stamp(time) {
  const total = Math.floor(time);
  const m = String(Math.floor(total / 60)).padStart(2, '0');
  const s = String(total % 60).padStart(2, '0');
  return `${m}:${s}`;
}

/** Add one line to the discovery log, newest last, keeping the last few. */
export function logLine(state, kind, text, maxLines) {
  state.log.push({ time: state.time, kind, text });
  while (state.log.length > maxLines) state.log.shift();
}

/** The nearest world the ship has not surveyed yet, or null. */
export function nearestUnsurveyed(state, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const planet of state.planets) {
    if (planet.surveyed) continue;
    const d = Math.hypot(planet.x - x, planet.y - y);
    if (d < bestDist) {
      bestDist = d;
      best = planet;
    }
  }
  return best;
}
