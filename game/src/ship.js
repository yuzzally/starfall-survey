// STARFALL SURVEY — the survey ship.
// One job: flight physics with visible drift, fuel, scanning, docking and
// the discovery log. It knows nothing about drawing or keys.

import {
  THRUST_ACCEL, RESERVE_ACCEL, TURN_RATE, DRAG, MAX_SPEED,
  FUEL_MAX, FUEL_BURN, SCAN_FUEL, REFUEL_RATE, REFUEL_COST,
  SCAN_RANGE, SCAN_TIME, DOCK_RANGE, MISSION_TARGET, CREDITS_START,
} from './config.js';
import { distanceTo, revealHintedAnomaly, siteById } from './world.js';

export function newShip(sector) {
  const harbor = siteById(sector, 'harbor');
  return {
    x: harbor.x + 150, y: harbor.y + 40,
    vx: 0, vy: 0, angle: -Math.PI / 2,
    fuel: FUEL_MAX, credits: CREDITS_START,
    discoveries: 0, scanProgress: 0, scanTarget: null,
    docked: null, thrusting: false, turning: 0,
    banner: null, bannerTimer: 0,
    dockCooldown: 0,
    log: [{
      text: 'Launched from Harbor Gate. Survey the Reach: scan 5 sites, find the Ancient Beacon.',
      tone: 'info',
    }],
    fuelUsed: 0, time: 0, complete: false,
    trail: [],
  };
}

export function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}

// One simulation step. input: {thrust, turn (-1..1), scan}.
// Returns events the main loop turns into sound and banners.
export function stepShip(ship, sector, input, dt) {
  const events = [];
  ship.time += dt;
  if (ship.bannerTimer > 0) ship.bannerTimer -= dt;

  // Docked at a station: refuel, no thrust. Thrusting undocks the ship, and
  // a short cooldown keeps it from re-docking in the same step.
  if (ship.dockCooldown > 0) ship.dockCooldown -= dt;
  if (input.thrust && ship.docked) {
    ship.docked = null;
    ship.dockCooldown = 1.2;
  }
  const nearStation = nearestStationInRange(ship, sector);
  if (nearStation && shipSpeed(ship) < 60 && ship.dockCooldown <= 0) {
    ship.docked = nearStation;
  } else if (ship.docked && distanceTo(ship, ship.docked) > DOCK_RANGE + 40) {
    ship.docked = null;
  }
  if (ship.docked) {
    const want = Math.min(REFUEL_RATE * dt, FUEL_MAX - ship.fuel);
    const cost = want * REFUEL_COST;
    if (want > 0) {
      if (ship.credits >= cost) {
        ship.credits -= cost;
        ship.fuel += want;
      } else {
        // Emergency ration: slow free trickle when the pilot is broke.
        ship.fuel += Math.min(8 * dt, FUEL_MAX - ship.fuel);
      }
      ship.fuel = Math.min(FUEL_MAX, ship.fuel);
      events.push({ type: 'refuel', amount: want });
    }
    ship.vx *= 0.9;
    ship.vy *= 0.9;
  }

  // Steering.
  ship.turning = input.turn;
  ship.angle += input.turn * TURN_RATE * dt;

  // Thrust: full burn while fuel lasts, a weak reserve thruster after.
  ship.thrusting = false;
  if (input.thrust && !ship.docked) {
    const hasFuel = ship.fuel > 0;
    const accel = hasFuel ? THRUST_ACCEL : RESERVE_ACCEL;
    ship.vx += Math.cos(ship.angle) * accel * dt;
    ship.vy += Math.sin(ship.angle) * accel * dt;
    ship.thrusting = true;
    if (hasFuel) {
      const burn = FUEL_BURN * dt;
      ship.fuel = Math.max(0, ship.fuel - burn);
      ship.fuelUsed += burn;
      if (ship.fuel === 0) {
        ship.log.push({ text: 'FUEL EMPTY — reserve thruster only. Drift to a station.', tone: 'warn' });
        events.push({ type: 'fuel-empty' });
      }
    }
  }

  // Drag and speed cap, then move. Drift stays visible: no hard stop.
  const damp = Math.max(0, 1 - DRAG * dt);
  ship.vx *= damp;
  ship.vy *= damp;
  const speed = shipSpeed(ship);
  if (speed > MAX_SPEED) {
    ship.vx = (ship.vx / speed) * MAX_SPEED;
    ship.vy = (ship.vy / speed) * MAX_SPEED;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = Math.max(20, Math.min(sector.width - 20, ship.x));
  ship.y = Math.max(20, Math.min(sector.height - 20, ship.y));

  // Engine trail for the renderer.
  if (ship.thrusting) {
    ship.trail.push({ x: ship.x, y: ship.y, life: 0.55 });
    if (ship.trail.length > 60) ship.trail.shift();
  }
  for (const p of ship.trail) p.life -= dt;
  ship.trail = ship.trail.filter((p) => p.life > 0);

  // Scanning: hold the scan key inside range of an unscanned site.
  const target = nearestScannable(ship, sector);
  ship.scanTarget = target;
  if (input.scan && target && !ship.docked) {
    ship.scanProgress += dt / SCAN_TIME;
    ship.fuel = Math.max(0, ship.fuel - SCAN_FUEL * dt);
    if (ship.scanProgress >= 1) {
      completeScan(ship, sector, target, events);
    }
  } else if (ship.scanProgress > 0) {
    ship.scanProgress = Math.max(0, ship.scanProgress - dt * 0.6);
  }

  return events;
}

function nearestStationInRange(ship, sector) {
  for (const site of sector.sites) {
    if (site.kind !== 'station') continue;
    if (distanceTo(ship, site) < DOCK_RANGE) return site;
  }
  return null;
}

function nearestScannable(ship, sector) {
  let best = null;
  let bestDist = Infinity;
  for (const site of sector.sites) {
    if (site.kind === 'station' || site.scanned) continue;
    if (site.kind === 'anomaly' && !site.revealed) continue;
    const d = distanceTo(ship, site);
    if (d < SCAN_RANGE + site.radius * 0.4 && d < bestDist) {
      bestDist = d;
      best = site;
    }
  }
  return best;
}

function completeScan(ship, sector, site, events) {
  site.scanned = true;
  ship.scanProgress = 0;
  ship.scanTarget = null;
  ship.discoveries += 1;
  ship.credits += site.credits;
  ship.log.push({ text: `DISCOVERY ${ship.discoveries}/${MISSION_TARGET} — ${site.title}. +${site.credits} cr.`, tone: 'good' });
  ship.log.push({ text: site.text, tone: 'info' });
  if (site.hint) ship.log.push({ text: `HINT: ${site.hint}`, tone: 'hint' });
  const revealed = revealHintedAnomaly(sector, site);
  if (revealed) {
    ship.log.push({ text: `NEW SIGNAL: ${revealed.name} marked on the star chart.`, tone: 'hint' });
  }
  ship.banner = { title: site.title, sub: `+${site.credits} credits  ·  Discovery ${ship.discoveries}/${MISSION_TARGET}` };
  ship.bannerTimer = 3.2;
  events.push({ type: 'discovery', site });
  if (ship.discoveries >= MISSION_TARGET) {
    ship.complete = true;
    ship.log.push({ text: 'SURVEY COMPLETE — the Veldor Reach is charted. Return to Harbor Gate a legend.', tone: 'good' });
    events.push({ type: 'mission-complete' });
  }
}

// What the HUD and the playtest hook read.
export function shipHud(ship) {
  return {
    x: ship.x, y: ship.y, angle: ship.angle,
    vx: ship.vx, vy: ship.vy, speed: shipSpeed(ship),
    fuel: ship.fuel, credits: Math.floor(ship.credits),
    discoveries: ship.discoveries, target: MISSION_TARGET,
    scanProgress: ship.scanProgress,
    scanTarget: ship.scanTarget ? ship.scanTarget.name : null,
    docked: ship.docked ? ship.docked.name : null,
    complete: ship.complete, time: ship.time,
    logCount: ship.log.length,
  };
}
