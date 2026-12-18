const device = document.getElementById('device');
const params = new URLSearchParams(location.search);
const size = ({ small: [360, 740], mobile: [390, 844], desktop: [1280, 800], wide: [1440, 900] })[params.get('size')] || [390, 844];
const mode = params.get('mode');
device.width = size[0]; device.height = size[1]; device.title = `实机预览 ${size[0]} × ${size[1]}`;
const query = new URLSearchParams();
if (!params.has('animate')) query.set('still','');
if (mode === 'poster') query.set('poster','');
if (params.has('cue')) query.set('cue',params.get('cue'));
if (mode === 'offline') {
  // The app receives only the produced bytes, not the server URL or its directory.
  fetch('../Noel-Nocturne.html', { cache: 'no-store' }).then((res) => {
    if (!res.ok) throw new Error('Build missing');
    return res.blob();
  }).then((blob) => { device.src = URL.createObjectURL(blob); });
} else device.src = `${mode === 'dist' ? '../Noel-Nocturne.html' : '../index.html'}?${query}`;

const until = async (fn, budget = 10000) => {
  const start = performance.now();
  while (performance.now() - start < budget) {
    if (fn()) return true;
    await new Promise((done) => setTimeout(done, 70));
  }
  return false;
};

if (params.has('test')) document.getElementById('testing').hidden = false;
document.getElementById('probe').addEventListener('click', async (ev) => {
  ev.currentTarget.disabled = true;
  const output = document.getElementById('results');
  output.textContent = '等待页面首帧…';
  const w = device.contentWindow, el = (id) => device.contentDocument.getElementById(id);
  const checks = [];
  const record = (name, result, proof = '') => { checks.push(`${result ? 'PASS' : 'FAIL'}  ${name}${proof ? ` · ${proof}` : ''}`); output.textContent = checks.join('\n'); };
  try {
    const ready = await until(() => ['webgl','poster'].includes(el('nocturne')?.dataset.renderer) && el('kindle')?.disabled === false);
    const main = el('nocturne');
    record('页面初始化', ready, main?.dataset.renderer);
    if (!ready) return;
    record('画面全宽，无横向滚动', device.contentDocument.documentElement.scrollWidth === w.innerWidth, `${w.innerWidth}×${w.innerHeight}`);
    const a = el('title').getBoundingClientRect(), b = el('kindle').getBoundingClientRect();
    record('标题与按钮均在视窗内', a.left >= 0 && a.right <= w.innerWidth && b.top >= a.bottom && b.bottom <= w.innerHeight);
    const expected = mode === 'poster' ? 'poster' : 'webgl';
    record('实际渲染器', main.dataset.renderer === expected, `${main.dataset.renderer} / ${el('scene').dataset.triangles || '插画'}${el('scene').dataset.resolution ? ` 三角面，${el('scene').dataset.resolution} 画布` : ''}`);
    if (main.dataset.renderer === 'webgl') {
      const scene = el('scene'), before = Number(main.dataset.view);
      scene.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
      record('方向键旋转 3D', await until(() => Number(main.dataset.view) > before + .19));
      // Pointer Events are synthetic in this probe; native pointer capture requires a real input stream.
      const capture = scene.setPointerCapture;
      scene.setPointerCapture = () => {};
      const kick = (type, x) => scene.dispatchEvent(new w.PointerEvent(type, { pointerId: 8, pointerType: 'touch', isPrimary: true, clientX: x, clientY: 370 }));
      kick('pointerdown', 88); kick('pointermove', 145); kick('pointerup', 145);
      scene.setPointerCapture = capture;
      record('触屏拖拽事件驱动旋转', await until(() => Number(main.dataset.view) > before + .49));
      el('reset-view').click();
      record('复位视角', await until(() => Math.abs(Number(main.dataset.view) - before) < .04));
    }
    el('kindle').click();
    if (params.has('animate') && main.dataset.renderer === 'webgl') record('触发上升光轨', main.dataset.phase === 'rising');
    record('点亮抵达终态', await until(() => main.dataset.phase === 'lit', 20000), el('stage-status').textContent);
    el('kindle').click();
    if (params.has('animate') && main.dataset.renderer === 'webgl') record('可完整重播', main.dataset.phase === 'rising' && await until(() => main.dataset.phase === 'lit', 20000));
    else record('可再次点亮', main.dataset.phase === 'lit');
    el('wish-open').click();
    record('祝福便笺可打开', el('wish-dialog').open);
    el('wish-text').value = '愿寒夜里总有光';
    el('wish-text').dispatchEvent(new w.Event('input', { bubbles: true }));
    el('wish-commit').click();
    record('真实匣身刻字状态', main.dataset.engraved === 'yes' && el('stage-status').textContent.includes('愿寒夜里总有光') && !el('wish-dialog').open);
    el('wish-open').click(); el('wish-clear').click();
    record('刻字可清除', main.dataset.engraved === 'no');
    if (main.dataset.renderer === 'webgl' && params.has('animate')) {
      record('环境动效可暂停与恢复', (() => {
        let control = el('motion'); control.click();
        const paused = main.dataset.motion === 'paused'; control.click();
        return paused && main.dataset.motion === 'playing';
      })(), `${el('scene').dataset.fps || '—'} RAF/s，${el('scene').dataset.resolution}`);
    }
    if (main.dataset.renderer === 'webgl') {
      const gl = el('scene').getContext('webgl2');
      const error = gl.getError();
      record('WebGL 无帧缓冲或绘制错误', error === gl.NO_ERROR, `GL ${error}`);
    }
    if (mode === 'dist' || mode === 'offline') {
      const resources = w.performance.getEntriesByType('resource').filter((r) => !r.name.startsWith('data:'));
      record('成品零子资源请求（严格 CSP）', resources.length === 0, `子资源数 ${resources.length}`);
      record('CSP 生效配置', device.contentDocument.querySelector('meta[http-equiv="Content-Security-Policy"]')?.content.includes("default-src 'none'"));
      if (mode === 'offline') record('成品运行于独立 Blob 文档', w.location.protocol === 'blob:');
    }
  } finally { document.getElementById('probe').disabled = false; }
});
