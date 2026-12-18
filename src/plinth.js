import { material } from './geometry.js';

export function buildPlinth(mesh) {
  const TAU = Math.PI * 2;
  const SIDES = 96;
  const up = [0, 1, 0];
  const down = [0, -1, 0];
  const mix = (a, b, t) => a + (b - a) * t;
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const unit = (v) => {
    const l = Math.hypot(...v);
    return v.map((x) => x / l);
  };
  const cross = (a, b) => [
    a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0],
  ];
  const around = Array.from({ length: SIDES }, (_, i) => {
    const t = TAU * i / SIDES;
    return [Math.cos(t), Math.sin(t), t];
  });

  const foot = material('#102420', { metal: .10, rough: .39 });
  const lacquer = material('#15362d', { metal: .13, rough: .25 });
  const lacquerEdge = material('#1b3c32', { metal: .16, rough: .23 });
  const groove = material('#0b201d', { metal: .14, rough: .35 });
  const enamel = material('#112d29', { metal: .12, rough: .28 });
  const brassOxide = material('#7b623d', { metal: .66, rough: .40 });
  const brass = material('#b79562', { metal: .72, rough: .31 });
  const brassLight = material('#d4b482', { metal: .69, rough: .28 });

  // Radius/height, then the finish of the following span. The glass sits on
  // the flat rolled lip at .577; the outer molding below it is deliberately wider.
  const profile = [
    [2.451, -.156, foot, true],
    [2.493, -.148, foot],
    [2.529, -.134, lacquer],
    [2.550, -.108, brassOxide],
    [2.551, -.097, brass],
    [2.548, -.084, lacquerEdge],
    [2.534, -.069, lacquer],
    [2.506, -.056, groove],
    [2.489, -.046, groove, true],
    [2.490, -.035, brassOxide, true],
    [2.491, -.027, lacquer, true],
    [2.479, -.018, lacquer],
    [2.458, .003, lacquer],
    [2.432, .030, lacquer],
    [2.412, .067, lacquer],
    [2.401, .112, lacquer],
    [2.396, .174, lacquer],
    [2.400, .231, lacquer],
    [2.414, .283, lacquer],
    [2.440, .333, lacquerEdge],
    [2.469, .362, lacquerEdge],
    [2.491, .383, brassOxide],
    [2.502, .395, brass],
    [2.507, .408, brassLight],
    [2.507, .417, brassOxide],
    [2.502, .427, groove, true],
    [2.491, .436, groove, true],
    [2.490, .445, brassOxide, true],
    [2.493, .453, lacquerEdge, true],
    [2.495, .478, lacquerEdge],
    [2.489, .516, lacquerEdge],
    [2.476, .544, lacquerEdge],
    [2.464, .559, brassOxide],
    [2.457, .569, brass],
    [2.446, .577, brassLight],
    [2.426, .577, brassOxide],
    [2.413, .568, brassOxide],
    [2.391, .547, groove],
    [2.372, .536, groove],
    [2.352, .529, groove, true],
  ];

  const rings = profile.map(([r, y]) => around.map(([c, s]) => [r * c, y, r * s]));
  const tangents = profile.slice(1).map(([r, y], i) => unit([r - profile[i][0], y - profile[i][1]]));
  function ringTangent(i, span) {
    if (i === 0 || i === profile.length - 1 || profile[i][3]) return tangents[span];
    return unit(tangents[i - 1].map((v, k) => v + tangents[i][k]));
  }
  for (let k = 0; k < rings.length - 1; k++) {
    const [dr0, dy0] = ringTangent(k, k);
    const [dr1, dy1] = ringTangent(k + 1, k);
    const n0 = around.map(([c, s]) => [dy0 * c, -dr0, dy0 * s]);
    const n1 = around.map(([c, s]) => [dy1 * c, -dr1, dy1 * s]);
    for (let i = 0; i < SIDES; i++) {
      const j = (i + 1) % SIDES;
      mesh.quad(rings[k][i], rings[k + 1][i], rings[k + 1][j], rings[k][j], profile[k][2],
        n0[i], n1[i], n1[j], n0[j]);
    }
  }
  const last = rings[rings.length - 1];
  for (let i = 0; i < SIDES; i++) {
    const j = (i + 1) % SIDES;
    mesh.tri([0, -.156, 0], rings[0][i], rings[0][j], foot, down, down, down);
    mesh.tri([0, .529, 0], last[j], last[i], groove, up, up, up);
  }

  // Map brass appliqués to the turned surface, so they follow the body all the
  // way around rather than hovering on a plane in front of it.
  function onCase(theta, u, y, relief) {
    let k = 0;
    while (profile[k + 1][1] < y) k++;
    const [r0, y0] = profile[k];
    const [r1, y1] = profile[k + 1];
    const r = mix(r0, r1, (y - y0) / (y1 - y0)) + relief;
    const a = theta - u / 2.42;
    return [r * Math.cos(a), y, r * Math.sin(a)];
  }
  const front = Math.PI / 2 - .075;
  const badgeY = .204;
  const stamp = (u, y, depth) => onCase(front, u, y, depth);
  const plaque = [
    [.283, .107, .005, brassOxide],
    [.275, .101, .025, brass],
    [.258, .087, .038, brassLight],
    [.245, .076, .040, brassOxide],
    [.228, .065, .035, enamel],
  ];
  const oval = plaque.map(([w, h, depth]) => Array.from({ length: 32 }, (_, i) => {
    const t = i * TAU / 32;
    return stamp(w * Math.cos(t), badgeY + h * Math.sin(t), depth);
  }));
  for (let i = 0; i < 32; i++) {
    const j = (i + 1) % 32;
    for (let k = 0; k < oval.length - 1; k++) {
      mesh.quad(oval[k][i], oval[k][j], oval[k + 1][j], oval[k + 1][i], plaque[k][3]);
    }
    mesh.tri(stamp(0, badgeY, .037), oval[4][i], oval[4][j], enamel);
  }
  const star = Array.from({ length: 16 }, (_, i) => {
    const t = TAU * i / 16;
    const tip = [1, .24, .52, .24][i % 4];
    return stamp(.074 * tip * Math.cos(t), badgeY + .050 * tip * Math.sin(t), .042);
  });
  for (let i = 0; i < star.length; i++) {
    mesh.tri(stamp(0, badgeY, .051), star[i], star[(i + 1) % star.length], i % 2 ? brass : brassLight);
  }
  for (const u of [-.167, .167]) {
    const rivet = Array.from({ length: 8 }, (_, j) => {
      const a = j * TAU / 8;
      return stamp(u + .012 * Math.cos(a), badgeY + .010 * Math.sin(a), .040);
    });
    for (let i = 0; i < rivet.length; i++) {
      mesh.tri(stamp(u, badgeY, .047), rivet[i], rivet[(i + 1) % rivet.length], brass);
    }
  }

  // A short laurel on the left and a longer sweep to the viewer's right.
  for (const [direction, length, count] of [[-1, .57, 4], [1, 1.13, 7]]) {
    const stem = (t) => [direction * (.288 + length * t), .194 + .032 * Math.sin(Math.PI * t) - .036 * t * t];
    const steps = count * 3;
    for (let i = 0; i < steps; i++) {
      const [u0, y0] = stem(i / steps);
      const [u1, y1] = stem((i + 1) / steps);
      const w0 = mix(.007, .001, i / steps);
      const w1 = mix(.007, .001, (i + 1) / steps);
      const p = [stamp(u0, y0 - w0, .005), stamp(u1, y1 - w1, .005),
        stamp(u1, y1 + w1, .005), stamp(u0, y0 + w0, .005)];
      if (direction < 0) p.reverse();
      mesh.quad(...p, brassOxide);
    }
    for (let i = 0; i < count; i++) {
      const t = .075 + .80 * i / (count - 1);
      const [u, y] = stem(t);
      const dx = direction * mix(.119, .068, t);
      const dy = (i % 2 === 0 ? 1 : -1) * mix(.050, .029, t);
      const [nx, ny] = unit([-dy, dx]);
      const w = mix(.014, .008, t);
      const points = [stamp(u, y, .006), stamp(u + dx * .52 - nx * w, y + dy * .52 - ny * w, .006),
        stamp(u + dx, y + dy, .006), stamp(u + dx * .60 + nx * w, y + dy * .60 + ny * w, .006)];
      const ridge = stamp(u + dx * .57, y + dy * .57, .013);
      for (let j = 0; j < points.length; j++) {
        mesh.tri(ridge, points[j], points[(j + 1) % points.length], j < 2 ? brass : brassOxide);
      }
    }
  }
  for (let i = 0; i < 56; i++) {
    const t = TAU * i / 56;
    const y = .477;
    const w = i % 4 === 0 ? .022 : .010;
    const h = i % 4 === 0 ? .012 : .0065;
    const rhombus = [[w, 0], [0, h], [-w, 0], [0, -h]].map(([u, v]) => onCase(t, u, y + v, .0025));
    const apex = onCase(t, 0, y, .006);
    for (let j = 0; j < 4; j++) {
      mesh.tri(apex, rhombus[j], rhombus[(j + 1) % 4], j === 0 && i % 4 === 0 ? brass : brassOxide);
    }
  }

  // x, z, width, depth, body height, yaw, and the five wrapping finishes.
  const gifts = [
    [-1.298, 1.578, .47, .38, .320, -.31, '#663b4d', '#814d5c', '#925865', '#b79564', '#d2ad79'],
    [-.53, 1.954, .32, .28, .218, .20, '#bea783', '#d3bb94', '#a99171', '#526559', '#758476'],
    [.812, 1.868, .43, .36, .262, .24, '#234a3e', '#325c4e', '#407365', '#b69463', '#d6b783'],
    [1.452, 1.126, .42, .35, .343, -.37, '#8b6348', '#a9815b', '#a77658', '#704154', '#9c697c'],
    [2.002, .336, .33, .30, .212, .38, '#563e53', '#6a4b64', '#795770', '#b8a986', '#d6c6a5'],
  ];
  const snow = ['#d3dfdc', '#d9e2dd', '#dfe5dd', '#e5e8df', '#eae9df']
    .map((hex) => material(hex, { rough: .91 }));
  const drifts = [
    [-1.54, .74, .026, .47, .57], [1.67, -.50, .031, .44, .53],
    [-.82, -1.35, .025, .67, .42], [.18, 1.81, .019, .56, .28],
    [-1.80, -.57, .016, .32, .54], [.98, -1.44, .013, .51, .42],
  ];
  function mound(x, z, cx, cz, width, depth) {
    return Math.exp(-(((x - cx) / width) ** 2 + ((z - cz) / depth) ** 2));
  }
  function snowY(x, z) {
    const rim = clamp((Math.hypot(x, z) - 2.10) / .29);
    let y = .558 - .020 * rim * rim * (3 - 2 * rim)
      + .0021 * Math.sin(4.6 * x + 1.8 * z) * Math.cos(3.9 * z - 1.7 * x);
    for (const [cx, cz, height, w, d] of drifts) y += height * mound(x, z, cx, cz, w, d);
    return y;
  }
  function snowNormal(x, z) {
    const h = .006;
    return unit([snowY(x - h, z) - snowY(x + h, z), 2 * h, snowY(x, z - h) - snowY(x, z + h)]);
  }
  function snowFinish(x, z) {
    let light = .81 - .38 * mound(x, z, -.16, -.26, 1.42, 1.35)
      + .074 * Math.sin(2.07 * x - .9 * z) * Math.cos(1.7 * z + .6 * x);
    for (const [gx, gz, w, d] of gifts) light -= .34 * mound(x, z, gx + .030, gz - .035, w * .71, d * .72);
    return snow[Math.min(snow.length - 1, Math.floor(clamp(light) * snow.length))];
  }
  const snowBands = 16;
  const snowRings = Array.from({ length: snowBands }, (_, k) => around.map(([c, s, t]) => {
    const edge = 2.376 + .007 * Math.sin(5 * t + .7) + .004 * Math.cos(9 * t - .4);
    const f = (k + 1) / snowBands;
    const r = edge * f + .020 * Math.sin(Math.PI * f) * Math.sin(6 * t + k * .57);
    return [r * c, snowY(r * c, r * s), r * s];
  }));
  const snowNormals = snowRings.map((ring) => ring.map(([x, , z]) => snowNormal(x, z)));
  const snowCenter = [0, snowY(0, 0), 0];
  const snowCenterNormal = snowNormal(0, 0);
  for (let i = 0; i < SIDES; i++) {
    const j = (i + 1) % SIDES;
    mesh.tri(snowCenter, snowRings[0][j], snowRings[0][i], snow[2], snowCenterNormal, snowNormals[0][j], snowNormals[0][i]);
    for (let k = 1; k < snowBands; k++) {
      const a = snowRings[k - 1][i], b = snowRings[k - 1][j], c = snowRings[k][j], d = snowRings[k][i];
      const m = snowFinish((a[0] + b[0] + c[0] + d[0]) * .25, (a[2] + b[2] + c[2] + d[2]) * .25);
      mesh.quad(a, b, c, d, m, snowNormals[k - 1][i], snowNormals[k - 1][j], snowNormals[k][j], snowNormals[k][i]);
    }
    const a = snowRings[snowBands - 1][i], b = snowRings[snowBands - 1][j];
    const n0 = unit([a[0], .37, a[2]]), n1 = unit([b[0], .37, b[2]]);
    mesh.quad([a[0], .525, a[2]], a, b, [b[0], .525, b[2]], snow[1], n0, n0, n1, n1);
  }

  function octagon([x, z, y, c]) {
    return [[x, y, -z + c], [x, y, z - c], [x - c, y, z], [-x + c, y, z],
      [-x, y, z - c], [-x, y, -z + c], [-x + c, y, -z], [x - c, y, -z]];
  }
  function carton(p, levels, side, bevel, top) {
    const shape = levels.map((r) => octagon(r).map(([x, y, z]) => p(x, y, z)));
    const hi = shape.length - 1;
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8;
      for (let k = 0; k < hi; k++) {
        const m = k === 1 && i % 2 === 0 ? side : bevel;
        mesh.quad(shape[k][i], shape[k + 1][i], shape[k + 1][j], shape[k][j], m);
      }
      mesh.tri(p(0, levels[hi][2], 0), shape[hi][j], shape[hi][i], top);
      mesh.tri(p(0, levels[0][2], 0), shape[0][i], shape[0][j], bevel);
    }
  }

  function wrap(p, levels, half, silk, hem) {
    const edge = [-half, -.76 * half, .76 * half, half];
    function point([x, z, y], f, ix) {
      const u = edge[ix];
      const e = ix === 0 || ix === 3 ? .0013 : .0027;
      if (f === 0) return p(u, y, z + e);
      if (f === 1) return p(x + e, y, -u);
      if (f === 2) return p(-u, y, -z - e);
      return p(-x - e, y, u);
    }
    for (let f = 0; f < 4; f++) {
      for (let k = 1; k < levels.length; k++) {
        for (let j = 0; j < 3; j++) {
          mesh.quad(point(levels[k - 1], f, j), point(levels[k - 1], f, j + 1),
            point(levels[k], f, j + 1), point(levels[k], f, j), j === 1 ? silk : hem);
        }
      }
    }
  }

  function bow(p, n, y, w, d, silk, back, hem) {
    const scale = .82 + (Math.min(w, d) - .28) * 1.3;
    for (const side of [-1, 1]) {
      const centers = [];
      const spans = 18;
      for (let i = 0; i <= spans; i++) {
        const t = i / spans;
        const s = Math.sin(Math.PI * t);
        centers.push([
          side * (.010 + (side > 0 ? .125 : .107) * s ** .93) * scale,
          y + (.015 + .033 * s + .024 * Math.sin(TAU * t)) * scale,
          (-side * .033 * s + .017 * (t - .5)) * scale,
        ]);
      }
      const section = centers.map((c, i) => {
        const t = i / spans;
        const width = (.011 + .020 * Math.sin(Math.PI * t)) * scale;
        const across = unit([.10 * Math.sin(TAU * t), .20 * Math.sin(TAU * t + side), 1]);
        const a = centers[Math.max(0, i - 1)], b = centers[Math.min(spans, i + 1)];
        const normal = unit(cross(b.map((v, k) => v - a[k]), across)).map((v) => -side * v);
        const corner = (s, thickness) => p(...c.map((v, k) => v + s * width * across[k] + thickness * normal[k]));
        return { l: corner(-1, .001), r: corner(1, .001), il: corner(-1, -.001), ir: corner(1, -.001),
          n: n(...normal), back: n(...normal.map((v) => -v)) };
      });
      for (let i = 0; i < spans; i++) {
        const a = section[i], b = section[i + 1];
        if (side > 0) {
          mesh.quad(a.r, b.r, b.l, a.l, silk, a.n, b.n, b.n, a.n);
          mesh.quad(a.il, b.il, b.ir, a.ir, back, a.back, b.back, b.back, a.back);
          mesh.quad(a.l, b.l, b.il, a.il, hem);
          mesh.quad(a.ir, b.ir, b.r, a.r, hem);
        } else {
          mesh.quad(a.l, b.l, b.r, a.r, silk, a.n, b.n, b.n, a.n);
          mesh.quad(a.ir, b.ir, b.il, a.il, back, a.back, b.back, b.back, a.back);
          mesh.quad(a.il, b.il, b.l, a.l, hem);
          mesh.quad(a.r, b.r, b.ir, a.ir, hem);
        }
      }

      // Separate folded tails with actual V-notches, not painted triangles.
      const dx = side * w * (side > 0 ? .27 : .24), dz = d * (side > 0 ? .29 : .34);
      const [ux, uz] = unit([dz, -dx]);
      const tail = (f, u, lift) => p(f * dx + u * ux, y + lift, f * dz + u * uz);
      const e = .029 * scale;
      const a = tail(.075, -.012, .023), b = tail(.075, .012, .023);
      const c = tail(.57, -e, .012), mid = tail(.57, 0, .017), f = tail(.57, e, .012);
      const g = tail(1, -e, .009), h = tail(.82, 0, .009), i = tail(1, e, .009);
      mesh.quad(a, c, mid, b, silk);
      mesh.tri(b, mid, f, hem);
      mesh.tri(c, g, h, silk);
      mesh.tri(c, h, mid, silk);
      mesh.tri(mid, h, f, hem);
      mesh.tri(h, i, f, hem);
    }
    carton(p, [[.025, .019, y + .008, .007], [.034, .024, y + .015, .009],
      [.034, .024, y + .033, .009], [.025, .019, y + .041, .007]], silk, back, hem);
  }

  for (const [x, z, w, d, height, yaw, paperHex, lidHex, foldHex, silkHex, hemHex] of gifts) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const hx = w / 2, hz = d / 2;
    const cut = Math.min(w, d) * .057;
    const paper = material(paperHex, { rough: .74 });
    const lid = material(lidHex, { rough: .64 });
    const fold = material(foldHex, { rough: .81 });
    const silk = material(silkHex, { metal: .24, rough: .37 });
    const hem = material(hemHex, { metal: .21, rough: .34 });
    const back = material(silkHex, { metal: .07, rough: .61 });
    const ground = Math.min(...octagon([hx, hz, 0, cut]).map(([u, , v]) => snowY(x + c * u + s * v, z - s * u + c * v))) - .005;
    const p = (u, y, v) => [x + c * u + s * v, ground + y, z - s * u + c * v];
    const top = height + .055;
    const body = [[hx - .010, hz - .010, 0, cut], [hx, hz, .013, cut],
      [hx, hz, height - .009, cut], [hx - .008, hz - .008, height, cut]];
    const cover = [[hx + .010, hz + .010, height - .013, cut], [hx + .021, hz + .021, height - .003, cut],
      [hx + .021, hz + .021, top - .011, cut], [hx + .011, hz + .011, top, cut]];
    carton(p, body, paper, fold, paper);
    carton(p, cover, lid, paper, lid);
    const half = .086 * Math.min(w, d);
    wrap(p, body, half, silk, hem);
    wrap(p, cover, half, silk, hem);
    // Two small gussets in the front-right paper fold.
    mesh.tri(p(hx - .074, .025, hz + .0013), p(hx - cut - .001, .025, hz + .0013),
      p(hx - cut - .001, .088, hz + .0013), fold);
    mesh.tri(p(hx + .0013, .025, hz - cut - .001), p(hx + .0013, .025, hz - .072),
      p(hx + .0013, .079, hz - cut - .001), fold);

    const sx = hx + .012, sz = hz + .012;
    const edges = [-half, -.76 * half, .76 * half, half];
    for (let j = 0; j < 3; j++) {
      const a = edges[j], b = edges[j + 1], m = j === 1 ? silk : hem;
      const lo = top + .002 + (j === 0 ? 0 : .001);
      const hi = top + .002 + (j === 2 ? 0 : .001);
      mesh.quad(p(-sx, lo, a), p(-sx, hi, b), p(sx, hi, b), p(sx, lo, a), m);
      mesh.quad(p(a, lo + .003, -sz), p(a, lo + .003, sz), p(b, hi + .003, sz), p(b, hi + .003, -sz), m);
    }
    const angle = yaw < 0 ? .16 : -.17;
    const bc = Math.cos(angle), bs = Math.sin(angle);
    const bowPoint = (u, y, v) => p(bc * u + bs * v, y, -bs * u + bc * v);
    const cy = Math.cos(yaw + angle), sy = Math.sin(yaw + angle);
    bow(bowPoint, (u, y, v) => [cy * u + sy * v, y, -sy * u + cy * v], top, w, d, silk, back, hem);
  }
}
