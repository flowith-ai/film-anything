"""Make the film's small, offline illustration data from public reference records."""
import re,json,sys,hashlib,urllib.request
from pathlib import Path
f=Path(__file__).resolve().parents[1]; d=f/'source'; src=json.loads((d/'source.json').read_text()); seq=src['structure']['sequences'][0]['letters']
def fetch(name,url):
  if len(sys.argv)>1 and (p:=Path(sys.argv[1])/name).exists():return p.read_text()
  return urllib.request.urlopen(url).read().decode('utf-8')
nc='https://www.ncbi.nlm.nih.gov/sviewer/viewer.fcgi?id=NM_000518.5&db=nuccore&report=genbank&retmode=text'
up='https://rest.uniprot.org/uniprotkb/P68871.txt';rc='https://files.rcsb.org/download/2DN1.pdb'
ref=fetch('refseq.gb',nc);uni=fetch('beta.txt',up);pdb=fetch('2DN1.pdb',rc).splitlines()
assert seq==''.join(re.findall('[acgt]',ref.split('ORIGIN')[-1])).upper()
assert 'CDS             51..494' in ref and 'CHAIN           2..147' in uni
protein=''.join(re.search(r'/translation="([^"]+)"',ref)[1].split());assert len(protein)==147
codons=[seq[i:i+3] for i in range(50,494,3)];assert codons[-1]=='TAA' and codons[:4]==['ATG','GTG','CAT','CTG']
trip=dict(zip('ALA ARG ASN ASP CYS GLN GLU GLY HIS ILE LEU LYS MET PHE PRO SER THR TRP TYR VAL'.split(),'ARNDCQEGHILKMFPSTWYV'))
def xyz(l):return [float(l[i:i+8])for i in (30,38,46)]
mol={}
for c in 'AB':
 seqres=''.join(trip[x] for l in pdb if l.startswith('SEQRES')and l[11]==c for x in l[19:].split());
 if c=='B':assert seqres==protein[1:]
 ats=[l for l in pdb if l.startswith(('ATOM  ','HETATM')) and l[21]==c and l[16] in ' A']; lig=lambda name:[xyz(l)for l in ats if l[17:20]==name];ca=[xyz(l) for l in ats if l[12:16].strip()=='CA' and l.startswith('ATOM')];assert len(ca)==len(seqres)-1
 mol[c]=dict(chain=seqres,carbon=ca,heme=lig('HEM'),iron=next(xyz(l) for l in ats if l[12:16].strip()=='FE'and l[17:20]=='HEM'),oxygen=lig('OXY'),helices=[[int(l[21:25]),int(l[33:37])] for l in pdb if l.startswith('HELIX')and l[19]==c and l[38:40].strip()=='1'])
assert mol['B']['helices'] and len(mol['B']['oxygen'])==2
src['facts']=src['facts'][:3]+[dict(what=n,value=v,where=w) for n,v,w in [('HBB messenger RNA, printed in FASTA notation (T for U)', 'The submitted 628 bases exactly match NM_000518.5.',nc),('Coding sequence, one-based inclusive','51–494 including stop; first triplets ATG GTG CAT CTG ACT CCT; TAA is stop.',nc),('NP_000509.1 translation: 147 amino acids, one per sense codon',protein,nc),('Initiator methionine removed; 146 residues in the mature beta chain','INIT_MET 1 / CHAIN 2..147',up),('Adult hemoglobin A','Two alpha chains and two beta chains. Oxygen transport from the lung to peripheral tissues.',up),('Red blood cells carry hemoglobin','Hemoglobin binds oxygen in red blood cells.','https://medlineplus.gov/genetics/gene/hbb/'),('Oxygenated human hemoglobin structure','PDB 2DN1. Heme and bound oxygen, 2 pairs of chains via BIOMT; 4 oxygen molecules in the illustrated assembly.',rc)]]
src['structure'].update(protein=protein,codons=codons); (d/'source.json').write_text(json.dumps(src,indent=2,ensure_ascii=False)+'\n');(d/'structure.json').write_text(json.dumps(mol,separators=(',',':')));(d/'source.md').write_text('# '+src['title']+'\n\n'+ '\n\n'.join('**'+line['what']+'** — '+str(line['value'])+'  \n'+line['where']for line in src['facts'])+'\n');print('NM_000518.5: exact match; all 146 mature residues match PDB 2DN1 chain B.',mol['B']['helices'])
