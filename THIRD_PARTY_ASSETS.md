# Local-only assets

The original desktop setup used recordings extracted from a locally installed copy of Kerbal Space Program. Those WAV files remain on this machine in `public/audio/` for local playback.

They are excluded from Git by `.gitignore` and from Cloudflare Workers uploads by `public/.assetsignore`. They are not included in this repository's distributable assets. The public website uses the game's procedural Web Audio soundtrack instead.

Historical reference photographs and old development tools, if retained, belong under the ignored local `archive/` folder. No SSH keys, authentication tokens or account credentials belong in this repository.
