import { clamp, randomSeed, TAU } from './geometry.js';

function wash(ctx, x, y, rx, ry, stops) {
  ctx.save(); ctx.translate(x, y); ctx.scale(rx, ry);
  const ink = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  stops.forEach(([k, color]) => ink.addColorStop(k, color));
  ctx.fillStyle = ink; ctx.fillRect(-1, -1, 2, 2); ctx.restore();
}

function mountains(ctx, w, h, baseline, tint, seed, lift) {
  const r = randomSeed(seed);
  const ridge = [];
  for (let i = 0; i <= 24; i++) {
    const x = i / 24, jiggle = r() - .5;
    ridge.push([w * x, h * (baseline - lift * (.40 + Math.sin(x * 12 + seed) * .33 + Math.sin(x * 29 + 1) * .16 + jiggle * .31))]);
  }
  ctx.beginPath(); ctx.moveTo(0, h);
  for (const [x, y] of ridge) ctx.lineTo(x, y);
  ctx.lineTo(w, h); ctx.closePath(); ctx.fillStyle = tint; ctx.fill();
}

function pine(ctx, x, y, height, width, tint, rnd) {
  const lean = (rnd() - .5) * width * .42;
  const dry = .57 + .23 * rnd();
  ctx.fillStyle = tint;
  ctx.beginPath(); ctx.moveTo(x + lean, y - height);
  for (let i = 1; i <= 18; i++) {
    const t = i / 18, v = width * Math.pow(t, .83) * (1 - .19 * t);
    const xx = x + lean * (1 - t), yy = y - height + t * height * .95;
    ctx.lineTo(xx + v * dry * (.28 + rnd() * .25), yy - height * .017);
    ctx.lineTo(xx + v * (.64 + rnd() * .36), yy + height * .021);
    ctx.lineTo(xx + v * (.55 + rnd() * .14), yy + height * .027);
  }
  ctx.lineTo(x, y + height * .022);
  for (let i = 18; i >= 1; i--) {
    const t = i / 18, v = width * Math.pow(t, .9) * (1 - .17 * t);
    const xx = x + lean * (1 - t), yy = y - height + t * height * .95;
    ctx.lineTo(xx - v * (.47 + rnd() * .18), yy + height * .033);
    ctx.lineTo(xx - v * (.67 + rnd() * .32), yy + height * .02);
    ctx.lineTo(xx - v * (.27 + rnd() * .19), yy - height * .020);
  }
  ctx.closePath(); ctx.fill();
}

export function paintAtmosphere(w, h, anchor, mobile) {
  const sky = document.createElement('canvas');
  sky.width = w; sky.height = h;
  const ctx = sky.getContext('2d');
  const r = randomSeed(240012);
  const xx = w * anchor;
  const base = ctx.createLinearGradient(0, 0, w * .22, h);
  base.addColorStop(0, '#081510'); base.addColorStop(.52, '#152c23'); base.addColorStop(.82, '#14251e'); base.addColorStop(1, '#08140f');
  ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);

  // Layers of pigment: an oblique winter moon and low, cool banks of mist.
  ctx.save();
  ctx.translate(xx, h * .41); ctx.rotate(-.21); ctx.translate(-xx, -h * .41);
  wash(ctx, xx, h * .39, w * (mobile ? .69 : .47), h * .68, [[0, '#668675b8'], [.35, '#4e78697d'], [.68, '#2e554b53'], [1, '#274c4300']]);
  wash(ctx, xx - w * .14, h * .35, w * .28, h * .44, [[0, '#8d9c8057'], [.44, '#698c7751'], [1, '#59766000']]);
  wash(ctx, xx + w * .12, h * .245, w * .20, h * .38, [[0, '#a3ac8f26'], [.39, '#657e6a2a'], [1, '#526a6000']]);
  ctx.restore();
  for (let i = 0; i < 47; i++) {
    const x = xx + (r() - .52) * w * 1.1, y = h * (.23 + r() * .52);
    ctx.save(); ctx.translate(x, y); ctx.rotate(-.24 - .28 * r()); ctx.translate(-x, -y);
    wash(ctx, x, y, (.10 + .30 * r()) * w, (.018 + .08 * r()) * h, [[0, i % 3 ? '#a6b9a80a' : '#b9b59a11'], [.48, '#72999009'], [1, '#728f8600']]);
    ctx.restore();
  }
  for (let i = 0; i < (mobile ? 168 : 260); i++) {
    const x = r() * w, y = (r() * .7 + .07) * h, k = r(), bias = clamp(1 - Math.abs(x / w - anchor) * 1.55);
    const size = (.23 + k ** 4 * 1.32) * (w < 460 ? .84 : 1);
    ctx.beginPath(); ctx.arc(x, y, size, 0, TAU);
    ctx.fillStyle = `rgba(${i % 4 === 0 ? '245,218,168' : '189,216,202'},${(.14 + .52 * r()) * bias})`; ctx.fill();
    if (k > .965) wash(ctx, x, y, size * 5, size * 5, [[0, '#e2e5b455'], [.27, '#c4dfb943'], [1, '#91af9b00']]);
  }
  mountains(ctx, w, h, .747, '#83a09722', 14, .12);
  mountains(ctx, w, h, .781, '#192f2988', 21, .088);
  mountains(ctx, w, h, .813, '#142b25aa', 17, .10);
  for (let p = 0; p < 4; p++) {
    const many = mobile ? 49 : 86, y = .746 + p * .053;
    for (let i = 0; i < many; i++) {
      const xxn = (i + r() * .9) / many, x = xxn * w;
      const end = Math.abs(xxn * 2 - 1);
      const height = h * ((.035 + .068 * r() ** 1.5) * (1 + p * .22) + .10 * end ** 3 * r());
      const baseY = h * (y + (r() - .5) * .049 + .04 * Math.sin(i * .141));
      pine(ctx, x, baseY, height, height * (.135 + .078 * r()), ['#283f37', '#1c342c', '#162c23', '#10241c'][p], r);
    }
    if (p < 3) wash(ctx, xx + w * .04, h * (y + .015), w * .57, h * .12, [[0, '#a0b3a34f'], [.31, '#708e8258'], [.75, '#658a7a16'], [1, '#70948200']]);
  }
  wash(ctx, xx, h * .835, w * .52, h * .075, [[0, '#88a69765'], [.45, '#6e998646'], [1, '#7b948000']]);
  if (!mobile) wash(ctx, -w * .03, h * .46, w * .55, h * .83, [[0, '#07140eed'], [.45, '#09160cb6'], [1, '#09160c00']]);
  const foot = ctx.createLinearGradient(0, h * .8, 0, h);
  foot.addColorStop(0, '#08150f00'); foot.addColorStop(1, '#07130edc');
  ctx.fillStyle = foot; ctx.fillRect(0, h * .78, w, h * .23);
  return sky;
}

// Lengths are fractions of the full aperture, then constrained by width to preserve the cloche.
export function framing(width, height) {
  const mobile = width <= 860;
  const x = mobile ? .50 : .708;
  const y = mobile ? .5 + Math.min(30, height * .035) / height : .481;
  const span = mobile ? Math.min(width * 1.145, height * .569, height - 358) : Math.min(height * .789, width * .535);
  return { mobile, x, y, span, distance: 6.62 / (2 * Math.tan(.268) * Math.max(270, span) / height) };
}
