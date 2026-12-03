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
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 4;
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

export function drawPill(ctx, x, y, text, bg, fg, border, fontPx = 12) {
  ctx.font = `700 ${fontPx}px "Pretendard Variable", "Malgun Gothic", sans-serif`;
  const w = ctx.measureText(text).width + 20;
  const h = fontPx + 12;
  drawCard(ctx, x, y, w, h, h / 2, bg, border, 1);
  ctx.fillStyle = fg;
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillText(text, x + 10, y + h / 2 + 0.5);
  return w;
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

export function drawScene_problem(ctx, rect, state, pal) {
  const manual = state.mode === "manual";
  const pad = Math.min(18, rect.w * 0.04);
  const cx = rect.x + pad;
  const cw = rect.w - pad * 2;
  const rows = [
    { label: "소재 발굴 · 키워드 정리", man: "60분", auto: "자동" },
    { label: "사진 EXIF · 얼굴 모자이크", man: "45분", auto: "0분" },
    { label: "초안 작성 · 공정위 점검", man: "95분", auto: "주말" },
    { label: "검수 및 직접 발행", man: "40분", auto: "5~10분" },
  ];
  const headerH = 38;
  const rowGap = 10;
  const rowH = Math.min(48, (rect.h - pad * 2 - headerH - rowGap * 4) / 4);
  const sy = rect.y + (rect.h - (headerH + rows.length * (rowH + rowGap))) / 2;

  drawPill(
    ctx,
    cx,
    sy,
    manual ? "BEFORE · 수동 반복 작업 (주 4시간+)" : "AFTER · 오토파일럿 + 주 5~10분 검수",
    manual ? pal.warnSoft : pal.brandSoft,
    manual ? pal.warnFg : pal.brandFg,
    manual ? pal.warnBorder : pal.brandBorder,
    12,
  );

  rows.forEach((row, i) => {
    const ry = sy + headerH + i * (rowH + rowGap);
    const jitter = manual && !state.reducedMotion ? Math.sin(state.t * 3.5 + i * 1.7) * 2.5 : 0;
    drawCard(ctx, cx + jitter, ry, cw, rowH, 10, pal.cardBg, manual ? pal.warnBorder : pal.cardBorder, 1.2, true);
    const barW = Math.max(24, (cw - 24) * (manual ? 0.72 + (i % 2) * 0.16 : 0.22 + i * 0.05));
    drawCard(ctx, cx + jitter + 12, ry + rowH - 8, barW, 4, 2, manual ? pal.warnFg : pal.brand, null);

    ctx.font = `700 ${cw < 320 ? 12 : 13}px "Pretendard Variable", "Malgun Gothic", sans-serif`;
    ctx.fillStyle = pal.ink;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(row.label, cx + jitter + 14, ry + rowH * 0.36);

    ctx.font = `700 12px ui-monospace, Consolas, monospace`;
    ctx.fillStyle = manual ? pal.warnFg : pal.brandFg;
    ctx.textAlign = "right";
    ctx.fillText(manual ? row.man : row.auto, cx + jitter + cw - 14, ry + rowH * 0.36);
  });
}

export function drawScene_setup(ctx, rect, state, pal) {
  const steps = [
    { tag: "1-LINE", title: "AI 앱 채팅창 한 줄 붙여넣기", sub: "Claude · ChatGPT · Antigravity · Gemini" },
    { tag: "READ-ONLY", title: "내 PC 환경 읽기 전용 점검", sub: "클라우드 동기화 충돌 폴더 자동 회피" },
    { tag: "SAFE DIR", title: "쉬운 한국어 질문 3회 후 세팅", sub: "~/데이터랩툴즈 안전 폴더 생성" },
  ];
  drawStepCards(ctx, rect, state, pal, steps, false);
}

export function drawScene_pipeline(ctx, rect, state, pal) {
  const nodes = [
    { tag: "평일 0~2분", title: "사진 · 영수증 드롭 (또는 트렌드 발굴)", sub: "주말 소재 자동 발굴" },
    { tag: "프라이버시", title: "EXIF 위치정보 제거 · 모자이크", sub: "얼굴 · 차량번호 보호" },
    { tag: "임시저장", title: "공정위 표기 교차검증 후 저장", sub: "자동 공개 영구 차단" },
  ];
  drawStepCards(ctx, rect, state, pal, nodes, true);
}

function drawStepCards(ctx, rect, state, pal, items, showPulse) {
  const pad = Math.min(18, rect.w * 0.04);
  const cw = rect.w - pad * 2;
  const cardH = Math.min(68, (rect.h - pad * 2 - 40) / 3);
  const gap = 18;
  const sy = rect.y + (rect.h - (items.length * cardH + (items.length - 1) * gap)) / 2;
  const sx = rect.x + pad;

  items.forEach((item, idx) => {
    const cy = sy + idx * (cardH + gap);
    const active = state.reducedMotion || Math.floor(state.t * 1.1) % 3 === idx;
    drawCard(ctx, sx, cy, cw, cardH, 12, pal.cardBg, active ? pal.brand : pal.cardBorder, active ? 1.8 : 1.1, true);
    drawPill(ctx, sx + 14, cy + 12, item.tag, active ? pal.brandSoft : pal.surfaceMuted, active ? pal.brandFg : pal.muted, active ? pal.brandBorder : pal.cardBorder, 10.5);
    ctx.font = `700 ${cw < 320 ? 12.5 : 13.5}px "Pretendard Variable", "Malgun Gothic", sans-serif`;
    ctx.fillStyle = pal.ink;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(item.title, sx + 14, cy + cardH - 18);

    if (cw > 340) {
      ctx.font = `600 11.5px "Pretendard Variable", "Malgun Gothic", sans-serif`;
      ctx.fillStyle = showPulse ? pal.brandFg : pal.muted;
      ctx.textAlign = "right";
      ctx.fillText(item.sub, sx + cw - 14, cy + 23);
    }

    if (idx < items.length - 1) {
      const mx = sx + cw * 0.5;
      ctx.strokeStyle = pal.brand;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(mx, cy + cardH + 2);
      ctx.lineTo(mx, cy + cardH + gap - 2);
      ctx.stroke();
      if (showPulse) {
        const px = mx + (state.reducedMotion ? 0 : Math.sin(state.t * 4 - idx) * 3);
        ctx.beginPath();
        ctx.arc(px, cy + cardH + gap * 0.5, 3.5, 0, Math.PI * 2);
        ctx.fillStyle = pal.brand;
        ctx.fill();
      }
    }
  });
}

export function drawScene_firewall(ctx, rect, state, pal) {
  const cx = rect.x + rect.w * 0.5;
  const cy = rect.y + rect.h * 0.5;
  const r = Math.min(rect.w, rect.h) * 0.23;

  ctx.save();
  ctx.setLineDash([6, 6]);
  ctx.strokeStyle = pal.brandBorder;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.48, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = pal.grid;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.78, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  ctx.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const a = (Math.PI / 3) * i - Math.PI / 2;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = pal.brandSoft;
  ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = pal.brand;
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `800 ${r < 54 ? 13 : 15}px "Pretendard Variable", "Malgun Gothic", sans-serif`;
  ctx.fillStyle = pal.brandFg;
  ctx.fillText("영구 차단", cx, cy - 8);
  ctx.font = `700 11px ui-monospace, Consolas, monospace`;
  ctx.fillText("DEFAULT PAUSED", cx, cy + 12);

  const threats = ["자동 발행", "예약 발행", "글 삭제", "댓글·공감", "광고 집행", "쿠키 저장"];
  threats.forEach((label, i) => {
    const a = (Math.PI * 2 * i) / threats.length - Math.PI / 2;
    const dist = r * 1.92 + (state.reducedMotion ? 0 : Math.sin(state.t * 2.5 + i) * 3);
    const tx = cx + Math.cos(a) * Math.min(dist, rect.w * 0.4);
    const ty = cy + Math.sin(a) * Math.min(dist, rect.h * 0.4);
    drawCard(ctx, tx - 40, ty - 13, 80, 26, 13, pal.warnSoft, pal.warnBorder, 1.1, true);
    ctx.strokeStyle = pal.warnFg;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(tx - 31, ty - 3.5);
    ctx.lineTo(tx - 24, ty + 3.5);
    ctx.moveTo(tx - 24, ty - 3.5);
    ctx.lineTo(tx - 31, ty + 3.5);
    ctx.stroke();
    ctx.font = `700 11px "Pretendard Variable", "Malgun Gothic", sans-serif`;
    ctx.fillStyle = pal.warnFg;
    ctx.textAlign = "left";
    ctx.fillText(label, tx - 19, ty + 0.5);
  });
}
