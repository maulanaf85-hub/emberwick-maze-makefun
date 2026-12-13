// Emberwick — The Sunken Bell Maze: floors, palettes, relics, wardens, tuning.
// Twelve flooded floors under a drowned bell tower. Every floor is a fresh
// procedural maze; the deeper you go, the darker and hungrier it gets.

export const VIEW = { width: 1280, height: 800, tile: 38, hudX: 972 };

export const FLOORS = [
  { name: 'The Drowned Vestry',    cols: 23, rows: 17, wardens: 0, traps: 3,  gems: 8,  doors: 0, par: 75,
    wall: '#3d5a73', wallTop: '#5b84a6', floor: '#16222e', floorAlt: '#1a2836', accent: '#ffd97a', water: '#1d3a4d' },
  { name: 'Candle Store',          cols: 25, rows: 17, wardens: 1, traps: 4,  gems: 9,  doors: 0, par: 85,
    wall: '#6b4a2f', wallTop: '#96683f', floor: '#241a12', floorAlt: '#2b2016', accent: '#ffb347', water: '#33241a' },
  { name: 'The Rope Loft',         cols: 25, rows: 19, wardens: 1, traps: 5,  gems: 9,  doors: 1, par: 95,
    wall: '#4a5d3a', wallTop: '#6d8a54', floor: '#182114', floorAlt: '#1e2a19', accent: '#cde86b', water: '#22331f' },
  { name: 'Moth Gallery',          cols: 27, rows: 19, wardens: 2, traps: 6,  gems: 10, doors: 1, par: 105,
    wall: '#5a4470', wallTop: '#8266a3', floor: '#1d1628', floorAlt: '#241b33', accent: '#e6c8ff', water: '#2a2040' },
  { name: 'The Flooded Nave',      cols: 29, rows: 21, wardens: 2, traps: 7,  gems: 11, doors: 1, par: 115,
    wall: '#2f6b6b', wallTop: '#449696', floor: '#10201f', floorAlt: '#152927', accent: '#7af2d4', water: '#173d3a' },
  { name: 'Bell-Ringers\u2019 Crypt', cols: 29, rows: 21, wardens: 2, traps: 8, gems: 11, doors: 2, par: 125,
    wall: '#707a85', wallTop: '#9aa5b1', floor: '#1c2126', floorAlt: '#232a31', accent: '#f2e7c9', water: '#2b333c' },
  { name: 'The Ember Shaft',       cols: 31, rows: 21, wardens: 3, traps: 9,  gems: 12, doors: 2, par: 135,
    wall: '#7a3b2e', wallTop: '#a8563f', floor: '#261511', floorAlt: '#2f1a15', accent: '#ff9a5c', water: '#3d2018' },
  { name: 'Choir of Echoes',       cols: 31, rows: 23, wardens: 3, traps: 10, gems: 12, doors: 2, par: 145,
    wall: '#33507a', wallTop: '#4d74a8', floor: '#121c2b', floorAlt: '#172437', accent: '#8fc3ff', water: '#1c2f47' },
  { name: 'The Gilded Sump',       cols: 33, rows: 23, wardens: 3, traps: 11, gems: 13, doors: 2, par: 155,
    wall: '#7a6428', wallTop: '#a8893a', floor: '#221c0e', floorAlt: '#2a2313', accent: '#ffe27a', water: '#38300f' },
  { name: 'Warden\u2019s Deep',    cols: 35, rows: 23, wardens: 4, traps: 12, gems: 14, doors: 3, par: 170,
    wall: '#5e2f4d', wallTop: '#87456e', floor: '#21131c', floorAlt: '#2a1824', accent: '#ff9ad5', water: '#331d2b' },
  { name: 'The Last Stairwell',    cols: 37, rows: 25, wardens: 4, traps: 13, gems: 14, doors: 3, par: 185,
    wall: '#3f4a3a', wallTop: '#5d6e54', floor: '#161c14', floorAlt: '#1c241a', accent: '#b8e986', water: '#242f20' },
  { name: 'Chamber of the Bell',   cols: 39, rows: 25, wardens: 5, traps: 14, gems: 16, doors: 3, par: 210,
    wall: '#8a6d1f', wallTop: '#c29b2e', floor: '#241d0c', floorAlt: '#2e2510', accent: '#fff3b0', water: '#3d3312' },
];

// Nine named wardens stalk the deep floors; each floor fields the next ones.
export const WARDENS = [
  'Brother Silt', 'The Verger', 'Mother Brine', 'Old Tollkeeper', 'Sister Murk',
  'The Undertow', 'Father Rust', 'The Ninth Ringer', 'Emberwick Itself',
];

// 36 relics: 12 kinds in 3 materials, scattered one or two to a floor.
export const RELIC_KINDS = [
  'Handbell', 'Tide Compass', 'Wick Trimmer', 'Choir Key', 'Salt Rosary', 'Diver\u2019s Lamp',
  'Prayer Wheel', 'Flood Gauge', 'Rope Knife', 'Moth Jar', 'Toll Token', 'Bell Clapper',
];
export const RELIC_MATERIALS = ['Brass', 'Verdigris', 'Emberglass'];
export const RELICS = RELIC_MATERIALS.flatMap((m) => RELIC_KINDS.map((k) => `${m} ${k}`));

export const TOOLS = [
  { key: 'F', name: 'Flare', hint: 'charts map · stuns wardens' },
  { key: 'Shift', name: 'Dash', hint: 'burst of speed' },
  { key: 'C', name: 'Chalk', hint: 'marks your trail' },
  { key: 'Click', name: 'Pathfind', hint: 'click corridor to walk' },
];

export const TUNING = {
  playerSpeed: 4.6,        // tiles per second
  dashSpeed: 9.5,
  dashSeconds: 0.28,
  dashCooldown: 1.6,
  wardenSpeed: 2.55,
  lightRadius: 5.2,        // tiles of clear sight
  oilBonus: 1.1,           // extra light per oil flask, capped
  oilCap: 3,
  flareRadius: 9,
  flareStun: 3.5,
  maxHearts: 5,
  hurtCooldown: 1.2,
  gemScore: 50,
  relicScore: 250,
  floorBonus: 400,
};
