// World generation: a seeded mountain pass of nine connected regions (3x3),
// one quest chosen by the seed, a true clue, gear that gates danger, and the
// changed pass the adventurer must cross on the way back down.
import { createRandom } from './random.js';

export const WIDTH = 48;
export const HEIGHT = 27;
export const REGION_W = 16;
export const REGION_H = 9;

// Regions are numbered along the climbing snake: 1 Trailhead (south-west)
// east to 3, up and west to 6, then east along the top to 9, the summit.
export const REGIONS = [
  null,
  { n: 1, name: 'Trailhead Pines', col: 0, row: 2, theme: 'pines' },
  { n: 2, name: 'Lantern Hollow', col: 1, row: 2, theme: 'dark' },
  { n: 3, name: 'Cairn Meadow', col: 2, row: 2, theme: 'meadow' },
  { n: 4, name: 'Scree Stairs', col: 2, row: 1, theme: 'scree' },
  { n: 5, name: 'Wolf Col', col: 1, row: 1, theme: 'col' },
  { n: 6, name: 'Blue Ice Shelf', col: 0, row: 1, theme: 'ice' },
  { n: 7, name: 'Raven Crags', col: 0, row: 0, theme: 'crags' },
  { n: 8, name: 'Howling Ridge', col: 1, row: 0, theme: 'wind' },
  { n: 9, name: 'Summit Shrine', col: 2, row: 0, theme: 'summit' },
];

export const GEAR = {
  lantern: { glyph: 'L', name: 'storm lantern', gates: 'dark hollow & flare vs beasts' },
  rope: { glyph: 'R', name: 'climbing rope', gates: 'scree, meltwater & snares' },
  crampons: { glyph: 'C', name: 'iron crampons', gates: 'blue ice' },
  cloak: { glyph: 'K', name: 'storm cloak', gates: 'ridge wind' },
};

export const QUESTS = {
  relic: { title: 'Recover the Sun Relic', glyph: '*', verb: 'Take the * relic in region 9, then return to the H trailhead gate.' },
  curse: { title: 'Break the Summit Curse', glyph: '&', verb: 'Strike the & curse shrine in region 9 three times, then return to H.' },
  beast: { title: 'Drive Out the Summit Beast', glyph: 'B', verb: 'Defeat the B beast in region 9, then return to the H trailhead gate.' },
};

const MONSTER_KINDS = {
  wolf: { glyph: 'w', name: 'pass wolf', hp: 6, atk: 2 },
  goat: { glyph: 'g', name: 'scree goat', hp: 7, atk: 3 },
  crow: { glyph: 'c', name: 'ration crow', hp: 3, atk: 1 },
  marmot: { glyph: 'm', name: 'bold marmot', hp: 4, atk: 1 },
};

export function regionAt(x, y) {
  const col = Math.min(2, Math.max(0, Math.floor(x / REGION_W)));
  const row = Math.min(2, Math.max(0, Math.floor(y / REGION_H)));
  return REGIONS.find((r) => r && r.col === col && r.row === row);
}

export function regionCenter(n) {
  const r = REGIONS[n];
  return { x: r.col * REGION_W + 8, y: r.row * REGION_H + 4 };
}

const key = (x, y) => `${x},${y}`;
export const tileKey = key;

function carve(grid, x, y, ch = '.') {
  if (x > 0 && y > 0 && x < WIDTH - 1 && y < HEIGHT - 1) grid[y][x] = ch;
}

function carvePath(grid, a, b, rng, ch = '.') {
  // An L-shaped corridor with a seeded bend and a little width, so the nine
  // regions always connect even where the theme scatters walls.
  let { x, y } = a;
  const horizontalFirst = rng.chance(0.5);
  const stepX = () => { x += Math.sign(b.x - x); carve(grid, x, y, ch); carve(grid, x, y + 1, ch); };
  const stepY = () => { y += Math.sign(b.y - y); carve(grid, x, y, ch); carve(grid, x + 1, y, ch); };
  if (horizontalFirst) {
    while (x !== b.x) stepX();
    while (y !== b.y) stepY();
  } else {
    while (y !== b.y) stepY();
    while (x !== b.x) stepX();
  }
  carve(grid, b.x, b.y, ch);
}

function themeTile(theme, rng) {
  const roll = rng.next();
  switch (theme) {
    case 'pines': return roll < 0.16 ? 'T' : roll < 0.3 ? ',' : '.';
    case 'dark': return roll < 0.2 ? '#' : roll < 0.62 ? ' ' : '.';
    case 'meadow': return roll < 0.08 ? 'T' : roll < 0.45 ? ',' : '.';
    case 'scree': return roll < 0.14 ? '^' : roll < 0.55 ? ':' : '.';
    case 'col': return roll < 0.16 ? '^' : roll < 0.3 ? ',' : '.';
    case 'ice': return roll < 0.1 ? '^' : roll < 0.62 ? '=' : '.';
    case 'crags': return roll < 0.2 ? '^' : roll < 0.34 ? ':' : '.';
    case 'wind': return roll < 0.1 ? '^' : roll < 0.5 ? '>' : '.';
    case 'summit': return roll < 0.14 ? '^' : roll < 0.3 ? '=' : '.';
    default: return '.';
  }
}

/** Build a complete run from a seed. Pure and deterministic. */
export function createWorld(seed) {
  const rng = createRandom(seed);
  const grid = [];
  for (let y = 0; y < HEIGHT; y += 1) {
    const row = [];
    for (let x = 0; x < WIDTH; x += 1) {
      if (x === 0 || y === 0 || x === WIDTH - 1 || y === HEIGHT - 1) row.push('#');
      else row.push(themeTile(regionAt(x, y).theme, rng));
    }
    grid.push(row);
  }
  // The climbing snake 1-2-...-9, plus two vertical shortcuts that the
  // return journey will make matter.
  for (let n = 1; n < 9; n += 1) carvePath(grid, regionCenter(n), regionCenter(n + 1), rng);
  carvePath(grid, regionCenter(3), regionCenter(4), rng, ':');
  carvePath(grid, regionCenter(6), regionCenter(7), rng, '=');
  carvePath(grid, regionCenter(2), regionCenter(5), rng, ' ');

  const questKind = rng.pick(Object.keys(QUESTS));
  const weakness = rng.pick(['lantern flare [G]', 'rope snare [G]', 'a thrown ration [F]']);
  const start = regionCenter(1);
  const summit = regionCenter(9);
  grid[start.y][start.x - 3] = 'H'; // H = home: the trailhead gate you must regain
  grid[summit.y][summit.x + 3] = QUESTS[questKind].glyph === 'B' ? '.' : QUESTS[questKind].glyph;

  const items = [];
  const occupied = new Set([key(start.x, start.y), key(summit.x + 3, summit.y)]);
  function place(kind, region, dx = 0, dy = 0) {
    for (let tries = 0; tries < 80; tries += 1) {
      const c = regionCenter(region);
      const x = c.x + dx + rng.int(-4, 4);
      const y = c.y + dy + rng.int(-2, 2);
      const t = grid[y]?.[x];
      if (!occupied.has(key(x, y)) && t !== '#' && t !== '^' && t !== 'T') {
        occupied.add(key(x, y));
        carve(grid, x, y, '.');
        items.push({ x, y, kind });
        return { x, y };
      }
    }
    const c = regionCenter(region);
    items.push({ x: c.x + dx, y: c.y + dy, kind });
    return { x: c.x + dx, y: c.y + dy };
  }

  // Gear sits one region before the danger it gates.
  place('lantern', 2, -3, -2);
  place('rope', 3, 3, 2);
  place('crampons', 5, -3, 2);
  place('cloak', 7, 3, -2);
  place('clue', 3, -2, -2);
  for (const region of [1, 3, 5, 7, 8]) place('herb', region);
  for (const region of [2, 4, 6]) place('food', region);
  for (const region of [1, 4, 7]) place('stone', region);

  const monsters = [];
  function spawn(kind, region, dx = 0, dy = 0) {
    const spot = place(`monster:${kind}`, region, dx, dy);
    items.pop(); // monsters are actors, not floor items
    const base = MONSTER_KINDS[kind];
    monsters.push({
      x: spot.x, y: spot.y, kind, glyph: base.glyph, name: base.name,
      hp: base.hp, maxHp: base.hp, atk: base.atk, intent: 'prowl', stunned: 0,
    });
  }
  spawn('marmot', 2, 3, 1);
  spawn('crow', 3, 1, -2);
  spawn('goat', 4, -2, 0);
  spawn('wolf', 5, 2, -1);
  spawn('wolf', 5, -4, 1);
  spawn('goat', 6, 3, 1);
  spawn('crow', 7, -2, 1);
  spawn('goat', 8, -3, 0);
  spawn('wolf', 8, 3, 2);
  if (questKind === 'beast') {
    monsters.push({
      x: summit.x + 3, y: summit.y, kind: 'beast', glyph: 'B', name: 'summit beast',
      hp: 16, maxHp: 16, atk: 3, intent: 'prowl', stunned: 0,
    });
  }

  const clue = questKind === 'relic'
    ? `True clue: the * relic waits in region 9. Taking it wakes the pass — the way down will not be the way up. Weakness: ${weakness}.`
    : questKind === 'curse'
      ? `True clue: the & shrine in region 9 breaks after 3 strikes. Each strike calls the wind. Weakness: ${weakness}.`
      : `True clue: the B beast in region 9 fears ${weakness} most. Do not trade blows fairly.`;

  return {
    seed: String(seed),
    grid,
    items,
    monsters,
    questKind,
    quest: QUESTS[questKind],
    clue,
    weakness,
    clueFound: false,
    phase: 'climb', // climb -> return -> won | dead
    shrineHits: 0,
    turn: 0,
    player: {
      x: start.x, y: start.y, hp: 18, maxHp: 18, food: 3, stones: 2,
      gear: [], braced: false, opening: false,
    },
    log: [
      `Seed ${seed}: ${QUESTS[questKind].title}.`,
      'Climb regions 1 to 9. Read the ! cairn in region 3.',
    ],
    stats: { kills: 0, gearFound: 0, deepest: 1, choices: 0 },
    returnChanges: [],
  };
}

export function tileAt(world, x, y) {
  return world.grid[y]?.[x] ?? '#';
}

export function isWall(ch) {
  return ch === '#' || ch === '^' || ch === 'T' || ch === '%';
}

export function monsterAt(world, x, y) {
  return world.monsters.find((m) => m.hp > 0 && m.x === x && m.y === y);
}

export function itemAt(world, x, y) {
  return world.items.find((i) => i.x === x && i.y === y);
}

/**
 * The pass changes once the quest is done: an avalanche seals the old scree
 * corridor, blue ice melts to meltwater, ridge wind reverses, a crack opens
 * a new shortcut in Wolf Col, and wolves drift down toward the trailhead.
 * Every change is listed so the return screen can name it.
 */
export function applyReturnChange(world) {
  if (world.phase !== 'climb') return;
  world.phase = 'return';
  world.questDone = true;
  const changes = [];
  const scree = regionCenter(4);
  for (let dy = -2; dy <= 2; dy += 1) {
    world.grid[scree.y + dy][scree.x - 6] = '%';
  }
  changes.push('Avalanche: % rubble seals the old region 4 corridor — use the region 3 shortcut.');
  let melted = 0;
  let reversed = 0;
  for (let y = 1; y < HEIGHT - 1; y += 1) {
    for (let x = 1; x < WIDTH - 1; x += 1) {
      if (world.grid[y][x] === '=') { world.grid[y][x] = '~'; melted += 1; }
      if (world.grid[y][x] === '>') { world.grid[y][x] = '<'; reversed += 1; }
    }
  }
  if (melted) changes.push('Thaw: blue ice = has melted to ~ meltwater (rope keeps you steady).');
  if (reversed) changes.push('Storm turn: ridge wind now blows <, pushing you back up the ridge.');
  const col = regionCenter(5);
  for (let dy = -4; dy <= 4; dy += 1) carve(world.grid, col.x + 6, col.y + dy, '.');
  changes.push('A fresh crack opens a shortcut through region 5, Wolf Col.');
  for (const region of [2, 3]) {
    const c = regionCenter(region);
    world.monsters.push({
      x: c.x + 2, y: c.y - 1, kind: 'wolf', glyph: 'w', name: 'return wolf',
      hp: 6, maxHp: 6, atk: 2, intent: 'prowl', stunned: 0,
    });
  }
  changes.push('Wolves have drifted down to regions 2-3. The way home is hunted.');
  world.returnChanges = changes;
  world.log.push('QUEST DONE — now get back to the H trailhead gate in region 1!');
  for (const line of changes) world.log.push(line);
}
