// The survey ship: thrust, turn and drift, fuel that only the home station
// or a drifting cell can replace, and the scan that charts a world.
import { SHIP, SCORE, GAME } from './config.js';
import { EVENT_CELL, EVENT_COMPLETE, EVENT_SCANNED, EVENT_STRANDED, EVENT_SURVEYED, logLine, nearestUnsurveyed } from './cluster.js';

export function createShip(x, y) {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    fuel: SHIP.fuelMax,
    thrusting: false,
    scanCooldown: 0,
    scanPulse: 0,
    scanTarget: null,
    navTarget: null,
  };
}

/** Turn `ship` toward `angle` at the ship's turn rate, over `dt`. */
export function steerToward(ship, angle, dt) {
  let diff = angle - ship.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const turn = SHIP.turn * dt;
  ship.angle += Math.max(-turn, Math.min(turn, diff));
  return Math.abs(diff);
}

/**
 * Advance the ship one fixed step. `controls` is { thrust, left, right }.
 * Returns the events that happened this step (see cluster.js).
 */
export function stepShip(ship, cluster, controls, dt) {
  let events = 0;
  cluster.time += dt;
  ship.scanCooldown = Math.max(0, ship.scanCooldown - dt);
  ship.scanPulse = Math.max(0, ship.scanPulse - dt * 1.4);

  if (controls.left) ship.angle -= SHIP.turn * dt;
  if (controls.right) ship.angle += SHIP.turn * dt;

  ship.thrusting = false;
  if (controls.thrust && ship.fuel > 0) {
    ship.vx += Math.cos(ship.angle) * SHIP.thrust * dt;
    ship.vy += Math.sin(ship.angle) * SHIP.thrust * dt;
    ship.fuel = Math.max(0, ship.fuel - SHIP.thrustDrain * dt);
    ship.thrusting = true;
  }

  const drag = Math.max(0, 1 - SHIP.drag * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = Math.max(40, Math.min(5160, ship.x));
  ship.y = Math.max(40, Math.min(3760, ship.y));

  // Docked at Port Meridian, the tanks refill.
  const station = cluster.station;
  const dockDist = Math.hypot(ship.x - station.x, ship.y - station.y);
  if (dockDist < station.radius + GAME.dockRange && speed < 120 && ship.fuel < SHIP.fuelMax) {
    ship.fuel = Math.min(SHIP.fuelMax, ship.fuel + GAME.refuelRate * dt);
  }

  // Drifting fuel cells top the tanks up when flown through.
  for (const cell of cluster.cells) {
    if (cell.taken) continue;
    if (Math.hypot(ship.x - cell.x, ship.y - cell.y) < SHIP.radius + 26) {
      cell.taken = true;
      ship.fuel = Math.min(SHIP.fuelMax, ship.fuel + 25);
      cluster.score += SCORE.cell;
      logLine(cluster, 'good', 'Fuel cell recovered: +25 fuel.', GAME.logLines);
      events |= EVENT_CELL;
    }
  }

  // A slow approach to a world surveys it: the find is logged, the cargo
  // counted, and the world marked charted.
  for (const planet of cluster.planets) {
    if (planet.surveyed) continue;
    const d = Math.hypot(ship.x - planet.x, ship.y - planet.y);
    if (d < planet.radius + SHIP.surveyRange && speed < SHIP.surveyMaxSpeed) {
      planet.surveyed = true;
      cluster.charted += 1;
      cluster.score += SCORE.survey;
      logLine(cluster, 'good', `Surveyed ${planet.name}: +${planet.amount} ${planet.resource}.`, GAME.logLines);
      events |= EVENT_SURVEYED;
      if (cluster.charted === cluster.planets.length) {
        cluster.complete = true;
        cluster.score += Math.round(ship.fuel) * SCORE.fuelPerUnit;
        logLine(cluster, 'good', 'Survey complete. The Veil Reach is charted.', GAME.logLines);
        events |= EVENT_COMPLETE;
      }
    }
  }

  // Out of fuel, far from help, the ship drifts: the run is over.
  if (ship.fuel <= 0 && speed < 12 && dockDist > station.radius + GAME.dockRange && !cluster.complete) {
    cluster.stranded = true;
    logLine(cluster, 'bad', 'Fuel exhausted. The ship drifts, unpowered.', GAME.logLines);
    events |= EVENT_STRANDED;
  }
  return events;
}

/** Scan the nearest unscanned world in range; returns true when it lands. */
export function scan(ship, cluster) {
  if (ship.scanCooldown > 0) return false;
  let target = null;
  let bestDist = Infinity;
  for (const planet of cluster.planets) {
    if (planet.scanned) continue;
    const d = Math.hypot(ship.x - planet.x, ship.y - planet.y);
    if (d < SHIP.scanRange && d < bestDist) {
      bestDist = d;
      target = planet;
    }
  }
  if (!target) return false;
  ship.scanCooldown = GAME.scanCooldown;
  ship.scanPulse = 1;
  ship.scanTarget = target;
  target.scanned = true;
  cluster.score += SCORE.scan;
  logLine(cluster, 'info', `Scanned ${target.name} (${target.kind}): ${target.resource} detected.`, GAME.logLines);
  return true;
}

/** What the nav computer says about the route to the nearest unsurveyed world. */
export function navHint(ship, cluster) {
  const target = nearestUnsurveyed(cluster, ship.x, ship.y);
  if (!target) return 'All worlds charted.';
  const d = Math.hypot(target.x - ship.x, target.y - ship.y);
  return `Nearest unsurveyed: ${target.name} — ${Math.round(d)} km out.`;
}
