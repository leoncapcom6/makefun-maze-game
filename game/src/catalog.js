// EMBERWICK catalogs: every scale number on the census strip is backed by
// a real list in this file. 20 seeds x 6 biomes = 120 labyrinths.

export const CENSUS =
  '120 LABYRINTHS · 6 BIOMES · 48 RELICS · 16 WARDENS · 9 TOOLS · 4 MODES · 24 UPGRADES';

export const SEEDS_PER_BIOME = 20;

export const BIOMES = [
  { name: 'Emberwood', floor: '#2b2118', floorSeen: '#4a3826', wall: '#120d09', accent: '#ffb35c', fog: '#0d0a08' },
  { name: 'Frosthollow', floor: '#1c2733', floorSeen: '#33465c', wall: '#0a1017', accent: '#bfe6ff', fog: '#090d12' },
  { name: 'Verdant Deep', floor: '#1d2b1c', floorSeen: '#35512f', wall: '#0b120b', accent: '#b6e39a', fog: '#0a0f0a' },
  { name: 'Sunken Vault', floor: '#26221a', floorSeen: '#4c4430', wall: '#100e09', accent: '#ffe08a', fog: '#0d0c09' },
  { name: 'Ashen Spire', floor: '#2a2a30', floorSeen: '#4b4b55', wall: '#111116', accent: '#e8e8f2', fog: '#0c0c10' },
  { name: 'Tidebound Crypt', floor: '#17292b', floorSeen: '#2b4c4f', wall: '#081315', accent: '#9be8dd', fog: '#081012' },
];

const RELIC_NAMES = [
  'Cinder Compass', 'Wick of Second Chances', 'Ashen Crown', 'Lantern of Low Tides',
  'Emberheart Locket', 'Map of Burned Bridges', 'Sootglass Monocle', 'Kindling Sigil',
  'Frostbite Charm', 'Verdant Keystone', 'Vaultborn Coin', 'Spirewind Feather',
  'Tidecaller Shell', 'Phoenix Down Quill', 'Obsidian Footprint', 'Gilded Snare',
  'Whispering Bell', 'Charcoal Rosary', 'Smoldering Gauntlet', 'Dawnbreaker Wick',
  'Nightsoil Amulet', 'Stormglass Orb', 'Rootbound Satchel', 'Copper Wayfinder',
  'Ivory Labyrinth', 'Scorched Prayer', 'Mirror of Exits', 'Thornwick Candle',
  'Gravewax Seal', 'Starfall Ember', 'Hollow Crown Shard', 'Riverstone Heart',
  'Mistwalker Boots', 'Ironwood Torch', 'Silken Fuse', 'Dragonbreath Vial',
  'Moonlit Ashes', 'Sunken Bell Clapper', 'Wardenbane Dagger', 'Cartographer Eye',
  'Everburn Match', 'Fungal Lantern', 'Crystal Soot Jar', 'Windrose Pendant',
  'Last Light Reliquary', 'Brimstone Dice', 'Quiet Flame Brooch', 'Exitkeeper Token',
];
const RELIC_GAINS = [
  '+12% score from charted cells', 'Douse gains +2 charges', 'Wardens move 10% slower',
  'Lantern reveals 1 extra ring', 'Checkpoint splits bank +1,500', 'Burned cells cool after 40s',
  'Dead ends are marked on the minimap', 'Dash recharges twice as fast',
  'Frost cells never burn', 'Relic pickups grant +1 tool charge', 'Ghost splits shown live',
  'Flare radius +2', 'Water cells reopen burned routes', 'Survive one warden catch free',
  'Steps score double on new cells', 'Snare freeze lasts +4s',
];
const RELIC_COSTS = [
  'Timer runs 3% faster', 'One tool slot starts empty', 'Fog closes 1 ring tighter',
  'Wardens gain +1 sight', 'Score decays while standing still', 'Dash leaves a brighter trail',
  'Minimap hides wardens', 'Relic pickups burn their cell',
  'Exit pulse is dimmer', 'Chalk marks fade after 30s', 'Ghost runs 2% faster',
  'Bell also alerts the nearest warden', 'Ash-Walk costs 2 charges', 'Catch penalty +5s',
  'Compass shows 4 fewer cells', 'Final score -2% if no relic drafted',
];
const TIERS = ['Common', 'Rare', 'Epic', 'Legendary'];
const EMBLEMS = ['◆', '▲', '●', '✦', '✚', '⬟'];

export const RELICS = RELIC_NAMES.map((name, i) => ({
  id: i,
  name,
  gain: RELIC_GAINS[i % RELIC_GAINS.length],
  cost: RELIC_COSTS[(i * 5 + 3) % RELIC_COSTS.length],
  tier: TIERS[i % 12 === 11 ? 3 : i % 6 === 5 ? 2 : i % 3 === 2 ? 1 : 0],
  power: 12 + ((i * 37) % 84),
  emblem: EMBLEMS[i % EMBLEMS.length],
}));

const WARDEN_ROWS = [
  ['Cinder Hound', 1.15, 5, 'Tracks the freshest burn scar', 900],
  ['Soot Wraith', 0.95, 7, 'Drifts toward lantern light', 1100],
  ['Vault Keeper', 0.8, 4, 'Guards dead ends and relics', 1400],
  ['Frost Revenant', 1.0, 6, 'Freezes corridors it crosses', 1200],
  ['Thorn Stalker', 1.25, 5, 'Ambushes at braided loops', 1000],
  ['Tidebound Acolyte', 0.9, 6, 'Follows water to the exit', 1150],
  ['Ashen Sentinel', 0.75, 8, 'Watches long straight halls', 1600],
  ['Ember Imp', 1.4, 4, 'Darts between burned cells', 750],
  ['Grave Cartographer', 0.85, 7, 'Erases chalk marks it passes', 1300],
  ['Spire Gargoyle', 1.05, 6, 'Drops onto checkpoint routes', 1250],
  ['Mist Shepherd', 0.92, 5, 'Herds runners into dead ends', 1050],
  ['Ironwood Brute', 0.7, 4, 'Smashes through snares slowly', 1800],
  ['Silken Widow', 1.2, 6, 'Webs the shortest path', 1350],
  ['Stormglass Oracle', 0.88, 9, 'Sees through fog near exits', 1700],
  ['Charcoal Monk', 0.98, 5, 'Meditates, then lunges', 950],
  ['Exitkeeper', 1.1, 7, 'Never strays far from the exit', 2000],
];
export const WARDENS = WARDEN_ROWS.map(([name, speed, sight, habit, bounty], i) => ({
  id: i, name, speed, sight, habit, bounty,
}));

// key 1-9 tools; every effect is implemented in run-state.js.
export const TOOLS = [
  { key: '1', name: 'Douse', effect: 'Reopen burned cells', start: 3 },
  { key: '2', name: 'Chalk', effect: 'Mark + chart spot', start: 5 },
  { key: '3', name: 'Compass', effect: 'Reveal route cells', start: 3 },
  { key: '4', name: 'Snare', effect: 'Freeze wardens 8s', start: 2 },
  { key: '5', name: 'Bell', effect: 'Freeze + reveal foes', start: 2 },
  { key: '6', name: 'Ash-Walk', effect: 'Cross burned x5', start: 2 },
  { key: '7', name: 'Flare', effect: 'Reveal wide area', start: 2 },
  { key: '8', name: 'Lantern', effect: 'Chart ring of fog', start: 3 },
  { key: '9', name: 'Iron Key', effect: 'Open faced wall', start: 1 },
];

export const MODES = [
  { name: 'Campaign', blurb: '120 labyrinths, relic draft after each escape' },
  { name: 'Daily Ember', blurb: 'One seeded maze a day, one ghost to beat' },
  { name: 'Ghost Race', blurb: 'Race the cyan trail of your best run' },
  { name: 'Time Trial', blurb: 'No relics, no mercy, pure route speed' },
];

const UPGRADE_NAMES = [
  'Longer Wick', 'Brighter Lantern', 'Deep Pockets', 'Quick Feet', 'Steady Hand',
  'Wide Lantern', 'Thick Boots', 'Keen Ears', 'Map Memory', 'Cool Ashes',
  'Second Wind', 'Lucky Ember', 'Silent Steps', 'Iron Nerves', 'Swift Dash',
  'Clear Sight', 'Warm Cloak', 'Extra Chalk', 'Strong Snare', 'Loud Bell',
  'Bright Flare', 'Spare Key', 'Ghost Sense', 'Exit Instinct',
];
export const UPGRADES = UPGRADE_NAMES.map((name, i) => ({
  id: i,
  name,
  level: 1 + (i % 5),
  cost: 400 + i * 175,
  effect: `Permanent ${name.toLowerCase()} bonus, stacks to level 5`,
}));

export function labyrinthCount() {
  return BIOMES.length * SEEDS_PER_BIOME;
}

// Labyrinth numbers run 1..120: biome changes every 20.
export function labyrinthInfo(index) {
  const n = ((index % labyrinthCount()) + labyrinthCount()) % labyrinthCount();
  const biome = BIOMES[Math.floor(n / SEEDS_PER_BIOME)];
  const seedNo = (n % SEEDS_PER_BIOME) + 1;
  return {
    number: n + 1,
    biome,
    seedNo,
    seed: 1000003 * (Math.floor(n / SEEDS_PER_BIOME) + 1) + seedNo * 7919,
    name: `${biome.name} ${seedNo}`,
  };
}
