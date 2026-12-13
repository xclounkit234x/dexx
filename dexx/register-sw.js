/* DexX root-scope service worker registration for proxy routing and PWA support. */
(async () => {
  if (!("serviceWorker" in navigator)) {
    console.warn("[DexX] Service workers are unavailable; proxy browsing cannot start.");
    return;
  }
  try {
    const registrations = await navigator.serviceWorker.getRegistrations();
    await Promise.all(registrations
      .filter(item => new URL(item.scope).pathname !== "/")
      .map(item => item.unregister()));
    const expectedScript = new URL("/sw.js", location.origin).href;
    const registration = await navigator.serviceWorker.register(expectedScript, {
      scope: "/",
      updateViaCache: "none"
    });
    await navigator.serviceWorker.ready;
    const controller = navigator.serviceWorker.controller;
    if (controller?.scriptURL !== expectedScript) {
      const key = "dexx.sw.root-scope-reload";
      if (!sessionStorage.getItem(key)) {
        sessionStorage.setItem(key, "1");
        location.reload();
        return;
      }
    } else {
      sessionStorage.removeItem("dexx.sw.root-scope-reload");
    }
    console.info("[DexX] Service worker ready:", registration.scope);
  } catch (error) {
    console.error("[DexX] Service worker registration failed:", error);
    const status = document.getElementById("status-text");
    if (status) status.textContent = "Service worker failed: " + (error?.message || error);
  }
})();