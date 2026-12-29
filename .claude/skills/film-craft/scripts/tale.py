# tale.py name out.mp4 : the story cut. Pictures by a pool, one encoder; game sound + own effects + score that ducks
import os,sys,json,glob,wave,subprocess as sp,numpy as np
from multiprocessing import Pool
from PIL import Image,ImageFilter,ImageChops,ImageEnhance
import tales,beat2
OUT=os.environ['OUT']+'/'; F=os.environ['TAKES']+'/'; CARD=os.environ['CARD']; W,H,SR=1080,1920,48000
w,out=sys.argv[1:3]; J=tales.C[w]; TK=F+J['take']+'/'; info=json.load(open(TK+'shot.json')); NF=info['frames']; clips=J['clips']
st=np.cumsum([0]+[c[1] for c in clips]).tolist(); N=st[-1]; title=J['title']
W,H=J.get('size',(W,H)); PAGE=J.get('page') # PAGE: the game stands whole in a frame, buttons and all, and the words stand under it
ART=Image.open(OUT+'art.png'); A=json.load(open(OUT+'art.json')); clamp=lambda u:max(0,min(1,u)); e3=lambda u:1-(1-clamp(u))**3
def back(u): u=clamp(u)-1; return 1+2.6*u**3+1.6*u**2
# --- the pencil: strokes from the finger log
L0=info['log']; run=[];s=None
for i,q in enumerate(L0+[None]):
    if q and s is None: s=i
    if not q and s is not None:
        if i-s>=5: run.append((s,i-1))
        s=None
PEN=ART.crop((0,0,1000,1000)); SH=Image.new('RGBA',(1000,1000),(10,16,50,0)); SH.putalpha(PEN.getchannel('A').filter(ImageFilter.GaussianBlur(16)).point(lambda x:int(x*.38)))
def pen(j,lim=1e9): # a scene that is on its way out does not bring in the pencil of the next one
    for a,b in run:
        if a<=lim and a-11<=j<=b+9:
            q=L0[min(b,max(a,int(j)))]; u=clamp((a-j)/11) if j<a else clamp((j-b)/9); u=u*u; return q[0]*W+u*620,q[1]*H+u*900,8+u*60
# --- lettering: words in rows, each pops in on its own
def lay(t,y,most=960):
    R=[(q,A[q],A[q][7]-A[q][5]) for q in t.split()]; wide=lambda r:sum(x[2] for x in r)+12*(len(r)-1)
    # one row if it fits, else the two rows that are most alike in width
    rows=[R] if wide(R)<=most else min(([R[:k],R[k:]] for k in range(1,len(R))),key=lambda p:max(map(wide,p)))
    assert max(map(wide,rows))<=most+40,('too long for two rows',t)
    r=[]
    for k,R in enumerate(rows):
        x=(W-sum(a[2] for a in R)-12*(len(R)-1))/2
        for q,g,ww in R: r.append((ART.crop((g[1],g[0],g[3],g[0]+230)),x-(g[5]-g[1]),y+k*124)); x+=ww+12
    return r
T=[(s0+x,s0+y,lay(t,yy,*([3300] if PAGE else []))) for c,s0 in zip(clips,st) for x,y,t,yy in c[3].get('t',[])]
# --- light
yy,xx=np.mgrid[0:H,0:W]; r=np.hypot((xx-W/2)/(W*.78),(yy-H*.48)/(H*.68)); VIG=Image.fromarray((255*(1-.26*np.clip(r-.45,0,1)**1.5)).clip(0,255).astype('u1')).convert('RGB')
GL=np.exp(-((xx-W*.6)**2+(yy-H*.475)**2)/(2*330**2)); GLOW=Image.fromarray((GL[...,None]*np.array([120,84,30])).astype('u1'))
curve=[int(255*clamp(u+.052*np.sin(2*np.pi*(u-.5))*(1 if u>.5 else 1.15)-.012)) for u in np.arange(256)/255]
def tint(im,m): return im.point([int(min(255,i*k)) for k in m for i in range(256)])
def grade(im,c,j):
    im=ImageEnhance.Color(im.point(curve*3)).enhance(1.03); o=c[3]; k=None
    if 'dusk' in o: a,b=o['dusk']; k=e3((j-a)/(b-a))
    if 'lit' in o: k=1
    if k is not None:
        D=np.array([.40,.46,.72]); Q=np.array([.90,.86,.84]); im=tint(im,D+(Q-D)*k)
        if k>0: im=ImageChops.add(im,GLOW.point(lambda v:int(v*k)))
    if 'gain' in o: im=tint(im,[o['gain']]*3)
    return ImageChops.multiply(im,VIG)
def load(j): return Image.open(f'{TK}{max(0,min(NF-1,int(j))):04d}.jpg').convert('RGB')
MAPS={}
def src(c,i): # 'map': [(film picture, source picture), ...] inside the clip: speed glides from one to the next
    m=c[3].get('map')
    if not m: return c[0]+i*c[3].get('s',1)
    if id(c) not in MAPS: # monotone cubic: no jump of speed, never backwards
        X=np.array([a for a,_ in m],float); Y=np.array([b for _,b in m],float); h=np.diff(X); d=np.diff(Y)/h; k=np.zeros(len(X)); k[0],k[-1]=d[0],d[-1]
        for q in range(1,len(X)-1): k[q]=0 if d[q-1]*d[q]<=0 else (h[q-1]+h[q])*3/((2*h[q]+h[q-1])/d[q-1]+(h[q]+2*h[q-1])/d[q])
        MAPS[id(c)]=(X,Y,h,k)
    X,Y,h,k=MAPS[id(c)]; q=int(np.clip(np.searchsorted(X,i,'right')-1,0,len(h)-1)); u=(i-X[q])/h[q]
    if i>=X[-1]: return Y[-1]+(i-X[-1])*k[-1]
    return (1+2*u)*(1-u)**2*Y[q]+u*(1-u)**2*h[q]*k[q]+u*u*(3-2*u)*Y[q+1]+u*u*(u-1)*h[q]*k[q+1]
# where the take itself was cut: a clip never runs over such an edge into another scene
EDGE=np.cumsum([0]+[round((b-a)*30/1000) for a,b in info.get('ranges',[])]).tolist()
def limit(c): j=src(c,c[1]-1); return min([e-1 for e in EDGE if e-1>=int(j)]+[c[3].get('lim',NF-1)])
def shot(c,i):
    j=src(c,i); s=src(c,i+1)-j if c[3].get('map') else c[3].get('s',1); lim=limit(c)
    if abs(s-1)<.12 or j>=lim: im=load(min(round(j),lim))
    else: # a faster shot keeps an honest shutter: the average of the pictures it runs over
        s=max(s,.02); ac=np.zeros((H,W,3),'f4'); a,b=j,j+s; k=int(a)
        if s<1: im=load(round(j))
        else:
            while k<b-1e-6: ac+=np.asarray(load(min(k,lim)),'f4')*(min(b,k+1)-max(a,k)); k+=1
            im=Image.fromarray((ac/s+.5).clip(0,255).astype('u1'))
    for q in J.get('flow',[]): # the game changes its page from picture q to q+1: here the old page melts away over ten pictures
        z=11*max(s,.5)
        if c[0]<=q<j<q+z and j<=lim+.5: u=(j-q)/z; im=Image.blend(load(q),im,u*u*(3-2*u))
    p=None if J.get('dot') else pen(j,lim)
    if p and not c[3].get('nopen'): x,y,h=p; im.paste(SH,(int(x-200+h),int(y-200+h*1.3)),SH); im.paste(PEN,(int(x-200),int(y-200)),PEN)
    return im if PAGE else grade(im,c,j)
CD=Image.open(CARD).convert('RGBA')
def join(A,B,u,o): # both scenes go on moving. 'melt': one turns into the other. 'bloom': the new one opens like light from the drawing
    if o.get('tr')!='bloom': u=u*u*(3-2*u); return Image.blend(A,B,u)
    cx,cy=o.get('at',(.5,.45)); cx*=W; cy*=H; soft=420; far=np.hypot(max(cx,W-cx),max(cy,H-cy))+soft; R=far*(u*u*(3-2*u)); d=np.hypot(xx-cx,yy-cy); m=np.clip((R-d)/soft,0,1); m=m*m*(3-2*m); gl=np.exp(-((d-R+soft*.5)/85)**2)*np.sin(np.pi*u)*.5
    a,b=np.asarray(A,'f4'),np.asarray(B,'f4'); y=a+(b-a)*m[...,None]; y=y+(255-y)*gl[...,None]*np.array([1,.74,.26]); rn=np.random.default_rng(5)
    for q in range(46): # sparks that ride on the edge of the light
        an=rn.random()*6.283; rr=R-soft*(.25+.6*rn.random()); x0,y0=cx+np.cos(an)*rr,cy+np.sin(an)*rr; z=int(rn.integers(5,15)); g=np.sin(np.pi*u)*(.5+.5*np.sin(u*20+q))
        if rr<40 or not(z*2<x0<W-z*2 and z*2<y0<H-z*2): continue
        x1,y1=int(x0),int(y0); t=np.arange(-2*z,2*z+1); sp_=np.exp(-(np.abs(t)[:,None]*np.abs(t)[None]/(z*1.1)+(np.abs(t)[:,None]+np.abs(t)[None])/(z*.8)))*g; w_=y[y1-2*z:y1+2*z+1,x1-2*z:x1+2*z+1]; h_=sp_[:w_.shape[0],:w_.shape[1],None]; w_+=(255-w_)*h_
    return Image.fromarray(y.clip(0,255).astype('u1'))
if PAGE: # frame: 1664 x 936 at (128, 22), corners round
    from PIL import ImageDraw
    fw,fh,fx_,fy=1664,936,128,22; M_=Image.new('L',(fw*2,fh*2),0); ImageDraw.Draw(M_).rounded_rectangle((0,0,fw*2-1,fh*2-1),68,fill=255); M_=M_.resize((fw,fh),Image.LANCZOS)
    def ground(k): # the colour of the world, darker to the edge
        c=np.array(k,'f4'); q=np.clip(1.12-.5*np.hypot((xx-W/2)/W,(yy-H*.45)/H)**1.3*1.6,.3,1.2); im=Image.fromarray((c*q[...,None]).clip(0,255).astype('u1')); sh=Image.new('L',(W,H),0); sh.paste(M_,(fx_,fy+14)); sh=sh.filter(ImageFilter.GaussianBlur(24)).point(lambda v:int(v*.5)); im.paste((6,8,28),(0,0),sh); return im
    GR={k:ground(k) for k in {c[3].get('col',PAGE) for c in clips}}
def page(n,im,ci,i):
    X=clips[ci][2]; k=clips[ci][3].get('col',PAGE); g=GR[k]
    if ci and i<X+10: k0=clips[ci-1][3].get('col',PAGE); u=(i+1)/(X+11); g=Image.blend(GR[k0],g,u*u*(3-2*u)) if k0!=k else g
    g=g.copy(); g.paste(im.resize((fw,fh),Image.LANCZOS),(fx_,fy),M_)
    for a,b,ws in T:
        if a<=n<b:
            for q,(w_,x,y) in enumerate(ws):
                u=clamp((n-a-q*2+1)/7)*clamp((b-n)/6); z=.52
                if u<=0: continue
                w2=w_.resize((int(w_.width*z),int(w_.height*z)),Image.LANCZOS); g.paste(w2,(int(W/2+(x-W/2)*z),int(958+12*(1-u))),w2.getchannel('A').point(lambda v:int(v*u)))
    if n>=title: f=e3((n-title+1)/16); g=Image.blend(g,Image.new('RGB',(W,H),(14,18,56)),.62*f); g.paste(CD,(0,int(-40*(1-f))),CD.getchannel('A').point(lambda v:int(v*f)))
    return g.tobytes()
def frame(n):
    ci=max(k for k in range(len(clips)) if st[k]<=n); i=n-st[ci]; im=shot(clips[ci],i); X=clips[ci][2]
    if i<X: c=clips[ci-1]; im=join(shot(c,c[1]+i),im,(i+1)/(X+1),clips[ci][3])
    if PAGE: return page(n,im,ci,i)
    for a,b,ws in T:
        if a<=n<b:
            for k,(g,x,y) in enumerate(ws):
                u=(n-a-k*4+1)/8
                if u<=0: continue
                z=.55+.45*back(u); f=min(1,u*2.5,(b-n)/5); q=g if u>=1 else g.resize((max(1,int(g.width*z)),max(1,int(g.height*z))),Image.LANCZOS)
                im.paste(q,(int(x+(g.width-q.width)/2),int(y+(g.height-q.height)/2)),q.getchannel('A').point(lambda v:int(v*f)))
    if n>=title: f=e3((n-title+1)/16); im.paste(CD,(0,int(-40*(1-f))),CD.getchannel('A').point(lambda v:int(v*f)))
    return im.tobytes()
# --- sound
rng=np.random.default_rng(11)
def band(n,lo,hi): X=np.fft.rfft(rng.standard_normal(n)); q=np.fft.rfftfreq(n,1/SR); X*=1/(1+(lo/np.maximum(q,1))**4)/(1+(q/hi)**4); x=np.fft.irfft(X,n); return x/x.std()
def audio():
    M=int(N/30*SR); g=np.zeros((M,2)); fx=np.zeros((M,2)); bed=np.zeros((M,2)); at=lambda n:int(n/30*SR)
    def put(b,x,t,gain,pan=0):
        i=int(t*SR); x=x[:M-i]; b[i:i+len(x)]+=np.stack([x*np.cos((pan+1)*np.pi/4),x*np.sin((pan+1)*np.pi/4)],1)*gain
    fs=sorted(glob.glob(TK+'sound-*.f32'),key=lambda p:int(p.split('-')[-1][:-4])); S=np.concatenate([np.fromfile(f,'<f4').reshape(-1,2) for f in fs])
    tempo=lambda e,s: e if abs(s-1)<.02 else np.frombuffer(sp.run(['ffmpeg','-v','error','-f','f32le','-ar','48000','-ac','2','-i','-','-af',','.join([f'atempo={max(.5,min(s,2))}']+([f'atempo={s/2}'] if s>2 else [])),'-f','f32le','-'],input=e.astype('<f4').tobytes(),capture_output=True,check=True).stdout,'<f4').reshape(-1,2)
    for ci,(c,s0) in enumerate(zip(clips,st)):
        out_=clips[ci+1][2] if ci+1<len(clips) else 0; lim=limit(c)+1; pts=[a for a,_ in c[3]['map']] if c[3].get('map') else [0,c[1]]; pts=sorted({p for p in pts if 0<=p<c[1]}|{0}); pts.append(c[1]+out_)
        for a,b in zip(pts,pts[1:]):
            lap=0 if b==pts[-1] else 6; ja,jb=src(c,a),min(lim,src(c,b+lap))
            if jb-ja<2: continue
            e=tempo(S[at(ja):at(jb)],max(.5,(jb-ja)/(b+lap-a)))[:at(s0+b+lap)-at(s0+a)].copy(); hi=min(len(e)//2,max(480,at(c[2] if a==0 else 6))); ho=min(len(e)//2,max(480,at(out_ if b==pts[-1] else lap)))
            e[:hi]*=np.sin(np.linspace(0,np.pi/2,hi))[:,None]; e[-ho:]*=np.cos(np.linspace(0,np.pi/2,ho))[:,None]; i=at(s0+a); e=e[:M-i]; g[i:i+len(e)]+=e*1.7
    # places: a bed each, that arrives 8 pictures before its picture
    k=0
    while k<len(clips):
        b=clips[k][3].get('bed'); m=k
        while m+1<len(clips) and clips[m+1][3].get('bed')==b: m+=1
        a0,b0=max(0,st[k]-8)/30,min(N,st[m+1]+4)/30; n=int((b0-a0)*SR); t=np.arange(n)/SR; en=np.minimum(1,t/.3)*np.minimum(1,(b0-a0-t)/.25).clip(0)
        if b=='river':
            x=band(n,350,1500)*(.6+.4*np.interp(t,np.arange(0,b0-a0+1,.09),rng.random(len(np.arange(0,b0-a0+1,.09))))); put(bed,x*en,a0,.030); put(bed,band(n,900,3200)*en,a0,.010,.5)
        elif b=='cave': put(bed,band(n,60,260)*en,a0,.030)
        elif b=='night':
            put(bed,band(n,150,500)*en,a0,.007)
            for q in np.arange(a0+.3,b0-.5,.62): tt=np.arange(int(.3*SR))/SR; put(bed,np.sin(2*np.pi*4300*tt)*(np.sin(2*np.pi*30*tt)>0)*np.sin(np.pi*tt/.3)**2,q,.009,.5)
        elif b=='winter': put(bed,band(n,250,900)*(.55+.45*np.sin(2*np.pi*t/5.3))*en,a0,.012)
        elif b=='hall': put(bed,band(n,120,500)*en,a0,.007)
        else:
            put(bed,band(n,200,700)*en,a0,.010)
            for q in np.arange(a0+.5,b0-.6,1.7): # a bird now and then
                for z in range(rng.integers(2,4)):
                    tt=np.arange(int(.09*SR))/SR; f0=rng.uniform(2700,3600); put(bed,np.sin(2*np.pi*(f0*tt+3800*tt**2*rng.choice([-1,1])))*np.sin(np.pi*tt/.09)**2,q+rng.random()*.5+z*.13,.018,rng.uniform(-.8,.8))
        if b=='cave' and J.get('drips'):
            for q in (a0+.7,a0+1.9,a0+2.8):
                for z in range(4): tt=np.arange(int(.12*SR))/SR; put(fx,np.sin(2*np.pi*(900*tt+2600*tt**2))*np.exp(-38*tt),q+z*.21,.10*.42**z,.6*(-1)**z)
        k=m+1
    done=set()
    # the pencil on paper: noise that follows how fast the tip moves
    for c,s0 in zip(clips,st):
        for i in range(c[1]):
            j=int(src(c,i))
            if not c[3].get('nopen') and any(a<j<=b for a,b in run) and L0[j-1]: v=np.hypot((L0[j][0]-L0[j-1][0])*W,(L0[j][1]-L0[j-1][1])*H); x=band(3200,1400,5200)*np.hanning(3200); put(fx,x,max(0,(s0+i)/30-.016),.075*min(1.6,v/45),L0[j][0]-.5)
        for m in J.get('magic',[]): # a drawing turns real: rising shimmer
            if c[0]<=m<src(c,c[1]) and m not in done:
                done.add(m)
                for z,p in enumerate((0,4,7,12,16,19,24)): tt=np.arange(int(1.1*SR))/SR; h=1046.5*2**(p/12); put(fx,(np.sin(2*np.pi*h*tt)+.3*np.sin(2*np.pi*2.76*h*tt)*np.exp(-9*tt))*np.exp(-5*tt)*np.minimum(1,tt/.003),(s0+next(i for i in range(c[1]) if src(c,i+1)>m))/30+z*.045,.045,-.6+.2*z)
    for m in J.get('thud',[]): # something heavy lands
        for c,s0 in zip(clips,st):
            if c[0]<=m<c[0]+c[1]: tt=np.arange(int(.9*SR))/SR; put(fx,np.sin(2*np.pi*(46*tt+5*(1-np.exp(-22*tt))))*np.exp(-5*tt)+.25*band(len(tt),60,500)*np.exp(-16*tt),(s0+m-c[0])/30,.55)
    mw=out.replace('.mp4','-m.wav')
    if J.get('scores'): # (world, from, drops): each world has its music, one melts into the next in a second
        mu=np.zeros((M,2)); L_=J['scores']
        for q,(ww,a,dr) in enumerate(L_):
            last=q+1==len(L_); b=N if last else L_[q+1][1]+30; n_=(b-a)/30; beat2.make(ww,mw,n_,[(d-a)/30 for d in dr],[],(title-a)/30 if last else n_+4)
            r=wave.open(mw); x=np.frombuffer(r.readframes(r.getnframes()),'<i2').reshape(-1,2)/32767; x=x[:M-at(a)].copy(); k=SR
            if q: x[:k]*=np.sin(np.linspace(0,np.pi/2,k))[:,None]
            if not last: x[at(b-30)-at(a):]*=np.cos(np.linspace(0,np.pi/2,len(x)-(at(b-30)-at(a))))[:,None]
            mu[at(a):at(a)+len(x)]+=x
    else:
      beat2.make(J['w'],mw,N/30,[d/30 for d in J['drops']],[(a/30,b/30) for a,b in J['breaks']],title/30,[(a/30,b/30) for a,b in J['stops']])
      r=wave.open(mw); mu=np.frombuffer(r.readframes(r.getnframes()),'<i2').reshape(-1,2)[:M]/32767*1.0; mu=np.pad(mu,((0,M-len(mu)),(0,0)))
    if J.get('soft'): # quiet parts: the same music as if from the next room; it opens again in half a second
        en=np.ones(M); t=np.arange(M)/SR
        for a,b in J['soft']: x=np.clip((t-a/30)/.9,0,1)*np.clip((b/30-t)/.55,0,1); en=np.minimum(en,1-x*x*(3-2*x))
        fq=np.fft.rfftfreq(M,1/SR); far=np.stack([np.fft.irfft(np.fft.rfft(mu[:,k])/(1+(fq/650)**4),M) for k in(0,1)],1)*J.get('far',.62); mu=mu*en[:,None]+far*(1-en)[:,None]
    # duck: up to 8 dB under game sound and effects, 50 ms in, 450 ms out
    q=480; key=np.sqrt(((g+fx)[:M//q*q]**2).mean(1).reshape(-1,q).mean(1)); wn=np.clip((20*np.log10(key+1e-6)+23)/12,0,1)*8; d=0; D=[]
    for v in wn: d+=(v-d)*(1-np.exp(-.01/(.05 if v>d else .45))); D.append(d)
    duck=np.interp(np.arange(M),np.arange(len(D))*q,D); y=mu*10**(-duck/20)[:,None]+g+fx+bed
    y[-int(.5*SR):]*=np.linspace(1,0,int(.5*SR))[:,None]
    db=lambda x,a,b:round(20*np.log10(np.sqrt((x[int(a*SR):int(b*SR)]**2).mean())+1e-9),1)
    print('duck: mean',np.mean(D).round(1),'most',max(D).round(1)); print('levels dB (score, game, effects, places) by part:')
    for a,b in zip([0]+J['drops'],J['drops']+[N]): print(' ',round(a/30,1),'-',round(b/30,1),[db(x,a/30,b/30) for x in(mu,g,fx,bed)])
    for a,b in J['stops']: print('  stop',a/30,b/30,'score',db(mu,a/30+.5,b/30-.03),'all',db(y,a/30+.5,b/30-.03),'then',db(y,b/30,b/30+1))
    x=out.replace('.mp4','-x.wav'); z=wave.open(x,'wb'); z.setnchannels(2); z.setsampwidth(2); z.setframerate(SR); z.writeframes((np.tanh(y*.9)*32000).astype('<i2').tobytes()); z.close(); return x
def main():
    for c in clips: assert 0<=c[0] and src(c,c[1])<=NF+1,(c[0],src(c,c[1]),NF)
    x=audio(); v=out.replace('.mp4','-v.mp4')
    if not os.environ.get('SOUND_ONLY'): # SOUND_ONLY=1 keeps the pictures of the last run
        p=sp.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r','30','-i','-','-c:v','libx264','-profile:v','high','-level','4.0','-crf','16','-maxrate','20M','-bufsize','25M','-preset','medium','-threads','4','-vf','scale=out_color_matrix=bt709:out_range=tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-pix_fmt','yuv420p',v],stdin=sp.PIPE)
        with Pool(int(sys.argv[3]) if len(sys.argv)>3 else 7) as pool:
            for b in pool.imap(frame,range(N),chunksize=4): p.stdin.write(b)
        p.stdin.close(); assert p.wait()==0
    # one steady gain, so the stop stays quiet; a limiter only catches peaks
    e=sp.run(['ffmpeg','-hide_banner','-i',x,'-af','ebur128','-f','null','-'],capture_output=True,text=True).stderr; I=float(e[e.rindex('I:')+2:].split()[0])
    for _ in range(2):
        gn=-14-I if _==0 else gn+(-14-I2); cmd=['-af',f'volume={gn}dB,alimiter=limit=0.76:attack=3:release=60:level=0']
        e=sp.run(['ffmpeg','-hide_banner','-i',x,*cmd[:1],cmd[1]+',ebur128','-f','null','-'],capture_output=True,text=True).stderr; I2=float(e[e.rindex('I:')+2:].split()[0])
    sp.run(['ffmpeg','-v','error','-y','-i',v,'-i',x,*cmd,'-c:v','copy','-c:a','aac','-b:a','256k','-ar','48000','-t',str(N/30),'-movflags','+faststart',out],check=True); print(out,N/30,'s gain',round(gn,1),'loudness before AAC',I2)
if __name__=='__main__': main()
