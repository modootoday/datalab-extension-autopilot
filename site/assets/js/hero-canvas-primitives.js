export function roundRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export function drawCard(ctx, x, y, w, h, r, fill, stroke, lineWidth = 1.2, shadow = false) {
  ctx.save();
  if (shadow) {
    ctx.shadowColor = "rgba(15, 23, 42, 0.08)";
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 3;
  }
  roundRect(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
  if (stroke) {
    ctx.lineWidth = lineWidth;
    ctx.strokeStyle = stroke;
    roundRect(ctx, x, y, w, h, r);
    ctx.stroke();
  }
}

export function fitText(ctx, text, maxW, fontStyle, startPx, minPx = 9.5) {
  let px = startPx;
  while (px > minPx) {
    ctx.font = `${fontStyle} ${px}px "Pretendard Variable", "Malgun Gothic", sans-serif`;
    if (ctx.measureText(text).width <= maxW) return px;
    px -= 0.5;
  }
  ctx.font = `${fontStyle} ${minPx}px "Pretendard Variable", "Malgun Gothic", sans-serif`;
  return minPx;
}

export function drawPill(ctx, x, y, text, bg, fg, border, fontPx = 12, maxW = Infinity) {
  const px = fitText(ctx, text, Math.max(40, maxW - 18), "700", fontPx, 9.5);
  const w = Math.min(maxW, ctx.measureText(text).width + 18);
  const h = px + 11;
  drawCard(ctx, x, y, w, h, h / 2, bg, border, 1);
  ctx.fillStyle = fg;
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillText(text, x + 9, y + h / 2 + 0.5, Math.max(20, w - 18));
  return { w, h };
}

export function drawCrossIcon(ctx, cx, cy, size, color) {
  const half = size / 2;
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(cx - half, cy - half);
  ctx.lineTo(cx + half, cy + half);
  ctx.moveTo(cx + half, cy - half);
  ctx.lineTo(cx - half, cy + half);
  ctx.stroke();
}

export function drawBackdropGrid(ctx, w, h, t, pal, reduced) {
  ctx.fillStyle = pal.canvasBg;
  ctx.fillRect(0, 0, w, h);

  const glow = ctx.createRadialGradient(w * 0.72, h * 0.42, 10, w * 0.72, h * 0.42, Math.max(w, h) * 0.58);
  glow.addColorStop(0, pal.glowA);
  glow.addColorStop(0.55, pal.glowB);
  glow.addColorStop(1, "transparent");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = pal.grid;
  ctx.lineWidth = 1;
  const step = w < 640 ? 28 : 36;
  const shift = reduced ? 0 : (t * 8) % step;
  ctx.beginPath();
  for (let gx = (shift % step) - step; gx < w; gx += step) {
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, h);
  }
  for (let gy = 0; gy < h; gy += step) {
    ctx.moveTo(0, gy);
    ctx.lineTo(w, gy);
  }
  ctx.stroke();
}
