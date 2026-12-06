// The screenshot scenes behind ?shot=cover|explore|scan|survey. Each one
// plays the real rules forward from a fresh cluster for a fixed number of
// steps, steered by a simple autopilot (turn toward the nearest unsurveyed
// world, thrust when lined up, brake near it, scan in range, survey slow,
// and dock at Port Meridian to refuel when the tanks run low), so the frame
// is what a real flight looks like and the same seed always gives the same
// frame.
import { STEP, SHIP } from './config.js';
import { nearestUnsurveyed, EVENT_COMPLETE, EVENT_STRANDED, EVENT_SURVEYED } from './cluster.js';
import { scan, stepShip, steerToward } from './ship.js';
import { SCREEN_COMPLETE, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const COVER_SECONDS = 6;
const EXPLORE_SECONDS = 34;
const SCAN_SECONDS = 55;
const SURVEY_SECONDS = 900;
const SAMPLE = STEP;
/** Head for Port Meridian below this much fuel; leave once refuelled past this. */
const REFUEL_BELOW = 34;
const REFUEL_UNTIL = 92;

/** One autopilot step: steer, thrust, brake, scan and survey like a player. */
function autopilot(ship, cluster, dt) {
  const station = cluster.station;
  // A latch: once the tanks run low the autopilot stays on the station
  // until they are full again, instead of darting off mid-refuel.
  if (ship.fuel < REFUEL_BELOW) ship.seekingFuel = true;
  if (ship.fuel >= REFUEL_UNTIL) ship.seekingFuel = false;
  const needFuel = !!ship.seekingFuel;

  // Goal: the station when the tanks are low, else the nearest unsurveyed world.
  const goal = needFuel
    ? { x: station.x, y: station.y, radius: station.radius }
    : nearestUnsurveyed(cluster, ship.x, ship.y);
  if (!goal) return { thrust: false, left: false, right: false };

  const dx = goal.x - ship.x;
  const dy = goal.y - ship.y;
  const dist = Math.hypot(dx, dy);
  const closing = (ship.vx * dx + ship.vy * dy) / Math.max(1, dist);
  // Speed the approach allows: fast across open space, crawling near the
  // goal, so the ship arrives slow enough to survey or dock instead of
  // overshooting and burning fuel in circles.
  const allowed = Math.min(SHIP.maxSpeed, 40 + dist * 0.35);
  const braking = closing > allowed;
  // One turn per step: toward the goal, or against the velocity when
  // braking — steering at both in one step fights itself and overshoots.
  let error;
  if (braking) {
    error = steerToward(ship, Math.atan2(-ship.vy, -ship.vx), dt);
  } else {
    error = steerToward(ship, Math.atan2(dy, dx), dt);
  }
  const thrust = !braking && error < 0.5 && closing < allowed;
  if (!needFuel) scan(ship, cluster);
  return { thrust: thrust || braking, left: false, right: false };
}

/** Run the world forward `seconds` with the autopilot; stop early when done. */
function flyFor(ship, cluster, seconds) {
  for (let t = 0; t < seconds; t += SAMPLE) {
    const controls = autopilot(ship, cluster, SAMPLE);
    const events = stepShip(ship, cluster, controls, SAMPLE);
    if (events & (EVENT_COMPLETE | EVENT_STRANDED)) break;
  }
}

/**
 * Set the world to the named scene and return the screen to draw over it
 * and the best score to show. Any other name stages the cover.
 */
export function stageShot(name, ship, cluster) {
  if (name === 'cover') {
    flyFor(ship, cluster, COVER_SECONDS);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'explore') {
    flyFor(ship, cluster, EXPLORE_SECONDS);
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'scan') {
    flyFor(ship, cluster, SCAN_SECONDS);
    // Freeze the scan ring around the ship, as it looks a moment after a
    // scan lands: the pulse is the game's own visual, shown mid-flight.
    ship.scanPulse = 1;
    return { screen: SCREEN_PLAY, best: cluster.score };
  }
  // survey: fly until the survey is complete (or the ship is stranded).
  flyFor(ship, cluster, SURVEY_SECONDS);
  return {
    screen: cluster.complete ? SCREEN_COMPLETE : cluster.stranded ? SCREEN_OVER : SCREEN_PLAY,
    best: cluster.score,
  };
}

// Kept for the dossier's outline: the scenes this file stages.
export const SHOT_NAMES = ['cover', 'explore', 'scan', 'survey'];
