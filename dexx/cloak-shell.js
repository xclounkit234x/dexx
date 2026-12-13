/**
 * DexX installed-app cloak shell. Activates only in browser-reported
 * installed/app display modes and keeps the real HTTPS app in a same-origin
 * nested frame so its storage and root service-worker scope remain intact.
 */
import { getAppMode } from "./app-mode.js?v=dexx-app-mode-1";
const SANDBOX = "allow-downloads allow-forms allow-modals allow-orientation-lock allow-pointer-lock allow-popups allow-popups-to-escape-sandbox allow-presentation allow-same-origin allow-scripts";
const ALLOW = "accelerometer; autoplay; clipboard-read; clipboard-write; encrypted-media; fullscreen; gamepad; gyroscope; microphone; camera; display-capture; picture-in-picture; web-share";
function escapeAttr(value) {
  return String(value).replace(/[&<>"']/g, (ch) => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" })[ch]);
}
function buildShell(appUrl, fallbackIcon) {
  const src = escapeAttr(appUrl), icon = escapeAttr(fallbackIcon);
  const sandbox = escapeAttr(SANDBOX), allow = escapeAttr(ALLOW);
  const fallbackJson = JSON.stringify(fallbackIcon);
  return '<!doctype html><html lang="en"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">' +
    '<meta name="theme-color" content="#080b12"><title>DexX Browser</title>' +
    '<link id="dexx-cloak-icon" rel="icon" href="' + icon + '">' +
    '<style>html,body,#dexx-app{margin:0;width:100%;height:100%;overflow:hidden;background:#080b12}#dexx-app{position:fixed;inset:0;width:100%;height:100%;border:0;display:block}</style>' +
    '</head><body><iframe id="dexx-app" title="DexX Browser" src="' + src + '" sandbox="' + sandbox + '" allow="' + allow + '" allowfullscreen referrerpolicy="no-referrer"></iframe>' +
    '<script>(function(){const frame=document.getElementById("dexx-app");const fallback=' + fallbackJson + ';let observer=null;' +
    'function sync(){try{const doc=frame.contentDocument;if(!doc)return;document.title=doc.title||"DexX Browser";' +
    'const link=doc.querySelector(\'link[rel~="icon"],link[rel="shortcut icon"],link[rel="apple-touch-icon"]\');let href=fallback;' +
    'if(link){try{const u=new URL(link.getAttribute("href")||link.href,frame.contentWindow.location.href);if(["https:","data:","blob:"].includes(u.protocol))href=u.href;}catch(_){}}' +
    'let icon=document.getElementById("dexx-cloak-icon");if(!icon){icon=document.createElement("link");icon.id="dexx-cloak-icon";icon.rel="icon";document.head.appendChild(icon);}icon.href=href;' +
    'if(observer)observer.disconnect();if(doc.documentElement&&typeof MutationObserver!=="undefined"){observer=new MutationObserver(sync);observer.observe(doc.documentElement,{subtree:true,childList:true,attributes:true,characterData:true});}' +
    '}catch(_){document.title="DexX Browser";}}frame.addEventListener("load",sync);sync();})();</script></body></html>';
}
export function activateDexxAppCloak({ force = false, appUrl = globalThis.location?.href } = {}) {
  if (typeof window === "undefined" || typeof document === "undefined") return { activated:false, reason:"no-window" };
  if (window.top !== window) return { activated:false, reason:"nested-frame" };
  if (location.protocol === "blob:") return { activated:false, reason:"already-cloaked" };
  if (!appUrl || !/^https:\/\//i.test(appUrl)) return { activated:false, reason:"https-required" };
  const mode = getAppMode();
  if (!force && !mode.installedLike) return { activated:false, reason:"browser-mode", mode };
  const fallbackIcon = new URL("/dexx/icons/dexx-icon.svg", location.origin).href;
  try {
    const blobUrl = URL.createObjectURL(new Blob([buildShell(appUrl, fallbackIcon)], { type:"text/html;charset=utf-8" }));
    window.__dexxCloakShellUrl = blobUrl;
    location.replace(blobUrl);
    return { activated:true, mode, blobUrl };
  } catch (error) {
    console.error("[DexX cloak] Could not activate app shell:", error);
    return { activated:false, reason:"blob-shell-failed", error };
  }
}
export const cloakShellResult = activateDexxAppCloak();
if (typeof window !== "undefined") {
  window.dexxAppMode = getAppMode();
  window.dexxCloakShellResult = cloakShellResult;
}
