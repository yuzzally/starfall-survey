// STARFALL SURVEY — deterministic screenshot staging.
// One job: read ?shot=cover|scan|discovery|complete&seed=N, fly the ship
// with the same autopilot a player would use (real thrust, real scans, real
// discoveries), and freeze on the frame the shot needs, setting
// window.__shotReady. No state is faked: every log line and credit in a
// screenshot was earned by the autopilot playing the game.

import { SCAN_RANGE, DOCK_RANGE } from './config.js';
import { nextChainSite, nearestSite } from './world.js';
import { shipSpeed } from './ship.js';

export function parseShotMode() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return null;
  return {
    kind: shot,
    seed: Number(params.get('seed') || 7),
    // The complete run flies the whole survey; run it faster.
    simSpeed: shot === 'complete' ? 6 : 1,
  };
}

function angleDiff(want, have) {
  let d = want - have;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

// Steer toward a point, braking (retro burn) when close and fast.
function flyTo(ship, tx, ty) {
  const dx = tx - ship.x;
  const dy = ty - ship.y;
  const dist = Math.hypot(dx, dy);
  const speed = shipSpeed(ship);
  let aimX = tx;
  let aimY = ty;
  let braking = false;
  if (dist < 380 && speed > 70) {
    // Retro burn: aim against the velocity vector.
    aimX = ship.x - ship.vx;
    aimY = ship.y - ship.vy;
    braking = true;
  }
  const want = Math.atan2(aimY - ship.y, aimX - ship.x);
  const d = angleDiff(want, ship.angle);
  const turn = d > 0.12 ? 1 : d < -0.12 ? -1 : 0;
  // Ease off as the target nears, so the ship settles instead of
  // overshooting and burning fuel on the way back.
  const cruise = Math.max(70, Math.min(400, dist * 0.55));
  const thrust = Math.abs(d) < 0.55 && (braking || speed < cruise);
  return { thrust, turn, scan: false, dist, braking };
}

// Brake to a stop: aim against the velocity vector and burn with a wide
// alignment window, so the ship settles instead of orbiting its target.
function brakeToStop(ship) {
  const want = Math.atan2(-ship.vy, -ship.vx);
  const d = angleDiff(want, ship.angle);
  const turn = d > 0.12 ? 1 : d < -0.12 ? -1 : 0;
  return { thrust: Math.abs(d) < 1.0, turn, scan: false };
}

// A stand-off point on the near side of a site, so the ship hovers beside
// a planet while scanning instead of sitting on top of it.
function standOffPoint(ship, site) {
  const dx = ship.x - site.x;
  const dy = ship.y - site.y;
  const d = Math.hypot(dx, dy) || 1;
  const r = site.radius + 120;
  return { x: site.x + (dx / d) * r, y: site.y + (dy / d) * r };
}

export function autopilot(game) {
  const { ship, sector } = game;
  const speed = shipSpeed(ship);

  // Low fuel: go refuel first. Docked means the ship module handles it.
  if (!ship.docked && ship.fuel < 28) {
    const near = nearestSite(sector, ship.x, ship.y, ['station']);
    if (near) {
      // Creep into the dock: brake to a stop inside range.
      if (near.dist < DOCK_RANGE && speed < 60) return { thrust: false, turn: 0, scan: false };
      if (near.dist < DOCK_RANGE + 120 && speed >= 60) return brakeToStop(ship);
      return flyTo(ship, near.site.x, near.site.y);
    }
  }
  if (ship.docked) {
    if (ship.fuel > 85) {
      // Undock: thrust away from the station.
      const want = Math.atan2(ship.y - ship.docked.y, ship.x - ship.docked.x);
      const d = angleDiff(want, ship.angle);
      return { thrust: Math.abs(d) < 0.5, turn: d > 0.12 ? 1 : d < -0.12 ? -1 : 0, scan: false };
    }
    return { thrust: false, turn: 0, scan: false };
  }

  // Head for the next undiscovered site in the survey chain.
  const target = nextChainSite(sector);
  if (!target) return { thrust: false, turn: 0, scan: false };
  const dist = Math.hypot(target.x - ship.x, target.y - ship.y);
  const scanDist = SCAN_RANGE + target.radius * 0.4;

  // In range and slow: hold the scan key. Drifted too close to the planet?
  // Back away while scanning, so the ship stays beside it, not on it.
  if (dist < scanDist - 20 && speed < 55) {
    if (dist < target.radius + 100) {
      const want = Math.atan2(ship.y - target.y, ship.x - target.x);
      const d = angleDiff(want, ship.angle);
      return {
        thrust: Math.abs(d) < 0.6,
        turn: d > 0.12 ? 1 : d < -0.12 ? -1 : 0,
        scan: true,
      };
    }
    const brake = brakeToStop(ship);
    return { thrust: speed > 12 ? brake.thrust : false, turn: brake.turn, scan: true };
  }
  if (dist < scanDist + 60 && speed >= 55) {
    return brakeToStop(ship);
  }
  // Approach the near side of the site, not its centre.
  const aim = standOffPoint(ship, target);
  return flyTo(ship, aim.x, aim.y);
}

// Freeze conditions per shot. Returns true when the frame is ready.
export function shotReady(game, shot) {
  const { ship } = game;
  if (shot.kind === 'scan') {
    return ship.scanProgress > 0.45 && ship.scanProgress < 0.8;
  }
  if (shot.kind === 'discovery') {
    return ship.bannerTimer > 2.7 && ship.bannerTimer < 3.2 && ship.discoveries >= 1;
  }
  if (shot.kind === 'cover') {
    // Two discoveries logged, coasting near a planet, fuel healthy.
    const near = nearestSite(game.sector, ship.x, ship.y, ['planet']);
    return ship.discoveries >= 2
      && near && near.dist < 700
      && shipSpeed(ship) < 90
      && ship.fuel > 40;
  }
  if (shot.kind === 'complete') {
    return game.screen === 'complete';
  }
  return false;
}
