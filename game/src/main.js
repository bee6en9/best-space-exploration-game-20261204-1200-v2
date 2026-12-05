// STELLAR DRIFT v2 — boot, the fixed-step loop, and the screen stack
// (title / play / pause / shop / end). The world runs at a fixed 60 Hz
// step so flight feels the same on every machine; hit-stop freezes the
// step while the juice keeps animating. Screens are one variable, and the
// relay shop is a screen the world pauses for — E near a relay opens it,
// 1-4 buy, E or Esc leaves.
import { TOKENS, TUNE } from './config.js';
import { createWorld } from './world.js';
import { createRenderer } from './render.js';
import {
  ACTION_CONFIRM, ACTION_PAUSE, ACTION_RESTART, ACTION_SCAN, createInput,
} from './input.js';
import { createFeel } from './feel.js';
import { createAudio } from './audio.js';

const STEP = 1 / 60;
const BEST_KEY = 'stellar-drift-v2-best-he3';

const canvas = document.getElementById('game');
canvas.width = TUNE.viewW;
canvas.height = TUNE.viewH;

const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get('seed') || '', 10);
const seed = Number.isFinite(seedParam) ? seedParam : Math.floor(Math.random() * 1000000000);
const shotParam = params.get('shot') || '';

const world = createWorld(seed);
const renderer = createRenderer(canvas, seed);
const input = createInput(canvas);
const feelApi = createFeel();
const { feel, update: updateFeel, react: reactFeel } = feelApi;
const audio = createAudio();

let screen = 'title';
let best = 0;
try {
  best = Number.parseInt(window.localStorage.getItem(BEST_KEY) || '0', 10) || 0;
} catch (error) { /* storage unavailable; best haul just stays 0 */ }
let time = 0;
let lastNow = performance.now();
let accumulator = 0;

function saveBest() {
  const state = world.state;
  if (state.he3 > best) {
    best = state.he3;
    try {
      window.localStorage.setItem(BEST_KEY, String(best));
    } catch (error) { /* ignore */ }
  }
}

function resetGame() {
  world.reset();
  feel.trauma = 0;
  feel.hitStop = 0;
  feel.particles.length = 0;
  feel.pops.length = 0;
  screen = 'play';
}

function openShop() {
  screen = 'shop';
  audio.dock();
}

function closeShop() {
  screen = 'play';
}

// The SCAN button lives in canvas pixels; map the pointer to them.
input.setScanHitTest((clientX, clientY) => {
  const rect = canvas.getBoundingClientRect();
  const button = renderer.scanButtonRect();
  const x = ((clientX - rect.left) / rect.width) * TUNE.viewW;
  const y = ((clientY - rect.top) / rect.height) * TUNE.viewH;
  return x >= button.x && x <= button.x + button.w && y >= button.y && y <= button.y + button.h;
});

function handleEvents(events) {
  const state = world.state;
  reactFeel(events, state);
  if (events & 1) audio.discover();
  if (events & 2) audio.scan();
  if (events & 32) audio.hit();
  if (events & 16) audio.warn();
  if (events & 64) openShop();
  if (events & 4) {
    audio.win();
    saveBest();
  }
  if (events & 8) {
    audio.lose();
    saveBest();
  }
}

/** The ship's position in CSS pixels, for mouse steering. */
function shipScreenPos() {
  const state = world.state;
  const camX = Math.max(0, Math.min(TUNE.worldW - TUNE.viewW, state.ship.x - TUNE.viewW / 2));
  const camY = Math.max(0, Math.min(TUNE.worldH - TUNE.viewH, state.ship.y - TUNE.viewH / 2));
  const rect = canvas.getBoundingClientRect();
  return {
    x: rect.left + ((state.ship.x - camX) / TUNE.viewW) * rect.width,
    y: rect.top + ((state.ship.y - camY) / TUNE.viewH) * rect.height,
  };
}

/** Advance the world by `dt` seconds of real time, in fixed 1/60 steps. */
function stepWorld(dt, scanPressed, dockPressed) {
  accumulator += dt;
  let events = 0;
  if (feel.hitStop > 0) {
    accumulator = 0;
    return 0;
  }
  let steps = 0;
  while (accumulator >= STEP && steps < 5) {
    accumulator -= STEP;
    steps += 1;
    const state = world.state;
    const steer = input.steerAngle(state.ship.angle, shipScreenPos());
    events |= world.step(STEP, steer, input.thrusting(), input.braking(), scanPressed, dockPressed);
    scanPressed = false;
    dockPressed = false;
    if (state.status !== 'playing') break;
  }
  if (steps === 5) accumulator = 0;
  return events;
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(1 / 30, (now - lastNow) / 1000 || 0);
  lastNow = now;
  time += dt;

  const actions = input.takeActions();
  const scanClick = input.takeScanClick();
  const shopKey = input.takeShopKey();

  if (screen === 'title') {
    audio.unlock();
    if ((actions & ACTION_CONFIRM) !== 0 || input.mouse().down) {
      screen = 'play';
    }
  } else if (screen === 'pause') {
    if ((actions & ACTION_PAUSE) !== 0) screen = 'play';
    if ((actions & ACTION_RESTART) !== 0) resetGame();
  } else if (screen === 'shop') {
    if (shopKey !== '') {
      const ids = { 1: 'tank', 2: 'engine', 3: 'scan', 4: 'shield' };
      if (world.buyUpgrade(ids[shopKey])) audio.buy();
    }
    if ((actions & (ACTION_PAUSE | ACTION_SCAN)) !== 0) closeShop();
  } else if (screen === 'play') {
    if (world.state.status !== 'playing') {
      if ((actions & ACTION_RESTART) !== 0) resetGame();
    } else if ((actions & ACTION_PAUSE) !== 0) {
      screen = 'pause';
    } else if ((actions & ACTION_RESTART) !== 0) {
      resetGame();
    } else {
      const scanAction = ((actions & ACTION_SCAN) !== 0) || scanClick;
      const dockPressed = scanAction && world.state.nearRelay !== null;
      const scanPressed = scanAction && !dockPressed;
      const events = stepWorld(dt, scanPressed, dockPressed);
      handleEvents(events);
    }
  }

  updateFeel(dt);
  audio.setThrust(screen === 'play' && world.state.status === 'playing' && world.state.ship.thrusting);
  renderer.draw(world.state, feel, screen, best, time);
}

// Staged screenshot scenes (?shot=cover|flight|scan|discovery&seed=1):
// the world is staged synchronously, one frame is painted, and the loop
// never starts — the capture is deterministic.
if (shotParam !== '') {
  import('./shots.js').then(({ stageShot }) => {
    const stagedScreen = stageShot(shotParam, world, feelApi);
    renderer.draw(world.state, feel, stagedScreen, best, time);
    document.title = `STELLAR DRIFT — ${shotParam}`;
  }).catch((error) => {
    document.title = `STELLAR DRIFT — shot error: ${error.message}`;
  });
} else {
  requestAnimationFrame((now) => {
    lastNow = now;
    requestAnimationFrame(frame);
  });
}
