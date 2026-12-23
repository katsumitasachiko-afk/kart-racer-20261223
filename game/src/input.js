const MOVEMENT = {
  up: ['ArrowUp', 'KeyW'],
  down: ['ArrowDown', 'KeyS'],
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  drift: ['ShiftLeft', 'ShiftRight', 'Space'],
};

const COMMANDS = new Map([
  ['KeyE', 'use'],
  ['KeyP', 'pause'],
  ['Escape', 'pause'],
  ['KeyM', 'mute'],
  ['KeyR', 'restart'],
  ['Enter', 'confirm'],
]);

const CAPTURE = new Set([...Object.values(MOVEMENT).flat(), ...COMMANDS.keys()]);
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

function isTextInput(target) {
  return target?.isContentEditable || ['INPUT', 'SELECT', 'TEXTAREA'].includes(target?.tagName);
}

function eventPoint(canvas, event) {
  const bounds = canvas.getBoundingClientRect();
  if (!bounds.width || !bounds.height) {
    return null;
  }
  return {
    x: (event.clientX - bounds.left) * canvas.width / bounds.width,
    y: (event.clientY - bounds.top) * canvas.height / bounds.height,
  };
}

function findButton(buttons, point) {
  for (let index = buttons.length - 1; index >= 0; index--) {
    const button = buttons[index];
    const withinX = point.x >= button.x && point.x < button.x + button.width;
    const withinY = point.y >= button.y && point.y < button.y + button.height;
    if (!button.disabled && withinX && withinY) {
      return button;
    }
  }
  return null;
}

// Calling the returned function reads held controls and consumes one-shot commands.
export function bindInput(canvas, options = {}) {
  const host = canvas.ownerDocument?.defaultView ?? globalThis;
  const held = new Set();
  const pending = new Set();
  const clicks = [];
  let buttons = [];
  let mouseSteering = Boolean(options.mouseSteering);
  let pointer = null;
  let focused = true;

  const onKeyDown = event => {
    if (!CAPTURE.has(event.code) || isTextInput(event.target)) {
      return;
    }
    event.preventDefault();
    if (held.has(event.code) || event.repeat) {
      return;
    }
    held.add(event.code);
    const command = COMMANDS.get(event.code);
    if (command) {
      pending.add(command);
    }
  };

  const onKeyUp = event => {
    held.delete(event.code);
  };

  const onMove = event => {
    pointer = eventPoint(canvas, event);
    const button = pointer && findButton(buttons, pointer);
    canvas.style.cursor = button ? 'pointer' : mouseSteering ? 'crosshair' : '';
  };

  const onLeave = () => {
    pointer = null;
    canvas.style.cursor = '';
  };

  const onClick = event => {
    if (event.button !== 0) {
      return;
    }
    const point = eventPoint(canvas, event);
    if (!point) {
      return;
    }
    const button = findButton(buttons, point);
    clicks.push({ ...point, action: button?.action ?? null });
    if (typeof button?.action === 'string') {
      pending.add(button.action);
    }
  };

  const onBlur = () => {
    focused = false;
    held.clear();
    pending.clear();
    clicks.length = 0;
    onLeave();
  };

  const onFocus = () => {
    focused = true;
  };

  const listeners = [
    [host, 'keydown', onKeyDown],
    [host, 'keyup', onKeyUp],
    [host, 'blur', onBlur],
    [host, 'focus', onFocus],
    [canvas, 'pointermove', onMove],
    [canvas, 'pointerleave', onLeave],
    [canvas, 'click', onClick],
  ];
  for (const [target, type, listener] of listeners) {
    target.addEventListener(type, listener);
  }

  function sample() {
    const state = {};
    for (const [action, codes] of Object.entries(MOVEMENT)) {
      state[action] = codes.some(code => held.has(code));
    }
    for (const action of COMMANDS.values()) {
      state[action] = pending.has(action);
    }
    state.actions = [...pending];
    state.clicks = clicks.splice(0);
    state.pointer = pointer ? { ...pointer } : null;
    state.focused = focused;
    state.mouseSteering = mouseSteering;
    state.steer = 0;
    if (mouseSteering && pointer && canvas.width) {
      const offset = (pointer.x / canvas.width - 0.5) * 2;
      const deadZone = 0.065;
      const strength = clamp((Math.abs(offset) - deadZone) / (0.65 - deadZone), 0, 1);
      state.steer = Math.sign(offset) * strength;
    }
    pending.clear();
    return state;
  }

  sample.setButtons = regions => {
    buttons = regions.slice();
  };

  sample.setMouseSteering = enabled => {
    mouseSteering = Boolean(enabled);
    return mouseSteering;
  };

  sample.destroy = () => {
    for (const [target, type, listener] of listeners) {
      target.removeEventListener(type, listener);
    }
    onBlur();
  };

  return sample;
}
