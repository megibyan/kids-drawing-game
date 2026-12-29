# beat2.py : the score, 120 beats a minute (one beat = 15 pictures). make(world, out, END, drops, breaks, title, stops), all in seconds
import re, numpy as np, wave
import os
KIT=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'score.py')).read()
def make(w,out,END,drops,breaks,title,stops=()):
    SR=48000;N=int(SR*END);rng=np.random.default_rng(7)
    g=dict(np=np,SR=SR,N=N,rng=rng,dry=np.zeros((N,2)),wet=np.zeros((N,2)),f=lambda m:440*2**((m-69)/12),T=lambda d:np.arange(int(d*SR))/SR); exec(KIT,g)
    put,bell,pluck,marimba,flute,strings,noise,shake,sweep,cym,T,f=[g[k] for k in 'put bell pluck marimba flute strings noise shake sweep cym T f'.split()]
    B=.5
    def kick(t,a): x=T(.32); put(np.sin(2*np.pi*(48*x+9*(1-np.exp(-32*x))))*np.exp(-9*x)+.12*noise(.32,2000,7000)*np.exp(-130*x),t,0,a,.04)
    def clap(t,a): x=T(.25); e=sum(np.exp(-90*np.clip(x-d,0,9))*(x>=d) for d in(0,.011,.022))*.4+np.exp(-20*x)*.6; put(noise(.25,900,7500)*e,t,.05,a,.35)
    def tom(t,a,h): x=T(.6); put(np.sin(2*np.pi*(h*x+5*(1-np.exp(-20*x))))*np.exp(-7*x),t,(h-110)/120,a,.3)
    def bass(t,m,d,a): x=T(d); h=f(m); put(np.tanh(1.6*(np.sin(2*np.pi*h*x)+.45*np.sin(4*np.pi*h*x)+.2*np.sin(6*np.pi*h*x)))*np.minimum(1,x/.006)*np.clip((d-x)/.04,0,1)*np.exp(-1.6*x),t,0,a,.02)
    def sleigh(t,a): x=T(.16); put(sum(np.sin(2*np.pi*q*x+q) for q in(5210,6330,7480,8890))*np.exp(-28*x)*.3,t,-.3,a,.3)
    # root, chords (one a bar), hook: (eighth in two bars, degree, length in eighths)
    S={'xmas':(62,[(0,4,7),(5,9,12),(-3,0,4),(7,11,14)],[(0,12,2),(2,16,1),(3,19,2),(5,16,1),(6,17,2),(8,21,2),(10,19,1),(11,16,2),(13,14,1),(14,16,2)],bell),
       'garden':(65,[(0,4,7),(-3,0,4),(5,9,12),(7,11,14)],[(0,7,1),(1,9,1),(2,12,2),(4,9,1),(5,12,1),(6,14,2),(8,16,3),(11,14,1),(12,12,2),(14,9,2)],flute),
       'wild':(60,[(0,4,7),(-2,2,5),(5,9,12),(0,4,7)],[(0,12,1),(1,12,1),(3,15,1),(4,16,2),(6,12,1),(7,10,1),(8,7,1),(9,10,1),(11,12,2),(13,10,1),(14,12,2)],marimba),
       'dress':(64,[(0,4,7),(-3,0,4),(5,9,12),(7,11,14)],[(0,16,1),(1,16,1),(2,19,2),(4,16,1),(5,14,1),(6,12,2),(8,14,1),(9,16,1),(10,21,3),(13,19,1),(14,16,2)],lambda m:pluck(m,1.1))}[w]
    R,CH,HOOK,lead=S; d0=drops[0]; quiet=lambda t:t<d0-.01 or any(a-.01<=t<b-.01 for a,b in breaks)
    first=d0%2 # bars are counted from the first drop
    nb=int((title-first)/2)+2
    for k in range(-1,nb):
        t0=first+2*k; c=CH[(k-int((d0-first)/2))%4]
        for e in range(8):
            t=t0+e*B/2
            if t<0 or t>=title-.01: continue
            q=quiet(t); up=t>=drops[-1]
            put(pluck(R+[c[0],c[1],c[2],c[1]+12,c[2],c[1],c[2],c[0]+12][e],.7),t,.45*np.sin(e*1.7),.10 if q else .075,.45)
            if q:
                if e%4==0: bass(t,R-24+c[0],.7,.12)
                if e%2==0: shake(t,.35)
                continue
            if e%2==0: kick(t,.62)
            if e in(2,6): clap(t,.17)
            shake(t,.9 if e%2 else .5)
            if w=='xmas': sleigh(t,.10 if e%2==0 else .06)
            if w=='wild' and e in(3,5,7): tom(t,.24,{3:98,5:130,7:82}[e])
            bass(t,R-24+c[0]+(12 if e in(3,7) else 0),.22,.26)
            if e in(0,3,6): 
                for m in c: put(strings(R+m,.28,.01,.16,7),t,(m-6)/16,.05 if w!='dress' else .065,.25)
        if t0>=0 and not quiet(t0) and t0<title:
            for m in(-12,)+c: put(strings(R+m,min(2,title-t0),.15,.4,5),t0,m/22,.03,.5)
    t0=d0
    while t0<title-.1: # the tune, two bars at a time, from the first drop on
        for e,m,l in HOOK:
            t=t0+e*B/2
            if t>=title-.05 or quiet(t): continue
            y=lead(R+m) if lead is not flute else flute(R+m,l*B/2*.85); put(y,t,-.12,.2 if lead is not flute else .15,.45)
            if t>=drops[-1]: put(bell(R+m+12,1.2),t,.3,.06,.6)
        t0+=4
    for d in drops: cym(d,.13,2.4); (None if any(a<d<=b+.01 for a,b in stops) else sweep(max(0,d-1.0),min(1.0,d),.16)); [put(bell(R+24+m,1.4),d+i*.045,-.4+.2*i,.07,.7) for i,m in enumerate((0,4,7,12,16))]
    # the name
    cym(title,.16,3); kick(title,.7); bass(title,R-24,1.6,.3)
    for m in(-12,0,4,7,12): put(strings(R+m,max(.6,END-title-1.4),.05,1.2,6),title,m/20,.06,.6)
    for i,m in enumerate((12,16,19,24,28,31)): put(bell(R+m,2.6),title+i*.125,-.3+.12*i,.13,.6)
    for a,b in stops:
        e=np.ones(N); i,j=int(a*SR),int(b*SR); h=int(.03*SR); e[i:j]=0; e[i:i+h]=np.linspace(1,0,h); g['dry']*=e[:,None]; g['wet']*=e[:,None]
    wet,dry=g['wet'],g['dry']; n=int(SR*1.8);ir=rng.standard_normal((n,2))*np.exp(-np.arange(n)/SR*4)[:,None];ir[:int(.01*SR)]=0;L=2**22
    W=np.stack([np.fft.irfft(np.fft.rfft(wet[:,c],L)*np.fft.rfft(ir[:,c],L),L)[:N] for c in(0,1)],1);W*=.75*np.sqrt((wet**2).mean())/np.sqrt((W**2).mean())
    y=np.tanh((dry+W)*1.15);y[-int(.6*SR):]*=np.linspace(1,0,int(.6*SR))[:,None];y*=.8/np.abs(y).max()
    v=wave.open(out,'wb');v.setnchannels(2);v.setsampwidth(2);v.setframerate(SR);v.writeframes((y*32767).astype('<i2').tobytes());v.close()
