// The user's display settings: theme and text size.
// They are saved in this browser only (localStorage), so they stay on the phone.

const STORAGE_KEY = "dosemate-settings";

export const THEMES = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "Match my phone" },
];

export const TEXT_SIZES = [
  { value: "normal", label: "Normal" },
  { value: "large", label: "Large" },
  { value: "xlarge", label: "Extra large" },
];

export const DEFAULT_SETTINGS = { theme: "light", textSize: "normal" };

function pick(options, value, fallback) {
  return options.some((o) => o.value === value) ? value : fallback;
}

// Reads the saved settings. Anything missing or strange falls back to the default,
// and a browser that blocks storage simply gives the defaults.
export function loadSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}") || {};
    return {
      theme: pick(THEMES, saved.theme, DEFAULT_SETTINGS.theme),
      textSize: pick(TEXT_SIZES, saved.textSize, DEFAULT_SETTINGS.textSize),
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // storage blocked: the settings still apply until the page is closed
  }
}

// "system" follows the phone: dark when the phone is in dark mode
export function resolveTheme(theme, phoneIsDark) {
  if (theme === "system") return phoneIsDark ? "dark" : "light";
  return theme === "dark" ? "dark" : "light";
}

// The first-time tour is shown once. This remembers that it was seen on this phone.
const TUTORIAL_KEY = "dosemate-tutorial-seen";

export function hasSeenTutorial() {
  try {
    return localStorage.getItem(TUTORIAL_KEY) === "1";
  } catch {
    return false;
  }
}

export function markTutorialSeen() {
  try {
    localStorage.setItem(TUTORIAL_KEY, "1");
  } catch {
    // storage blocked: the tour just closes and shows again next visit
  }
}

let current = DEFAULT_SETTINGS;
let watching = false;

function phoneQuery() {
  return typeof window !== "undefined" && window.matchMedia
    ? window.matchMedia("(prefers-color-scheme: dark)")
    : null;
}

// Puts the settings on the page: index.css reads data-theme and data-text-size
export function applySettings(settings) {
  current = settings;
  const query = phoneQuery();
  if (query && !watching) {
    watching = true;
    query.addEventListener?.("change", () => applySettings(current));
  }
  const root = document.documentElement;
  root.dataset.theme = resolveTheme(settings.theme, Boolean(query && query.matches));
  root.dataset.textSize = settings.textSize;
}

// Called once when the app starts
export function applySavedSettings() {
  const settings = loadSettings();
  applySettings(settings);
  return settings;
}
