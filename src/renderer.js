import { clamp, lookAt, material, Mesh, mix, multiply, perspective, randomSeed } from './geometry.js';
import { buildGlass, buildTree } from './tree.js';
import { buildPlinth } from './plinth.js';
import { framing, paintAtmosphere } from './atmosphere.js';
import { inscriptionSurface, paintInscription } from './engraving.js';
import { blurFragment, brightFragment, engravingFragment, finishFragment, floorFragment, fullVertex, glassFragment, kindleFragment, meshFragment, meshVertex, pointFragment, pointVertex, skyFragment } from './shaders.js';

function createProgram(gl, vert, frag) {
  const compile = (type, body) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, body); gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const error = gl.getShaderInfoLog(shader); gl.deleteShader(shader);
      throw new Error(`Shader: ${error}`);
    }
    return shader;
  };
  const vs = compile(gl.VERTEX_SHADER, vert), fs = compile(gl.FRAGMENT_SHADER, frag);
  const p = gl.createProgram(); gl.attachShader(p, vs); gl.attachShader(p, fs); gl.linkProgram(p);
  gl.deleteShader(vs); gl.deleteShader(fs);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const locations = {};
  for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
    const name = gl.getActiveUniform(p, i).name;
    locations[name] = gl.getUniformLocation(p, name);
  }
  return { p, u: locations };
}

function geometry(gl, data, size, attrs) {
  const vao = gl.createVertexArray(), buffer = gl.createBuffer();
  gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  let start = 0;
  attrs.forEach((n, i) => {
    gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 4 * size, start * 4);
    start += n;
  });
  gl.bindVertexArray(null);
  return { vao, n: data.length / size };
}

function texture(gl) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return t;
}

function target(gl, w, h, needsDepth = false, sampleDepth = false) {
  const tex = texture(gl), fbo = gl.createFramebuffer();
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  const depthTex = sampleDepth ? texture(gl) : null;
  const depth = needsDepth && !sampleDepth ? gl.createRenderbuffer() : null;
  if (depthTex) {
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, w, h, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depthTex, 0);
  } else if (depth) {
    gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
  }
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('Framebuffer unavailable');
  return { tex, fbo, depth, depthTex, w, h, key: null };
}

function drop(gl, t) {
  if (!t) return;
  gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fbo);
  if (t.depth) gl.deleteRenderbuffer(t.depth);
  if (t.depthTex) gl.deleteTexture(t.depthTex);
}

function particleGeometry(gl) {
  const r = randomSeed(79124), data = [];
  for (const [k, count] of [[0, 280], [1, 174], [2, 187], [3, 1], [4, 227]]) {
    for (let j = 0; j < count; j++) data.push(k === 4 ? j / count : r(), r(), r(), r(), k);
  }
  return geometry(gl, new Float32Array(data), 5, [4, 1]);
}

function stageGeometry(gl) {
  const tree = new Mesh(320000), glass = new Mesh(20000), ground = new Mesh(12);
  buildTree(tree); buildPlinth(tree); buildGlass(glass);
  ground.quad([-8, -.16, 8], [8, -.16, 8], [8, -.16, -8], [-8, -.16, -8], material('#1b2b22'));
  const upload = (mesh) => geometry(gl, mesh.buffer(), 13, [3, 3, 3, 4]);
  return { tree: upload(tree), glass: upload(glass), ground: upload(ground), wish: upload(inscriptionSurface()), points: particleGeometry(gl) };
}

export function createRenderer(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  if (!gl) throw new Error('WebGL2 unavailable');

  const sky = createProgram(gl, fullVertex, skyFragment), solid = createProgram(gl, meshVertex, meshFragment);
  const glass = createProgram(gl, meshVertex, glassFragment), floor = createProgram(gl, meshVertex, floorFragment);
  const inscription = createProgram(gl, meshVertex, engravingFragment);
  const points = createProgram(gl, pointVertex, pointFragment), bright = createProgram(gl, fullVertex, brightFragment);
  const kindle = createProgram(gl, fullVertex, kindleFragment);
  const blur = createProgram(gl, fullVertex, blurFragment), finish = createProgram(gl, fullVertex, finishFragment);
  const screen = gl.createVertexArray(), geo = stageGeometry(gl), plate = texture(gl), wishInk = texture(gl);
  gl.disable(gl.CULL_FACE);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  canvas.dataset.triangles = String((geo.tree.n + geo.glass.n) / 3);

  let width = 0, height = 0, distance = 0, anchor = null, quality = 1;
  let scene = null, cold = null, warm = null, bloomA = null, bloomB = null;
  let wish = '';
  const bind = (fbo) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo ? fbo.fbo : null);
    gl.viewport(0, 0, fbo ? fbo.w : canvas.width, fbo ? fbo.h : canvas.height);
  };
  const use = (program) => { gl.useProgram(program.p); return program.u; };
  const tex = (location, t, index = 0) => {
    gl.activeTexture(gl.TEXTURE0 + index); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(location, index);
  };
  const screenPass = () => { gl.bindVertexArray(screen); gl.drawArrays(gl.TRIANGLES, 0, 3); };

  function resize(w, h, scale = quality) {
    const changed = w !== width || h !== height;
    if (!changed && quality === scale) return;
    width = w; height = h; quality = scale;
    anchor = framing(w, h); distance = anchor.distance;
    const dpr = Math.min(window.devicePixelRatio || 1, anchor.mobile ? 1.63 : 1.32, Math.sqrt(1770000 / (w * h))) * scale;
    canvas.width = Math.max(1, Math.round(w * dpr)); canvas.height = Math.max(1, Math.round(h * dpr));
    canvas.dataset.resolution = `${canvas.width}×${canvas.height}`;
    const loW = Math.max(1, canvas.width >> 2), loH = Math.max(1, canvas.height >> 2);
    drop(gl, scene); drop(gl, cold); drop(gl, warm); drop(gl, bloomA); drop(gl, bloomB);
    scene = target(gl, canvas.width, canvas.height, true);
    cold = target(gl, canvas.width, canvas.height, true, true);
    warm = target(gl, canvas.width, canvas.height, true);
    bloomA = target(gl, loW, loH); bloomB = target(gl, loW, loH);
    if (changed) {
      const inkDpr = Math.min(1.18, 1280 / w, 1100 / h);
      const image = paintAtmosphere(Math.max(1, Math.round(w * inkDpr)), Math.max(1, Math.round(h * inkDpr)), anchor.x, anchor.mobile);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, plate);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    }
    bind(null);
  }

  function render(s) {
    if (!scene) return;
    const dolly = s.dolly * (anchor.mobile ? .019 : .036);
    const eye = [mix(.32, .04, Number(anchor.mobile)) + s.lean * .49, 4.30 + s.tilt * .77, distance];
    const view = lookAt(eye, [0, 2.95, 0]);
    const vp = multiply(perspective(.536, width / height, .4, 72, anchor.x * 2 - 1, 1 - anchor.y * 2), view);
    const rot = [Math.cos(s.yaw), Math.sin(s.yaw)];
    const putView = (u, r) => { gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform2fv(u.uRotation, r); };
    const draw = (g, mode = gl.TRIANGLES) => { gl.bindVertexArray(g.vao); gl.drawArrays(mode, 0, g.n); };
    const vU = 1 - anchor.y;
    const key = `${s.yaw.toFixed(3)}/${s.tilt.toFixed(3)}/${s.lean.toFixed(3)}/${s.wish}`;
    // Store both light states and real depth. Falling snow/rising light don't need to
    // resubmit thirteen thousand sprigs every frame when the music box is at rest.
    const drawStatic = (buffer, lit) => {
      if (buffer.key === key) return;
      const tone = lit ? .88 : 0;
      bind(buffer); gl.depthMask(true); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
      let u = use(sky); tex(u.uPlate, plate); gl.uniform2f(u.uAnchor, anchor.x, vU); gl.uniform1f(u.uWarm, tone); screenPass();
      gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      u = use(floor); putView(u, [1, 0]); gl.uniform1f(u.uWarm, tone); gl.uniform1f(u.uBurst, 0); gl.uniform1f(u.uPulseAge, -1); draw(geo.ground);
      gl.disable(gl.BLEND);
      u = use(solid); putView(u, rot); gl.uniform3fv(u.uEye, eye);
      gl.uniform1f(u.uFlow, lit ? 1.19 : -.17); gl.uniform1f(u.uTime, 1.04); gl.uniform1f(u.uWarm, tone); gl.uniform1f(u.uBurst, 0); draw(geo.tree);
      gl.depthMask(false); gl.enable(gl.BLEND);
      if (s.wish) {
        if (wish !== s.wish) {
          wish = s.wish; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, wishInk);
          gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, paintInscription(wish));
          gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        }
        u = use(inscription); putView(u, rot); gl.uniform3fv(u.uEye, eye); tex(u.uWish, wishInk); draw(geo.wish);
      }
      u = use(glass); putView(u, [1, 0]); gl.uniform3fv(u.uEye, eye); gl.uniform1f(u.uWarm, tone); draw(geo.glass);
      gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
      buffer.key = key;
    };
    const blending = s.flow > -.105 && (s.flow < 1.175 || s.pulseAge >= 0);
    const reference = blending || s.flow <= -.105 ? cold : warm;
    drawStatic(reference, reference === warm);
    if (blending) drawStatic(warm, true);
    gl.depthMask(true);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, reference.fbo); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, scene.fbo);
    gl.blitFramebuffer(0, 0, scene.w, scene.h, 0, 0, scene.w, scene.h, gl.DEPTH_BUFFER_BIT | (blending ? 0 : gl.COLOR_BUFFER_BIT), gl.NEAREST);
    bind(scene);
    let u;
    if (blending) {
      u = use(kindle); tex(u.uQuiet, cold.tex); tex(u.uLit, warm.tex, 1); tex(u.uDepth, cold.depthTex, 2);
      gl.uniform2f(u.uAnchor, anchor.x, vU); gl.uniform2f(u.uAperture, 2 * Math.tan(.268) * width / height, 2 * Math.tan(.268));
      gl.uniform3fv(u.uEye, eye); gl.uniformMatrix3fv(u.uBasis, false, [view[0],view[4],view[8],view[1],view[5],view[9],view[2],view[6],view[10]]);
      gl.uniform1f(u.uFlow, s.flow); gl.uniform1f(u.uWarm, s.warm); gl.uniform1f(u.uBurst, s.burst); gl.uniform1f(u.uPulseAge, s.pulseAge); screenPass();
    }
    gl.enable(gl.DEPTH_TEST); gl.depthMask(false); gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    u = use(points); putView(u, rot);
    gl.uniform1f(u.uTime, s.time); gl.uniform1f(u.uScale, canvas.height / height); gl.uniform1f(u.uWarm, s.warm);
    gl.uniform1f(u.uFlow, s.flow); gl.uniform1f(u.uPulseAge, s.pulseAge); gl.uniform1f(u.uBurst, s.burst);
    gl.uniform1f(u.uSpread, 11 + 12 * clamp(width / height, .48, 2)); draw(geo.points, gl.POINTS);
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);

    bind(bloomA); u = use(bright); tex(u.uScene, scene.tex); gl.uniform2f(u.uTexel, .93 / scene.w, .93 / scene.h); screenPass();
    bind(bloomB); u = use(blur); tex(u.uImage, bloomA.tex); gl.uniform2f(u.uOffset, 1.38 / bloomB.w, 0); screenPass();
    bind(bloomA); tex(u.uImage, bloomB.tex); gl.uniform2f(u.uOffset, 0, 1.38 / bloomB.h); screenPass();
    bind(null); u = use(finish); tex(u.uScene, scene.tex); tex(u.uBloom, bloomA.tex, 1);
    gl.uniform1f(u.uWarm, s.warm); gl.uniform1f(u.uBurst, s.burst); gl.uniform1f(u.uZoom, dolly); gl.uniform2f(u.uAnchor, anchor.x, vU); gl.uniform2f(u.uTexel, 1 / scene.w, 1 / scene.h); screenPass();
  }

  return { resize, render };
}
