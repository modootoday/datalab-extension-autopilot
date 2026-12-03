export function createAudioSequencer({
  audioBase,
  cues,
  fxClips,
  onProgress,
  onCueComplete,
  onActiveVoicesChange,
}) {
  const bufferCache = new Map();
  const inflight = new Map();
  let audioCtx = null;
  let voiceOn = false;
  let playing = false;
  let currentIndex = 0;
  let voiceToken = 0;
  let activeVoiceSrc = null;
  let activeFxSrc = null;
  let activeVoices = 0;
  let fallbackTimer = 0;
  let progressHandle = 0;
  let progressIsRaf = false;
  let reducedMotion = false;
  let cueStartedAt = 0;
  let cueDurationMs = cues[0]?.fallbackMs ?? 5000;
  let disposed = false;

  const reportVoices = (delta) => {
    activeVoices = Math.max(0, activeVoices + delta);
    onActiveVoicesChange?.(activeVoices);
  };

  function ensureContext() {
    if (disposed) return null;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
    return audioCtx;
  }

  function stopSource(src) {
    if (!src) return;
    src.onended = null;
    try { src.stop(); } catch {}
    try { src.disconnect(); } catch {}
  }

  function clearTimers() {
    if (fallbackTimer) { clearTimeout(fallbackTimer); fallbackTimer = 0; }
    if (progressHandle) {
      if (progressIsRaf) cancelAnimationFrame(progressHandle);
      else clearTimeout(progressHandle);
      progressHandle = 0;
    }
  }

  function stopActiveVoice() {
    clearTimers();
    if (activeVoiceSrc) {
      stopSource(activeVoiceSrc);
      activeVoiceSrc = null;
      reportVoices(-1);
    }
  }

  function stopActiveFx() {
    if (activeFxSrc) {
      stopSource(activeFxSrc);
      activeFxSrc = null;
    }
  }

  async function loadBuffer(file) {
    if (!voiceOn || disposed) return null;
    const url = `${String(audioBase || "").replace(/\/+$/, "")}/${file}`;
    if (bufferCache.has(url)) return bufferCache.get(url);
    if (inflight.has(url)) return inflight.get(url);

    const ctrl = new AbortController();
    const promise = (async () => {
      try {
        const res = await fetch(url, { signal: ctrl.signal });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const raw = await res.arrayBuffer();
        const ctx = ensureContext();
        if (!ctx || disposed) return null;
        const decoded = await ctx.decodeAudioData(raw);
        bufferCache.set(url, decoded);
        return decoded;
      } catch {
        return null;
      } finally {
        inflight.delete(url);
      }
    })();
    promise.abort = () => ctrl.abort();
    inflight.set(url, promise);
    return promise;
  }

  function preloadCue(index) {
    if (voiceOn && !disposed && cues[index]) void loadBuffer(cues[index].file);
  }

  function scheduleProgressTick(token) {
    if (disposed || !playing || token !== voiceToken) return;
    if (reducedMotion) {
      progressIsRaf = false;
      progressHandle = setTimeout(() => tickProgress(token), 250);
    } else {
      progressIsRaf = true;
      progressHandle = requestAnimationFrame(() => tickProgress(token));
    }
  }

  function tickProgress(token) {
    if (disposed || !playing || token !== voiceToken) return;
    const elapsed = Math.max(0, performance.now() - cueStartedAt);
    const ratio = cueDurationMs > 0 ? Math.min(1, elapsed / cueDurationMs) : 1;
    onProgress?.(currentIndex, ratio, elapsed);
    if (ratio < 1) scheduleProgressTick(token);
  }

  function startFallbackTimer(index, durationMs, token) {
    cueStartedAt = performance.now();
    cueDurationMs = durationMs;
    scheduleProgressTick(token);
    fallbackTimer = setTimeout(() => {
      if (disposed || !playing || token !== voiceToken) return;
      onProgress?.(index, 1, durationMs);
      onCueComplete?.(index);
    }, durationMs);
  }

  async function playCue(index, shouldAdvance) {
    if (disposed) return;
    currentIndex = Math.max(0, Math.min(cues.length - 1, index));
    playing = Boolean(shouldAdvance);
    const myToken = ++voiceToken;
    stopActiveVoice();

    const cue = cues[currentIndex];
    if (!cue || !playing) return;
    if (!voiceOn) {
      startFallbackTimer(currentIndex, cue.fallbackMs, myToken);
      return;
    }

    preloadCue(currentIndex + 1);
    const buf = await loadBuffer(cue.file);
    if (disposed || !playing || myToken !== voiceToken) return;
    if (!buf || !audioCtx) {
      startFallbackTimer(currentIndex, cue.fallbackMs, myToken);
      return;
    }

    const src = audioCtx.createBufferSource();
    src.buffer = buf;
    src.connect(audioCtx.destination);
    activeVoiceSrc = src;
    reportVoices(1);

    const durMs = Math.max(400, Math.round(buf.duration * 1000));
    cueStartedAt = performance.now();
    cueDurationMs = durMs;

    src.onended = () => {
      if (activeVoiceSrc === src) { activeVoiceSrc = null; reportVoices(-1); }
      if (disposed || !playing || myToken !== voiceToken) return;
      clearTimers();
      onProgress?.(currentIndex, 1, durMs);
      onCueComplete?.(currentIndex);
    };
    src.start(0);
    scheduleProgressTick(myToken);
  }

  async function playFx(modeKey) {
    if (disposed || !voiceOn || !fxClips?.[modeKey]) return;
    const myToken = voiceToken;
    stopActiveFx();
    const buf = await loadBuffer(fxClips[modeKey]);
    if (disposed || !voiceOn || myToken !== voiceToken || !buf || !audioCtx) return;
    const src = audioCtx.createBufferSource();
    src.buffer = buf;
    src.connect(audioCtx.destination);
    activeFxSrc = src;
    src.onended = () => { if (activeFxSrc === src) activeFxSrc = null; };
    src.start(0);
  }

  function setVoiceEnabled(enabled) {
    if (disposed) return;
    voiceOn = Boolean(enabled);
    voiceToken += 1;
    stopActiveVoice();
    stopActiveFx();
    if (voiceOn) {
      ensureContext();
      preloadCue(currentIndex);
      preloadCue(currentIndex + 1);
    }
    if (playing) void playCue(currentIndex, true);
  }

  function pause() {
    playing = false;
    voiceToken += 1;
    stopActiveVoice();
    stopActiveFx();
  }

  function dispose() {
    disposed = true;
    playing = false;
    voiceToken += 1;
    stopActiveVoice();
    stopActiveFx();
    for (const p of inflight.values()) p.abort?.();
    inflight.clear();
    bufferCache.clear();
    if (audioCtx) { audioCtx.close().catch(() => {}); audioCtx = null; }
  }

  return {
    playCue,
    playFx,
    setVoiceEnabled,
    setReducedMotion(val) { reducedMotion = Boolean(val); },
    pause,
    dispose,
    isVoiceEnabled: () => voiceOn,
    getActiveVoices: () => activeVoices,
  };
}
