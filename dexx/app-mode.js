/** Browser-reported PWA/app display-mode detection. */
const MODES = ["standalone", "minimal-ui", "fullscreen", "window-controls-overlay", "browser"];
function matches(mode) {
  try { return !!globalThis.matchMedia?.("(display-mode: " + mode + ")").matches; }
  catch (_) { return false; }
}
export function getAppMode() {
  const matched = MODES.filter(matches);
  const legacyStandalone = navigator.standalone === true;
  const displayMode = matched.find((mode) => mode !== "browser") || (legacyStandalone ? "standalone" : "browser");
  return Object.freeze({
    displayMode,
    standalone: displayMode === "standalone" || legacyStandalone,
    installedLike: displayMode !== "browser" || legacyStandalone,
    legacyStandalone,
    fullscreen: displayMode === "fullscreen" || !!document.fullscreenElement,
    windowControlsOverlay: matches("window-controls-overlay"),
    source: legacyStandalone && !matched.length ? "navigator.standalone" : matched.length ? "display-mode media query" : "browser fallback"
  });
}
export function watchAppMode(callback) {
  if (typeof callback !== "function") throw new TypeError("callback must be a function");
  const queries = MODES.map((mode) => {
    try { return matchMedia("(display-mode: " + mode + ")"); } catch (_) { return null; }
  }).filter(Boolean);
  const notify = () => callback(getAppMode());
  const removers = [];
  for (const query of queries) {
    try {
      query.addEventListener?.("change", notify);
      if (!query.addEventListener) query.addListener?.(notify);
      removers.push(() => {
        query.removeEventListener?.("change", notify);
        if (!query.removeEventListener) query.removeListener?.(notify);
      });
    } catch (_) {}
  }
  document.addEventListener("fullscreenchange", notify);
  return () => { removers.forEach((remove) => remove()); document.removeEventListener("fullscreenchange", notify); };
}
