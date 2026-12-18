import { material, Mesh } from './geometry.js';

export function inscriptionSurface() {
  const mesh = new Mesh(192), ink = material('#e9c585');
  const radius = 2.466;
  for (let i = 0; i < 32; i++) {
    const a = -.786 + i * 1.572 / 32, b = -.786 + (i + 1) * 1.572 / 32;
    const pos = (t, y) => [radius * Math.sin(t), y, radius * Math.cos(t)];
    mesh.quad(pos(a, .043), pos(b, .043), pos(b, .359), pos(a, .359), ink);
  }
  return mesh;
}

export function paintInscription(text) {
  const plate = document.createElement('canvas'); plate.width = 960; plate.height = 100;
  const ctx = plate.getContext('2d');
  drawInscription(ctx, text);
  return plate;
}

export function drawInscription(ctx, text) {
  const rim = ctx.createLinearGradient(0, 0, 910, 126);
  rim.addColorStop(0, '#886643'); rim.addColorStop(.12, '#e0b983'); rim.addColorStop(.42, '#e4c295'); rim.addColorStop(.73, '#efd6a6'); rim.addColorStop(1, '#95734d');
  ctx.save();
  ctx.beginPath(); ctx.moveTo(19, 1); ctx.lineTo(941, 1); ctx.lineTo(959, 22); ctx.lineTo(959, 78); ctx.lineTo(941, 99); ctx.lineTo(19, 99); ctx.lineTo(1, 78); ctx.lineTo(1, 22); ctx.closePath();
  ctx.fillStyle = rim; ctx.fill(); ctx.clip();
  ctx.strokeStyle = '#5f442dc2'; ctx.lineWidth = 6; ctx.stroke();
  ctx.strokeStyle = '#6f4d2e90'; ctx.lineWidth = 2; ctx.strokeRect(17, 13, 926, 74);
  ctx.fillStyle = '#5a3f2d70';
  for (const x of [34, 926]) {
    ctx.beginPath(); ctx.moveTo(x, 41); ctx.lineTo(x + 8, 50); ctx.lineTo(x, 59); ctx.lineTo(x - 8, 50); ctx.closePath(); ctx.fill();
  }
  ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
  ctx.font = '600 60px Georgia, "Songti SC", "SimSun", "Microsoft YaHei UI", serif';
  ctx.fillStyle = '#ffedc693'; ctx.fillText(text, 480, 53, 820);
  ctx.fillStyle = '#312722'; ctx.fillText(text, 480, 50, 820);
  ctx.restore();
}
