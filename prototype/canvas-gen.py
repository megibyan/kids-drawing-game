import json,datetime
B=lambda i:'/_blob/'+i
JS='88d95974515c8d6417436314d16ccb28'
A={'a':'a203205487dfc0c79555eb64766ed3e3','b':'d7e7bd2ca6d304e511ca23401536efda','c':'eda8c57aa384ce7c81539d9e943c6a88','a2':'67448020a2e4aab318bf3946064187b4','b2':'72d976e225197e7384ab12e7f8899b94','c2':'18905b7168d43b67afe2997fe93eba95','g0':'8c548e0a8e9f632602d6843ecd418c00','g1':'4d6dfb3d455188c07f949182105f14c7','g2':'cd733b34848a8c08f73a898ee958550d','g3':'d7ee03fbff1533dc92a21127a5e6cd9e','g4':'d867516ac9245bf00bf04b8b1b4181ed','t0':'af9b9d0431514eb1deab3fcc102fb940','t1':'ee0f16779701e09b496dce34d84691ff','t2':'88303961d30c575b5917f5cd6954bc35','s':'f1fde0d201cf8c84de038c32a92a68bd','f':'da8ad43949e22d62e522104103611988','p':'135c3e47adda7e42bb08f0cd9a17339a'}
def page(title,w,h,body,script='class Component extends DCLogic {\nrenderVals() { return {}; }\n}',head='',css=''):
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>{title}</title>
<script src="./support.js"></script>
{head}</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fredoka:wght@400;500;600&amp;display=swap">
<style>
body{{margin:0}}
a{{color:#1d4fb8}}a:hover{{color:#123a8c}}
{css}</style>
</helmet>
{body}
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":{w},"height":{h}}}}}'>
{script}
</script>
</body>
</html>
'''
F="font-family: Fredoka, 'Arial Rounded MT Bold', system-ui, sans-serif"
btn="width: 104px; height: 104px; flex: none; border: 0; border-radius: 30px; padding: 0; display: flex; align-items: center; justify-content: center; cursor: pointer; touch-action: none"
ic=lambda p,c='#1b2a63',s=56:f'<svg aria-hidden="true" width="{s}" height="{s}" viewBox="0 0 48 48" fill="none" stroke="{c}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" style="pointer-events: none">{p}</svg>'
PEN='<path d="M9 39l2.500-9L32 9.500l6.500 6.500L18 36.500z"/><path d="M28 13.500l6.500 6.500"/><path d="M38 31v10M33 36h10"/>'
BULB='<path d="M17 31c-4-3-6-7-6-11a13 13 0 0 1 26 0c0 4-2 8-6 11v4H17z"/><path d="M19 41h10"/>'
TREE='<path d="M24 5l9 12h-5l8 11h-6l8 10H10l8-10h-6l8-11h-5z"/><path d="M24 38v6"/>'
CHECK='<path d="M9 25l10 11L39 13"/>'
BACK='<path d="M29 10L14 24l15 14"/>'
SND='<path d="M8 19v10h7l10 8V11l-10 8z"/><path d="M32 18c3 3.500 3 8.500 0 12"/>'
MUTE='<path d="M8 19v10h7l10 8V11l-10 8z"/><path d="M33 19l8 10M41 19l-8 10"/>'
tray=f'''<sc-if value="{{{{ deco }}}}" hint-placeholder-val="{{{{ false }}}}">
<div style="position: absolute; left: 0; right: 0; bottom: 16px; display: flex; justify-content: center; gap: 9px">
<button type="button" data-act="make" aria-label="Make your own toy" style="{btn}; background: #ffd257">{ic(PEN)}</button>
<sc-for list="{{{{ tray }}}}" as="toy" hint-placeholder-count="6"><button type="button" data-toy="{{{{ toy.id }}}}" aria-label="{{{{ toy.name }}}}" style="{btn}; background: rgba(255,255,255,.9)"><img src="{{{{ toy.thumb }}}}" alt="" draggable="false" style="width: 88px; height: 88px; pointer-events: none"></button></sc-for>
<button type="button" data-toy="top" aria-label="Star for the top" style="{btn}; background: #1b2a63"><img src="{{{{ topThumb }}}}" alt="" draggable="false" style="width: 88px; height: 88px; pointer-events: none"></button>
<button type="button" data-act="lights" aria-label="Lights on or off" style="{btn}; background: {{{{ lightsBg }}}}">{ic(BULB)}</button>
<button type="button" data-act="again" aria-label="Grow another tree" style="{btn}; background: #bfeccd">{ic(TREE)}</button>
</div></sc-if>
<sc-if value="{{{{ paint }}}}" hint-placeholder-val="{{{{ false }}}}">
<div style="position: absolute; left: 0; right: 0; bottom: 16px; display: flex; justify-content: center; gap: 14px">
<sc-for list="{{{{ brushes }}}}" as="b" hint-placeholder-count="6"><button type="button" data-brush="{{{{ b.id }}}}" aria-label="{{{{ b.name }}}}" style="{btn}; border-radius: 52px; background: {{{{ b.bg }}}}; border: {{{{ b.ring }}}}; box-sizing: border-box"></button></sc-for>
<button type="button" data-act="done" aria-label="Hang it on the tree" style="{btn}; background: #ffffff; margin-left: 26px">{ic(CHECK,'#14703f',64)}</button>
</div></sc-if>
<sc-if value="{{{{ shape }}}}" hint-placeholder-val="{{{{ false }}}}">
<div style="position: absolute; left: 24px; bottom: 16px"><button type="button" data-act="back" aria-label="Back to the tree" style="{btn}; background: rgba(255,255,255,.9)">{ic(BACK)}</button></div></sc-if>'''
look=lambda k,t:f'<button type="button" data-look="{k}" style="height: 48px; padding: 0 20px; border: 0; border-radius: 24px; font: 500 19px Fredoka, system-ui, sans-serif; cursor: pointer; background: {{{{ bg_{k} }}}}; color: {{{{ fg_{k} }}}}">{t}</button>'
main=f'''<div ref="{{{{ rootRef }}}}" style="width: 1194px; height: 910px; position: relative; overflow: hidden; background: #0c1438; {F}; user-select: none; -webkit-user-select: none">
<div style="height: 76px; box-sizing: border-box; padding: 0 20px; display: flex; align-items: center; gap: 10px; color: #ffffff">
<h1 style="margin: 0 auto 0 0; font-size: 24px; font-weight: 500">Draw a tree, then let go</h1>
{look('night','Winter night')}{look('felt','Toy table')}{look('ice','Ice garden')}
<button type="button" data-act="sound" aria-label="Sound on or off" style="width: 48px; height: 48px; border: 0; border-radius: 24px; background: #26356f; display: flex; align-items: center; justify-content: center; cursor: pointer"><sc-if value="{{{{ sound }}}}" hint-placeholder-val="{{{{ true }}}}">{ic(SND,'#ffffff',28)}</sc-if><sc-if value="{{{{ muted }}}}" hint-placeholder-val="{{{{ false }}}}">{ic(MUTE,'#ffffff',28)}</sc-if></button>
</div>
<div style="position: absolute; left: 0; top: 76px; width: 1194px; height: 834px; overflow: hidden; touch-action: none">
<sc-if value="{{{{ failed }}}}" hint-placeholder-val="{{{{ false }}}}"><img src="{B(A['a'])}" alt="A decorated fir tree in the snow at night" style="position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover"><p style="position: absolute; left: 24px; bottom: 16px; margin: 0; padding: 12px 18px; border-radius: 16px; background: #0c1438; color: #ffffff; font-size: 20px">3D could not start in this browser. Try desktop Chrome.</p></sc-if>
<canvas ref="{{{{ viewRef }}}}" style="position: absolute; left: 0; top: 0; width: 1194px; height: 834px; touch-action: none"></canvas>
<canvas ref="{{{{ inkRef }}}}" aria-label="Drawing area" style="position: absolute; left: 0; top: 0; width: 1194px; height: 834px; touch-action: none; cursor: crosshair"></canvas>
{tray}
</div>
</div>'''
script='''class Component extends DCLogic {
constructor(...a) {
super(...a);
this.state = { s: null, failed: false };
this.rootRef = (el) => { this.root = el; };
this.viewRef = (el) => { this.view = el; };
this.inkRef = (el) => { this.ink = el; };
}
componentDidMount() { this.tries = 0; this.boot(); }
componentWillUnmount() { this.gone = true; clearTimeout(this.timer); if (this.game) this.game.stop(); }
boot() {
if (this.gone || this.game) return;
const lib = typeof TreeLab === 'undefined' ? null : TreeLab;
if (!lib || !this.root || !this.view || !this.ink) { if (++this.tries > 150) this.setState({ failed: true }); else this.timer = setTimeout(() => this.boot(), 100); return; }
try { this.game = lib.game({ root: this.root, view: this.view, ink: this.ink, W: 1194, H: 834, look: 'night', onState: (s) => { if (!this.gone) this.setState({ s }); } }); }
catch (e) { console.error(e); this.setState({ failed: true }); }
}
renderVals() {
const s = this.state.s || { look: 'night', tray: [], topThumb: '', sound: true, brush: 1, lit: false };
const names = ['Red', 'Yellow', 'Green', 'Blue', 'Purple', 'Glitter'], cols = ['#ff4d5e', '#ffc42e', '#2fb867', '#2f8df5', '#9a5cf0', 'radial-gradient(circle at 30% 30%, #fff 0 9%, transparent 10%), radial-gradient(circle at 66% 38%, #fff 0 7%, transparent 8%), radial-gradient(circle at 46% 68%, #fff 0 10%, transparent 11%), radial-gradient(circle at 74% 70%, #fff 0 6%, transparent 7%), #e0a92b'];
const v = { rootRef: this.rootRef, viewRef: this.viewRef, inkRef: this.inkRef, failed: this.state.failed, deco: s.stage === 'deco', paint: s.stage === 'paint', shape: s.stage === 'shape', tray: s.tray, topThumb: s.topThumb, sound: s.sound, muted: !s.sound, lightsBg: s.lit ? '#ffe08a' : 'rgba(255,255,255,.9)', brushes: cols.map((bg, i) => ({ id: String(i), name: names[i], bg, ring: i === s.brush ? '9px solid #ffffff' : '3px solid rgba(255,255,255,.55)' })) };
for (const k of ['night', 'felt', 'ice']) { v['bg_' + k] = s.look === k ? '#ffd257' : '#26356f'; v['fg_' + k] = s.look === k ? '#1b2a63' : '#ffffff'; }
return v;
}
}'''
files={'Main':(page('Play it',1194,910,main,script,f'<script src="{B(JS)}"></script>\n'),0,0,1194,910,'Play it: draw, grow, make a toy, decorate')}
A.update(r0='8de620035a23b963bd7c4176618379d0',r1='6ebe384ff4124934b9ef5e444d7af9d2',r2='346847939780643a3543c35f73e19923',e0='72d40a1cf0e0d744c6f0f385695929e5',e1='a09bdc3685e70fdf178408687efde3d7',e2='c7a81ff4dc124146470d4bf4824fb1fd')
main=f'''<div style="width: 1194px; height: 834px; position: relative; overflow: hidden; background: #0c1438"><sc-if value="{{{{ failed }}}}" hint-placeholder-val="{{{{ false }}}}"><img src="{B(A['r1'])}" alt="A decorated tree in a dining room at dusk" style="position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover"><p style="position: absolute; left: 24px; bottom: 16px; margin: 0; padding: 12px 18px; border-radius: 16px; background: #0c1438; color: #ffffff; font-size: 20px; {F}">3D could not start in this browser. Try desktop Chrome.</p></sc-if><div ref="{{{{ hostRef }}}}" style="position: absolute; left: 0; top: 0; width: 1194px; height: 834px"></div></div>'''
script='''class Component extends DCLogic {
constructor(...a) { super(...a); this.state = { failed: false }; this.hostRef = (el) => { this.host = el; }; }
componentDidMount() { this.tries = 0; this.boot(); }
componentWillUnmount() { this.gone = true; clearTimeout(this.timer); if (this.game) this.game.stop(); }
boot() {
if (this.gone || this.game) return;
const lib = typeof TreeLab === 'undefined' ? null : TreeLab;
if (!lib || !this.host) { if (++this.tries > 150) this.setState({ failed: true }); else this.timer = setTimeout(() => this.boot(), 100); return; }
try { this.game = lib.game({ host: this.host, look: 'room' }); } catch (e) { console.error(e); this.setState({ failed: true }); }
}
renderVals() { return { hostRef: this.hostRef, failed: this.state.failed }; }
}'''
files={'Main':(page('Play it',1194,834,main,script,f'<script src="{B(JS)}"></script>\n'),0,0,1194,834,'Play it: draw, press the green check, decorate')}
def lookp(k,name,l1,l2,l3,alt):
    p=lambda h,t:f'<div style="flex: 1; min-width: 0"><h2 style="margin: 0 0 6px; font-size: 22px; font-weight: 600">{h}</h2><p style="margin: 0; font-size: 21px; line-height: 1.38">{t}</p></div>'
    return f'''<div style="width: 1194px; height: 1500px; background: #ffffff; color: #1b2a63; {F}; display: flex; flex-direction: column">
<img src="{B(A[k])}" alt="{alt}" style="width: 1194px; height: 834px; object-fit: cover; display: block; flex: none">
<img src="{B(A[k+'2'])}" alt="Close view of the toys on the same tree" style="width: 1194px; height: 400px; object-fit: cover; display: block; flex: none; margin-top: 8px">
<div style="padding: 26px 40px; display: flex; flex-direction: column; gap: 14px"><h1 style="margin: 0; font-size: 38px; line-height: 1.1; font-weight: 600">{name}</h1>
<div style="display: flex; gap: 36px">{p('What it is',l1)}{p('Best at',l2)}{p('Watch out for',l3)}</div></div></div>'''
L=[('LookNight','a','Winter night','A real-looking fir in moonlit snow, by a warm cabin.','The switch-on. In the dark, the lights change the whole picture.','The heaviest to draw: every needle is real. Unlit toys look dimmer.','A lit fir tree with drawn toys beside a snowy cabin at night'),
('LookFelt','b','Toy table','A felt tree on a wooden table, among crayons and blocks.','Drawn toys. Colours stay true and shapes read clearly.','The quietest ending: lights hardly glow in daylight.','A felt tree with toys on a wooden table with crayons'),
('LookIce','c','Ice garden','A crystal tree on a frozen lake at pink sunset.','Being different. Few Christmas games look like this.','The least like Christmas. Toys and tree compete for attention.','A pink and blue crystal tree on a frozen lake')]
for i,(n,k,name,a,b,c,alt) in enumerate(L): files[n]=(page(name,1194,1500,lookp(k,name,a,b,c,alt)),i*1274,1330,1194,1500,name)
def strip(w,h,items,iw,ih):
    return f'<div style="width: {w}px; height: {h}px; box-sizing: border-box; padding: 24px; background: #ffffff; color: #1b2a63; {F}; display: flex; gap: 16px">'+''.join(f'<figure style="margin: 0; width: {iw}px; flex: none; display: flex; flex-direction: column; gap: 12px"><img src="{B(A[k])}" alt="{t}" style="width: {iw}px; height: {ih}px; object-fit: cover; border-radius: 18px; display: block"><figcaption style="font-size: 23px; line-height: 1.3">{t}</figcaption></figure>' for k,t in items)+'</div>'
files['Grow']=(page('The tree grows',2112,740,strip(2112,740,[('g0','The child draws any outline'),('g1','The line turns to light and the trunk shoots up'),('g2','Branches open behind the light'),('g3','It fills the shape that was drawn'),('g4','Snow settles. Ready to decorate')],400,600)),0,3200,2112,740,'The tree grows (about 4 seconds)')
files['Toy']=(page('A drawing becomes a toy',1616,640,strip(1616,640,[('t0','Draw any shape'),('t1','It puffs up into a shiny 3D toy'),('t2','Paint it with a finger, then hang it')],512,480)),2192,3200,1616,640,'A drawing becomes a toy')
im=lambda k,w,h,alt:f'<div style="width: {w}px; height: {h}px; overflow: hidden"><img src="{B(A[k])}" alt="{alt}" style="width: {w}px; height: {h}px; object-fit: cover; display: block"></div>'
files['Finale']=(page('The star goes on',1194,834,im('f',1194,834,'Golden sparks spiral up a lit tree as the star lands')),0,4060,1194,834,'The star goes on and the lights climb')
files['Meadow']=(page('Every tree stays',1194,834,im('s',1194,834,'Four different lit trees standing in the snow')),1274,4060,1194,834,'Four drawings, four trees, and every one stays')
files['Phone']=(page('On a phone',402,874,im('p',402,874,'The decorated tree on a tall phone screen')),2548,4060,402,874,'On an iPhone')
cards=[('In','The child draws the tree','In 540 App Store listings we found no other app where the child draws the tree itself.'),
('In','Drawings become toys','Several lines join into one 3D toy, eyes and mouth included. Listings offer stock ornaments, not hand-drawn ones.'),
('In','Snow made by the child','Draw one arm of a snowflake, it mirrors six ways, and those flakes fall.'),
('In','Change your mind','Undo each line. Tap a toy to colour it, resize it, take it off or throw it away, and bring it back.'),
('Not unique alone','Photos, snow, light strings','About 12 listings already have photo ornaments, and several draw garlands. We have them too, but they do not set us apart.'),
('Left out','Ads, streaks, daily gifts','Reviews of rival apps complain about ads and subscription prompts. Our rules also forbid rewards for returning.')]
tone={'In':('#14703f','#dff5e7'),'Not unique alone':('#1b2a63','#e4e9fb'),'Left out':('#8a2b1d','#fbe5e0')}
ideas=f'<div style="width: 1194px; height: 910px; box-sizing: border-box; padding: 44px; background: #ffffff; color: #1b2a63; {F}; display: flex; flex-direction: column; gap: 28px"><h1 style="margin: 0; font-size: 44px; line-height: 1.1; font-weight: 600">What makes it ours</h1><div style="flex: 1; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); grid-template-rows: repeat(2, minmax(0, 1fr)); gap: 20px">'+''.join(f'<section style="background: {tone[s][1]}; border-radius: 26px; padding: 28px; display: flex; flex-direction: column; gap: 12px"><p style="margin: 0; font-size: 20px; font-weight: 600; color: {tone[s][0]}">{s}</p><h2 style="margin: 0; font-size: 29px; line-height: 1.15; font-weight: 600">{h}</h2><p style="margin: 0; font-size: 22px; line-height: 1.4">{t}</p></section>' for s,h,t in cards)+'</div></div>'
files['Ideas']=(page('What makes it ours',1194,910,ideas),1274,0,1194,910,'What makes it ours (App Store listings, December 2026)')
files['Edit']=(page('Draw, press Ready, change it',2112,520,strip(2112,520,[('e0','Draw with as many lines as you like, then press the green check'),('e1','All lines become one toy, face included'),('e2','Tap a hung toy: colour, smaller, bigger, take off, throw away')],677,400).replace('gap: 16px','gap: 16px',1)),0,5160,2112,520,'Draw, press Ready, change your mind')
for i,(k,t) in enumerate([('r2','Dining room by day'),('r1','Dining room at sunset'),('r0','Dining room at night')]): files['Room'+str(i)]=(page(t,1194,834,im(k,1194,834,t)),i*1274,5960,1194,834,t)
order=['Main','Ideas','LookNight','LookFelt','LookIce','Grow','Toy','Finale','Meadow','Phone','Edit','Room0','Room1','Room2']
idx={'v':3,'createdOnFiles':{'v':1,'at':datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')},'title':'Grow your own Christmas tree: design brainstorm','launch':{'view':'canvas'},'pages':[],'boards':{},'order':[o+'.dc.html' for o in order],
'notes':{'t1':{'x':0,'y':-250,'text':'Play it, and what makes it ours','kind':'title1','maxW':2468},'t2':{'x':0,'y':1080,'text':'Three more places: same drawing, same toys','kind':'title1','maxW':3742},'t3':{'x':0,'y':2950,'text':'The moments that matter','kind':'title1','maxW':3808},
'n1':{'x':2548,'y':0,'w':420,'text':'Press Play on the first board. Draw a tree with as many lines as you like, then press the green check. The robin shows each step. The small gear holds the setting for how much we tidy the drawing.'},
'n2':{'x':2548,'y':460,'w':420,'text':'For a full-screen game on an iPad, use the separate game page. This is a web sketch, not the iPhone app. Pictures lower down come from the first version. Speed on a real iPad is not tested yet.'},
't4':{'x':0,'y':5020,'text':'New: Ready button, editing, and the dining room','kind':'title1','maxW':3742}},'designSystems':[]}
for o in order:
    src,x,y,w,h,t=files[o]; open(f'project/{o}.dc.html','w').write(src); idx['boards'][o+'.dc.html']={'x':x,'y':y,'w':w,'h':h,'title':t,**({'is_interactive':True} if o=='Main' else {})}
idx['boards']['Phone.dc.html']['radius']=44
json.dump(idx,open('project/canvas.json','w'),indent=1)
