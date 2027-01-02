# Zoya7 Lobby (PWA)

Single-screen, landscape-first casino lobby design: non-zoomable, no vertical
scrolling, horizontal game rail only. Front-end design/demo state only.

## Files
- `index.html` — the lobby (assets inlined)
- `manifest.webmanifest` — PWA manifest (standalone, landscape, icons embedded)
- `sw.js` — service worker (cache-first shell, offline after first visit)

## Install / Add to Home Screen
Serve this folder over HTTPS (e.g. GitHub Pages), open it on the phone, then:
- Android/Chrome: tap **Install App** in the lobby, or ⋮ → Install app
- iPhone/Safari: Share → Add to Home Screen

It then opens fullscreen from the home screen with no browser chrome.
