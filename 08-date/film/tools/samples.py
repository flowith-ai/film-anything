"""Obtain the CC0 keys / harp / string notes used by score.py."""
import os,sys,re,json,urllib.parse,urllib.request,pathlib,concurrent.futures
os.chdir(pathlib.Path(__file__).resolve().parent.parent)
out=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else '../samples');out.mkdir(exist_ok=True)
url='https://raw.githubusercontent.com/sgossner/VSCO-2-CE/master/'
paths={}
for n in 'A2 C3 E3 G3 B3 D4 F4 A4 C5 E5 G5 B5 D6'.split():paths['H'+n]='Strings/Harp/KSHarp_'+n+'_mf.wav'
for n in 'C2 G2 C3 G3 C4 G4 C5 G5 C6'.split():paths['P'+n]='Keys/Upright Nr1/UR1_'+n+'_pp_RR1.wav'
for n in 'A2 C3 E3'.split():paths['C'+n]='Strings/Cello Section/susvib/susvib_'+n+'_v1_1.wav'
def download(k):
 p=out/(k+'.wav');u=url+urllib.parse.quote(paths[k])
 if p.exists():return
 try:urllib.request.urlretrieve(u,p)
 except Exception as e:print(k,e)
with concurrent.futures.ThreadPoolExecutor(max_workers=5) as pool:list(pool.map(download,paths))
print(sum(p.stat().st_size for p in out.glob('*.wav'))/1e6,'MB')
