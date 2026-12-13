/* DexX root-scope service worker registration for proxy routing and PWA support. */
(async () => {
  if (!("serviceWorker" in navigator)) {
    console.warn("[DexX] Service workers are unavailable; proxy browsing cannot start.");
    return;
  }
  try {
    const registration = await navigator.serviceWorker.register("/sw.js", {
      scope: "/",
      updateViaCache: "none"
    });
    await navigator.serviceWorker.ready;
    console.info("[DexX] Service worker ready:", registration.scope);
  } catch (error) {
    console.error("[DexX] Service worker registration failed:", error);
    const status = document.getElementById("status-text");
    if (status) status.textContent = "Service worker failed: " + (error?.message || error);
  }
})();