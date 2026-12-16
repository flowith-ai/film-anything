"""Pitched letters and a 75 bpm pulse. Run from anywhere; no samples or plug-ins."""
import json
from pathlib import Path
root=Path(__file__).parent
src=json.loads((root.parent/'source/source.json').read_text())['structure']; letters=src['sequences'][0]['letters'];chords=[('D2',['A3','E4','F4']),('Bb1',['F3','A3','D4']),('F2',['C4','G4','A4']),('C2',['G3','D4','E4'])]
theme={'A':'D5','T':'A4','C':'F4','G':'E5'}
keys=[];bass=[];shimmer=[];pad=[];beat=[];ticks=[];air=[];chimes=[];low=[]
for st,l,dur in [(0,0,3.13),(3.2,1,1.59),(4.8,2,3.16),(8,3,1.55),(9.6,0,3.1),(12.8,1,2.9),(16,1,3.18),(19.2,2,3.18),(22.4,3,3.19),(25.6,1,1.45),(27.2,0,3.17),(30.4,2,3.15)]:
 note,tri=chords[l];bass.append([st,note,dur*.83,.44]);pad.append([st,tri,dur*.79,.24 if st<16 else .36]);keys.append([st,tri[0],dur,.5,-.13]);keys.append([st+.021,tri[1],dur,.41,.12]);
 if st>=15:keys.append([st+.046,tri[2],dur,.33,.2])
for i,ch in enumerate(letters[50:62]):
 t=[.04,.39,.81,1.60,1.81,2.013,2.81,3.2,3.6,4,4.2,4.4][i];keys.append([t,theme[ch],.77,.61 if i%3==0 else .34,.24*(i%3-1)])
for i,triplet in enumerate(src['codons'][:6]):
 t=5.5+i*.46;p=-.63+i*.252
 for j,ch in enumerate(triplet):
  ticks.append([t-.19+.093*j,{'A':1540,'T':1330,'C':1080,'G':1777}[ch],.03,.35,p]);shimmer.append([t-.19+.093*j,theme[ch],.35,.18,p]);
 keys.append([t,theme[triplet[2]],.92,.69,p]);chimes.append([t,theme[triplet[1]],.27,.36,p]);
for t,m in [(8.8,'E5'),(9.6,'D5'),(10.4,'A4'),(11,'F4'),(11.81,'E5'),(12.21,'A4'),(12.78,'D4'),(13.61,'F4'),(14.01,'A4'),(14.41,'D5'),(14.81,'E5'),(16,'F5'),(17.21,'D5'),(17.61,'A4'),(18.4,'D5'),(18.62,'E5'),(19.2,'C5'),(20.8,'G4'),(21.2,'C5'),(22.4,'G4'),(22.81,'D5'),(23.6,'E5'),(24.4,'G5'),(25.61,'F5'),(26.,'D5'),(27.33,'D4'),(28.,'A4'),(28.39,'D5'),(28.79,'E5'),(29.6,'F5'),(30.4,'C5'),(30.81,'A4'),(31.21,'G4'),(32.,'F4')]:keys.append([t,m,1.5,.49+.13*(t%1.6<=.2),.17]);
for i in range(28):
 t=13.02+i*.089;ticks.append([t,720+i*32,.03,.16+.08*(i%3==0),.45-i*.034]);
 if i%2==0:shimmer.append([t,theme[letters[68+i]],.4,.12,.36-i*.018]);
for t in [0,4.795,9.6,12.11,15.98,20.78,22.4,27.37,28.91]:low.append([t,None,1,.4 if t!=27.37 else .76]);
for i in range(21):
 t=16.016+.8*i;v=.24+.075*(i%2==0)+.19*(t>25)
 if 26.38<t<27.15:continue
 beat.extend([[t,None,.2,v,-.07],[t+.181,None,.18,v*.48,.07]])
for t,d,v in [(0,1.7,.16),(3.92,1.3,.37),(8.65,1.0,.21),(11.56,.74,.24),(12.74,2.47,.28),(14.94,2.32,.35),(20.08,1.65,.31),(21.48,1.98,.23),(26.39,1.43,.61),(28.24,4.6,.08)]:air.append([t,None,d,v])
for i in range(4):chimes.append([24.38+i*.28,['C5','D5','E5','G5'][i],.81,.47,(-1)**i*.4]);
chimes.extend([[11.77,'A5',.4,.44,-.54],[17.65,'D5',1,.41,.33],[28.92,'F5',1.85,.54,.2]]);
def score(parts,name,wet):
 (root/(name+'.json')).write_text(json.dumps({'seconds':34.4,'bpm':60,'room':wet,'roomSize':1.65,'fadeOut':2.43,'parts':[{'play':p,'gain':g,'notes':notes} for p,g,notes in parts]},indent=1))
score([('piano',-3,keys),('pad',-10,pad),('bass',-8,bass),('bell',-9,chimes),('pluck',-12,shimmer)],'music',.48)
score([('tick',-5,ticks),('kick',-6,beat),('whoosh',-12,air),('boom',-10,low)],'foley',.18)
(root/'cues.json').write_text(json.dumps({'seconds':34.4,'music':[{'file':'music.wav','fadeOut':1.8,'gain':-3}],'effects':[{'file':'foley.wav','gain':-10}],'lufs':-15.5},indent=2))
