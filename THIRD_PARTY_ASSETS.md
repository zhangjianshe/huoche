# Local-only assets

The original desktop setup used recordings extracted from a locally installed copy of Kerbal Space Program. Those WAV files remain on this machine in `public/audio/` for local playback.

They are excluded from Git by `.gitignore` and from Cloudflare Workers uploads by `public/.assetsignore`. They are not included in this repository's distributable assets. The public website leaves background music off when original recordings are unavailable.

Historical reference photographs and old development tools, if retained, belong under the ignored local `archive/` folder. No SSH keys, authentication tokens or account credentials belong in this repository.

The Windows installer copies the user’s existing local WAV files into the app data audio directory solely for local playback; they are not bundled in the public portable ZIP.

The native desktop package uses the official Microsoft.Web.WebView2 SDK (1.0.4370.26), including its managed controls and x64 loader. Its supplied LICENSE.txt is copied to distributable packages as WebView2-LICENSE.txt. The system WebView2 Runtime is used but not redistributed. See https://www.nuget.org/packages/Microsoft.Web.WebView2/1.0.4370.26 .
