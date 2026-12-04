// STARFALL SURVEY — keyboard and mouse input.
// One job: turn keys and clicks into a small state object the loop reads.

export function createInput(canvas) {
  const keys = new Set();
  const state = {
    thrust: false, turn: 0, scan: false,
    pressed: new Set(), // keys pressed since last read, consumed by the loop
    clicked: false,
    mouse: { x: 0, y: 0 },
  };

  const KEYMAP = {
    ArrowUp: 'thrust', KeyW: 'thrust',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    KeyE: 'scan',
  };

  function onKeyDown(e) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (!e.repeat) state.pressed.add(e.code);
    keys.add(e.code);
    refresh();
  }
  function onKeyUp(e) {
    keys.delete(e.code);
    refresh();
  }
  function refresh() {
    state.thrust = keys.has('ArrowUp') || keys.has('KeyW');
    state.scan = keys.has('KeyE');
    const left = keys.has('ArrowLeft') || keys.has('KeyA');
    const right = keys.has('ArrowRight') || keys.has('KeyD');
    state.turn = (right ? 1 : 0) - (left ? 1 : 0);
  }
  function onMouseMove(e) {
    const rect = canvas.getBoundingClientRect();
    state.mouse.x = e.clientX - rect.left;
    state.mouse.y = e.clientY - rect.top;
  }
  function onClick(e) {
    onMouseMove(e);
    state.clicked = true;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('click', onClick);

  return {
    state,
    // Take and clear the keys pressed since the last frame.
    takePressed() {
      const out = new Set(state.pressed);
      state.pressed.clear();
      return out;
    },
    takeClick() {
      const c = state.clicked;
      state.clicked = false;
      return c;
    },
  };
}
