// STARFALL SURVEY — tuning, names and fiction constants.
// One job: every number and name the rest of the game shares.

export const GAME_NAME = 'STARFALL SURVEY';
export const SHIP_NAME = 'SSV KESTREL';
export const SECTOR_NAME = 'THE VELDOR REACH';

// World size in world units.
export const WORLD_W = 4200;
export const WORLD_H = 3200;

// Ship flight tuning.
export const THRUST_ACCEL = 150;      // world units / s^2
export const RESERVE_ACCEL = 38;      // weak reserve thruster when fuel is empty
export const TURN_RATE = 3.4;          // rad / s
export const DRAG = 0.10;              // velocity damping / s
export const MAX_SPEED = 430;

// Fuel and credits.
export const FUEL_MAX = 100;
export const FUEL_BURN = 5.0;          // per second of thrust
export const SCAN_FUEL = 0.8;          // per second while scanning
export const REFUEL_RATE = 30;         // fuel / s while docked
export const REFUEL_COST = 1 / 3;      // credits per unit of fuel
export const CREDITS_START = 120;
export const MISSION_TARGET = 5;       // discoveries to complete the survey

// Scanning.
export const SCAN_RANGE = 240;         // world units from a site centre
export const SCAN_TIME = 2.6;          // seconds to finish a scan
export const DOCK_RANGE = 210;         // world units from a station centre

// Camera.
export const CAM_ZOOM = 0.62;

// The survey chain: each discovery's log text names the next site to visit,
// so the map keeps pulling the pilot further out. Credits are the resource
// figure the HUD shows.
export const CHAIN = [
  {
    id: 'aurelia', kind: 'planet', name: 'AURELIA',
    title: 'Glass dunes of Aurelia',
    text: 'Surveyed Aurelia: amber dunes hide veins of sun-glass. A faint signal triangulates toward Thale.',
    credits: 90, hint: 'Signal points to THALE, the teal ocean world.',
  },
  {
    id: 'thale', kind: 'planet', name: 'THALE',
    title: 'Tide charts of Thale',
    text: 'Surveyed Thale: bioluminescent tides chart a current that runs out to the Derelict Ark.',
    credits: 110, hint: 'The tide current runs to the DERELICT ARK, adrift in the dark.',
  },
  {
    id: 'ark', kind: 'anomaly', name: 'DERELICT ARK',
    title: 'The Derelict Ark',
    text: 'Boarded the Ark: its star charts are intact and mark a monolith on the far side of Korvax.',
    credits: 180, hint: 'Ark charts mark a CRYSTAL MONOLITH beyond KORVAX.',
  },
  {
    id: 'korvax', kind: 'planet', name: 'KORVAX',
    title: 'Canyon echoes of Korvax',
    text: 'Surveyed Korvax: the canyons echo a beacon pulse. The pulse answers from the Crystal Monolith.',
    credits: 120, hint: 'The pulse answers from the CRYSTAL MONOLITH.',
  },
  {
    id: 'monolith', kind: 'anomaly', name: 'CRYSTAL MONOLITH',
    title: 'The Crystal Monolith',
    text: 'Scanned the Monolith: it is a waymarker. Its light bends toward the Ancient Beacon, the last unknown.',
    credits: 220, hint: 'The Monolith light bends toward the ANCIENT BEACON.',
  },
  {
    id: 'beacon', kind: 'anomaly', name: 'ANCIENT BEACON',
    title: 'The Ancient Beacon',
    text: 'Found the Ancient Beacon: a first-light signal, still burning. The Veldor Reach is charted.',
    credits: 300, hint: '',
  },
  {
    id: 'veyra', kind: 'planet', name: 'VEYRA',
    title: 'Ice fields of Veyra',
    text: 'Surveyed Veyra: violet ice plains, rich in frozen volatiles. Worth a return trip.',
    credits: 80, hint: '',
  },
  {
    id: 'nimbus', kind: 'planet', name: 'NIMBUS',
    title: 'Rings of Nimbus',
    text: 'Surveyed Nimbus: ring ice yields clean reaction mass. The gas giant keeps its storms.',
    credits: 100, hint: '',
  },
  {
    id: 'solenne', kind: 'planet', name: 'SOLENNE',
    title: 'Canopy of Solenne',
    text: 'Surveyed Solenne: a green canopy world, spores drifting into low orbit. Beautiful and strange.',
    credits: 95, hint: '',
  },
];

// Planet looks: name -> palette and size. Positions are laid out by world.js.
export const PLANET_STYLE = {
  aurelia:  { radius: 110, base: '#d98a2b', deep: '#7a3f10', glow: '#ffb347', ring: false },
  thale:    { radius: 95,  base: '#2fa8a0', deep: '#0d4f4a', glow: '#5fe8dc', ring: false },
  korvax:   { radius: 120, base: '#c14b2e', deep: '#5f1d0e', glow: '#ff7a52', ring: false },
  veyra:    { radius: 85,  base: '#8f7fd8', deep: '#3c2f78', glow: '#c3b3ff', ring: false },
  nimbus:   { radius: 150, base: '#e8d9a8', deep: '#8a6f3f', glow: '#fff3c4', ring: true },
  solenne:  { radius: 100, base: '#4da34d', deep: '#1d4d22', glow: '#8be08b', ring: false },
};

export const STATION_STYLE = { radius: 46, base: '#9fb4c8', deep: '#3d5568', glow: '#ffd27a' };

// HUD palette.
export const UI = {
  panel: 'rgba(6, 18, 30, 0.78)',
  panelEdge: 'rgba(120, 200, 255, 0.35)',
  text: '#dff3ff',
  dim: '#8fb4c9',
  accent: '#5fd4ff',
  amber: '#ffc857',
  green: '#7dff9e',
  red: '#ff6b6b',
};
