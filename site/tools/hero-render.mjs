// The picture of the three-circle dinosaur on the first screen (shown without JavaScript, without WebGL and with reduced
// motion, and in the share pictures), transparent, from outside the game. Runs inside a COPY of prototype/ (see
// site/README.md):  node hero-render.mjs OUT
import { writeFileSync, readFileSync, mkdirSync } from 'node:fs';
const [out='../r'] = process.argv.slice(2);
const { open } = await import(process.cwd()+'/kit_test.mjs'), { SCENES } = await import('./store/scenes.mjs');
const { FRIENDS } = await import('./wild-want.js');
process.env.DPR='1'; const J=JSON.stringify;
const hand=(p,a=0.016,seed=0)=>{const o=[];for(let i=1;i<p.length;i++){const n=Math.max(1,Math.round(Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1])/0.035));for(let k=0;k<n;k++)o.push([p[i-1][0]+((p[i][0]-p[i-1][0])*k)/n,p[i-1][1]+((p[i][1]-p[i-1][1])*k)/n]);}o.push(p.at(-1));return o.map(([x,y],i)=>[x+a*Math.sin(i*0.23+seed)+a*0.35*Math.sin(i*0.9+seed*2),y+a*Math.cos(i*0.19+seed*3)+a*0.35*Math.cos(i*1.1)]);};
const ring=(x,y,r,ry=r,n=18)=>Array.from({length:n+1},(_,i)=>[x+Math.sin((i/n)*6.4)*r,y+Math.cos((i/n)*6.4)*ry]);
const DINO=[hand([...FRIENDS.longneck.body,FRIENDS.longneck.body[0]].map(([x,y])=>[x*0.93,y*0.93])),ring(-0.36,-0.12,0.075,0.07),ring(-0.06,-0.09,0.09,0.08),ring(0.25,-0.14,0.08,0.085)];
const S=SCENES['3'];
const T=await open({page:'play.html',hash:'learn',size:'800x800',name:'cut',wait:false});
await T.s('Page.addScriptToEvaluateOnNewDocument',{source:readFileSync('store/clock.js','utf8')+`(()=>{localStorage.clear();localStorage.setItem('world-last','wild');localStorage.setItem('play-learn',JSON.stringify({age:'b',every:0,asked:true,steps:{}}));${S.seed||''}})();window.MEMORY=3;Math.random=(()=>{let s=7;return()=>((s=(s*16807)%2147483647)/2147483647)})();`});
await T.s('Page.reload'); await T.z(500);
await T.until('window.G&&G.debug().ready===true',70000);
await T.ev(readFileSync('store/page.js','utf8')+';0');
await T.act('done'); await T.z(500);
await T.ev(`(()=>{ST.clear();G.kit.tray(null);G.kit.mode('play');return 0})()`);
await T.ev(`(()=>{const D=${J(DINO)},k=G.kit;const t=k.add('friend',{x:0,z:0,s:1.5,data:{want:'longneck',out:1},parts:{body:ST.art(D,'#38cfa0',(g)=>{for(const [i,c] of [[1,'#ffe14a'],[2,'#ff9d3d'],[3,'#ffe14a']]){g.fillStyle=c;g.beginPath();D[i].forEach(([x,y])=>g.lineTo(x,y));g.fill()}})}});window.H9={t};ST.stand(t,0,0,Math.PI/2);return 0})()`);
await T.until('!G.debug().waiting',60000); await T.z(2500);
await T.ev(`window.CUT=(N,off=0,dist=1,el=.07)=>{const k=G.kit,THREE=k.THREE,R=k.renderer,sc=k.scene,b=k.body(H9.t);
  const root=b.root, keep=new Set(); for(let q=root;q;q=q.parent)keep.add(q);
  const was=[]; const walk=q=>{for(const o of q.children){if(o===root||o.isLight||o.isCamera)continue;if(keep.has(o))walk(o);else if(o.visible){o.visible=false;was.push(o)}}};walk(sc);
  const bg=sc.background,fog=sc.fog; sc.background=null; sc.fog=null;
  const r0=root.rotation.y; root.rotation.y=r0+off; root.updateMatrixWorld(true);
  if(!window.FR){const box=new THREE.Box3(); root.traverse(o=>{if(o.isMesh&&!o.userData.noShadow){const bb=(o.isSkinnedMesh?(o.computeBoundingBox(),o.boundingBox):(o.geometry.computeBoundingBox(),o.geometry.boundingBox)).clone().applyMatrix4(o.matrixWorld);box.union(bb)}});window.FR={c:box.getCenter(new THREE.Vector3()),r:box.getSize(new THREE.Vector3()).length()/2,p:root.position.clone()};}
  const cam=new THREE.PerspectiveCamera(22,1,.1,100), d=FR.r/Math.sin(11*Math.PI/180)*dist;
  const tgt=new THREE.Vector3(FR.p.x,FR.c.y,FR.p.z);
  cam.position.set(tgt.x,tgt.y+d*el,tgt.z+d); cam.lookAt(tgt); cam.updateMatrixWorld();
  const rt=new THREE.WebGLRenderTarget(N,N,{samples:4}); rt.isXRRenderTarget=true; rt.texture.colorSpace=THREE.SRGBColorSpace; rt.texture.internalFormat='RGBA8';
  const cc=new THREE.Color(); R.getClearColor(cc); const ca=R.getClearAlpha(); R.setClearColor(0,0);
  R.shadowMap.needsUpdate=true; R.setRenderTarget(rt); R.clear(); R.render(sc,cam);
  const px=new Uint8Array(N*N*4); R.readRenderTargetPixels(rt,0,0,N,N,px); R.setRenderTarget(null); rt.dispose(); R.setClearColor(cc,ca);
  was.forEach(o=>o.visible=true); sc.background=bg; sc.fog=fog; root.rotation.y=r0; root.updateMatrixWorld(true);
  const im=new ImageData(N,N), D=im.data;
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=((N-1-y)*N+x)*4,j=(y*N+x)*4,a=px[i+3];for(let q=0;q<3;q++){let v=a?Math.min(1,px[i+q]/a):0; D[j+q]=Math.round(255*(v+(v*v*(3-2*v)-v)*.16));}D[j+3]=a;}
  const cv=document.createElement('canvas');cv.width=cv.height=N;cv.getContext('2d').putImageData(im,0,0);return cv.toDataURL('image/png')};0`);
mkdirSync(out,{recursive:true});
const save=async(name,N,off,dist=1.08)=>{const u=await T.ev(`CUT(${N},${off},${dist})`); writeFileSync(`${out}/${name}.png`,Buffer.from(u.split(',')[1],'base64'));};
await T.ev('CLK.hold();0');
await T.ev(`(async()=>{for(let i=0;i<20;i++)await CLK.step(33);return 0})()`);
const rad=d=>d*Math.PI/180;
await T.ev(`CUT(64,${rad(-62)})`); // the framing make-images.sh crops was measured at this angle
await save('still', 3600, rad(60)); // 90 is side on, as drawn
console.log('errors',J(await T.ev('[window.S,G.lines]'))); await T.end(); process.exit(0);
