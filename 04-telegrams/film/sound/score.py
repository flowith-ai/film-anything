"""Original score: struck wires, bowed undertone, sea and keyed receiver."""
import numpy as np
from scipy import signal
from scipy.io import wavfile
from pathlib import Path
S=48000
root=Path(__file__).parent
rng=np.random.default_rng(19120414)
N=57*S; out=np.zeros((N,2)); T=np.arange(N)/S; tau=2*np.pi
sin=np.sin;exp=np.exp;cos=np.cos
def time(d):return np.arange(round(S*d))/S
def noise(n,a,b):
    x=signal.sosfilt(signal.butter(2,[a,b],btype='bandpass',fs=S,output='sos'),rng.standard_normal(n));return x/np.std(x)
def add(y,t,pan=0):
    a=round(t*S);n=min(N-a,len(y));out[a:a+n]+=y[:n,None]*np.sqrt([1-pan,1+pan])
def ramp(x,a,b):return np.clip((x-a)/(b-a),0,1)
# Sea: a broad, slow surge and a narrower wind. Clean opening for bridge call.
for i,p in enumerate([-.85,.85]):
    breath=.58+.2*sin(1.25*T+i)+.14*sin(.47*T)+.1*sin(2.2*T+i)
    add((noise(N,50,235)*.019+noise(N,250,1900)*.009+noise(N,3800,8500)*.003)*breath*(1+ramp(T,24,45)),0,p)
    add(noise(N,35,90)*.012*(1+.32*sin(3*T+i)),0,p)
# modal piano; the treble decays much sooner than the fundamental
def piano(at,midi,amp=.08,d=6,p=0):
    x=time(d);f=440*2**((midi-69)/12);y=0
    for k,a in enumerate([1,.36,.27,.08,.053,.019,.012],1):
        ph=tau*f*k*(1+.00013*k*k)*x
        y+=a*(sin(ph)+.46*sin(ph*1.002))*exp(-x*(.66+.22*k))
    add(amp*(y*ramp(x,0,.009)+.13*noise(len(x),280,1250)*exp(-x*35))*ramp(x,d,d-.55),at,p)
for k,(t,m,v) in enumerate([(0,50,1),(.64,69,.58),(2.5,64,.66),(4.98,46,.9),(5.6,65,.55),(7.5,62,.64),(9.99,43,1),(10.6,62,.65),(12.5,57,.62),(15,45,1),(16.25,58,.68),(17.49,57,.6),(20,38,.82),(24,38,1.2),(24.6,57,.68),(26.5,64,.72),(29,62,.48),(31,46,1),(31.61,65,.61),(33.5,69,.58),(35,43,.89),(36.27,64,.65),(37.5,62,.5),(39,46,1),(39.62,57,.68),(41.52,53,.85),(44.97,38,1.15),(46.2,52,.82),(47.6,50,.74)]):piano(t,m,v*.078,p=.27*sin(k*3))
for t,m,d in [(0,38,10),(4,34,7),(9,31,7),(13.5,33,6.5),(19.6,26,5.3),(23.5,38,8),(24,45,8),(30.1,34,5.9),(34.4,31,6),(37.4,33,8),(39,34,6.9),(44.5,26,6),(45.5,38,5)]:
    x=time(d);f=440*2**((m-69)/12);s=tau*f*x+.04*sin(28*x);env=np.sin(np.pi*x/d)**.87
    for p in [-.5,.5]:add((sin(s*(1+.007*p))+.38*sin(2*s+.2)+.23*sin(3*s)+.07*sin(4*s)+.036*sin(7*s))*env*.033,t,p)
# Three close bell strikes, then a rubbing, descending hull resonance
for t in [20,20.39,20.78]:
    x=time(2.65);add(sum(sin(tau*f*x)*exp(-x*a) for f,a in [(604,2.1),(921,2.6),(1228,3),(1635,3.9),(2463,5.8)])*.033*ramp(x,0,.002),t,.28)
for t,d,amp in [(21.8,2.15,.095),(44.4,3.25,.072),(47.8,1.8,.046)]:
    x=time(d);y=noise(len(x),42,132)+.41*noise(len(x),320,1140);add((y*.42+sin(tau*(70*x-6*x*x))+.3*sin(tau*(149*x-4*x*x)))*amp*ramp(x,0,.23)*ramp(x,d,d-.9),t,-.17)
# A fragment of each message, in order. Virginian's observation is underscored by a signal breaking apart.
code=dict(zip('ABCDEFGHIJKLMNOPQRSTUVWXYZ','.- -... -.-. -.. . ..-. --. .... .. .--- -.- .-.. -- -. --- .--. --.- .-. ... - ..- ...- .-- -..- -.-- --..'.split()))
for i,(t,s) in enumerate(zip([0,5,10,15,20,24,31,35,39,45,50],['WISH','BERGS','ICE','BUSY','','CQD CQD','SPEED','WHAT','SINKING','FLOODED','TITANIC'])):
    u=t+.12;d=.069 if i==5 else .073 if i==10 else .065
    for l in s:
        if l==' ':u+=4*d;continue
        for mark in code[l]:
            w=d*(1 if mark=='.' else 3);x=time(w+.022);f=[644,587,587,698,0,698,523,622,698,698,698][i];p=[-.41,-.28,-.28,.28,0,.2,-.34,-.46,.2,.2,0][i]
            drift=max(0,(u-50)*.85);ph=tau*f*x+.035*sin(298*x)+drift*(1.55*sin(158*x)+2*sin(41*x));z=sin(ph)+.27*sin(ph*2)+.16*sin(ph*3)+(.09+.22*drift)*noise(len(x),475,2200)
            add(.043*z*ramp(x,0,.005)*ramp(x,w+.016,w)*(.88+.12*cos(396*x)),u,p)
            for a,v in [(u,1),(u+w,.62)]:
                xx=time(.038);add(.043*v*exp(-150*xx)*(noise(len(xx),520,4700)+sin(2150*xx)),a,p)
            u+=w+d
        u+=2*d
# A little space around the struck notes, then snap the circuit open at 52.35.
for i in range(2):
    ir=noise(66000,230,3400)*exp(-np.arange(66000)/11900);ir[:1300]=0;ir/=np.linalg.norm(ir)
    out[:,i]+=.16*signal.fftconvolve(out[:,i],ir)[:N]
out*=ramp(T,52.35,52.346)[:,None];out*=ramp(T,0,.012)[:,None]
for p in [-1,1]:add((.006*noise(N,80,480)+.001*noise(N,1200,2800))*ramp(T,52.2,52.36)*ramp(T,56.85,54.5),0,p)
out=np.tanh(out*2.6);wavfile.write(root/'mix.wav',S,(out*30000).astype('int16'))
