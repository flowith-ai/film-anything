"""The short's score and spot effects. python3 music.py; see PROJECT.md for the CLI."""
from pathlib import Path
import json, numpy as np
from scipy import signal
from scipy.io.wavfile import write
folder=Path(__file__).parent
rate=48000
rng=np.random.default_rng(733)
times=np.arange(39*rate)/rate
bus=np.zeros((len(times),2))
pi2=np.pi*2

def st(a,b,z):
 p=np.clip((z-a)/(b-a),0,1);return (3-2*p)*p*p
def sigt(d):return times[:round(d*rate)]
def noise(n,l,h):
 x=signal.sosfilt(signal.butter(3,(l,h),fs=rate,btype='bandpass',output='sos'),rng.normal(size=n));return x/np.std(x)
def put(x,y,pan=0):
 a=round(x*rate);b=min(a+len(y),len(bus));bus[a:b]+=np.outer(y[:b-a],np.sqrt([1-pan,1+pan]))
def clack(at,amp=.078,pan=0,speed=1):
 t=sigt(.26);z=t*speed
 a=(noise(len(t),300,5200)*.7+sum(np.sin(z*k*pi2)*.38 for k in [711,1204,1410,2090]))*np.exp(-z*139)
 a+=np.sin(z*193*pi2)*np.exp(-z*48)*.76
 put(at,(1-np.exp(-z*4500))*amp*a,pan)
 if amp>.11:put(at+.048,sig(.26,431,3000,47)*amp*.34,pan-.05)
def sig(d,lo,hi,s):
 t=sigt(d);return np.exp(-t*s)*noise(len(t),lo,hi)*st(0,.002,t)
def paper(at,d,amp):
 t=sigt(d);n=len(t);x=st(0,d*.6,t)*st(d,.65*d,t)*(.65+abs(noise(n,21,65))*.44)*noise(n,430,5700)*amp;put(at,x,-.16);put(at+.026,x*.37,.46)
 for i in np.arange(d*.32,d,.033):clack(at+i,.034,-.32+i*.4,rng.uniform(.7,1.3))
# Film transport: flutter and gently coloured airflow, interrupted at zero.
for p in [-.88,.88]:
 put(0,(noise(len(times),70,475)*.0032+noise(len(times),920,7500)*.0014)*(1-st(25.8,27.5,times)),p)
for t in [0,.215,.43,4.55,8,9,14,17.6,17.72,17.84,21,22.24,25.5,26.83,27.04]:clack(t,.133 if t not in [8,9,14,26.83] else .24,-.23 if t<8 else .23,.76 if t==26.83 else 1.12)
for k in range(5):clack(9+k,.123,-.3,1.7)
for k in range(25):
 u=k/25
 for _ in range(14):u=np.clip(u-(3.6*u+21.4*(3-2*u)*u*u-k)/(3.6+21.4*6*u*(1-u)),0,1)
 clack(14+3.6*u,.073,-.31,1.29+.25*u)
for t in [3.74,7.46,17.31,20.7,25.2]:paper(t,.52 if t<8 else .34,.036 if t<8 else .021)
clack(5.42,.32,-.19,.64);put(5.425,sig(.45,75,139,25)*.14,-.2)
# Pencil scrape as the mark curls round 99.
t=sigt(.7);put(18.28,noise(len(t),900,4400)*(.013+.011*np.sin(t*28))*st(0,.09,t)*st(.7,.45,t),.51)
# The engine opens on the chest note D2. Give the archival radio its own space.
t=sigt(9);n=len(t);burst=(1-np.exp(-110*t))*np.exp(-1.96*t)
put(30, np.sin(pi2*(36.71*t+3*(1-np.exp(-17*t))))*burst*.195)
for p in [-.88,.88]:
 v=noise(n,32,142)*.62+noise(n,143,285)*.29+noise(n,250,1300)*.135+noise(n,1200,4500)*.05
 env=st(0,.1,t)*(.32+.68*st(1.5,2.45,t))*(.86+.14*np.sin(t*15))*st(8.3,3.44,t)
 put(30,np.tanh(v*1.35)*(.085*env+.079*burst),p)
# Echoes, short and low, like a dry panel inside a small cabin.
for i in [.039,.081,.117]:
 k=int(i*rate);bus[k:]+=bus[:-k,::-1]*.077
bus*=st(39,38,times)[:,None]
write(folder/'sound/foley.wav',rate,(np.clip(bus,-.97,.97)*32767).astype('int16'))
