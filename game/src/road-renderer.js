import {
  drawKart,
  drawDriftSmoke,
  drawDriftSparks,
  drawItemBox,
  drawDurian,
} from './kart-art.js';
import { trackAt } from './tracks.js';

const WIDTH = 1280;
const HEIGHT = 480;
const HORIZON = 172;
const CAMERA_GAP = 0.045;
const KART_GROUND = 425;
const VIEW_DISTANCE = 0.57;
const ROAD_HALF = 380;
const BAND = 0.009;
const TAU = Math.PI * 2;
const layoutCache = new WeakMap();

const wrap = value => value - Math.floor(value);
const lerp = (a, b, t) => a + (b - a) * t;
const noise = n => wrap(Math.sin(n * 91.73 + 38.51) * 17341.417);

function shape(ctx, points, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) {
    ctx.lineTo(...point);
  }
  ctx.closePath();
  ctx.fill();
}

function oval(ctx, x, y, rx, ry, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
  ctx.fill();
}

function cloud(ctx, x, y, size, alpha) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  oval(ctx, x, y, size, size * 0.145, '#fff4de');
  oval(ctx, x - size * 0.32, y - size * 0.08, size * 0.36, size * 0.16, '#fff9eb');
  oval(ctx, x + size * 0.19, y - size * 0.12, size * 0.38, size * 0.19, '#fff9eb');
  oval(ctx, x + size * 0.55, y - size * 0.02, size * 0.34, size * 0.13, '#fff4de');
  ctx.restore();
}

function hillRange(ctx, base, amplitude, colour, phase) {
  const points = [[-24, 275]];
  for (let x = -24; x <= WIDTH + 24; x += 16) {
    const slope = Math.sin(x / 123 + phase) * 0.61 + Math.sin(x / 54 - phase) * 0.27;
    const ridge = Math.sin(x / 260 + phase * 2) * 0.38;
    points.push([x, base + (slope + ridge) * amplitude]);
  }
  points.push([WIDTH + 24, 275]);
  shape(ctx, points, colour);
}

function volcano(ctx, x, time) {
  for (let i = 5; i >= 0; i--) {
    const y = 60 - i * 8;
    const drift = Math.sin(time * 0.7 + i * 0.61) * (4 + i * 2);
    const colour = `rgba(249,236,211,${0.45 - i * 0.056})`;
    oval(ctx, x + i * 12 + drift, y, 12 + i * 4, 5 + i * 2, colour);
  }
  shape(ctx, [
    [x - 260, 198], [x - 148, 159], [x - 105, 130],
    [x - 49, 93], [x - 25, 71], [x - 8, 66], [x + 10, 71],
    [x + 27, 69], [x + 57, 105], [x + 113, 146], [x + 229, 194],
  ], '#675866');
  shape(ctx, [
    [x + 10, 71], [x + 27, 69], [x + 57, 105], [x + 113, 146],
    [x + 229, 194], [x + 46, 166], [x + 19, 122], [x - 6, 103],
  ], '#987779');
  shape(ctx, [
    [x - 105, 130], [x - 49, 93], [x - 25, 71], [x - 8, 66],
    [x + 10, 71], [x - 24, 79], [x - 32, 101], [x - 67, 119],
  ], '#c59987');
  shape(ctx, [[x - 22, 73], [x - 8, 67], [x + 9, 72], [x - 5, 77]], '#613943');
}

export function drawSkyAndLandmarks(ctx, track, time = 0) {
  const sky = ctx.createLinearGradient(0, 0, 0, 236);
  sky.addColorStop(0, track.palette.sky);
  sky.addColorStop(0.66, '#cae6d6');
  sky.addColorStop(1, '#ffe3ae');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  const sunX = track.id === 'volcano-rim' ? 240 : 1055;
  const light = ctx.createRadialGradient(sunX, 67, 18, sunX, 67, 112);
  light.addColorStop(0, 'rgba(255,241,183,.78)');
  light.addColorStop(1, 'rgba(255,241,183,0)');
  ctx.fillStyle = light;
  ctx.fillRect(sunX - 112, 0, 224, 179);
  oval(ctx, sunX, 67, 32, 32, '#fff4c5');
  for (let i = 0; i < 7; i++) {
    const x = wrap((i * 203 + noise(i) * 75 + time * (2 + i % 3)) / 1550) * 1550 - 120;
    cloud(ctx, x, 47 + noise(i + 1) * 65, 46 + noise(i + 83) * 66, 0.52 + noise(i + 6) * 0.34);
  }
  hillRange(ctx, 144, 23, '#85aaa4', 1.7);
  volcano(ctx, track.id === 'volcano-rim' ? 880 : 969, time);
  hillRange(ctx, 157, 17, '#68968e', 0.2);
  hillRange(ctx, 170, 13, '#497e72', 3.6);
  hillRange(ctx, 184, 10, '#3c6b60', 2.1);
}

function courseLayout(track) {
  if (layoutCache.has(track)) {
    return layoutCache.get(track);
  }
  const length = track.segments.reduce((total, segment) => total + segment.length, 0);
  let start = 0;
  const layout = track.segments.map(segment => {
    const end = start + segment.length / length;
    const entry = { ...segment, start, end };
    start = end;
    return entry;
  });
  layoutCache.set(track, layout);
  return layout;
}

function integrateCourse(layout, from, distance) {
  let remaining = distance;
  let position = wrap(from);
  let heading = 0;
  let offset = 0;
  let rise = 0;
  while (remaining > 1e-7) {
    const section = layout.find(entry => entry.end > position + 1e-8);
    if (!section) {
      position = 0;
      continue;
    }
    const span = Math.min(remaining, section.end - position);
    offset += heading * span + section.curve * span * span * 0.5;
    heading += section.curve * span;
    rise += section.hill * span;
    position = wrap(position + span);
    remaining -= span;
  }
  return { offset, rise };
}

// Progress is measured in laps; lane 0 is the centre and ±1 are the white edges.
export function projectSegment(track, camera, distance, lane = 0) {
  const depth = CAMERA_GAP + distance;
  const scale = CAMERA_GAP / depth;
  const { offset, rise } = integrateCourse(courseLayout(track), camera.progress - CAMERA_GAP, depth);
  const half = ROAD_HALF * scale;
  const centre = WIDTH / 2 + offset * scale * 26200 - camera.lane * half;
  const y = HORIZON + (KART_GROUND - HORIZON - rise * 480) * scale;
  return { x: centre + lane * half, y, half, scale };
}

function strip(ctx, near, far, left, right, colour) {
  shape(ctx, [
    [near.x + near.half * left, near.y],
    [near.x + near.half * right, near.y],
    [far.x + far.half * right, far.y],
    [far.x + far.half * left, far.y],
  ], colour);
}

function drawPaddy(ctx, near, far, side, band, track) {
  const left = Math.min(side * 1.09, side * 64);
  const right = Math.max(side * 1.09, side * 64);
  const dye = band % 2 === 0 ? track.palette.water : '#4d9e97';
  strip(ctx, near, far, left, right, dye);
  for (let tier = 0; tier < 5; tier++) {
    const edge = side * (1.32 + tier * 0.73 + noise(band + tier * 2) * 0.12);
    const width = 0.055 + tier * 0.016;
    const a = Math.min(edge, edge + side * width);
    const b = Math.max(edge, edge + side * width);
    strip(ctx, near, far, a, b, '#406c51');
    strip(ctx, near, far, a, lerp(a, b, 0.4), '#a3b971');
  }
  const sheenY = lerp(near.y, far.y, 0.37);
  const sheen = {
    x: lerp(near.x, far.x, 0.37),
    half: lerp(near.half, far.half, 0.37),
    y: sheenY,
  };
  const bank = { ...far, y: lerp(sheenY, far.y, 0.5) };
  strip(ctx, sheen, bank, left, right, 'rgba(196,234,212,.17)');
  ctx.fillStyle = 'rgba(220,244,209,.28)';
  for (let i = 0; i < 7; i++) {
    const rip = side * (1.45 + i * 0.51 + noise(i + band) * 0.28);
    const x = sheen.x + rip * sheen.half;
    const width = sheen.half * (0.1 + noise(i - band) * 0.3);
    ctx.fillRect(x - width / 2, sheenY, width, Math.max(0.7, near.scale * 1.7));
  }
  const dy = (near.y - far.y) * 0.18;
  const bund = { ...near, y: near.y - dy };
  strip(ctx, near, bund, left, right, '#647e51');
  strip(ctx, bund, { ...bund, y: bund.y - dy * 0.2 }, left, right, '#b8c485');
}

function drawRoadBand(ctx, near, far, band, track, progress) {
  if (near.y <= far.y || far.y >= HEIGHT) {
    return;
  }
  drawPaddy(ctx, near, far, -1, band, track);
  drawPaddy(ctx, near, far, 1, band, track);
  strip(ctx, near, far, -1.12, 1.12, '#557455');
  strip(ctx, near, far, -1, 1, track.palette.road);
  strip(ctx, near, far, -0.91, 0.91, 'rgba(0,10,18,.1)');
  const curb = band % 2 === 0 ? '#c44943' : '#f5e7cd';
  strip(ctx, near, far, -1.08, -0.98, curb);
  strip(ctx, near, far, 0.98, 1.08, curb);
  strip(ctx, near, far, -0.98, -0.958, track.palette.edge);
  strip(ctx, near, far, 0.958, 0.98, track.palette.edge);
  if (band % 4 < 2) {
    strip(ctx, near, far, -0.021, 0.021, 'rgba(241,226,195,.7)');
  }
  const { shortcut } = track;
  if (shortcut && progress >= shortcut.start && progress < shortcut.end) {
    const a = shortcut.inside * 1.12;
    const b = shortcut.inside * 1.52;
    strip(ctx, near, far, Math.min(a, b), Math.max(a, b), '#83976f');
    const edge = shortcut.inside * 1.52;
    strip(ctx, near, far, edge - 0.013, edge + 0.013, '#ffe083');
  }
}

function checkpoint(ctx, near, far) {
  const columns = 14;
  for (let row = 0; row < 2; row++) {
    const a = interpolateProjection(near, far, row / 2);
    const b = interpolateProjection(near, far, (row + 1) / 2);
    for (let i = 0; i < columns; i++) {
      const left = -0.95 + (1.9 * i) / columns;
      const right = -0.95 + (1.9 * (i + 1)) / columns;
      const tile = (row + i) % 2 === 0 ? '#fff3d4' : '#16252c';
      strip(ctx, a, b, left, right, tile);
    }
  }
}

function multiChevron(ctx, near, far, lane) {
  strip(ctx, near, far, lane - 0.24, lane + 0.24, '#027d79');
  for (let i = 0; i < 3; i++) {
    const bottom = interpolateProjection(near, far, i / 3 + 0.06);
    const shoulder = interpolateProjection(near, far, i / 3 + 0.18);
    const tip = interpolateProjection(near, far, i / 3 + 0.31);
    shape(ctx, [
      [bottom.x + bottom.half * (lane - 0.19), bottom.y],
      [shoulder.x + shoulder.half * lane, shoulder.y],
      [bottom.x + bottom.half * (lane + 0.19), bottom.y],
      [shoulder.x + shoulder.half * (lane + 0.19), shoulder.y],
      [tip.x + tip.half * lane, tip.y],
      [shoulder.x + shoulder.half * (lane - 0.19), shoulder.y],
    ], i === 2 ? '#f3f2a5' : '#80f4cf');
  }
}

function interpolateProjection(a, b, t) {
  return {
    x: lerp(a.x, b.x, t),
    y: lerp(a.y, b.y, t),
    half: lerp(a.half, b.half, t),
  };
}

function bamboo(ctx, x, bottom, height, width) {
  ctx.fillStyle = '#5f5735';
  ctx.fillRect(x - width / 2, bottom - height, width, height);
  ctx.fillStyle = '#bda866';
  ctx.fillRect(x - width * 0.34, bottom - height, width * 0.31, height);
  ctx.fillStyle = '#e3c482';
  for (let at = 0.12; at < 1; at += 0.23) {
    ctx.fillRect(x - width * 0.58, bottom - height * at, width * 1.16, width * 0.2);
  }
}

function batikCloth(ctx, left, top, width, height, track, title = '') {
  ctx.fillStyle = '#283539';
  ctx.fillRect(left - 2, top - 2, width + 4, height + 4);
  ctx.fillStyle = track.palette.banner;
  ctx.fillRect(left, top, width, height);
  ctx.fillStyle = '#f3cf83';
  ctx.fillRect(left, top + height * 0.09, width, height * 0.075);
  ctx.fillRect(left, top + height * 0.84, width, height * 0.075);
  const step = height * 0.69;
  for (let x = left + step / 2; x + step / 2 <= left + width; x += step) {
    const y = top + height * 0.5;
    const radius = height * 0.26;
    shape(ctx, [[x - radius, y], [x, y - radius], [x + radius, y], [x, y + radius]], '#edb474');
    oval(ctx, x, y, radius * 0.29, radius * 0.29, '#814134');
  }
  if (!title || height < 10) {
    return;
  }
  ctx.fillStyle = '#3c3331';
  ctx.fillRect(left + width * 0.18, top + height * 0.2, width * 0.64, height * 0.6);
  ctx.font = `bold ${height * 0.47}px system-ui`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff0bf';
  ctx.fillText(title, left + width / 2, top + height * 0.49, width * 0.6);
}

function gantry(ctx, point, track, start) {
  const inner = point.half * 1.02;
  const top = point.y - 340 * point.scale;
  const clothHeight = 73 * point.scale;
  const pole = 23 * point.scale;
  bamboo(ctx, point.x - inner, point.y, point.y - top + pole, pole);
  bamboo(ctx, point.x + inner, point.y, point.y - top + pole, pole);
  ctx.fillStyle = '#b89b61';
  ctx.fillRect(point.x - inner - pole, top - pole * 0.34, (inner + pole) * 2, pole);
  batikCloth(ctx, point.x - inner, top, inner * 2, clothHeight, track, start ? 'BATIK TERRACE GP' : track.name.toUpperCase());
  if (start) {
    const lamp = clothHeight * 0.16;
    for (let i = -1; i <= 1; i++) {
      oval(ctx, point.x + i * lamp * 2.65, top + clothHeight + lamp, lamp, lamp * 0.86, '#253435');
      oval(ctx, point.x + i * lamp * 2.65, top + clothHeight + lamp, lamp * 0.56, lamp * 0.48, '#f8b95f');
    }
  }
}

function palm(ctx, size, variant) {
  shape(ctx, [[-0.04 * size, 0], [0.04 * size, 0], [0.17 * size, -size], [0.1 * size, -size]], '#695838');
  shape(ctx, [[-0.03 * size, 0], [0.009 * size, 0], [0.13 * size, -size], [0.1 * size, -size]], '#a1894d');
  const count = variant ? 6 : 8;
  for (let i = 0; i < count; i++) {
    const spread = i / (count - 1) - 0.5;
    const tip = 0.135 + spread * (variant ? 1.19 : 1.52);
    const arch = 1.26 - Math.abs(spread) * 0.48;
    const end = 1.27 - Math.abs(spread) * 0.83;
    ctx.fillStyle = ['#21594a', '#387450', '#488756', '#61975b'][i % 4];
    ctx.beginPath();
    ctx.moveTo(size * 0.135, -size);
    ctx.quadraticCurveTo(size * (tip - spread * 0.34), -size * arch, size * tip, -size * end);
    ctx.quadraticCurveTo(size * (0.16 + spread * 0.62), -size * (arch - 0.12), size * 0.135, -size);
    ctx.fill();
  }
}

function house(ctx, size, track) {
  const wall = size * 0.36;
  const half = size * 0.48;
  const floor = -size * 0.11;
  ctx.fillStyle = '#443e35';
  ctx.fillRect(-half * 0.79, floor, size * 0.055, -floor);
  ctx.fillRect(half * 0.66, floor, size * 0.055, -floor);
  ctx.fillStyle = '#a77a53';
  ctx.fillRect(-half, floor - wall, 2 * half, wall);
  ctx.fillStyle = '#825b45';
  ctx.fillRect(half * 0.57, floor - wall, half * 0.43, wall);
  shape(ctx, [[-half * 1.21, floor - wall], [-half * 0.24, -size * 0.81], [half * 0.61, -size * 0.75], [half * 1.24, floor - wall]], '#704642');
  shape(ctx, [[-half * 1.21, floor - wall], [-half * 0.24, -size * 0.81], [0, floor - wall]], '#a16452');
  ctx.fillStyle = track.palette.banner;
  ctx.fillRect(-half * 1.07, floor - wall, half * 2.16, size * 0.034);
  for (const x of [-half * 0.68, -half * 0.14, half * 0.4]) {
    ctx.fillStyle = '#533f3a';
    ctx.fillRect(x - size * 0.02, floor - wall * 0.75, size * 0.18, size * 0.18);
    ctx.fillStyle = '#ffd589';
    ctx.fillRect(x, floor - wall * 0.7, size * 0.14, size * 0.135);
    ctx.fillStyle = '#ad774d';
    ctx.fillRect(x + size * 0.064, floor - wall * 0.7, size * 0.012, size * 0.135);
  }
}

function sceneryAt(ctx, point, variant, track) {
  const size = (variant === 0 ? 196 : 213) * point.scale;
  if (point.x < -size || point.x > WIDTH + size || point.y - size > HEIGHT) {
    return;
  }
  ctx.save();
  ctx.translate(point.x, point.y);
  oval(ctx, 0, 1, size * 0.45, size * 0.071, 'rgba(19,58,44,.31)');
  if (variant === 0) {
    house(ctx, size, track);
  } else if (variant === 1) {
    for (let i = -2; i <= 2; i++) {
      bamboo(ctx, size * i * 0.095, 0, size * (0.74 + noise(i) * 0.29), size * 0.036);
      oval(ctx, size * i * 0.117, -size * (0.72 + noise(i) * 0.25), size * 0.16, size * 0.048, '#377d58');
    }
  } else {
    palm(ctx, size, variant === 2);
  }
  ctx.restore();
}

function kartTag(ctx, point, size, name, colour) {
  const y = point.y - size * 82;
  const fontSize = Math.round(9 + size * 3.5);
  ctx.font = `bold ${fontSize}px system-ui`;
  const width = ctx.measureText(name).width + 18;
  const left = point.x - width / 2;
  ctx.fillStyle = '#142930df';
  ctx.fillRect(left, y - fontSize * 0.7, width, fontSize + 5);
  ctx.fillStyle = colour;
  ctx.fillRect(left + 3, y - 3, 4, 6);
  ctx.fillStyle = '#fff3d8';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name, point.x + 3, y);
}

function demoRacer(state, racer, index, camera) {
  if (state.scene === 'grid') {
    const lanes = [-1.18, 1.18, -0.88, 0.88, -0.58, 0.58, -0.28];
    const distances = [0.116, 0.116, 0.092, 0.092, 0.071, 0.071, 0.052];
    return {
      ...racer,
      lane: lanes[index],
      distance: distances[index],
    };
  }
  if (state.scene === 'finish') {
    const lanes = [-0.85, 0.85, -0.63, 0.63, -0.37, 0.37, 0.02];
    const distances = [0.16, 0.16, 0.128, 0.128, 0.096, 0.096, 0.066];
    return {
      ...racer,
      lane: lanes[index],
      distance: distances[index],
    };
  }
  if (state.scene === 'cover' || state.scene === 'items') {
    const lane = [-0.71, 0.65, -0.44, 0.5, 0.05, -0.6, 0.71][index];
    const distance = [0.018, 0.036, 0.057, 0.076, 0.106, 0.164, 0.23][index];
    return { ...racer, lane, distance };
  }
  return { ...racer, distance: (racer.progress ?? 0) - camera.progress };
}

function drawRaceObjects(ctx, state, track, camera, player, time) {
  const objects = [];
  const add = (distance, paint) => {
    if (distance > -0.013 && distance < VIEW_DISTANCE) {
      objects.push({ distance, paint });
    }
  };
  const firstProp = Math.floor(camera.progress / 0.026);
  const seed = state.seed ?? 0;
  for (let i = firstProp; i <= firstProp + 23; i++) {
    const world = i * 0.026;
    for (const side of [-1, 1]) {
      const roll = noise(i * side + 49 + seed);
      if (roll > track.sceneryDensity) {
        continue;
      }
      const lane = side * (1.28 + noise(i * side + seed + 18) * 1.49);
      const variant = Math.floor(noise(i - side + seed + 50) * 4);
      add(world - camera.progress, distance => {
        sceneryAt(ctx, projectSegment(track, camera, distance, lane), variant, track);
      });
    }
  }
  const start = Math.ceil(camera.progress - 0.01) - camera.progress;
  const startDistance = state.scene === 'finish' ? 0.037 : start;
  add(startDistance, distance => {
    gantry(ctx, projectSegment(track, camera, distance), track, true);
  });
  for (const gate of [0.34, 0.69, 0.91]) {
    add(wrap(gate - camera.progress), distance => {
      gantry(ctx, projectSegment(track, camera, distance), track, false);
    });
  }
  if (track.shortcut) {
    const { start, inside, label } = track.shortcut;
    add(wrap(start - camera.progress), distance => {
      const p = projectSegment(track, camera, distance, inside * 1.63);
      const w = p.scale * 205;
      const h = p.scale * 55;
      bamboo(ctx, p.x, p.y, h * 3.25, h * 0.23);
      batikCloth(ctx, p.x - w / 2, p.y - h * 3, w, h, track, label);
    });
  }
  track.itemRows.forEach((row, rowIndex) => {
    add(wrap(row - camera.progress), distance => {
      for (const [index, lane] of [-0.72, -0.24, 0.24, 0.72].entries()) {
        if (state.itemBoxes?.[rowIndex]?.[index] > 0) {
          continue;
        }
        const p = projectSegment(track, camera, distance, lane);
        const bob = Math.sin(time * 4 + index * 0.8);
        oval(ctx, p.x, p.y, 25 * p.scale, 5 * p.scale, 'rgba(12,17,19,.3)');
        drawItemBox(ctx, p.x, p.y - (62 + bob * 7) * p.scale, 73 * p.scale, time * 2 + index);
      }
    });
  });
  const hazards = state.hazards ?? (state.scene === 'items' ? [{ progress: camera.progress + 0.021, lane: -0.37 }] : []);
  for (const hazard of hazards) {
    if (hazard.active === false) {
      continue;
    }
    const delta = (hazard.progress ?? camera.progress) - camera.progress;
    const offset = delta < -0.5 ? wrap(delta) : delta;
    add(offset, distance => {
      const p = projectSegment(track, camera, distance, hazard.lane ?? 0);
      oval(ctx, p.x, p.y, 31 * p.scale, 7 * p.scale, '#14292780');
      drawDurian(ctx, p.x, p.y - 24 * p.scale, 49 * p.scale, time);
    });
  }
  const rivals = (state.racers ?? []).filter(racer => racer !== player);
  rivals.forEach((racer, index) => {
    const placed = demoRacer(state, racer, index, camera);
    add(placed.distance, distance => {
      const p = projectSegment(track, camera, distance, placed.lane ?? 0);
      const size = state.scene === 'grid'
        ? Math.min(1.54, p.scale * 2.05)
        : Math.min(1.54, p.scale * 1.28);
      const colour = placed.colour ?? placed.color ?? track.rivalColours[index];
      drawKart(ctx, p.x, p.y - 24 * size, size, colour, {
        steer: placed.steer ?? 0,
        angle: placed.spin ? time * 22 : placed.steer ?? 0,
        shield: placed.shield,
        boost: placed.boost,
        number: index + 1,
      });
      if (distance < 0.11) {
        kartTag(ctx, p, size, placed.name ?? track.rivalNames[index], colour);
      }
    });
  });
  add(0, () => drawPlayer(ctx, state, track, camera, player, time));
  objects.sort((a, b) => b.distance - a.distance);
  for (const object of objects) {
    object.paint(object.distance);
  }
}

function drawPlayer(ctx, state, track, camera, player, time) {
  const p = projectSegment(track, camera, 0, camera.lane);
  const size = 1.66;
  const y = p.y - 25 * size;
  const steer = state.steer ?? player.steer ?? 0;
  const drift = state.drift ?? player.drift ?? 0;
  if (drift > 0.1) {
    const skid = p.x - Math.sign(steer || 1) * 64;
    drawDriftSmoke(ctx, skid, y + 30, drift * 2.1, time * 6);
    drawDriftSparks(ctx, skid, y + 37, drift * 2.5, drift > 0.6 ? '#ffb14a' : '#77def8', time * 12);
  }
  const colour = player.colour ?? player.color ?? '#ec684d';
  drawKart(ctx, p.x, y, size, colour, {
    steer,
    angle: player.spin ? time * 22 : steer * (0.7 + drift * 1.3),
    boost: state.boost ?? player.boost,
    shield: state.shield ?? player.shield,
    number: 8,
  });
}

export function drawRoad(ctx, state, track = trackAt(state.track ?? 0)) {
  const player = state.racers?.find(racer => racer.player) ?? state.player ?? {};
  const progress = player.progress ?? 0;
  const camera = {
    progress: state.scene === 'grid' ? -0.065 : progress,
    lane: state.scene ? 0 : player.lane ?? 0,
  };
  const time = state.elapsed ?? 0;
  const first = Math.floor((camera.progress - 0.012) / BAND);
  const last = Math.ceil((camera.progress + VIEW_DISTANCE) / BAND);
  const project = (world, lane = 0) => projectSegment(track, camera, world - camera.progress, lane);
  const marks = [];
  const lastLap = Math.floor(camera.progress + VIEW_DISTANCE);
  for (let lap = Math.floor(camera.progress - 0.012); lap <= lastLap; lap++) {
    const line = state.scene === 'finish' ? camera.progress + 0.037 : lap;
    if (line >= camera.progress - 0.01 && line < camera.progress + VIEW_DISTANCE) {
      marks.push({ start: line, end: line + 0.009, draw: checkpoint });
    }
    track.boostPads.forEach((pad, index) => {
      const start = lap + pad;
      const lane = index % 2 ? 0.47 : -0.39;
      marks.push({ start, end: start + 0.022, draw: (c, a, b) => multiChevron(c, a, b, lane) });
    });
    if (state.scene === 'finish') {
      break;
    }
  }
  ctx.save();
  for (let band = last; band >= first; band--) {
    const world = band * BAND;
    drawRoadBand(ctx, project(world), project(world + BAND), band, track, wrap(world));
  }
  for (const mark of marks) {
    if (mark.start >= camera.progress - 0.012 && mark.start < camera.progress + VIEW_DISTANCE) {
      mark.draw(ctx, project(mark.start), project(mark.end));
    }
  }
  drawRaceObjects(ctx, state, track, camera, player, time);
  ctx.restore();
}

export function drawWorld(ctx, state, track = trackAt(state.track ?? 0)) {
  drawSkyAndLandmarks(ctx, track, state.elapsed ?? 0);
  drawRoad(ctx, state, track);
}
