// Keyboard + mouse, one object the game loop reads. Keys are tracked by code so
// layouts do not matter; the mouse position is kept in canvas pixels.
export function createInput() {
  return {
    up: false, down: false, left: false, right: false,
    run: false, action: false, interact: false,
    eatSlot: 0, craftKey: 0, menuToggle: false,
    mouseX: 640, mouseY: 360, mouseDown: false,
    keys: {},
  };
}

const KEYMAP = {
  KeyW: 'up', ArrowUp: 'up',
  KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  ShiftLeft: 'run', ShiftRight: 'run',
  KeyE: 'interact',
};

export function attachInput(input, canvas, callbacks) {
  window.addEventListener('keydown', (ev) => {
    const mapped = KEYMAP[ev.code];
    if (mapped) {
      input[mapped] = true;
      ev.preventDefault();
    }
    if (ev.code === 'KeyC') input.menuToggle = true;
    if (ev.code === 'Digit1') input.eatSlot = 1;
    if (ev.code === 'Digit2') input.eatSlot = 2;
    if (ev.code === 'Digit3') input.eatSlot = 3;
    if (ev.code === 'Digit4') input.craftKey = 1;
    if (ev.code === 'Digit5') input.craftKey = 2;
    if (ev.code === 'Digit6') input.craftKey = 3;
    if (ev.code === 'Digit7') input.craftKey = 4;
    if (ev.code === 'KeyM' && callbacks.onMute) callbacks.onMute();
    if (ev.code === 'KeyR' && callbacks.onRestart) callbacks.onRestart();
    if (ev.code === 'Enter' && callbacks.onStart) callbacks.onStart();
    input.keys[ev.code] = true;
  });
  window.addEventListener('keyup', (ev) => {
    const mapped = KEYMAP[ev.code];
    if (mapped) input[mapped] = false;
    input.keys[ev.code] = false;
  });
  canvas.addEventListener('mousemove', (ev) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((ev.clientX - rect.left) / rect.width) * canvas.width;
    input.mouseY = ((ev.clientY - rect.top) / rect.height) * canvas.height;
  });
  canvas.addEventListener('mousedown', (ev) => {
    input.mouseDown = true;
    input.action = true;
    if (callbacks.onClick) callbacks.onClick(input.mouseX, input.mouseY);
  });
  window.addEventListener('mouseup', () => {
    input.mouseDown = false;
    input.action = false;
  });
  canvas.addEventListener('contextmenu', (ev) => ev.preventDefault());
}

export function clearEdgeTriggers(input) {
  input.interact = false;
  input.menuToggle = false;
  input.craftKey = 0;
}
