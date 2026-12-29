# several takes as one: pictures numbered on, sound in one piece, finger log joined. SAID=<folder>: <folder>/<take>/said.json says which sentence was spoken at which picture; the game's own recording is laid there
import json,os,glob,sys,struct,subprocess,numpy as np
VP=os.environ.get('VOICE'); SD=os.environ.get('SAID')
if VP: vb=open(VP,'rb').read(); f0=8+struct.unpack('<I',vb[4:8])[0]; vi=json.loads(vb[8:f0])
def voice(t): a,n=vi[t]; return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','-','-f','f32le','-ar','48000','-ac','2','-'],input=vb[f0+a:f0+a+n],capture_output=True,check=True).stdout,'<f4').reshape(-1,2)
src,dst=sys.argv[1:3]; os.makedirs(dst,exist_ok=True); n=0; R=[]; M=[]; X=[]; at={}; L=[]
for w in sys.argv[3:]:
    d=f'{src}/{w}'; j=json.load(open(d+'/shot.json')); at[w]=n
    # SWAY=take:at:span  the pictures before <at> run back and forth once, so a spoken question has time to end
    o=list(range(j['frames'])); ins=0
    if os.environ.get('SWAY','').startswith(w+':'):
        a_,z=map(int,os.environ['SWAY'].split(':')[1:]); assert not any(j['log'][a_-z-1:a_+1]),'finger on the glass'
        o=o[:a_+1]+list(range(a_-1,a_-z-1,-1))+list(range(a_-z+1,a_+1))+o[a_+1:]; ins=2*z
    shift=lambda q:q+ins if ins and q>a_ else q
    for i,src_ in enumerate(o):
        q=f'{dst}/{n+i:04d}.jpg'
        if os.path.lexists(q): os.remove(q)
        os.symlink(f'{d}/{src_:04d}.jpg',q)
    x=np.concatenate([np.fromfile(f,'<f4').reshape(-1,2) for f in sorted(glob.glob(d+'/sound-*.f32'),key=lambda p:int(p.split('-')[-1][:-4]))]); k=j['frames']*1600; x=np.pad(x[:k],((0,max(0,k-len(x))),(0,0)))
    if ins:
        c=(a_+1)*1600; print('sound where the time is added: %.4f'%abs(x[c-1600:c]).max()); x=np.concatenate([x[:c],np.zeros((ins*1600,2),x.dtype),x[c:]]); k=len(x)
        c0=0; R2=[]
        for a,b in j['ranges']: m=round((b-a)*30/1000); R2.append([a,b+ins*1000/30] if c0<=a_<c0+m else [a,b]); c0+=m
        j['ranges']=R2; j['log']=j['log'][:a_+1]+[None]*ins+j['log'][a_+1:]; j['marks']=[[a,shift(b)] for a,b in j['marks']]; j['frames']+=ins
    X.append(x)
    if SD and os.path.exists(f'{SD}/{w}/said.json'):
        Y=[(shift(q),t) for q,t in json.load(open(f'{SD}/{w}/said.json'))]
        for (q,t),nx in zip(Y,[q for q,_ in Y[1:]]+[j['frames']]):
            v=voice(t); i=int(q/30*48000); f=len(v); v=v[:min(int(nx/30*48000),k)-i]; print('CUT OFF' if len(v)<f else 'whole',end=' ') # the next sentence stops this one, as in the game
            X[-1][i:i+len(v)]+=v; print(w,round(q),t,'%.2f s peak %.2f'%(len(v)/48000,abs(v).max()))
    assert len(j['log'])==j['frames'],(w,len(j['log']),j['frames'])
    R+=j['ranges']; L+=j['log']; M+=[[w+'-'+a,b+n] for a,b in j['marks']]; n+=j['frames']
np.concatenate(X).astype('<f4').tofile(dst+'/sound-0.f32'); json.dump(dict(frames=n,ranges=R,log=L,marks=M),open(dst+'/shot.json','w')); print(n,at)
