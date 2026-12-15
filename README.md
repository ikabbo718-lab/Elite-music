# Elite Music

A lightweight, local-first music player PWA built with plain HTML, CSS, and JavaScript ES modules.

## Features

- Import multiple audio files from your device.
- Store audio Blobs and song metadata in IndexedDB.
- Play, pause, previous, next, seek, volume, shuffle, and repeat.
- Media Session API controls where supported by the browser/OS.
- Create, rename, delete, and manage playlists.
- Search, sort, and favorite songs.
- Offline app shell through a Service Worker.
- Storage usage estimate and clear-local-library action.
- Install prompt support where the browser exposes it.

## Run locally

Service workers and ES modules require a secure context. Use GitHub Pages or a local development server; opening `index.html` directly with `file://` will not provide full PWA functionality.

A simple local server can be started with Python:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000` in your browser.

## Publish to GitHub Pages

1. Create a repository named `Elite-music`.
2. Upload the contents of this project to the repository root (not the enclosing folder).
3. Open **Settings → Pages**.
4. Under Build and deployment, select **Deploy from a branch**.
5. Select the `main` branch and `/ (root)`, then save.
6. Wait for GitHub Pages to publish the site.

The project uses relative paths so it can be served from a repository subpath such as `https://username.github.io/Elite-music/`.

## Storage and privacy

This starter version is local-only. Imported audio files and playlists are stored in the current browser's IndexedDB on the current device. Nothing is uploaded to a server.

Browser storage quotas and eviction policies vary. The Storage API estimate is approximate, and browsers may clear site data under storage pressure. Keep a separate backup of important audio files.

## Supported audio

Playback depends on the browser's supported codecs. MP3 and common browser-supported audio formats are recommended. A file picker accepting `audio/*` does not guarantee that every selected codec can be decoded.

## Notes

- The app shell is cached after the first successful online load.
- Songs imported into IndexedDB remain available offline as long as the browser retains the site's storage.
- The Media Session API and install prompt are browser-dependent.
- This project does not include accounts, cloud uploads, online music catalogs, or cross-device synchronization.
