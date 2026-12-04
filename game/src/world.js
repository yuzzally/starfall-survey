// STARFALL SURVEY — the star sector.
// One job: build the sector from a seed (planets, stations, hidden anomalies,
// stars and nebulae) and answer questions about it: nearest site, hints,
// what the minimap should show.

import {
  WORLD_W, WORLD_H, CHAIN, PLANET_STYLE, STATION_STYLE,
} from './config.js';
import { mulberry32, range, scatter } from './random.js';

// Hand-placed anchor spots (fractions of the sector) so the planets always
// spread across the map; the seed only jitters them.
const PLANET_SPOTS = {
  aurelia: [0.22, 0.30],
  thale: [0.52, 0.22],
  korvax: [0.80, 0.34],
  veyra: [0.30, 0.74],
  nimbus: [0.62, 0.68],
  solenne: [0.86, 0.76],
};

const STATION_SPOTS = [
  { id: 'harbor', name: 'HARBOR GATE', at: [0.10, 0.52] },
  { id: 'farlight', name: 'FARLIGHT RELAY', at: [0.68, 0.50] },
];

// Anomalies drift in the dark between planets; the seed picks their spots.
const ANOMALY_SPOTS = {
  ark: [0.42, 0.55],
  monolith: [0.88, 0.14],
  beacon: [0.16, 0.88],
};

export function buildSector(seed) {
  const rng = mulberry32(seed);
  const sites = [];

  for (const entry of CHAIN) {
    if (entry.kind !== 'planet') continue;
    const style = PLANET_STYLE[entry.id];
    const spot = PLANET_SPOTS[entry.id];
    const x = spot[0] * WORLD_W + range(rng, -90, 90);
    const y = spot[1] * WORLD_H + range(rng, -70, 70);
    sites.push({
      id: entry.id, kind: 'planet', name: entry.name,
      x, y, radius: style.radius, style,
      title: entry.title, text: entry.text, credits: entry.credits,
      hint: entry.hint, scanned: false,
      craters: scatter(mulberry32(seed * 31 + entry.id.length * 977), 14, style.radius),
    });
  }

  for (const spot of STATION_SPOTS) {
    sites.push({
      id: spot.id, kind: 'station', name: spot.name,
      x: spot.at[0] * WORLD_W + range(rng, -60, 60),
      y: spot.at[1] * WORLD_H + range(rng, -50, 50),
      radius: STATION_STYLE.radius, style: STATION_STYLE,
      scanned: false,
    });
  }

  for (const entry of CHAIN) {
    if (entry.kind !== 'anomaly') continue;
    const spot = ANOMALY_SPOTS[entry.id];
    const x = spot[0] * WORLD_W + range(rng, -80, 80);
    const y = spot[1] * WORLD_H + range(rng, -60, 60);
    sites.push({
      id: entry.id, kind: 'anomaly', name: entry.name,
      x, y, radius: 34,
      title: entry.title, text: entry.text, credits: entry.credits,
      hint: entry.hint, scanned: false, revealed: false,
    });
  }

  // Background stars in three parallax layers, plus soft nebula blobs.
  const stars = [];
  for (let layer = 0; layer < 3; layer += 1) {
    const count = [260, 150, 70][layer];
    for (let i = 0; i < count; i += 1) {
      stars.push({
        x: rng() * WORLD_W, y: rng() * WORLD_H,
        r: 0.6 + rng() * (layer + 0.6),
        tw: rng() * Math.PI * 2,
        layer,
      });
    }
  }
  const nebulae = [];
  const nebCols = ['rgba(90, 60, 160, 0.20)', 'rgba(30, 110, 140, 0.18)', 'rgba(160, 60, 90, 0.16)'];
  for (let i = 0; i < 7; i += 1) {
    nebulae.push({
      x: rng() * WORLD_W, y: rng() * WORLD_H,
      r: 320 + rng() * 420, color: nebCols[i % nebCols.length],
    });
  }

  return { seed, width: WORLD_W, height: WORLD_H, sites, stars, nebulae };
}

export function siteById(sector, id) {
  return sector.sites.find((s) => s.id === id);
}

export function distanceTo(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

// The next undiscovered site in the survey chain, or null when the chain is
// done. Its hint is what the log shows the pilot.
export function nextChainSite(sector) {
  for (const entry of CHAIN) {
    const site = siteById(sector, entry.id);
    if (site && !site.scanned) return site;
  }
  return null;
}

// Anomalies stay hidden until a discovery's hint names them; scanning a
// planet reveals the anomaly its hint points at.
export function revealHintedAnomaly(sector, scannedSite) {
  if (!scannedSite.hint) return null;
  for (const entry of CHAIN) {
    if (entry.kind !== 'anomaly') continue;
    if (scannedSite.hint.includes(entry.name)) {
      const site = siteById(sector, entry.id);
      if (site && !site.revealed) {
        site.revealed = true;
        return site;
      }
    }
  }
  return null;
}

export function nearestSite(sector, x, y, kinds) {
  let best = null;
  let bestDist = Infinity;
  for (const site of sector.sites) {
    if (kinds && !kinds.includes(site.kind)) continue;
    if (site.kind === 'anomaly' && !site.revealed && !site.scanned) continue;
    const d = Math.hypot(site.x - x, site.y - y);
    if (d < bestDist) { bestDist = d; best = site; }
  }
  return best ? { site: best, dist: bestDist } : null;
}

export function unscannedSites(sector) {
  return sector.sites.filter((s) => (s.kind === 'planet' || s.kind === 'anomaly') && !s.scanned);
}
