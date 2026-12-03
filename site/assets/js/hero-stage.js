import { CUES, FX_CLIPS, PALETTES, SLIDES, cueAtProgress, cueStartMs, totalDurationMs } from "./hero-data.js";
import { renderHeroFrame } from "./hero-scenes-b.js";
import { createAudioSequencer } from "./hero-audio.js";
import { bindHeroUI, resolveActiveTheme, syncHeroDOM } from "./hero-ui.js";

function initHeroStage() {
  const root = document.getElementById("hero-stage");
  const canvas = document.getElementById("hs-canvas");
  if (!root || !canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const ctrl = new AbortController();
  const { signal } = ctrl;
  const motionMql = window.matchMedia("(prefers-reduced-motion: reduce)");

  const state = {
    theme: resolveActiveTheme(),
    reducedMotion: motionMql.matches,
    inViewport: true,
    tabVisible: !document.hidden,
    storyPlaying: true,
    voiceOn: false,
    mode: "autopilot",
    slideIndex: 0,
    slideId: SLIDES[0].id,
    cueIndex: 0,
    cueRatio: 0,
    cueElapsedMs: 0,
    activeVoices: 0,
    t: 0,
    sceneAlpha: 1,
    width: 960,
    height: 520,
    dockHeight: 118,
    dpr: Math.min(2, window.devicePixelRatio || 1),
  };

  const logos = { light: new Image(), dark: new Image() };
  for (const [key, attr] of [["light", "logoSrc"], ["dark", "logoDarkSrc"]]) {
    if (!root.dataset[attr]) continue;
    logos[key].addEventListener("load", () => drawSingleFrame(), { signal });
    logos[key].src = root.dataset[attr];
  }

  let rafId = 0;
  let lastTs = 0;
  let totalMs = totalDurationMs();

  function drawSingleFrame() {
    const pal = PALETTES[state.theme] ?? PALETTES.light;
    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
    renderHeroFrame(ctx, state.width, state.height, state, pal, logos);
  }

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const dockEl = root.querySelector(".hs-dock");
    state.dockHeight = dockEl ? Math.round(dockEl.getBoundingClientRect().height) : 118;
    state.dpr = Math.min(2, window.devicePixelRatio || 1);
    state.width = Math.round(rect.width);
    state.height = Math.round(rect.height);
    canvas.width = Math.round(state.width * state.dpr);
    canvas.height = Math.round(state.height * state.dpr);
    drawSingleFrame();
  }

  function updateUI() {
    const elapsedMs = cueStartMs(state.cueIndex) + state.cueElapsedMs;
    syncHeroDOM(root, uiRefs, state, elapsedMs, totalMs);
  }

  function stopRafLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    lastTs = 0;
  }

  function frameLoop(ts) {
    const shouldRunCanvas = !state.reducedMotion && state.inViewport && state.tabVisible;
    if (!shouldRunCanvas) {
      stopRafLoop();
      return;
    }
    if (lastTs) {
      const dt = Math.min(0.08, Math.max(0, (ts - lastTs) / 1000));
      state.t += dt;
      state.sceneAlpha = Math.min(1, state.sceneAlpha + dt * 3.5);
    }
    lastTs = ts;
    drawSingleFrame();
    rafId = requestAnimationFrame(frameLoop);
  }

  function reconcileSchedulers() {
    const shouldRunCanvas = !state.reducedMotion && state.inViewport && state.tabVisible;
    const shouldRunStaticSeq = state.reducedMotion && state.storyPlaying && state.inViewport && state.tabVisible;
    const shouldAdvanceStory = (shouldRunCanvas && state.storyPlaying) || shouldRunStaticSeq;

    audio.setReducedMotion(state.reducedMotion);
    if (shouldRunCanvas) {
      if (!rafId) rafId = requestAnimationFrame(frameLoop);
    } else {
      stopRafLoop();
      drawSingleFrame();
    }

    if (shouldAdvanceStory) {
      void audio.playCue(state.cueIndex, true);
    } else {
      audio.pause();
    }
    updateUI();
  }

  function goToCue(idx, keepPlay = true) {
    const clamped = Math.max(0, Math.min(CUES.length - 1, idx));
    const nextSlideIdx = CUES[clamped].slideIndex;
    if (nextSlideIdx !== state.slideIndex) state.sceneAlpha = 0.35;
    state.cueIndex = clamped;
    state.slideIndex = nextSlideIdx;
    state.slideId = SLIDES[nextSlideIdx].id;
    state.cueRatio = 0;
    state.cueElapsedMs = 0;
    if (keepPlay) state.storyPlaying = true;
    drawSingleFrame();
    reconcileSchedulers();
  }

  const audio = createAudioSequencer({
    audioBase: root.dataset.audioBase || "./assets/audio/hero/ko",
    cues: CUES,
    fxClips: FX_CLIPS,
    onProgress(cueIdx, ratio, elapsedMs) {
      if (cueIdx !== state.cueIndex) return;
      state.cueRatio = ratio;
      state.cueElapsedMs = elapsedMs;
      updateUI();
    },
    onCueComplete(cueIdx) {
      const next = (cueIdx + 1) % CUES.length;
      goToCue(next, state.storyPlaying);
    },
    onActiveVoicesChange(count) {
      state.activeVoices = count;
      root.dataset.activeVoices = String(count);
    },
  });

  const uiRefs = bindHeroUI({
    root,
    signal,
    callbacks: {
      onTogglePlay() {
        state.storyPlaying = !state.storyPlaying;
        reconcileSchedulers();
      },
      onToggleSound() {
        state.voiceOn = !state.voiceOn;
        audio.setVoiceEnabled(state.voiceOn);
        updateUI();
      },
      onToggleMotion() {
        state.reducedMotion = !state.reducedMotion;
        state.sceneAlpha = 1;
        reconcileSchedulers();
      },
      onSetMode(nextMode) {
        if (state.mode === nextMode) return;
        state.mode = nextMode;
        drawSingleFrame();
        updateUI();
        void audio.playFx(nextMode);
      },
      onJumpCue(idx) {
        goToCue(idx, true);
      },
      onJumpSlide(slideIdx) {
        const s = SLIDES[slideIdx];
        if (s) goToCue(s.cueIndices[0], state.storyPlaying);
      },
      onStepCue(delta) {
        goToCue((state.cueIndex + delta + CUES.length) % CUES.length, state.storyPlaying);
      },
      onStepSlide(delta) {
        const nextSlide = (state.slideIndex + delta + SLIDES.length) % SLIDES.length;
        goToCue(SLIDES[nextSlide].cueIndices[0], state.storyPlaying);
      },
      onScrubRatio(ratio) {
        goToCue(cueAtProgress(ratio), state.storyPlaying);
      },
      onThemeChange(theme) {
        state.theme = theme;
        drawSingleFrame();
        updateUI();
      },
    },
  });

  const ro = new ResizeObserver(() => resizeCanvas());
  ro.observe(canvas);

  const io = new IntersectionObserver(
    (entries) => {
      const entry = entries[0];
      if (!entry) return;
      state.inViewport = entry.isIntersecting;
      reconcileSchedulers();
    },
    { threshold: 0.05 },
  );
  io.observe(root);

  document.addEventListener("visibilitychange", () => {
    state.tabVisible = !document.hidden;
    reconcileSchedulers();
  }, { signal });

  motionMql.addEventListener("change", (e) => {
    state.reducedMotion = e.matches;
    state.sceneAlpha = 1;
    reconcileSchedulers();
  }, { signal });

  window.addEventListener("pagehide", () => {
    stopRafLoop();
    ro.disconnect();
    io.disconnect();
    audio.dispose();
    ctrl.abort();
  }, { once: true });

  resizeCanvas();
  reconcileSchedulers();
}

initHeroStage();
