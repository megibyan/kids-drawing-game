import { spawn } from 'node:child_process'; import { writeFileSync, mkdirSync } from 'node:fs';
const look=process.argv[2]||'night', size=(process.argv[3]||'1194x834').split('x').map(Number), port=12000+process.pid%30000, dir=process.cwd();
const c=spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',['--headless=new','--mute-audio','--use-angle=metal','--allow-file-access-from-files','--no-first-run',`--user-data-dir=${dir}/prof/d-${look}-${port}`,`--remote-debugging-port=${port}`,'--window-size=1194,834','about:blank'],{stdio:'ignore'});
const z=ms=>new Promise(r=>setTimeout(r,ms)); let ws; for(let i=0;i<120;i++){try{const l=await (await fetch(`http://127.0.0.1:${port}/json`)).json();ws=new WebSocket(l.find(x=>x.type==='page').webSocketDebuggerUrl);break}catch{await z(150)}}
await new Promise(r=>ws.onopen=r); let id=0; const w={}; ws.onmessage=m=>{const d=JSON.parse(m.data); if(d.id)w[d.id](d.result||d)}; const s=(method,params={})=>new Promise(r=>{w[++id]=r;ws.send(JSON.stringify({id,method,params}))});
const ev=async e=>(await s('Runtime.evaluate',{expression:e,returnByValue:true})).result?.value; const m=(type,x,y)=>s('Input.dispatchMouseEvent',{type,x,y,button:'left',buttons:type==='mouseReleased'?0:1,clickCount:1});
const drag=async(p)=>{await m('mousePressed',...p[0]);for(const q of p.slice(1)){await m('mouseMoved',...q)}await m('mouseReleased',...p.at(-1))}; const tap=async(x,y)=>{await m('mousePressed',x,y);await m('mouseReleased',x,y)};
const btn=async q=>{const r=await ev(`(()=>{const b=document.querySelector('[${q}]');if(!b)return null;const r=b.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`); if(!r) throw Error('no '+q); return r};
let n=0; const pic=async t=>{const r=await s('Page.captureScreenshot',{format:'jpeg',quality:80}); writeFileSync(`out/play-${process.argv[4]||look}-${++n}.jpg`,Buffer.from(r.data,'base64')); console.log(n,t,JSON.stringify(await ev('G.debug()')))};
mkdirSync('out',{recursive:true});
const ok=(n,c)=>console.log(c?'  ok  ':' FAIL ',n), dbg=()=>ev('G.debug()'), [W,H]=size, cx=W/2;
const act=async a=>tap(...await btn(`data-act="${a}"`)), hold=async(l,ms=16)=>{await m('mousePressed',...l[0]);for(const q of l.slice(1)){await m('mouseMoved',...q);await z(ms)}await m('mouseReleased',...l.at(-1))};
const sl=async f=>{const r=await ev(`(()=>{const r=document.querySelector('[data-time]').getBoundingClientRect();return [r.x+r.width/2,r.y,r.height]})()`);await hold([[r[0],r[1]+r[2]/2],[r[0],r[1]+r[2]*f]]);await z(700)};
const at=(u,v)=>[cx+u*H*.42*Math.min(1,W/H*1.3),H*v];
try{ await s('Page.enable'); await s('Emulation.setDeviceMetricsOverride',{width:W,height:H,deviceScaleFactor:1,mobile:false}); await s('Page.navigate',{url:`file://${dir}/play.html#${look}`}); await z(3500);
 await hold([at(0,.1),at(.4,.7),at(-.4,.7),at(0,.1)],20); await act('ready'); await z(6500); await tap(...await btn('data-act="gtoy"')); await z(300); await tap(...await btn('data-guide="heart"')); await act('ready'); await z(2500); await z(900); await z(1300); await act('done'); await z(1500); if(await ev(`!!document.querySelector('[data-act=up]')`))await tap(...await btn('data-act="up"')); await z(400); await sl(.95); await act('magic'); await z(300); await tap(...await btn('data-fx="boom"')); await z(500); await pic('only the button pressed');
 await tap(...at(-.5,.25)); await z(850); await pic('first'); await z(3500); await pic('4 s later'); await tap(...at(.45,.25)); await z(850); await pic('second tap in the sky'); await act('strung'); await z(3000); await pic('back at the tree');
 console.log(JSON.stringify(await ev('S')));
}catch(e){console.log('DRIVER',e.message)}finally{ws.close();c.kill()}
