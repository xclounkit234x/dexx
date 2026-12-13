/* Install prompt for the DexX Progressive Web App. */
(() => {
  const button = document.getElementById("install-app");
  if (!button) return;
  let installPrompt = null;
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  button.hidden = !isIOS;
  if (isIOS) button.textContent = "＋ Add to Home Screen";

  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    installPrompt = event;
    button.hidden = false;
  });

  button.addEventListener("click", async () => {
    if (!installPrompt) {
      if (isIOS) {
        alert("To install DexX: open the Share menu in Safari, then choose Add to Home Screen.");
      }
      return;
    }
    const prompt = installPrompt;
    installPrompt = null;
    button.disabled = true;
    try {
      await prompt.prompt();
      const choice = await prompt.userChoice;
      if (choice?.outcome === "accepted") button.hidden = true;
    } catch (error) {
      console.warn("[DexX PWA] Install prompt failed:", error);
    } finally {
      button.disabled = false;
    }
  });

  window.addEventListener("appinstalled", () => {
    installPrompt = null;
    button.hidden = true;
    console.info("[DexX PWA] Installed.");
  });
})();