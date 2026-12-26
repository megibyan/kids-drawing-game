// The sewing room: the pattern drawn like a snowflake, and how the cloth is made. node t_sew.mjs <size>
import { open } from './kit_test.mjs';
const [size = '834x1194'] = process.argv.slice(2),
  P = [[-0.12, 0.08], [-0.3, 0.02], [-0.32, -0.08], [-0.17, -0.06], [-0.16, -0.2], [-0.42, -0.66], [-0.2, -0.6], [0, -0.68], [0.2, -0.6], [0.42, -0.66], [0.16, -0.2], [0.17, -0.06], [0.32, -0.08], [0.3, 0.02], [0.12, 0.08], [0, 0.02], [-0.12, 0.08]];
const T = await open({ world: 'dress', size, hash: 'en', name: 'sew' }),
  { z } = T,
  line = (p, n = 6) => {
    const c = [];
    for (let i = 1; i < p.length; i++) for (let k = 0; k < n; k++) c.push([0, 1].map((d) => p[i - 1][d] + ((p[i][d] - p[i - 1][d]) * k) / n));
    return [...c, p[p.length - 1]];
  },
  cloth = `G.kit.things.find(t=>t.kind==='cloth')`,
  data = () => T.ev(`(()=>{const t=${cloth};return {cut:t.data.cut||'plain',sew:t.data.sew||0,parts:Object.keys(t.parts)}})()`),
  choose = async () => (await T.ev(`(G.kit.tray(null),G.kit.choose(${cloth}),0)`), await z(300)),
  // how much of the picture is drawn on, and how far it is from being the same in all six arms
  arms = () =>
    T.ev(`(()=>{const c=${cloth}.parts.star.tex,d=c.getContext('2d').getImageData(0,0,512,512).data,A=(x,y)=>d[(Math.round(y)*512+Math.round(x))*4+3]>127,N=(x,y)=>{for(let i=-2;i<3;i++)for(let j=-2;j<3;j++)if(A(x+i,y+j))return true};let n=0,bad=0,all=0;
    for(let y=60;y<452;y+=3)for(let x=60;x<452;x+=3){const a=A(x,y);all++;if(a)n++;const u=x-256,v=y-256;if(u*u+v*v<34000){const c6=.5,s6=.8660254;if(a&&!N(256+u*c6-v*s6,256+u*s6+v*c6))bad++;if(a&&!N(256-u,y))bad++}}return {drawn:n/all,uneven:bad/Math.max(1,n)}})()`);
await T.act('kid-c');
await z(300);
await T.draw(line(P));
await T.act('ready');
await z(500);
await T.act('col-7');
await T.act('fill');
await z(200);
await T.act('done');
await z(2600);
await choose();
await T.pic('buttons');
await T.act('decor');
await z(200);
await T.act('star');
await z(700);
T.ok('the sheet lies ready at once: ' + (await T.ev('G.kit.stage')), (await T.ev('G.kit.stage')) === 'paint');
await T.act('col-2');
await T.draw(line([[0, 0], [0, 0.72]]));
await T.draw(line([[0, 0.4], [0.16, 0.58]]));
await T.act('col-4');
await T.draw(line([[0, 0.24], [0.13, 0.3], [0.2, 0.2]]));
await z(200);
await T.pic('sheet');
await T.act('done');
await z(1800);
const a = await arms();
T.ok('six arms, both ways round: ' + JSON.stringify(a), a.drawn > 0.04 && a.uneven < 0.01);
T.ok('it is sewn on everywhere: ' + JSON.stringify(await data()), (await data()).sew === 3);
await T.pic('all');
for (const [n, k] of [[1, 'once'], [2, 'hem']]) {
  await T.ev(`(G.kit.choose(${cloth}),0)`);
  await z(200);
  await T.act('decor');
  await z(200);
  await T.act('sew');
  await z(900);
  T.ok('sewn ' + k, (await data()).sew === n);
  await T.pic(k);
}
await choose();
await T.act('cut');
await z(300);
for (const k of ['pleats', 'frills', 'quilt', 'petals']) {
  await T.act('cut-' + k);
  await z(900);
  T.ok('made as ' + k, (await data()).cut === k);
  await T.pic(k);
}
await T.clean();
await T.end();
process.exit(0);
