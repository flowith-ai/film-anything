import numpy as np,wave
rng=np.random.default_rng(1903);n=48000*12;t=np.arange(n)/48000
s=lambda a,b:(.5-.5*np.cos(np.clip((t-a)/(b-a),0,1)*np.pi))
def wind(hz,lower):
 f=np.fft.rfftfreq(n,1/48000);a=np.fft.rfft(rng.normal(size=n));w=np.fft.irfft(a/np.sqrt(1+(f/hz)**4)*np.minimum(1,f/lower));return w/w.std()
h=np.minimum(1.75,np.maximum(0,t-3.7));ph=19.2*h*h+67.2*np.maximum(t-5.45,0);active=s(3.82,4.45)*(1-.56*s(6.7,7.4))*(1-.9*s(8.5,11.95));v=np.cumsum((29+14*s(3.71,5.6)+.16*wind(13,3))*2*np.pi/48000);engine=sum(np.sin(i*v+i*.7)/i**.72 for i in range(1,13));tracks=[]
for i in [-1,1]:
 gust=wind(710,130)*(.034+.05*s(5.4,6.3)+.045*s(7.2,8))*(1+.14*wind(2,1));prop=.5+.5*np.cos(ph+i*.6);roar=(.15*engine+.17*wind(330,64)+.065*wind(2100,360))*active*(.21+prop**2)
 wood=np.zeros_like(t)
 for a in [2.49,3.48,3.73,3.95,4.15,4.32,4.46,4.59,4.7,4.8,4.89,4.97]:
  u=np.maximum(t-a,0);wood+=.18*(np.sin(u*1380)+.4*np.sin(3651*u))*np.exp(-u*47)
 tracks.append((gust+roar+wood)*s(0,.14)*(1-s(10.51,12))*(1-.96*s(7.04,7.33)*(1-s(7.49,7.85))))
with wave.open('air.wav','wb') as f:
 f.setparams((2,2,48000,n,'NONE',''));f.writeframes((np.tanh(np.array(tracks).T)*30000).astype('<i2').tobytes())
