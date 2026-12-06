// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. The game moves between five screens:
// title, play, paused, out of fuel and survey complete.
//
// ?seed=N fixes the cluster. ?shot=cover|explore|scan|survey (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, DEFAULT_SEED, STEP, GAME, SHIP } from './config.js';
import { createRandom } from './random.js';
import { createCluster, logLine, EVENT_COMPLETE, EVENT_STRANDED, EVENT_SCANNED, EVENT_SURVEYED, EVENT_CELL } from './cluster.js';
import { createShip, stepShip, scan, navHint, steerToward } from './ship.js';
import { ACTION_CONFIRM, ACTION_PAUSE, ACTION_SCAN, ACTION_MUTE, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_COMPLETE, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : DEFAULT_SEED;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const audio = createAudio();
const renderer = createRenderer(canvas);

/** A fresh run: a new cluster from the seed and a ship at Port Meridian. */
function newRun() {
  const cluster = createCluster(createRandom(seed));
  const ship = createShip(cluster.station.x, cluster.station.y - 160);
  logLine(cluster, 'info', 'Launch from Port Meridian. Chart all nine worlds.', GAME.logLines);
  logLine(cluster, 'info', navHint(ship, cluster), GAME.logLines);
  return { ship, cluster, time: 0 };
}

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const state = newRun();
  const scene = stageShot(name, state.ship, state.cluster);
  let painted = 0;
  function paint() {
    renderer.draw(state, scene.screen, scene.best, audio.muted);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let state = newRun();
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes and each find.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    audio.unlock();
    state = newRun();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Chart all nine worlds before your fuel runs out.');
  }

  function endRun(over) {
    screen = over ? SCREEN_OVER : SCREEN_COMPLETE;
    if (state.cluster.score > best) {
      best = state.cluster.score;
      saveBest(best);
    }
    announce(over
      ? `Out of fuel. Score ${state.cluster.score}. Best ${best}.`
      : `Survey complete. Score ${state.cluster.score}. Best ${best}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_CONFIRM && screen !== SCREEN_PLAY && screen !== SCREEN_PAUSED) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
    if (actions & ACTION_SCAN && screen === SCREEN_PLAY) {
      if (scan(state.ship, state.cluster)) audio.scan();
    }
  }

  function step() {
    // Click-to-fly: a clicked point becomes the nav target, and the ship
    // steers itself there; any manual keypress takes over again.
    const nav = input.takeNavTarget();
    if (nav) {
      const camX = state.ship.x - 640;
      const camY = state.ship.y - 360;
      state.ship.navTarget = { x: camX + nav.x, y: camY + nav.y };
    }
    const controls = input.controls();
    const manual = controls.thrust || controls.left || controls.right;
    if (manual) state.ship.navTarget = null;
    if (state.ship.navTarget && !manual) {
      const dx = state.ship.navTarget.x - state.ship.x;
      const dy = state.ship.navTarget.y - state.ship.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 30) {
        state.ship.navTarget = null;
      } else {
        // Steer toward the clicked point and burn when lined up.
        const error = steerToward(state.ship, Math.atan2(dy, dx), STEP);
        const speed = Math.hypot(state.ship.vx, state.ship.vy);
        controls.thrust = error < 0.4 && (dist > 200 || speed < 120);
      }
    }
    const events = stepShip(state.ship, state.cluster, controls, STEP);
    if (events & EVENT_SURVEYED) audio.discovery();
    if (events & EVENT_CELL) audio.dock();
    if (events & EVENT_SCANNED) audio.scan();
    if (events & EVENT_COMPLETE) {
      audio.complete();
      endRun(false);
    } else if (events & EVENT_STRANDED) {
      audio.stranded();
      endRun(true);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    state.time = state.cluster.time;
    renderer.draw(state, screen, best, audio.muted);
  }

  // Leaving the tab pauses a running game rather than letting fuel burn unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Starlight Cartographer. Press Enter or click to launch.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
