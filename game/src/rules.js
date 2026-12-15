// Turn rules: keyboard movement, bump combat, and the tactical choices that
// decide ordinary encounters — brace a telegraphed charge, sidestep it for an
// opening, throw a ration to distract, flare/snare with gear, or throw a stone.
import {
  GEAR, applyReturnChange, isWall, itemAt, monsterAt, regionAt, tileAt,
} from './world.js';

function say(world, line) {
  world.log.push(line);
  if (world.log.length > 40) world.log.splice(0, world.log.length - 40);
}

/** Deterministic coin flip from seed+turn+place, so replays match. */
function flip(world, salt) {
  let h = 0;
  const text = `${world.seed}:${world.turn}:${salt}`;
  for (let i = 0; i < text.length; i += 1) h = (Math.imul(h, 31) + text.charCodeAt(i)) >>> 0;
  return (h % 100) / 100;
}

export function hasGear(world, kind) {
  return world.player.gear.includes(kind);
}

/** The nearest living monster that matters, with its telegraphed intent. */
export function nearestThreat(world) {
  const p = world.player;
  let best = null;
  for (const m of world.monsters) {
    if (m.hp <= 0) continue;
    const dist = Math.abs(m.x - p.x) + Math.abs(m.y - p.y);
    if (dist <= 6 && (!best || dist < best.dist)) best = { monster: m, dist };
  }
  return best;
}

function intentText(m) {
  if (m.stunned > 0) return 'stunned — free turns!';
  if (m.distracted > 0) return 'distracted by food';
  switch (m.intent) {
    case 'charge': return 'CHARGE telegraphed along the line — [B] brace it or sidestep!';
    case 'flank': return 'FLANKING with its packmate — break the pair or brace';
    case 'steal': return 'about to STEAL a ration — [B] guard or [F] feed it first';
    case 'beg': return 'blocking the path, begging — [F] bribe, bump, or walk around';
    default: return 'prowling closer';
  }
}
export { intentText };

function updateIntents(world) {
  const p = world.player;
  for (const m of world.monsters) {
    if (m.hp <= 0) continue;
    const dx = p.x - m.x;
    const dy = p.y - m.y;
    const dist = Math.abs(dx) + Math.abs(dy);
    m.intent = 'prowl';
    if (m.kind === 'goat' && dist >= 2 && dist <= 4 && (dx === 0 || dy === 0)) {
      m.intent = 'charge';
      m.chargeDir = { x: Math.sign(dx), y: Math.sign(dy) };
    } else if (m.kind === 'wolf' && dist <= 2
      && world.monsters.some((o) => o !== m && o.hp > 0
        && Math.abs(o.x - p.x) + Math.abs(o.y - p.y) <= 1)) {
      m.intent = 'flank';
    } else if (m.kind === 'crow' && dist <= 2) m.intent = 'steal';
    else if (m.kind === 'marmot' && dist <= 2) m.intent = 'beg';
  }
}

function hurt(world, amount, why) {
  const p = world.player;
  const dealt = p.braced ? Math.ceil(amount / 2) : amount;
  p.hp -= dealt;
  say(world, `${why} (-${dealt} HP${p.braced ? ', braced' : ''})`);
  if (p.hp <= 0 && world.phase !== 'dead') {
    p.hp = 0;
    world.phase = 'dead';
    say(world, 'The mountain keeps another climber. Death ends the run.');
  }
}

function killCheck(world, m) {
  if (m.hp > 0) return;
  world.stats.kills += 1;
  say(world, `The ${m.name} is driven off!`);
  if (m.kind === 'beast' && world.phase === 'climb') applyReturnChange(world);
}

function attack(world, m) {
  const p = world.player;
  const bonus = p.opening ? 3 : 0;
  const dmg = 3 + bonus;
  m.hp -= dmg;
  say(world, `You strike the ${m.name} for ${dmg}${bonus ? ' — OPENING!' : ''} (${Math.max(0, m.hp)}/${m.maxHp} HP)`);
  p.opening = false;
  killCheck(world, m);
}

function pickup(world) {
  const p = world.player;
  const item = itemAt(world, p.x, p.y);
  if (!item) return;
  world.items = world.items.filter((i) => i !== item);
  if (GEAR[item.kind]) {
    p.gear.push(item.kind);
    world.stats.gearFound += 1;
    say(world, `GEAR: ${GEAR[item.kind].name} — now safe from ${GEAR[item.kind].gates}. Press [G] to use it in a fight.`);
  } else if (item.kind === 'clue') {
    world.clueFound = true;
    say(world, world.clue);
  } else if (item.kind === 'herb') {
    p.hp = Math.min(p.maxHp, p.hp + 4);
    say(world, 'Alpine herb: +4 HP.');
  } else if (item.kind === 'food') {
    p.food += 1;
    say(world, 'Trail ration picked up. [E] eat, [F] throw to distract.');
  } else if (item.kind === 'stone') {
    p.stones += 1;
    say(world, 'A good throwing stone. [T] throws it.');
  }
}

function terrainEffect(world, dx, dy) {
  const p = world.player;
  const ch = tileAt(world, p.x, p.y);
  if (ch === ':' && !hasGear(world, 'rope') && flip(world, 'scree') < 0.45) {
    hurt(world, 1, 'Loose scree slides under you (a rope would steady this)');
  } else if (ch === ' ' && !hasGear(world, 'lantern') && flip(world, 'dark') < 0.5) {
    hurt(world, 1, 'You stumble in the dark hollow (a lantern would light this)');
  } else if (ch === '~' && !hasGear(world, 'rope') && flip(world, 'melt') < 0.6) {
    hurt(world, 1, 'Meltwater knocks you down (a rope would steady this)');
  } else if (ch === '=' && !hasGear(world, 'crampons')) {
    const nx = p.x + dx;
    const ny = p.y + dy;
    if (!isWall(tileAt(world, nx, ny)) && !monsterAt(world, nx, ny)) {
      p.x = nx; p.y = ny;
      say(world, 'Blue ice! You slide an extra tile (crampons would bite).');
    }
  } else if ((ch === '>' || ch === '<') && !hasGear(world, 'cloak')
    && regionAt(p.x, p.y).n === 8) {
    const push = ch === '>' ? 1 : -1;
    if (!isWall(tileAt(world, p.x + push, p.y)) && !monsterAt(world, p.x + push, p.y)) {
      p.x += push;
      say(world, `Ridge wind shoves you ${push > 0 ? 'east' : 'west'} (a storm cloak would anchor you).`);
    }
  }
}

function monsterTurn(world) {
  const p = world.player;
  for (const m of world.monsters) {
    if (m.hp <= 0 || world.phase === 'dead' || world.phase === 'won') continue;
    if (m.stunned > 0) { m.stunned -= 1; continue; }
    if (m.distracted > 0) { m.distracted -= 1; continue; }
    const dist = Math.abs(m.x - p.x) + Math.abs(m.y - p.y);
    if (m.intent === 'charge' && m.chargeDir) {
      // The telegraphed charge resolves: brace crashes it, a sidestep lets
      // it thunder past into the rock and leaves it stunned and open.
      let steps = 0;
      while (steps < 5) {
        const nx = m.x + m.chargeDir.x;
        const ny = m.y + m.chargeDir.y;
        if (nx === p.x && ny === p.y) {
          if (p.braced) {
            m.stunned = 2;
            p.opening = true;
            say(world, `You BRACE the ${m.name}'s charge — it crashes, stunned. Your next strike is an OPENING.`);
            hurt(world, 1, 'The impact still jars you');
          } else {
            hurt(world, m.atk + 2, `The ${m.name} charges straight into you`);
          }
          break;
        }
        if (isWall(tileAt(world, nx, ny)) || monsterAt(world, nx, ny)) {
          m.stunned = 2;
          p.opening = true;
          say(world, `The ${m.name} charges past and smashes into rock — stunned, OPENING!`);
          break;
        }
        m.x = nx; m.y = ny; steps += 1;
      }
      if (steps >= 5 && m.stunned === 0) {
        // It thundered past a sidestep and ran out of mountain: winded.
        m.stunned = 2;
        p.opening = true;
        say(world, `The ${m.name} charges past you and skids to a halt — winded, OPENING!`);
      }
      continue;
    }
    if (dist <= 1) {
      if (m.intent === 'steal' && p.food > 0 && !p.braced) {
        p.food -= 1;
        say(world, `The ${m.name} snatches a ration and flaps off! ([B] would have guarded it)`);
        m.x += m.x < p.x ? -2 : 2;
      } else if (m.intent === 'beg') {
        say(world, `The ${m.name} sits on your boot, begging. [F] bribe it or bump it aside.`);
      } else {
        const flank = m.intent === 'flank' ? 1 : 0;
        hurt(world, m.atk + flank, `The ${m.name} hits you${flank ? ' from the flank' : ''}`);
        if (p.braced) { m.hp -= 1; say(world, 'Your brace counters for 1.'); killCheck(world, m); }
      }
      continue;
    }
    if (dist <= 7) {
      const options = [
        { x: m.x + Math.sign(p.x - m.x), y: m.y },
        { x: m.x, y: m.y + Math.sign(p.y - m.y) },
        { x: m.x + Math.sign(p.x - m.x), y: m.y + Math.sign(p.y - m.y) },
      ];
      // Wolves prefer a flanking square beside the player over a head-on one.
      const spot = options.find((o) => !isWall(tileAt(world, o.x, o.y))
        && !monsterAt(world, o.x, o.y) && !(o.x === p.x && o.y === p.y));
      if (spot) { m.x = spot.x; m.y = spot.y; }
    }
  }
}

function finishTurn(world) {
  world.turn += 1;
  const region = regionAt(world.player.x, world.player.y);
  world.stats.deepest = Math.max(world.stats.deepest, region.n);
  if (world.turn % 45 === 0 && world.phase !== 'dead') {
    if (world.player.food > 0) { world.player.food -= 1; say(world, 'You eat a ration on the move.'); }
    else hurt(world, 1, 'Hunger gnaws at you');
  }
  monsterTurn(world);
  world.player.braced = false;
  updateIntents(world);
}

/** One keyboard turn. action: {type:'move',dx,dy} | brace | wait | throwFood | gear | stone | eat */
export function act(world, action) {
  if (world.phase === 'dead' || world.phase === 'won') return world;
  const p = world.player;
  if (action.type === 'move') {
    const nx = p.x + action.dx;
    const ny = p.y + action.dy;
    const target = monsterAt(world, nx, ny);
    const ch = tileAt(world, nx, ny);
    if (target) {
      attack(world, target);
    } else if (ch === '&' && world.questKind === 'curse') {
      world.shrineHits += 1;
      say(world, `You strike the curse shrine (${world.shrineHits}/3). The wind screams.`);
      if (world.shrineHits >= 3) applyReturnChange(world);
    } else if (isWall(ch)) {
      say(world, 'Rock. The pass goes another way.');
      return world; // bumping rock is free, not a turn
    } else {
      p.x = nx; p.y = ny;
      if (ch === '*' && world.questKind === 'relic' && world.phase === 'climb') {
        world.grid[ny][nx] = '.';
        say(world, 'You lift the Sun Relic. It is warm as a held coal.');
        applyReturnChange(world);
      }
      if (ch === 'H' && world.phase === 'return') {
        world.phase = 'won';
        say(world, 'You stagger through the trailhead gate. The mountain lets you go.');
      }
      pickup(world);
      terrainEffect(world, action.dx, action.dy);
      pickup(world);
    }
  } else if (action.type === 'brace') {
    p.braced = true;
    world.stats.choices += 1;
    say(world, 'You brace: half damage, counter-blows, charges crash on you.');
  } else if (action.type === 'wait') {
    say(world, 'You wait, watching the pass breathe.');
  } else if (action.type === 'throwFood') {
    const threat = nearestThreat(world);
    if (p.food <= 0) { say(world, 'No rations left to throw.'); return world; }
    if (!threat) { say(world, 'Nothing near enough to distract.'); return world; }
    p.food -= 1;
    world.stats.choices += 1;
    threat.monster.distracted = 3;
    say(world, `You toss a ration — the ${threat.monster.name} forgets you for 3 turns.`);
  } else if (action.type === 'gear') {
    world.stats.choices += 1;
    if (hasGear(world, 'lantern')) {
      let hit = 0;
      for (const m of world.monsters) {
        if (m.hp > 0 && Math.abs(m.x - p.x) + Math.abs(m.y - p.y) <= 2) {
          m.stunned = Math.max(m.stunned, 2);
          if (m.kind === 'beast') m.hp -= 3;
          hit += 1;
          killCheck(world, m);
        }
      }
      say(world, hit ? `Lantern FLARE! ${hit} creature(s) blinded and stunned.` : 'Lantern flare lights empty rock.');
    } else if (hasGear(world, 'rope')) {
      const threat = nearestThreat(world);
      if (threat && threat.dist <= 3) {
        threat.monster.stunned = 3;
        say(world, `Rope SNARE! The ${threat.monster.name} is tangled for 3 turns.`);
      } else say(world, 'No creature in snare range.');
    } else {
      say(world, 'No usable gear yet — find the lantern (region 2) or rope (region 3).');
      return world;
    }
  } else if (action.type === 'stone') {
    const threat = nearestThreat(world);
    if (p.stones <= 0) { say(world, 'No stones left.'); return world; }
    if (!threat || threat.dist > 4) { say(world, 'Nothing in stone range.'); return world; }
    p.stones -= 1;
    world.stats.choices += 1;
    threat.monster.hp -= 2;
    say(world, `Your stone cracks the ${threat.monster.name} for 2.`);
    killCheck(world, threat.monster);
  } else if (action.type === 'eat') {
    if (p.food <= 0) { say(world, 'No rations to eat.'); return world; }
    p.food -= 1;
    p.hp = Math.min(p.maxHp, p.hp + 5);
    say(world, 'You eat properly: +5 HP.');
  }
  finishTurn(world);
  return world;
}

export function outcome(world) {
  const region = regionAt(world.player.x, world.player.y);
  if (world.phase === 'won') {
    return `OUTCOME: QUEST COMPLETE — ${world.quest.title}, home in ${world.turn} turns, ${world.player.hp} HP left, ${world.stats.kills} creatures driven off.`;
  }
  if (world.phase === 'dead') {
    return `OUTCOME: DIED in region ${region.n} (${region.name}) on turn ${world.turn}, quest "${world.quest.title}" ${world.questDone ? 'done but the return failed' : 'unfinished'}, deepest region ${world.stats.deepest}/9.`;
  }
  return `Run in progress: region ${region.n}/9, turn ${world.turn}.`;
}
