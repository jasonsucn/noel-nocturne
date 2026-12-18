import { clamp, mix, smooth } from './geometry.js';
import { createRenderer } from './renderer.js';
import { createPoster } from './fallback.js';
import { createChimes } from './chime.js';

const host = document.getElementById('nocturne');
let canvas = document.getElementById('scene');
const motionQuery = matchMedia('(prefers-reduced-motion: reduce)');
const params = new URLSearchParams(location.search);
const shot = document.querySelector('script[type="module"][src]') && params.has('cue') ? Number(params.get('cue')) : NaN;
const $ = (id) => document.getElementById(id);
const kindle = $('kindle'), soundButton = $('sound'), motionButton = $('motion');
const wishDialog = $('wish-dialog'), wishText = $('wish-text'), wishCommit = $('wish-commit');
const chimes = createChimes();
const state = { time: 1.04, yaw: .105, tilt: 0, lean: 0, warm: 0, flow: -.17, burst: 0, pulseAge: -1, dolly: 0, wish: '' };
let engine, poster = false, paused = motionQuery.matches || params.has('still'), audible = false;
let running = false, stage = 'quiet', elapsed = 0, last = 0, raf = 0, quality = 1;
let yaw = .105, tilt = 0, lean = 0, velocity = 0;
let gesture = null, dirty = true, manualMotion = false;
let frameSum = 0, frameCount = 0, lowBuckets = 0, highBuckets = 0, fpsSample = 0;

function setPhase(next) {
  stage = next; host.dataset.phase = next;
  const text = next === 'rising' ? ['II', 'THE FIRST LIGHT', '金光升起中', 'FOLLOW THE LIGHT']
    : next === 'lit' ? [state.wish ? 'III' : 'II', state.wish ? 'A WISH IN BRASS' : 'A GLOW TO KEEP', '再点亮一次', 'REPLAY THE LIGHT']
      : ['I', 'THE QUIET HOUR', '点亮圣诞', 'KINDLE THE TREE'];
  $('chapter-no').textContent = text[0]; $('chapter-title').textContent = text[1];
  $('kindle-label').textContent = text[2]; $('action-caption').textContent = text[3];
  kindle.disabled = false;
  $('wish-open').hidden = next !== 'lit';
  $('wish-open').textContent = state.wish ? '改写祝福' : '刻一句祝福';
  if (next === 'rising') kindle.setAttribute('aria-disabled', 'true');
  else kindle.removeAttribute('aria-disabled');
  if (next !== 'rising') {
    $('note').replaceChildren(document.createTextNode(next === 'lit' ? '圣诞快乐。' : '唤醒这只圣诞音乐匣，'), Object.assign(document.createElement('br'), { className: 'desktop-break' }), document.createTextNode(next === 'lit' ? '愿每一个寒夜，都有光为你而来。' : '让一束光从松枝升起，落进寒夜里。'));
  }
  if (next === 'rising') $('stage-status').textContent = '音乐匣正在点亮。';
  if (next === 'lit') $('stage-status').textContent = '圣诞快乐。愿每一个寒夜，都有光为你而来。';
}

function settleLight() {
  Object.assign(state, { flow: 1.19, warm: .88, dolly: .14, burst: 0, pulseAge: -1 });
  setPhase('lit');
}

function light() {
  if (!running || stage === 'rising') return;
  if (paused || poster) { settleLight(); chimes.strike(true); invalidate(); return; }
  elapsed = 0;
  Object.assign(state, { flow: -.17, warm: 0, dolly: 0, burst: 0, pulseAge: -1 });
  setPhase('rising'); chimes.strike(); invalidate();
}

function animateLight(dt) {
  elapsed += dt;
  const climb = clamp((elapsed - .08) / 3.19);
  state.flow = mix(-.104, 1.19, .90 * climb + .10 * smooth(0, 1, climb));
  state.pulseAge = elapsed - 3.23;
  state.burst = smooth(.0, .095, state.pulseAge) * Math.exp(-1.93 * Math.max(0, state.pulseAge));
  state.warm = clamp(.88 * smooth(.21, 3.48, elapsed) + .17 * state.burst);
  state.dolly = smooth(.18, 3.2, elapsed) * (1 - .86 * smooth(3.43, 5.25, elapsed));
  host.style.setProperty('--progress', `${Math.floor(clamp(elapsed / 5.27) * 100)}%`);
  if (elapsed >= 5.27) settleLight();
}

function rescale() {
  if (!engine) return;
  const b = host.getBoundingClientRect();
  if (b.width < 2 || b.height < 2) return;
  engine.resize(b.width, b.height, paused ? 1 : quality);
  invalidate();
}

function frame(now) {
  raf = 0;
  if (!running || document.hidden) { last = 0; return; }
  const dt = last ? clamp((now - last) * .001, .001, .20) : 1 / 60;
  last = now;
  if (!paused && !poster) {
    state.time += Math.min(dt, .047);
    if (stage === 'rising') animateLight(dt);
    if (!gesture && Math.abs(velocity) > .0001) { yaw += velocity * Math.min(2.25, dt * 60); velocity *= Math.exp(-6.6 * dt); }
    const friction = 1 - Math.exp(-15.5 * dt);
    state.yaw = mix(state.yaw, yaw, friction); state.tilt = mix(state.tilt, tilt, friction);
    state.lean = mix(state.lean, lean, friction);
    frameSum += dt; frameCount++;
    if (frameSum >= 1.1) {
      fpsSample = frameCount / frameSum;
      canvas.dataset.fps = fpsSample.toFixed(1);
      lowBuckets = fpsSample < 38 ? lowBuckets + 1 : Math.max(0, lowBuckets - 1);
      const steady = !gesture && stage !== 'rising' && Math.abs(yaw - state.yaw) < .002;
      highBuckets = fpsSample >= 54 && steady && quality < 1 ? highBuckets + 1 : 0;
      frameSum = 0; frameCount = 0;
      if (lowBuckets >= 2 && quality > .705) { quality = Math.max(.70, quality * .86); lowBuckets = 0; rescale(); }
      else if (highBuckets >= 4) { quality = Math.min(1, quality * 1.14); highBuckets = 0; rescale(); }
    }
  } else {
    state.yaw = yaw; state.tilt = tilt; state.lean = lean;
  }
  if (dirty || (!paused && !poster)) { dirty = false; engine.render(state); }
  host.dataset.view = state.yaw.toFixed(3);
  if (!paused && !poster) invalidate();
  else last = 0;
}

function invalidate() {
  dirty = true;
  if (running && !raf && !document.hidden) raf = requestAnimationFrame(frame);
}

function setMotion(next) {
  const wasPaused = paused;
  paused = next;
  host.dataset.motion = paused ? 'paused' : 'playing';
  motionButton.setAttribute('aria-pressed', String(paused));
  motionButton.setAttribute('aria-label', paused ? '恢复环境动效' : '暂停环境动效');
  motionButton.title = paused ? '恢复环境动效' : '暂停环境动效';
  if (paused && stage === 'rising') settleLight();
  if (paused) velocity = 0;
  if (wasPaused !== paused) rescale();
  invalidate();
}

function resetView() {
  yaw = .105 + Math.round((state.yaw - .105) / (2 * Math.PI)) * 2 * Math.PI;
  tilt = 0; lean = 0; velocity = 0;
  invalidate();
}

function controls() {
  canvas.setAttribute('aria-describedby', 'stage-keys');
  canvas.addEventListener('pointerdown', (ev) => {
    if (!ev.isPrimary || (ev.pointerType === 'mouse' && ev.button !== 0)) return;
    gesture = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, at: performance.now(), moved: 0 };
    velocity = 0; lean = 0;
    canvas.setPointerCapture(ev.pointerId);
  });
  canvas.addEventListener('pointermove', (ev) => {
    if (gesture && ev.pointerId === gesture.id) {
      const x = ev.clientX - gesture.x, y = ev.clientY - gesture.y, now = performance.now();
      const k = host.clientWidth <= 860 ? .010 : .0071;
      yaw += x * k;
      if (ev.pointerType !== 'touch') tilt = clamp(tilt + y * .009, -.92, .94);
      if (!paused) velocity = clamp(x * k * 14 / Math.max(10, now - gesture.at), -.16, .16);
      gesture = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, at: now, moved: gesture.moved + Math.abs(x) };
      invalidate();
    } else if (ev.pointerType === 'mouse' && !paused) {
      lean = clamp((ev.clientX / Math.max(1, host.clientWidth) - .62) * 1.05, -.56, .49);
    }
  });
  function release(ev) {
    if (!gesture || ev.pointerId !== gesture.id) return;
    if (ev.type !== 'pointerup' || performance.now() - gesture.at > 94 || gesture.moved < 4) velocity = 0;
    gesture = null;
  }
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(ev, release);
  canvas.addEventListener('pointerleave', () => { if (!gesture) lean = 0; });
  canvas.addEventListener('keydown', (ev) => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home'].includes(ev.key)) return;
    ev.preventDefault(); velocity = 0;
    if (ev.key === 'ArrowLeft') yaw -= .27;
    else if (ev.key === 'ArrowRight') yaw += .27;
    else if (ev.key === 'ArrowUp') tilt = clamp(tilt - .16, -.92, .94);
    else if (ev.key === 'ArrowDown') tilt = clamp(tilt + .16, -.92, .94);
    else resetView();
    invalidate();
  });
  $('reset-view').addEventListener('click', resetView);
}

function usePoster(reason) {
  if (poster) return;
  console.info('Noël Nocturne: still scene', reason);
  poster = true;
  const next = document.createElement('canvas');
  next.id = canvas.id; next.className = canvas.className;
  next.setAttribute('role', 'img'); next.setAttribute('aria-label', canvas.getAttribute('aria-label'));
  canvas.replaceWith(next); canvas = next;
  engine = createPoster(canvas);
  motionButton.hidden = true; $('view-controls').hidden = true; $('poster-tag').hidden = false;
  if (stage === 'rising') settleLight();
  else $('stage-status').textContent = '已切换为静景模式，仍可点亮圣诞。';
  host.dataset.renderer = 'poster';
}

kindle.addEventListener('click', light);
function commitWish(text) {
  state.wish = text;
  host.dataset.engraved = text ? 'yes' : 'no';
  wishDialog.close();
  resetView(); setPhase('lit');
  $('stage-status').textContent = text ? `已将祝福刻在匣身：${text}` : '已抹去匣身的祝福。';
  invalidate();
}
$('wish-open').addEventListener('click', () => {
  wishText.value = state.wish;
  wishCommit.disabled = !state.wish;
  $('wish-clear').hidden = !state.wish;
  wishDialog.showModal();
});
wishText.addEventListener('input', () => { wishCommit.disabled = !wishText.value.trim(); });
$('wish-form').addEventListener('submit', (ev) => {
  ev.preventDefault();
  const text = wishText.value.trim().slice(0, 22);
  if (text) commitWish(text);
});
$('wish-clear').addEventListener('click', () => commitWish(''));
$('wish-cancel').addEventListener('click', () => wishDialog.close());
motionButton.addEventListener('click', () => { manualMotion = true; setMotion(!paused); });
motionQuery.addEventListener('change', (ev) => { if (!manualMotion) setMotion(ev.matches); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (raf) cancelAnimationFrame(raf);
    raf = 0; last = 0; frameCount = 0; frameSum = 0;
    if (audible) chimes.setEnabled(false).catch(() => {});
  } else {
    if (audible) chimes.setEnabled(true, false).catch(() => {});
    invalidate();
  }
});

function showSound(active) {
  soundButton.setAttribute('aria-pressed', String(active));
  soundButton.setAttribute('aria-label', active ? '关闭声音' : '开启声音');
  soundButton.title = active ? '关闭声音' : '开启声音';
  $('sound-label').textContent = active ? '声音开' : '声音关';
}

function soundUnavailable() {
  soundButton.disabled = true; soundButton.setAttribute('aria-pressed', 'false');
  soundButton.setAttribute('aria-label', '声音不可用'); soundButton.title = '声音不可用';
  $('sound-label').textContent = '声音 —';
}

if (!chimes.available) soundUnavailable();
soundButton.addEventListener('click', async () => {
  soundButton.disabled = true;
  try {
    audible = await chimes.setEnabled(!audible);
    showSound(audible);
    soundButton.disabled = false;
    if (audible && stage === 'rising') chimes.strike(true);
  } catch { audible = false; soundUnavailable(); }
});

requestAnimationFrame(() => {
  try {
    if (params.has('poster')) throw new Error('Poster preview');
    engine = createRenderer(canvas); host.dataset.renderer = 'webgl';
    canvas.addEventListener('webglcontextlost', (ev) => { ev.preventDefault(); usePoster('Context lost'); rescale(); });
    controls();
    rescale();
  } catch (err) { usePoster(err instanceof Error ? err.message : String(err)); rescale(); }
  running = true;
  setPhase('quiet'); setMotion(paused); invalidate();
  if (!poster && Number.isFinite(shot)) {
    elapsed = clamp(shot, 0, 5.27); setPhase('rising'); animateLight(0); invalidate();
  }
  new ResizeObserver(rescale).observe(host);
});
