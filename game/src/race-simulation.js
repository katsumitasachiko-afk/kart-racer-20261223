import { trackAt, tracks } from './tracks.js';

export const LAP_COUNT = 3;
export const CUP_POINTS = Object.freeze([12, 9, 7, 5, 4, 3, 2, 1]);
export const BOX_LANES = Object.freeze([-0.72, -0.24, 0.24, 0.72]);
const FRAME = 1 / 120;
const BASE_SPEED = 214;
const SCENES = new Set(['cover', 'grid', 'items', 'finish']);
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const wrap = value => value - Math.floor(value);
const smooth = (value, target, rate, dt) => target + (value - target) * Math.exp(-rate * dt);

function makeRacer(track, id) {
  const player = id === 7;
  return {
    id,
    name: track.rivalNames[id],
    color: player ? '#ed644b' : track.rivalColours[id],
    player,
    progress: -0.016 - Math.floor(id / 2) * 0.016,
    lane: id % 2 === 0 ? -0.44 : 0.44,
    speed: 0,
    steer: 0,
    lateral: 0,
    drift: 0,
    boost: 0,
    draft: 0,
    spin: 0,
    shield: false,
    invulnerable: 0,
    bump: 0,
    wall: 0,
    item: '',
    itemDelay: 0,
    lap: 1,
    lapsCompleted: 0,
    lapStart: 0,
    best: null,
    finishTime: null,
    pos: id + 1,
  };
}

export function createRace(scene = '', options = {}) {
  const selected = SCENES.has(scene) ? scene : '';
  const index = options.track ?? ([0, 0, 1, 2][['cover', 'grid', 'items', 'finish'].indexOf(selected)] ?? 0);
  const course = trackAt(index);
  const racers = Array.from({ length: 8 }, (_, id) => makeRacer(course, id));
  const player = racers[7];
  const seed = Number.isFinite(Number(options.seed)) ? Number(options.seed) : 62026;
  const state = {
    mode: 'title',
    scene: selected,
    track: tracks.indexOf(course),
    seed,
    rng: seed >>> 0 || 1,
    racers,
    player,
    countdown: 0,
    go: 0,
    elapsed: 0,
    time: 0,
    lapTime: 0,
    finalLap: 0,
    lap: 1,
    best: null,
    pos: 8,
    speed: 0,
    steer: 0,
    drift: 0,
    boost: 0,
    shield: false,
    item: '',
    itemBoxes: course.itemRows.map(() => BOX_LANES.map(() => 0)),
    hazards: [],
    finishOrder: [],
    results: [],
    cup: Boolean(options.cup),
    cupRound: options.cupRound ?? 0,
    cupComplete: false,
    points: [...(options.points ?? Array(8).fill(0))],
    cupStandings: [],
    events: [],
    mute: Boolean(options.mute),
    done: false,
  };
  if (selected) {
    composeScene(state, course);
  }
  return state;
}

function composeScene(state, track) {
  const { scene, player, racers } = state;
  state.mode = scene === 'grid' ? 'grid' : scene === 'finish' ? 'results' : 'race';
  state.elapsed = { grid: 1, cover: 18, items: 26, finish: 55 }[scene];
  state.countdown = scene === 'grid' ? 2 : 0;
  if (scene === 'grid') {
    player.lane = 0;
    syncPlayer(state);
    return;
  }
  const focus = scene === 'cover' ? track.boostPads[1] - 0.022 : track.itemRows[1] - 0.044;
  player.progress = scene === 'finish' ? LAP_COUNT : 1 + focus;
  player.lap = scene === 'finish' ? 3 : 2;
  player.lapsCompleted = scene === 'finish' ? 3 : 1;
  player.speed = scene === 'cover' ? 196 : 232;
  player.steer = scene === 'cover' ? 0.85 : -0.12;
  player.drift = scene === 'cover' ? 0.84 : 0;
  player.boost = scene === 'items' ? 1.2 : 0;
  player.shield = scene === 'items';
  player.item = scene === 'cover' ? 'Coconut Shield' : scene === 'items' ? 'Chili Boost' : '';
  player.best = 17.86;
  state.time = scene === 'finish' ? 55.04 : 25.71;
  player.lapStart = 17.86;
  if (scene === 'items') {
    state.hazards.push({ progress: player.progress + 0.021, lane: -0.37, active: true, life: 12 });
  }
  const gaps = [0.018, 0.036, -0.012, -0.024, -0.040, -0.06, -0.08];
  for (const rival of racers.slice(0, -1)) {
    const distance = scene === 'finish' ? -0.003 * (rival.id + 1) : gaps[rival.id];
    rival.progress = player.progress + distance;
    rival.speed = 165 + rival.id * 6;
    rival.boost = scene === 'items' && rival.id === 1 ? 0.6 : 0;
    rival.shield = scene === 'items' && rival.id === 2;
  }
  if (scene === 'finish') {
    const finishers = [player, ...racers.slice(0, -1)];
    for (const [index, racer] of finishers.entries()) {
      racer.finishTime = state.time + index * 0.53;
      state.finishOrder.push(racer.id);
    }
    closeRace(state);
  }
  rankRacers(state);
  syncPlayer(state);
}

export function startRace(state, options = {}) {
  const next = createRace('', {
    track: options.track ?? state.track,
    seed: state.seed,
    mute: state.mute,
    cup: options.cup ?? state.cup,
    cupRound: options.cupRound ?? state.cupRound,
    points: options.points ?? state.points,
  });
  next.mode = 'grid';
  next.countdown = 3;
  Object.assign(state, next);
  emit(state, 'countdown', state.player, 3);
  return state;
}

export function startCup(state) {
  return startRace(state, { track: 0, cup: true, cupRound: 0, points: Array(8).fill(0) });
}

export function nextCupRace(state) {
  if (!state.cup || !state.done || state.cupComplete) {
    return false;
  }
  const round = state.cupRound + 1;
  startRace(state, { track: round, cupRound: round });
  return true;
}

function emit(state, type, racer, value) {
  state.events.push({ type, racer: racer.id, player: racer.player, value });
}

function random(state) {
  state.rng = (Math.imul(state.rng, 1664525) + 1013904223) >>> 0;
  return state.rng / 4294967296;
}

function rankRacers(state) {
  const order = state.racers.slice().sort((a, b) => {
    const timeA = a.finishTime ?? Infinity;
    const timeB = b.finishTime ?? Infinity;
    if (timeA !== timeB) {
      return timeA - timeB;
    }
    return b.progress - a.progress || a.id - b.id;
  });
  for (const [index, racer] of order.entries()) {
    racer.pos = index + 1;
  }
}

function syncPlayer(state) {
  const player = state.player;
  for (const field of ['speed', 'steer', 'drift', 'boost', 'shield', 'item', 'lap', 'best', 'pos']) {
    state[field] = player[field];
  }
  state.lapTime = Math.max(0, (player.finishTime ?? state.time) - player.lapStart);
}

function sectionAt(track, progress) {
  const length = track.segments.reduce((sum, segment) => sum + segment.length, 0);
  let distance = wrap(progress) * length;
  for (const section of track.segments) {
    if (distance < section.length) {
      return section;
    }
    distance -= section.length;
  }
  return track.segments.at(-1);
}

function nearbyAhead(state, racer, range) {
  let nearest = null;
  let distance = range;
  for (const other of state.racers) {
    const gap = other.progress - racer.progress;
    if (gap > 0 && gap < distance) {
      nearest = other;
      distance = gap;
    }
  }
  return nearest;
}

function aiControls(state, track, racer) {
  const curve = sectionAt(track, racer.progress + 0.017).curve;
  const weave = Math.sin(racer.progress * 15 + racer.id * 2) * 0.17;
  const spread = (racer.id - 3) * 0.095;
  let line = clamp(curve * 0.56 + weave + spread, -0.78, 0.78);
  const next = nearbyAhead(state, racer, 0.028);
  if (next && Math.abs(next.lane - line) < 0.36) {
    line = clamp(next.lane + (next.lane < 0 ? 0.43 : -0.43), -0.8, 0.8);
  }
  if (!racer.item) {
    const boxAhead = track.itemRows.find(row => wrap(row - racer.progress) < 0.036);
    if (boxAhead !== undefined) {
      line = BOX_LANES.reduce((a, b) => Math.abs(a - line) < Math.abs(b - line) ? a : b);
    }
  }
  const catchup = clamp((state.player.progress - racer.progress) * 42, -9, 14);
  const target = 168 + (racer.id * 37 % 46) + catchup - Math.abs(curve) * 9;
  const steer = clamp((line - racer.lane) * 4.3 + curve * 0.35, -1, 1);
  return {
    steer,
    up: racer.speed < target || racer.boost > 0,
    drift: Math.abs(curve) > 0.54 && Math.abs(line - racer.lane) > 0.095,
  };
}

function playerControls(input) {
  const buttons = Number(Boolean(input.right)) - Number(Boolean(input.left));
  return {
    steer: buttons || clamp(input.steer ?? 0, -1, 1),
    up: Boolean(input.up),
    down: Boolean(input.down),
    drift: Boolean(input.drift),
  };
}

function beginBoost(state, racer, duration, kick, source) {
  racer.boost = Math.max(racer.boost, duration);
  racer.speed = Math.max(0, racer.speed) + kick;
  emit(state, 'boost', racer, source);
}

function updateDrift(state, racer, controls, dt) {
  if (controls.drift && Math.abs(controls.steer) > 0.18 && racer.speed > 55 && !racer.spin) {
    racer.drift = Math.min(1, racer.drift + dt * (0.78 + Math.abs(controls.steer) * 0.48));
    return;
  }
  if (racer.drift >= 0.33 && !racer.spin) {
    const charge = racer.drift;
    beginBoost(state, racer, 0.32 + charge * 0.63, 12 + charge * 18, 'drift');
  }
  racer.drift = 0;
}

function roadSurface(track, racer) {
  const position = wrap(racer.progress);
  const cut = track.shortcut;
  const inside = cut && position >= cut.start && position < cut.end && racer.lane * cut.inside > 1;
  const shortcut = inside && Math.abs(racer.lane) <= 1.52;
  return { shortcut, offRoad: Math.abs(racer.lane) > 1.02 && !shortcut };
}

function drive(state, track, racer, controls, dt) {
  const section = sectionAt(track, racer.progress);
  const surface = roadSurface(track, racer);
  const normalCap = BASE_SPEED - Math.max(0, section.hill) * 11;
  const cap = surface.offRoad ? 112 : normalCap + (racer.boost > 0 ? 64 : 0);
  const traction = surface.offRoad ? 0.74 : 1;
  const targetSteer = racer.spin ? 0 : controls.steer;
  racer.steer = smooth(racer.steer, targetSteer, 10, dt);
  updateDrift(state, racer, controls, dt);
  if (racer.spin) {
    racer.speed = smooth(racer.speed, 39, 3.8, dt);
  } else if (controls.down && !controls.up) {
    racer.speed = Math.max(-42, racer.speed - dt * (racer.speed > 0 ? 185 : 56));
  } else if (controls.up || racer.boost) {
    racer.speed = Math.min(cap, racer.speed + dt * (racer.boost > 0 ? 158 : 103) * traction);
  } else {
    racer.speed = smooth(racer.speed, 0, 0.74, dt);
  }
  if (surface.offRoad && racer.speed > 86) {
    racer.speed = smooth(racer.speed, 86, 4.3, dt);
  }
  const motion = clamp(racer.speed / 125, -0.42, 1.28);
  const outward = section.curve * Math.max(0, motion) ** 2 * 0.23;
  const steering = racer.steer * motion * (racer.drift > 0 ? 1.14 : 0.84) * traction;
  const inertia = racer.drift > 0 ? 3.6 : 10;
  racer.lateral = smooth(racer.lateral, steering - outward, inertia, dt);
  if (racer.draft > 0) {
    const target = nearbyAhead(state, racer, 0.18);
    if (target) {
      racer.lateral += clamp(target.lane - racer.lane, -0.8, 0.8) * dt * 4.5;
    }
  }
  racer.lane += racer.lateral * dt;
  const limit = surface.shortcut ? 1.58 : 1.64;
  if (Math.abs(racer.lane) > limit) {
    const side = Math.sign(racer.lane);
    racer.lane = side * (limit - 0.015);
    racer.lateral = -side * 0.4;
    if (!racer.wall) {
      racer.wall = 0.28;
      racer.speed *= 0.75;
      emit(state, 'wall', racer);
    }
  }
  racer.offRoad = surface.offRoad;
  racer.shortcut = Boolean(surface.shortcut);
  const pathGain = surface.shortcut ? 1.12 : 1;
  racer.progress += dt * racer.speed * 0.000292 * pathGain;
}

function rollItem(state, track, racer) {
  const catchup = (racer.pos - 1) / 7;
  const weights = [2 + 7 * catchup, 4 - catchup, 6 - 4 * catchup, 0.6 + 5 * catchup];
  let roll = random(state) * weights.reduce((sum, value) => sum + value, 0);
  for (const [index, weight] of weights.entries()) {
    roll -= weight;
    if (roll < 0) {
      return track.items[index].name;
    }
  }
  return track.items.at(-1).name;
}

export function useItem(state, racer = state.player) {
  if (!racer.item || racer.finishTime !== null || racer.spin) {
    return false;
  }
  const name = racer.item;
  racer.item = '';
  emit(state, 'item-use', racer, name);
  switch (name) {
    case 'Chili Boost':
      beginBoost(state, racer, 1.35, 29, 'chili');
      break;
    case 'Coconut Shield':
      racer.shield = true;
      break;
    case 'Durian Drop':
      state.hazards.push({
        progress: racer.progress - 0.009,
        lane: racer.lane,
        owner: racer.id,
        active: true,
        life: 24,
      });
      break;
    case 'Kite Draft':
      racer.draft = 1.65;
      beginBoost(state, racer, 1.65, 18, 'kite');
      break;
  }
  return true;
}

function handleCourseFeatures(state, track, racer, before) {
  if (racer.progress <= before) {
    return;
  }
  for (let lap = Math.floor(before); lap <= Math.floor(racer.progress); lap++) {
    for (const [index, pad] of track.boostPads.entries()) {
      const at = lap + pad;
      const lane = index % 2 ? 0.47 : -0.39;
      if (before < at && racer.progress >= at && Math.abs(racer.lane - lane) < 0.25) {
        beginBoost(state, racer, 0.73, 23, 'pad');
      }
    }
    if (racer.item) {
      continue;
    }
    for (const [row, position] of track.itemRows.entries()) {
      const at = lap + position;
      if (!(before < at && racer.progress >= at)) {
        continue;
      }
      const box = BOX_LANES.findIndex(lane => Math.abs(racer.lane - lane) < 0.19);
      if (box === -1 || state.itemBoxes[row][box] > 0) {
        continue;
      }
      racer.item = rollItem(state, track, racer);
      racer.itemDelay = 0.65 + random(state) * 2.2;
      state.itemBoxes[row][box] = 3.8;
      emit(state, 'pickup', racer, racer.item);
      break;
    }
  }
}

function absorbHit(state, racer) {
  if (!racer.shield) {
    return false;
  }
  racer.shield = false;
  racer.invulnerable = 0.45;
  emit(state, 'shield', racer);
  return true;
}

function hazardContacts(state, dt, previous) {
  for (const hazard of state.hazards) {
    hazard.life -= dt;
    if (!hazard.active || hazard.life <= 0) {
      continue;
    }
    for (const racer of state.racers) {
      if (racer.id === hazard.owner || racer.finishTime !== null || racer.invulnerable || racer.spin) {
        continue;
      }
      const midpoint = (previous[racer.id] + racer.progress) / 2;
      const at = hazard.progress + Math.round(midpoint - hazard.progress);
      const low = Math.min(previous[racer.id], racer.progress) - 0.004;
      const high = Math.max(previous[racer.id], racer.progress) + 0.004;
      if (at < low || at > high || Math.abs(racer.lane - hazard.lane) > 0.18) {
        continue;
      }
      hazard.active = false;
      if (!absorbHit(state, racer)) {
        racer.spin = 1.15;
        racer.invulnerable = 1.55;
        racer.speed *= 0.48;
        racer.boost = 0;
        racer.drift = 0;
        emit(state, 'spin', racer);
      }
      break;
    }
  }
  state.hazards = state.hazards.filter(hazard => hazard.active && hazard.life > 0);
}

function kartContacts(state) {
  for (const [index, a] of state.racers.entries()) {
    if (a.finishTime !== null || a.bump) {
      continue;
    }
    for (const b of state.racers.slice(index + 1)) {
      if (b.finishTime !== null || b.bump) {
        continue;
      }
      const gap = a.progress - b.progress;
      const delta = a.lane - b.lane;
      if (Math.abs(gap) > 0.006 || Math.abs(delta) > 0.2) {
        continue;
      }
      if (Math.abs(a.speed - b.speed) < 7 && Math.abs(a.lateral - b.lateral) < 0.25) {
        continue;
      }
      const side = Math.sign(delta || (a.id % 2 ? 1 : -1));
      a.bump = 0.36;
      b.bump = 0.36;
      for (const [racer, direction] of [[a, side], [b, -side]]) {
        if (racer.invulnerable || absorbHit(state, racer)) {
          continue;
        }
        racer.lane += direction * 0.055;
        racer.lateral += direction * 0.32;
        racer.speed *= 0.89;
        emit(state, 'bump', racer);
      }
      break;
    }
  }
}

function logCrossings(state, racer, before, dt) {
  const distance = racer.progress - before;
  if (distance <= 0) {
    return;
  }
  for (let line = Math.floor(before) + 1; line <= Math.floor(racer.progress); line++) {
    const at = state.time - dt + dt * (line - before) / distance;
    if (line === 0) {
      racer.lapStart = at;
      continue;
    }
    if (line <= racer.lapsCompleted || line > LAP_COUNT) {
      continue;
    }
    const lapTime = at - racer.lapStart;
    racer.best = racer.best === null ? lapTime : Math.min(racer.best, lapTime);
    racer.lapsCompleted = line;
    racer.lap = Math.min(LAP_COUNT, line + 1);
    if (line === LAP_COUNT) {
      racer.finishTime = at;
      racer.progress = LAP_COUNT;
      emit(state, 'finish', racer, at);
    } else {
      racer.lapStart = at;
      emit(state, 'lap', racer, racer.lap);
      if (racer.player && racer.lap === LAP_COUNT) {
        state.finalLap = 3;
      }
    }
  }
}

function closeRace(state) {
  if (state.done) {
    return;
  }
  state.mode = 'results';
  state.done = true;
  state.results = state.finishOrder.map((id, index) => {
    const racer = state.racers[id];
    const points = CUP_POINTS[index];
    if (state.cup) {
      state.points[id] += points;
    }
    return {
      id,
      name: racer.name,
      color: racer.color,
      player: racer.player,
      pos: index + 1,
      time: racer.finishTime,
      best: racer.best,
      points,
    };
  });
  state.cupStandings = state.results.map(result => ({ ...result, points: state.points[result.id] }));
  state.cupStandings.sort((a, b) => b.points - a.points || a.pos - b.pos);
  state.cupComplete = state.cup && state.cupRound === tracks.length - 1;
}

function tick(state, input, dt) {
  state.elapsed += dt;
  if (state.countdown > 0) {
    const before = Math.ceil(state.countdown);
    state.countdown = Math.max(0, state.countdown - dt);
    const after = Math.ceil(state.countdown);
    if (after !== before) {
      emit(state, after ? 'countdown' : 'go', state.player, after);
    }
    if (state.countdown === 0) {
      state.mode = 'race';
      state.go = 0.85;
    }
    return;
  }
  state.time += dt;
  state.go = Math.max(0, state.go - dt);
  state.finalLap = Math.max(0, state.finalLap - dt);
  const track = trackAt(state.track);
  const previous = state.racers.map(racer => racer.progress);
  const finishers = [];
  for (const row of state.itemBoxes) {
    for (let slot = 0; slot < row.length; slot++) {
      row[slot] = Math.max(0, row[slot] - dt);
    }
  }
  for (const racer of state.racers) {
    if (racer.finishTime !== null) {
      continue;
    }
    for (const timer of ['boost', 'draft', 'spin', 'invulnerable', 'bump', 'wall', 'itemDelay']) {
      racer[timer] = Math.max(0, racer[timer] - dt);
    }
    if (racer.player ? input.use : racer.item && racer.itemDelay === 0) {
      useItem(state, racer);
    }
    const controls = racer.player ? playerControls(input) : aiControls(state, track, racer);
    drive(state, track, racer, controls, dt);
    handleCourseFeatures(state, track, racer, previous[racer.id]);
    logCrossings(state, racer, previous[racer.id], dt);
    if (racer.finishTime !== null) {
      finishers.push(racer);
    }
  }
  finishers.sort((a, b) => a.finishTime - b.finishTime || a.id - b.id);
  state.finishOrder.push(...finishers.map(racer => racer.id));
  hazardContacts(state, dt, previous);
  kartContacts(state);
  rankRacers(state);
  syncPlayer(state);
  if (state.finishOrder.length === state.racers.length) {
    closeRace(state);
  }
}

export function updateRace(state, input = {}, dt = 0) {
  state.events.length = 0;
  if (state.scene || !['grid', 'race'].includes(state.mode) || !Number.isFinite(dt) || dt <= 0) {
    return state;
  }
  const slices = Math.ceil(Math.min(dt, 0.25) / FRAME);
  const duration = Math.min(dt, 0.25) / slices;
  for (let i = 0; i < slices && !state.done; i++) {
    tick(state, i === 0 || !input.use ? input : { ...input, use: false }, duration);
  }
  return state;
}

export const step = updateRace;
