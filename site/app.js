const SCHEME_KEY = "color-scheme";
const metaScheme = document.querySelector('meta[name="color-scheme"]');
const copyTimers = new WeakMap();
let lastStatusMessage = "";

function readStoredScheme() {
  try {
    const val = localStorage.getItem(SCHEME_KEY);
    return val === "light" || val === "dark" ? val : null;
  } catch {
    return null;
  }
}

function applyScheme(value) {
  if (metaScheme) metaScheme.content = value ?? "light dark";
  const sysDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const resolved = value === "dark" || value === "light" ? value : (sysDark ? "dark" : "light");
  if (document.documentElement.dataset.theme !== resolved) {
    document.documentElement.dataset.theme = resolved;
  }
}

function toggleScheme() {
  const sysDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const sysScheme = sysDark ? "dark" : "light";
  const attrTheme = document.documentElement.dataset.theme;
  const rendered = attrTheme === "dark" || attrTheme === "light" ? attrTheme : sysScheme;
  const current = readStoredScheme() ?? rendered;
  const target = current === "dark" ? "light" : "dark";
  try {
    if (target === sysScheme) localStorage.removeItem(SCHEME_KEY);
    else localStorage.setItem(SCHEME_KEY, target);
  } catch {
    // Storage blocked; apply for current session anyway.
  }
  applyScheme(target === sysScheme ? null : target);
}

window.addEventListener("storage", (event) => {
  if (event.key === SCHEME_KEY) applyScheme(readStoredScheme());
});

document.getElementById("theme-toggle")?.addEventListener("click", toggleScheme);

function reportCopy(button, ok) {
  const tip = button.nextElementSibling;
  clearTimeout(copyTimers.get(button));
  button.removeAttribute("data-copied");
  button.removeAttribute("data-failed");
  let message = ok ? "복사됨" : "복사 실패";
  if (message === lastStatusMessage) message += "\u00A0";
  lastStatusMessage = message;
  if (tip) tip.textContent = "";
  void button.offsetWidth;
  button.setAttribute(ok ? "data-copied" : "data-failed", "");
  requestAnimationFrame(() => {
    if (tip) tip.textContent = message;
  });
  copyTimers.set(
    button,
    setTimeout(() => {
      button.removeAttribute("data-copied");
      button.removeAttribute("data-failed");
      if (tip) tip.textContent = "";
    }, 2000),
  );
}

function legacyCopy(text) {
  const prev = document.activeElement;
  const field = Object.assign(document.createElement("textarea"), { value: text });
  field.setAttribute("readonly", "");
  field.className = "sr-only";
  document.body.append(field);
  field.select();
  try {
    return document.execCommand("copy");
  } finally {
    field.remove();
    prev?.focus?.({ preventScroll: true });
  }
}

async function copyTarget(button, target) {
  const text = target.innerText.trim();
  if (!text) return;
  try {
    if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(text);
    else if (!legacyCopy(text)) throw new Error("Copy failed");
    reportCopy(button, true);
  } catch {
    try {
      if (legacyCopy(text)) reportCopy(button, true);
      else reportCopy(button, false);
    } catch {
      reportCopy(button, false);
    }
  }
}

function toggleAllFaq(button, container) {
  const expand = button.getAttribute("aria-expanded") !== "true";
  for (const d of container.querySelectorAll(":scope > details")) d.open = expand;
  button.setAttribute("aria-expanded", String(expand));
}

if ("CommandEvent" in window) {
  document.addEventListener(
    "command",
    (event) => {
      if (event.command === "--copy") copyTarget(event.source, event.target);
      else if (event.command === "--toggle-all") toggleAllFaq(event.source, event.target);
    },
    true,
  );
} else {
  document.addEventListener("click", (event) => {
    if (event.defaultPrevented) return;
    const btn = event.target.closest('button[command="--copy"], button[command="--toggle-all"]');
    if (!btn) return;
    const target = document.getElementById(btn.getAttribute("commandfor") ?? "");
    if (!target) return;
    if (btn.getAttribute("command") === "--copy") copyTarget(btn, target);
    else toggleAllFaq(btn, target);
  });
}

document.addEventListener(
  "toggle",
  (event) => {
    if (!event.target.matches("#faq-accordion > details")) return;
    const container = event.target.parentElement;
    const btn = container?.querySelector('[command="--toggle-all"]');
    if (!btn) return;
    const items = container.querySelectorAll(":scope > details");
    btn.setAttribute("aria-expanded", String(Array.prototype.every.call(items, (d) => d.open)));
  },
  true,
);

if (!CSS.supports("container-type", "scroll-state")) {
  const bar = document.querySelector(".top-bar");
  let lastY = window.scrollY;
  window.addEventListener(
    "scroll",
    () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const y = Math.max(0, Math.min(window.scrollY, max));
      if (y === lastY) return;
      bar?.classList.toggle("is-hidden", y > lastY && y > (bar?.offsetHeight ?? 56));
      lastY = y;
    },
    { passive: true },
  );
}
