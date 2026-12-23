const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

function frequencyForSpeed(speed) {
  return 48 + clamp(speed, 0, 290) * 1.24;
}

function safeParam(param, value, time, glide = 0.04) {
  if (!param) return;
  try {
    param.cancelScheduledValues(time);
    param.setTargetAtTime(value, time, glide);
  } catch {
    param.value = value;
  }
}

function makeUnavailable() {
  return {
    available: false,
    started: false,
    muted: false,
    start() { return false; },
    setMuted(value) { this.muted = Boolean(value); },
    toggleMute() { this.setMuted(!this.muted); return this.muted; },
    update() {},
    event() {},
    play() {},
    destroy() {},
  };
}

export function makeAudio(host = globalThis) {
  const AudioContextClass = host.AudioContext ?? host.webkitAudioContext;
  if (!AudioContextClass) return makeUnavailable();

  let context = null;
  let master = null;
  let engine = null;
  let engineGain = null;
  let engineFilter = null;
  let engineStarted = false;
  let driftGain = null;
  let driftOscillator = null;
  let driftStarted = false;
  let muted = false;
  let destroyed = false;
  let lastSpeed = 0;
  let lastDrift = 0;
  const cleanupTimers = new Set();

  function ensureContext() {
    if (destroyed) return null;
    if (context) return context;
    try {
      context = new AudioContextClass();
      master = context.createGain();
      master.gain.value = muted ? 0 : 0.72;
      master.connect(context.destination);
      return context;
    } catch {
      return null;
    }
  }

  function createEngine() {
    if (engineStarted || !ensureContext()) return;
    try {
      engine = context.createOscillator();
      engine.type = 'sawtooth';
      engineGain = context.createGain();
      engineFilter = context.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.value = 480;
      engineGain.gain.value = 0.0001;
      engine.connect(engineFilter);
      engineFilter.connect(engineGain);
      engineGain.connect(master);
      engine.start();
      engineStarted = true;
    } catch {
      engine = null;
      engineGain = null;
      engineFilter = null;
    }
  }

  function createDrift() {
    if (driftStarted || !ensureContext()) return;
    try {
      driftOscillator = context.createOscillator();
      driftOscillator.type = 'triangle';
      driftOscillator.frequency.value = 660;
      driftGain = context.createGain();
      driftGain.gain.value = 0.0001;
      driftOscillator.connect(driftGain);
      driftGain.connect(master);
      driftOscillator.start();
      driftStarted = true;
    } catch {
      driftOscillator = null;
      driftGain = null;
    }
  }

  function start() {
    const audio = ensureContext();
    if (!audio) return false;
    createEngine();
    createDrift();
    if (audio.state === 'suspended') {
      audio.resume().catch(() => {});
    }
    return true;
  }

  function setMuted(value) {
    muted = Boolean(value);
    if (context && master) {
      safeParam(master.gain, muted ? 0 : 0.72, context.currentTime, 0.025);
    }
    return muted;
  }

  function toggleMute() {
    return setMuted(!muted);
  }

  function tone(frequency, duration, options = {}) {
    if (!start()) return;
    const now = context.currentTime;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const peak = options.volume ?? 0.11;
    oscillator.type = options.type ?? 'sine';
    oscillator.frequency.setValueAtTime(frequency, now);
    if (options.endFrequency) {
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(18, options.endFrequency), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.001, peak), now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    oscillator.connect(gain);
    gain.connect(master);
    oscillator.start(now);
    oscillator.stop(now + duration + 0.025);
  }

  function noise(duration = 0.3, volume = 0.07, cutoff = 1200) {
    if (!start()) return;
    const frames = Math.max(1, Math.floor(context.sampleRate * duration));
    const buffer = context.createBuffer(1, frames, context.sampleRate);
    const channel = buffer.getChannelData(0);
    for (let i = 0; i < frames; i++) {
      channel[i] = (Math.random() * 2 - 1) * (1 - i / frames);
    }
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    gain.gain.setValueAtTime(volume, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + duration);
    source.buffer = buffer;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start();
  }

  function sequence(notes, gap = 0.1) {
    notes.forEach(([frequency, duration, type], index) => {
      const delay = index * gap;
      const timer = setTimeout(() => {
        cleanupTimers.delete(timer);
        tone(frequency, duration ?? 0.18, { type: type ?? 'sine', volume: 0.12 });
      }, delay * 1000);
      cleanupTimers.add(timer);
    });
  }

  function countdown(value) {
    if (value === 'GO!' || value === 0) {
      sequence([[880, 0.22, 'triangle'], [1320, 0.35, 'sine']], 0.09);
      return;
    }
    tone(value === 1 ? 620 : 480, 0.17, { type: 'square', volume: 0.075 });
  }

  function itemPickup() {
    sequence([[550, 0.11], [790, 0.14], [1040, 0.2]], 0.075);
  }

  function itemUse(name = '') {
    if (name.includes('Coconut')) {
      sequence([[420, 0.12], [720, 0.19]], 0.08);
    } else if (name.includes('Durian')) {
      tone(190, 0.32, { type: 'triangle', endFrequency: 74, volume: 0.15 });
      noise(0.18, 0.045, 760);
    } else if (name.includes('Kite')) {
      noise(0.48, 0.08, 2100);
      tone(480, 0.5, { endFrequency: 1160, volume: 0.11 });
    } else {
      noise(0.42, 0.085, 1700);
      tone(170, 0.48, { endFrequency: 760, type: 'sawtooth', volume: 0.09 });
    }
  }

  function lapJingle() {
    sequence([[660, 0.16], [880, 0.17], [1100, 0.25]], 0.12);
  }

  function finishJingle() {
    sequence([[523, 0.2], [659, 0.2], [784, 0.2], [1047, 0.5]], 0.18);
  }

  function update(speed = 0, drift = 0, isMuted = muted) {
    if (!context && !isMuted) start();
    setMuted(isMuted);
    lastSpeed = speed;
    lastDrift = drift;
    if (!context) return;
    const now = context.currentTime;
    if (engine && engineGain) {
      safeParam(engine.frequency, frequencyForSpeed(speed), now, 0.055);
      safeParam(engineGain.gain, speed > 2 ? 0.019 + clamp(speed / 300, 0, 1) * 0.045 : 0.0001, now, 0.09);
    }
    if (engineFilter) {
      safeParam(engineFilter.frequency, 340 + clamp(speed, 0, 290) * 4.1, now, 0.08);
    }
    if (driftOscillator && driftGain) {
      safeParam(driftOscillator.frequency, 530 + clamp(speed, 0, 290) * 1.6, now, 0.035);
      safeParam(driftGain.gain, drift > 0.08 ? 0.018 + clamp(drift, 0, 1) * 0.06 : 0.0001, now, 0.045);
    }
  }

  function play(type, value) {
    switch (type) {
      case 'countdown': countdown(value); break;
      case 'go': countdown('GO!'); break;
      case 'pickup': itemPickup(); break;
      case 'item-use': itemUse(value); break;
      case 'boost': noise(0.28, 0.055, 2500); break;
      case 'lap': lapJingle(); break;
      case 'finish': finishJingle(); break;
      case 'shield': tone(940, 0.2, { type: 'triangle', endFrequency: 470 }); break;
      case 'spin': noise(0.4, 0.09, 900); tone(270, 0.38, { endFrequency: 55, volume: 0.08 }); break;
      case 'bump': tone(110, 0.1, { type: 'square', volume: 0.035 }); break;
      case 'wall': tone(145, 0.14, { type: 'triangle', volume: 0.045 }); break;
    }
  }

  function event(eventValue) {
    if (!eventValue || eventValue.player === false) return;
    play(eventValue.type, eventValue.value);
  }

  function destroy() {
    destroyed = true;
    for (const timer of cleanupTimers) clearTimeout(timer);
    cleanupTimers.clear();
    try { engine?.stop(); } catch {}
    try { driftOscillator?.stop(); } catch {}
    context?.close().catch(() => {});
  }

  return {
    get available() { return true; },
    get started() { return Boolean(context); },
    get muted() { return muted; },
    get lastSpeed() { return lastSpeed; },
    get lastDrift() { return lastDrift; },
    start,
    setMuted,
    toggleMute,
    update,
    event,
    play,
    destroy,
  };
}

export { makeAudio as createAudio };
