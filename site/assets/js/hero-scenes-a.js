import { drawCard, drawCrossIcon, drawPill, fitText } from "./hero-canvas-primitives.js";

export function drawScene_problem(ctx, rect, state, pal) {
  const manual = state.mode === "manual";
  const compact = rect.w < 380 || rect.h < 245;
  const pad = compact ? 8 : 16;
  const cx = rect.x + pad;
  const cw = rect.w - pad * 2;
  const rows = [
    { label: "소재 발굴 · 키워드 정리", man: "60분", auto: "자동" },
    { label: "사진 EXIF · 초상권 보호", man: "45분", auto: "0분" },
    { label: "초안 작성 · 공정위 점검", man: "95분", auto: "주말" },
    { label: "검수 및 직접 발행", man: "40분", auto: "5~10분" },
  ];
  const headerH = compact ? 29 : 36;
  const rowGap = compact ? 6 : 10;
  const rowH = Math.min(48, Math.floor((rect.h - pad * 2 - headerH - rowGap * 3) / rows.length));
  const totalH = headerH + rows.length * rowH + (rows.length - 1) * rowGap;
  const sy = rect.y + Math.max(pad, Math.floor((rect.h - totalH) / 2));

  drawPill(
    ctx,
    cx,
    sy,
    manual ? "BEFORE · 수동 반복 작업 (주 4시간+)" : "AFTER · 오토파일럿 + 주 5~10분 검수",
    manual ? pal.warnSoft : pal.brandSoft,
    manual ? pal.warnFg : pal.brandFg,
    manual ? pal.warnBorder : pal.brandBorder,
    compact ? 11 : 12,
    cw,
  );

  rows.forEach((row, i) => {
    const ry = sy + headerH + i * (rowH + rowGap);
    const jitter = manual && !state.reducedMotion ? Math.sin(state.t * 3.5 + i * 1.7) * 2.2 : 0;
    drawCard(ctx, cx + jitter, ry, cw, rowH, 9, pal.cardBg, manual ? pal.warnBorder : pal.cardBorder, 1.2, true);
    const barW = Math.max(24, (cw - 24) * (manual ? 0.72 + (i % 2) * 0.16 : 0.22 + i * 0.05));
    drawCard(ctx, cx + jitter + 11, ry + rowH - 7, barW, 3.5, 2, manual ? pal.warnFg : pal.brand, null);

    fitText(ctx, row.label, cw - 86, "700", compact ? 12 : 13, 10);
    ctx.fillStyle = pal.ink;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(row.label, cx + jitter + 12, ry + rowH * 0.38);

    ctx.font = `700 ${compact ? 11 : 12}px ui-monospace, Consolas, monospace`;
    ctx.fillStyle = manual ? pal.warnFg : pal.brandFg;
    ctx.textAlign = "right";
    ctx.fillText(manual ? row.man : row.auto, cx + jitter + cw - 12, ry + rowH * 0.38);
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
    { tag: "평일 2분", title: "사진 · 영수증 드롭 (또는 자동 발굴)", sub: "주말 소재 자동 발굴" },
    { tag: "프라이버시", title: "EXIF 제거 · 2단계 초상권 보호", sub: "위치정보 · 얼굴 보호" },
    { tag: "임시저장", title: "공정위 표기 교차검증 후 저장", sub: "자동 공개 영구 차단" },
  ];
  drawStepCards(ctx, rect, state, pal, nodes, true);
}

function drawStepCards(ctx, rect, state, pal, items, showPulse) {
  const compact = rect.w < 380 || rect.h < 245;
  const pad = compact ? 8 : 16;
  const cw = rect.w - pad * 2;
  const gap = compact ? 12 : 18;
  const cardH = Math.min(compact ? 52 : 68, Math.floor((rect.h - pad * 2 - gap * 2) / 3));
  const totalH = items.length * cardH + (items.length - 1) * gap;
  const sy = rect.y + Math.max(pad, Math.floor((rect.h - totalH) / 2));
  const sx = rect.x + pad;

  items.forEach((item, idx) => {
    const cy = sy + idx * (cardH + gap);
    const active = state.reducedMotion || Math.floor(state.t * 1.1) % 3 === idx;
    drawCard(ctx, sx, cy, cw, cardH, 11, pal.cardBg, active ? pal.brand : pal.cardBorder, active ? 1.7 : 1.1, true);

    if (compact) {
      const pill = drawPill(
        ctx,
        sx + 10,
        cy + (cardH - 21) / 2,
        item.tag,
        active ? pal.brandSoft : pal.surfaceMuted,
        active ? pal.brandFg : pal.muted,
        active ? pal.brandBorder : pal.cardBorder,
        10,
        92,
      );
      const tx = sx + 10 + pill.w + 9;
      fitText(ctx, item.title, cw - (tx - sx) - 10, "700", 12.5, 10);
      ctx.fillStyle = pal.ink;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(item.title, tx, cy + cardH / 2 + 0.5);
    } else {
      drawPill(ctx, sx + 14, cy + 12, item.tag, active ? pal.brandSoft : pal.surfaceMuted, active ? pal.brandFg : pal.muted, active ? pal.brandBorder : pal.cardBorder, 10.5);
      fitText(ctx, item.title, cw - 150, "700", 13.5, 11);
      ctx.fillStyle = pal.ink;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(item.title, sx + 14, cy + cardH - 18);

      ctx.font = `600 11.5px "Pretendard Variable", "Malgun Gothic", sans-serif`;
      ctx.fillStyle = showPulse ? pal.brandFg : pal.muted;
      ctx.textAlign = "right";
      ctx.fillText(item.sub, sx + cw - 14, cy + 23);
    }

    if (idx < items.length - 1) {
      const mx = sx + cw * 0.5;
      ctx.strokeStyle = pal.brand;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(mx, cy + cardH + 2);
      ctx.lineTo(mx, cy + cardH + gap - 2);
      ctx.stroke();
      if (showPulse) {
        const px = mx + (state.reducedMotion ? 0 : Math.sin(state.t * 4 - idx) * 3);
        ctx.beginPath();
        ctx.arc(px, cy + cardH + gap * 0.5, 3, 0, Math.PI * 2);
        ctx.fillStyle = pal.brand;
        ctx.fill();
      }
    }
  });
}

export function drawScene_firewall(ctx, rect, state, pal) {
  const threats = ["자동 발행", "예약 발행", "글 삭제", "댓글·공감", "광고 집행", "쿠키 저장"];
  const compact = rect.w < 380 || rect.h < 250;

  if (compact) {
    const pad = 10;
    const cw = rect.w - pad * 2;
    const sx = rect.x + pad;
    const bannerH = 44;
    const gap = 8;
    const pillH = 30;
    const totalH = bannerH + 14 + pillH * 3 + gap * 2;
    const sy = rect.y + Math.max(8, Math.floor((rect.h - totalH) / 2));

    drawCard(ctx, sx, sy, cw, bannerH, 12, pal.brandSoft, pal.brand, 1.8, true);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    fitText(ctx, "영구 차단 방화벽 · DEFAULT PAUSED", cw - 24, "800", 13, 10.5);
    ctx.fillStyle = pal.brandFg;
    ctx.fillText("영구 차단 방화벽 · DEFAULT PAUSED", sx + cw / 2, sy + bannerH / 2 + 0.5);

    const colW = (cw - gap) / 2;
    threats.forEach((label, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const px = sx + col * (colW + gap);
      const py = sy + bannerH + 14 + row * (pillH + gap);
      drawCard(ctx, px, py, colW, pillH, 15, pal.warnSoft, pal.warnBorder, 1.1, true);
      drawCrossIcon(ctx, px + 16, py + pillH / 2, 7, pal.warnFg);
      fitText(ctx, label, colW - 34, "700", 11.5, 9.5);
      ctx.fillStyle = pal.warnFg;
      ctx.textAlign = "left";
      ctx.fillText(label, px + 26, py + pillH / 2 + 0.5);
    });
    return;
  }

  const cx = rect.x + rect.w * 0.5;
  const cy = rect.y + rect.h * 0.5;
  const r = Math.min(rect.w * 0.16, rect.h * 0.24, 68);
  ctx.save();
  ctx.setLineDash([6, 6]);
  ctx.strokeStyle = pal.brandBorder;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.44, 0, Math.PI * 2);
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
  ctx.font = `800 15px "Pretendard Variable", "Malgun Gothic", sans-serif`;
  ctx.fillStyle = pal.brandFg;
  ctx.fillText("영구 차단", cx, cy - 8);
  ctx.font = `700 11px ui-monospace, Consolas, monospace`;
  ctx.fillText("DEFAULT PAUSED", cx, cy + 12);

  const rx = Math.min(rect.w * 0.37, 178);
  const ry = Math.min(rect.h * 0.38, 120);
  threats.forEach((label, i) => {
    const a = (Math.PI * 2 * i) / threats.length - Math.PI / 2;
    const wave = state.reducedMotion ? 0 : Math.sin(state.t * 2.5 + i) * 3;
    const tx = cx + Math.cos(a) * (rx + wave);
    const ty = cy + Math.sin(a) * (ry + wave);
    const pw = 88;
    drawCard(ctx, tx - pw / 2, ty - 14, pw, 28, 14, pal.warnSoft, pal.warnBorder, 1.1, true);
    drawCrossIcon(ctx, tx - pw / 2 + 15, ty, 6.5, pal.warnFg);
    ctx.font = `700 11.5px "Pretendard Variable", "Malgun Gothic", sans-serif`;
    ctx.fillStyle = pal.warnFg;
    ctx.textAlign = "left";
    ctx.fillText(label, tx - pw / 2 + 24, ty + 0.5);
  });
}
