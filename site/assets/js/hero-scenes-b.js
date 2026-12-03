import { drawBackdropGrid, drawCard, drawPill, fitText } from "./hero-canvas-primitives.js";
import {
  drawScene_firewall,
  drawScene_pipeline,
  drawScene_problem,
  drawScene_setup,
} from "./hero-scenes-a.js";

export function drawScene_board(ctx, rect, state, pal) {
  const compact = rect.w < 380 || rect.h < 245;
  const pad = compact ? 8 : 16;
  const bx = rect.x + pad;
  const bw = rect.w - pad * 2;
  const bh = Math.min(compact ? rect.h - pad * 2 : 246, rect.h - pad * 2);
  const by = rect.y + Math.max(pad, Math.floor((rect.h - bh) / 2));
  const headH = compact ? 28 : 34;

  drawCard(ctx, bx, by, bw, bh, 13, pal.cardBg, pal.cardBorder, 1.4, true);
  drawCard(ctx, bx, by, bw, headH, 13, pal.surfaceMuted, pal.cardBorder, 1);

  ["#f43f5e", "#f59e0b", "#03c75a"].forEach((col, i) => {
    ctx.beginPath();
    ctx.arc(bx + 14 + i * 11, by + headH / 2, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
  });

  ctx.font = `700 ${compact ? 10.5 : 12}px ui-monospace, Consolas, monospace`;
  ctx.fillStyle = pal.ink;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText("127.0.0.1 · 5-Tab Local Board", bx + 52, by + headH / 2 + 0.5, bw - 62);

  const tabs = ["오늘 초안", "사진검수", "공정위", "성과", "설정"];
  const tabY = by + headH + 8;
  const tabH = compact ? 24 : 28;
  const tw = (bw - 24 - 4 * 5) / tabs.length;
  const activeTab = state.reducedMotion ? 0 : Math.floor(state.t * 0.8) % tabs.length;
  tabs.forEach((tab, i) => {
    const tx = bx + 12 + i * (tw + 5);
    const isOn = i === activeTab;
    drawCard(ctx, tx, tabY, tw, tabH, 7, isOn ? pal.brandSoft : pal.surfaceMuted, isOn ? pal.brand : pal.cardBorder, 1.1);
    fitText(ctx, tab, tw - 6, "700", compact ? 10 : 11, 8.5);
    ctx.fillStyle = isOn ? pal.brandFg : pal.muted;
    ctx.textAlign = "center";
    ctx.fillText(tab, tx + tw / 2, tabY + tabH / 2 + 0.5);
  });

  const bodyY = tabY + tabH + 8;
  const timelineH = compact ? 22 : 28;
  const bodyH = Math.max(46, by + bh - bodyY - timelineH - 6);
  drawCard(ctx, bx + 12, bodyY, bw - 24, bodyH, 9, pal.surfaceMuted, pal.cardBorder, 1);

  const line1 = "오프라인 Excel(.xlsx) · Word(.docx) 모드 지원";
  const line2 = "주 5~10분 검수 후 임시저장함에서 직접 발행";
  ctx.textAlign = "left";
  fitText(ctx, line1, bw - 48, "700", compact ? 11.5 : 13, 9.5);
  ctx.fillStyle = pal.ink;
  ctx.fillText(line1, bx + 22, bodyY + bodyH * 0.36);

  fitText(ctx, line2, bw - 48, "500", compact ? 10.5 : 12, 9);
  ctx.fillStyle = pal.muted;
  ctx.fillText(line2, bx + 22, bodyY + bodyH * 0.72);

  const dotsY = by + bh - timelineH / 2 - 2;
  ctx.strokeStyle = pal.brandBorder;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(bx + 22, dotsY);
  ctx.lineTo(bx + bw - 22, dotsY);
  ctx.stroke();
  [0.16, 0.38, 0.67, 0.86].forEach((ratio) => {
    ctx.beginPath();
    ctx.arc(bx + bw * ratio, dotsY, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = pal.brand;
    ctx.fill();
  });
}

export function drawScene_cost(ctx, rect, state, pal) {
  const compact = rect.w < 380 || rect.h < 245;
  const pad = compact ? 8 : 16;
  const cw = rect.w - pad * 2;
  const gap = compact ? 10 : 16;
  const halfH = Math.min(compact ? 84 : 108, Math.floor((rect.h - pad * 2 - gap) / 2));
  const sx = rect.x + pad;
  const sy = rect.y + Math.max(pad, Math.floor((rect.h - (halfH * 2 + gap)) / 2));
  const highlightAuto = state.mode === "autopilot";

  drawCard(ctx, sx, sy, cw, halfH, 13, pal.cardBg, pal.brand, 1.8, true);
  drawPill(ctx, sx + 12, sy + (compact ? 10 : 14), "100% 무료 (MIT)", pal.brandSoft, pal.brandFg, pal.brandBorder, compact ? 10.5 : 11.5);
  const title1 = "0원 · 로컬 5탭 보드 + Excel/Word";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  fitText(ctx, title1, cw - 24, "800", compact ? 13 : 15.5, 10.5);
  ctx.fillStyle = pal.ink;
  ctx.fillText(title1, sx + 12, sy + halfH - (compact ? 20 : 26));

  const y2 = sy + halfH + gap;
  drawCard(ctx, sx, y2, cw, halfH, 13, pal.cardBg, highlightAuto ? pal.accentBorder : pal.cardBorder, 1.4, true);
  drawPill(ctx, sx + 12, y2 + (compact ? 10 : 14), "선택 이용권 · 필요할 때만", pal.accentSoft, pal.accentFg, pal.accentBorder, compact ? 10.5 : 11.5);
  const title2 = "월 3,300원~ · 승인 팝업 없는 주말 무인 실행";
  fitText(ctx, title2, cw - 24, "800", compact ? 13 : 15.5, 10.5);
  ctx.fillStyle = pal.ink;
  ctx.fillText(title2, sx + 12, y2 + halfH - (compact ? 20 : 26));
}

export function drawScene_quickstart(ctx, rect, state, pal, logos) {
  const apps = ["Claude", "ChatGPT", "Antigravity", "Gemini", "Cursor"];
  const compact = rect.w < 380 || rect.h < 245;
  const logoImg = logos?.[state.theme];

  if (compact) {
    const cx = rect.x + rect.w * 0.5;
    const box = 48;
    const sy = rect.y + Math.max(10, Math.floor((rect.h - 150) / 2));
    const row1Y = sy + box + 22;
    const row2Y = row1Y + 38;
    const xs = [cx - 94, cx, cx + 94, cx - 50, cx + 50];
    const ys = [row1Y, row1Y, row1Y, row2Y, row2Y];

    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1.2;
    apps.forEach((_, i) => {
      ctx.beginPath();
      ctx.moveTo(cx, sy + box / 2);
      ctx.lineTo(xs[i], ys[i]);
      ctx.stroke();
    });

    drawCard(ctx, cx - box / 2, sy, box, box, 14, pal.cardBg, pal.brand, 1.7, true);
    if (logoImg && logoImg.complete && logoImg.naturalWidth > 0) {
      ctx.drawImage(logoImg, cx - 17, sy + 7, 34, 34);
    }

    apps.forEach((name, i) => {
      const pw = Math.max(70, name.length * 7 + 16);
      drawCard(ctx, xs[i] - pw / 2, ys[i] - 13, pw, 26, 13, pal.cardBg, pal.cardBorder, 1.2, true);
      ctx.font = `700 11px ui-monospace, Consolas, monospace`;
      ctx.fillStyle = pal.ink;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(name, xs[i], ys[i] + 0.5);
    });
    return;
  }

  const cx = rect.x + rect.w * 0.5;
  const cy = rect.y + rect.h * 0.5;
  const rx = Math.min(rect.w * 0.34, 152);
  const ry = Math.min(rect.h * 0.35, 112);

  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.strokeStyle = pal.brandBorder;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  apps.forEach((name, i) => {
    const angle = (Math.PI * 2 * i) / apps.length - Math.PI / 2 + (state.reducedMotion ? 0 : state.t * 0.25);
    const nx = cx + Math.cos(angle) * rx;
    const ny = cy + Math.sin(angle) * ry;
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

  const logoSize = Math.min(62, ry * 0.58);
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
  const desktop = w >= 960;
  const dockH = state.dockHeight || 118;
  const rect = desktop
    ? { x: Math.round(w * 0.48), y: 20, w: Math.round(w * 0.49), h: Math.max(240, h - dockH - 34) }
    : { x: 10, y: 8, w: Math.max(240, w - 20), h: Math.max(190, h - 16) };

  const fn = SCENES[state.slideId] ?? drawScene_problem;
  ctx.save();
  ctx.globalAlpha = Math.max(0.25, Math.min(1, state.sceneAlpha ?? 1));
  fn(ctx, rect, state, pal, logos);
  ctx.restore();
}
