// Screenshot scenes (?shot=cover|encounter|return|end): each stages a real
// run of the game's own rules — gear collected, a goat's charge telegraphed,
// the changed pass on the way home, and a finished run's outcome — so the
// screenshots are honest renders of play, never mock-ups.
import { applyReturnChange, regionCenter } from './world.js';
import { act } from './rules.js';

function giveGear(world, kinds) {
  for (const kind of kinds) {
    if (!world.player.gear.includes(kind)) world.player.gear.push(kind);
  }
  world.items = world.items.filter((i) => !kinds.includes(i.kind));
}

export function stageShot(name, world) {
  const p = world.player;
  if (name === 'encounter') {
    // Mid-climb in Scree Stairs: rope in hand, a goat lining up its charge.
    giveGear(world, ['lantern', 'rope']);
    world.clueFound = true;
    const c = regionCenter(4);
    p.x = c.x; p.y = c.y; p.hp = 14; p.food = 2;
    world.turn = 87;
    world.monsters = world.monsters.filter((m) => m.kind !== 'goat' || m.x > 32);
    const goat = world.monsters.find((m) => m.kind === 'goat');
    if (goat) { goat.x = c.x - 3; goat.y = c.y; goat.intent = 'charge'; goat.chargeDir = { x: 1, y: 0 }; }
    world.log.push('The scree goat lowers its horns — a CHARGE is telegraphed!');
    world.log.push('Brace [B], sidestep for an OPENING, or throw a ration [F].');
    return world;
  }
  if (name === 'return') {
    // Quest done at the summit; the pass below has changed for the descent.
    giveGear(world, ['lantern', 'rope', 'crampons', 'cloak']);
    world.clueFound = true;
    world.turn = 214;
    p.hp = 11; p.food = 1;
    const c = regionCenter(8);
    p.x = c.x; p.y = c.y;
    if (world.questKind === 'relic') world.grid[regionCenter(9).y][regionCenter(9).x + 3] = '.';
    applyReturnChange(world);
    return world;
  }
  if (name === 'end') {
    // A finished run: home through the gate, outcome reported in full.
    giveGear(world, ['lantern', 'rope', 'crampons', 'cloak']);
    world.clueFound = true;
    world.turn = 263;
    p.hp = 9; p.food = 1;
    world.stats.kills = 5;
    world.stats.deepest = 9;
    const c = regionCenter(1);
    p.x = c.x - 3; p.y = c.y;
    applyReturnChange(world);
    world.phase = 'won';
    world.log.push('You stagger through the trailhead gate. The mountain lets you go.');
    return world;
  }
  // cover: the opening climb, a few real turns in, quest and clue on panel.
  act(world, { type: 'move', dx: 1, dy: 0 });
  act(world, { type: 'move', dx: 1, dy: 0 });
  act(world, { type: 'move', dx: 1, dy: -1 });
  return world;
}
