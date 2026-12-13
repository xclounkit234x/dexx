# Cloudflare Workers deployment (assets-only)

This repository is a static Scramjet application. Deploy it to Cloudflare Workers Static Assets as an assets-only Worker.

## Deployment model

- No Pages Functions.
- No `_worker.js`, Worker entry point, API routes, or server-side functions.
- No build/bundling step: the repository root contains the static site and all runtime assets.
- Cloudflare serves the files as static assets. The browser-side service worker and Scramjet engine continue to run in the visitor's browser.
- The deploy command uses the Cloudflare CLI `cf` and deploys the repository root as an assets-only Worker. There is intentionally no Wrangler configuration file and no Worker script.

## Workers Builds settings

Connect this GitHub repository in Cloudflare Workers & Pages → Create → Workers → Import a repository, or open the existing Worker and go to Settings → Build.

Set:

| Setting | Value |
| --- | --- |
| Git repository | `xclounkit234x/scramjet-static` |
| Production branch | `feat/smart-wisp-relay-manager` |
| Root directory | `/` (repository root) |
| Build command | Leave empty |
| Deploy command | `npx --yes cf@latest deploy .` |
| Preview command | `npx --yes cf@latest previews deploy .` |

Use Node.js 24 or another currently supported Node.js LTS/active release. The `cf` CLI requires Node.js; do not invoke it through Bun. Workers Builds may still use Bun for the harmless `bun install` dependency-install step, but the deploy command above runs through `npx`/Node.

Workers Builds settings live in the Cloudflare dashboard (or the Builds API), not in this Git repository. Saving these settings applies them to the next build.

## First deployment

1. Ensure the Worker is connected to the branch above. The supplied build log showed the malformed `package.json` from the old branch; this branch now has valid JSON.
2. Set the Workers Builds deploy command exactly as above. The default `npx wrangler deploy` command expects Wrangler project configuration and is not the selected deployment path here.
3. Start a new build/deployment. The first `cf` invocation may need a Cloudflare API token in the build environment. If Workers Builds does not provide its deployment credential to `cf`, add a masked secret named `CLOUDFLARE_API_TOKEN` with permission to deploy Workers scripts and assets in the target account.
4. Confirm the Worker serves `/`, `/sw.js`, `/scramjet-engine/scramjet-all.js`, `/bare-mux/bare-mux.js`, and both files under `/transport/`.

## Important notes

- The repo's `package.json` is valid JSON. The prior build error was caused by unquoted values in the old `keywords` field. If the same parser error appears, Cloudflare is still building the old branch/commit.
- Do not set a build output directory such as `dist`: this project does not generate one.
- Do not add a Pages Functions directory or a Worker entrypoint. This is deliberately an assets-only Worker.
- `cf deploy .` uses the Cloudflare CLI's documented static-directory deployment mode. Its default ignore rules exclude project metadata such as `package.json`; the site assets remain available.
- This deployment setup does not implement the planned CORS, WebTransport, or WebRTC adapters. Those remain browser-side transport roadmap work.
