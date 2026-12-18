export const fullVertex = `#version 300 es
out vec2 vUv;
void main() {
  vUv = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(vUv * 2.0 - 1.0, 0.0, 1.0);
}`;

export const skyFragment = `#version 300 es
precision mediump float;
uniform sampler2D uPlate;
uniform vec2 uAnchor;
uniform float uWarm;
out vec4 outColor;
in vec2 vUv;
void main() {
  vec3 plate = texture(uPlate, vUv).rgb;
  vec2 p = (vUv-uAnchor)*vec2(3.8,2.15);
  float air = exp(-dot(p,p)*1.15);
  plate = mix(plate, plate*vec3(1.28,1.02,.83)+vec3(.11,.053,.016)*air, uWarm*air*.92);
  outColor = vec4(plate,1.0);
}`;

export const meshVertex = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNormal;
layout(location=2) in vec3 aAlbedo;
layout(location=3) in vec4 aSurface;
uniform mat4 uVP;
uniform vec2 uRotation;
out vec3 vPos;
out vec3 vNormal;
out vec3 vAlbedo;
out vec3 vLocal;
flat out vec4 vSurface;
vec3 rotateStage(vec3 p) {
  return vec3(p.x*uRotation.x+p.z*uRotation.y,p.y,p.z*uRotation.x-p.x*uRotation.y);
}
void main() {
  vPos=rotateStage(aPos);
  vLocal=aPos;
  vNormal=rotateStage(aNormal);
  vAlbedo=aAlbedo;
  vSurface=aSurface;
  gl_Position=uVP*vec4(vPos,1.0);
}`;

export const meshFragment = `#version 300 es
precision highp float;
in vec3 vPos;
in vec3 vNormal;
in vec3 vAlbedo;
flat in vec4 vSurface;
uniform vec3 uEye;
uniform float uFlow;
uniform float uWarm;
uniform float uBurst;
uniform float uTime;
uniform vec2 uRotation;
out vec4 outColor;

vec3 tonemap(vec3 x) { return pow(1.0-exp(-max(x,0.0)*1.14),vec3(.455)); }
float studio(vec3 reflection, vec3 target, float focus) { return pow(max(dot(reflection,target),0.0),focus); }
void main() {
  float metal=vSurface.x, rough=vSurface.y, emission=vSurface.z, kind=vSurface.w;
  vec3 v=normalize(uEye-vPos), n=normalize(vNormal);
  if (kind==1.0 || kind==2.0) { n *= (dot(n,v)<-.04 ? -1.0 : 1.0); }
  vec3 r=reflect(-v,n);
  vec3 color=vAlbedo*vAlbedo;
  float hemi=.36+.26*max(n.y,0.0);
  vec3 key=normalize(vec3(-4.5,6.8,5.0)-vPos*.29);
  vec3 rim=normalize(vec3(4.0,4.5,-4.5)-vPos*.14);
  vec3 fill=vec3(.49,.13,.862);
  float ndk=max(dot(n,key),0.0), ndr=max(dot(n,rim),0.0), ndf=max(dot(n,fill),0.0);
  vec3 tint=mix(vec3(1.11,1.15,1.06),vec3(1.81,1.03,.43),uWarm*.80);
  vec3 irradiance=vec3(.64,.81,.71)*hemi+tint*(.81*ndk)+vec3(.49,1.18,.97)*(.94*ndr)+vec3(.89,.71,.48)*(.40*ndf);
  float ao=.69+.31*smoothstep(.03,2.4,length(vPos.xz)+max(0.0,vPos.y-.65)*.6);
  float fresnel=pow(1.0-max(dot(n,v),0.0),4.0);
  vec3 lit=color*irradiance*ao*(1.0-.74*metal);
  vec3 reflection=vec3(.11,.185,.166)+.12*max(r.y,0.0)+.07*max(r.z,0.0);
  float focus=mix(72.0,7.0,rough);
  reflection += studio(r,key,focus*.65)*vec3(1.80,1.53,1.13);
  reflection += studio(r,rim,focus*.43)*vec3(.74,1.41,1.22);
  reflection += studio(r,vec3(.7,.19,.689),focus*1.45)*vec3(.91,.70,.49);
  reflection += exp(-31.0*abs(r.x+.12+.19*r.y))*max(0.0,r.y+.32)*vec3(.79,.9,.8);
  float broad = pow(max(dot(n,normalize(v+key)),0.0),mix(76.0,6.0,rough));
  lit += reflection*mix(vec3(.065),color*.92+.037,metal)*(1.0+.65*fresnel);
  lit += broad*vec3(.16,.155,.13)*(1.0-metal)*(.8-rough*.45);

  float ht=clamp((vPos.y-.92)/4.64,0.0,1.0);
  float fresh=exp(-178.0*(ht-uFlow)*(ht-uFlow))*smoothstep(0.0,.065,uFlow)*(1.0-smoothstep(1.015,1.16,uFlow));
  float awake=smoothstep(ht-.025,ht+.083,uFlow)*smoothstep(0.0,.08,uFlow);
  float twinkle=.96+.04*sin(uTime*2.1+vPos.y*11.7+vPos.z*16.1);
  if (kind==1.0) {
    lit += color*(.115+.57*fresnel)*vec3(.59,1.11,.91);
    float coil=.21+3.76*6.2831853*ht+.13*sin(ht*13.19469);
    float az=atan(vPos.x,vPos.z)-atan(uRotation.y,uRotation.x);
    float offset=abs(fract((az-coil)*.15915494+.5)-.5)*1.23;
    float r=.195+1.86*pow(1.0-ht,.93)-.01*ht+.068*sin(ht*21.237167);
    float delta=length(vPos.xz)-r;
    float nearRibbon=1.0/(1.0+47.0*offset*offset+16.0*delta*delta);
    lit += (color*.69+vec3(.094,.041,.007))*(awake*.59+fresh*2.26)*nearRibbon*vec3(1.66,1.07,.48);
    lit += color*vec3(1.03,.51,.23)*(awake*.105+uBurst*.32);
  } else if (kind==2.0) {
    lit += color*(.055+.34*awake+1.35*fresh)*vec3(1.48,1.05,.59);
  } else if (kind==3.0) {
    emission *= .24+twinkle*(awake*2.24+fresh*6.1);
  } else if (kind==4.0) {
    emission *= .46+smoothstep(.98,1.12,uFlow)*1.78+uBurst*5.5;
  } else {
    // Amber bounce lights the snow, the bows and the front fillet separately from the sky.
    float seat=(1.0-smoothstep(.52,1.18,vPos.y))*(.30+.70*max(dot(n,normalize(vec3(.3,1.0,.7))),0.0));
    float pools=.31+.69*exp(-.51*length(vPos.xz-vec2(.33,1.22)));
    lit += (color*vec3(.93,.51,.18)+metal*vec3(.065,.029,.008))*seat*pools*(uWarm+uBurst*.36);
    if (rough>.81 && vPos.y<.67) lit*=.87;
  }
  lit+=color*emission;
  outColor=vec4(tonemap(lit),1.0);
}`;

export const glassFragment = `#version 300 es
precision highp float;
in vec3 vPos;
in vec3 vNormal;
uniform vec3 uEye;
uniform float uWarm;
out vec4 outColor;
void main() {
  vec3 n=normalize(vNormal), v=normalize(uEye-vPos);
  float facing=dot(n,v);
  if (facing < .005) discard;
  float rim=pow(1.0-facing,5.8), cut=pow(1.0-facing,22.0);
  float y=vPos.y;
  float rimWindow=.60+.40*sin(.85*y+.91*n.x+.4);
  vec3 r=reflect(-v,n);
  float left=exp(-12.0*abs(r.x+.67-.12*r.y)) * smoothstep(-.33,.20,r.y) * (1.0-smoothstep(.63,.86,r.y));
  float right=exp(-42.0*abs(r.x-.81+.11*r.y)) * smoothstep(-.30,.11,r.y) * (1.0-smoothstep(.69,.88,r.y));
  float arch=pow(max(dot(r,normalize(vec3(.42,.93,.12))),0.0),38.0);
  float foot=exp(-abs(y-.573)*24.0)*.07;
  float grain=.96+.04*sin(y*64.0+n.x*127.0);
  float opacity=(rim*.166+cut*.19)*rimWindow+left*.071+right*.19+arch*.112+foot;
  float candle=exp(-44.0*abs(r.x+.90+.135*r.y))*smoothstep(-.49,-.02,r.y)*(1.0-smoothstep(.34,.67,r.y));
  opacity+=uWarm*(candle*.137+rim*.064+arch*.041);
  vec3 ice=mix(vec3(.67,.87,.83),vec3(.97,.81,.56),clamp(uWarm*(.49+.31*candle)+.21*left,0.0,1.0));
  outColor=vec4(ice,opacity*grain);
}`;

export const floorFragment = `#version 300 es
precision highp float;
in vec3 vPos;
uniform float uWarm;
uniform float uBurst;
uniform float uPulseAge;
out vec4 outColor;
float grain(vec2 a){ return fract(sin(dot(a,vec2(127.1,311.7)))*43758.5453); }
void main() {
  float r=length(vPos.xz), angle=atan(vPos.z,vPos.x);
  float fade=exp(-r*r*.029)*(1.0-smoothstep(5.0,8.0,r));
  float contact=1.0-smoothstep(2.17,3.08,r);
  vec3 cool=vec3(.100,.175,.148);
  vec3 amber=vec3(.26,.203,.126);
  vec3 col=mix(cool,amber,uWarm*.85)*(.92+.085*sin(angle*2.0+.48));
  col*=1.0-.86*contact;
  float ripple=exp(-19.0*abs(r-(2.42+max(0.0,uPulseAge)*2.65)))*uBurst;
  float filigree=exp(-145.0*abs(r-3.06))+.45*exp(-143.0*abs(r-3.15));
  float ticks=exp(-147.0*abs(r-3.10))*pow(abs(sin(angle*47.0)),15.0);
  col+=vec3(.66,.53,.33)*(filigree*.099+ticks*.15+ripple*.43);
  col+=vec3(.045)*(grain(floor(vPos.xz*223.0))-.5);
  outColor=vec4(max(col,0.0),clamp(fade+contact*.17,0.0,1.0));
}`;

export const engravingFragment = `#version 300 es
precision highp float;
in vec3 vLocal;
in vec3 vPos;
in vec3 vNormal;
uniform vec3 uEye;
uniform sampler2D uWish;
out vec4 outColor;
void main() {
  float facing=dot(normalize(vNormal),normalize(uEye-vPos));
  if (facing<.035) discard;
  vec2 uv=vec2(atan(vLocal.x,vLocal.z)/1.572+.5,(vLocal.y-.043)/.316);
  vec4 ink=texture(uWish,uv);
  outColor=vec4(ink.rgb*mix(.69,1.0,sqrt(facing)),ink.a);
}`;

export const pointVertex = `#version 300 es
precision highp float;
layout(location=0) in vec4 aSeed;
layout(location=1) in float aKind;
uniform mat4 uVP;
uniform vec2 uRotation;
uniform float uTime;
uniform float uScale;
uniform float uWarm;
uniform float uFlow;
uniform float uPulseAge;
uniform float uBurst;
uniform float uSpread;
out vec3 vColor;
out float vAlpha;
out float vShape;
const float TAU=6.283185307;
vec3 rotateStage(vec3 p) {
  return vec3(p.x*uRotation.x+p.z*uRotation.y,p.y,p.z*uRotation.x-p.x*uRotation.y);
}
void main() {
  vec3 p=vec3(0.0), q=vec3(aSeed);
  float k=aSeed.w, t=uTime, size=4.0;
  if (aKind==0.0) {
    float zq=pow(q.z,2.8);
    p=vec3((q.x-.55)*uSpread*mix(1.35,.71,zq)+sin(t*.31+k*TAU+q.y*4.0)*(.22+zq*.37),mod(q.y*11.0+7.0-t*(.20+.49*k),11.0)-1.1,-6.6+zq*12.8);
    size=(.85+pow(k,3.1)*3.0)*(1.0+zq*.95);
    vColor=mix(vec3(.77,.91,.86),vec3(1.0,.88,.68),k*k*uWarm*.69);
    vAlpha=(.21+.49*k)*(.87+.13*sin(t+k*141.0))*smoothstep(2.48,2.92,length(p.xz));
    vShape=k>.93?1.0:0.0;
  } else if (aKind==1.0) {
    float y=q.y*5.72+.47+sin(t*.57+q.x*TAU)*.11;
    float s=TAU*q.x+(t*.093+q.z*.14), r=2.1*pow(max(0.0,1.0-q.y),.69)+.16+q.z*.54;
    p=rotateStage(vec3(sin(s)*r,y,cos(s)*r));
    float rest=.48+.52*pow(.5+.5*sin(t*(1.15+k)+q.z*124.0+q.y*7.0),2.0);
    float ht=clamp((y-.92)/4.64,0.0,1.0);
    float fire=exp(-102.0*(ht-uFlow)*(ht-uFlow))*smoothstep(0.0,.065,uFlow)*(1.0-smoothstep(1.03,1.15,uFlow));
    vColor=mix(vec3(.91,.90,.73),vec3(1.0,.75,.38),uWarm*.52+fire*.48);
    size=2.0+pow(k,2.6)*6.4+fire*4.5;
    vAlpha=(.22+.28*k)*rest+fire*.32;
    vShape=k>.68?1.0:0.0;
  } else if (aKind==2.0) {
    float age=max(0.0,uPulseAge-.33*q.z);
    float s=q.x*TAU, speed=1.08+2.40*pow(q.y,1.13);
    float radius=(1.0-exp(-2.4*age))*speed*(.75+.082*age);
    p=vec3(radius*sin(s),5.89+age*(.48+k*1.6)-age*age*(.82+.94*q.z),radius*cos(s));
    vColor=mix(vec3(.99,.66,.22),vec3(1.0,.95,.75),q.y);
    size=(1.65+k*7.5)*(1.0+uBurst*.66);
    vAlpha=smoothstep(.01,.14,age)*(1.0-smoothstep(.42,1.54+q.y*.52,age))*(.65+k*.35)*step(0.0,uPulseAge);
    vShape=k>.33?1.0:0.0;
  } else if(aKind==3.0) {
    p=vec3(0.0,5.89,.26);
    vColor=mix(vec3(1.0,.81,.49),vec3(1.0,.94,.73),uBurst);
    size=30.0+uBurst*123.0+13.0*uWarm;
    vAlpha=.48+.41*uBurst; vShape=2.0;
  } else {
    float f=q.x;
    float a=.21+3.76*TAU*f+.13*sin(f*TAU*2.1);
    float d=f-uFlow;
    float r=.09+1.86*pow(1.0-f,.93)+.105-.01*f+.068*sin(f*TAU*3.38);
    float wave=exp(-154.0*d*d)*smoothstep(.008,.074,uFlow)*(1.0-smoothstep(.99,1.13,uFlow));
    p=rotateStage(vec3(sin(a)*(r+.032*q.z),.92+4.64*f+.06*sin(2.0*a+.45)+(q.y-.5)*(.11+wave*.38),cos(a)*(r+.032*q.z)));
    vColor=vec3(1.0,.77,.38); size=1.5+wave*8.0*k; vAlpha=wave*(.34+k*.56); vShape=k>.70?1.0:0.0;
  }
  gl_Position=uVP*vec4(p,1.0);
  gl_PointSize=clamp(uScale*size*clamp(14.0/gl_Position.w,.46,2.4),1.0,154.0);
}`;

export const pointFragment = `#version 300 es
precision mediump float;
in float vAlpha;
in float vShape;
in vec3 vColor;
out vec4 outColor;
void main() {
  vec2 p=abs(gl_PointCoord*2.0-1.0);
  float d=dot(p,p);
  float pearl=exp(-d*10.0)*(1.0-smoothstep(.64,1.0,d));
  float flare=.0;
  if (vShape>.5) flare=(exp(-p.x*30.0-p.y*4.9)+exp(-p.y*36.0-p.x*5.4))*(1.0-smoothstep(.4,.96,d));
  if (vShape>1.5) {
    pearl=exp(-d*12.0)*.59+exp(-d*43.0)*.66+exp(-d*4.1)*.15;
    flare=(exp(-p.x*49.0-p.y*3.4)+exp(-p.y*63.0-p.x*5.0)+exp(-abs(p.x-p.y)*73.0-(p.x+p.y)*8.8)*.21)*.83*(1.0-smoothstep(.40,1.0,d));
  }
  outColor=vec4(vColor,clamp(vAlpha*(pearl+flare*.65),0.0,1.0));
}`;

export const kindleFragment = `#version 300 es
precision highp float;
uniform sampler2D uQuiet;
uniform sampler2D uLit;
uniform sampler2D uDepth;
uniform vec2 uAnchor;
uniform vec2 uAperture;
uniform vec3 uEye;
uniform mat3 uBasis;
uniform float uFlow;
uniform float uWarm;
uniform float uBurst;
uniform float uPulseAge;
in vec2 vUv;
out vec4 outColor;
void main() {
  vec3 cold=texture(uQuiet,vUv).rgb;
  vec3 warm=texture(uLit,vUv).rgb;
  float depth=texture(uDepth,vUv).r;
  float dist=(.4*72.0)/(72.0-depth*(72.0-.4));
  vec2 aperture=(vUv-uAnchor)*uAperture;
  vec3 pos=uEye+uBasis*vec3(aperture*dist,-dist);
  float y=clamp((pos.y-.92)/4.64,0.0,1.0);
  float awake=smoothstep(y-.081,y+.090,uFlow)*smoothstep(-.027,.113,uFlow);
  float hot=exp(-235.0*(y-uFlow)*(y-uFlow))*smoothstep(-.01,.048,uFlow)*(1.0-smoothstep(1.02,1.14,uFlow));
  float delta=dot(max(warm-cold,0.0),vec3(.42,.43,.15));
  vec3 result=mix(cold,warm,awake);
  if (depth>.9997) result=mix(cold,warm,min(1.0,uWarm/.88));
  else if (pos.y<-.10) {
    float r=length(pos.xz);
    float pulse=exp(-13.0*abs(r-2.5-uPulseAge*2.7))*uBurst;
    result=mix(cold,warm,min(1.0,uWarm/.88))+pulse*vec3(.36,.25,.12);
  } else {
    result += vec3(1.0,.69,.29)*hot*(.023+delta*.88);
  }
  outColor=vec4(result,1.0);
}`;

export const brightFragment = `#version 300 es
precision mediump float;
uniform sampler2D uScene;
uniform vec2 uTexel;
in vec2 vUv;
out vec4 outColor;
void main() {
  vec3 c=texture(uScene,vUv+uTexel*vec2(-1.0,-1.0)).rgb+texture(uScene,vUv+uTexel*vec2(1.0,-1.0)).rgb
       +texture(uScene,vUv+uTexel*vec2(-1.0,1.0)).rgb+texture(uScene,vUv+uTexel*vec2(1.0,1.0)).rgb;
  c*=.25;
  float b=max(c.r,max(c.g,c.b));
  outColor=vec4(c*smoothstep(.49,.96,b)*.74,1.0);
}`;

export const blurFragment = `#version 300 es
precision mediump float;
uniform sampler2D uImage;
uniform vec2 uOffset;
in vec2 vUv;
out vec4 outColor;
void main() {
  vec3 c=texture(uImage,vUv).rgb*.227027;
  c+=(texture(uImage,vUv+uOffset*1.384615).rgb+texture(uImage,vUv-uOffset*1.384615).rgb)*.316216;
  c+=(texture(uImage,vUv+uOffset*3.230769).rgb+texture(uImage,vUv-uOffset*3.230769).rgb)*.070270;
  outColor=vec4(c,1.0);
}`;

export const finishFragment = `#version 300 es
precision highp float;
uniform sampler2D uScene;
uniform sampler2D uBloom;
uniform float uWarm;
uniform float uBurst;
uniform float uZoom;
uniform vec2 uAnchor;
uniform vec2 uTexel;
in vec2 vUv;
out vec4 outColor;
void main() {
  vec2 uv=uAnchor+(vUv-uAnchor)*(1.0-uZoom);
  vec3 c=texture(uScene,uv).rgb;
  vec3 bloom=texture(uBloom,uv).rgb;
  // Gather one-pixel diagonals only on contrast edges, preserving fine needle tips.
  vec3 a=texture(uScene,uv+uTexel*vec2(.68,.68)).rgb;
  vec3 b=texture(uScene,uv-uTexel*vec2(.68,.68)).rgb;
  float range=abs(dot(a-b,vec3(.24,.68,.08)));
  c=mix(c,(a+b+c)*.33333,smoothstep(.08,.40,range)*.56);
  c+=bloom*(.32+uWarm*.13+uBurst*.35)*vec3(1.0,.87,.69);
  vec2 q=(vUv-uAnchor)*vec2(3.13,2.41);
  c+=exp(-dot(q,q)*2.1)*uBurst*vec3(.058,.039,.018);
  float grain=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
  vec2 p=(vUv-.5)*vec2(1.09,.91);
  float vignette=1.0-.40*smoothstep(.26,.72,length(p));
  outColor=vec4(max(c*vignette+grain*.019,0.0),1.0);
}`;
