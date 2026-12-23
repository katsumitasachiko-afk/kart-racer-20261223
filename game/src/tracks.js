const rivalNames = [
  'Sari',
  'Bima',
  'Kiko',
  'Rani',
  'Jago',
  'Mika',
  'Tara',
  'YOU',
];

const rivalColours = [
  '#f36c4e',
  '#f5c846',
  '#45c6bb',
  '#a87de4',
  '#f18bbb',
  '#87d867',
  '#5899ef',
  '#f5f0de',
];

const itemDefinitions = [
  {
    id: 'chili',
    name: 'Chili Boost',
    kind: 'speed',
    colour: '#f0643d',
    description: 'A hot burst of forward speed.',
    weightBehind: 9,
    weightAhead: 2,
  },
  {
    id: 'coconut',
    name: 'Coconut Shield',
    kind: 'shield',
    colour: '#e8d6a0',
    description: 'Blocks one impact.',
    weightBehind: 4,
    weightAhead: 4,
  },
  {
    id: 'durian',
    name: 'Durian Drop',
    kind: 'hazard',
    colour: '#b3c95c',
    description: 'Leave a spiky trap behind.',
    weightBehind: 2,
    weightAhead: 6,
  },
  {
    id: 'kite',
    name: 'Kite Draft',
    kind: 'draft',
    colour: '#e57b9b',
    description: 'A ribbon of wind pulls toward the racer ahead.',
    weightBehind: 8,
    weightAhead: 1,
  },
];

function segment(curve, hill, length) {
  return {
    curve,
    hill,
    length,
  };
}

const batikSegments = [
  segment(0.00, 0.10, 130),
  segment(0.25, 0.20, 170),
  segment(0.70, 0.35, 190),
  segment(0.30, -0.15, 120),
  segment(-0.50, -0.30, 180),
  segment(-0.85, 0.10, 210),
  segment(-0.25, 0.20, 150),
  segment(0.10, -0.10, 110),
];

const mangroveSegments = [
  segment(-0.10, 0.10, 120),
  segment(-0.65, 0.25, 180),
  segment(-0.20, -0.20, 145),
  segment(0.80, 0.15, 220),
  segment(0.45, 0.35, 190),
  segment(-0.70, -0.15, 165),
  segment(-0.30, 0.10, 135),
  segment(0.55, -0.20, 180),
];

const volcanoSegments = [
  segment(0.15, 0.20, 145),
  segment(0.55, 0.35, 180),
  segment(0.90, 0.10, 205),
  segment(0.20, -0.25, 140),
  segment(-0.60, -0.35, 190),
  segment(-0.95, 0.20, 215),
  segment(-0.35, 0.25, 160),
  segment(0.30, -0.10, 125),
];

function makeTrack(data) {
  return {
    id: data.id,
    name: data.name,
    subtitle: data.subtitle,
    palette: { ...data.palette },
    segments: data.segments.map(part => ({ ...part })),
    sceneryDensity: data.sceneryDensity,
    itemRows: [...data.itemRows],
    boostPads: [...data.boostPads],
    shortcut: { ...data.shortcut },
    minimap: data.minimap.map(point => [...point]),
    rivalNames: [...rivalNames],
    rivalColours: [...rivalColours],
    items: itemDefinitions.map(item => ({ ...item })),
    scenery: { ...data.scenery },
    musicMood: data.musicMood,
  };
}

const batikTerraces = makeTrack({
  id: 'batik-terraces',
  name: 'Batik Terraces',
  subtitle: 'Flooded paddies beneath the great cone',
  palette: {
    sky: '#56bfd0',
    water: '#288f91',
    road: '#293b43',
    edge: '#f3eee0',
    accent: '#ed7045',
    banner: '#bd483f',
    paddyLight: '#4d9e97',
    bund: '#a3b971',
  },
  segments: batikSegments,
  sceneryDensity: 0.82,
  itemRows: [0.14, 0.38, 0.64, 0.87],
  boostPads: [0.29, 0.72],
  shortcut: {
    start: 0.48,
    end: 0.55,
    label: 'TERRACE CUT',
    inside: -1,
  },
  minimap: [
    [0.08, 0.48],
    [0.20, 0.42],
    [0.34, 0.55],
    [0.50, 0.43],
    [0.67, 0.56],
    [0.84, 0.40],
    [0.96, 0.50],
  ],
  scenery: {
    bamboo: 0.78,
    palms: 0.44,
    houses: 0.33,
    gates: 3,
  },
  musicMood: 'bright-percussion',
});

const bambooMangrove = makeTrack({
  id: 'bamboo-mangrove',
  name: 'Bamboo Mangrove Run',
  subtitle: 'A winding boardwalk through green water',
  palette: {
    sky: '#73c9bb',
    water: '#237d79',
    road: '#273b3b',
    edge: '#f1e5bd',
    accent: '#e6b84d',
    banner: '#a94339',
    paddyLight: '#468f78',
    bund: '#9aad6a',
  },
  segments: mangroveSegments,
  sceneryDensity: 1,
  itemRows: [0.12, 0.31, 0.53, 0.77, 0.92],
  boostPads: [0.24, 0.61, 0.84],
  shortcut: {
    start: 0.40,
    end: 0.47,
    label: 'MANGROVE CUT',
    inside: 1,
  },
  minimap: [
    [0.08, 0.52],
    [0.23, 0.40],
    [0.36, 0.58],
    [0.52, 0.46],
    [0.69, 0.60],
    [0.82, 0.42],
    [0.96, 0.51],
  ],
  scenery: {
    bamboo: 1,
    palms: 0.68,
    houses: 0.18,
    gates: 4,
  },
  musicMood: 'wood-and-water',
});

const volcanoRim = makeTrack({
  id: 'volcano-rim',
  name: 'Volcano Rim',
  subtitle: 'Climb high above the paddies and skim the rim',
  palette: {
    sky: '#64b9d1',
    water: '#318e85',
    road: '#2c3941',
    edge: '#f4ecdc',
    accent: '#f1784c',
    banner: '#d0a84d',
    paddyLight: '#54a29a',
    bund: '#b1b87a',
  },
  segments: volcanoSegments,
  sceneryDensity: 0.72,
  itemRows: [0.10, 0.34, 0.58, 0.79],
  boostPads: [0.20, 0.51, 0.82],
  shortcut: {
    start: 0.67,
    end: 0.73,
    label: 'RIM RUN',
    inside: -1,
  },
  minimap: [
    [0.08, 0.50],
    [0.19, 0.57],
    [0.33, 0.39],
    [0.49, 0.53],
    [0.65, 0.40],
    [0.81, 0.58],
    [0.96, 0.49],
  ],
  scenery: {
    bamboo: 0.61,
    palms: 0.39,
    houses: 0.24,
    gates: 3,
  },
  musicMood: 'high-rim-drum',
});

export const tracks = [
  batikTerraces,
  bambooMangrove,
  volcanoRim,
];

export const names = rivalNames;
export const colors = rivalColours;
export const items = itemDefinitions;

export function trackAt(index) {
  const wrapped = ((index % tracks.length) + tracks.length) % tracks.length;
  return tracks[wrapped];
}

export function cloneTrack(index) {
  const source = trackAt(index);
  return {
    ...source,
    palette: { ...source.palette },
    segments: source.segments.map(part => ({ ...part })),
    itemRows: [...source.itemRows],
    boostPads: [...source.boostPads],
    shortcut: { ...source.shortcut },
    minimap: source.minimap.map(point => [...point]),
    rivalNames: [...source.rivalNames],
    rivalColours: [...source.rivalColours],
    items: source.items.map(item => ({ ...item })),
    scenery: { ...source.scenery },
  };
}
