# 坎巴拉火车计划 · Huoche

A WebGL railway construction and driving game. The complete application lives in `public/index.html`; it needs no backend or build step. Creative mode, weather, scenery, sound synthesis and browser-local saves are included.

The route streams new terrain and varied stations as you travel, retires distant geometry, and preserves increasing world distance. Rendering uses a floating origin for long journeys. Large stations have eight tracks. Request an arrival track from the local simulated dispatcher; the granted route controls the turnout path and entry signal. Optional Chinese speech and ATP braking provide approach and overspeed notices in normal mode; creative mode bypasses enforcement. Speech availability depends on the browser's installed voices. CRH380A, CR400AF, CR400BF and CRH2A-inspired nose profiles can be selected in the dispatch panel; these are procedural approximations, not engineering replicas.

## Run locally

Install Node.js 22 or newer, then:

```sh
npm install
npm run dev
```

Open http://127.0.0.1:4173. You can also open `public/index.html` directly. Saves belong to the browser and origin: the desktop file, localhost and a deployed website have separate saves.

## Checks

```sh
npm run check
npx playwright install chromium
npm test
npm run test:stream
```

`GAME_URL` can select an already-running HTTP preview for browser tests. `CHROME_PATH` optionally selects an installed Chrome executable.

## Deploy to Cloudflare Workers

This project uses Workers Static Assets, configured by `wrangler.jsonc`.

From your machine:

```sh
npm install
npx wrangler login
npm run deploy:check
npm run deploy
```

Or connect **zhangjianshe/huoche** in Cloudflare's Workers Git integration. Use:

- Production branch: `main`
- Root directory: repository root
- Build command: `npm run check`
- Deploy command: `npx wrangler deploy`

Cloudflare supplies the deployment URL after successful deployment. No Cloudflare credentials are committed here.

## Assets and development history

- `public/`: deployable game and icon.
- `scripts/`: portable preview and validation tools.
- `tests/`: browser smoke test.
- `archive/`: local-only old game versions and historical development scripts. These scripts retain old machine paths and are not the current build pipeline.
- `public/audio/`: optional local KSP recordings, excluded from Git and Workers uploads.

The hosted game uses its generated soundtrack. Local KSP recordings can be used when playing from a file or localhost; they are not licensed as part of this repository. See `THIRD_PARTY_ASSETS.md`.

For future changes, edit `public/index.html`, run the checks, then commit and push. No generated rebuild is needed.
