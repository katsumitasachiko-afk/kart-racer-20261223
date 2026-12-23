import { drawItemBox } from './kart-art.js';

const W = 1280;
const H = 480;
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const timeText = value => {
  const safe = Math.max(0, Number(value) || 0);
  return `${Math.floor(safe / 60)}:${(safe % 60).toFixed(2).padStart(5, '0')}`;
};

function rounded(ctx, x, y, width, height, radius, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fill();
}

function panel(ctx, x, y, width, height, accent = '#eabf68') {
  rounded(ctx, x, y, width, height, 13, 'rgba(8,24,31,.84)');
  rounded(ctx, x, y, 5, height, 3, accent);
  ctx.strokeStyle = 'rgba(235,242,219,.17)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x + 0.5, y + 0.5, width - 1, height - 1, 12);
  ctx.stroke();
}

function text(ctx, value, x, y, size, colour = '#fff4d8', align = 'left', weight = 800) {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = colour;
  ctx.fillText(String(value), x, y);
}

function valueOf(state, key, fallback = 0) {
  return state[key] ?? state.player?.[key] ?? fallback;
}

function drawPosition(ctx, state) {
  panel(ctx, 24, 22, 170, 76, '#ed7653');
  text(ctx, 'POS', 42, 43, 14, '#d5d8c5');
  const position = clamp(Math.round(valueOf(state, 'pos', 8)), 1, 8);
  text(ctx, `${position}`, 40, 76, 37, '#fff4d8');
  text(ctx, '/ 8', 77, 77, 20, '#d7e4d9');
  const flash = state.positionFlash ?? 0;
  if (flash > 0) {
    rounded(ctx, 132, 38, 48, 25, 7, flash > 0 ? '#51bd91' : '#b9574c');
    text(ctx, flash > 0 ? 'UP!' : 'DOWN', 156, 50, 10, '#10252a', 'center');
  }
}

function drawLap(ctx, state) {
  panel(ctx, 24, 108, 170, 59, '#e8c96f');
  text(ctx, 'LAP', 42, 128, 12, '#c9d7cd');
  text(ctx, `${clamp(valueOf(state, 'lap', 1), 1, 3)} / 3`, 42, 151, 23);
}

function drawSpeed(ctx, state) {
  panel(ctx, 1054, 22, 202, 91, '#63d4b0');
  const speed = Math.max(0, Math.round(valueOf(state, 'speed', 0)));
  text(ctx, speed, 1075, 65, 44, '#fff3d6');
  text(ctx, 'KM/H', 1172, 73, 12, '#9fe8ca');
  const ratio = clamp(speed / 280, 0, 1);
  rounded(ctx, 1075, 89, 155, 7, 4, 'rgba(231,244,217,.18)');
  rounded(ctx, 1075, 89, 155 * ratio, 7, 4, '#73e2b8');
}

function itemColour(name) {
  if (name.includes('Chili')) return '#f0643d';
  if (name.includes('Coconut')) return '#e8d6a0';
  if (name.includes('Durian')) return '#b3c95c';
  if (name.includes('Kite')) return '#e57b9b';
  return '#e8bd61';
}

function drawItem(ctx, state) {
  panel(ctx, 1054, 122, 202, 69, '#edc869');
  const name = valueOf(state, 'item', '');
  if (name) {
    drawItemBox(ctx, 1090, 156, 43, (state.elapsed ?? 0) * 2);
    ctx.fillStyle = itemColour(name);
    ctx.beginPath();
    ctx.arc(1090, 156, 7, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, name, 1121, 151, 12, '#fff1cf');
    text(ctx, 'PRESS E', 1121, 171, 9, '#b6d0c2');
  } else {
    rounded(ctx, 1075, 139, 35, 35, 8, 'rgba(243,229,191,.1)');
    text(ctx, '—', 1092, 157, 18, '#adc2b5', 'center');
    text(ctx, 'NO ITEM', 1120, 156, 11, '#c6d4cb');
  }
}

function drawTimer(ctx, state) {
  panel(ctx, 24, 178, 170, 45, '#73c8bd');
  text(ctx, 'TIME', 42, 194, 10, '#bfd3c9');
  text(ctx, timeText(valueOf(state, 'time', 0)), 42, 211, 16);
}

function outlinePoint(point) {
  return [1077 + point[0] * 151, 271 + (point[1] - 0.5) * 150];
}

function drawMinimap(ctx, state, track) {
  panel(ctx, 1054, 201, 202, 113, '#70c7af');
  text(ctx, 'TERRACE CIRCUIT', 1073, 220, 10, '#d4e0ce');
  const points = track.minimap;
  ctx.strokeStyle = '#d0c68b';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  points.forEach((point, index) => {
    const [x, y] = outlinePoint(point);
    index ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  });
  const [firstX, firstY] = outlinePoint(points[0]);
  ctx.lineTo(firstX, firstY);
  ctx.stroke();
  ctx.strokeStyle = '#354b46';
  ctx.lineWidth = 3;
  ctx.stroke();
  const racers = state.racers ?? [];
  for (const [racerIndex, racer] of racers.entries()) {
    const lapProgress = (racer.progress ?? 0) - Math.floor(racer.progress ?? 0);
    const progress = state.scene ? racerIndex / racers.length : lapProgress;
    const scaled = progress * points.length;
    const index = Math.floor(scaled) % points.length;
    const local = scaled - Math.floor(scaled);
    const a = points[index];
    const b = points[(index + 1) % points.length];
    const [x, y] = outlinePoint([
      a[0] + (b[0] - a[0]) * local,
      a[1] + (b[1] - a[1]) * local,
    ]);
    ctx.fillStyle = racer.player ? '#fff8ce' : racer.color;
    ctx.beginPath();
    ctx.arc(x, y, racer.player ? 5.5 : 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#10252a';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    if (racer.player) {
      ctx.strokeStyle = '#e56b4e';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y, 7.2, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

function drawMeters(ctx, state) {
  panel(ctx, 24, 234, 170, 72, '#e1ac5e');
  const drift = clamp(valueOf(state, 'drift', 0), 0, 1);
  const boost = clamp(valueOf(state, 'boost', 0) / 1.65, 0, 1);
  text(ctx, 'DRIFT', 42, 253, 10, '#cbd7cc');
  rounded(ctx, 42, 264, 132, 8, 4, 'rgba(232,238,216,.16)');
  rounded(ctx, 42, 264, 132 * drift, 8, 4, drift > 0.65 ? '#f5a14e' : '#65cbd0');
  text(ctx, 'BOOST', 42, 285, 10, '#cbd7cc');
  rounded(ctx, 91, 281, 83, 8, 4, 'rgba(232,238,216,.16)');
  rounded(ctx, 91, 281, 83 * boost, 8, 4, '#ffd45e');
}

function drawProgress(ctx, state) {
  const racer = state.player ?? state.racers?.find(entry => entry.player);
  const progress = racer?.progress ?? 0;
  const lapProgress = clamp(progress / 3, 0, 1);
  const x = 400;
  const y = 25;
  const width = 480;
  rounded(ctx, x - 2, y - 3, width + 4, 29, 7, 'rgba(8,24,31,.82)');
  rounded(ctx, x, y, width, 12, 6, 'rgba(8,24,31,.95)');
  rounded(ctx, x + 2, y + 2, (width - 4) * lapProgress, 8, 4, '#71ddba');
  for (let lap = 1; lap <= 2; lap++) {
    ctx.fillStyle = '#fff1ce';
    ctx.fillRect(x + width * lap / 3 - 1, y - 2, 2, 16);
  }
  text(ctx, 'RACE PROGRESS', x + width / 2, 31, 8, '#fff0c9', 'center');
}

function drawBanner(ctx, label, colour = '#e89d54') {
  rounded(ctx, 418, 78, 444, 48, 12, 'rgba(8,24,31,.9)');
  rounded(ctx, 418, 78, 444, 4, 2, colour);
  text(ctx, label, 640, 104, 20, '#fff1cc', 'center');
}

export function drawCountdown(ctx, state) {
  if (state.countdown <= 0 && state.go <= 0) return;
  const label = state.countdown > 0 ? Math.ceil(state.countdown) : 'GO!';
  rounded(ctx, 574, 97, 132, 77, 14, 'rgba(8,24,31,.93)');
  ctx.strokeStyle = state.countdown > 0 ? '#f1cd72' : '#72dfb6';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(574, 97, 132, 77, 14);
  ctx.stroke();
  text(ctx, label, 640, 131, 43, '#fff3cf', 'center');
  text(ctx, state.countdown > 0 ? 'GET READY' : 'RACE!', 640, 157, 9, '#b9d6c7', 'center');
}

function drawFinishBanner(ctx) {
  rounded(ctx, 456, 67, 368, 55, 12, 'rgba(9,25,32,.94)');
  rounded(ctx, 456, 67, 368, 5, 2, '#e5bd65');
  text(ctx, 'FINISH  —  1st', 640, 96, 24, '#fff0c4', 'center', 900);
  ctx.save();
  ctx.translate(799, 94);
  ctx.rotate(0.17);
  for (let row = 0; row < 4; row++) {
    for (let column = 0; column < 5; column++) {
      ctx.fillStyle = (row + column) % 2 ? '#f7efda' : '#23363b';
      ctx.fillRect(column * 5, row * 5, 5, 5);
    }
  }
  ctx.restore();
}

export function drawHud(ctx, state, track) {
  drawPosition(ctx, state);
  drawLap(ctx, state);
  drawTimer(ctx, state);
  drawMeters(ctx, state);
  drawProgress(ctx, state);
  drawSpeed(ctx, state);
  drawItem(ctx, state);
  drawMinimap(ctx, state, track);
  if (state.finalLap > 0) drawBanner(ctx, 'FINAL LAP', '#ed7653');
  drawCountdown(ctx, state);
  if (state.scene === 'finish') drawFinishBanner(ctx);
}

function decorativePanel(ctx, x, y, width, height, accent) {
  panel(ctx, x, y, width, height, accent);
  ctx.fillStyle = 'rgba(242,216,154,.08)';
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.arc(x + width - 20 - i * 17, y + 18, 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function titleBackdrop(ctx) {
  ctx.fillStyle = 'rgba(5,21,28,.48)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(7,25,31,.82)';
  ctx.fillRect(0, 0, W, 198);
  ctx.fillStyle = '#f1d188';
  for (let x = 0; x < W; x += 36) {
    ctx.fillRect(x, 194, 18, 4);
  }
}

export function drawTitle(ctx) {
  titleBackdrop(ctx);
  text(ctx, 'BATIK TERRACE', 640, 75, 46, '#fff0c9', 'center', 900);
  text(ctx, 'GP', 640, 136, 44, '#ed9a5d', 'center', 900);
  text(ctx, 'RACE THE FLOODPLAIN • FIND YOUR LINE • FLY THE TERRACES', 640, 174, 12, '#d2e1d1', 'center');
  decorativePanel(ctx, 74, 226, 410, 174, '#e9b75c');
  decorativePanel(ctx, 514, 226, 692, 174, '#63c6b4');
  text(ctx, 'READY, RACER?', 102, 260, 19);
  text(ctx, 'Enter — race this circuit', 104, 298, 14, '#d1e1d4', 'left', 600);
  text(ctx, 'C — three-track cup', 104, 324, 14, '#d1e1d4', 'left', 600);
  text(ctx, 'Choose circuit', 548, 257, 13, '#d1e1d4', 'left', 600);
  text(ctx, '◀   BATIK TERRACES   ▶', 860, 261, 21, '#fff0c9', 'center');
  text(ctx, 'ARROWS / WASD  DRIVE     SHIFT / SPACE  DRIFT', 860, 310, 13, '#d1e1d4', 'center', 700);
  text(ctx, 'E ITEM     P PAUSE     M MUTE     R RESTART', 860, 337, 12, '#b9d1c4', 'center', 600);
  text(ctx, 'CLICK THE BUTTONS • RELEASE A DRIFT TO MINI-TURBO', 640, 432, 12, '#fff1ce', 'center');
}

export function drawTrackSelect(ctx, track, index = 0, buttonRegions = null) {
  const x = 514;
  const y = 226;
  decorativePanel(ctx, x, y, 692, 174, track.palette.accent);
  text(ctx, 'SELECT A CIRCUIT', x + 34, y + 31, 12, '#c8ddcf');
  text(ctx, track.name.toUpperCase(), x + 346, y + 71, 26, '#fff0c9', 'center');
  text(ctx, `${track.segments.length} SECTIONS  •  ${track.itemRows.length} ITEM ROWS`, x + 346, y + 104, 12, '#c7dacf', 'center');
  text(ctx, track.shortcut.label, x + 346, y + 132, 13, track.palette.accent, 'center');
  text(ctx, '◀', x + 42, y + 77, 27, '#f5d484', 'center');
  text(ctx, '▶', x + 650, y + 77, 27, '#f5d484', 'center');
  if (buttonRegions) {
    buttonRegions.push({ x: x + 10, y: y + 42, width: 65, height: 70, action: 'track-prev' });
    buttonRegions.push({ x: x + 617, y: y + 42, width: 65, height: 70, action: 'track-next' });
  }
  return index;
}

function drawTableHeader(ctx, y, cup) {
  text(ctx, 'POS', 302, y, 12, '#b9d0c7');
  text(ctx, 'RACER', 376, y, 12, '#b9d0c7');
  text(ctx, 'BEST LAP', 715, y, 12, '#b9d0c7', 'right');
  text(ctx, 'TIME', 835, y, 12, '#b9d0c7', 'right');
  if (cup) text(ctx, 'PTS', 940, y, 12, '#f4d480', 'right');
}

function drawResultRow(ctx, result, index, y, cup) {
  const tint = result.player ? 'rgba(101,203,165,.2)' : index % 2 ? 'rgba(255,255,255,.035)' : 'rgba(255,255,255,.075)';
  rounded(ctx, 280, y - 15, cup ? 710 : 600, 29, 5, tint);
  text(ctx, `${index + 1}.`, 302, y, 14, index === 0 ? '#f5d17a' : '#fff0d3');
  ctx.fillStyle = result.color;
  ctx.beginPath();
  ctx.arc(355, y, 6, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, result.name, 374, y, 13, '#fff1d4');
  text(ctx, timeText(result.best ?? 0), 715, y, 13, '#d1e1d4', 'right');
  text(ctx, timeText(result.time ?? 0), 835, y, 13, '#fff1d4', 'right');
  if (cup) text(ctx, result.points ?? 0, 940, y, 13, '#f5d17a', 'right');
}

export function drawResults(ctx, state) {
  titleBackdrop(ctx);
  const cup = Boolean(state.cup);
  text(ctx, cup && state.cupComplete ? 'CUP CHAMPION' : 'RACE COMPLETE', 640, 52, 29, '#fff0c9', 'center');
  text(ctx, cup ? 'THE TERRACE CUP • FINAL STANDINGS' : 'FINISH ORDER • BATIK TERRACE GP', 640, 83, 12, '#c3d9cd', 'center');
  decorativePanel(ctx, 260, 108, 762, 303, '#e5b85e');
  drawTableHeader(ctx, 137, cup);
  const rows = cup && state.cupComplete ? state.cupStandings : state.results;
  rows.forEach((result, index) => drawResultRow(ctx, result, index, 166 + index * 29, cup));
  text(ctx, state.cupComplete ? 'ENTER • PLAY AGAIN' : cup ? 'ENTER • NEXT TRACK' : 'ENTER • RACE AGAIN', 640, 446, 14, '#fff0c9', 'center');
}

export function drawPause(ctx) {
  ctx.fillStyle = 'rgba(5,17,24,.6)';
  ctx.fillRect(0, 0, W, H);
  decorativePanel(ctx, 426, 158, 428, 158, '#e8bc64');
  text(ctx, 'PAUSED', 640, 207, 34, '#fff1cf', 'center');
  text(ctx, 'P / ESC  RESUME', 640, 252, 14, '#c5dace', 'center');
  text(ctx, 'R  RESTART     M  MUTE', 640, 282, 12, '#b3c9bd', 'center');
}
