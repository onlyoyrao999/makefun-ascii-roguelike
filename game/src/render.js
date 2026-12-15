// Rendering: the whole nine-region pass as coloured ASCII on the left, and a
// plain-language panel on the right (seed, region, quest, clue, gear, the
// current encounter's choices) so the state reads at a glance.
import { GEAR, HEIGHT, REGIONS, WIDTH, itemAt, monsterAt, regionAt } from './world.js';
import { intentText, nearestThreat, outcome } from './rules.js';

const TILE_CLASS = {
  '#': 'rock', '^': 'peak', T: 'pine', '.': 'path', ',': 'grass', ':': 'scree',
  '=': 'ice', '~': 'melt', '>': 'wind', '<': 'wind', '%': 'rubble', ' ': 'dark',
  '*': 'quest', '&': 'quest', '!': 'clue', H: 'home',
};
const ITEM_GLYPH = {
  lantern: 'L', rope: 'R', crampons: 'C', cloak: 'K',
  clue: '!', herb: '+', food: 'f', stone: 'o',
};

function esc(text) {
  return String(text).replace(/[&<>"]/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;',
  }[c]));
}

function minimap(world) {
  const here = regionAt(world.player.x, world.player.y).n;
  let html = '<div class="minimap" aria-label="Nine regions">';
  for (let row = 0; row < 3; row += 1) {
    for (let col = 0; col < 3; col += 1) {
      const region = REGIONS.find((r) => r && r.col === col && r.row === row);
      const cls = region.n === here ? 'cell here' : region.n === 9 ? 'cell goal' : 'cell';
      html += `<span class="${cls}">${region.n}${region.n === here ? ' @' : region.n === 9 ? ' ★' : ''}</span>`;
    }
  }
  return `${html}</div>`;
}

function encounterBox(world) {
  const threat = nearestThreat(world);
  if (!threat || world.phase === 'dead' || world.phase === 'won') {
    return '<div class="encounter calm"><b>No creature near.</b> Climb on — gear gates the danger ahead.</div>';
  }
  const m = threat.monster;
  return `<div class="encounter">
    <b>ENCOUNTER: ${esc(m.glyph)} ${esc(m.name)}</b> (${Math.max(0, m.hp)}/${m.maxHp} HP, ${threat.dist} tiles)<br>
    Intent: <span class="intent">${esc(intentText(m))}</span><br>
    <span class="choices">Move into it = strike · [B] brace · sidestep a charge = OPENING ·
    [F] throw ration · [G] gear flare/snare · [T] stone · [.] wait</span>
  </div>`;
}

export function createRenderer(root) {
  root.innerHTML = `
    <header>
      <h1>WHEN THE MOUNTAIN CALLS</h1>
      <p class="sub">An ASCII roguelike of one seeded pass · nine regions · one quest · a changed way home</p>
    </header>
    <main>
      <section class="mapwrap"><pre id="map" aria-label="ASCII map of the mountain pass"></pre>
      <div id="banner"></div></section>
      <aside id="panel"></aside>
    </main>
    <footer>Art: original ASCII glyphs drawn in code for this game — no external assets, no borrowed art.
    Colour is information: gold = quest, cyan = gear, red = danger. Built as an original roguelike.</footer>`;
  const mapEl = root.querySelector('#map');
  const panelEl = root.querySelector('#panel');
  const bannerEl = root.querySelector('#banner');

  function drawMap(world) {
    const p = world.player;
    let html = '';
    for (let y = 0; y < HEIGHT; y += 1) {
      for (let x = 0; x < WIDTH; x += 1) {
        const region = regionAt(x, y);
        const tint = (region.col + region.row) % 2 === 0 ? ' tint-a' : ' tint-b';
        let glyph = world.grid[y][x];
        let cls = TILE_CLASS[glyph] ?? 'path';
        const item = itemAt(world, x, y);
        if (item) { glyph = ITEM_GLYPH[item.kind]; cls = GEAR[item.kind] ? 'gear' : item.kind === 'clue' ? 'clue' : 'item'; }
        const monster = monsterAt(world, x, y);
        if (monster) {
          glyph = monster.glyph;
          cls = monster.intent === 'charge' ? 'monster charging' : 'monster';
        }
        if (x === p.x && y === p.y) { glyph = '@'; cls = 'player'; }
        const border = x % 16 === 0 || y % 9 === 0 ? ' border' : '';
        html += `<span class="${cls}${tint}${border}">${esc(glyph)}</span>`;
      }
      html += '\n';
    }
    mapEl.innerHTML = html;
  }

  function drawPanel(world) {
    const p = world.player;
    const region = regionAt(p.x, p.y);
    const gearList = Object.entries(GEAR).map(([kind, gear]) => {
      const held = p.gear.includes(kind);
      return `<li class="${held ? 'held' : 'missing'}">${gear.glyph} ${gear.name} — ${held ? 'CARRIED' : 'not yet'} <span>(${gear.gates})</span></li>`;
    }).join('');
    const phaseLine = world.phase === 'return'
      ? '<b class="return">RETURN: the pass has changed — reach the H gate in region 1!</b>'
      : world.phase === 'climb'
        ? '<b>CLIMB: regions 1 → 9, then come back down.</b>'
        : `<b>${esc(outcome(world))}</b>`;
    const changes = world.returnChanges.length
      ? `<div class="changes"><b>How the pass changed:</b><ul>${world.returnChanges.map((c) => `<li>${esc(c)}</li>`).join('')}</ul></div>`
      : '';
    panelEl.innerHTML = `
      <div class="stats">
        <span>SEED <b>${esc(world.seed)}</b></span>
        <span>REGION <b>${region.n}/9 ${esc(region.name)}</b></span>
        <span>HP <b>${p.hp}/${p.maxHp}</b></span>
        <span>RATIONS <b>${p.food}</b></span>
        <span>STONES <b>${p.stones}</b></span>
        <span>TURN <b>${world.turn}</b></span>
      </div>
      ${minimap(world)}
      <div class="quest"><b>QUEST: ${esc(world.quest.title)}</b><br>${esc(world.quest.verb)}</div>
      <div class="clue">${world.clueFound ? esc(world.clue) : 'Clue: not read yet — the ! cairn in region 3 tells the truth.'}</div>
      ${phaseLine}
      ${encounterBox(world)}
      <div class="gearbox"><b>GEAR GATES DANGER</b><ul>${gearList}</ul></div>
      ${changes}
      <div class="log">${world.log.slice(-4).map((line) => `<div>${esc(line)}</div>`).join('')}</div>
      <div class="controls">Move: arrows / WASD / HJKL + diagonals YUBN · [B] brace · [F] throw ration ·
      [G] use gear · [T] stone · [E] eat · [.] wait · [R] restart seed · click a neighbouring tile</div>
      <div class="legend">@ you · w wolf · g goat · c crow · m marmot · B beast · L/R/C/K gear ·
      ! clue · + herb · f ration · o stone · : scree · = ice · &gt; wind · % avalanche · H home gate</div>`;
  }

  return {
    draw(world) {
      drawMap(world);
      drawPanel(world);
      if (world.phase === 'dead' || world.phase === 'won') {
        bannerEl.className = world.phase === 'won' ? 'banner won' : 'banner dead';
        bannerEl.innerHTML = `<b>${world.phase === 'won' ? '🏔 THE MOUNTAIN LETS YOU GO' : '† THE MOUNTAIN KEEPS YOU'}</b>
          <span>${esc(outcome(world))}</span><span>Press [R] to climb seed ${esc(world.seed)} again.</span>`;
      } else {
        bannerEl.className = '';
        bannerEl.innerHTML = '';
      }
    },
  };
}
