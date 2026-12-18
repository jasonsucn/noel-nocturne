export function clamp(value, min = 0, max = 1) { return Math.max(min, Math.min(max, value)); }
export function mix(a, b, t) { return a + (b - a) * t; }
export function smooth(a, b, t) { const s = clamp((t - a) / (b - a)); return s * s * (3 - 2 * s); }
export const TAU = 2 * Math.PI;
export function randomSeed(seed) {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = Math.imul(state ^ state >>> 15, 1 | state);
    t ^= t + Math.imul(t ^ t >>> 7, 61 | t);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
export function add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
export function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
export function scale(a, k) { return [a[0] * k, a[1] * k, a[2] * k]; }
export function along(a, b, t) { return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]; }
export function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
export function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
export function unit(a) { const k = 1 / (Math.hypot(...a) || 1); return scale(a, k); }

export function material(hex, settings = {}) {
  const { metal = 0, rough = .5, glow = 0, kind = 0 } = settings;
  const v = typeof hex === 'string' ? parseInt(hex.replace('#', ''), 16) : hex;
  return [(v >> 16 & 255) / 255, (v >> 8 & 255) / 255, (v & 255) / 255, metal, rough, glow, kind];
}

// Position, normal, sRGB albedo, metallicity, roughness, emission, semantic surface.
export class Mesh {
  constructor(capacity = 8192) {
    this.data = new Float32Array(capacity * 13);
    this.verts = 0;
  }
  vertex(p, n, mat) {
    const i = this.verts++ * 13;
    if (i === this.data.length) {
      const grow = new Float32Array(i * 2);
      grow.set(this.data);
      this.data = grow;
    }
    const d = this.data;
    d[i] = p[0]; d[i + 1] = p[1]; d[i + 2] = p[2];
    d[i + 3] = n[0]; d[i + 4] = n[1]; d[i + 5] = n[2];
    d[i + 6] = mat[0]; d[i + 7] = mat[1]; d[i + 8] = mat[2];
    d[i + 9] = mat[3]; d[i + 10] = mat[4]; d[i + 11] = mat[5]; d[i + 12] = mat[6];
  }
  tri(a, b, c, mat, na, nb, nc) {
    const n = na && nb && nc ? na : unit(cross(sub(b, a), sub(c, a)));
    this.vertex(a, na || n, mat); this.vertex(b, nb || n, mat); this.vertex(c, nc || n, mat);
  }
  quad(a, b, c, d, mat, na, nb, nc, nd) {
    this.tri(a, b, c, mat, na, nb, nc);
    this.tri(a, c, d, mat, na, nc, nd);
  }
  buffer() { return this.data.subarray(0, this.verts * 13); }
}

export function tube(mesh, a, b, ra, rb, mat, count = 7) {
  const d = sub(b, a), n = unit(d), side = unit(cross(n, Math.abs(n[1]) > .9 ? [0, 0, 1] : [0, 1, 0])), up = cross(n, side);
  for (let i = 0; i < count; i++) {
    const t = i * TAU / count, u = (i + 1) * TAU / count;
    const e = add(scale(side, Math.cos(t)), scale(up, Math.sin(t)));
    const f = add(scale(side, Math.cos(u)), scale(up, Math.sin(u)));
    mesh.quad(add(a, scale(e, ra)), add(a, scale(f, ra)), add(b, scale(f, rb)), add(b, scale(e, rb)), mat, e, f, f, e);
  }
}

export function sphere(mesh, pos, r, mat, slices = 14, stacks = 9, opts = {}) {
  const { shape = 1, ribs = 0, accent = null, flat = false } = opts;
  const ring = [];
  for (let h = 0; h <= stacks; h++) {
    const phi = h * Math.PI / stacks, s = Math.sin(phi), c = Math.cos(phi);
    const band = [];
    for (let j = 0; j <= slices; j++) {
      const t = j * TAU / slices, x = Math.sin(t) * s, z = Math.cos(t) * s;
      const round = r * (1 + (j % 2 ? -ribs : ribs) * s);
      band.push([[pos[0] + x * round, pos[1] + c * r * shape, pos[2] + z * round], unit([x, c / shape, z])]);
    }
    ring.push(band);
  }
  for (let h = 0; h < stacks; h++) for (let j = 0; j < slices; j++) {
    const a = ring[h][j], b = ring[h + 1][j], c = ring[h + 1][j + 1], d = ring[h][j + 1];
    const m = accent && (h === 2 || h === stacks - 3) ? accent : mat;
    if (flat) {
      if (h !== 0) mesh.tri(a[0], b[0], d[0], m);
      if (h !== stacks - 1) mesh.tri(d[0], b[0], c[0], m);
    } else {
      if (h !== 0) mesh.tri(a[0], b[0], d[0], m, a[1], b[1], d[1]);
      if (h !== stacks - 1) mesh.tri(d[0], b[0], c[0], m, d[1], b[1], c[1]);
    }
  }
}

export function lookAt(eye, target) {
  const z = unit(sub(eye, target)), x = unit(cross([0, 1, 0], z)), y = cross(z, x);
  return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]);
}
export function perspective(fov, aspect, near, far, nx, ny) {
  const f = 1 / Math.tan(fov / 2), nf = 1 / (near - far);
  return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, -nx, -ny, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
}
export function multiply(a, b) {
  const o = new Float32Array(16);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
    const k = j * 4;
    o[k + i] = a[i] * b[k] + a[i + 4] * b[k + 1] + a[i + 8] * b[k + 2] + a[i + 12] * b[k + 3];
  }
  return o;
}
