# Neon Hand Studio

A responsive, browser-based hand tracking playground using MediaPipe Tasks Vision, Canvas 2D particles and a Three.js energy orb.

## Run on a computer

Camera access requires a secure context. Do not open `index.html` by double-clicking it.

**VS Code:** Open this folder, use the Live Server extension, then open the local URL (usually `http://127.0.0.1:5500`).

**Python:** In this folder run `python -m http.server 8000`, then visit `http://localhost:8000`.

## Run on a phone

For camera access, open the app using an **HTTPS** address. Deploy the extracted folder to an HTTPS static host such as GitHub Pages or Netlify. Plain `http://192.168...` LAN addresses are generally not treated as secure contexts by mobile browsers.

## Features
- MediaPipe Hand Landmarker, configured for up to two hands
- Heuristic recognition: open palm, fist, pinch, peace sign and thumbs up
- Gesture-reactive neon particle trails and bursts
- Three.js wireframe orb on pinch
- Skeleton overlay, FPS and hand count
- Theme and particle intensity controls
- Camera permission handling and stream cleanup

## Notes
- Internet is required to load MediaPipe, its model, Three.js and web fonts from CDNs.
- Gesture recognition is heuristic, not a trained gesture classifier. Accuracy varies with hand orientation, lighting and camera angle; thumbs-up and open-palm detection may need tuning.
- Performance depends on the device and browser. Disable the 3D orb or lower particle intensity on slower phones.
- Camera frames are processed locally in the browser; this app does not upload video.
- Before production use, test on target devices, pin/audit dependencies and verify browser compatibility.
