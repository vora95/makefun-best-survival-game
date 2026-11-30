// Emberfall — keyboard and mouse. One clear job: turn device events into
// the small input object the game loop reads. No game logic lives here.
export function createInput(canvas) {
  const keys = new Set();
  const input = {
    up: false, down: false, left: false, right: false,
    click: null, // {x, y} in canvas pixels, consumed by the loop
    pressed: new Set(), // keys pressed since last consume
    mouse: { x: 0, y: 0 },
    muted: false,
  };

  const map = {
    KeyW: 'up', ArrowUp: 'up',
    KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
  };

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    keys.add(e.code);
    input.pressed.add(e.code);
    const dir = map[e.code];
    if (dir) input[dir] = true;
  });
  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
    const dir = map[e.code];
    if (dir) {
      // Recompute from the keys still held, so releasing one of two keys works.
      input[dir] = [...keys].some((k) => map[k] === dir);
    }
  });
  canvas.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (canvas.width / rect.width);
    const y = (e.clientY - rect.top) * (canvas.height / rect.height);
    input.mouse = { x, y };
    input.click = { x, y };
  });
  canvas.addEventListener('pointermove', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse = {
      x: (e.clientX - rect.left) * (canvas.width / rect.width),
      y: (e.clientY - rect.top) * (canvas.height / rect.height),
    };
  });
  return input;
}

// Read-and-clear one-shot keys (E, F, B, 1-3, C, R, Enter, M).
export function consumePressed(input, code) {
  if (input.pressed.has(code)) {
    input.pressed.delete(code);
    return true;
  }
  return false;
}
