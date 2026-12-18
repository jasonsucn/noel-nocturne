import { framing, paintAtmosphere } from './atmosphere.js';
import { randomSeed, TAU } from './geometry.js';
import { drawInscription } from './engraving.js';

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
  ctx.fillStyle = color; ctx.fill();
}

function posterTree(ctx, lit, wish) {
  const rnd = randomSeed(810012), Y = (y) => 2.95 - y;
  const lamp = lit ? '#fff1bd' : '#e2bc77';
  const shadow = ctx.createRadialGradient(0,0,0,0,0,1);
  shadow.addColorStop(0,'#020b09'); shadow.addColorStop(.4,'#05110c'); shadow.addColorStop(1,'#09191100');
  ctx.save(); ctx.translate(0, Y(-.03)); ctx.scale(3.75,.51); ellipse(ctx,0,0,1,1,shadow); ctx.restore();

  const bronze = ctx.createLinearGradient(-2.55,0,2.55,0);
  bronze.addColorStop(0,'#493d2b'); bronze.addColorStop(.18,'#e1be83'); bronze.addColorStop(.48,'#9f7750'); bronze.addColorStop(.77,'#d5b077'); bronze.addColorStop(1,'#645036');
  const caseTone = ctx.createLinearGradient(-2.55,0,2.55,0);
  caseTone.addColorStop(0,'#122017'); caseTone.addColorStop(.36,'#314539'); caseTone.addColorStop(.69,'#14271e'); caseTone.addColorStop(1,'#0b1914');
  const rim = (y, radius, h, ink) => {
    ellipse(ctx,0,Y(y),radius,.32,ink); ellipse(ctx,0,Y(y+h),radius,.32,ink);
    ctx.fillStyle=ink; ctx.fillRect(-radius,Y(y+h),radius*2,h);
  };
  rim(.13,2.53,.18,bronze); rim(.195,2.53,.046,'#846c4a'); rim(.25,2.49,.274,caseTone);
  rim(.273,2.50,.032,bronze); rim(.535,2.49,.051,bronze);
  const snow = ctx.createRadialGradient(-.56,Y(.58)-.1,.09,0,Y(.57),2.57);
  snow.addColorStop(0,'#d7e4ce'); snow.addColorStop(.80,'#809b91'); snow.addColorStop(1,'#546f64');
  ellipse(ctx,0,Y(.588),2.408,.318,snow);
  for (let i=0;i<278;i++) {
    const a=rnd()*TAU, d=Math.sqrt(rnd()), x=Math.sin(a)*d*2.36, y=Y(.59)+Math.cos(a)*d*.307;
    ellipse(ctx,x,y,.005+rnd()*.023,.005+rnd()*.009,i%4?'#c0d5be68':'#f4efcfb7');
  }
  for (let s of [-1,1]) for (let i=0;i<21;i++) {
    let v=.34+i*.082, y=Y(.14)-Math.pow(v/2.4,2)*.335;
    ctx.strokeStyle='#bd99698f'; ctx.lineWidth=.009;
    ctx.beginPath(); ctx.moveTo(s*v,y); ctx.quadraticCurveTo(s*(v+.042),y-.086,s*(v+.091),y-.103); ctx.stroke();
  }
  ellipse(ctx,0,Y(.201),.22,.139,bronze); ellipse(ctx,0,Y(.201),.189,.112,'#28372e');
  drawStar(ctx,0,Y(.201),.082,'#edd29b');
  if (wish) {
    ctx.save(); ctx.translate(-1.715,Y(.34)); ctx.scale(3.43/960,.304/100);
    drawInscription(ctx,wish); ctx.restore();
  }

  ctx.save();
  ctx.lineCap='round';
  const leaves=['#143c2f','#275943','#346f53','#408365','#548f6b','#76a384','#9cbf9b','#cbdbb8'];
  for (let i=0;i<4720;i++) {
    const f=rnd() ** 1.52, y=Y(.78+f*4.92);
    const r=(.095+1.96*(1-f)**.96)*(.85+.15*Math.sin(f*TAU*13+.42));
    const xi=(rnd()*2-1), x=xi*r*(.84+rnd()*.16);
    const dy=(rnd()-.43)*(.28-.15*f), dx=(xi+.16*(rnd()-.5))*(.05+.18*rnd())*(1-.64*f);
    const k=Math.floor(5.75*rnd()+1.23*Math.abs(xi));
    ctx.strokeStyle=leaves[k]; ctx.lineWidth=.008+rnd()*.023;
    ctx.beginPath(); ctx.moveTo(x-dx*.78,y-dy*.5); ctx.lineTo(x+dx,y+dy); ctx.stroke();
  }
  const spiral=[];
  for (let i=0;i<=260;i++) {
    const f=i/260, a=.21+f*TAU*3.76;
    const x=Math.sin(a)*(.19+1.86*(1-f)**.93), y=Y(.92+4.64*f+.062*Math.sin(2*a));
    const z=Math.cos(a); spiral.push([x,y,z,f]);
  }
  for (let i=1;i<spiral.length;i++) {
    const [x,y,z,f]=spiral[i], [xx,yy]=spiral[i-1];
    if (z<-.21) continue;
    ctx.strokeStyle=z>.61?'#d0a460':'#937449'; ctx.lineWidth=(.17-f*.08)*Math.min(1,.4+z); ctx.beginPath();ctx.moveTo(xx,yy);ctx.lineTo(x,y);ctx.stroke();
    ctx.strokeStyle=lit?'#f8d68e':'#e6c587';ctx.lineWidth=.016;ctx.beginPath();ctx.moveTo(xx,yy-.052);ctx.lineTo(x,y-.050);ctx.stroke();
    if (i%5===1) ellipse(ctx,x,y+.082,.024,.023,lamp);
  }
  for (let i=0;i<41;i++) {
    const f=rnd()**1.42*.91, r=(.11+rnd()*.053)*(1-.65*f), x=(rnd()*2-1)*(.17+1.69*(1-f));
    const y=Y(1.02+4.42*f);
    const bauble=ctx.createRadialGradient(x-r*.35,y-r*.43,r*.07,x,y,r);
    const ink=[['#ffcebf','#ae5557','#542436'],['#fff0bb','#d0a266','#79573a'],['#e1f0d8','#8db6a6','#395a50']][i%3];
    bauble.addColorStop(0,ink[0]);bauble.addColorStop(.26,ink[1]);bauble.addColorStop(.79,ink[2]);bauble.addColorStop(1,ink[1]);
    ellipse(ctx,x,y,r,r*1.08,bauble);
    ctx.fillStyle='#dab87e';ctx.fillRect(x-r*.26,y-r*1.21,r*.51,r*.31);
  }
  ctx.restore();
  for (const [x,y,w,h,wrap] of [[-1.52,.64,.39,.26,'#743f43'],[-.85,.60,.44,.23,'#586f59'],[1.11,.65,.44,.25,'#967044'],[1.74,.63,.32,.31,'#823f47']]) {
    ctx.fillStyle=wrap;ctx.fillRect(x-w/2,Y(y+h),w,h);
    ctx.fillStyle='#ffffff20';ctx.fillRect(x-w*.53,Y(y+h),w*1.06,.064);
    ctx.fillStyle='#d4b279';ctx.fillRect(x-.026,Y(y+h),.052,h);
    ctx.strokeStyle='#e2c68c';ctx.lineWidth=.016;ctx.beginPath();ctx.moveTo(x,Y(y+h));ctx.bezierCurveTo(x-.21,Y(y+h+.21),x-.26,Y(y+h+.065),x,Y(y+h));ctx.bezierCurveTo(x+.24,Y(y+h+.185),x+.24,Y(y+h+.045),x,Y(y+h));ctx.stroke();
  }
  const starGlow=ctx.createRadialGradient(0,Y(5.89),0,0,Y(5.89),lit?.85:.55);
  starGlow.addColorStop(0,lit?'#ffdc85da':'#edc58270');starGlow.addColorStop(1,'#f5cd8300');ellipse(ctx,0,Y(5.89),lit?.85:.55,lit?.85:.55,starGlow);
  drawStar(ctx,0,Y(5.89),.382,lamp);drawStar(ctx,-.012,Y(5.9),.182,'#ffefc4');

  ctx.beginPath();ctx.moveTo(-2.42,Y(.59));ctx.lineTo(-2.473,Y(3.3));
  ctx.bezierCurveTo(-2.473,Y(5.04),-1.31,Y(6.49),0,Y(6.49));
  ctx.bezierCurveTo(1.31,Y(6.49),2.473,Y(5.04),2.473,Y(3.3));ctx.lineTo(2.42,Y(.59));
  const edge=ctx.createLinearGradient(-2.48,0,2.48,0);
  edge.addColorStop(0,'#cfe7d4a0');edge.addColorStop(.34,'#c8ddc924');edge.addColorStop(.75,'#cfe6d25c');edge.addColorStop(1,'#d2e7d8b4');ctx.strokeStyle=edge;ctx.lineWidth=.020;ctx.stroke();
  ctx.beginPath();ctx.moveTo(2.31,Y(1.48));ctx.lineTo(2.36,Y(3.36));ctx.bezierCurveTo(2.32,Y(4.51),1.78,Y(5.61),1.1,Y(6.01));ctx.strokeStyle='#d6e8d326';ctx.lineWidth=.092;ctx.stroke();
}

function drawStar(ctx, x, y, size, ink) {
  ctx.beginPath();
  for(let i=0;i<16;i++) {
    const a=i*Math.PI/8, r=size*(i%2?.20:i%4?.43:i%8?.74:1);
    ctx.lineTo(x+Math.sin(a)*r,y+Math.cos(a)*r);
  }
  ctx.closePath();ctx.fillStyle=ink;ctx.fill();
}

export function createPoster(canvas) {
  const ctx=canvas.getContext('2d');
  let w=0,h=0,back,frame,lit=null,inscription='';
  return {
    resize(width,height) {
      if (width===w&&height===h) return;
      w=width;h=height;
      const ratio=Math.min(1.55,window.devicePixelRatio||1);
      canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
      frame=framing(w,h);back=paintAtmosphere(Math.round(w),Math.round(h),frame.x,frame.mobile);lit=null;
    },
    render(s) {
      const on=s.flow>1;
      if (!ctx||!back||(on===lit&&inscription===s.wish)) return;
      lit=on;inscription=s.wish;
      ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
      ctx.drawImage(back,0,0,w,h);
      const unit=frame.span/6.62;
      ctx.save();ctx.translate(w*frame.x,h*frame.y);ctx.scale(unit,unit);posterTree(ctx,lit,inscription);ctx.restore();
    }
  };
}
