import { HandTracker } from './hand-tracking.js';
import { center, recognizeGesture } from './gesture-recognition.js';
import { ParticleSystem } from './particle-system.js';
import { OrbEffect } from './effects.js';

const $ = id => document.getElementById(id);
const video = $('video');
const stage = $('stage');
const canvas = $('fx');
const ctx = canvas.getContext('2d');
const tracker = new HandTracker(video, model => $('model').textContent = `AI model: ${model}`);
const particles = new ParticleSystem(canvas);
const orb = new OrbEffect(stage);
const tips = [4, 8, 12, 16, 20];
const colors = ['#ffe14d', '#5dff7a', '#3fe0ff', '#7b7bff', '#ff4fd8'];
const shape = [[0, 4], [4, 8], [8, 12], [12, 16], [16, 20], [20, 0], [0, 5], [5, 9], [9, 13], [13, 17], [17, 0], [5, 4], [5, 8], [9, 12], [13, 16], [17, 20]];
const chains = [
  { colorIndex: 0, links: [[0, 1], [1, 2], [2, 3], [3, 4]], tip: 4 },
  { colorIndex: 1, links: [[0, 5], [5, 6], [6, 7], [7, 8]], tip: 8 },
  { colorIndex: 2, links: [[5, 9], [9, 10], [10, 11], [11, 12]], tip: 12 },
  { colorIndex: 3, links: [[9, 13], [13, 14], [14, 15], [15, 16]], tip: 16 },
  { colorIndex: 4, links: [[13, 17], [17, 18], [18, 19], [19, 20]], tip: 20 }
];
const palettes = {
  cyan: ['#4de9ff', '#00d9ff', '#00bfff', '#0080ff', '#4d94ff', '#b8fbff'],
  violet: ['#a477ff', '#b895ff', '#c084ff', '#d06fff', '#e05aff', '#e5c5ff'],
  fire: ['#ff8a55', '#ffa055', '#ffb855', '#ffd055', '#ffe055', '#ffe0a6'],
  green: ['#39ff14', '#55ff39', '#71ff39', '#8dff39', '#a9ff39', '#aaff80'],
  pink: ['#ff00ff', '#ff33ff', '#ff66ff', '#ff99ff', '#ffccff', '#ff80ff']
};
let running = false;
let raf = 0;
let last = performance.now();
let fps = 0;
let theme = 'cyan';
let glow = true;
let viewWidth = 0;
let viewHeight = 0;
let lastBurst = { burst: 0, ring: 0, strobe: 0 };
function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y, (a.z || 0) - (b.z || 0));
}

function spread(landmarks) {
  const palmWidth = distance(landmarks[0], landmarks[9]);
  if (palmWidth < 0.001) return 0;
  let gaps = 0;
  for (let i = 0; i < tips.length - 1; i++) gaps += distance(landmarks[tips[i]], landmarks[tips[i + 1]]);
  return Math.min(100, Math.round(gaps / (tips.length - 1) / palmWidth * 100));
}

function resize() {
  const rect = stage.getBoundingClientRect();
  viewWidth = rect.width;
  viewHeight = rect.height;
  particles.resize(viewWidth, viewHeight, Math.min(devicePixelRatio || 1, 2));
  orb.resize();
}

function drawSegment(landmarks, start, end, color, width, blur) {
  ctx.beginPath();
  ctx.moveTo((1 - landmarks[start].x) * viewWidth, landmarks[start].y * viewHeight);
  ctx.lineTo((1 - landmarks[end].x) * viewWidth, landmarks[end].y * viewHeight);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
  ctx.stroke();
}

function drawConnections(hands, now) {
  if (hands.length === 0) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let hand = 0; hand < hands.length; hand++) {
    const landmarks = hands[hand];
    const outlineColor = hand === 0 ? colors[0] : colors[4];
    for (const [start, end] of shape) drawSegment(landmarks, start, end, outlineColor, 1.7, 13);
  }

  if (hands.length === 2) {
    for (let i = 0; i < tips.length; i++) {
      const color = palettes[theme][i];
      ctx.beginPath();
      ctx.moveTo((1 - hands[0][tips[i]].x) * viewWidth, hands[0][tips[i]].y * viewHeight);
      ctx.lineTo((1 - hands[1][tips[i]].x) * viewWidth, hands[1][tips[i]].y * viewHeight);
      ctx.strokeStyle = color;
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.shadowColor = color;
      ctx.shadowBlur = 19 + Math.sin(now * 0.004 + i) * 4;
      ctx.stroke();
    }
  } else {
    const landmarks = hands[0];
    for (let i = 0; i < tips.length; i++) {
      for (let j = i + 1; j < tips.length; j++) {
        ctx.beginPath();
        ctx.moveTo((1 - landmarks[tips[i]].x) * viewWidth, landmarks[tips[i]].y * viewHeight);
        ctx.lineTo((1 - landmarks[tips[j]].x) * viewWidth, landmarks[tips[j]].y * viewHeight);
        ctx.strokeStyle = colors[i];
        ctx.lineWidth = 1.8;
        ctx.lineCap = 'round';
        ctx.shadowColor = colors[i];
        ctx.shadowBlur = 14;
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

function drawSkeleton(hands) {
  if (!$('skeleton').checked || hands.length === 0) return;
  const palette = palettes[theme];
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const landmarks of hands) {
    for (const chain of chains) {
      for (const [start, end] of chain.links) {
        drawSegment(landmarks, start, end, palette[chain.colorIndex], 2.5, 12);
      }
    }
    for (let i = 0; i < landmarks.length; i++) {
      const isTip = i === 4 || i === 8 || i === 12 || i === 16 || i === 20;
      const tipColor = isTip ? palette[tips.indexOf(i)] : palette[5];
      const x = (1 - landmarks[i].x) * viewWidth;
      const y = landmarks[i].y * viewHeight;
      ctx.beginPath();
      ctx.arc(x, y, isTip ? 3.7 : 2.4, 0, Math.PI * 2);
      ctx.fillStyle = tipColor;
      ctx.shadowColor = tipColor;
      ctx.shadowBlur = isTip ? 16 : 9;
      ctx.fill();
    }
  }
  ctx.restore();
}

function updateHud(hands, gestures) {
  $('hands').textContent = hands.length;
  $('tracking').textContent = hands.length ? 'TRACKING ACTIVE' : 'SEARCHING FOR HANDS';
  $('hud-gestures').textContent = hands.length
    ? hands.map((_, i) => `H${i + 1} ${gestures[i]}`).join(' · ')
    : 'None';
  $('hud-spread').textContent = hands.length ? `${spread(hands[0])}%` : '0%';
  $('gesture').textContent = hands.length ? `${gestures[0].toUpperCase()} DETECTED` : '';
}

function render(now) {
  if (!running) return;
  raf = requestAnimationFrame(render);
  const delta = now - last;
  last = now;
  if (delta > 0) fps = fps * 0.9 + (1000 / delta) * 0.1;
  $('fps').textContent = Math.round(fps);

  const result = tracker.detect();
  const hands = result?.landmarks || [];
  const gestures = [];
  for (const landmarks of hands) gestures.push(recognizeGesture(landmarks));
  updateHud(hands, gestures);

  if (hands.length) {
    $('welcome').classList.add('hidden');
    for (let i = 0; i < hands.length; i++) {
      const point = center(hands[i]);
      const x = (1 - point.x) * viewWidth;
      const y = point.y * viewHeight;
      particles.trail(x, y, gestures[i]);
      if ((gestures[i] === 'open' || gestures[i] === 'peace') && now - lastBurst.burst > 500) {
        particles.burst(x, y, gestures[i] === 'open' ? 38 : 22, 1.2);
        lastBurst.burst = now;
      }
      if (gestures[i] === 'peace' && now - lastBurst.ring > 450) {
        particles.ring(x, y);
        lastBurst.ring = now;
      }
      if (gestures[i] === 'rock' && now - lastBurst.strobe > 300) {
        particles.strobe(x, y);
        lastBurst.strobe = now;
      }
    }
  }

  if ($('particles').checked) particles.draw();
  else ctx.clearRect(0, 0, viewWidth, viewHeight);
  drawConnections(hands, now);
  drawSkeleton(hands);

  const firstHand = hands[0];
  if (firstHand) {
    const point = center(firstHand);
    orb.render((1 - point.x) * viewWidth, point.y * viewHeight, gestures[0], now);
  } else {
    orb.render(0, 0, 'none', now);
  }
  stage.classList.toggle('glow', glow && hands.length > 0);
  document.querySelector('.tracking-badge').classList.toggle('active', hands.length > 0);
}

async function start() {
  if (running) return;
  $('start').disabled = true;
  $('status').textContent = 'Starting camera…';
  $('help').textContent = 'Requesting camera and loading hand tracking…';
  try {
    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    await tracker.start(isMobile ? 'user' : 'user');
    if (isMobile) {
      const track = tracker.stream.getVideoTracks()[0];
      track.applyConstraints({ width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 24, max: 24 } });
    }
    running = true;
    $('status').textContent = 'Camera active';
    $('dot').classList.add('active');
    $('stop').disabled = false;
    $('start').disabled = false;
    $('start').innerHTML = '<span>✓</span> Camera ready';
    $('help').textContent = 'Show one or both hands. Try bringing your fingertips together.';
    last = performance.now();
    raf = requestAnimationFrame(render);
  } catch (error) {
    tracker.stop();
    console.error(error);
    $('status').textContent = 'Camera unavailable';
    $('help').textContent = error.name === 'NotAllowedError'
      ? 'Camera permission denied. Allow camera access in browser settings.'
      : error.message || 'Could not start camera. Check permissions and internet connection.';
    $('start').disabled = false;
  }
}

function stop() {
  running = false;
  cancelAnimationFrame(raf);
  tracker.stop();
  particles.items.length = 0;
  orb.orb.visible = false;
  ctx.clearRect(0, 0, viewWidth, viewHeight);
  stage.classList.remove('glow');
  document.querySelector('.tracking-badge').classList.remove('active');
  $('start').disabled = false;
  $('start').innerHTML = '<span>▶</span> Start camera';
  $('stop').disabled = true;
  $('status').textContent = 'Camera stopped';
  $('dot').classList.remove('active');
  $('welcome').classList.remove('hidden');
  $('tracking').textContent = 'WAITING FOR CAMERA';
  $('hands').textContent = '0';
  $('fps').textContent = '--';
  $('hud-gestures').textContent = 'Waiting';
  $('hud-spread').textContent = '--%';
  $('gesture').textContent = '';
  $('model').textContent = 'AI model: not loaded';
}

function createSnapshotPanel() {
  const panel = document.createElement('div');
  panel.className = 'snap-panel';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Camera snapshot');
  const image = document.createElement('img');
  image.alt = 'Snapshot of the live hand effects';
  image.id = 'snap-img';
  const actions = document.createElement('div');
  actions.className = 'snap-actions';
  const download = document.createElement('button');
  download.textContent = 'Download image';
  const close = document.createElement('button');
  close.textContent = 'Close';
  close.addEventListener('click', () => panel.classList.remove('open'));
  download.addEventListener('click', () => {
    const link = document.createElement('a');
    link.download = 'handconnect-snapshot.png';
    link.href = image.src;
    link.click();
  });
  actions.append(download, close);
  panel.append(image, actions);
  document.body.append(panel);
  return panel;
}

function snapshot() {
  if (!running) {
    $('help').textContent = 'Start the camera before taking a snapshot.';
    return;
  }
  const rect = stage.getBoundingClientRect();
  const ratio = Math.min(devicePixelRatio || 1, 2);
  const output = document.createElement('canvas');
  output.width = Math.round(rect.width * ratio);
  output.height = Math.round(rect.height * ratio);
  const outputContext = output.getContext('2d');
  const videoRatio = video.videoWidth / video.videoHeight;
  const stageRatio = rect.width / rect.height;
  let sx = 0, sy = 0, sw = video.videoWidth, sh = video.videoHeight;
  if (videoRatio > stageRatio) {
    sw = video.videoHeight * stageRatio;
    sx = (video.videoWidth - sw) / 2;
  } else {
    sh = video.videoWidth / stageRatio;
    sy = (video.videoHeight - sh) / 2;
  }
  outputContext.fillStyle = '#080b12';
  outputContext.fillRect(0, 0, output.width, output.height);
  outputContext.globalAlpha = 0.8;
  outputContext.translate(output.width, 0);
  outputContext.scale(-1, 1);
  outputContext.drawImage(video, sx, sy, sw, sh, 0, 0, output.width, output.height);
  outputContext.setTransform(1, 0, 0, 1, 0, 0);
  outputContext.globalAlpha = 1;
  outputContext.drawImage(canvas, 0, 0, output.width, output.height);
  const panel = document.querySelector('.snap-panel') || createSnapshotPanel();
  $('snap-img').src = output.toDataURL('image/png');
  panel.classList.add('open');
}

$('start').addEventListener('click', start);
$('stop').addEventListener('click', stop);
$('snap').addEventListener('click', snapshot);
$('camera-flip').addEventListener('click', async () => {
  if (!running) return;
  $('camera-flip').disabled = true;
  $('camera-flip').textContent = '↻';
  try {
    await tracker.flip();
    $('status').textContent = tracker.facingMode === 'user' ? 'Front camera' : 'Rear camera';
  } catch (error) {
    console.error(error);
    $('help').textContent = 'Could not flip camera.';
  } finally {
    $('camera-flip').disabled = false;
  }
});
$('intensity').addEventListener('input', event => {
  particles.intensity = Number(event.target.value);
  $('intensityValue').textContent = `${event.target.value}%`;
});
$('orbToggle').addEventListener('change', event => orb.enabled = event.target.checked);
$('glowToggle').addEventListener('change', event => {
  glow = event.target.checked;
  if (!glow) stage.classList.remove('glow');
});
$('panel-toggle').addEventListener('click', event => {
  const panel = document.querySelector('.panel');
  const collapsed = panel.classList.toggle('collapsed');
  event.currentTarget.textContent = collapsed ? '+' : '−';
  event.currentTarget.setAttribute('aria-label', collapsed ? 'Show controls' : 'Hide controls');
  event.currentTarget.title = collapsed ? 'Show controls' : 'Hide controls';
});
document.querySelectorAll('[data-theme]').forEach(button => {
  button.addEventListener('click', () => {
    document.querySelector('.theme.selected')?.classList.remove('selected');
    button.classList.add('selected');
    theme = button.dataset.theme;
    particles.theme = theme;
    orb.setTheme(theme);
  });
});
addEventListener('resize', resize);
addEventListener('pagehide', stop);
resize();
