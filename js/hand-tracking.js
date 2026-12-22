import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';

export class HandTracker {
  constructor(video, onStatus = () => {}) {
    this.video = video;
    this.onStatus = onStatus;
    this.stream = null;
    this.landmarker = null;
    this.lastTime = -1;
    this.lastResult = null;
    this.running = false;
    this.facingMode = 'user';
  }

  async start(facingMode = 'user') {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error('Camera access needs HTTPS or localhost in a modern browser.');
    }
    this.facingMode = facingMode;
    this.onStatus('requesting camera');
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: this.facingMode,
          width: { ideal: 1280 },
          height: { ideal: 720 },
          frameRate: { ideal: 30, max: 30 }
        }
      });
      await new Promise((resolve, reject) => {
        const loaded = () => {
          cleanup();
          resolve();
        };
        const failed = () => {
          cleanup();
          reject(new Error('Could not load camera stream.'));
        };
        const cleanup = () => {
          this.video.removeEventListener('loadedmetadata', loaded);
          this.video.removeEventListener('error', failed);
        };
        this.video.addEventListener('loadedmetadata', loaded, { once: true });
        this.video.addEventListener('error', failed, { once: true });
        this.video.srcObject = this.stream;
        if (this.video.readyState >= 1) loaded();
      });
      await this.video.play();
      this.onStatus('loading MediaPipe model');
      const vision = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'
      );
      const options = {
        runningMode: 'VIDEO',
        numHands: 2,
        minHandDetectionConfidence: 0.55,
        minHandPresenceConfidence: 0.5,
        minTrackingConfidence: 0.5
      };
      const modelAssetPath = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
      try {
        this.landmarker = await HandLandmarker.createFromOptions(vision, {
          ...options,
          baseOptions: { modelAssetPath, delegate: 'GPU' }
        });
      } catch {
        this.landmarker = await HandLandmarker.createFromOptions(vision, {
          ...options,
          baseOptions: { modelAssetPath }
        });
      }
      this.running = true;
      this.onStatus('ready');
    } catch (error) {
      this.stop();
      throw error;
    }
  }

  async flip() {
    const next = this.facingMode === 'user' ? 'environment' : 'user';
    this.stop();
    await this.start(next);
  }

  detect() {
    if (!this.running || !this.landmarker || this.video.readyState < 2) return null;
    if (this.video.currentTime === this.lastTime) return this.lastResult;
    this.lastTime = this.video.currentTime;
    this.lastResult = this.landmarker.detectForVideo(this.video, performance.now());
    return this.lastResult;
  }

  stop() {
    this.running = false;
    this.landmarker?.close();
    this.landmarker = null;
    this.stream?.getTracks().forEach(track => track.stop());
    this.stream = null;
    this.video.pause();
    this.video.srcObject = null;
    this.lastTime = -1;
    this.lastResult = null;
  }
}
