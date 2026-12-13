# DexX Browser

DexX is a standalone, static browser app built around the DexX/Scramjet proxy engine. It does not require the n3xn VFS, account system, or workspace backend.

## Run and deploy

Serve the repository root over HTTPS (Cloudflare Pages works well). The service worker is intentionally at `/sw.js` so it can control the `/dexx/` browser route and its pop-out windows.

- App: `/dexx/`
- PWA manifest: `/dexx/manifest.webmanifest`
- Pop-out shell: `/dexx/popout.html`
- Root service worker: `/sw.js`

The app registers its service worker automatically. On supported browsers, use the **Install** control or the browser's install menu to add DexX to the device. On iOS, use Safari's Share menu → Add to Home Screen.

## Hosting and transport requirements

DexX is a static client application. Cloudflare Pages serves the app shell and assets; it is not the proxy's TCP egress server.

| Requirement | DexX / Pages implementation | Status and boundary |
|---|---|---|
| HTTPS | Cloudflare Pages HTTPS plus an early HTTP-to-HTTPS redirect in the app entry point. Service workers are registered only after reaching HTTPS (localhost remains valid for development). | App-side redirect is included. The Pages domain must have a valid certificate; enable **Always Use HTTPS** in Cloudflare for the custom domain too. |
| Persistent WebSockets | The browser connects to a WISP relay using WSS through the locally bundled Bare-Mux/libcurl transport. The connection is held by the browser transport, not by Pages. | Client transport and relay selection are included. A reachable WISP relay is still required; Pages cannot host the WISP socket endpoint. |
| COOP + COEP | Pages `_headers` sends `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp` for the app and proxy routes. | Configured for cross-origin isolation / SharedArrayBuffer. Some remote resources that do not provide compatible CORS/CORP headers may be blocked; proxied traffic should flow through DexX's same-origin Scramjet routes. |
| Outbound TCP to arbitrary hosts | Performed by the external WISP relay, which is the network-side proxy endpoint. | Cannot be provided by a static Pages deployment. To self-host it, deploy a separate WISP/Bare-compatible relay on infrastructure that supports outbound TCP. |

The app cannot emulate arbitrary TCP sockets in browser JavaScript or make static Pages open server-side sockets. The WISP relay is the required network-side component; Bare transport can be used only where its own endpoint/service is available. A browser-to-relay WebSocket is not the same thing as Pages opening TCP sockets to destination sites.

## Features

- Multi-tab browser UI, bookmarks, history, quick pins and settings.
- Pop-out / cloaked windows.
- Eruda developer tools, loaded from the local vendored bundle.
- WISP transport using locally vendored Bare-Mux and libcurl transport code.
- PWA manifest, local app icons, root-scope service worker and cached application shell.
- Local Font Awesome CSS and font files; no CDN is required for the browser chrome.

The browser shell and its code dependencies are local. Actual browsing still requires a reachable WISP relay and an internet connection to destination sites. The default WISP endpoint is configurable in DexX settings. Search is currently sent to Google; destination websites and user-selected services are naturally remote.

## Privacy and transport policy

WISP is the default transport. Automatic relay selection/failover is limited to the configured WISP pool. Other transports and CORS proxy endpoints must be explicitly selected by the user and should carry a clear privacy warning before being enabled.

## Standalone scope

The VFS URL schemes (`vfs://`, `n3xn://`, and `file://`) are not supported by this standalone app. Browser data is stored locally in the browser profile. Pop-out windows use the same DexX routing and transport runtime.

## Dependency inventory

See [DEPENDENCIES.md](DEPENDENCIES.md) for vendored components, versions, licenses and the network services that remain external.

## License

The repository's top-level project license is GPL-3.0. Third-party components retain their own license and attribution notices in their respective directories. In particular, see:

- [YukiOS UI attribution](dexx/YUKIOS-LICENSE.txt)
- [Eruda license](eruda/LICENSE.txt)
- [Bare-Mux license](bare-mux/LICENSE.txt)
- [Font Awesome license](vendor/fontawesome/LICENSE.txt)
