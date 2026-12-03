(() => {
  const key = "color-scheme";
  let stored = null;
  try {
    const val = localStorage.getItem(key);
    if (val === "light" || val === "dark") stored = val;
  } catch {
    stored = null;
  }
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) meta.content = stored ?? "light dark";
  const sysDark = typeof window.matchMedia === "function"
    && window.matchMedia("(prefers-color-scheme: dark)").matches;
  document.documentElement.dataset.theme = stored ?? (sysDark ? "dark" : "light");
})();
