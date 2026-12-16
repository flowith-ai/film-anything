"""Separate the printer's black from the stock, cut elements for the toy theatre.
The units here are scan pixels. Requires Python 3, Pillow, NumPy."""
from pathlib import Path
import numpy as np
from PIL import Image,ImageFilter,ImageDraw,ImageOps
root=Path(__file__).resolve().parent
out=root/'assets'
out.mkdir(exist_ok=True)
src=Image.open(root/'source/palladio-rotonda-1570.jpg').convert('RGB')
rng=np.random.default_rng(1570)
# Tile small samples from blank parts of the page, fading each at the edges.
blocks=[(80,1640),(272,1685),(1580,1920),(155,2330),(628,1928),(1645,2120),(1893,1818),(2136,1770),(80,2580),(1960,2350),(590,2390),(1875,2460)]
patch=[np.array(src.crop((i,j,i+320,j+220)),float).mean(2) for i,j in blocks]
patch=[p-np.median(p) for p in patch if np.percentile(p,.02)>120]
M=1920
sheet=np.zeros((M,M)); norm=sheet.copy()
a=np.outer(np.hanning(220),np.hanning(320))**.4
for y in range(-110,M,110):
 for x in range(-160,M,160):
  p=rng.choice(patch); p=p[::int(rng.choice([-1,1])),::int(rng.choice([-1,1]))]
  ys,xs=np.s_[max(0,-y):min(M-y,220),max(0,-x):min(M-x,320)]
  reg=np.s_[max(0,y):y+220,max(0,x):x+320]
  sheet[reg]+=a[ys,xs]*p[ys,xs]; norm[reg]+=a[ys,xs]
sheet=sheet/norm*1.78
for n,k in [(8,4.0),(36,1.7),(240,1.45),(935,1.1)]:
 sheet+=np.asarray(Image.fromarray(rng.normal(0,k,(n,n)).astype('f')).resize((M,M),Image.Resampling.BICUBIC))
stock=Image.fromarray(np.clip(np.array([239,226,197])+sheet[:,:,None],0,255).astype('uint8'))
stock.save(out/'stock.jpg',quality=96)
# A continuous density transfer, preserving the little breaks in the ink.
L=ImageOps.grayscale(src)
G=np.asarray(L,dtype=np.float32)
base=np.asarray(L.resize((254,376)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(5)).resize(src.size),np.float32)
d=np.clip((base-G-19)/153,0,1)**.91
ink=Image.new('RGBA',src.size,(46,35,28)); ink.putalpha(Image.fromarray((d*255).astype('uint8')))
plan=ink.crop((0,0,2534,2410)); draw=ImageDraw.Draw(plan)
draw.rectangle((1230,2396,1300,2410),fill=(0,0,0,0)); plan.save(out/'plan.png')
# Register the elevation, with just the bulb at the very top in common.
el=ink.crop((0,2396,2534,3761)); draw=ImageDraw.Draw(el)
draw.rectangle((0,0,1255,20),fill=(0,0,0,0)); draw.rectangle((1285,0,2534,20),fill=(0,0,0,0)); el.save(out/'section.png')
page=Image.blend(src,ImageOps.colorize(L,'#271b14','#fff0cc',mid='#997a57'),.48)
page.save(out/'folio.jpg',quality=97)
# On the left of the central cut the elevation is intact. Reflect just those bits.
pl=ink.crop((264,2395,2274,3725)).resize((1934,1280),Image.Resampling.LANCZOS) # proportional preview coordinates

def paper(box,points,name,mirror=False,white=0):
 x,y,X,Y=box; f=pl.crop(box); img=stock.crop((x,y,X,Y)).convert('RGBA'); img.alpha_composite(f)
 mask=Image.new('L',img.size,0); draw=ImageDraw.Draw(mask);draw.polygon([(i-x,j-y) for i,j in points],fill=255)
 img.putalpha(mask)
 if mirror:
  f=Image.new('RGBA',(img.width*2,img.height)); f.paste(img); f.paste(ImageOps.mirror(img),(img.width,0)); img=f
 img.save(out/f'{name}.png')
paper((655,591,967,787),[(657,718),(967,592),(967,787),(681,787),(683,759)],'pediment',True)
paper((780,781,838,1080),[(783,782),(837,782),(837,810),(821,810),(824,1059),(832,1063),(832,1078),(786,1078),(786,1062),(792,1056),(796,810),(783,803)],'column')
paper((166,421,242,600),[(166,422),(177,422),(188,454),(205,469),(198,454),(203,442),(215,449),(217,470),(227,483),(241,531),(212,536),(209,566),(241,570),(230,598),(187,598),(179,571),(189,565),(183,514)],'figure')
paper((675,570,730,711),[(699,574),(716,571),(727,618),(719,630),(716,679),(727,682),(690,711),(692,655),(685,630),(676,641),(682,616)],'muse')
paper((857,21,970,178),[(966,21),(939,32),(921,60),(913,62),(923,75),(916,79),(923,114),(912,134),(877,149),(858,152),(866,178),(970,178),(970,21)],'lantern',True)
for name,box in {'window':(536,915,591,1040),'arch':(253,818,359,1037),'light':(539,620,591,695),'door':(729,918,783,1043)}.items():pl.crop(box).save(out/f'{name}.png')
# Use an unlettered sample of each shaft, leaving the Ionic cap and plinth intact.
f=Image.open(out/'column.png');f.paste(f.crop((0,75,58,127)).resize((58,149)),(0,115)); f.save(out/'column.png')
f=Image.open(out/'pediment.png');f.paste(f.crop((62,135,171,196)).resize((140,61)),(242,135)); f.save(out/'pediment.png')
