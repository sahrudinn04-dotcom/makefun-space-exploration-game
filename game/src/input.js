// Keyboard and mouse input. Keys are tracked by code so layouts do not
// matter; mouse clicks on the canvas become world waypoints the game turns
// into autopilot targets.

export function createInput(canvas) {
  const keys = new Set();
  const mouse = { x: 0, y: 0, clicked: null, down: false };

  function onKeyDown(e) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    keys.add(e.code);
  }
  function onKeyUp(e) {
    keys.delete(e.code);
  }
  function onBlur() {
    keys.clear();
  }
  function onMouseMove(e) {
    const r = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
    mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
  }
  function onMouseDown(e) {
    onMouseMove(e);
    mouse.down = true;
  }
  function onMouseUp(e) {
    onMouseMove(e);
    mouse.down = false;
    mouse.clicked = { x: mouse.x, y: mouse.y, button: e.button };
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  canvas.addEventListener('mouseup', onMouseUp);

  return {
    keys,
    mouse,
    // The frame's control state, in the shape updateWorld expects.
    read() {
      return {
        thrust: keys.has('KeyW') || keys.has('ArrowUp'),
        left: keys.has('KeyA') || keys.has('ArrowLeft'),
        right: keys.has('KeyD') || keys.has('ArrowRight'),
        brake: keys.has('KeyS') || keys.has('ArrowDown'),
        boost: keys.has('ShiftLeft') || keys.has('ShiftRight') || keys.has('Space'),
        scan: keys.has('KeyE'),
      };
    },
    pressed(code) {
      if (keys.has(code)) { keys.delete(code); return true; }
      return false;
    },
    takeClick() {
      const c = mouse.clicked;
      mouse.clicked = null;
      return c;
    },
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      canvas.removeEventListener('mousemove', onMouseMove);
      canvas.removeEventListener('mousedown', onMouseDown);
      canvas.removeEventListener('mouseup', onMouseUp);
    },
  };
}
