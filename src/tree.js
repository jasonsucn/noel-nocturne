import { add, along, clamp, cross, material, mix, randomSeed, scale, sphere, sub, TAU, tube, unit } from './geometry.js';

export const CROWN_Y = 5.89;
export const RIBBON_START = .92;
export const RIBBON_HEIGHT = 4.64;
const TOP = 5.64;
const fir = (t) => .09 + 1.86 * Math.pow(1 - clamp(t), .93);
const polar = (a, r, y) => [Math.sin(a) * r, y, Math.cos(a) * r];

const needleTones = ['#205341', '#2b644f', '#34775b', '#468767', '#558e72', '#649f7e', '#88ae90', '#aec2a4', '#cdd4b9']
  .map((hex, i) => material(hex, { rough: .63 - i * .024, kind: 1 }));
const bark = material('#553e2a', { rough: .86 });
const twigMetal = material('#405842', { rough: .7, kind: 1 });

function pineNeedle(mesh, p, dir, length, width, angle, tone) {
  const spine = unit(dir), side = unit(cross(spine, [Math.sin(angle), .86, Math.cos(angle)]));
  const n = cross(side, spine);
  const middle = add(p, scale(spine, length * .31));
  const end = add(add(p, scale(spine, length)), scale(n, width * .55));
  const l = add(middle, scale(side, width)), r = add(middle, scale(side, -width));
  const ridge = add(middle, scale(n, width * .74));
  const a = unit(add(n, scale(side, .55))), b = unit(sub(n, scale(side, .55)));
  mesh.tri(p, l, end, tone, a, a, a);
  mesh.tri(p, end, r, tone, b, b, b);
  mesh.tri(l, ridge, end, tone, a, n, a);
}

function twig(mesh, p, end, t, random, frost, density) {
  const d = unit(sub(end, p));
  const u = unit(cross(d, [0, 1, 0])), v = unit(cross(u, d));
  const angle = random() * TAU, lean = (.035 + random() * .05) * (1 - .4 * t);
  for (let i = 0; i < density; i++) {
    const f = (i + random() * .65) / density;
    const s = angle + i * 2.39996;
    const base = along(p, end, f); base[1] += Math.sin(f * Math.PI) * lean;
    const n = add(add(scale(u, Math.cos(s)), scale(v, Math.sin(s) * .83)), scale(d, .34 + .82 * f));
    const length = (.07 + .148 * (1 - .55 * f)) * (.49 + .63 * random()) * (1 - .61 * t);
    const width = length * (.039 + random() * .034);
    const fChance = random();
    const col = fChance < frost ? (fChance < frost * .29 ? 8 : 7) : Math.min(6, Math.floor((.12 * f + .88 * random()) * 6.8));
    pineNeedle(mesh, base, n, length, width, s, needleTones[col]);
  }
}

function leaves(mesh, random) {
  tube(mesh, [0, .53, 0], [.012, 2.26, -.024], .122, .057, bark, 11);
  tube(mesh, [.012, 1.98, -.024], [0, TOP, 0], .068, .011, bark, 9);
  const tiers = 20;
  for (let row = 0; row < tiers; row++) {
    const t = row / tiers;
    const amount = Math.round(12 - 7.5 * t);
    const phase = row * 1.96 + .75 * random();
    for (let n = 0; n < amount; n++) {
      const a = (n + (random() - .5) * .72) * TAU / amount + phase;
      const y = .92 + t * 4.75 + (random() - .5) * (.26 - .12 * t);
      const r = fir(t) * (.83 + random() * .17);
      const droop = (.12 + .25 * random()) * (1 - .62 * t);
      const sweep = (random() - .5) * .49;
      const branch = (s) => polar(a + sweep * s * s, .07 + r * s, y + (1 - s) * droop - Math.sin(Math.PI * s) * droop * .65 + .058 * Math.pow(s, 3));
      const frost = (.014 + (random() < .28 ? .18 * random() : 0)) * (.74 + .5 * Math.cos(a + .8) ** 2);
      const count = Math.round(8 - 4 * t);
      const p0 = branch(.14), p1 = branch(.55), p2 = branch(.94);
      tube(mesh, p0, p1, .017 * (1 - t) + .004, .009 * (1 - t) + .002, twigMetal, 5);
      tube(mesh, p1, p2, .009 * (1 - t) + .002, .0016, twigMetal, 5);
      twig(mesh, p1, branch(1), t, random, frost * 1.35, 24);
      for (let j = 0; j < count; j++) {
        for (const sign of [-1, 1]) {
          const s = .25 + .71 * (j + .65 * random()) / count;
          const p = branch(s);
          const u = a + sweep * s + sign * (.48 + .44 * random());
          const length = (.15 + .46 * Math.sin(s * Math.PI)) * (1 - .76 * t) * (.62 + random() * .47);
          const tip = add(p, polar(u, length, (random() - .35) * .27 * (1 - .65 * t)));
          twig(mesh, p, tip, t, random, frost * (s > .67 ? 1.1 : .55), 7 + Math.floor(random() * 5));
        }
      }
      const raised = branch(.77); raised[1] += .15 * (1 - .7 * t);
      twig(mesh, branch(.44), raised, t, random, frost * .7, 15);
    }
  }
  for (let i = 0; i < 22; i++) {
    const a = i * 2.39996, t = .92 + i * .0034;
    const y = mix(5.21, 5.6, i / 22);
    twig(mesh, [0, y, 0], polar(a, fir(t) * .77, y + .09), .71, random, .09, 10);
  }
}

const satin = ['#ebc478', '#ba7d37', '#c49049', '#d9ae65', '#dfb777', '#e5bd75', '#ca9550', '#a87540', '#f2d697']
  .map((h, i) => material(h, { metal: .79 + (i === 0 || i === 8 ? .11 : 0), rough: i === 0 || i === 8 ? .27 : .44, glow: i === 0 || i === 8 ? .065 : .025, kind: 2 }));
const seam = material('#f8dba0', { metal: .65, rough: .25, glow: .16, kind: 2 });
const lamp = material('#ffdb8c', { metal: .13, rough: .27, glow: 1.02, kind: 3 });
const candleLamp = material('#eeb570', { metal: .16, rough: .34, glow: .68, kind: 3 });
const lampSocket = material('#8f6945', { metal: .9, rough: .34 });

export function helix(t, inset = 0) {
  const a = .21 + 3.76 * TAU * t + .13 * Math.sin(t * TAU * 2.1);
  const r = fir(t) + .105 - .01 * t + .068 * Math.sin(t * TAU * 3.38) - inset;
  return polar(a, r, RIBBON_START + RIBBON_HEIGHT * t + .06 * Math.sin(2 * a + .45));
}

function ribbon(mesh, random) {
  const crosswise = [-1, -.87, -.48, -.19, 0, .25, .56, .87, 1];
  const sheets = [];
  const segments = 418;
  for (let i = 0; i <= segments; i++) {
    const t = i / segments, p = helix(t), v = unit(sub(helix(t + .001), helix(t - .001)));
    const out = unit([p[0], 0, p[2]]), vert = unit(cross(out, v));
    const roll = .39 * Math.sin(t * TAU * 7 + .2) + .17 * Math.sin(t * TAU * 17.8);
    const tangent = unit(add(vert, scale(out, roll)));
    const n = unit(cross(v, tangent));
    const width = (.104 - .049 * t) * (.28 + .72 * Math.min(1, i / 9, (segments - i) / 11));
    sheets.push(crosswise.map((s) => {
      const curl = width * (.24 * Math.cos(s * Math.PI * .5) + s * .14 * Math.sin(t * TAU * 10));
      const pos = add(add(p, scale(tangent, width * s)), scale(out, curl));
      return [pos, unit(add(n, scale(tangent, s * .32)))];
    }));
  }
  for (let i = 0; i < segments; i++) for (let j = 0; j < crosswise.length - 1; j++) {
    const a = sheets[i][j], b = sheets[i + 1][j], c = sheets[i + 1][j + 1], d = sheets[i][j + 1];
    mesh.quad(a[0], b[0], c[0], d[0], satin[j === 7 ? 8 : j], a[1], b[1], c[1], d[1]);
  }
  for (let i = 7; i < segments - 6; i += 4) {
    const j = i % 8 ? 0 : 8, a = sheets[i][j][0], b = sheets[i + 1][j][0];
    tube(mesh, a, b, .006, .005, seam, 4);
  }
  for (let i = 0; i < 84; i++) {
    const t = (i + .18 + .5 * random()) / 84;
    const p = helix(t, -.025), r = (.025 + random() * .018) * (1 - .40 * t);
    p[1] += (random() < .5 ? -.10 : .094) * (1 - t * .52);
    tube(mesh, add(p, [0, -.021, 0]), p, r * .69, r * .65, lampSocket, 5);
    sphere(mesh, p, r, random() < .71 ? lamp : candleLamp, 7, 5, { shape: 1.27 });
  }
}

const baubleTones = [
  material('#9e3940', { metal: .73, rough: .22 }), material('#cc6365', { metal: .69, rough: .24 }),
  material('#d4a25e', { metal: .88, rough: .30 }), material('#e6c49d', { metal: .66, rough: .21 }),
  material('#7ca38d', { metal: .73, rough: .20 }), material('#b7cebf', { metal: .68, rough: .27 }),
  material('#963942', { metal: .66, rough: .38 }),
];
const cap = material('#d8b477', { metal: .89, rough: .32 });
const band = material('#e4c38e', { metal: .9, rough: .33 });
const thread = material('#736647', { metal: .53, rough: .5 });

function bauble(mesh, p, r, type, variety = 0) {
  const ruffled = variety % 4 === 1, polygon = variety % 9 === 0;
  const top = add(p, [0, r * (ruffled ? 1.14 : .92), 0]);
  if (polygon) sphere(mesh, p, r, baubleTones[type], 9, 7, { shape: 1.04, flat: true });
  else sphere(mesh, p, r, baubleTones[type], ruffled ? 24 : 16, 11, { shape: ruffled ? 1.16 : 1, ribs: ruffled ? .12 : 0, accent: variety % 5 === 3 ? band : null });
  tube(mesh, top, add(top, [0, .034, 0]), r * .33, r * .285, cap, 10);
  const eye = add(top, [0, .065, 0]);
  for (let i = 0; i < 8; i++) {
    const a = i * TAU / 8, b = (i + 1) * TAU / 8;
    tube(mesh, add(eye, [Math.cos(a) * .016, Math.sin(a) * .019, 0]), add(eye, [Math.cos(b) * .016, Math.sin(b) * .019, 0]), .0038, .0038, cap, 4);
  }
  tube(mesh, add(eye, [0, .016, 0]), add(eye, [-p[0] * .057, .12 + r * .47, -p[2] * .057]), .0029, .003, thread, 4);
}

function ornaments(mesh, random) {
  const colorWays = [0, 4, 2, 3, 0, 5, 2, 6, 3, 1, 4];
  for (let i = 0; i < 57; i++) {
    const t = .018 + Math.pow((i + .75 * random()) / 57, 1.39) * .88;
    const a = i * 2.39996 + .48 * random() - .24;
    const r = (.081 + .086 * random()) * (1 - .64 * t);
    const p = polar(a, fir(t) * (.95 + .11 * random()), .91 + t * 4.63 + (random() - .5) * .17);
    bauble(mesh, p, r, colorWays[i % colorWays.length], i + 2);
  }
  bauble(mesh, [-1.02, 1.19, 1.46], .18, 6, 5);
  bauble(mesh, [1.34, 1.38, 1.13], .17, 3, 3);
  bauble(mesh, [.46, 2.24, 1.42], .146, 0, 12);
  bauble(mesh, [-.65, 2.56, 1.13], .126, 3, 9);
}

function crown(mesh) {
  const starFace = [
    material('#e0a960', { metal: .82, rough: .28, glow: .18, kind: 4 }),
    material('#f7daa0', { metal: .75, rough: .29, glow: .53, kind: 4 }),
    material('#b5793b', { metal: .86, rough: .25, glow: .09, kind: 4 }),
  ];
  const starEdge = material('#e8bd7a', { metal: .85, rough: .26, glow: .39, kind: 4 });
  const starInlay = material('#fff4ca', { metal: .48, rough: .22, glow: .85, kind: 4 });
  const center = [0, CROWN_Y, 0];
  tube(mesh, [0, 5.43, 0], [0, 5.75, 0], .048, .022, cap, 9);
  const outline = [];
  for (let i = 0; i < 16; i++) {
    const a = i * TAU / 16;
    const r = i % 2 ? .077 : i % 4 ? .194 : i % 8 === 0 ? .394 : .257;
    outline.push(add(center, [Math.sin(a) * r, Math.cos(a) * r, 0]));
  }
  for (const sign of [-1, 1]) {
    const point = add(center, [0, 0, .105 * sign]);
    for (let i = 0; i < 16; i++) {
      const a = outline[i], b = outline[(i + 1) % 16];
      const q = add(along(center, a, .92), [0, 0, .018 * sign]), r = add(along(center, b, .92), [0, 0, .018 * sign]);
      const face = starFace[(i + Math.floor(i / 4)) % 3];
      if (sign > 0) { mesh.tri(point, r, q, face); mesh.quad(q, r, b, a, starEdge); }
      else { mesh.tri(point, q, r, face); mesh.quad(q, a, b, r, starEdge); }
      if (i % 2 === 0) tube(mesh, point, along(point, q, .97), .0073, .0025, starInlay, 5);
    }
    sphere(mesh, point, .037, starInlay, 10, 7);
  }
}

export function buildTree(mesh) {
  const random = randomSeed(261224);
  leaves(mesh, random);
  ribbon(mesh, random);
  ornaments(mesh, random);
  crown(mesh);
}

export function buildGlass(mesh) {
  const profile = [[2.428, .565, 1, 0], [2.434, .61, 1, 0], [2.455, 1.45, 1, 0], [2.469, 2.33, 1, 0], [2.473, 3.30, 1, 0]];
  for (let i = 1; i <= 26; i++) {
    const a = i * Math.PI * .5 / 26;
    const r = Math.cos(a) * 2.473, y = 3.30 + Math.sin(a) * 3.19;
    const n = unit([Math.cos(a) / 2.473, Math.sin(a) / 3.19, 0]);
    profile.push([Math.max(.0001, r), y, n[0], n[1]]);
  }
  const m = material('#cce3d3');
  for (let i = 0; i < profile.length - 1; i++) for (let j = 0; j < 80; j++) {
    const [r, y, nr, ny] = profile[i], [rr, yy, nnr, nny] = profile[i + 1];
    const a = j * TAU / 80, b = (j + 1) * TAU / 80;
    mesh.quad(polar(a, r, y), polar(b, r, y), polar(b, rr, yy), polar(a, rr, yy), m, polar(a, nr, ny), polar(b, nr, ny), polar(b, nnr, nny), polar(a, nnr, nny));
  }
}
