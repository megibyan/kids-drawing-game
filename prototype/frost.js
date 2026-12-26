// The opening: a frosted window over the live 3D picture. A finger melts it and leaves a line of light.
//
// How it works. A small WebGL2 canvas of its own paints frost, water and line; draw() copies it onto the given 2D canvas.
//  - Ice ferns are grown once on the CPU (branches stop where they meet another), then baked into textures.
//  - "field" is a map of distances: red = melted for good, green = melted but freezing back, blue = the gold line.
//    The edge of the clear glass is the field minus the height of the crystals, so it is always feathery.
//  - The WebGL picture is repainted only when something moves. A still window costs one drawImage and some glints.

const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const rng = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);

const CORE = 23, HOT = 37, GOLD = 4.4; // half widths in logical px: clear path, first warm melt, line of light
const MELT = 1.2, GROW = 1.7; // seconds
const FAR = -200; // "this stamp does not touch that channel"

// sky: light caught on ridges; deep: colour of thick ice; glow: light from the room; glass: painted stand-in for the scene
const TINTS = {
  room: { sky: [.74, .87, 1], deep: [.17, .27, .5], glow: [1, .7, .36], glass: ['#5b3a34', '#e79a4e', '#ffd998', '#3a2a40'] },
  night: { sky: [.72, .85, 1], deep: [.1, .19, .46], glow: [1, .74, .44], glass: ['#16244f', '#3f5fae', '#ffc478', '#0d1738'] },
  ice: { sky: [.8, .94, 1], deep: [.13, .34, .62], glow: [1, .66, .8], glass: ['#8cc9e6', '#ffd3e2', '#fff3e6', '#5d9fce'] },
  felt: { sky: [.97, .97, .95], deep: [.35, .5, .56], glow: [1, .82, .58], glass: ['#a9c9c4', '#f3dcb8', '#fff2d8', '#7fa9a8'] },
};

// ---------- ice ferns ----------
// Every tip moves one step per tick. A branch that meets another crystal stops, which gives the packed look of real frost.
function growFerns({ w, h, step, tips, wrap = false, seed = 1, every = 3 }) {
  const R = rng(seed), cell = step * .72, gw = Math.ceil(w / cell), gh = Math.ceil(h / cell), grid = new Int32Array(gw * gh);
  const out = []; let live = tips.map((t, i) => ({ ...t, lv: 0, tot: t.left, n: 0, id: i + 1, up: 0 })), id = live.length + 1, tick = 0;
  while (live.length && tick < 400) {
    const next = [];
    for (const t of live) {
      if (t.late > tick) { next.push(t); continue; }
      t.a += t.bend + (R() - .5) * (t.lv ? .05 : .1);
      const x = t.x + Math.cos(t.a) * step, y = t.y + Math.sin(t.a) * step;
      let cx = Math.floor(x / cell), cy = Math.floor(y / cell);
      if (wrap) { cx = (cx + gw) % gw; cy = (cy + gh) % gh; }
      const inside = cx >= 0 && cy >= 0 && cx < gw && cy < gh, k = cy * gw + cx;
      if (inside) { const o = grid[k]; if (o && o !== t.id && o !== t.up && t.n > 1) continue; grid[k] = t.id; } else if (t.n > 6) continue;
      const f = t.left / t.tot, wide = t.lv === 0 ? .8 + 3 * f : t.lv === 1 ? .6 + 1.5 * f : .5 + .7 * f;
      out.push(t.x, t.y, x, y, wide, tick, t.lv === 0 ? 1 : t.lv === 1 ? .8 : .56, t.lv);
      t.x = x; t.y = y; t.n++; t.left--;
      if (t.lv < 2 && t.n % (t.lv ? 2 : every) === 0) {
        const near = Math.min(1, t.n / 9 + .25);
        for (const s of [-1, 1]) {
          const len = t.lv ? Math.round((1.6 + 4.5 * f) * (.7 + R() * .6)) : Math.round(Math.min(34, t.tot * .4) * (.25 + .75 * f) * f ** .3 * near * (.55 + R() * .65));
          if (len > 0) next.push({ x, y, a: t.a + s * (t.lv ? .86 + R() * .2 : .74 + R() * .2), bend: t.lv ? -s * .02 : -s * (.014 + R() * .012) + t.bend * .6, left: len, tot: len, lv: t.lv + 1, n: 0, id: id++, up: t.id });
        }
      }
      if (t.left > 0) next.push(t);
    }
    live = next; tick++;
  }
  const a = new Float32Array(out); for (let i = 5; i < a.length; i += 8) a[i] /= tick || 1;
  return a;
}
function windowFerns(w, h) {
  const R = rng(23), tips = [], m = Math.min(w, h), step = 4;
  const plume = (x, y, a, reach, n) => { for (let i = 0; i < n; i++) { const o = n > 1 ? (i / (n - 1) - .5) * 1.5 : 0; tips.push({ x, y, a: a + o + (R() - .5) * .25, bend: (o ? Math.sign(o) * -1 : R() < .5 ? -1 : 1) * (.006 + R() * .02), left: Math.round(reach * (1 - Math.abs(o) * .35) * (.7 + R() * .5) / step) }); } };
  for (const [x, y] of [[0, 0], [w, 0], [w, h], [0, h]]) plume(x, y, Math.atan2(h / 2 - y, w / 2 - x), m * .92, 4);
  const side = (len, at) => { const n = Math.max(2, Math.round(len / 165)); for (let i = 0; i < n; i++) { const u = (i + .5 + (R() - .5) * .7) / n, mid = 1 - Math.abs(u - .5) * 2; at(u, m * lerp(.62, .34, mid) * (.5 + R() * R() * 1.1)); } };
  side(w, (u, r) => plume(u * w, -4, Math.PI / 2 + (R() - .5) * .9, r, 2)); side(w, (u, r) => plume(u * w, h + 4, -Math.PI / 2 + (R() - .5) * .9, r, 2));
  side(h, (u, r) => plume(-4, u * h, (R() - .5) * .9, r, 2)); side(h, (u, r) => plume(w + 4, u * h, Math.PI + (R() - .5) * .9, r, 2));
  const n = Math.round((w + h) * 2 / 62); for (let i = 0; i < n; i++) { let d = (i + R() * .8) / n * (w + h) * 2, x, y, a; if (d < w) [x, y, a] = [d, -2, Math.PI / 2]; else if ((d -= w) < h) [x, y, a] = [w + 2, d, Math.PI]; else if ((d -= h) < w) [x, y, a] = [d, h + 2, -Math.PI / 2]; else [x, y, a] = [-2, d - w, 0]; tips.push({ x, y, a: a + (R() - .5) * 1.9, bend: (R() - .5) * .11, left: Math.round(m * (.04 + R() * R() * .2) / step), late: 6 + R() * 26 | 0 }); }
  return growFerns({ w, h, step, tips, seed: 5 });
}
const TILE = 420;
function fineFerns() {
  const R = rng(77), tips = [];
  for (let i = 0; i < 34; i++) { const x = R() * TILE, y = R() * TILE, a = R() * TAU, arms = R() < .35 ? 6 : 2; for (let k = 0; k < arms; k++) tips.push({ x, y, a: a + k * TAU / arms, bend: (R() - .5) * .05, left: 8 + R() * 16 | 0 }); }
  return growFerns({ w: TILE, h: TILE, step: 3, tips, wrap: true, seed: 9, every: 2 });
}

export const _grow = (w, h) => [windowFerns(w, h), fineFerns()].map((a) => a.length / 8);

// ---------- shaders ----------
const HEAD = `#version 300 es
precision highp float; precision highp int;
`;
const FULL = `${HEAD}out vec2 uv; void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); uv=p; gl_Position=vec4(p*2.-1.,0.,1.); }`;
const NOISE = `float hash(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.13); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ return vn(p)*.5+vn(p*2.03+7.)*.27+vn(p*4.1+3.)*.15+vn(p*8.3)*.08; }
`;
const SEG_V = `${HEAD}layout(location=0) in vec4 s; layout(location=1) in vec4 k; uniform vec2 size,shift; uniform float fat; out vec2 q; out float len; flat out vec4 kk;
void main(){ vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1., d=s.zw-s.xy; float l=max(length(d),.001), w=k.x*fat+.6; d/=l; len=l; q=vec2(c.x>0.?l+w:-w,c.y*w); vec2 p=s.xy+shift+d*q.x+vec2(-d.y,d.x)*q.y; kk=vec4(w,k.yzw); gl_Position=vec4(p.x/size.x*2.-1.,1.-p.y/size.y*2.,0.,1.); }`;
const SEG_F = `${HEAD}in vec2 q; in float len; flat in vec4 kk; uniform float body; out vec4 o;
void main(){ float d=length(vec2(q.x-clamp(q.x,0.,len),q.y))/kk.x, h=clamp(1.-d,0.,1.); if(body>0.){ o=vec4(0.,0.,h*h*(3.-2.*h)*body,0.); return; } o=vec4(h*kk.z,h>0.?1.-kk.y:0.,0.,0.); }`;

const BAKE_F = `${HEAD}${NOISE}in vec2 uv; uniform sampler2D fern,tile; uniform vec2 size; uniform float dpr; layout(location=0) out vec4 A; layout(location=1) out vec4 B;
float fineAt(vec2 p){ vec2 a=p/${TILE}.; float m=smoothstep(.42,.58,vn(p*.011)); vec2 r=vec2(a.x*.8-a.y*.6,a.x*.6+a.y*.8)*1.27+.37; return mix(texture(tile,a).r,texture(tile,r).r,m); }
float edgeAt(vec2 p){ vec2 e=min(p,size-p)/min(size.x,size.y); float d=min(e.x,e.y); d=mix(d,length(min(e,.3))-.12,.35); return d; }
float hAt(vec2 p){ return texture(fern,vec2(p.x/size.x,1.-p.y/size.y)).r+fineAt(p)*.42; }
void main(){ vec2 p=vec2(uv.x,1.-uv.y)*size; vec4 f=texture(fern,uv); float e=1./dpr;
 vec2 n=vec2(hAt(p+vec2(e,0.))-hAt(p-vec2(e,0.)),hAt(p+vec2(0.,e))-hAt(p-vec2(0.,e)));
 float g=vn(p*.9)*.4+vn(p*.37+9.)*.35+hash(floor(p*dpr))*.25; n+=(vec2(vn(p*.5),vn(p*.5+40.))-.5)*.22;
 float big=fbm(p*.0065+2.), t=1.-smoothstep(.0,.4,edgeAt(p)+(big-.5)*.3); t=clamp(.2+.62*t+(fbm(p*.021)-.5)*.42,0.,1.);
 A=vec4(clamp(n*.55,-1.,1.)*.5+.5,f.r,f.g); B=vec4(t,fineAt(p),g,f.b); }`;

const BLUR_F = `${HEAD}in vec2 uv; uniform sampler2D src; uniform vec2 dir; out vec4 o; void main(){ vec3 c=texture(src,uv).rgb*.2270; c+=(texture(src,uv+dir*1.385).rgb+texture(src,uv-dir*1.385).rgb)*.3162+(texture(src,uv+dir*3.231).rgb+texture(src,uv-dir*3.231).rgb)*.0703; o=vec4(c,1.); }`;

// a stamp of melted glass: a capsule from a to b, or a star
const STAMP_V = `${HEAD}layout(location=0) in vec4 s; layout(location=1) in vec4 w; layout(location=2) in vec2 z; uniform vec2 size; out vec2 q; flat out float len; flat out vec4 ww; flat out vec2 zz;
void main(){ vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1., d=s.zw-s.xy; float l=length(d), r=max(max(w.x,w.y)+32.,max(w.z,w.w)+48.)+max(z.y,0.); d=l>.001?d/l:vec2(1.,0.); len=l; q=vec2(c.x>0.?l+r:-r,c.y*r); vec2 p=s.xy+d*q.x+vec2(-d.y,d.x)*q.y; ww=w; zz=z; gl_Position=vec4(p.x/size.x*2.-1.,1.-p.y/size.y*2.,0.,1.); }`;
const STAMP_F = `${HEAD}in vec2 q; flat in float len; flat in vec4 ww; flat in vec2 zz; out vec4 o;
float star(vec2 p,float r){ const vec2 k1=vec2(.809016994,-.587785252),k2=vec2(-k1.x,k1.y); p.x=abs(p.x); p-=2.*max(dot(k1,p),0.)*k1; p-=2.*max(dot(k2,p),0.)*k2; p.x=abs(p.x); p.y-=r; vec2 ba=.52*vec2(-k1.y,k1.x)-vec2(0,1); float h=clamp(dot(p,ba)/dot(ba,ba),0.,r); return length(p-ba*h)*sign(p.y*ba.x-p.x*ba.y); }
void main(){ float t=len>.001?clamp(q.x/len,0.,1.):0., d=length(vec2(q.x-t*len,q.y)), g=mix(ww.z,ww.w,t)-d; if(zz.y<0.){ o=vec4(0.,0.,0.,.5+(ww.x-abs(q.y)-max(q.x-len,max(-q.x,0.)))/16.); return; } if(zz.y>0.){ float a=zz.x,c=cos(a),s=sin(a); d=star(vec2(c*q.x-s*q.y,-(s*q.x+c*q.y)),zz.y); g=ww.z-abs(d); }
 o=vec4(.5+(ww.x-d)/64.,.5+(ww.y-d)/64.,.5+g/96.,0.); }`;
const COPY_F = `${HEAD}in vec2 uv; uniform sampler2D src; out vec4 o; void main(){ vec4 c=texture(src,uv); o=vec4(0.,max(c.r,c.g),0.,0.); }`;
const FLAT_F = `${HEAD}uniform vec4 col; out vec4 o; void main(){ o=col; }`;

const FINAL_F = `${HEAD}in vec2 uv; uniform sampler2D A,B,field,back,dist; uniform vec2 size,sun; uniform vec3 sky,deep,glow,guest,guestCol; uniform float grow,front,line,fade,flash; out vec4 o;
void main(){ vec4 a=texture(A,uv),b=texture(B,uv),f=texture(field,uv); vec2 p=vec2(uv.x,1.-uv.y)*size; float asp=size.x/size.y;
 float up=smoothstep(0.,.1,grow*1.1-(1.-a.a)); vec2 n=(a.xy*2.-1.)*mix(.4,1.,up); float H=a.b*up, T=b.r*(.55+.45*min(grow,1.)), body=b.a*up, fine=b.g, g=b.b;
 // how far inside the clear glass are we, in px, once the crystals have had their say
 float s=(max(f.r,f.g)-.5)*64.; float shore=s-fine*13.-H*6.-(g-.5)*6.;
 float mf=-99.; if(front>0.){ mf=(front-texture(dist,uv).r)*size.y*1.3-T*70.-fine*50.-H*50.-g*24.; shore=max(shore,mf*.6); }
 float clear=smoothstep(-1.5,3.5,shore), rim=smoothstep(-12.,0.,shore)*(1.-clear);
 // the room, scattered by the ice
 vec2 j=vec2(n.x,-n.y)*(.03+.05*T)+(vec2(g,fract(g*7.3))-.5)*.022; vec3 room=texture(back,uv+j*vec2(1.,asp)).rgb;
 vec2 to=(sun-p)/size.y; float near=exp(-dot(to,to)*2.6); vec2 dir=normalize(to+1e-4);
 float lit=dot(n,vec2(-.55,-.83)), warm=max(dot(n,dir),0.);
 room=pow(room,vec3(.86)); room=mix(vec3(dot(room,vec3(.33))),room,1.12); if(guest.z>0.){ vec2 gd=(p+n*22.*T-guest.xy)/guest.z; room=mix(room,guestCol,exp(-dot(gd,gd)*1.5)*.85); }
 float lum=dot(room,vec3(.4,.4,.2)); room=mix(vec3(lum),room,1.+.35*smoothstep(.4,.9,lum)); room*=1.-.2*smoothstep(.55,1.,lum); lum=min(lum,.8); room*=mix(vec3(.62,.74,1.02),vec3(1.12,1.04,.94),smoothstep(.1,.8,near)); room+=glow*near*.36*(1.15-lum);
 float ice=clamp(T*T*1.15+T*.1+body*(.12+.38*T)+fine*.08+(g-.5)*.16,0.,.94);
 vec3 c=mix(room,deep*(.6+.8*lum)+room*.2,ice); c+=sky*body*(.05+.1*T);
 float ridge=H*H*.8+fine*.24*(.3+T);
 c+=sky*(ridge*(.34+.3*T)+max(lit,0.)*(.3+.45*T))*(1.1-.55*lum)+sky*(g-.45)*.09*(.5+T); c-=vec3(.2,.15,.08)*max(-lit,0.)*(.5+T+.9*lum);
 c+=glow*warm*(.25+1.1*near); 
 c=mix(c,mix(sky,vec3(1.),.6),clamp(smoothstep(.3,.95,H)*(.34+.5*T+.5*max(lit,0.))+fine*fine*.3*(.3+T),0.,.9));
 c+=sky*pow(clamp(g*1.16,0.,1.),20.)*(.15+.6*T);
 // refrozen lip of the melted path, and the line's own light on it
 float gq=(f.b-.5)*96., gl=line*smoothstep(-47.,-2.,gq); vec3 gold=vec3(1.,.72,.26);
 c=mix(c,sky*(.62+.3*fine+.4*lit)+room*.2,rim*rim*.72); c+=gold*gl*gl*(.16+.2*rim);
 float burn=front>0.?smoothstep(-90.,0.,mf)*(1.-clear):0.; c+=(glow*.5+sky*.3)*burn*(.12+.6*H+.5*fine);
 // hair cracks around a peck
 float ck=(f.a-.5)*16.; if(f.a>0.){ c=mix(c,mix(sky,vec3(1.),.5),smoothstep(-.75,.1,ck)*.85); c-=vec3(.14,.12,.08)*smoothstep(-2.4,-1.1,ck)*(1.-smoothstep(-1.1,-.5,ck)); }
 // wet glass just inside the lip
 float wet=clear*(1.-smoothstep(3.,15.,shore)); float al=1.-clear; vec3 pre=max(c,0.); pre=mix(pre,.8+.2*(1.-exp(-(pre-.8)/.2)),step(.8,pre))*al;
 vec2 sl=vec2(dFdx(max(f.r,f.g)),dFdy(max(f.r,f.g))); sl/=length(sl)+1e-4; float bev=dot(sl,vec2(-.5,.86))*(1.-step(.99,max(f.r,f.g)));
 pre+=sky*wet*(.1+.16*fine+.3*max(bev,0.)); al+=wet*(.2+.22*max(-bev,0.)); 
 // the line of light
 float on=smoothstep(-.9,.9,gq)*line, hot=smoothstep(.2,4.2,gq); vec2 px=1./vec2(textureSize(field,0)); vec2 gn=vec2(texture(field,uv+vec2(px.x*1.5,0.)).b-texture(field,uv-vec2(px.x*1.5,0.)).b,texture(field,uv-vec2(0.,px.y*1.5)).b-texture(field,uv+vec2(0.,px.y*1.5)).b)*24.;
 float side=dot(gn,vec2(.5,.86)); vec3 lc=mix(vec3(.96,.55,.1),vec3(1.,.9,.6),hot)+vec3(.12,.14,.16)*side*(1.-hot*.5)+vec3(.1,.14,.2)*smoothstep(.72,.95,hot);
 float halo=(exp(-max(-gq,0.)/5.)*.3+exp(-max(-gq,0.)/15.)*.24)*smoothstep(-47.,-30.,gq); halo*=line*(1.+flash);
 pre=mix(pre,lc,on); al=mix(al,1.,on); pre+=vec3(1.,.62,.2)*halo*(1.-on); al=max(al,halo*.55);
 o=vec4(min(pre,vec3(1.)),clamp(al,0.,1.))*fade; }`;

// water beads (kind 0) and chips of ice (kind 1)
const BIT_V = `${HEAD}layout(location=0) in vec4 s; layout(location=1) in vec4 k; uniform vec2 size; out vec2 q; out vec2 uv; flat out vec4 kk; flat out vec2 mid;
void main(){ vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; q=c*1.15; vec2 d=q*s.z*vec2(1.,s.w); float r=k.y; d=vec2(cos(r)*d.x-sin(r)*d.y,sin(r)*d.x+cos(r)*d.y); vec2 p=s.xy+d; kk=vec4(k.x,k.z,k.w,s.z); mid=vec2(s.x/size.x,1.-s.y/size.y); uv=vec2(p.x/size.x,1.-p.y/size.y); gl_Position=vec4(uv*2.-1.,0.,1.); }`;
const BIT_F = `${HEAD}in vec2 q; in vec2 uv; flat in vec4 kk; flat in vec2 mid; uniform sampler2D back; uniform vec3 sky; out vec4 o;
void main(){ if(kk.x>.5){ vec2 p=q; float e=max(max(p.x*.9+p.y*.45,-p.x*.8+p.y*.5),-p.y)-.5, a=1.-smoothstep(-.12,.06,e); float fc=p.x+p.y*.4>kk.z?1.:.62; o=vec4(mix(sky,vec3(1.),.45)*fc,.9)*a*kk.y; o.rgb*=1.; return; }
 vec2 p=q; float pull=kk.z; p.x*=1.+pull*smoothstep(.2,-1.,p.y)*1.4; float r=length(p), aa=1.6/max(kk.w,1.), a=1.-smoothstep(1.-aa,1.,r); if(a<=0.) discard; float z=sqrt(max(0.,1.-r*r));
 vec3 c=texture(back,mid+vec2(-p.x,p.y)*.16*(1.2-z)).rgb; c=c*(.62+.75*smoothstep(-.7,.9,p.y))+sky*.1; c*=1.-.55*smoothstep(.62,1.,r)*smoothstep(.5,-.6,p.y);
 c+=vec3(1.)*(1.-smoothstep(.1,.26,length(p-vec2(-.36,-.42)))); c+=vec3(1.,.86,.6)*.55*smoothstep(.55,.8,r)*(1.-smoothstep(.86,1.,r))*smoothstep(.2,.9,p.y);
 o=vec4(min(c,vec3(1.)),1.)*a*kk.y; }`;

// ---------- small WebGL helpers ----------
function glKit(gl) {
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const start = (list) => Object.entries(list).map(([name, [v, f]]) => { const p = gl.createProgram(), a = sh(gl.VERTEX_SHADER, v), b = sh(gl.FRAGMENT_SHADER, f); gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p); return [name, p, a, b]; });
  const PX = gl.getExtension('KHR_parallel_shader_compile'), since = new WeakMap(), ready = (made) => !PX || (since.has(made) || since.set(made, performance.now()), performance.now() - since.get(made) > 4000) || made.every((q) => gl.getProgramParameter(q[1], PX.COMPLETION_STATUS_KHR));
  const programs = (made) => { // compile all of them side by side and only then ask for results: several times faster at a cold start
    const out = {};
    for (const [name, p, a, b] of made) {
      if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(`frost shader ${name}: ${gl.getShaderInfoLog(a) || ''}${gl.getShaderInfoLog(b) || ''}${gl.getProgramInfoLog(p) || ''}`);
      gl.deleteShader(a); gl.deleteShader(b); const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0; for (let i = 0; i < n; i++) { const { name: k } = gl.getActiveUniform(p, i); u[k] = gl.getUniformLocation(p, k); } out[name] = { p, u };
    } return out;
  };
  const texture = (w, h, repeat) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); const e = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, e); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, e); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); if (w) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); return t; };
  const target = (w, h, n = 1, repeat = false) => { const f = gl.createFramebuffer(), t = Array.from({ length: n }, () => texture(w, h, repeat)); gl.bindFramebuffer(gl.FRAMEBUFFER, f); t.forEach((x, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, x, 0)); gl.drawBuffers(t.map((_, i) => gl.COLOR_ATTACHMENT0 + i)); return { f, t, w, h, free: () => { gl.deleteFramebuffer(f); t.forEach((x) => gl.deleteTexture(x)); } }; };
  const instances = (sizes) => { const vao = gl.createVertexArray(), buf = gl.createBuffer(), n = sizes.reduce((a, b) => a + b, 0); let at = 0; gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); sizes.forEach((s, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, s, gl.FLOAT, false, n * 4, at * 4); gl.vertexAttribDivisor(i, 1); at += s; }); gl.bindVertexArray(null);
    return { fill(data, used = data.length) { gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW, 0, used); this.n = used / n; }, draw() { if (!this.n) return; gl.bindVertexArray(vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.n); gl.bindVertexArray(null); }, n: 0, free: () => { gl.deleteVertexArray(vao); gl.deleteBuffer(buf); } }; };
  const onto = (t, w, h) => { gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.f : null); gl.viewport(0, 0, t ? t.w : w, t ? t.h : h); };
  const bind = (P, texs) => { gl.useProgram(P.p); let i = 0; for (const k in texs) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, texs[k]); gl.uniform1i(P.u[k], i++); } };
  return { start, ready, programs, texture, target, instances, onto, bind, full: () => gl.drawArrays(gl.TRIANGLES, 0, 3) };
}

const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function glint(warm) { // a four-pointed twinkle
  const c = canvas(96, 96), x = c.getContext('2d'), col = warm ? '255,214,140' : '214,234,255'; x.translate(48, 48); x.globalCompositeOperation = 'lighter';
  const g = x.createRadialGradient(0, 0, 0, 0, 0, 30); g.addColorStop(0, `rgba(${col},.75)`); g.addColorStop(.18, `rgba(${col},.28)`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.fillRect(-48, -48, 96, 96);
  for (const [l, a] of [[46, 0], [46, Math.PI / 2], [20, Math.PI / 4], [20, -Math.PI / 4]]) { x.save(); x.rotate(a); const q = x.createLinearGradient(-l, 0, l, 0); q.addColorStop(0, `rgba(${col},0)`); q.addColorStop(.5, 'rgba(255,255,255,1)'); q.addColorStop(1, `rgba(${col},0)`); x.fillStyle = q; x.beginPath(); x.moveTo(-l, 0); x.quadraticCurveTo(0, -1.7, l, 0); x.quadraticCurveTo(0, 1.7, -l, 0); x.fill(); x.restore(); }
  return c;
}

// cover: nobody draws on this pane, it only hides a place that is being made ready. Then it has no shaders of its own (8 of them, 2.5 s on a new device) and fades.
export function createFrost({ width, height, dpr = 1, tint = 'room', calm = false, own = false, cover: only = false }) {
  const look = TINTS[tint] || TINTS.room, R = rng(41), cool = glint(false), warmGlint = glint(true);
  let W = width, H = height, D = dpr, now = 0, age = 0, dirty = true, done = false, melting = -1, hotLeft = 0, hotRate = .3;
  let strokes = [], cur = null, lastMove = -9, holes = [], drops = [], chips = [], glints = [], finger = null, flash = 0, moved = 0, guest = null, runs = 0;
  const cv = canvas(2, 2); let gl = only ? null : cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false, depth: false, powerPreference: 'high-performance' });
  let kit, P, G = null, queue = [], made = null, pending = false, asks = 0; const small = canvas(160, 112), sx = small.getContext('2d');
  const lost = (e) => { e.preventDefault(); gl = null; }; cv.addEventListener('webglcontextlost', lost);

  // ---------- set up ----------
  function paintedGlass() { // a stand-in until backdrop() is given the real scene
    const [far, mid, hot, low] = look.glass, w = small.width, h = small.height, g = sx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, far); g.addColorStop(.6, mid); g.addColorStop(1, low); sx.fillStyle = g; sx.fillRect(0, 0, w, h);
    const r = sx.createRadialGradient(w / 2, h * .5, 0, w / 2, h * .5, h * .62); r.addColorStop(0, hot); r.addColorStop(1, `${hot}00`); sx.fillStyle = r; sx.fillRect(0, 0, w, h);
  }
  function sendGlass() {
    gl.bindTexture(gl.TEXTURE_2D, G.raw); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, small); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.disable(gl.BLEND); let src = G.raw; for (let i = 0; i < 3; i++) for (const [t, d] of [[G.b1, [(1 + i) / small.width, 0]], [G.b2, [0, (1 + i) / small.height]]]) { kit.onto(t); kit.bind(P.blur, { src }); gl.uniform2f(P.blur.u.dir, ...d); kit.full(); src = t.t[0]; }
    dirty = true;
  }
  function freeMaps() { if (!G) return; for (const k of ['fern', 'tile', 'bake', 'f1', 'f2', 'b1', 'b2']) G[k].free(); gl.deleteTexture(G.raw); gl.deleteTexture(G.dist); for (const k of ['segs', 'fineSegs', 'stamps', 'bits']) G[k].free(); G = null; }
  function build() {
    cv.width = Math.round(W * D); cv.height = Math.round(H * D); small.width = W > H ? 160 : 100; small.height = Math.round(small.width * H / W); dirty = true;
    makeGlints(); paintedGlass(); if (!gl) return;
    kit = kit || glKit(gl); if (!P) { made = made || kit.start({ seg: [SEG_V, SEG_F], bake: [FULL, BAKE_F], blur: [FULL, BLUR_F], stamp: [STAMP_V, STAMP_F], copy: [FULL, COPY_F], flat: [FULL, FLAT_F], final: [FULL, FINAL_F], bit: [BIT_V, BIT_F] }); if (!kit.ready(made)) { pending = true; return; } P = kit.programs(made); } pending = false; age = 0;
    freeMaps(); const w = cv.width, h = cv.height, ts = Math.min(1024, Math.round(TILE * D));
    G = { fern: kit.target(w, h), tile: kit.target(ts, ts, 1, true), bake: kit.target(w, h, 2), f1: kit.target(Math.round(W), Math.round(H)), f2: kit.target(Math.round(W), Math.round(H)), b1: kit.target(small.width, small.height), b2: kit.target(small.width, small.height), raw: kit.texture(0, 0), dist: kit.texture(0, 0), segs: kit.instances([4, 4]), fineSegs: kit.instances([4, 4]), stamps: kit.instances([4, 4, 2]), bits: kit.instances([4, 4]) };
    G.segs.fill(windowFerns(W, H)); G.fineSegs.fill(fineFerns());
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.blendEquation(gl.MAX); gl.clearColor(0, 0, 0, 0); gl.useProgram(P.seg.p);
    kit.onto(G.fern); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform2f(P.seg.u.size, W, H); gl.uniform2f(P.seg.u.shift, 0, 0); gl.uniform1f(P.seg.u.fat, 1); gl.uniform1f(P.seg.u.body, 0); G.segs.draw(); gl.uniform1f(P.seg.u.fat, 5.5); gl.uniform1f(P.seg.u.body, .9); G.segs.draw();
    kit.onto(G.tile); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform2f(P.seg.u.size, TILE, TILE); gl.uniform1f(P.seg.u.fat, 1); gl.uniform1f(P.seg.u.body, 0); for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) { gl.uniform2f(P.seg.u.shift, a * TILE, b * TILE); G.fineSegs.draw(); }
    gl.disable(gl.BLEND); kit.onto(G.bake); kit.bind(P.bake, { fern: G.fern.t[0], tile: G.tile.t[0] }); gl.uniform2f(P.bake.u.size, W, H); gl.uniform1f(P.bake.u.dpr, D); kit.full();
    for (const f of [G.f1, G.f2]) { kit.onto(f); gl.clear(gl.COLOR_BUFFER_BIT); }
    gl.bindTexture(gl.TEXTURE_2D, G.dist); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); sendGlass();
  }
  function makeGlints() { const r = rng(12), n = Math.round(W * H / 21000); glints = Array.from({ length: n }, () => { let x = r() * W, y = r() * H; if (r() < .6) { if (r() < .5) x = r() < .5 ? r() * r() * W * .4 : W - r() * r() * W * .4; else y = r() < .5 ? r() * r() * H * .4 : H - r() * r() * H * .4; } return { x, y, p: r() * TAU, v: .35 + r() * .5, s: .22 + r() ** 3 * .55, gone: false }; }); }

  // ---------- melting ----------
  const stamp = (ax, ay, bx, by, core, hot = FAR, ga = FAR, gb = FAR, rot = 0, star = 0) => queue.push(ax, ay, bx, by, core, hot, ga, gb, rot, star);
  const cover = (x, y, r) => { for (const g of glints) if (!g.gone && Math.hypot(g.x - x, g.y - y) < r) g.gone = true; };
  function flush() {
    if (!queue.length) return; const a = new Float32Array(queue); queue = []; G.stamps.fill(a); kit.onto(G.f1); gl.enable(gl.BLEND); gl.blendEquation(gl.MAX); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(P.stamp.p); gl.uniform2f(P.stamp.u.size, W, H); G.stamps.draw(); dirty = true;
  }
  const heat = (k, rate) => { hotLeft = Math.max(hotLeft, k); hotRate = rate; };
  // half width of the line of light at a point: thin when quick, thin at both ends
  const thick = (S, i) => { const p = S.pts[i], a = clamp((S.len[i] + 4) / 46), b = S.over ? clamp((S.len[S.len.length - 1] - S.len[i] + 4) / 46) : 1; return GOLD * p[2] * (.22 + .78 * Math.sqrt(a * b)); };
  function inkFrom(S, i) { // the line runs through the middles of the segments, with the finger's points as handles: no corners
    const m = (k) => { const a = S.pts[Math.max(0, k)], b = S.pts[Math.min(S.pts.length - 1, k + 1)]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
    const a = i ? m(i - 1) : S.pts[0], c = S.pts[i], b = i === S.pts.length - 1 ? c : m(i), n = clamp(Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 9), 1, 14), wa = thick(S, Math.max(0, i - 1)), wb = thick(S, i); let q = a;
    for (let k = 1; k <= n; k++) { const t = k / n, u = 1 - t, r = [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]; stamp(q[0], q[1], r[0], r[1], CORE, FAR, lerp(wa, wb, (k - 1) / n), lerp(wa, wb, t)); q = r; }
  }
  const starStamp = (S, hot) => stamp(S.x, S.y, S.x, S.y, 7, hot, 2.6, 2.6, S.rot, S.r);
  function redo() { // paint the whole map again; what was clear and is no longer wanted freezes over
    if (!gl || pending) return; flush(); gl.disable(gl.BLEND); kit.onto(G.f2); kit.bind(P.copy, { src: G.f1.t[0] }); kit.full(); [G.f1, G.f2] = [G.f2, G.f1];
    for (const S of strokes) if (S.star) starStamp(S, FAR); else S.pts.forEach((_, i) => inkFrom(S, i)); for (const h of holes) stamp(...h); flush();
    for (const g of glints) g.gone = false; for (const S of strokes) if (S.star) cover(S.x, S.y, S.r + 12); else for (const p of S.pts) cover(p[0], p[1], CORE + 8); for (const h of holes) cover(h[2], h[3], h[4] + 5);
  }
  function endStroke() { if (!cur) return; const S = cur; cur = null; finger = null; if (S.len[S.len.length - 1] < 12) { // a tap, even a shaky one
      strokes.splice(strokes.indexOf(S), 1); star(S.pts[0][0], S.pts[0][1]); return; } S.over = true; redo(); heat(.3, .34); }
  function strokeTo(x, y, first) {
    if (done || melting >= 0) return; if (first || !cur) { endStroke(); cur = { pts: [[x, y, 1]], len: [0], bead: 40 + R() * 40 }; strokes.push(cur); stamp(x, y, x, y, CORE - 3, HOT - 6); cover(x, y, CORE + 8); }
    else {
      const p = cur.pts[cur.pts.length - 1], d = Math.hypot(x - p[0], y - p[1]); if (d < 2.5) { lastMove = now; finger = { x, y }; return; }
      const w = clamp(1.25 - d / 90, .72, 1.18); cur.pts.push([x, y, lerp(p[2], w, .25)]); cur.len.push(cur.len[cur.len.length - 1] + d); stamp(p[0], p[1], x, y, CORE - 3, HOT); inkFrom(cur, cur.pts.length - 2);
      for (let k = 0; k <= d; k += 16) cover(p[0] + (x - p[0]) * k / d, p[1] + (y - p[1]) * k / d, CORE + 8);
      cur.bead -= d; if (cur.bead < 0) { cur.bead = 46 + R() * 90; bead(x + (R() - .5) * 16, y + CORE * (.5 + R() * .4), 2 + R() * R() * 5); }
      moved += d; if (!calm) while (moved > 13) { moved -= 13; chip(x, y, x - p[0], y - p[1]); }
    }
    heat(.3, .34); lastMove = now; finger = { x, y }; dirty = true;
  }
  function star(x, y) { const S = { star: true, x, y, r: 25 + R() * 5, rot: (R() - .5) * .5, pts: [[x, y, 1]], len: [0] }; strokes.push(S); starStamp(S, 16); cover(x, y, S.r + 12); heat(.3, .34); flash = 1; bead(x + (R() - .5) * 20, y + S.r * .8, 3 + R() * 2); if (!calm) for (let i = 0; i < 9; i++) { const a = R() * TAU; chip(x + Math.cos(a) * 20, y + Math.sin(a) * 20, Math.cos(a) * 14, Math.sin(a) * 14); } dirty = true; }
  function tapStar(x, y) { if (done || melting >= 0) return; if (cur && cur.pts.length < 3) { strokes.splice(strokes.indexOf(cur), 1); cur = null; finger = null; } else endStroke(); star(x, y); }
  const hole = (...a) => { stamp(...a); holes.push(a); };
  function peck(x, y, r = 13) {
    if (done || melting >= 0) return; hole(x, y, x, y, r + 5); cover(x, y, r + 6); const n = 5 + (R() * 2 | 0), a0 = R() * TAU;
    for (let i = 0; i < n; i++) { let a = a0 + (i + R() * .5) * TAU / n, px = x + Math.cos(a) * r * .7, py = y + Math.sin(a) * r * .7; const m = 2 + (R() * 3 | 0); for (let k = 0; k < m; k++) { a += (k % 2 ? 1 : -1) * (.25 + R() * .45); const l = r * (.4 + R() * .85) * (i % 2 ? .6 : 1.15), qx = px + Math.cos(a) * l, qy = py + Math.sin(a) * l; hole(px, py, qx, qy, -.05 - k * .16, FAR, FAR, FAR, 0, -1); px = qx; py = qy; } }
    if (!calm) for (let i = 0; i < 7; i++) { const a = R() * TAU; chip(x + Math.cos(a) * r, y + Math.sin(a) * r, Math.cos(a) * 12, Math.sin(a) * 12); } dirty = true;
  }

  // ---------- water and chips ----------
  function bead(x, y, r) { if (drops.length > 70) { const i = drops.findIndex((d) => !d.run); if (i >= 0) drops.splice(i, 1); } const run = r > 4.6 && runs < 3 && !calm; if (run) runs++; drops.push({ x, y, r: 0, big: r, v: 0, run, to: y + 20 + R() * 45, wait: .5 + R() * 1.4, k: R() * 9, wet: run ? 1 : 0, fall: 0 }); }
  function drip(x, y) { if (done || melting >= 0) return; drops.push({ x, y, r: 0, big: 10.5, v: 0, run: true, to: Math.min(H * .86, y + H * .46), wait: .15, k: R() * 9, wet: 1.6, fall: 0, hint: true, y0: y, lane: [] }); dirty = true; }
  function chip(x, y, dx, dy) { if (chips.length > 60) return; const a = Math.atan2(dy, dx) + (R() - .5) * 2.6, v = 40 + R() * 110; chips.push({ x: x + Math.cos(a) * 20, y: y + Math.sin(a) * 20, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 50, r: 1.6 + R() * R() * 5, a: R() * TAU, w: (R() - .5) * 14, t: 0, life: .45 + R() * .5 }); }
  function stepBits(dt) {
    let busy = chips.length > 0;
    for (const c of chips) { c.t += dt; c.vy += 620 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.a += c.w * dt; } chips = chips.filter((c) => c.t < c.life);
    for (const d of drops) {
      if (d.r < d.big) { d.r = Math.min(d.big, d.r + dt * (calm ? 30 : 9 + d.big * 2)); busy = true; }
      if (d.fall) { d.v += 1500 * dt; d.y += d.v * dt; busy = true; continue; }
      if (!d.run) continue; busy = true; if ((d.wait -= dt) > 0) continue;
      const goal = (d.hint ? 175 : 95) * (.35 + .65 * Math.max(0, Math.sin(now * 2.1 + d.k * 3))) * (calm ? .6 : 1); d.v = lerp(d.v, goal, 1 - Math.exp(-dt * 7)); const y = d.y + d.v * dt, x = d.x + (Math.sin(d.y * .045 + d.k) * .16 + Math.sin(d.y * .017 + d.k * 2) * .14) * d.v * dt;
      hole(d.x, d.y, x, y, (d.hint ? 11.5 : 9) + Math.sin(d.y * .07 + d.k) * 1.6); cover(x, y, 14); if (d.lane && (!d.lane.length || y - d.lane[d.lane.length - 1][1] > 6)) d.lane.push([x, y]); d.x = x; d.y = y; if (!d.hint) d.big = d.r = Math.max(2.6, d.r - dt * .8); if (d.y > d.to) { d.run = false; d.v = 0; }
    }
    if (drops.some((d) => d.y > H + 40)) drops = drops.filter((d) => d.y <= H + 40); return busy;
  }
  const bits = new Float32Array(200 * 8);
  function drawBits() {
    let n = 0; const put = (...a) => { if (n < 200) bits.set(a, n++ * 8); }, out = melting >= 0 ? 1 - smooth((melting / MELT - .72) / .28) : 1;
    for (const d of drops) { const s = clamp(d.v / 160); put(d.x, d.y, d.r * (1 - s * .12), 1.06 + s * .5, 0, 0, out, s); } for (const c of chips) put(c.x, c.y, c.r, 1.3, 1, c.a, 1 - (c.t / c.life) ** 2, Math.sin(c.a * 2) * .5);
    if (!n) return; G.bits.fill(bits, n * 8); gl.useProgram(P.bit.p); kit.bind(P.bit, { back: G.b2.t[0] }); gl.uniform2f(P.bit.u.size, W, H); gl.uniform3f(P.bit.u.sky, ...look.sky); G.bits.draw();
  }

  const frontAt = (k) => .04 + 1.5 * (k * .45 + .55 * k * k);
  // ---------- the end: frost melts away from the drawing outwards ----------
  function melt(cx = W / 2, cy = H / 2) {
    if (done || melting >= 0) return; endStroke(); melting = 0; const pts = []; for (const S of strokes) { const n = Math.max(1, Math.ceil(S.pts.length / 60)); for (let i = 0; i < S.pts.length; i += n) pts.push(S.pts[i]); } if (!pts.length) pts.push([cx, cy]);
    const gw = 64, gh = Math.max(8, Math.round(64 * H / W)), a = new Float32Array(gw * gh), px = new Uint8Array(gw * gh * 4); let max = 1; const few = pts.length > 220 ? pts.filter((_, i) => i % Math.ceil(pts.length / 220) === 0) : pts;
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { const x = (i + .5) / gw * W, y = (1 - (j + .5) / gh) * H; let m = 1e9; for (const p of few) { const d = (p[0] - x) ** 2 + (p[1] - y) ** 2; if (d < m) m = d; } a[j * gw + i] = m = Math.min(Math.sqrt(m), Math.hypot(cx - x, cy - y)); if (m > max) max = m; }
    for (const g of glints) { const d = a[Math.min(gh - 1, (1 - g.y / H) * gh | 0) * gw + Math.min(gw - 1, g.x / W * gw | 0)] / max; for (g.away = 0; g.away < 1 && frontAt(g.away) - .12 < d; g.away += .02); }
    if (gl) { for (let i = 0; i < a.length; i++) px[i * 4] = a[i] / max * 255; gl.bindTexture(gl.TEXTURE_2D, G.dist); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gw, gh, 0, gl.RGBA, gl.UNSIGNED_BYTE, px); }
    if (!calm) { for (const d of drops) { d.run = false; d.fall = 1; d.v = 60 + R() * 200; } for (let i = 0; i < 46; i++) { const p = few[R() * few.length | 0], q = R() * TAU, r = R() * max * .7; drops.push({ x: p[0] + Math.cos(q) * r, y: p[1] + Math.sin(q) * r, r: 0, big: 2.5 + R() * R() * 8, v: -900 * r / max * .5 * R(), run: false, fall: 1, k: 0 }); } }
    dirty = true;
  }

  // ---------- each frame ----------
  function paint() {
    flush(); const u = P.final.u, k = melting >= 0 ? clamp(melting / MELT) : 0; gl.disable(gl.BLEND); kit.onto(null, cv.width, cv.height);
    kit.bind(P.final, { A: G.bake.t[0], B: G.bake.t[1], field: G.f1.t[0], back: G.b2.t[0], dist: G.dist }); gl.uniform2f(u.size, W, H); gl.uniform2f(u.sun, W * .5, H * .52); gl.uniform3f(u.sky, ...look.sky); gl.uniform3f(u.deep, ...look.deep); gl.uniform3f(u.glow, ...look.glow);
    gl.uniform3f(u.guest, ...(guest ? guest.at : [0, 0, 0])); if (guest) gl.uniform3f(u.guestCol, ...guest.col); gl.uniform1f(u.grow, calm ? 1 : smooth(age / GROW)); gl.uniform1f(u.front, 0); if (k > 0 && !calm) gl.uniform1f(u.front, frontAt(k)); gl.uniform1f(u.line, 1 - smooth((k - .62) / .38)); gl.uniform1f(u.fade, calm ? 1 - smooth(k) : 1); gl.uniform1f(u.flash, flash); kit.full();
    gl.enable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); drawBits(); dirty = false;
  }
  function cool1(dt) { // the warm margin freezes back
    const v = Math.min(hotLeft, dt * hotRate), n = Math.round(v * 255 + (cool1.rest || 0)); cool1.rest = v * 255 + (cool1.rest || 0) - n; hotLeft -= v; if (hotLeft < .002) hotLeft = 0; if (n > 0) { kit.onto(G.f1); gl.enable(gl.BLEND); gl.blendEquation(gl.FUNC_REVERSE_SUBTRACT); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(P.flat.p); gl.uniform4f(P.flat.u.col, 0, n / 255, 0, 0); kit.full(); } dirty = true;
  }
  const twinkle = (ctx, im, x, y, s, a) => { if (a < .02) return; ctx.globalAlpha = Math.min(1, a); ctx.drawImage(im, x - 48 * s, y - 48 * s, 96 * s, 96 * s); };
  function shine(ctx) {
    const k = melting >= 0 ? melting / MELT : 0, tilt = finger ? finger.x * .004 : 0, out = 1 - smooth((k - .5) / .4), up = calm ? 1 : clamp(age / GROW); ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const g of glints) { if (g.gone || (k > 0 && !calm && g.away < k)) continue; const b = Math.max(0, Math.cos(g.p + now * g.v * (calm ? .4 : 1) + g.x * .006 + tilt)) ** 18, z = k > 0 ? .5 + .8 * Math.max(0, Math.sin(g.p * 9 + now * 14)) : b; twinkle(ctx, cool, g.x, g.y, g.s * (.6 + .5 * z), z * .95 * out * up); }
    if (k < .5) for (const S of strokes) { // a glimmer that travels along the line of light
      const L = S.len[S.len.length - 1]; if (S.star) { const b = Math.max(0, Math.sin(now * 1.7 + S.x)) ** 6; twinkle(ctx, warmGlint, S.x + S.r * .3, S.y - S.r * .4, .45, b); continue; } if (S === cur || L < 60 || calm) continue; const at = ((now * 260 + S.pts[0][0]) % (L + 700)); if (at > L) continue; while (S.i > 0 && S.len[S.i] > at) S.i = 0; S.i = S.i || 0; while (S.i < S.len.length - 2 && S.len[S.i + 1] < at) S.i++; const a = S.pts[S.i], b = S.pts[S.i + 1], q = clamp((at - S.len[S.i]) / ((S.len[S.i + 1] - S.len[S.i]) || 1)); twinkle(ctx, warmGlint, lerp(a[0], b[0], q), lerp(a[1], b[1], q), .62, Math.sin(at / L * Math.PI) * .9); }
    for (const d of drops) if (d.lane && d.lane.length > 3 && !d.fall) { const f = calm ? .5 : ((now * .42 + d.k) % 1.6), e = d.run ? .92 : f; if (e <= 1) { const q = d.lane[Math.min(d.lane.length - 1, e * d.lane.length | 0)]; twinkle(ctx, cool, q[0], q[1], .55, d.run ? .5 : Math.sin(e * Math.PI)); } }
    if (finger) { twinkle(ctx, warmGlint, finger.x, finger.y, 1.25 + .15 * Math.sin(now * 17), .8); } ctx.restore();
  }
  function draw(ctx, dt, t) {
    if (done) return; dt = Math.min(dt, .05); now = t; age += dt; if (cur && now - lastMove > .35) endStroke();
    if (age < GROW + .1 && !calm) dirty = true; if (stepBits(dt)) dirty = true; if (flash > 0) { flash = Math.max(0, flash - dt * 2); dirty = true; }
    if (melting >= 0) { melting += only ? dt * 2.4 : dt; dirty = true; if (melting >= MELT) { done = true; drops = []; chips = []; return; } }
    if (gl && pending && melting < 0 && ++asks % 4 === 0) { build(); if (!pending) redo(); }
    if (gl && !pending) { flush(); if (hotLeft > 0) cool1(dt); if (dirty) paint(); if (!own) ctx.drawImage(cv, 0, 0, W, H); else if (cv.style.background) cv.style.background = ''; } else if (own) { queue = []; lines(ctx); return; } else plain(ctx);
    shine(ctx);
  }
  function lines(ctx) { ctx.save(); ctx.globalAlpha = melting >= 0 ? 1 - smooth(melting / MELT) : 1; if (melting >= 0) cv.style.opacity = ctx.globalAlpha; ctx.lineCap = ctx.lineJoin = 'round'; for (const [w, c] of [[CORE * 2, 'rgba(255,236,206,.55)'], [GOLD * 2, '#ffd46a']]) { ctx.lineWidth = w; ctx.strokeStyle = c; for (const S of strokes) { ctx.beginPath(); for (const p of S.pts) ctx.lineTo(p[0], p[1]); if (S.pts.length < 2) ctx.lineTo(S.pts[0][0] + .1, S.pts[0][1]); ctx.stroke(); } } ctx.restore(); }
  function plain(ctx) { // no WebGL left: a simple frosted pane keeps the opening playable
    const g = plain.c && plain.c.width === Math.round(W) ? plain.c : (plain.c = canvas(Math.round(W), Math.round(H))), q = g.getContext('2d'); q.globalCompositeOperation = 'source-over'; q.globalAlpha = 1; q.clearRect(0, 0, W, H); q.drawImage(small, 0, 0, W, H); q.fillStyle = 'rgba(190,214,245,.4)'; q.fillRect(0, 0, W, H); q.lineCap = q.lineJoin = 'round';
    for (const [mode, w, c] of [['destination-out', CORE * 2, '#000'], ['source-over', GOLD * 2, '#ffd46a']]) { q.globalCompositeOperation = mode; q.lineWidth = w; q.strokeStyle = c; for (const S of strokes) { q.beginPath(); for (const p of S.pts) q.lineTo(p[0], p[1]); q.lineTo(S.pts[0][0] + (S.pts.length < 2 ? .1 : 0), S.pts[0][1]); if (S.pts.length > 2) { q.beginPath(); for (const p of S.pts) q.lineTo(p[0], p[1]); } q.stroke(); } }
    queue = []; ctx.save(); ctx.globalAlpha = melting >= 0 ? 1 - smooth(melting / MELT) : 1; ctx.drawImage(g, 0, 0); ctx.restore();
  }

  // strokes: a list of strokes, each a list of [x, y]; or one flat list with [null] between strokes. A stroke of one point is a star.
  function eraseLast(list = []) {
    if (done || melting >= 0) return; cur = null; finger = null; let L = list; if (list.length && !Array.isArray(list[0][0])) { L = [[]]; for (const p of list) if (p[0] === null) L.push([]); else L[L.length - 1].push(p); L = L.filter((s) => s.length); }
    const old = strokes; strokes = L.filter((s) => s.length).map((s) => { const same = old.find((o) => Math.hypot(o.pts[0][0] - s[0][0], o.pts[0][1] - s[0][1]) < 3); if (same) return same; if (s.length < 2 || s.every((p) => Math.hypot(p[0] - s[0][0], p[1] - s[0][1]) < 12)) return { star: true, x: s[0][0], y: s[0][1], r: 27, rot: 0, pts: [[s[0][0], s[0][1], 1]], len: [0] }; const len = [0]; for (let i = 1; i < s.length; i++) len.push(len[i - 1] + Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1])); return { pts: s.map((p) => [p[0], p[1], 1]), len, over: true }; });
    holes = []; runs = 0; const near = (d) => strokes.some((S) => S.pts.some((p) => Math.hypot(p[0] - d.x, p[1] - d.y) < CORE + 6)); drops = drops.filter((d) => near(d)); for (const d of drops) d.run = false; redo(); heat(1, .62); dirty = true;
  }
  function backdrop(src) { // the live 3D canvas, right after it was rendered: its blurred picture becomes what shines through the ice
    if (done || !src) return; sx.imageSmoothingEnabled = true; sx.imageSmoothingQuality = 'high'; sx.drawImage(src, 0, 0, small.width, small.height); if (gl && !pending) sendGlass(); }
  function setGuest(x, y, r = 60, col = [.86, .24, .16]) { guest = x === undefined || x === null ? null : { at: [x, y, r], col }; dirty = true; } // a soft shape moving behind the ice, e.g. the bird arriving
  function resize(w, h, d = D) { // keeps the drawing, scaled about the middle; returns how a point moved
    const ow = W, oh = H, k = Math.min(w / ow, h / oh), map = (x, y) => [w / 2 + (x - ow / 2) * k, h / 2 + (y - oh / 2) * k]; if (w === W && h === H && d === D) return map; endStroke(); W = w; H = h; D = d;
    for (const S of strokes) { S.pts = S.pts.map((p) => [...map(p[0], p[1]), p[2]]); S.len = S.len.map((l) => l * k); if (S.star) [S.x, S.y] = S.pts[0]; } holes = holes.map((q) => [...map(q[0], q[1]), ...map(q[2], q[3]), ...q.slice(4)]); drops = []; chips = []; if (!done) { build(); redo(); } return map; }
  function dispose() { done = true; cv.removeEventListener('webglcontextlost', lost); if (gl) { if (G) freeMaps(); for (const k in P || {}) gl.deleteProgram(P[k].p); const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); gl = null; } cv.width = cv.height = 1; cv.remove(); }
  if (own) { const c = canvas(small.width || 100, small.height || 217); c.width = W > H ? 160 : 100; c.height = Math.round(c.width * H / W); small.width = c.width; small.height = c.height; paintedGlass(); const q = c.getContext('2d'); q.drawImage(small, 0, 0); q.fillStyle = 'rgba(190,214,245,.4)'; q.fillRect(0, 0, c.width, c.height); cv.style.background = `url(${c.toDataURL()}) 0 0/100% 100%`; } // the pane until the ice can grow
  build();
  return { draw, strokeTo, lift: endStroke, tapStar, peck, drip, eraseLast, melt, backdrop, guest: setGuest, resize, dispose, get done() { return done; }, only, get bare() { return pending; }, get progress() { return melting < 0 ? 0 : clamp(melting / MELT); }, get empty() { return strokes.length === 0; }, _finish: () => { if (gl) gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); }, _canvas: cv };
}

// ---------- the helper bird's silent demonstration: it pecks a small triangle in a corner ----------
const TRI = [[.855, .13], [.905, .29], [.805, .29]], PECKS = 9, BEAT = .42;
export const DEMO_SECONDS = PECKS * BEAT + .9;
export const demoPeck = (i) => { const k = (i % PECKS) / PECKS * 3, a = TRI[k | 0], b = TRI[((k | 0) + 1) % 3], f = k % 1; return [lerp(a[0], b[0], f), lerp(a[1], b[1], f)]; };
// t in seconds. x, y: where the beak is (0..1 of the screen). pecks: how many holes should exist by now. dip: 0..1, head down.
export function demo(t) {
  const q = clamp(t / BEAT, 0, PECKS), i = Math.min(PECKS - 1, q | 0), f = q - i, a = demoPeck(i), b = demoPeck(Math.min(i + 1, PECKS - 1)), m = smooth((f - .5) / .5), over = t >= DEMO_SECONDS;
  return { x: lerp(a[0], b[0], m), y: lerp(a[1], b[1], m) - Math.sin(m * Math.PI) * .018, pecks: t < 0 ? 0 : Math.min(PECKS, Math.floor(q + .75)), dip: q >= PECKS ? 0 : Math.max(0, Math.sin(clamp(f / .5) * Math.PI)), done: over };
}
