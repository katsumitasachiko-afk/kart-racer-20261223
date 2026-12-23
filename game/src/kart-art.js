const TAU = Math.PI * 2;
const DEFAULT_BODY = '#ed644b';
const DEFAULT_SUIT = '#328f9a';
const DEFAULT_HELMET = '#e25442';
const DEFAULT_SCARF = '#f0c95c';

function tracePolygon(ctx, points) {
  ctx.beginPath();
  points.forEach(([x, y], index) => {
    if (index === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  });
  ctx.closePath();
}

function polygon(ctx, points, fill, stroke = null, width = 1) {
  tracePolygon(ctx, points);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.stroke();
  }
}

function ellipse(ctx, x, y, rx, ry, fill, stroke = null, width = 1) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.stroke();
  }
}

function roundedRect(ctx, x, y, width, height, radius, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fill();
}

function wheelTread(ctx, width, height) {
  ctx.strokeStyle = '#657175';
  ctx.lineWidth = 1.7;
  for (let y = -height * 0.35; y <= height * 0.35; y += height * 0.28) {
    ctx.beginPath();
    ctx.moveTo(-width * 0.28, y);
    ctx.lineTo(width * 0.28, y + height * 0.08);
    ctx.stroke();
  }
}

function wheel(ctx, x, y, steer, rear = false) {
  const width = rear ? 17 : 15;
  const height = rear ? 31 : 27;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(steer * (rear ? 0.48 : 0.31));
  roundedRect(ctx, -width / 2, -height / 2, width, height, 4, '#111920');
  wheelTread(ctx, width, height);
  roundedRect(ctx, -3, -height * 0.29, 6, height * 0.58, 2, '#aebdb7');
  ctx.fillStyle = '#34484b';
  ctx.fillRect(-1, -height * 0.18, 2, height * 0.36);
  ctx.restore();
}

function drawAxleHighlights(ctx, steer) {
  ctx.strokeStyle = '#536467';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-29, -11);
  ctx.lineTo(-10 + steer * 2, -9);
  ctx.moveTo(29, -11);
  ctx.lineTo(10 + steer * 2, -9);
  ctx.stroke();
}

function drawChassis(ctx) {
  polygon(ctx, [
    [-43, 8], [-39, -13], [-30, -24], [-17, -28],
    [19, -28], [35, -19], [43, 1], [40, 17],
    [30, 27], [-31, 27], [-41, 20],
  ], '#17272e');
  polygon(ctx, [
    [-37, 6], [-33, -13], [-25, -20], [-14, -23],
    [16, -23], [30, -15], [36, 2], [33, 14],
    [25, 20], [-27, 20], [-34, 15],
  ], '#2b383d');
  ctx.strokeStyle = '#84918b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-32, 15);
  ctx.lineTo(31, 15);
  ctx.stroke();
}

function drawBody(ctx, colour) {
  const outline = [
    [-42, 7], [-37, -18], [-29, -29], [-18, -34],
    [18, -34], [31, -27], [39, -15], [44, 8],
    [35, 24], [24, 28], [-30, 26], [-39, 19],
  ];
  polygon(ctx, outline, '#17272e');
  polygon(ctx, [
    [-37, 5], [-33, -16], [-26, -25], [-17, -29],
    [16, -29], [27, -23], [34, -13], [39, 6],
    [31, 18], [22, 21], [-28, 20], [-34, 15],
  ], colour);
  polygon(ctx, [
    [-31, -17], [-22, -25], [-13, -27], [8, -27],
    [20, -24], [29, -16], [2, -13],
  ], 'rgba(255,255,255,.19)');
  polygon(ctx, [
    [-34, 8], [-25, 14], [-17, 16], [18, 16],
    [29, 12], [35, 6], [32, 18], [23, 22], [-28, 20],
  ], '#24363b');
  drawFrontLights(ctx);
  drawTailLights(ctx);
}

function drawFrontLights(ctx) {
  ctx.fillStyle = '#ffe7a1';
  ctx.fillRect(-30, 2, 10, 4);
  ctx.fillRect(20, 2, 10, 4);
  ctx.fillStyle = '#fff5cc';
  ctx.fillRect(-29, 2, 4, 2);
  ctx.fillRect(21, 2, 4, 2);
}

function drawTailLights(ctx) {
  ctx.fillStyle = '#bb453b';
  ctx.fillRect(-35, 10, 8, 5);
  ctx.fillRect(27, 10, 8, 5);
  ctx.fillStyle = '#fa8d65';
  ctx.fillRect(-34, 11, 4, 2);
  ctx.fillRect(29, 11, 4, 2);
}

function drawBatikStripe(ctx) {
  ctx.save();
  ctx.strokeStyle = '#f3d77b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-29, -19);
  ctx.quadraticCurveTo(0, -11, 29, -19);
  ctx.stroke();
  ctx.strokeStyle = '#183c3c';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let x = -25; x <= 25; x += 10) {
    ctx.moveTo(x, -18);
    ctx.lineTo(x + 5, -14);
    ctx.lineTo(x + 10, -18);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,235,174,.7)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-22, -22);
  ctx.quadraticCurveTo(0, -15, 22, -22);
  ctx.stroke();
  ctx.restore();
}

function drawSeat(ctx) {
  roundedRect(ctx, -18, -38, 36, 37, 7, '#14242b');
  roundedRect(ctx, -13, -32, 26, 26, 5, '#98644b');
  roundedRect(ctx, -10, -29, 20, 4, 2, '#e7c779');
  ctx.fillStyle = '#594137';
  ctx.fillRect(-9, -17, 18, 5);
}

function drawSeatBelt(ctx) {
  ctx.strokeStyle = '#e7cb82';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-11, -30);
  ctx.lineTo(10, -11);
  ctx.moveTo(11, -30);
  ctx.lineTo(-10, -11);
  ctx.stroke();
  roundedRect(ctx, -3, -23, 6, 7, 1, '#263a3c');
}

function drawDriverTorso(ctx, opts) {
  const suit = opts.suit ?? DEFAULT_SUIT;
  polygon(ctx, [
    [-16, -38], [-23, -15], [-18, -8], [-8, -10],
    [0, -19], [9, -10], [19, -8], [24, -15], [15, -39],
  ], '#24353b');
  polygon(ctx, [
    [-13, -37], [-18, -15], [-12, -12], [0, -20],
    [12, -12], [18, -15], [13, -37],
  ], suit);
  ctx.strokeStyle = '#20363d';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-12, -31);
  ctx.lineTo(-23, -19);
  ctx.lineTo(-28, -11);
  ctx.moveTo(12, -31);
  ctx.lineTo(23, -19);
  ctx.lineTo(28, -11);
  ctx.stroke();
  ctx.strokeStyle = suit;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-12, -30);
  ctx.lineTo(-23, -19);
  ctx.lineTo(-28, -11);
  ctx.moveTo(12, -30);
  ctx.lineTo(23, -19);
  ctx.lineTo(28, -11);
  ctx.stroke();
  ellipse(ctx, -28, -11, 4, 4, '#f4dfbd', '#273b40', 1);
  ellipse(ctx, 28, -11, 4, 4, '#f4dfbd', '#273b40', 1);
}

function drawHelmet(ctx, opts) {
  const helmet = opts.helmet ?? DEFAULT_HELMET;
  ellipse(ctx, 0, -48, 18, 17, '#17252b');
  ellipse(ctx, 0, -49, 16, 15, helmet, '#16252b', 2.5);
  polygon(ctx, [[-12, -51], [-8, -61], [6, -62], [13, -54], [1, -53]], 'rgba(255,255,255,.26)');
  ellipse(ctx, 0, -39, 7, 6, '#c98f69', '#754f41', 1);
  roundedRect(ctx, -13, -49, 27, 7, 4, '#182b33');
  ctx.fillStyle = 'rgba(154,228,234,.45)';
  ctx.fillRect(-8, -48, 16, 2.5);
  ctx.fillStyle = '#f1d4a0';
  ctx.fillRect(-5, -37, 2, 1.5);
  ctx.fillRect(3, -37, 2, 1.5);
  ctx.strokeStyle = '#e8d38b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, -49, 14, Math.PI * 1.12, Math.PI * 1.86);
  ctx.stroke();
}

function drawScarf(ctx, opts) {
  const scarf = opts.scarf ?? DEFAULT_SCARF;
  polygon(ctx, [[-10, -42], [7, -43], [18, -30], [12, -25], [-8, -32]], scarf);
  polygon(ctx, [[5, -34], [20, -30], [25, -17], [18, -16], [8, -26]], scarf);
  ctx.strokeStyle = '#fff0b1';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-4, -38);
  ctx.lineTo(7, -33);
  ctx.lineTo(3, -29);
  ctx.moveTo(11, -28);
  ctx.lineTo(18, -23);
  ctx.stroke();
  ctx.fillStyle = '#283f40';
  for (let i = 0; i < 3; i++) {
    ctx.fillRect(-4 + i * 5, -37 + i, 2, 2);
  }
}

function drawNumber(ctx, number) {
  ellipse(ctx, 0, 5, 12, 12, '#f8edcd', '#273a3e', 2);
  ellipse(ctx, 0, 5, 8, 8, '#fff7df');
  ctx.fillStyle = '#26383d';
  ctx.font = 'bold 10px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(number ?? 8), 0, 5);
}

function drawExhaust(ctx, boost) {
  roundedRect(ctx, -8, 18, 16, 9, 3, '#aab7ad');
  roundedRect(ctx, -5, 21, 10, 4, 2, '#20292d');
  if (!boost) return;
  ctx.save();
  ctx.globalAlpha = 0.94;
  polygon(ctx, [[-5, 25], [0, 25], [3, 42], [-2, 34]], '#ff6b36');
  polygon(ctx, [[1, 25], [6, 25], [9, 38], [4, 32]], '#ffe172');
  polygon(ctx, [[-3, 26], [0, 26], [1, 34], [-1, 31]], '#fff5c0');
  ctx.restore();
}

function drawDriver(ctx, opts) {
  ellipse(ctx, 0, -34, 15, 10, '#202d35');
  drawDriverTorso(ctx, opts);
  drawSeatBelt(ctx);
  drawHelmet(ctx, opts);
  drawScarf(ctx, opts);
}

function drawMirror(ctx, side) {
  const x = side * 31;
  ctx.strokeStyle = '#17272e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(side * 26, -17);
  ctx.lineTo(x, -24);
  ctx.stroke();
  ellipse(ctx, x, -26, 5, 4, '#d8c482', '#17272e', 2);
  ellipse(ctx, x - side, -27, 2, 1, '#d9edf0');
}

function drawSideMarkings(ctx) {
  ctx.fillStyle = '#f8d98a';
  ctx.fillRect(-31, 3, 12, 4);
  ctx.fillRect(19, 3, 12, 4);
  ctx.fillStyle = '#fff0bc';
  ctx.fillRect(-28, 4, 5, 2);
  ctx.fillRect(22, 4, 5, 2);
  ctx.strokeStyle = 'rgba(255,245,205,.58)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-33, 8);
  ctx.lineTo(-28, 12);
  ctx.moveTo(33, 8);
  ctx.lineTo(28, 12);
  ctx.stroke();
}

function drawDriverPatches(ctx) {
  ctx.fillStyle = '#d6bc79';
  ctx.fillRect(-10, -26, 5, 7);
  ctx.fillRect(5, -26, 5, 7);
  ctx.fillStyle = '#385352';
  ctx.fillRect(-9, -25, 3, 5);
  ctx.fillRect(6, -25, 3, 5);
}

function drawRearPanel(ctx) {
  polygon(ctx, [[-28, 16], [-21, 21], [21, 21], [28, 16], [23, 25], [-24, 25]], '#18272c');
  ctx.strokeStyle = '#6b7771';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-20, 20);
  ctx.lineTo(20, 20);
  ctx.stroke();
}

export function drawKart(ctx, x, y, scale, colour, opts = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((opts.angle ?? 0) * 0.24);
  ctx.scale(scale, scale);
  ellipse(ctx, 2, 26, 53, 14, 'rgba(5,17,20,.34)');
  ellipse(ctx, -2, 27, 38, 7, 'rgba(5,17,20,.18)');
  wheel(ctx, -34, 12, opts.steer ?? 0, true);
  wheel(ctx, 35, 12, opts.steer ?? 0, true);
  wheel(ctx, -30, -13, (opts.steer ?? 0) * 0.55);
  wheel(ctx, 30, -13, (opts.steer ?? 0) * 0.55);
  drawAxleHighlights(ctx, opts.steer ?? 0);
  drawChassis(ctx);
  drawBody(ctx, colour ?? DEFAULT_BODY);
  drawSeat(ctx);
  drawDriver(ctx, {
    ...opts,
    suit: opts.suit ?? colour ?? DEFAULT_SUIT,
  });
  drawDriverPatches(ctx);
  drawMirror(ctx, -1);
  drawMirror(ctx, 1);
  drawBatikStripe(ctx);
  drawRearPanel(ctx);
  drawSideMarkings(ctx);
  drawNumber(ctx, opts.number);
  drawExhaust(ctx, opts.boost);
  if (opts.shield) {
    drawShield(ctx);
  }
  ctx.restore();
}

export function kart(ctx, x, y, scale, colour, angle = 0, player = false) {
  return drawKart(ctx, x, y, scale, colour, {
    angle,
    steer: angle,
    number: player ? 8 : 'GP',
  });
}

export function drawShield(ctx, alpha = 0.88) {
  ctx.save();
  ctx.strokeStyle = `rgba(121,226,255,${alpha})`;
  ctx.lineWidth = 4;
  ctx.fillStyle = 'rgba(94,205,255,.12)';
  ctx.beginPath();
  ctx.ellipse(0, -9, 59, 52, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(235,255,255,.68)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(-16, -39, 15, 3.5, 5.2);
  ctx.stroke();
  ctx.restore();
}

export function drawDriftSmoke(ctx, x, y, amount = 1, seed = 0) {
  ctx.save();
  for (let index = 0; index < 11; index++) {
    const phase = seed + index * 1.82;
    const radius = 9 + (index % 4) * 2.4;
    const px = x + Math.sin(phase) * amount * 38 + index * 5;
    const py = y + (index % 4) * 10;
    const opacity = 0.4 + (index % 3) * 0.08;
    const shade = index % 2 ? '224,247,237' : '255,255,255';
    ellipse(ctx, px, py, radius, radius * 0.72, `rgba(${shade},${opacity})`);
  }
  ctx.restore();
}

export function drawDriftSparks(ctx, x, y, amount = 1, colour = '#f6b544', seed = 0) {
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (let index = 0; index < 10; index++) {
    const angle = seed + index * Math.PI / 4;
    const length = 13 + amount * (index % 4) * 7;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(angle) * 8, y + Math.sin(angle) * 5);
    ctx.lineTo(x + Math.cos(angle) * length, y + Math.sin(angle) * length * 0.7);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawItemBox(ctx, x, y, size = 36, phase = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(phase) * 0.08);
  ctx.shadowColor = '#ffe778';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#f1c946';
  ctx.beginPath();
  ctx.roundRect(-size / 2, -size / 2, size, size, 5);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#fff3b5';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(130,85,35,.55)';
  ctx.lineWidth = 1;
  ctx.strokeRect(-size * 0.32, -size * 0.32, size * 0.64, size * 0.64);
  ctx.fillStyle = '#6e4734';
  ctx.font = `bold ${Math.round(size * 0.55)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('✿', 0, 1);
  ctx.restore();
}

export function drawDurian(ctx, x, y, size = 22, phase = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(phase);
  ctx.fillStyle = '#9eaa4e';
  ctx.strokeStyle = '#455338';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let index = 0; index < 12; index++) {
    const angle = index * TAU / 12;
    const radius = index % 2 ? size * 0.38 : size * 0.62;
    const px = Math.cos(angle) * radius;
    const py = Math.sin(angle) * radius;
    if (index === 0) {
      ctx.moveTo(px, py);
    } else {
      ctx.lineTo(px, py);
    }
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ellipse(ctx, 0, 0, size * 0.3, size * 0.28, '#c7d66b', '#52633a', 1);
  ctx.fillStyle = '#5c643c';
  ctx.fillRect(-2, -3, 4, 6);
  ctx.restore();
}
