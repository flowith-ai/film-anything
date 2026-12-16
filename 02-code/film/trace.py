"""Extract the visible type and execute a small event model of the P63 path.
This is not an AGC emulator. Inputs: the supplied listing & an illustrative key time.
Run from the project directory with python3 trace.py. No dependencies.
"""
from pathlib import Path
import json,re
base=Path(__file__).parent/'source'
src=next(base.glob('*.agc'))
text=src.read_text();lines=text.splitlines()
code=[s.split('#',1)[0].expandtabs(8).rstrip() for s in lines]
labels={s.split()[0]:i for i,s in enumerate(code) if s and not s[0].isspace()}

def block(k,n):
 out=[]
 for s in code[labels[k]:]:
  if s:out.append(s)
  if len(out)==n:return out

def run(proceed):
 # P63TABLE initial VN and dispatches. Address offsets in the listing are octal.
 table=block('P63TABLE',12); vn=table[0].split()[-1]
 slots={re.search(r'\((\d+)\)',s)[1]:s.split('#')[0].split()[-1] for s in lines[labels['P63TABLE']:labels['ABRTABLE']] if re.search(r'\((\d+)\)',s)}
 assert slots['11']=='DISPCHNG' and slots['12']=='WAITABIT' and slots['13']=='P63IGN'
 assert 'BLANKDEX' in ''.join(block('TIG-35',8)) and 'CNTDNDEX' in ''.join(block('TIG-30',6))
 assert 'VB99DEX' in block(slots['11'],1)[0] and 'ASTNFLAG' in block('*PROCEED',2)[1]
 assert 'ASTNBIT' in block('IGNYET?',1)[0] and 'BZF' in block('IGNYET?',5)[4]
 assert 'ENGONBIT' in block('IGNITION',2)[1]
 astn=ign=False; out=[]
 for t in range(-36,2):
  if t==-5:astn=ign=False
  if t==proceed:astn=True
  if t==0:ign=True
  route='TIG-35' if -35<=t<-30 else 'TIG-30' if -30<=t<-5 else 'TIG-5' if -5<=t<0 else 'BURNBABY'
  if t>=0:route='IGNITION' if astn else slots['12']
  out.append(dict(second=t,blank=-35<=t<-30,verb='99' if t>=-5 and not astn else vn[:2],noun=vn[2:],crew=astn,clock=ign,burn=astn and ign,route=route))
 return out
assert run(None)[-1]['route']=='WAITABIT' and run(-2)[-2]['burn']
record=json.loads((base/'source.json').read_text());record['facts']=record['facts'][:2]
for what,value,where in [('Mission','Apollo 11 / Lunar Module / Apollo Guidance Computer / Luminary 1A build 099','3–5'),('Date on listing','July 14, 1969, 16:27','28–31'),('Title & authors','BURN, BABY, BURN -- MASTER IGNITION ROUTINE / Peter Adler and Don Eyles','33–45; 64'),('Entry point','BURNBABY / page 733','139–166'),('Program & display','P63 / VERB 06 NOUN 62; at TIG-5 VERB 99 retains NOUN 62','127–140; 382–390; 763–781'),('Display blank','TIG-35 to TIG-30, 5 seconds. Running time shown as signed seconds from ignition.','250–258; 292–297; 786–788'),('Request','PLEASE ENABLE ENGINE','772–781'),('Test','IGNYET? / WAITABIT / Both IGNFLAG and ASTNFLAG required','134–140; 390–417; 816–819; 860–876'),('Action','*PROCEED / IGNITION / TURN ON THE ENGINE.','816–819; 414–425'),('Visible labels and numbers','See complete text field. Program labels and operations extracted verbatim; editorial countdown from the code’s time marks.','1–1059')]:record['facts'].append(dict(what=what,value=value,where=src.name+':'+where))
record['facts'].append(dict(what='Air-to-ground',value='One, Zero. Ignition. … 10 percent',where='https://apollojournals.org/alsj/a11/a11.landing.html#1023303 • entries 102:33:08 and 102:33:11; NASA PAO audio a11a1023114-4746.mp3'))
record['facts'].append(dict(what='Display / PRO key legends',value='DSKY / PROG / VERB / NOUN / PRO / CLR / ENTR / RSET / KEY REL / COMP ACTY',where='https://www.ibiblio.org/apollo/OnLine.html • Virtual AGC, DSKY display and key layout. Film shows a cropped illustration.'))
record['facts'].extend([dict(what='Throttle-up',value='26 seconds after nominal ignition; P63ZOOM calls FLATOUT.',where=src.name+':55–56, 394–400, 564–569'),dict(what='Powered descent',value='P63, Apollo 11 lunar module',where='https://www.nasa.gov/wp-content/uploads/static/history/alsj/a11/a11.landing.html • 102:33:11 and 102:41:01')])
record['media']=[dict(what='NASA / AS11-44-'+n,file='assets/'+p,where='https://eol.jsc.nasa.gov/DatabaseImages/ISD/highres/AS11/AS11-44-'+n+'.JPG') for n,p in [('6585','eagle.webp'),('6611','ground.jpg'),('6615','limb.jpg')]]
record['text']=text;(base/'source.json').write_text(json.dumps(record,indent=2,ensure_ascii=False))
payload={'clock':run(-2),'lines':{k:block(k,n) for k,n in [('BURNBABY',11),('TIG-35',11),('TIG-30',10),('TIG-5',12),('IGNYET?',8),('IGNITION',19),('*PROCEED',6)]},'plume':[s.strip() for s in code[labels['IGNITION']:labels['P63ZOOM']+6] if s.strip()]}
(base/'press.js').write_text('const AGC = '+json.dumps(payload,indent=1)+';\n')
