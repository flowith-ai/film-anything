"""First Night, original score. Run from film with the path of the samples folder as argv[1]."""
import numpy as np,soundfile as sf,sys,os,math
from scipy import signal
from pathlib import Path
os.chdir(Path(__file__).resolve().parent.parent)
base=Path(sys.argv[1] if len(sys.argv)>1 else '../samples')
R=np.random.default_rng(221040);fs=48000;seconds=25.6;N=int(fs*seconds);u=np.arange(N)/fs
mx=np.zeros((N,2));air=mx.copy();fx=mx.copy()
def band(x,cut,typ='low',s=2):return signal.sosfilt(signal.butter(s,cut,typ,fs=fs,output='sos'),x,axis=0)
def note(n):return 12*(int(n[-1])+1)+'C D EF G A B'.index(n[0])+(n.count('#')-n.count('b'))
def ega(x):return np.sin(np.pi*.5*np.clip(x,0,1))**2
def add(dst,arr,t,p=0):
 if arr.ndim==1:arr=np.array([arr,arr]).T
 i=int(t*fs); n=min(len(arr),N-i)
 if n<0:return
 dst[max(0,i):i+n]+=arr[max(0,-i):n]*np.sqrt([1-p,1+p])
files={}
for path in base.glob('*.wav'):
 k=path.stem;data,rate=sf.read(path);mono=data.mean(1) if data.ndim>1 else data;start=np.where(abs(mono)>.05*max(abs(mono)))[0][0];data=data[max(0,start-int(.009*rate)):]
 if data.ndim==1:data=np.array([data,data]).T
 files[k]=(rate,data*.7+.3*data.mean(axis=1,keepdims=True))
def sound(key,t,nn,vol=1,length=4,pan=0):
 f=note(nn);k=min([k for k in files if k.startswith(key)],key=lambda k:abs(f-note(k[1:])));sr,s=files[k];speed=sr/fs*2**((f-note(k[1:]))/12);newt=np.arange(min(length*fs,(len(s)-1)/speed))*speed
 j=newt.astype(int);a=(newt-j)[:,None];arr=(1-a)*s[j]+a*s[j+1];tm=np.arange(len(arr))/fs
 if key=='P':arr=band(arr,2480+.083*(f-47)**3);fade=.003
 if key=='C':arr=band(arr,1080);fade=1.12
 if key=='H':arr=band(arr,4250);fade=.003
 end=min(tm[-1]*.63,2 if key=='C' else 1.35)
 arr*=((ega(tm/fade)*ega((tm[-1]-tm)/end))[:,None]);arr*=vol*.068/(np.abs(arr[:143000]).mean()*.83+np.sqrt((arr[:35000]**2).mean())*.9+.0001)
 add(mx,arr,t,pan)
# A displaced three-note figure. Mark the sky knots with upper harmonics of harp.
def bar(key,notes,p,lev):
 for t,n,v,d in notes:sound(key,t,n,lev*v,d,p+R.uniform(-.105,.105))
bar('P',[(.10,'D3',.62,5),(.17,'A3',.38,4.8),(.40,'E4',.45,3.4),(1.14,'F#4',.53,4.8),(2.18,'A4',.83,4.5),(3.49,'E4',.52,4.2),(4.19,'D4',.57,4.1), (5.14,'B2',.46,4.4),(5.18,'F#3',.48,4.7),(5.52,'B3',.48,5),(6.41,'D4',.72,4.3),(7.48,'E4',.44,4.15),(8.55,'G2',.63,5.1),(8.58,'D3',.38,4.7),(9.07,'B3',.53,3.8),(10.08,'A4',.63,4.6),(11.36,'F#4',.37,4.8), (12.05,'A2',.56,4.1),(12.14,'E3',.47,4.8),(12.28,'D4',.33,4.7),(13.38,'C#4',.55,3.8),(14.27,'E4',.64,3.8),(15.12,'B3',.32,2.5),(15.73,'A3',.56,2.3), (18.32,'D3',.7,6.4),(18.38,'A3',.53,5.8),(18.51,'D4',.56,5.2),(19.26,'E4',.57,4.6),(20.62,'F#4',.76,4.6),(21.82,'E4',.45,3.7),(22.59,'D4',.5,3.08),(22.67,'A3',.33,3)],-.12,1)
bar('H',[(.43,'D5',.42,3.3), (2.31,'A5',.29,3.3),(3.4,'D5',.41,3.6),(4.21,'B4',.39,3.1),(5.65,'F#4',.36,3.6),(6.49,'B4',.5,4.1),(7.36,'D5',.52,4.2),(7.89,'F#5',.27,3.6),(8.58,'G5',.78,4.9),(9.24,'D5',.35,4.2),(10.10,'E5',.52,4.1),(11.41,'D5',.34,3.3),(12.05,'A5',.82,4.3),(13.35,'E5',.3,3.1),(14.22,'B4',.38,3),(15.13,'A4',.31,2.2),(15.66,'E5',.32,2.3), (18.44,'F#4',.33,4.6),(19.27,'A4',.36,3.9),(20.65,'D5',.56,4.5),(21.78,'A4',.3,3.62),(22.52,'E4',.28,2.8),(22.99,'D5',.22,2.5)],.22,.78)
for t,n,v,d in [(1.35,'D3',.155,5.1),(4.54,'B2',.18,5.7),(7.41,'G2',.25,5.8),(10.83,'A2',.20,6.5),(11.22,'E3',.12,6.5),(17.87,'D3',.14,6.5)]:sound('C',t,n,v,d,.07)
# The paper foley swells in sync with each wing; the lantern has a lower clay-like resonance.
def hiss(t,dur,f,w,amp,pan,mode=1):
 t0=np.arange(int(fs*dur))/fs; n=R.normal(size=len(t0));q=band(n,[f-w,f+w],'band');e=np.sin(np.pi*t0/dur)**(mode*2);add(fx,q*(amp/np.std(q))*e,t,pan)
def chime(t,f,v,pan,decay=2):
 tm=np.arange(0,6,1/fs);s=np.zeros_like(tm)
 for i,(mul,amp) in enumerate([(1,.71),(1.007,.38),(2.73,.19),(4.51,.18),(6.9,.08),(8.3,.02)]):s+=amp*np.sin(2*np.pi*f*mul*tm)*np.exp(-tm*(1+.69*i)/decay)
 add(fx,s*ega(tm/.009)*ega((6-tm)/.92)*v,t,pan)
chime(.07,220,.061,-.32,2.2)
for t,p in [(8.58,-.48),(12.02,.45),(20.62,0)]:
 chime(t,1174.66 if t<10 else 880,.019 if t<20 else .011,p,.86)
 hiss(t-.56,.88,2590,1810,.003,p,3)
for t in (.6,1.9,3.27,4.61,5.83,6.99,8.3,9.67,10.92,12.13,13.34,14.64,15.99,17.23,18.42,19.62):
 k=np.interp(t,[0,2,5,9,11,13,15,17,20],[.9,.64,.32,.33,.33,.67,.81,.43,.22]);p=np.interp(t,[0,2,7,11,13,16,20],[0,.5,-.48,.15,.42,-.5,0]);
 hiss(t-.27,.53,1100,940,.008*k,p,2);hiss(t-.13,.32,5290,3700,.0039*k,p,4);hiss(t-.22,.49,381,250,.0054*k,p)
for t in [5.39,13.57,16.16,17.28,19.26,20.94,22.88,24.73]:
 hiss(t,.87,614,411,.0036,.11);hiss(t+.12,.6,2465,1050,.0014,.17)
for i in range(2):
 n=R.normal(size=N);wind=band(n,[90,385],'band');high=band(n,[1100,4210],'band');
 air[:,i]+=(wind/np.std(wind)*.0032+high/np.std(high)*.00069)*(.66+.13*np.sin(u*1.31+i)+.16*np.cos(u*.45))
# Narrow the original sample images, then send to a softly damped stereo hall.
mus=mx*.81+.19*mx.mean(1,keepdims=True)
for i in range(2):
 v=np.arange(round(3.98*fs))/fs;impulse=band(R.normal(size=len(v)),5150)*np.exp(-v/.51)*ega((v-.018)/.04);impulse=impulse/np.linalg.norm(impulse)
 for d,p in [(0.021,.1),(.041,.078),(.076,.08)]:impulse[int((d+i*.003)*fs)]+=p
 room=signal.fftconvolve(mx[:,i]+fx[:,i]*.71,impulse)[:N];mus[:,i]+=room*.285
wave=mus+air+fx;wave=band(wave,49,'high');wave*=ega(u/.045)[:,None]*ega((seconds-u)/1.49)[:,None];wave=np.tanh(wave*1.82);wave*=.82/np.max(np.abs(wave));
sf.write('sound/first-night.wav',wave,fs,'PCM_24')
