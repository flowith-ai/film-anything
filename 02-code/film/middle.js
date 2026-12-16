// Macro views of continuous-form paper and the display. Labels and instructions
// come from the listing, with whitespace tightened for the camera.
function tractor(x,p=0,col=ink){
 dash(x+57,-40,x+57,1180,'#777369',1.2,8);
 for(let j=-1;j<14;j++){
  let y=(p%85)+j*85;
  circ(x-1,y-1,15,'#fff9e9');circ(x,y+2,14,'#b2ac99');circ(x,y-1,13,col);
 }
}
function listing(t){
 const z=at(t,-.6,4.22);paperBase();
 place(975,528+10*z,-.028+.021*z,1.055-.055*z,()=>{
   c.translate(-960,-540);paperBase(8*z);tractor(64,14);
   for(let i=0;i<16;i++)if(i%2===0)shade(125,214+i*77,1980,77,'#86794712');
   small('APOLLO GUIDANCE COMPUTER',205,100);small('LUMINARY 1A',1120,100);small('PAGE 733',1720,100,ink,'right');
   line(202,142,1750,142,ink,3);small('GENERAL PURPOSE IGNITION ROUTINES',204,211,ink,'left',32);
   const blk=AGC.lines.BURNBABY;
   for(let i=0;i<blk.length;i++){
    let s=blk[i],y=357+76*i;
    if(i==0){shade(183,y-81,532*at(t,.38,.89,'out'),104,hot);mono('BURNBABY',203,y,100,t>.74?light:ink,0)}
    else mono(s.slice(0,16).trim(),203,y,54,ink,-1);
    mono(s.slice(16,24).trim(),819,y,57,ink,-1);mono(s.slice(24),1180,y,57,ink,-1);
   }
   // The large printer's stamp repeats the operative word, not a telemetry claim.
   let hit=at(t,1.14,1.56,'out');
   alpha(hit,()=>place(480,625,-.09,.86+(1-hit)*.35,()=>{
     shade(-320,-131,640,262,paper);rr(-310,-121,620,242,8,red,7);rr(-299,-110,598,220,4,red,2);
     bold('P63',-263,80,222,red,246);line(19,-83,19,86,red,3);
     txt('POWERED',49,-9,66,red,'Display',600,0,'left',218);txt('DESCENT',49,68,66,red,'Display',600,0,'left',218);
   }));
   let stripe=at(t,2.03,3.2);line(1179,990,1180+112*stripe,990,red,5);
 });
}
function timeRail(t,v){
 const x=484;
 cut(130,712,735,181,()=>{
   for(let k=-50;k<=0;k++){
    let px=x+(k-v)*72,y=808;
    const long=k%5==0;
    if(px<110||px>889)continue;
    line(px,y-(long?54:28),px,y,ink,long?4:2);
    if(long)mono(k===0?'0':'−'+abs(k),px,y+51,31,ink,0,'center');
   }
   path([[x-17,721],[x+17,721],[x,751]],red);
   line(x,747,x,817,red,5);
 });
}
function clockScene(t){
 t=Math.max(8,t);
 // Five screen seconds of blank DSKY. Transport speeds up on the return.
 const fast=at(t,14,17.6),v=t<14?t-44:Math.min(-5,-30+(t-14)+21.4*fast), mark=Math.min(-5,Math.floor(v+.0001)),s=AGC.clock[36+mark],alert=t>=17.6;
 let p=at(t,8,17.6),q=at(t,17.4,18.3,'out'),rise=at(t,7.94,8.7,'outQuint');
 paperBase(15*p);tractor(30,10+28*p);
 const r=at(t,19,20.6);
 save(()=>{
  let x=995-75*p-93*q,ang=-.04+.035*p-.035*r;
  place(x+870*(1-rise),-18+70*p-52*q,ang,1.23+.025*p+.24*q,()=>{
    rr(-25,-25,910,1580,54,'#181c1636');instrument(s,t);
  });
 });
 if(!alert){
   small('SECONDS TO IGNITION',155,124);line(152,156,836,156,ink,3);
   
   let time='−'+String(-mark).padStart(2,'0');
   let frac=v-Math.floor(v),lift=t<14?(1-at(frac,0,.16,'out'))*19:0;
   place(482,537+lift,0,1,()=>bold(time,0,0,471,ink,694,'center'));
   const cc=mark<-35?'BURNBABY':s.blank?'BLANKDEX':'CNTDNDEX';
   shade(150,598,668,80,red);mono(cc,175,653,46,light,1.5);mono(s.blank?'TIG-35':mark<-35?'P63':'TIG-30',788,652,35,light,0,'right');
   timeRail(t,v);
   if(s.blank){
     const len=(v+35)/5;
     // Witness mark; one notch of ink per second, even with the DSKY out.
     for(let j=0;j<5;j++){
       let y=572;shade(152+j*134,y,124,8,'#bcb79f');
       shade(152+j*134,y,124*at(5*len,j,j+1),8,red);
     }
   }
   const line1=t<9?'':t<11.5?'The display goes dark.':t<14?'The clock keeps running.':'The display returns.';
   const kt=t<11.5?9:t<14?11.5:14;
   const rev=at(t,kt,kt+.36,'outQuint');
   cut(125,885,755,125,()=>{txt(line1,150,973+110*(1-rev),73,ink,'Display',600,-.6,'left',715)});
 }else{
   let u=t-17.6;
   small('TIG-5',151,128);line(152,160,725,160,ink,3);
   mono('VERB 99',727,127,36,red,.2,'right');
   const words=film.props.request.split(' ');
   for(let j=0;j<3;j++){
    const a=at(u,.105*j,.105*j+.38,'outQuint');let y=408+j*204;
    cut(105,y-196,687,216,()=>bold(words[j],141,y+217*(1-a),263,j===1?red:ink,627));
   }
   line(153,882,738,882,ink,3);mono('5 SECONDS TO IGNITION',151,956,35,ink,1);
   const b=at(u,.7,1.35,'out');
   if(b)place(1179+32*r,838-13*r,-.115,1,()=>{c.scale(1.17,.84);target(0,0,170,b,hot)});
 }
}
function question(t){
 const z=at(t,-.45,4.65),m=at(t,-.32,.8,'outQuint');
 shade(0,0,W,H,ink);
 // Cross-section of the lunar limb. The branch from IGNYET? stops rather than polling.
 place(2310-125*z,523+38*z,-.31+.105*z,1,()=>c.drawImage(I.orb,-1125,-1125,2250,2250));
 save(()=>{
   c.translate(128,109);small('PAGE 738',0,0,paper);small('P63',905,0,paper,'right');line(0,32,905,32,paper,2);
   const title=AGC.lines['IGNYET?'][0].split(' ')[0];
   cut(-11,79,1000,250,()=>bold(title,-8,296+230*(1-m),291,light,907));
   txt('Has the crew responded?',2,404,86,paper,'Display',600,-.8,'left',980);
   const wait=at(t,.72,1.46,'out');
   path([[25,469],[25,469+150*wait],[25+70*wait,469+150*wait]],hot,6);
   if(wait>.86)path([[106,619],[76,603],[76,635]],hot);
   const box=at(t,1.12,1.57,'out');
   cut(130,555,697*box,128,()=>{shade(130,555,675,128,hot);mono('TCF',167,640,48,light,1);mono('WAITABIT',764,651,92,light,-1,'right')});
   const logic=at(t,1.54,2.01,'out');
   cut(110,720,1000,147,()=>{txt('No reply? The engine waits.',133,804+175*(1-logic),69,paper,'Display',600,-.3,'left',922)});
   const waitLine=at(t,1.4,2.6);
   line(805,619,805+111*waitLine,619,hot,6);
   const stop=at(t,2.45,2.79,'out');
   if(stop)line(915,619-26*stop,915,619+26*stop,hot,7);
 });
 // Reseau mark drifts over the image, like a stationary crosshair on an optical printer.
 reg(1593,549,light);reg(1823,102,light);reg(1823,975,light);
}
function answer(t){
 paperBase(0,8*sin(t));
 let s=at(t,-.1,2.18),hit=at(t,1.29,1.41,'out')*(1-at(t,1.57,1.84,'out'));
 cut(904,0,1016,1080,()=>{
  shade(890,0,1040,1080,ink);
  place(1510-28*s,525+20*s,-.159+.044*s,2.26+.38*s,()=>{c.translate(-706,-1096);instrument(AGC.clock[34],t,hit)});
 });
 tractor(40,27*s);small('CREW RESPONSE',156,134);line(156,176,796,176,ink,3);
 const a=at(t,-.03,.46,'outQuint');
 cut(140,270,720,240,()=>bold('PROCEED',146,476+248*(1-a),230,ink,681));
 const keyline=AGC.lines['*PROCEED'];
 mono(keyline[0].replace(/\s+/g,'   '),155,618,42,ink,.1,'left',675);
 mono(keyline[1].trim().replace(/\s+/g,'   '),155,693,42,ink,.1,'left',620);
 const rise=at(t,.75,1.36,'outQuint');
 save(()=>{
   c.beginPath();c.moveTo(156,756);c.lineTo(806,756);c.lineTo(1025,621);c.lineTo(1324,621);
   c.setLineDash([1208*rise,6000]);paint(red,9);
 });
 if(rise>.93)path([[1360,621],[1305,594],[1305,648]],red);
}
function zero(t){
 // A piece of actual air-to-ground radio carries the last two changes.
 const m=t<.5?2:t<1.5?1:0,k=t-(m==2?-.5:m==1?.5:1.5),v=at(t,-.32,2.81);
 const s=AGC.clock[36-m];
 shade(0,0,W,H,ink);
 place(-1470+100*v,1920-150*v,.045,1,()=>c.drawImage(I.limb,0,-2300,4250,2452));
 shade(0,0,W,H,'#10191833');
 save(()=>{c.translate(950,527);c.scale(.914+.087*v,.914+.087*v);
  circ(0,0,407,paper,3);circ(0,0,391,paper,1.3);
  for(let i=0;i<60;i++){
   let a=2*PI*i/60-PI/2;
   let l=(i%5==0?42:16);line(415*cos(a),415*sin(a),(415+l)*cos(a),(415+l)*sin(a),paper,i%5==0?4:1.7);
  }
  let angle=-PI/2+2*PI*(1-(m+1-clamp(k))/3);
  circ(0,0,407,hot,14,-PI/2,angle);circ(407*cos(angle),407*sin(angle),12,hot);
  const p=1-at(k,0,.14,'out');
  place(0,0,0,1+.085*p,()=>{bold(String(m),0,290,833,light,518,'center',0)});
 });
 const corner=(x,title,val,on)=>{
   small(title,x,436,light);line(x,470,x+289,470,light,3);mono(val,x,535,42,light,0);
   if(on){shade(x,582,72,19,hot);shade(x+80,582,209,19,paper)}else{shade(x,582,289,19,'#575b50')}
 };
 corner(137,'CREW','ASTNFLAG',s.crew);corner(1491,'CLOCK','IGNFLAG',s.clock);
 reg(109,104,paper);reg(1811,104,paper);
}
