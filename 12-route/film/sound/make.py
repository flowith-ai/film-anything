# Everything we hear except the piano. Computed, no recordings. Times match film-plan.js.
import numpy as np
from scipy.signal import butter, sosfilt, sosfiltfilt, fftconvolve
from scipy.io import wavfile
R=48000; D=69.0; N=int(R*D); t=np.arange(N)/R; rng=np.random.default_rng(1916)
def K(pts): x,y=zip(*pts); return np.interp(t,x,y)
def white(): return rng.standard_normal(N).astype(np.float32)
def band(x,a,b,o=2): return sosfilt(butter(o,[a,b],'band',fs=R,output='sos'),x)
def low(x,a,o=2): return sosfilt(butter(o,a,'low',fs=R,output='sos'),x)
def high(x,a,o=2): return sosfilt(butter(o,a,'high',fs=R,output='sos'),x)
def slow(f,seed): r=np.random.default_rng(seed); n=int(D*f)+4; return np.interp(t*f,np.arange(n),r.random(n))
def nz(x): return x/np.percentile(np.abs(x),99.7)
def pan(x,p): a=(p+1)*np.pi/4; return np.stack([x*np.cos(a),x*np.sin(a)])*1.2
out=np.zeros((2,N))
# swell: two sides of the boat, each wave a slow breath of water, with paper moving in it
for side,(sd,ph) in enumerate([(3,0.0),(4,2.1)]):
    per=4.6; env=(0.5+0.5*np.sin(2*np.pi*t/per+ph+1.3*slow(.2,sd)))**2.2
    water=nz(low(band(white(),90,1500,1),900,1))*(0.25+env)
    hiss=nz(band(white(),1800,6500,1))*env**2*0.35
    lvl=K([(0,.5),(6,.42),(10,.16),(10.5,.34),(17,.36),(18.3,.8),(20,.4),(23.4,.34),(23.6,.42),(29.5,.42),(30.5,.26),(36.3,.22),(36.5,.3),(40,.34),(45.8,.22),(46.2,.06),(47.1,.1),(48.6,.0),(48.7,.05),(52,.2),(58,.24),(59.5,.14),(63,.02),(69,0)])
    out[side]+= (water*.5+hiss*.5)*lvl
# paper: creases that snap as the sheet bends. many tiny clicks, each a short burst of bright noise
click=np.zeros(N); dens=K([(0,60),(6,90),(8,150),(10,40),(18,120),(20,60),(23.5,50),(30,30),(36.5,30),(41,160),(45.8,260),(46.2,12),(47.2,500),(48.5,900),(48.6,6),(56,26),(59.5,50),(62,90),(63.5,14),(66,2),(69,0)])
c=0.0
while c<D-.05:
    i=int(c*R); L=int(rng.uniform(.0015,.012)*R); a=rng.pareto(2.2)*.12; a=min(a,1.2); click[i:i+L]+=rng.standard_normal(min(L,N-i))*np.exp(-np.arange(min(L,N-i))/(L*.3))*a; c+=rng.exponential(1/max(1.,dens[i]))
cr=band(click,900,7500,1); out+=np.stack([cr,np.roll(cr,310)])*K([(0,.45),(44,.6),(47.2,1.1),(48.6,.4),(69,.4)])*.5
# wind
for side,sd in enumerate([11,12]):
    w=white(); g=slow(.55,sd)*.6+slow(1.7,sd+5)*.4; w1=nz(band(w,180,520,2)); w2=nz(band(w,480,900,3)); w3=nz(band(w,1000,1500,4))
    storm=K([(0,.34),(5,.4),(9.8,.55),(10.5,.3),(14.4,.3),(16,.16),(17.6,.5),(18.5,.85),(20,.4),(23.4,.25),(23.6,.8),(28,.85),(29.5,.5),(31.5,.12),(36.3,.1),(36.5,.5),(40,.6),(45.6,1.0),(46.1,.12),(47.1,.2),(48.2,1.0),(48.6,.0),(50,.1),(54,.26),(57,.14),(60,.1),(62.5,.0),(69,0)])
    out[side]+=(w1*(.35+g*.6)*(1.1-g*.4)+w2*g**2*.8*storm+w3*g**3*.6*storm**2)*storm*.34
# the wave: weight under everything, rising, gone, then all of it at once
r=nz(low(white(),70,3))*1.0+np.sin(2*np.pi*np.cumsum(K([(0,30),(40,30),(46,44),(69,30)]))/R)*.5
out+=r*K([(0,0),(37.5,0),(41,.12),(45.8,.62),(46.15,.0),(47.1,.05),(48.1,.95),(48.6,.0),(69,0)])*.55
ro=nz(band(white(),95,420,1)); out+=np.stack([ro,np.roll(ro,1500)])*K([(0,0),(39.5,0),(43,.14),(45.9,.42),(46.15,0),(47.0,.05),(48.1,1.0),(48.6,0),(69,0)])*(.8+.4*slow(3.1,77))
h=nz(band(white(),60,9000,1)); e=np.where(t<48.15,np.clip((t-47.05)/1.1,0,1)**2.6,np.clip((48.62-t)/.05,0,1)); out+=np.stack([h,np.roll(h,777)])*e*(t<48.62)*1.5
# a false note: it starts as the next sun, then sinks a semitone and more, and goes under
f=K([(0,739.99),(39.6,739.99),(42.5,698.46),(46,622.25),(69,600)]); ph=2*np.pi*np.cumsum(f)/R; fn=sum(a*np.sin(k*ph+.3*k) for k,a in ((1,1),(2,.4),(3,.12),(.5,.35)))*np.where(t<37.3,0,1)*np.clip((t-37.3)/.015,0,1)*K([(0,0),(37.3,.5),(38,.28),(40.5,.2),(45.9,.16),(46.1,0),(69,0)])*(1+.12*np.sin(2*np.pi*(3+2*np.clip((t-40)/6,0,1))*t)); out+=pan(fn,.1)*.3
# ice: small bright cracks, thicker and thicker, and the hull complaining
def ping(at,f,d,a,p):
    i=int(at*R); n=min(N-i,int(d*6*R)); x=np.arange(n)/R; out[:,i:i+n]+=pan(np.sin(2*np.pi*f*x*(1+.02*np.exp(-x*90)))*np.exp(-x/d)*a+rng.standard_normal(n)*np.exp(-x*900)*a*.6,p)
c=23.7
while c<29.5: ping(c,rng.uniform(1700,5200),rng.uniform(.008,.05),.05+.16*rng.random()**3,rng.uniform(-.8,.8)); c+=rng.exponential(.5-.36*(c-23.7)/5.8)
def creak(at,d,f0,a,p):
    n=int(d*R); i=int(at*R); x=np.arange(n)/n; fr=f0*(1+.5*np.sin(np.pi*x)+.06*np.cumsum(rng.standard_normal(n))/np.sqrt(n)); rate=18+34*np.sin(np.pi*x); pul=np.maximum(0,np.sin(2*np.pi*np.cumsum(rate)/R))**8; tone=sum(np.sin(2*np.pi*k*np.cumsum(fr)/R)/k for k in (1,2,3,4,5)); y=tone*(.25+pul)*np.sin(np.pi*x)**1.2*a; m=min(n,N-i); out[:,i:i+m]+=pan(band(y,220,2600,1)[:m],p)
for at,d,f0,a,p in [(0.5,.8,210,.2,-.2),(2.7,1.0,170,.17,.1),(5.0,.7,240,.1,0),(12.2,.7,220,.05,-.4),(16.4,.8,190,.06,-.1),(18.2,.7,260,.14,-.1),(19.1,.9,180,.13,-.1),(24.4,1.1,150,.2,-.1),(26.6,1.3,125,.24,0),(28.7,.9,140,.2,.1),(31.4,.9,200,.08,-.3),(34.2,1.0,175,.08,-.3),(38.4,1.0,160,.12,0),(42.6,1.2,130,.1,0),(46.35,.9,118,.2,0),(54.7,1.0,185,.12,-.4),(56.6,.9,205,.09,-.2),(59.0,1.1,170,.1,-.2)]: creak(at,d,f0,a*.75,p)
# canvas
for at in (1.2,3.4,4.6,17.8,18.4,18.9,19.5,24.1,25.3,27.2,40.8,42.1,43.2,44.4): 
    i=int(at*R); n=int(.16*R); x=np.arange(n)/R; y=low(rng.standard_normal(n),420)*np.exp(-x*26)*np.clip(x/.006,0,1)*2.2; out[:,i:i+n]+=pan(y,-.1)*.22
# pencil: strokes about eight a second, on toothed paper
def pencil(a,b,vol,p0=0.,p1=0.,rate=8.,bright=1.):
    i,j=int(a*R),int(b*R); n=j-i; x=np.arange(n)/R; s=np.zeros(n); c=0.
    while c<b-a: L=rng.uniform(.5,1.15)/rate; k,m=int(c*R),min(n,int((c+L)*R)); u=np.linspace(0,1,max(2,m-k)); s[k:m]=(np.sin(np.pi*u)**.6*rng.uniform(.45,1))[:m-k]; c+=L+(rng.uniform(.05,.16) if rng.random()<.2 else .012)
    w=rng.standard_normal(n); y=nz(band(w,1500*bright,6200,1))*.7+nz(band(w,420,1100,1))*.35; y*=s*np.clip(x/.02,0,1)*np.clip((b-a-x)/.04,0,1); P=np.linspace(p0,p1,n); out[:,i:j]+=np.stack([y*np.cos((P+1)*np.pi/4),y*np.sin((P+1)*np.pi/4)])*vol
for a,b,v,p,q in [(.4,2.3,.2,-.5,.2),(7.1,8.7,.27,-.3,.4),(8.7,9.7,.22,.6,.6),(10.8,13.0,.2,-.5,.4),(15.2,16.1,.19,0,.4),(17.6,18.8,.24,-.4,.2),(24.6,25.8,.22,-.5,0),(30.6,32.1,.17,-.1,.5),(32.2,33.7,.17,-.1,.5),(37.2,38.9,.17,-.6,.2),(43,43.8,.24,-.6,-.1),(43.8,44.5,.26,-.6,-.1),(44.5,45.3,.28,-.6,-.1),(50.7,51.8,.2,0,.4),(51.8,52.9,.2,0,.4),(55.5,56.7,.18,-.1,.4),(58.6,59.3,.19,-.5,-.1),(62.9,63.5,.22,-.2,0),(63.7,64.6,.22,-.2,.2)]: pencil(a,b,v,p,q)
pencil(49.2,49.9,.2,0,0,5); pencil(50.2,52.6,.1,-.1,.1,2.2,.8); pencil(52.7,53.6,.34,0,.1,3.2,.9)   # the line runs on; the ring round the mountain
for a,b in ((14.9,15.5),(21.9,22.4),(30.0,30.5)): pencil(a,b,.16,0,0,6)
# a small room for all of it
ir=np.exp(-np.arange(int(1.6*R))/(R*.34)); wet=[fftconvolve(out[k],high(low(rng.standard_normal(len(ir))*ir,4200),180))[:N] for k in (0,1)]; wet=np.array(wet); wet/=np.abs(wet).max()/np.abs(out).max(); mix=out*.9+wet*.2
mix*=K([(0,.0),(.03,1),(67.3,1),(69,0)]); mix/=np.abs(mix).max()/.89; wavfile.write('sound/world.wav',R,(mix.T*32767).astype(np.int16)); print('world',np.abs(out).max())
