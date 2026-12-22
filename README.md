# HandConnect × Neon Hand Studio

A browser-based hand-tracking experience centered on the HandConnect project: fingertips connect with bright neon lines, while the Neon Hand Studio controls add gesture-reactive particles, a pinch orb, themes and snapshots.

## Run locally

Camera access requires HTTPS or `localhost`. Do not open `index.html` directly from disk.

- **VS Code:** Open this folder and start it with the Live Server extension.
- **Python:** Run `python -m http.server 8000` in this folder and open `http://localhost:8000`.
- **Phone:** Deploy the folder to an HTTPS static host such as GitHub Pages or Netlify.

## Included

- MediaPipe Hand Landmarker, configured to track up to two hands
- Colored hand outlines and skeleton landmarks
- Matching fingertip connections between two hands; a fingertip light web for one hand
- Live hand count, FPS, gesture and estimated fingertip spread
- Gesture-reactive neon particles and a Three.js orb on pinch
- Color themes, effect toggles, particle intensity and downloadable snapshots
- Local camera processing; video is not uploaded

MediaPipe, its model, Three.js and web fonts load from CDNs, so an internet connection is required. Gesture recognition is heuristic and can vary with camera angle, lighting and hand orientation. Test on target devices before production use.
