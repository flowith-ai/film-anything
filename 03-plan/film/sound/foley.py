"""Body of a string, graphite, turned brass, and folding card. No samples.
python3 sound/foley.py. Durations in seconds. Fixed seed; PCM mix at 48 kHz."""
from pathlib import Path
import numpy as np, wave
F=48000; M=32*F; out=Path(__file__).parent; rng=np.random.default_rng(19)
S=np.zeros((2,M)); R=S.copy(); pi=np.pi; sin=np.sin; exp=np.exp

def time(d):return np.arange(int(d*F))/F
def put(b,t,x,pan=0):
 i=round(F*t);j=min(M-i,len(x));a=(1+pan)*pi/4;b[0,i:i+j]+=np.cos(a)*x[:j];b[1,i:i+j]+=np.sin(a)*x[:j]
def sound(d,lo,hi,tilt=0):
 n=int(d*F);f=np.fft.rfftfreq(n,1/F);z=np.fft.rfft(rng.standard_normal(n));x=np.fft.irfft(z*(1-np.exp(-(f/lo)**4))*np.exp(-(f/hi)**2)*np.power(f+1,tilt),n);return x/np.std(x)
def vary(t,f):
 x=np.arange(0,t[-1]+1,1/f);return np.interp(t,x,rng.normal(size=len(x)))
def smooth(u):
 x=np.clip(u,0,1);return x*x*(3-2*x)
# Paper under a rule. Slip, hold, then lift; different resonances each pass.
def rub(at,d,level,pan,coarse=1):
 u=time(d);a=u/d
 x=sound(d,620*coarse,3900*coarse,-.84)*.8+sound(d,127*coarse,590*coarse,-.25)*.69
 v=np.maximum(.12,.81+.32*vary(u,8)+.15*vary(u,80)+.06*vary(u,192))
 put(R,at,x*level*v*smooth(a*7)*smooth((1-a)*5),pan)
def contact(at,g,pan=0,hz=327,metal=0):
 t=time(.52);y=sound(.52,490,5400)*exp(-t*211)*.5
 for w,decay,m in [(1,42,.65),(1.57,52,.41),(3,115,.24),(5.39,98-70*metal,.23),(7.13,143-125*metal,.23)]:
  y+=m*sin(2*pi*w*hz*t)*exp(-decay*t)
 put(R,at,g*y*smooth(t/.0011),pan)
# Plucked courses double a few notes of the piano; free ring, hand stop.
def course(at,pitch,amp,pan,d=2.95):
 t=time(d); f=440*2**((pitch-69)/12);p=rng.uniform(.19,.3)
 x=np.zeros(len(t));
 for k in range(1,15):
  w=2*pi*(k*f*np.sqrt(1+k*k*.000038))*t
  a=(sin(k*p*pi)/k**1.21)*exp(-t*(1.24+.19*k)*(.78+f/1450))
  x+=a*(sin(w+.14)+.435*sin(w*1.002+1.33))
 x+=.045*sound(d,700,2800)*exp(-t*137)
 put(S,at,amp*x*smooth(t/.0035)*smooth((d-t)/.45),pan)
# Breath and bow: two offset crescendi with slight, smooth finger motion.
def string(at,key,d,g,pan):
 t=time(d);x=np.zeros(len(t));f=440*2**((key-69)/12)
 ph=2*pi*f*np.cumsum(1+.0012*sin(t*29.52)+.00055*vary(t,7))/F
 for i,rate in enumerate([.9984,1.0019,1]):
  for j,v in enumerate([.82,.55,.22,.34,.135,.071,.066,.039,.03,.017,.016]):
   x+=v*sin((j+1)*(rate*ph+.169*sin(t*4+i*8))+rng.random()*pi*2)/2.2
 x+=sound(d,600,2000,-.85)*.018
 put(S,at,g*x*smooth(t/(.59+.06*d))*smooth((d-t)/min(1.45,.42*d))*(1+.08*vary(t,2.2)),pan)
# One motif, passed from course to course.
for start,notes in [(0,[50,57,62,65,64,57]),(4.6,[46,53,62,65,67]),(7.5,[43,50,58]),(9.63,[45,52,61,64]),(12.47,[50,57,62,65,64,57]),(15.95,[46,53,62,69]),(18.75,[45,52,64]),(21.5,[38,50,57,62,66]),(24.88,[47,54,62]),(27.34,[45,52]),(28.65,[38,50,57,62,69])]:
 for i,n in enumerate(notes):
  a=start+([0,.083,.222,.345,.48][i] if start>28 else [0,.076,.708,1.36,1.86,2.52][i])
  course(a,n,(.125 if i<2 else .082)*rng.uniform(.7,1.05),.32+(-1)**i*.21)
for at,n,d,g in [(0,38,4.9,.058),(.43,57,4,.037),(3.94,46,4.3,.078),(5.32,53,3.46,.049),(7.09,43,3.4,.079),(9.27,45,3.95,.081),(10.91,52,2.2,.045),(12.04,38,4.46,.12),(12.33,57,4,.042),(13.48,65,3.8,.028),(15.59,46,3.6,.093),(15.97,53,3.8,.051),(16.86,62,2.5,.045),(18.38,45,2.48,.11),(18.45,64,2.29,.033),(21.34,38,4.09,.122),(21.98,57,3.65,.065),(22.72,66,3.1,.04),(24.66,47,3.3,.067),(26.86,45,2.58,.079),(28.19,38,3.68,.075),(28.57,57,3.17,.029)]:string(at,n,d,g,rng.uniform(-.46,.4))
# Wind in the sheet, scratch rotating round the hall, catch on the ruler.
u=time(32)
for p in [-.72,.72]:put(R,0,sound(32,102,480,-.95)*(.0032+.0009*vary(u,1.2)),p)
for start,d,g,side,rate in [(.002,3.77,.026,0,1.7),(3.9,.9,.022,.25,.75),(3.99,2.27,.015,-.39,1.26),(4.59,2.04,.011,.36,1.8),(7.39,2.2,.021,.2,.55),(9.44,3.24,.022,-.3,.71),(12.57,1.57,.018,0,.88),(14,2.1,.019,-.4,.51),(16,1.7,.016,.35,.81),(17.2,.68,.016,-.16,1.38),(19.67,1.79,.022,.15,.43),(23.82,1.54,.023,-.12,1.21),(25.52,1.39,.019,.24,1.73),(26.7,2.69,.012,-.25,.97)]:rub(start,d,g,side,rate)
for t,g,h in [(0,.15,340),(3.8,.18,720),(3.91,.06,891),(6.63,.105,310),(7.45,.155,195),(9.41,.115,193),(12.55,.15,227),(13.6,.145,261),(15.92,.101,316),(17.63,.122,410),(18.65,.113,355),(21.4,.29,149),(21.54,.083,220),(24.57,.155,274),(28.68,.113,489)]:contact(t,g,.06,h,1 if h>300 else .14)
for i in range(4):contact(5.8+i*.23,.1,[-.24,.1,.33,0][i],560+39*i,.7)
for i in range(6):contact(12.21+i*.085,.058,-.51+.19*i,318+23*i)
for i in range(23):contact(8.1+i*.053,.026,.12,181+rng.random()*52)
for v,name,vol in [(R,'paper',.72),(S,'strings',.78)]:
 v*=1.2;dry=v.copy()
 for i in range(48 if name=='strings' else 19):
  dt=rng.uniform(.031,.75);k=int(F*dt);v[:,k:]+=dry[::(-1)**i,:-k]*rng.choice([-1,1])*.14*exp(-dt*4.5)
 v*=smooth(u/.016)*smooth((32-u)/1.1);v*=vol/np.max(np.abs(v))
 with wave.open(str(out/(name+'.wav')),'wb') as wt:
  wt.setparams((2,2,F,M,'NONE','none'));wt.writeframes((v.T*32765).astype('<i2').tobytes())
