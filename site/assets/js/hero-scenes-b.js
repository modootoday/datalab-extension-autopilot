import {
  drawBackdropGrid,
  drawCard,
  drawPill,
  drawScene_firewall,
  drawScene_pipeline,
  drawScene_problem,
  drawScene_setup,
} from "./hero-scenes-a.js";

export function drawScene_board(ctx, rect, state, pal) {
  const pad = Math.min(18, rect.w * 0.04);
  const bx = rect.x + pad;
  const bw = rect.w - pad * 2;
  const bh = Math.min(248, rect.h - pad * 2);
  const by = rect.y + (rect.h - bh) / 2;

  drawCard(ctx, bx, by, bw, bh, 14, pal.cardBg, pal.cardBorder, 1.4, true);
  drawCard(ctx, bx, by, bw, 36, 14, pal.surfaceMuted, pal.cardBorder, 1);

  const dots = ["#f43f5e", "#f59e0b", "#03c75a"];
  dots.forEach((col, i) => {
    ctx.beginPath();
    ctx.arc(bx + 16 + i * 13, by + 18, 4, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
  });

  ctx.font = `700 12px ui-monospace, Consolas, monospace`;
  ctx.fillStyle = pal.ink;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText("127.0.0.1 · 5-Tab Local Board", bx + 60, by + 18);

  const tabs = ["오늘 초안", "사진검수", "공정위", "성과", "설정"];
  const tw = (bw - 28 - 4 * 6) / tabs.length;
  const activeTab = state.reducedMotion ? 0 : Math.floor(state.t * 0.8) % tabs.length;
  tabs.forEach((tab, i) => {
    const tx = bx + 14 + i * (tw + 6);
    const ty = by + 48;
    const isOn = i === activeTab;
    drawCard(ctx, tx, ty, tw, 28, 7, isOn ? pal.brandSoft : pal.surfaceMuted, isOn ? pal.brand : pal.cardBorder, 1.1);
    ctx.font = `700 ${bw < 340 ? 10 : 11}px "Pretendard Variable", "Malgun Gothic", sans-serif`;
    ctx.fillStyle = isOn ? pal.brandFg : pal.muted;
    ctx.textAlign = "center";
    ctx.fillText(tab, tx + tw / 2, ty + 14.5);
  });

  drawCard(ctx, bx + 14, by + 90, bw - 28, bh - 142, 10, pal.surfaceMuted, pal.cardBorder, 1);
  ctx.textAlign = "left";
  ctx.font = `700 13px "Pretendard Variable", "Malgun Gothic", sans-serif`;
  ctx.fillStyle = pal.ink;
  ctx.fillText("오프라인 Excel(.xlsx) · Word(.docx) 모드 지원", bx + 28, by + 114);
  ctx.font = `500 12px "Pretendard Variable", "Malgun Gothic", sans-serif`;
  ctx.fillStyle = pal.muted;
  ctx.fillText("주 5~10분 검수 후 임시저장함에서 직접 발행", bx + 28, by + 138);

  const dotsY = by + bh - 26;
  const slotX = [0.16, 0.38, 0.67, 0.86];
  ctx.strokeStyle = pal.brandBorder;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(bx + 24, dotsY);
  ctx.lineTo(bx + bw - 24, dotsY);
  ctx.stroke();
  slotX.forEach((ratio) => {
    ctx.beginPath();
    ctx.arc(bx + bw * ratio, dotsY, 5, 0, Math.PI * 2);
    ctx.fillStyle = pal.brand;
    ctx.fill();
  });
}

export function drawScene_cost(ctx, rect, state, pal) {
  const pad = Math.min(18, rect.w * 0.04);
  const cw = rect.w - pad * 2;
  const halfH = Math.min(108, (rect.h - pad * 2 - 16) / 2);
  const sx = rect.x + pad;
  const sy = rect.y + (rect.h - (halfH * 2 + 16)) / 2;
  const highlightAuto = state.mode === "autopilot";

  drawCard(ctx, sx, sy, cw, halfH, 14, pal.cardBg, pal.brand, 1.8, true);
  drawPill(ctx, sx + 14, sy + 14, "100% 무료 (MIT)", pal.brandSoft, pal.brandFg, pal.brandBorder, 11.5);
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.font = `800 16px "Pretendard Variable", "Malgun Gothic", sans-serif`;
  ctx.fillStyle = pal.ink;
  ctx.fillText("0원 · 로컬 5탭 보드 + Excel/Word", sx + 14, sy + halfH - 26);

  const y2 = sy + halfH + 16;
  drawCard(ctx, sx, y2, cw, halfH, 14, pal.cardBg, highlightAuto ? pal.accentBorder : pal.cardBorder, 1.4, true);
  drawPill(ctx, sx + 14, y2 + 14, "선택 이용권 · 필요할 때만", pal.accentSoft, pal.accentFg, pal.accentBorder, 11.5);
  ctx.font = `800 16px "Pretendard Variable", "Malgun Gothic", sans-serif`;
  ctx.fillStyle = pal.ink;
  ctx.fillText("월 3,300원~ · 승인 팝업 없는 주말 무인 실행", sx + 14, y2 + halfH - 26);
}

export function drawScene_quickstart(ctx, rect, state, pal, logos) {
  const cx = rect.x + rect.w * 0.5;
  const cy = rect.y + rect.h * 0.5;
  const orbitR = Math.min(rect.w, rect.h) * 0.34;
  const apps = ["Claude", "ChatGPT", "Antigravity", "Gemini", "Cursor"];

  ctx.beginPath();
  ctx.arc(cx, cy, orbitR, 0, Math.PI * 2);
  ctx.strokeStyle = pal.brandBorder;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  apps.forEach((name, i) => {
    const baseAngle = (Math.PI * 2 * i) / apps.length - Math.PI / 2;
    const angle = baseAngle + (state.reducedMotion ? 0 : state.t * 0.25);
    const nx = cx + Math.cos(angle) * orbitR;
    const ny = cy + Math.sin(angle) * orbitR;
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(nx, ny);
    ctx.stroke();
    const pw = name.length * 7.5 + 20;
    drawCard(ctx, nx - pw / 2, ny - 13, pw, 26, 13, pal.cardBg, pal.cardBorder, 1.2, true);
    ctx.font = `700 11.5px ui-monospace, Consolas, monospace`;
    ctx.fillStyle = pal.ink;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(name, nx, ny + 0.5);
  });

  const logoImg = logos?.[state.theme];
  const logoSize = Math.min(68, orbitR * 0.68);
  drawCard(ctx, cx - logoSize * 0.68, cy - logoSize * 0.68, logoSize * 1.36, logoSize * 1.36, 18, pal.cardBg, pal.brand, 1.8, true);
  if (logoImg && logoImg.complete && logoImg.naturalWidth > 0) {
    ctx.drawImage(logoImg, cx - logoSize / 2, cy - logoSize / 2, logoSize, logoSize);
  }
}

const SCENES = {
  problem: drawScene_problem,
  setup: drawScene_setup,
  firewall: drawScene_firewall,
  pipeline: drawScene_pipeline,
  board: drawScene_board,
  cost: drawScene_cost,
  quickstart: drawScene_quickstart,
};

export function renderHeroFrame(ctx, w, h, state, pal, logos) {
  drawBackdropGrid(ctx, w, h, state.t, pal, state.reducedMotion);
  const desktop = w >= 860;
  const rect = desktop
    ? { x: Math.round(w * 0.48), y: 24, w: Math.round(w * 0.49), h: Math.max(250, h - 130) }
    : { x: 16, y: 12, w: Math.max(240, w - 32), h: Math.max(196, Math.min(250, h - 20)) };

  const fn = SCENES[state.slideId] ?? drawScene_problem;
  ctx.save();
  ctx.globalAlpha = Math.max(0.25, Math.min(1, state.sceneAlpha ?? 1));
  fn(ctx, rect, state, pal, logos);
  ctx.restore();
}
