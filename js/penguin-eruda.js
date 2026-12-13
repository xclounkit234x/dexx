/* Local-only Eruda bootstrap for DexX. No CDN or Monaco downloads. */
(function () {
  "use strict";
  if (window.__penguinErudaReady || window.__dexxErudaBootstrap) return;
  window.__dexxErudaBootstrap = true;

  function initialize() {
    if (!window.eruda) throw new Error("Local Eruda bundle did not expose window.eruda");
    if (window.eruda._isInit !== true) {
      window.eruda.init({
        tool: ["console", "elements", "network", "resources", "sources", "info", "snippets"],
        useShadowDom: true,
        autoScale: true,
        defaults: { theme: "AMOLED", transparency: 0.71, displaySize: 46 }
      });
    }
    window.__penguinErudaReady = true;
    window.__n3xnErudaReady = true;
    window.__n3xnErudaInitialized = true;
    window.dispatchEvent(new CustomEvent("dexx:eruda-ready"));
  }

  if (window.eruda) {
    try { initialize(); } catch (error) { console.error("[DexX Eruda]", error); }
    return;
  }
  const script = document.createElement("script");
  script.src = new URL("/eruda/eruda.js", document.baseURI).href;
  script.async = true;
  script.onload = () => { try { initialize(); } catch (error) { console.error("[DexX Eruda]", error); } };
  script.onerror = () => console.error("[DexX Eruda] Could not load local Eruda bundle:", script.src);
  (document.head || document.documentElement).appendChild(script);
})();