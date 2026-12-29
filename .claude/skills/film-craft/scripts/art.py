# art.py : every word of tales.py as storybook lettering, and the pencil, photographed once by Chrome -> art.png art.json
import os,sys,tales,json,html,subprocess,tempfile
from PIL import Image
words=[]
for J in [tales.C[w] for w in sys.argv[1:] or tales.C]: # only the films named
    for c in J['clips']:
        for x in c[3].get('t',[]):
            for q in x[2].split():
                if q not in words: words.append(q)
H=230; P=1000; OUT=os.environ['OUT']+'/'; FONT=os.environ['FONT']
def show(q): k='*' in q; return f'<div class="r{" k" if k else ""}"><span>{html.escape(q.replace("*",""))}</span></div>'
pencil='''<svg width="1000" height="1000" viewBox="0 0 1000 1000" style="display:block"><defs><linearGradient id="b" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#ffd95e"/><stop offset=".34" stop-color="#ffc531"/><stop offset=".36" stop-color="#f6a81c"/><stop offset=".68" stop-color="#f09a12"/><stop offset=".7" stop-color="#d57a08"/><stop offset="1" stop-color="#c56c05"/></linearGradient>
<linearGradient id="w" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#ffe9c6"/><stop offset=".6" stop-color="#f3cf9a"/><stop offset="1" stop-color="#d9a868"/></linearGradient><linearGradient id="m" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#f7f9ff"/><stop offset=".5" stop-color="#b9c2d8"/><stop offset="1" stop-color="#8892ad"/></linearGradient><linearGradient id="e" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#ff9db4"/><stop offset="1" stop-color="#e05a7c"/></linearGradient></defs>
<g transform="translate(200 200) rotate(52)"><path d="M0 0 L128 -47 Q140 -30 130 -16 Q144 0 130 16 Q140 32 128 47 Z" fill="url(#w)"/><path d="M0 0 L44 -16 Q50 0 44 16 Z" fill="#1d2a62"/><path d="M128 -47 Q142 -31 130 -16 Q146 0 130 16 Q142 31 128 47 L560 47 L560 -47 Z" fill="url(#b)"/><rect x="560" y="-49" width="62" height="98" fill="url(#m)"/><path d="M576 -49V49M592 -49V49M606 -49V49" stroke="#7b86a4" stroke-width="4"/><path d="M622 -46 H672 Q706 -46 706 0 Q706 46 672 46 H622Z" fill="url(#e)"/><path d="M150 -33 H548" stroke="#fff" stroke-opacity=".55" stroke-width="7" stroke-linecap="round"/></g></svg>'''
open(OUT+'art.html','w').write(f"""<meta charset=utf-8><style>@font-face{{font-family:B;src:url(file://{FONT});font-weight:400 800}}
html,body{{margin:0;background:transparent}}.r{{height:{H}px;width:1080px;display:flex;align-items:center;justify-content:center}}span{{font:800 104px/1 B;color:#fffaef;letter-spacing:-2px;white-space:nowrap;-webkit-text-stroke:20px #18245a;paint-order:stroke fill;filter:drop-shadow(0 7px 0 #18245a) drop-shadow(0 12px 16px rgba(8,12,40,.45))}}.k span{{color:#ffd23f;font-size:122px}}</style><div style='height:1000px'>{pencil}</div><div style='display:grid;grid-template-columns:repeat(4,1080px)'>"""+''.join(map(show,words))+'</div>')
rows=-(-len(words)//4); hh=P+H*rows
subprocess.run(['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','--headless=new','--user-data-dir='+tempfile.mkdtemp(),'--allow-file-access-from-files','--hide-scrollbars','--default-background-color=00000000',f'--window-size=4320,{hh}','--virtual-time-budget=3000','--screenshot='+OUT+'art.png','file://'+OUT+'art.html'],check=True,capture_output=True,timeout=120)
g=Image.open(OUT+'art.png').convert('RGBA'); assert g.size==(4320,hh),g.size
im=Image.new('RGBA',(1080,P+H*len(words))); im.paste(g.crop((0,0,1080,P)),(0,0))
for i in range(len(words)): im.paste(g.crop((i%4*1080,P+i//4*H,i%4*1080+1080,P+i//4*H+H)),(0,P+H*i))
im.save(OUT+'art.png')
box=lambda i:im.crop((0,P+H*i,1080,P+H*i+H)); ink=lambda c:c.getchannel('A').point(lambda v:255*(v>235)).getbbox()
json.dump({q:[P+H*i,*box(i).getbbox(),*ink(box(i))] for i,q in enumerate(words)},open(OUT+'art.json','w')); print(len(words),'words')
