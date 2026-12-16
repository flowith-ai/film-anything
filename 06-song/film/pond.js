// Aria — all artwork is parameterized in 1920 × 1080 plate coordinates.
function pond(canvas,S,make){
const {sin,cos,PI:P,abs,sqrt,pow,exp,floor,min,max,atan2}=Math,T=P*2,W=1920,H=1080,Z=canvas.width/W;
let c=canvas.getContext('2d'),t=0,bass=0,air=0,seed=7;
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),R=(x,y)=>x+(y-x)*rand(),cl=x=>max(0,min(x,1)),lerp=(a,b,k)=>a+(b-a)*k,e=k=>cl(k)**2*(3-2*cl(k)),ramp=(a,b,v=t)=>e((v-a)/(b-a));
const ice='#fffae2',ink='#152b32',gold='#f4c474',red='#e43619',moss='#507668';
function grad(x,y,u,v,...a){let g=c.createLinearGradient(x,y,u,v);a.forEach((z,i)=>g.addColorStop(i/(a.length-1),z));return g}
function finish(f,s,w=1){if(f){c.fillStyle=f;c.fill()}if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke()}}
function oval(x,y,r,h,f,s,w=1,a=0){c.beginPath();c.ellipse(x,y,r,h,a,0,T);finish(f,s,w)}
function path(p,f,s,w=1){c.beginPath();c.moveTo(...p[0]);for(let i=1;i<p.length;i++){let q=p[i];if(q.length==6)c.bezierCurveTo(...q);else if(q.length==4)c.quadraticCurveTo(...q);else c.lineTo(...q)}finish(f,s,w)}
const line=path;
function put(x,y,a=0,z=1,alpha=1){c.save();c.translate(x,y);c.rotate(a);c.scale(z,z);c.globalAlpha*=cl(alpha)}
function done(){c.restore()}
function arc(x,y,r,a,b,col,w,h=r){c.beginPath();c.ellipse(x,y,r,h,0,a,b);finish(null,col,w)}
function cache(w,h,draw){let save=c,k=make(w,h);c=k.getContext('2d');c.lineJoin=c.lineCap='round';draw();c=save;return k}
function koi(x,y,heading,size,pale,turn=0,opacity=1,shift=0){
 if(opacity<.002)return;
 const wave=t*1.82+.40*sin(t*1.21)+shift+(pale?1.77:0),stroke=.87+bass*.52,beat=sin(wave),tone=pale?'#fffae6':'#ef3819',shade=pale?'#879e99':'#a31b12';
 put(x,y,heading+P+.048*beat,size,opacity);
 const ax=[0],ay=[0],C=[],D=[];
 for(let i=0;i<87;i++){let u=i/50,angle=turn*u+(.045+.435*u*u)*sin(wave-4.55*u)*stroke; C.push(cos(angle));D.push(sin(angle));ax.push(ax[i]+C[i]*10);ay.push(ay[i]+D[i]*10)}
 function pt(a,b){let i=max(0,floor(a*.1)),d=a-i*10;return [ax[i]+C[i]*d-D[i]*b,ay[i]+D[i]*d+C[i]*b]}
 function map(q){let h=[];for(let i=0;i<q.length;i+=2)h.push(...pt(q[i],q[i+1]));return h}
 function line(q,f,s,w){path(q.map(map),f,s,w)}
 const body=[[0,0],[0,-38,65,-86,152,-97],[300,-110,379,-36,510,-25],[524,-13,524,12,510,25],[383,35,305,112,152,97],[65,89,0,37,0,0]];
 put(-26*cos(heading)-32*sin(heading),-32*cos(heading)+26*sin(heading),0,1,.24);line(body,'#061d26');line([[440,-22],[538,0,608,-94,736,-90],[667,-40,671,0,627,8],[701,49,687,97,734,115],[590,83,522,2,440,22]],'#061d26');done();
 // Fins are fans; their ribs share a shifting root, their hems follow the spine.
 for(let side of [-1,1]){
  const fan=(a,b,l,h,tail=false)=>{
   let spread=h*(1+sin(wave*1.1+side*.7+a*.012)*.14),u=side;
   let shape=[[a,u*b],[a+l*.33,u*(b+.42*spread),a+l*.63,u*(b+1.08*spread),a+l,u*(b+spread)],[a+l*.83,u*(b+spread*.82),a+l*(tail?.86:1.13),u*(b+spread*.28),a+l*(tail?.59:.86),u*(b-.07*spread)],[a+l*.46,u*(b-.25*spread),a+l*.2,u*(b-16),a,u*b]];
   let g=grad(...pt(a,b*u),...pt(a+l,(b+spread)*u),shade,pale?'#f9efcfde':'#fb622df0',pale?'#fffce2ae':'#ffb259bf','#fff3c8e6');
   line(shape,g,'#efd9a5',1.6);c.save();c.clip();
   for(let j=0;j<=22;j++){let k=j/22;line([[a,b*u],[a+l*.32,(b+(k-.32)*spread*.77)*u,a+l*.65,(b+(k-.2)*spread*1.25)*u,a+l*1.14,(b+(k-.04)*spread*1.21)*u]],null,j%3?'#ffefbe91':'#76362862',j%3?1.15:1.8)}done();
  };
  fan(460,13,258,106,true);fan(319,43,116,60);fan(130,79,163,104);
 }
 line(body,grad(150,-95,156,97,shade,tone,pale?'#fffefa':'#ff5418',tone,shade),'#462f28',2.3);c.save();c.clip();
 seed=pale?702:534;
 function blot(a,b,w,h,color){let q=[];for(let j=0;j<46;j++){let k=j*T/46,scale=R(.87,1.1)+.15*sin(k*4+.5)+.06*sin(7*k);q.push(pt(a+cos(k)*w*scale,b+sin(k)*h*scale))}path(q,color)}
 if(pale){blot(77,0,48,46,red);blot(69,1,31,37,'#f54920');blot(248,-68,78,63,ink);blot(268,-28,33,21,ink);blot(381,50,54,61,ink);blot(451,-26,32,28,'#e7aa58')}
 else {blot(54,-64,58,29,ice);blot(136,73,49,36,ice);blot(215,-89,69,65,ice);blot(298,62,70,48,ice);blot(355,-57,68,39,ice);blot(451,-14,40,63,ice);blot(254,-94,35,49,ink);blot(320,85,31,57,ink);blot(393,15,18,24,ink)}
 for(let j=0;j<100;j++){let a=R(125,479),b=R(-93,93),z=R(1,5);oval(...pt(a,b),z,z*.77,j%5?'#ffdb7a94':ink)}
 // overlapping, irregular scalloped cuts
 for(let j=-6;j<7;j++)for(let i=0;i<15;i++){
 let a=157+i*24+abs(j%2)*12,b=j*(16.8-9*e(i/14)),h=9.7-4.5*e(i/14),d=R(10,18);
 line([[a,b-h],[a+d,b-h*.58,a+d,b+h*.55,a,b+h]],rand()<.19?'#ffe6a733':null,pale?'#9277465c':'#90251d5a',1.45);
 if(rand()<.8)line([[a-.4,b-h],[a+d*.59,b-h*.62,a+d*.68,b+.6]],null,'#fff7bcaa',1.45);
 }
 line([[142,-4],[264,-9,303,-23*beat,436,0],[320,3,244,23*beat,142,-4]],pale?'#bc98564f':'#aa241e80','#fff2b5a8',1.6);
 for(let j=0;j<26;j++){let a=171+j*9;line([[a,-5],[a+20,beat*10]],null,'#fee6a6af',1)}
 done();
 for(let u of [-1,1]){
 line([[149,85*u],[114,u*84,98,u*57,115,41*u],[112,56*u,150,54*u,155,68*u]],null,pale?'#876746':'#97241a',2.3);
 line([[142,79*u],[122,u*74,109,u*59,116,46*u]],null,ice,1.5);
 line([[49,u*57],[54,43*u,72,43*u,85,48*u]],null,shade,2.7);
 let v=pt(57,u*55);oval(...v,14,9,ink,gold,2.8,u*.46);oval(...pt(54,u*54),4,3,ice);oval(...pt(23,u*22),3.4,2.2,shade);
 line([[10,26*u],[-10,u*49,16,u*(63+beat*12),36,u*(80+beat*9)]],null,'#ffeac0',2.3);
 line([[2,1],[0,7*u,8,21*u,13,29*u]],null,shade,3)
 }
 done();
}
// A block print in three impressions. Pigment density is modelled at six scales.
function inkstone(kind){return cache(W,H,()=>{
 seed=5091;let g=Float32Array.from({length:65536},()=>rand()-.5),pix=c.createImageData(W,H),d=pix.data;
 function n(x,y){let a=floor(x),b=floor(y),fx=x-a,fy=y-b;fx*=fx*(3-2*fx);fy*=fy*(3-2*fy);let j=(a+256*b)&65535;return lerp(lerp(g[j],g[(j+1)&65535],fx),lerp(g[(j+256)&65535],g[(j+257)&65535],fx),fy)}
 let [deep,mid,lit]=[[[11,47,55],[48,108,103],[166,193,163]],[[8,24,41],[21,54,75],[95,147,155]],[[6,15,31],[14,41,57],[55,103,115]]][kind];
 for(let y=0,k=0;y<H;y++)for(let x=0;x<W;x++){
 let u=x/W,v=y/H,sw=n(x*.0025+2,y*.003+3),dy=y+66*sw,coarse=n(x*.004+15,dy*.006),m=n(x*.012+3,dy*.018),fine=n(x*.03,dy*.071),f=n(x*.19,dy*.33),tu=n(x*.063,dy*.78);
 let pigment=.64+.58*(.51-u*.54-v*.48)+.6*sw+.23*coarse+.105*m+.06*fine+.025*f+.027*tu-.32*((u-.5)**2+(v-.5)**2)+.13*sin(v*4.9+u*2.4+sw*2.2);let l=cl(pigment),h=cl((pigment-1)*1.9),grain=(rand()+rand()-1)*6.3+5*f+4*tu;
 for(let j=0;j<3;j++)d[k++]=lerp(lerp(deep[j],mid[j],l),lit[j],h)+grain;d[k++]=255
 }c.putImageData(pix,0,0);
 seed=306;
 for(let i=0;i<270;i++){let x=R(-350,W),y=R(-25,H+25),len=R(28,300),rise=R(-20,25);path([[x,y],[x+len*.27,y-rise,x+len*.82,y+rise,x+len,y+rise]],null,i%3?'#dcd3a30d':'#08152c12',R(.5,1.8))}
 for(let i=0;i<1300;i++){let x=rand()*W,y=rand()*H,w=R(.3,2.1);oval(x,y,2.2*w,w*.5,rand()<.58?'#fffbd82a':'#0f253832')}
})}
const skies=[inkstone(0),inkstone(1),inkstone(2)];
// Foliage plates. Each leaf gets its own radial ribs and a different bitten edge.
function leaf(id){return cache(518,518,()=>{
 seed=52+id*541;c.translate(259,259);let r=223,phase=rand()*T;
 let tones=[['#204844','#527d67','#acc086'],['#1c3939','#315d53','#7b9e7e'],['#473e2b','#95844c','#d4b668'],['#19333c','#30535c','#739394'],['#354d42','#85996a','#c5b879']][id%5];
 function edge(a){return r*(.97+.02*sin(11*a)+.014*sin(a*21+3)+.023*sin(a*6+phase)+.006*sin(a*61)+.012*sin(a*32+4))}
 function loc(a,q=1){let z=edge(a)*q;return [cos(a)*z,sin(a)*z]}
 let outline=[[4,2]];for(let i=0;i<=350;i++){let a=.17+(T-.34)*i/350;outline.push(loc(a,(i==63||i==145||i==224||i==310)?.91:R(.994,1.006)))}outline.push([4,2]);
 path(outline,grad(-120,234,47,-227,...tones),'#ebe09e99',2.6);c.clip();
 for(let j=0;j<27;j++){
 let a=.17+(T-.34)*j/26,b=a+.24;
 let q=[...loc(a+.05,.55),...loc(a-.04,.8),...loc(a,1.03)];
 path([[0,0],q,loc(b,1.02),[0,0]],j%2?'#fff7b516':'#0b283712');
 path([[0,0],q],null,'#112c35a0',3.4);path([[0,-1],q],null,'#f2d88dcb',1.7);
 for(let i=0;i<12;i++){let v=i*.055+.19;path([loc(a,v),[...loc(a+.01,v+.08),...loc(a+.105,v+.135)]],null,'#f1dfa76b',1.05)}
 }
 for(let i=0;i<4600;i++){let x=R(-231,231),y=R(-231,231);oval(x,y,R(.4,2.5),R(.4,1.6),i%4?'#fbf2c114':'#052b3a22')}
 for(let j=0;j<6;j++){let x=R(-150,120),y=R(-145,130),r=R(3,13);oval(x+2,y+4,r*1.08,r,'#112b3b96');oval(x,y,r,r,grad(x,y-r,x,y+r,'#162f36','#ffffff19','#fcf7b5'));oval(x-r*.35,y-r*.4,r*.32,r*.22,'#fffde7')}
})}
const leaves=Array.from({length:5},(_,j)=>leaf(j));
// A white water lily, three ranks of cupped petals and a ring of stamens.
const bloom=cache(504,504,()=>{
 c.translate(252,252);seed=681;
 for(let row=0;row<3;row++)for(let j=0;j<13-2*row;j++){
  let w=R(31,46),l=R(188,231)-row*53,k=R(-26,26);
  put(0,0,j*T/(13-row*2)+row*.31+R(-.08,.08));
  let p=[[0,2],[-w*1.56,-l*.4,-w,-l*.73,k,-l],[w+k*.7,-l*.71,w*1.63,-l*.32,0,2]];
  path(p,grad(-9,0,11,-l,'#b6914e','#eed3a4','#fff2d7','#fffff1'),'#a28855',1.8);
  path([[0,2],[w*1.4,-l*.41,.9*w,-l*.72,k,-l],[k*.63,-l*.52,0,2]],'#fbffff73');
  for(let j=-2;j<=2;j++)path([[0,0],[j*w*.49,-l*.42,j*.29*w,-l*.72,k,-l+.4]],null,'#c8824f5e',1);done()
 }
 oval(0,0,44,44,'#ba5923','#ffe389',2);
 for(let j=0;j<85;j++){put(0,0,j*2.399);let d=sqrt(j/85)*60;path([[0,0],[0,d]],null,'#fcca38',1.5);oval(0,d,4,7,j%3?'#ed9622':'#f0b934','#fee89e',1.2);done()}
});
function lily(x,y,r,j=0,flower=0,rot=0){if(x<-r*2||x>W+r*2||y<-r*2||y>H+r*2)return;
 let d=t*.27+x*.03;put(x+6*sin(d),y+8*cos(d*.83),rot+.04*sin(d),r/220);
 oval(9,20,221,217,'#04192863');c.drawImage(leaves[j%5],-259,-259);done();
 if(flower){put(x-.49*r+6*sin(d),y-.52*r+8*cos(d*.83),rot*.6+.08*sin(d*.56),flower/205);oval(16,25,166,156,'#3c241d42');c.drawImage(bloom,-252,-252);done()}
}
const moon=cache(740,740,()=>{
 c.translate(370,370);seed=831;oval(0,0,355,355,grad(-250,-280,174,340,'#ffeab3','#f7c276','#df8840'));c.clip();
 for(let i=0;i<410;i++){let x=R(-370,370),y=R(-370,370),w=R(15,148),h=R(4,57);c.fillStyle=i%2?'#ffefad0f':'#8942180c';c.fillRect(x,y,w,h)}
 for(let i=0;i<23100;i++){let x=R(-365,365),y=R(-365,365);c.fillStyle=i%2?'#fff8c553':'#83341c32';c.fillRect(x,y,R(1,5),R(.5,2.4))}
 for(let i=0;i<260;i++){let x=R(-390,380),y=R(-360,360);path([[x,y],[x+R(8,98),y]],null,i%3?'#fffbcc67':'#fba45480',R(.8,2.2))}
});
function reflection(x,y,r,loss=0){
 put(x,y,0,r/355);let s=sin(.89*t);arc(0,0,373,.12,3.3,'#ffce80b8',1.7);arc(0,0,388,3.54,5.52,'#ffcea162',1.4);
 for(let j=0;j<53;j++){
 let k=j*14,y=k-370,w=(3+abs(y)*.018+loss*23)*(sin(k*.11+2.1*t)+.78*sin(k*.3-.7*t));let h=min(14,740-k);
 c.drawImage(moon,0,k,740,h,-370+w,y,740,h);
 }
 seed=827;for(let j=0;j<67;j++){
 let yy=R(-340,355),l=R(45,219),xx=sqrt(355*355-yy*yy)*(j%2?1:-1)+R(-78,91),v=.81*t+j*314;
 xx+=22*sin(v);yy+=2*cos(v);let sz=R(.6,3.6)+loss*3;
 path([[xx-l*.6,yy],[xx,yy-sz,xx+l*.6,yy],[xx,yy+sz,xx-l*.6,yy]],j%5?'#102f40d0':'#ffecafcc');
 }done()
}
// Timing comes from energy envelopes, not a fixed metronome.
function level(k,u){let f=min(S[k].length-1,max(0,u*30)),i=floor(f);return lerp(S[k][i],S[k][i+1]||0,f-i)}
function sm(k,x,dt){let a=0;for(let n=0;n<12;n++)a+=level(k,x-dt*n/11)*(12-n);return a/78}
const notes=S.hits.map((u,i)=>{seed=i*4973+9282;return {u,i,x:R(10,W-10),y:R(0,H),l:max(...[0,.033,.067,.10,.133,.17].map(q=>level('loud',u+q))),h:sm('high',u+.17,.16),a:rand()*T}}).filter(n=>n.l>.085);
function ripple(x,y,r,k,alpha=1,press=.8){if(k<=0||k>=1)return;let a=(1-k)**1.35*ramp(0,.08,k)*alpha;
 put(x,y,0,1,a);c.scale(1,press);let rr=4+r*(1-(1-k)**1.55),st=3.25-1.48*k,th=.5*sin(x)+k*.4;
 arc(0,2,rr,0,T,'#0725318c',st*1.6);arc(0,0,rr,.7+th,4.97+th,'#fef1b7df',st);arc(0,0,rr,5.23+th,6.69+th,'#fdf0cba2',st*.89);arc(0,0,rr*.81,-1.91+th,1.1+th,'#c0e2dbb3',st*.7);
 if(k<.33)oval(0,0,4-12*k,3-9*k,'#fff7d6');done()}
// Reed banks printed in the margins; a different depth plane from the current.
function reeds(x,y,a,z,alpha=1){put(x,y,a,z,alpha);seed=7766;
 for(let j=0;j<14;j++){
 let u=R(-230,235),v=R(310,745),tip=R(-190,410)+27*sin(t*.38+j*.2),w=R(10,34),d=u+tip;
 let p=[[u,85],[u+w,-v*.38,d-w*3,-v*.86,d,-v],[d-w*.95,-v*.91,u+w*3,-v*.54,u,85]];
 path(p,grad(u,15,d,-v,'#051e28','#112d36',j%4?'#275054':'#b19a59'),j%4?'#abe2b936':'#eaca797a',1.6);
 path([[u,32],[u+w*2,-v*.43,d-w*2,-v*.86,d,-v]],null,'#efd99540',1.5);
 }done()}
function staves(y,dir,alpha){put(0,y,0,1,alpha);for(let j=0;j<5;j++){
 let a=[];for(let x=-40;x<=W+40;x+=18){let u=x*.0035+dir*t*.134+j*.07;a.push([x,90*sin(u)+22*cos(1.8*u+.56)+j*23+8*sin(x*.014+t*.36)])}
 path(a,null,j===2?'#ffe39ad0':'#f1d08ebf',j===2?2.32:1.84);
 for(let n of notes){let k=(t-n.u)/3.8;if(k<0)break;if(k>1||j!==n.i%5)continue;
 let x=8+floor(n.x/22),len=3+floor(n.h*16);put(0,0,0,1,sin(k*P)**.64);path(a.slice(x,x+len),null,'#ffdfa2',3.3);done()
 }
 }done()}
function petal(x,y,theta,z){put(x,y,theta,z);path([[-26,0],[-9,-17,7,-13,24,0],[12,14,-14,12,-26,0]],grad(-26,0,24,0,'#d9824c','#ffe7b1','#fffce9'),'#eab076',.9);path([[-25,0],[1,2,15,0]],null,'#cf7553',.85);done()}
function drift(n,amount){seed=14;for(let i=0;i<n;i++){
 let x=(R(0,2200)+t*R(11,25))%2200-130,y=R(0,1080)+58*sin(t*.17+i),r=R(.26,1.05);
 put(0,0,0,1,amount);petal(x,y,i*3+t*.23,r);done()
}}
const banks=[
 [[200,49,238,1,0,1],[480,84,145,4,103,2.6],[115,319,95,0,0,-.3],[1780,1111,238,0,0,-1.8],[1500,1030,99,1,0,.2],[1879,781,124,4,63,3.1]],
 [[1760,179,209,1,0,2.9],[1480,110,122,0,0,1.2],[1945,497,136,4,0,-2.3],[44,1087,270,1,0,-1.1],[329,989,112,4,77,-.5]],
 [[-80,24,306,1,0,.2],[230,-128,229,0,0,2.2],[60,372,106,4,54,.5],[1860,1082,289,1,0,-1],[1540,1113,146,3,0,-1.9]],
 [[1920,557,190,3,0,-1.9],[1750,815,125,2,0,.6],[1946,957,162,1,0,1.1],[302,-21,148,1,0,1.6],[19,181,162,2,0,.1]],
 [[75,994,192,1,0,-.1],[340,1112,117,0,0,0],[1772,60,176,3,0,2.2],[1989,260,115,2,0,2.3]],
 [[1652,107,216,1,116,2],[1914,298,146,3,0,-2.54],[1395,30,87,4,0,.85],[209,1057,226,0,0,-1.8],[32,758,122,4,0,-1.3]]];
function fringe(index,dx=0,dy=0){for(let [x,y,...a] of banks[index])lily(x+dx,y+dy,...a)}
// A damselfly on the upper voice: four mica wings and a segmented gilt body.
function skimmer(x,y,a,z,lift){
 let phase=t*21.3;put(x+4+lift*15,y+6+lift*27,a,z,.34);oval(0,0,54,6,'#001b2a');oval(-6,0,21,44,'#07212e');done();
 put(x,y,a,z);for(let i=0;i<11;i++){
  let w=5-i*.23;oval(-i*8,0,5,w,i%2?'#c69550':'#ffe59a','#192b31',1.8)
 }
 for(let j of [-1,1])for(let k=0;k<2;k++){
  put(9-14*k,0,j*(k*.67+.1+.22*sin(phase+1.8*k)*lift));c.scale(1,j*(.85+lift*.14*sin(phase+2*k)));
  let p=[[0,0],[-7,-21,-5,-82,16,-102],[38,-97,30,-40,0,0]];
  path(p,grad(0,0,16,-91,'#ca863356','#f8db916b','#ebf6dcaa','#fff6c480'),'#ffedb0',1.3);
  for(let j=0;j<3;j++)path([[0,0],[11*j-5,-34,13*j-9,-76,16,-102]],null,'#fff4c194',.72);
  for(let j=1;j<10;j++)path([[2,-j*9],[14,-j*9-3,23,-j*9+2]],null,'#fff5c68a',.88);done()
 }
 oval(4,0,19,9,'#253e47','#efd485',2);oval(23,0,8,12,'#cb8034','#f9d68e',2);for(let j of [-1,1])oval(25,7*j,5,5,'#092b32','#ffd994',1);done()
}
// Torn bits of the very same disc flow between the two separated swimmers.
function shards(p,way){seed=142;for(let j=0;j<105;j++){
 let q=R(-.2,1.2),yy=R(-1,1),k=way*(q-.5),x=W*q-165*way*(p-.5),y=550+sin(5*k+2.7*p-1.8)*272+118*yy+R(-60,60),w=R(4,83);
 let z=.5+.48*sin(t*1.13+q*7+yy*3+j*.17);put(x,y,.028*sin(q*6),1,.19+.68*z);
 path([[-w,0],[0,-R(.7,5)*z],[w,0],[3,R(.5,4)*z]],j%4?'#e7b565':'#ffe3a6');done()
}}

const cuts=[0,14.567,28.233,41.7,60.167,74.967,88.767,102.8,116.733,135.4,148.67,160.6,174.667,189.267,205.3,221.23,233.667,247.667,270.433,287.7,299.52];
return function paint(sec){
 t=min(299.519,max(0,sec));const i=cuts.findIndex(n=>n>t)-1,d=t-cuts[i],v=d/(cuts[i+1]-cuts[i]),p=.54*v+.46*e(v);
 bass=sm('low',t,.58);air=sm('high',t,.29);
 seed=1000+i;c.setTransform(Z,0,0,Z,0,0);c.lineCap=c.lineJoin='round';c.drawImage(skies[0],0,0);
 const dusk=ramp(79,142),rain=ramp(147.8,150.67)*(1-ramp(211,225)),blue=ramp(113,166)*(1-ramp(276,298));
 if(dusk){c.globalAlpha=dusk*(1-ramp(275,299)*.92);c.drawImage(skies[1],0,0)}if(blue){c.globalAlpha=blue;c.drawImage(skies[2],0,0)}c.globalAlpha=1;
 let edge=()=>{},after=()=>{};
 function fish(x,y,a,z,white=0,bend=0){
  let l=150*z;for(let side of [1,-1]){
   put(x,y,a,z,.43);for(let j=0;j<3;j++){
    let b=side*(60+j*15+5*sin(t*1.7+j));path([[18,side*21+j*1.5],[-38,b*1.37,-165,b*2.2,-349,b*2.45]],null,j?'#d6e5c674':'#fee198b4',2-j*.4)
   }done()
  }
  koi(x,y,a,z,white,bend)
 }
 function wide(x,y,rot,z){let rad=351*z;for(let j of [0,1]){let a=rot+j*P;fish(x+rad*cos(a),y+rad*sin(a),a+P*.5,.89*z,j,-1.16)}}
 function pass(w=0){let side=w?-1:1;let x=lerp(847,1572,p),y=lerp(629,446,p)+39*sin(4*p);
  staves(w?258:564,side,.42);fish(w?W-x:x,y,w?P+.22:-.22,1.76-.67*p,w,side*(-.22+.4*p));
  edge=()=>{fringe(w?1:0,side*(67-184*p),33*p);drift(6,.81)}
 }
 switch(i){
 case 0:case 5:pass(i===5?1:0);break;
 case 1:case 6:{let w=i===6,a=lerp(-1.33,.51,p),x=920+523*cos(a),y=557+371*sin(a);staves(299,1,.32);
  fish(w?W-x:x,y,w?P-atan2(371*cos(a),-523*sin(a)):atan2(371*cos(a),-523*sin(a)),.85,w,w?.93:-.93);
  edge=()=>{fringe(w?0:2,0,128*p-50);lily(w?1385:535,706-130*p,260,1,139,2.1);drift(8,1)};break}
 case 2:case 7:{let w=i===7;let m=lerp(670,1300,p);staves(506,-1,.62);fish(w?m:W-m,lerp(372,666,p),w?.41:P-.41,2.08-.41*p,w,w?.12:-.12);
 edge=()=>{reeds(w?1665:245,1377,w?-.67:.67,1.8);drift(9,1)};break}
 case 3:case 8:{let w=i===8;staves(400-90*p,1,.31);let a=-.18+.39*sin(p*5.3);fish(200+1560*p,514+125*sin(p*5.3-1.56),a,.68,w,-.25*cos(p*5.3));
 if(w)fish(2020-1600*p,821-160*p,P+.13,.58,0,-.14);
 edge=()=>{fringe(3,-170*p);reeds(-65,1251,.46,1.32);drift(11,.8);if(!w){let xx=826+920*p+101*sin(9*p),yy=316+235*p-93*sin(11*p);skimmer(xx,yy,.36-.63*sin(10*p),.68,.68+air*.3)}};break}
 case 4:case 9:{staves(481,1,.23);let w=i===9;fish(955+1320*p,328+165*p,.29,.88,w,-.17);
 if(w)fish(751-1180*p,811-161*p,P+.19,.9,0,-.21);
 edge=()=>{lily(421-90*p,376+102*p,233,1,171,-.2);lily(70,198+115*p,164,0,0,.82);fringe(4,60,0);drift(10,1);if(!w){let k=e(p*1.45);skimmer(lerp(1320,411,k)-90*p,lerp(232,267,k)+102*p+76*sin(k*P*2),P+.47*sin(k*P*2)-.46,1.02,.94-.91*k)}};break}
 case 10:{reflection(931,521,392+p*114,.5+p*.5);fish(658-1150*p,369-340*p,P+.35,1,1,.36);fish(1304+1120*p,788+283*p,.19,.93,0,.18);
 edge=()=>{fringe(4);reeds(2140,1110,-.78,1.1)};break}
 case 11:{shards(p,-1);staves(470,1,.29);fish(1272-1060*p,242+710*p,2.65,1.41,0,.21);edge=()=>{reeds(-50,1360,.45,1.65);reeds(1724,1165,-.25,1.18);fringe(3)};break}
 case 12:{shards(p,1);reflection(212-302*p,189,287,.7);fish(440+1120*p,764-564*p,-.47,1.07,1,-.24);
 edge=()=>{fringe(2);reeds(1604,1410,-.05,1.06)};break}
 case 13:{shards(p,-1);let a=p*T*.46+P*.46;staves(562,-1,.46);fish(960+676*cos(a),546+338*sin(a),atan2(338*cos(a),-676*sin(a)),.78,0,-.83);
 edge=()=>{lily(902+160*p,541,215,3,0,-1);lily(1162+156*p,350,103,1,0,2.56);fringe(1)};break}
 case 14:{shards(p,1);reflection(1560-500*p,720-240*p,252-90*p,.8);fish(661+552*p,760-757*p,-.77,1.28,1,.12);edge=()=>{reeds(1613,1121,-.57,1.36);reeds(-178,767,.63,1.13);fringe(0,0,148)};break}
 case 15:{staves(430,1,.43);fish(218+749*p,570-132*p,-.14,.99,0,-.27);fish(1772-777*p,448+153*p,P-.12,.94,1,-.26);edge=()=>{fringe(4,0,94*p);drift(8,.97)};break}
 case 16:{staves(606,1,.29);fish(935+976*p,411-137*p,-.13,1.49,0,-.15);fish(994-923*p,744+47*p,P-.045,1.47,1,-.18);edge=()=>{fringe(2,-86*p,0);drift(6,.79)};break}
 case 17:{let k=(t-247.667)/40.033;let a=-.68+k*T*.92,scale=1-.15*sin(P*k);
   reflection(960,540,218*scale,.045);wide(960,540,a,scale);edge=()=>{fringe(4,-47*k,0);drift(9,.89)};break}
 case 18:{let a=-.68+(t-247.667)/40.033*T*.92,h=e((p-.16)/.84),sc=.854+.085*p;
   put(0,0,0,1,1-h);reflection(960,540,218*sc,.07+1.7*h);done();staves(342,1,.34*h);
   for(let j=0;j<2;j++){
     let q=a+j*P,heading=q+P*.5-T;let f=sin(P*h);
     fish(lerp(960+351*sc*cos(q),1399-180*j,h)+(j?198:-90)*f,lerp(540+351*sc*sin(q),342+331*j,h)+(j?91:-76)*f,lerp(heading,-.22,h),lerp(.89*sc,1.08-j*.07,h)-.06*f,j,lerp(-1.16,-.15,h));
   }edge=()=>{fringe(4,-27-31*p,0);drift(9,.88)};break}
 case 19:{staves(338,1,.28);fish(1050+428*p,435-106*p,-.22,1.12-.13*p,0,-.06);fish(901+421*p,739-105*p,-.22,1.03-.11*p,1,.15);edge=()=>{fringe(5,-73*p,0);drift(9,.9)};break}
 }
 // Every audible attack prints a ring of its own, including the quiet pickups.
 for(let n of notes){let dt=t-n.u;if(dt<0)break;if(dt>4.45)continue;
 let life=2.08+n.l*2.32,k=dt/life,amp=.67+.31*n.l;
 ripple(n.x,n.y,75+n.l*129,k,amp,.78);
 if(n.h>.105)ripple(n.x,n.y,50+n.l*103,(dt-.21)/life,amp*.76,.78);
 if(rain>0){seed=n.i+520;for(let j=0;j<6;j++)ripple(rand()*W,rand()*H,R(50,190),(dt-j*.077)/3.1,rain*amp*.82,.81)}
 }
 if(rain>.02){seed=715;put(0,0,0,1,rain);for(let j=0;j<56;j++){
 let flow=R(627,930)*t+R(0,1200),q=flow%1340,x=R(-150,2350)-q*.375,y=q-140;path([[x,y],[x-22,y+59]],null,'#e3f8e73d',R(.65,1.64))
 }done()}
 edge();
}
}
if(typeof module!=='undefined')module.exports=pond;
