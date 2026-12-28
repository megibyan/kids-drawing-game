// Quick lines arrive with only their two ends. A shape made of them must be the shape that was drawn, in the code all worlds share.
import { execFileSync } from 'node:child_process'; import { writeFileSync, mkdirSync, rmSync } from 'node:fs';
mkdirSync('out/twop', { recursive: true });
writeFileSync('out/twop/a.js', `import { bodyFromStrokes } from '../../lab.js';
const area=(o)=>Math.abs(o.reduce((s,p,i)=>{const q=o[(i+1)%o.length];return s+p[0]*q[1]-q[0]*p[1]},0)/2);
const seg=(p,q,n)=>Array.from({length:n+1},(_,i)=>[p[0]+(q[0]-p[0])*i/n,p[1]+(q[1]-p[1])*i/n]);
const shapes={diamond:[[0,150],[100,0],[0,-150],[-100,0]],triangle:[[0,120],[120,-100],[-120,-100]],square:[[-100,100],[100,100],[100,-100],[-100,-100]],house:[[-100,40],[0,140],[100,40],[100,-120],[-100,-120]]};
const extra={none:[],'a dot beside':[[[-150,-140]]],'a dot inside':[[[0,-10]]],'a line across':[[[-60,0],[60,0]]]};
const out=[]; for(const [n,P] of Object.entries(shapes)) for(const [e,X] of Object.entries(extra)){ const make=(k)=>bodyFromStrokes([...P.map((p,i)=>seg(p,P[(i+1)%P.length],k)),...X]); const a=make(1),b=make(40); out.push([n+', '+e,area(a.points),area(b.points),a.inside.length,b.inside.length]); }
document.title=JSON.stringify(out);`);
writeFileSync('out/twop/a.html', '<script src="b.js"></script>');
execFileSync('npx', ['esbuild', 'out/twop/a.js', '--bundle', '--loader:.txt=text', '--loader:.jpg=dataurl', '--format=iife', '--outfile=out/twop/b.js', '--log-level=error']);
const html = execFileSync('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--mute-audio', '--allow-file-access-from-files', `--user-data-dir=${process.cwd()}/prof/twop-${process.pid}`, '--virtual-time-budget=5000', '--dump-dom', `file://${process.cwd()}/out/twop/a.html`], { stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1e8 }).toString();
const R = JSON.parse(html.match(/<title>(.*?)<\/title>/)[1]);
for (const [n, a, b, i, j] of R) console.log(Math.abs(a / b - 1) < .04 && i === j ? '  ok  ' : ' FAIL ', n, a.toFixed(2), 'as with many points', b.toFixed(2), i, j);
rmSync(`prof/twop-${process.pid}`, { recursive: true, force: true });
