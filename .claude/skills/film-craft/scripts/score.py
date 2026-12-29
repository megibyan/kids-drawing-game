# score.py : the instruments, made here from nothing. beat2.py runs this text with np, SR, N, rng, dry, wet, f, T
def put(x,t,pan=0,g=1,rv=.35):
    i=int(t*SR)
    if i>=N or i<0: return
    x=x[:N-i]; s=np.stack([x*np.cos((pan+1)*np.pi/4),x*np.sin((pan+1)*np.pi/4)],1)*g; dry[i:i+len(x)]+=s; wet[i:i+len(x)]+=s*rv
def bell(m,d=2.4): t=T(d);h=f(m);return (np.sin(2*np.pi*h*t)*np.exp(-2.2*t)+.45*np.sin(4*np.pi*h*t)*np.exp(-4*t)+.25*np.sin(2*np.pi*h*4.02*t)*np.exp(-9*t))*np.minimum(1,t/.002)
def pluck(m,d=.8): t=T(d);h=f(m);return sum(np.sin(2*np.pi*h*k*t+.3*k)*np.exp(-(5+2.4*k)*t)/k**1.25 for k in range(1,9))*np.minimum(1,t/.003)
def marimba(m,d=1.2): t=T(d);h=f(m);return (np.sin(2*np.pi*h*t)*np.exp(-5.5*t)+.35*np.sin(2*np.pi*h*3.93*t)*np.exp(-16*t)+.1*np.sin(2*np.pi*h*9.2*t)*np.exp(-40*t))*np.minimum(1,t/.0015)*1.25
def flute(m,d=.6):
    d=d+.25;t=T(d);h=f(m);p=2*np.pi*np.cumsum(h*(1+.005*np.sin(2*np.pi*5.2*t)*np.minimum(1,t/.35)))/SR;e=np.minimum(1,t/.05)*np.clip((d-t)/.2,0,1)
    n=rng.standard_normal(len(t));n=np.convolve(n,np.ones(6)/6,'same');return (np.sin(p)+.28*np.sin(2*p)+.12*np.sin(3*p)+.05*n)*e*.8
def strings(m,d,a=.5,r=.8,br=5):
    t=T(d+r);h=f(m);x=0
    for c in(-7,-2,3,8):
        p=2*np.pi*np.cumsum(h*2**(c/1200)*(1+.0022*np.sin(2*np.pi*(5+.1*c)*t+c)))/SR+rng.random()*6
        for k in range(1,br+3):
            if h*k<9000:x=x+np.sin(k*p)/k**(1+4/br)
    return x*(np.minimum(1,t/a)*np.clip((d+r-t)/r,0,1))**1.3/4
def noise(d,lo,hi):
    n=int(d*SR);X=np.fft.rfft(rng.standard_normal(n));q=np.fft.rfftfreq(n,1/SR);X*=(q>lo)&(q<hi);x=np.fft.irfft(X,n);return x/np.abs(x).max()
def drum(t0,g,h=62): t=T(1.5);put(np.sin(2*np.pi*(h*t+14*(1-np.exp(-18*t))/18))*np.exp(-3.2*t)+.25*noise(1.5,40,900)*np.exp(-22*t),t0,0,g,.4)
def cym(t0,g,d=3): t=T(d);put(noise(d,3000,15000)*np.exp(-1.5*t)*np.minimum(1,t/.004),t0,0,g,.4)
def shake(t0,g,lo=5200): t=T(.2);put(noise(.2,lo,13000)*np.exp(-24*t),t0,.25,g*.09,.2)
def sweep(t0,d,g,down=False): t=T(d);u=t/d;u=1-u if down else u;put(noise(d,500,9000)*u**2.4*np.minimum(1,(d-t)/.02)*np.minimum(1,t/.02),t0,0,g,.3)
