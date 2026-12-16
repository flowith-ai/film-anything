import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates as mapc
rng=np.random.default_rng(124)
n=2000
Y,X=np.mgrid[-1:1:complex(n),-1:1:complex(n)].astype('f')
r=np.hypot(X,Y); z=np.sqrt(np.maximum(0,1-r*r));U=X/(1+z);V=Y/(1+z)
def field(k,a=U,b=V):
 size=int(2.8*k)+12
 return mapc(rng.standard_normal((size,size)).astype('f'),[k*a+size/2,k*b+size/2],order=1,mode='wrap')
A=U+.052*field(5)+.015*field(14)+.004*field(50);B=V+.052*field(5)+.015*field(14)+.004*field(50)
f=field(15,A,B)*.34+field(40,A,B)*.47+field(86,A,B)*.5+field(178,A,B)*.48+field(345,A,B)*.44+field(600)*.39
structure=np.tanh(f*1.8)*.07 + f*.085 + (field(6,A,B)+.5*field(35,A,B))*.064
# A two-colour aquatint; etched flecks, granulation and a slanted screen on the limb
q=.21+.56*z**.82+structure+(.085*X-.085*Y)+.085*rng.standard_normal(r.shape).astype('f')+.06*np.cos(1160*(X+.46*Y))
colors=np.array([[112,29,27],[187,47,24],[237,75,30],[252,115,35],[255,169,55],[255,205,97],[255,235,164],[255,246,191]])
im=np.dstack([np.interp(q,np.linspace(-.18,1.24,len(x)),x).astype('uint8') for x in colors.T]);Image.fromarray(im).save('art/surface.jpg',quality=95,subsampling=0)
for name,col,g in [('night',[17,29,39],2.9),('day',[245,238,215],4.8)]:
 f=(field(4,X,Y)*1.7+field(40,X,Y)*.75+field(350,X,Y)*.95+rng.standard_normal(X.shape)*g)[:1080,:1920]
 Image.fromarray(np.clip(np.array(col)+f[:,:,None],0,255).astype('uint8')).save('art/'+name+'.png')
