// STARFALL SURVEY — the game loop and screens.
// One job: own the game state, run the loop, move between title / play /
// pause / complete, and expose window.__gp for playtesting. Drawing lives in
// render.js, flight in ship.js, staging in shots.js.

import { GAME_NAME, MISSION_TARGET } from './config.js';
import { buildSector, nextChainSite } from './world.js';
import { newShip, stepShip, shipHud } from './ship.js';
import { createRenderer } from './render.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { parseShotMode, autopilot, shotReady } from './shots.js';

const canvas = document.getElementById('game');
const renderer = createRenderer(canvas);
const input = createInput(canvas);
const audio = createAudio();
const shot = parseShotMode();

const SEED = shot ? shot.seed : 20261204;
let sector = buildSector(SEED);
let ship = newShip(sector);

const game = {
  screen: 'title',
  sector,
  ship,
  nextSite: null,
  shotFrozen: false,
  muted: false,
};

function resetGame() {
  sector = buildSector(SEED);
  ship = newShip(sector);
  game.sector = sector;
  game.ship = ship;
  game.screen = 'title';
  game.shotFrozen = false;
  updateNextSite();
}

function updateNextSite() {
  game.nextSite = nextChainSite(game.sector);
}

function startFlight() {
  game.screen = 'play';
  audio.unlock();
  audio.launch();
  updateNextSite();
}

function handleEvents(events) {
  for (const ev of events) {
    if (ev.type === 'discovery') {
      audio.discovery();
      updateNextSite();
    } else if (ev.type === 'mission-complete') {
      audio.complete();
      game.screen = 'complete';
    } else if (ev.type === 'fuel-empty') {
      audio.fuelEmpty();
    } else if (ev.type === 'refuel') {
      if (Math.random() < 0.1) audio.refuel();
    }
  }
}

let lastScanTick = 0;
function step(dt) {
  const pressed = input.takePressed();
  const clicked = input.takeClick();

  if (pressed.has('KeyM')) {
    game.muted = audio.toggleMute();
  }

  if (game.screen === 'title') {
    if (clicked || pressed.has('Enter') || pressed.has('Space')) {
      audio.click();
      startFlight();
    }
    return;
  }

  if (game.screen === 'complete') {
    if (pressed.has('KeyR') || pressed.has('Enter')) {
      resetGame();
      startFlight();
    }
    return;
  }

  if (game.screen === 'paused') {
    if (pressed.has('KeyP') || pressed.has('Escape')) game.screen = 'play';
    if (pressed.has('KeyR')) { resetGame(); startFlight(); }
    return;
  }

  // Playing.
  if (pressed.has('KeyP') || pressed.has('Escape')) {
    game.screen = 'paused';
    audio.setThrust(false, 0);
    return;
  }
  if (pressed.has('KeyR')) {
    resetGame();
    startFlight();
    return;
  }

  let sim;
  if (shot) {
    sim = autopilot(game);
  } else {
    sim = {
      thrust: input.state.thrust,
      turn: input.state.turn,
      scan: input.state.scan,
    };
  }
  const events = stepShip(ship, sector, sim, dt);
  handleEvents(events);

  // Scan beeps as the ring fills.
  if (ship.scanProgress > 0 && ship.scanProgress - lastScanTick > 0.25) {
    lastScanTick = ship.scanProgress;
    audio.scanTick(ship.scanProgress);
  }
  if (ship.scanProgress === 0) lastScanTick = 0;
  audio.setThrust(ship.thrusting, Math.min(1, Math.hypot(ship.vx, ship.vy) / 430));
}

// Shot mode: freeze on the staged frame and announce it.
function checkShot() {
  if (!shot || game.shotFrozen) return;
  if (game.screen === 'title') startFlight();
  if (shotReady(game, shot)) {
    game.shotFrozen = true;
    window.__shotReady = true;
  }
}

let lastTime = performance.now();
function frame(now) {
  const rawDt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  if (!game.shotFrozen) {
    const runs = shot ? shot.simSpeed : 1;
    for (let i = 0; i < runs; i += 1) step(rawDt);
    checkShot();
  }
  renderer.draw(game, now / 1000);
  requestAnimationFrame(frame);
}

// Playtest hook: everything a driver needs, nothing it shouldn't touch.
window.__gp = {
  get screen() { return game.screen; },
  get player() { return shipHud(game.ship); },
  get mission() {
    return {
      discoveries: game.ship.discoveries,
      target: MISSION_TARGET,
      complete: game.ship.complete,
      log: game.ship.log.map((e) => e.text),
    };
  },
  get sites() {
    return game.sector.sites
      .filter((s) => s.kind !== 'anomaly' || s.revealed || s.scanned)
      .map((s) => ({
        id: s.id, kind: s.kind, name: s.name,
        x: s.x, y: s.y, radius: s.radius, scanned: s.scanned,
      }));
  },
  get nextSite() {
    const n = game.nextSite;
    return n ? { id: n.id, name: n.name, x: n.x, y: n.y } : null;
  },
  gameName: GAME_NAME,
};

requestAnimationFrame(frame);
