import { drawWorld, drawSkyAndLandmarks, drawRoad } from './road-renderer.js';
import { drawHud, drawTitle, drawTrackSelect, drawResults, drawPause } from './hud.js';
import { bindInput } from './input.js';
import { makeAudio } from './audio.js';
import { createRace, updateRace, startRace, startCup, nextCupRace } from './race-simulation.js';
import { tracks, trackAt } from './tracks.js';

const LOGICAL_WIDTH = 1280;
const LOGICAL_HEIGHT = 480;
const STEP = 1 / 120;
const MAX_FRAME = 0.1;
const VALID_SCENES = new Set(['cover', 'grid', 'items', 'finish']);
const canvas = document.querySelector('#game');
const context = canvas?.getContext('2d', { alpha: false });

if (!canvas || !context) {
  throw new Error('Batik Terrace GP requires a canvas element and a 2D canvas context.');
}

canvas.width = LOGICAL_WIDTH;
canvas.height = LOGICAL_HEIGHT;
context.imageSmoothingEnabled = true;
context.imageSmoothingQuality = 'high';

const query = new URLSearchParams(globalThis.location?.search ?? '');
const requestedScene = query.get('scene') ?? '';
const sceneMode = VALID_SCENES.has(requestedScene);
const requestedSeed = Number(query.get('seed'));
const input = bindInput(canvas);
const audio = makeAudio(globalThis);
let selectedTrack = 0;
let state = sceneMode
  ? createRace(requestedScene, { seed: Number.isFinite(requestedSeed) ? requestedSeed : 62026 })
  : createRace('', { seed: Number.isFinite(requestedSeed) ? requestedSeed : 62026 });
let accumulator = 0;
let previousFrame = 0;
let currentRegions = [];
let previousMode = state.mode;
let clickStartPointer = null;

function setPublicState() {
  globalThis.__kartState = state;
}

function currentTrack() {
  return trackAt(state.mode === 'title' ? selectedTrack : state.track);
}

function isDrivingScreen() {
  return state.mode === 'grid' || state.mode === 'race';
}

function isMenuScreen() {
  return state.mode === 'title' || state.mode === 'results';
}

function clearScreen() {
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.fillStyle = '#071a22';
  context.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
}

function updatePublicTrack() {
  state.selectedTrack = selectedTrack;
  state.trackName = currentTrack().name;
}

setPublicState();

function scaleCanvas() {
  const ratio = Math.min(
    globalThis.innerWidth / LOGICAL_WIDTH,
    globalThis.innerHeight / LOGICAL_HEIGHT,
  );
  const width = Math.max(1, Math.floor(LOGICAL_WIDTH * ratio));
  const height = Math.max(1, Math.floor(LOGICAL_HEIGHT * ratio));
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  context.imageSmoothingEnabled = true;
}

function pointerButton(x, y, width, height, action) {
  currentRegions.push({ x, y, width, height, action });
}

function drawStartButton(label, x, y, width, action, accent = '#e9b75c') {
  context.fillStyle = 'rgba(7,23,29,.91)';
  context.beginPath();
  context.roundRect(x, y, width, 43, 9);
  context.fill();
  context.strokeStyle = accent;
  context.lineWidth = 2;
  context.stroke();
  context.font = '800 14px system-ui, sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillStyle = '#fff0c9';
  context.fillText(label, x + width / 2, y + 22);
  pointerButton(x, y, width, 43, action);
}

function drawTitleScreen() {
  const track = currentTrack();
  clearScreen();
  drawWorld(context, state, track);
  drawTitle(context);
  currentRegions = [];
  drawTrackSelect(context, track, selectedTrack, currentRegions);
  drawStartButton('START RACE  •  ENTER', 100, 350, 350, 'start-race', '#ed7653');
  drawStartButton('THREE-TRACK CUP  •  C', 530, 350, 350, 'start-cup', '#69cdb3');
  pointerButton(531, 226, 86, 174, 'track-prev');
  pointerButton(1107, 226, 86, 174, 'track-next');
  input.setButtons(currentRegions);
}

function drawRaceFrame() {
  const track = trackAt(state.track);
  clearScreen();
  drawSkyAndLandmarks(context, track, state.elapsed);
  drawRoad(context, state, track);
  drawHud(context, state, track);
  if (state.mode === 'paused') {
    drawPause(context);
  }
}

function drawResultsFrame() {
  const track = trackAt(state.track);
  clearScreen();
  drawSkyAndLandmarks(context, track, state.elapsed);
  drawRoad(context, state, track);
  drawHud(context, state, track);
  drawResults(context, state);
  currentRegions = [];
  drawStartButton(
    state.cupComplete ? 'CUP CHAMPION  •  ENTER' : state.cup ? 'NEXT RACE  •  ENTER' : 'RACE AGAIN  •  ENTER',
    421,
    420,
    438,
    'results-next', '#f0cd77',
  );
  input.setButtons(currentRegions);
}

function drawSceneFrame() {
  const track = trackAt(state.track);
  clearScreen();
  drawSkyAndLandmarks(context, track, state.elapsed);
  drawRoad(context, state, track);
  drawHud(context, state, track);
  globalThis.__kartReady = true;
}

function render() {
  if (sceneMode) {
    drawSceneFrame();
    return;
  }
  if (state.mode === 'title') {
    drawTitleScreen();
    return;
  }
  if (state.mode === 'results') {
    drawResultsFrame();
    return;
  }
  currentRegions = [];
  drawRaceFrame();
  input.setButtons(currentRegions);
}

function startSelectedRace() {
  state.track = selectedTrack;
  startRace(state, { track: selectedTrack, cup: false, cupRound: 0 });
  audio.start();
  updatePublicTrack();
  setPublicState();
}

function beginCup() {
  selectedTrack = 0;
  startCup(state);
  audio.start();
  updatePublicTrack();
  setPublicState();
}

function restartRace() {
  if (state.cup) {
    startRace(state, {
      track: state.track,
      cup: true,
      cupRound: state.cupRound,
      points: state.points,
    });
  } else {
    startRace(state, { track: state.track, cup: false });
  }
  audio.start();
  updatePublicTrack();
  setPublicState();
}

function advanceResults() {
  if (state.cup && !state.cupComplete) {
    nextCupRace(state);
    selectedTrack = state.track;
    audio.start();
  } else {
    state = createRace('', { track: selectedTrack, seed: state.seed, mute: state.mute });
  }
  setPublicState();
  updatePublicTrack();
}

function applyAction(action) {
  if (!action || sceneMode) return;
  audio.start();
  if (action === 'track-prev' && state.mode === 'title') {
    selectedTrack = (selectedTrack + tracks.length - 1) % tracks.length;
    updatePublicTrack();
    return;
  }
  if (action === 'track-next' && state.mode === 'title') {
    selectedTrack = (selectedTrack + 1) % tracks.length;
    updatePublicTrack();
    return;
  }
  if ((action === 'start-race' || action === 'confirm') && state.mode === 'title') {
    startSelectedRace();
    return;
  }
  if ((action === 'start-cup' || action === 'cup') && state.mode === 'title') {
    beginCup();
    return;
  }
  if (action === 'results-next' && state.mode === 'results') {
    advanceResults();
    return;
  }
  if (action === 'confirm' && state.mode === 'results') {
    advanceResults();
    return;
  }
  if (action === 'pause' && ['race', 'paused'].includes(state.mode)) {
    state.mode = state.mode === 'paused' ? 'race' : 'paused';
    return;
  }
  if (action === 'restart' && ['grid', 'race', 'paused', 'results'].includes(state.mode)) {
    restartRace();
    return;
  }
  if (action === 'mute') {
    state.mute = audio.toggleMute();
  }
}

function processInput() {
  const controls = input();
  for (const action of controls.actions) {
    applyAction(action);
  }
  for (const click of controls.clicks) {
    if (click.action) {
      applyAction(click.action);
    } else if (state.mode === 'title' && click.y > 225 && click.y < 343) {
      if (click.x < 617) {
        selectedTrack = (selectedTrack + tracks.length - 1) % tracks.length;
      } else if (click.x > 1107) {
        selectedTrack = (selectedTrack + 1) % tracks.length;
      }
      updatePublicTrack();
    }
  }
  if (controls.pause) applyAction('pause');
  if (controls.restart) applyAction('restart');
  if (controls.mute) applyAction('mute');
  if (controls.confirm) applyAction('confirm');
  if (state.mode === 'title' && controls.up && controls.drift) {
    input.setMouseSteering(!controls.mouseSteering);
  }
  if (state.mode === 'race' && controls.use) {
    controls.use = true;
  }
  return controls;
}

function processAudioEvents() {
  for (const event of state.events) {
    audio.event(event);
  }
  audio.update(state.speed, state.drift, state.mute);
}

function fixedUpdate(controls) {
  if (!isDrivingScreen()) return;
  updateRace(state, {
    up: controls.up,
    down: controls.down,
    left: controls.left,
    right: controls.right,
    drift: controls.drift,
    steer: controls.steer,
    use: controls.use,
  }, STEP);
  processAudioEvents();
  if (state.mode !== previousMode) {
    previousMode = state.mode;
    setPublicState();
  }
}

function frame(now) {
  if (sceneMode) {
    render();
    return;
  }
  const elapsed = previousFrame ? Math.min(MAX_FRAME, (now - previousFrame) / 1000) : 0;
  previousFrame = now;
  const controls = processInput();
  if (isDrivingScreen()) {
    accumulator = Math.min(accumulator + elapsed, MAX_FRAME);
    while (accumulator >= STEP) {
      fixedUpdate(controls);
      accumulator -= STEP;
    }
  } else {
    accumulator = 0;
  }
  render();
  globalThis.requestAnimationFrame(frame);
}

function bindBootInteractions() {
  canvas.addEventListener('pointerdown', () => {
    audio.start();
  }, { once: true });
  canvas.addEventListener('keydown', () => {
    audio.start();
  }, { once: true });
  globalThis.addEventListener('resize', scaleCanvas);
  globalThis.addEventListener('pagehide', () => {
    input.destroy();
    audio.destroy();
  }, { once: true });
}

function boot() {
  scaleCanvas();
  bindBootInteractions();
  updatePublicTrack();
  if (sceneMode) {
    render();
    return;
  }
  globalThis.__kartReady = true;
  globalThis.requestAnimationFrame(frame);
}

boot();
