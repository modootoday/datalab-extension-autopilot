import { CUES, SLIDES, formatTimeMs } from "./hero-data.js";

function enableLightDismissFallback(dialog, signal) {
  if (!dialog || "closedBy" in HTMLDialogElement.prototype) return;
  const isOutside = (e) => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  let pressedOutside = false;
  dialog.addEventListener("pointerdown", (e) => {
    pressedOutside = isOutside(e);
  }, { signal });
  dialog.addEventListener("pointerup", (e) => {
    if (pressedOutside && isOutside(e)) dialog.close();
  }, { signal });
}

function buildTranscriptList(listEl, onJump) {
  if (!listEl) return [];
  listEl.replaceChildren();
  return CUES.map((cue, idx) => {
    const slide = SLIDES[cue.slideIndex];
    const li = document.createElement("li");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "hs-transcript-item";
    btn.dataset.cueIndex = String(idx);

    const meta = document.createElement("span");
    meta.className = "hs-transcript-meta";
    meta.textContent = `${String(idx + 1).padStart(2, "0")} · ${slide.kicker}`;

    const body = document.createElement("span");
    body.className = "hs-transcript-text";
    body.textContent = cue.text;

    btn.append(meta, body);
    btn.addEventListener("click", () => onJump(idx));
    li.append(btn);
    listEl.append(li);
    return btn;
  });
}

export function resolveActiveTheme() {
  const docTheme = document.documentElement.dataset.theme;
  if (docTheme === "dark" || docTheme === "light") return docTheme;
  const meta = document.querySelector('meta[name="color-scheme"]');
  const mc = meta?.getAttribute("content") ?? "";
  if (mc === "dark" || mc === "light") return mc;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function bindHeroUI({ root, signal, callbacks }) {
  const transcriptDialog = document.getElementById("hs-modal-transcript");
  const quickstartDialog = document.getElementById("hs-modal-quickstart");
  const transcriptList = document.getElementById("hs-transcript-list");
  const scrubber = root.querySelector("#hs-scrubber");
  const chaptersWrap = root.querySelector("#hs-chapters");

  const transcriptBtns = buildTranscriptList(transcriptList, (cueIdx) => {
    callbacks.onJumpCue(cueIdx);
    transcriptDialog?.close();
  });

  if (chaptersWrap) {
    chaptersWrap.replaceChildren();
    SLIDES.forEach((slide, sIdx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "hs-chapter-dot";
      btn.setAttribute("aria-label", `${sIdx + 1}번 슬라이드: ${slide.headline}`);
      btn.addEventListener("click", () => callbacks.onJumpSlide(sIdx), { signal });
      chaptersWrap.append(btn);
    });
  }

  root.querySelector("#hs-prev-btn")?.addEventListener("click", () => callbacks.onStepSlide(-1), { signal });
  root.querySelector("#hs-next-btn")?.addEventListener("click", () => callbacks.onStepSlide(1), { signal });
  root.querySelector("#hs-play-btn")?.addEventListener("click", callbacks.onTogglePlay, { signal });
  root.querySelector("#hs-sound-btn")?.addEventListener("click", callbacks.onToggleSound, { signal });
  root.querySelector("#hs-motion-btn")?.addEventListener("click", callbacks.onToggleMotion, { signal });
  root.querySelector("#hs-mode-autopilot")?.addEventListener("click", () => callbacks.onSetMode("autopilot"), { signal });
  root.querySelector("#hs-mode-manual")?.addEventListener("click", () => callbacks.onSetMode("manual"), { signal });
  root.querySelector("#hs-transcript-btn")?.addEventListener("click", () => transcriptDialog?.showModal(), { signal });
  root.querySelector("#hs-quickstart-btn")?.addEventListener("click", () => quickstartDialog?.showModal(), { signal });

  for (const dlg of [transcriptDialog, quickstartDialog]) {
    if (!dlg) continue;
    enableLightDismissFallback(dlg, signal);
    dlg.addEventListener("close", () => {
      dlg.returnValue = "";
    }, { signal });
    dlg.querySelector(".hs-dialog-close")?.addEventListener("click", () => dlg.close(), { signal });
    dlg.querySelector(".hs-qs-footer a")?.addEventListener("click", () => dlg.close(), { signal });
  }

  if (scrubber) {
    const scrubFromClientX = (clientX) => {
      const rect = scrubber.getBoundingClientRect();
      if (rect.width <= 0) return;
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      callbacks.onScrubRatio(ratio);
    };
    let dragging = false;
    scrubber.addEventListener("pointerdown", (e) => {
      dragging = true;
      scrubber.setPointerCapture?.(e.pointerId);
      scrubFromClientX(e.clientX);
    }, { signal });
    scrubber.addEventListener("pointermove", (e) => {
      if (dragging) scrubFromClientX(e.clientX);
    }, { signal });
    scrubber.addEventListener("pointerup", () => {
      dragging = false;
    }, { signal });
    scrubber.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") callbacks.onStepCue(1);
      else if (e.key === "ArrowLeft") callbacks.onStepCue(-1);
      else if (e.key === "Home") callbacks.onJumpCue(0);
      else if (e.key === "End") callbacks.onJumpCue(CUES.length - 1);
    }, { signal });
  }

  const metaScheme = document.querySelector('meta[name="color-scheme"]');
  let syncingTheme = false;

  const notifyTheme = (source) => {
    if (syncingTheme) return;
    syncingTheme = true;
    try {
      const sysDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      let nextTheme = sysDark ? "dark" : "light";
      if (source === "attr") {
        const dt = document.documentElement.dataset.theme;
        if (dt === "dark" || dt === "light") {
          nextTheme = dt;
          if (metaScheme && metaScheme.content !== dt) metaScheme.content = dt;
        }
      } else {
        const mc = metaScheme?.getAttribute("content");
        nextTheme = mc === "dark" || mc === "light" ? mc : (sysDark ? "dark" : "light");
        if (document.documentElement.dataset.theme !== nextTheme) {
          document.documentElement.dataset.theme = nextTheme;
        }
      }
      callbacks.onThemeChange(nextTheme);
    } finally {
      syncingTheme = false;
    }
  };

  const docObs = new MutationObserver(() => notifyTheme("attr"));
  docObs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  const metaObs = metaScheme ? new MutationObserver(() => notifyTheme("meta")) : null;
  if (metaScheme && metaObs) {
    metaObs.observe(metaScheme, { attributes: true, attributeFilter: ["content"] });
  }

  const mql = window.matchMedia("(prefers-color-scheme: dark)");
  mql.addEventListener("change", () => notifyTheme("media"), { signal });
  signal.addEventListener("abort", () => {
    docObs.disconnect();
    metaObs?.disconnect();
  });

  return {
    transcriptBtns,
    chapterBtns: Array.from(chaptersWrap?.querySelectorAll(".hs-chapter-dot") ?? []),
  };
}

export function syncHeroDOM(root, uiRefs, state, elapsedMs, totalMs) {
  const slide = SLIDES[state.slideIndex] ?? SLIDES[0];
  const cue = CUES[state.cueIndex] ?? CUES[0];

  root.dataset.theme = state.theme;
  root.dataset.reducedMotion = String(state.reducedMotion);
  root.dataset.voiceOn = String(state.voiceOn);
  root.dataset.playing = String(state.storyPlaying);
  root.dataset.activeVoices = String(state.activeVoices);
  root.dataset.slideId = slide.id;

  const setText = (sel, text) => {
    const el = root.querySelector(sel);
    if (el && el.textContent !== text) el.textContent = text;
  };
  setText("#hs-kicker", slide.kicker);
  setText("#hs-headline", slide.headline);
  setText("#hs-summary", slide.summary);
  setText("#hs-metric", state.mode === "manual" ? slide.metricManual : slide.metricAutopilot);
  setText("#hs-caption", cue.text);
  setText("#hs-timecode", `${formatTimeMs(elapsedMs)} / ${formatTimeMs(totalMs)}`);
  setText("#hs-slide-counter", `${String(state.slideIndex + 1).padStart(2, "0")} / ${String(SLIDES.length).padStart(2, "0")}`);

  const playBtn = root.querySelector("#hs-play-btn");
  if (playBtn) {
    playBtn.setAttribute("aria-pressed", String(state.storyPlaying));
    playBtn.textContent = state.storyPlaying ? "일시정지" : "재생";
  }
  const soundBtn = root.querySelector("#hs-sound-btn");
  if (soundBtn) {
    soundBtn.setAttribute("aria-pressed", String(state.voiceOn));
    const lbl = soundBtn.querySelector(".hs-sound-label");
    if (lbl) lbl.textContent = state.voiceOn ? "음성 ON" : "음성 OFF";
  }
  const motionBtn = root.querySelector("#hs-motion-btn");
  if (motionBtn) {
    motionBtn.setAttribute("aria-pressed", String(state.reducedMotion));
    motionBtn.textContent = state.reducedMotion ? "0fps 활성" : "0fps";
  }
  root.querySelector("#hs-mode-autopilot")?.setAttribute("aria-pressed", String(state.mode === "autopilot"));
  root.querySelector("#hs-mode-manual")?.setAttribute("aria-pressed", String(state.mode === "manual"));

  const pct = totalMs > 0 ? Math.round((elapsedMs / totalMs) * 1000) / 10 : 0;
  const prog = root.querySelector("#hs-progress");
  if (prog) prog.value = pct;
  const scrubber = root.querySelector("#hs-scrubber");
  scrubber?.setAttribute("aria-valuenow", String(Math.round(pct)));

  uiRefs.chapterBtns.forEach((btn, idx) => {
    btn.classList.toggle("is-active", idx === state.slideIndex);
    btn.classList.toggle("is-done", idx < state.slideIndex);
  });
  uiRefs.transcriptBtns.forEach((btn, idx) => {
    btn.classList.toggle("is-active", idx === state.cueIndex);
  });
}
