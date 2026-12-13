# DexX Browser

DexX is a standalone, static browser app built around the DexX/Scramjet proxy engine. It does not require the n3xn VFS, account system, or workspace backend.

## Run and deploy

Serve the repository root over HTTPS (Cloudflare Pages works well). The service worker is intentionally at `/sw.js` so it can control the `/dexx/` browser route and its pop-out windows.

- App: `/dexx/`
- PWA manifest: `/dexx/manifest.webmanifest`
- Pop-out shell: `/dexx/popout.html`
- Root service worker: `/sw.js`

The app registers its service worker automatically. On supported browsers, use the **Install** control or the browser's install menu to add DexX to the device. On iOS, use Safari's Share menu → Add to Home Screen.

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
