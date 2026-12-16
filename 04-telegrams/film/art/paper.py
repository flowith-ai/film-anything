from PIL import Image,ImageDraw
import numpy as np, random
from pathlib import Path
rng=np.random.default_rng(111);random.seed(14);w,h=2096,1248
def noise(s,t):
    return np.asarray(Image.fromarray(rng.standard_normal((h//t,w//s)).astype('f')).resize((w,h),Image.Resampling.BICUBIC))
a=126+noise(1,1)*19+noise(3,2)*8+noise(16,9)*5+noise(108,81)*5+noise(32,1)*4+noise(310,280)*6
im=Image.fromarray(a.clip(0,255).astype('uint8')); d=ImageDraw.Draw(im)
for i in range(40000):
    x=random.randrange(w);y=random.randrange(h);r=random.random()**4*22+2;angle=random.random()*6.28
    d.line([x,y,x+r*np.cos(angle),y+.45*r*np.sin(angle)],random.randrange(60,185))
im.convert('RGB').save(Path(__file__).parent/'paper.jpg',quality=92)
