// The DSKY is an editorial close-up, not a functioning replica. Three paired windows,
// a metal panel, smoked glass, inset keys. Its light is reserved for the display.
function screw(x,y,a,r=22){place(x,y,a,r/22,()=>{
 circ(0,0,24,'#0d100e');circ(0,0,22,ramp(-14,-16,14,16,'#e0ddbb','#979685','#44463a','#888876'));
 circ(0,0,19,'#272a24',2);circ(0,0,17,ramp(-16,0,16,0,'#5e5e53','#c1c2a4','#636456'));
 rr(-16,-3,32,6,2,'#171913');line(-15,3,15,3,'#d2d2be',1.3);
})}
function legend(s,x,y,w){rr(x,y,w,51,2,'#a6c99c');txt(s,x+w/2,y+39,41,'#1a261c','Display',600,4,'center',w-22)}
function segment(x,y,s,d,lit){
 const info=['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg'];
 const names=info[Number(d)]||'';
 place(x,y,0,s,()=>{
  for(let [name,cx,cy,a,len] of [['a',39,0,0,74],['g',39,70,0,74],['d',39,140,0,74],['b',78,35,1,65],['c',78,105,1,65],['e',0,105,1,65],['f',0,35,1,65]]){
   let on=lit&&names.includes(name);
   place(cx,cy,a*PI/2,1,()=>{
     c.scale(len/74,1);
     let shape=[[-37,0],[-29,-7],[29,-7],[37,0],[29,7],[-29,7]];
     path(shape,on?K.lamp:'#223126');
   });
  }
 });
}
function digits(s,x,y,size=1,lit=true){for(let i=0;i<s.length;i++)segment(x+size*112*i,y,size,s[i],lit)}
function key(x,y,w,l,depth=0){place(x,y,0,w/172,()=>{
 rr(-94,-95,188,194,19,'#888b7b');rr(-93,-94,186,191,18,'#0f1414');
 rr(-82,-79,171,173,15,'#0b0e0d');
 c.translate(depth*4,depth*9);c.scale(1-depth*.044,1-depth*.044);
 rr(-87,-89,172,172,16,ramp(-70,-70,72,68,'#9e9d8d','#4a4e48','#151917','#282d29'));
 rr(-82,-83,161,161,14,ramp(-58,-52,65,69,'#343a39','#1d2423','#151a18'));
 rr(-79,-80,155,155,12,'#52564f',1.8);
 let ss=l.split('|');ss.forEach((s,k)=>txt(s,0,(k-(ss.length-1)/2)*46+(l.length==1?29:17)-3,l.length==1?96:59,light,'Display',600,1.25,'center',131));
})}
function buildInstrument(){
 I.case=buf(845,1510,()=>{
  rr(3,0,840,1507,50,'#1f2422');rr(5,2,829,1494,48,ramp(45,0,690,945,'#e2dcc2','#959884','#4b524d','#777868'));
  rr(10,7,815,1470,43,ramp(0,0,850,790,'#a7a791','#75796c','#494e47'));
  rr(20,17,794,1448,37,'#41463f',3);rr(28,26,778,1430,29,'#858a79',2);
  rr(48,46,740,692,24,'#242c28');rr(50,49,733,680,23,'#919580',3);
  rr(67,66,698,646,12,'#0b0f0d');rr(72,71,690,637,11,ramp(50,10,420,648,'#27372b','#101a14','#0f1713'));
  for(let [x,y,r] of [[52,50,.7],[787,50,-.55],[51,732,-1.3],[786,731,1.21]])screw(x,y,r,17);
  legend('PROG',489,115,222);legend('VERB',124,403,222);legend('NOUN',489,403,222);
  rr(119,119,226,218,10,'#26382b',3);rr(126,126,212,204,8,'#17231b');
  txt('COMP',232,215,42,'#415642','Display',600,4,'center');txt('ACTY',232,270,42,'#415642','Display',600,4,'center');
  line(115,375,720,375,'#98b693',4);line(114,664,717,664,'#98b693',4);
  // Keyboard rows run beyond the crop.
  for(let [j,row] of [['0',['7','8','9','CLR']],['1',['4','5','6','PRO']],['2',['1','2','3','KEY|REL']]])
    row.forEach((s,i)=>{if(s!=='PRO')key(130+192*i,894+202*Number(j),166,s)});
  save(()=>{c.globalAlpha=.29;c.globalCompositeOperation='soft-light';c.drawImage(I.grain,0,0,845,1510)});
 });
}
function instrument(state,t,down=0){
 c.drawImage(I.case,0,0);key(130+192*3,1096,166,'PRO',down);
 const lit=!state.blank;
 save(()=>{c.shadowBlur=lit?13:0;c.shadowColor='#97ffa59c';digits('63',503,204,1,lit);digits(state.verb,140,491,1,lit);digits(state.noun,503,491,1,lit)});
 let dx=35*sin(.6*t);shade(74,77,686,626,ramp(5+dx,57,684+dx,405,'#cedfc728',[.33,'#b0cfbd0d'],[.34,'#cedfc71a'],[.68,'#b0cfbd05'],'#bbbca505'));
}
