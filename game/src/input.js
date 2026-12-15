// Keyboard-first input (plus clicking a neighbouring tile): every key press
// is exactly one turn, as a roguelike should be.
const MOVES = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
  k: [0, -1], j: [0, 1], h: [-1, 0], l: [1, 0],
  y: [-1, -1], u: [1, -1], b: [-1, 1], n: [1, 1],
  q: [-1, -1], e: [1, -1], z: [-1, 1], c: [1, 1],
};

/** Translate a key into a rules action, 'restart', or null. */
export function actionForKey(event) {
  const key = event.key;
  if (key === 'R') return 'restart';
  if (key === 'B') return { type: 'brace' };
  if (key === 'F' || key === 'f') return { type: 'throwFood' };
  if (key === 'G' || key === 'g') return { type: 'gear' };
  if (key === 'T' || key === 't') return { type: 'stone' };
  if (key === 'E') return { type: 'eat' };
  if (key === '.' || key === ' ') return { type: 'wait' };
  const move = MOVES[key] ?? MOVES[key.toLowerCase()];
  if (move) return { type: 'move', dx: move[0], dy: move[1] };
  return null;
}

export function attachInput({ onAction, onRestart, mapElement, world }) {
  window.addEventListener('keydown', (event) => {
    const action = actionForKey(event);
    if (!action) return;
    event.preventDefault();
    if (action === 'restart') onRestart();
    else onAction(action);
  });
  // Clicking one of the eight neighbouring map cells steps that way.
  mapElement.addEventListener('click', (event) => {
    const cell = event.target.closest('span');
    if (!cell) return;
    const cells = [...mapElement.querySelectorAll('span')];
    const index = cells.indexOf(cell);
    const x = index % 48;
    const y = Math.floor(index / 48);
    const dx = Math.sign(x - world().player.x);
    const dy = Math.sign(y - world().player.y);
    if (dx !== 0 || dy !== 0) onAction({ type: 'move', dx, dy });
  });
}
