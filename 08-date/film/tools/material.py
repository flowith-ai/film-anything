"""Pull a continuous higher sky out of the print; lay down grain and fibres across the picture."""
from pathlib import Path
import os, numpy as np, cv2
from PIL import Image, ImageDraw,ImageFilter,ImageOps
os.chdir(Path(__file__).resolve().parent.parent/'assets')
rng=np.random.default_rng(981023)
def rough(w,h,sz,amp):
 a=rng.normal(0,amp,size=(int(h/sz+1),int(w/sz+1))).astype('float32');return cv2.resize(a,(w,h),interpolation=cv2.INTER_CUBIC)
w=1232; h=4132
city=Image.open('city.webp').resize((1360,2418),Image.Resampling.LANCZOS)
city=city.crop((64,87,1296,2337));crop=np.asarray(city).astype(np.float32)
n=h-len(crop); sky=np.zeros((h,w,3),np.float32);sky[n:]=crop
ext=ImageOps.flip(city.crop((0,0,w,318))).resize((w,n),Image.Resampling.BICUBIC)
y,x=np.mgrid[0:n,0:w]; tone=(y/n)**2
bg=np.stack((10+4*tone,23+12*tone,43+14*tone),-1)
marble=rough(w,n,190,4)+rough(w,n,58,2)+rough(w,n,14,1.4)+rough(w,n,2.2,3)+rough(w,n,1,3.7)
brush=rough(w,n,92,1.1)+rough(w,n,350,1.3)
blend=np.minimum(1,(n-y)/130.)[:,:,None]
sky[:n]=(bg+marble[...,None]*[.7,.92,1]+brush[...,None]*[-1,1,2])*blend+np.array(ext)*(1-blend)
Image.fromarray(sky.clip(0,255).astype('uint8'),'RGB').save('high.webp',quality=96)
# Watercolour paper: two scales of grain, scattered fibres and a few tiny flecks.
w,h=1080,1920
paper=rough(w,h,520,10)+rough(w,h,70,4)+rough(w,h,9,5)+rough(w,h,2,13)+rough(w,h,1,18)
a=Image.fromarray(np.clip(129+paper,0,255).astype(np.uint8));draw=ImageDraw.Draw(a)
for i in range(8400):
 x,y=rng.integers([w,h]);ang=rng.uniform(-3.14,3.14);le=1+rng.exponential(4);draw.line((x,y,x+np.cos(ang)*le,y+np.sin(ang)*le*.45),fill=int(rng.uniform(40,235)))
a.save('fibre.webp',quality=91)
