import { strict as assert } from 'node:assert';
import { Mesh } from '../src/geometry.js';
import { buildGlass, buildTree } from '../src/tree.js';
import { buildPlinth } from '../src/plinth.js';
import { insulationX } from './model-constants.mjs';

function inspect(name, generate) {
  const m = new Mesh(); generate(m);
  assert.equal(m.verts % 3, 0, `${name}: incomplete triangle`);
  const data = m.buffer();
  let highest = -Infinity, lowest = Infinity, widest = 0, minClearance = Infinity;
  for (let i = 0; i < data.length; i += 13) {
    const [x,y,z,nx,ny,nz] = data.subarray(i, i + 6);
    for (let j=0;j<13;j++) assert(Number.isFinite(data[i+j]), `${name}: nonfinite vertex component`);
    assert(Math.abs(Math.hypot(nx,ny,nz)-1)<.0012, `${name}: invalid normal`);
    const r = Math.hypot(x,z);
    highest = Math.max(highest,y); lowest = Math.min(lowest,y); widest = Math.max(widest,r);
    if (name === 'fir' && y >= .57) minClearance = Math.min(minClearance, insulationX(y)-r);
  }
  assert(widest < 2.565 && highest < 6.50 && lowest > -.17);
  if (name === 'fir') assert(minClearance > .02, `fir and glass collide: ${minClearance}`);
  console.log(`${name}: ${m.verts/3} triangles | radius ${widest.toFixed(3)} | y ${lowest.toFixed(3)}..${highest.toFixed(3)}${name === 'fir' ? ` | glass clearance ${minClearance.toFixed(3)}` : ''}`);
}

inspect('fir',buildTree); inspect('cloche',buildGlass); inspect('music box',buildPlinth);
