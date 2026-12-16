// Relief-print plates. A unit on the liner is 1/1600 of its length.
let g=document.querySelector('canvas').getContext('2d'),ctx=g;
const ink='#0a202b',deep='#051825',pale='#f9ecd0',gold='#ffbc62',sea='#386578',salt='#aed2c9',rust='#ac4329',sin=Math.sin,cos=Math.cos,pi=Math.PI,at=film.at;
const r=(x,y,w,h,f)=>{g.fillStyle=f;g.fillRect(x,y,w,h)}, path=(p,f,l=0)=>{let a=new Path2D(p);if(l){g.strokeStyle=f;g.lineWidth=l;g.stroke(a)}else{g.fillStyle=f;g.fill(a)}},line=(x,y,X,Y,c,w=1)=>{g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.strokeStyle=c;g.lineWidth=w;g.stroke()},dot=(x,y,s,c)=>{g.beginPath();g.arc(x,y,s,0,pi*2);g.fillStyle=c;g.fill()},ell=(x,y,w,h,c)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,0,0,pi*2);g.fill()},grad=(y,h,...colors)=>{let gp=g.createLinearGradient(0,y,0,h);colors.forEach((c,i)=>gp.addColorStop(i/(colors.length-1),c));return gp};
function make(w,h,fn,k=1){let a=document.createElement('canvas');a.width=w*k;a.height=h*k;let old=g;g=a.getContext('2d');g.scale(k,k);fn();g=old;return a}
function liner(night){let rand=film.rand(531),dark=night?'#04121e':ink,w=night?'#a8b5aa':'#fff1ce',mid=night?'#244153':'#56717a',lamp=night?'#ffd987':dark;
function rail(x,X,y,h=10){for(let i=x;i<X;i+=9)line(i,y,i,y-h,dark,1.5);for(let i=0;i<3;i++)line(x,y-i*h/2,X,y-i*h/2,dark,1.3)}
return make(1640,426,()=>{g.translate(20,391);
for(let i=0;i<4;i++){let x=489+i*205;for(let j=-1;j<2;j+=2){line(x-14,-230,x+90*j,-134,mid,1.3);line(x-15,-226,x+66*j,-134,dark,1)}g.save();g.translate(x,-145);g.transform(1,0,.128,1,0,0);r(-33,-110,66,116,dark);r(-31,-79,62,83,night?'#bc7440':'#db793e');r(-31,-78,15,79,night?'#7f4d37':'#b45735');r(17,-78,8,80,night?'#e4994b':'#ffb95e');for(let a=0;a<24;a++)r(-30+a*2.5,-77,1,77,'#361b222f');for(let a=-102;a<0;a+=14)r(-32,a,65,1.2,'#00192677');ell(0,-110,33,3,dark);r(-32,-107,63,1,mid);line(29,-108,29,0,mid,1);g.restore()}
// Marconi aerial, two masts, shrouds and crows nest
for(let x of [248,1354]){let h=x===248?352:365;path(`M${x-6} -85l-15 -${h-85}h3L${x+5} -85Z`,dark);for(let j of [-196,-92,76,118])line(x-16,-h+42,x+j,-99,dark,1.25);for(let j=0;j<7;j++)line(x-10,-220,x-43+j*5,-102,dark,1);line(x-43,-h+41,x+14,-h+41,dark,3);if(x>300){path('M1335 -220h26l-4 13h-17Z',dark);r(1337,-219,22,3,w)}else path('M228 -350q-19 9 -39 3l14 10 -14 8 39 -5Z',rust)}
for(let j=0;j<3;j++)path(`M231 ${-310+j*4} Q780 ${-275+j*6} 1337 ${-323+j*4}`,dark,1);line(757,-287,795,-161,dark,1);
// tiers of promenade and bridge
for(let [x,X,y,h] of [[118,1480,-93,25],[275,1315,-116,25],[323,1299,-143,28],[376,1246,-156,15],[1118,1279,-167,23]]){
r(x,y,X-x,h,w);r(x,y,X-x,2,dark);r(x,y+h-3,X-x,3,mid);rail(x,X,y,7);
for(let a=x+6;a<X-6;a+=12){let wide=y===-143&&a<841;r(a,y+5,wide?10:7,h-9,dark);if(night&&rand()>.23)r(a+1,y+6,wide?8:5,h-11,rand()>.65?'#e59143':lamp);if(wide)r(a+1,y+12,9,2,mid)} }
for(let x of [328,386,564,634,780,853,986,1052,1150,1216]){path(`M${x-27} -164h52l-8 10h-38Z`,dark);path(`M${x-25} -163h48l-7 6h-34Z`,w);for(let a of [x-20,x+20])path(`M${a} -151v-15q0 -8 6 -8`,dark,2)}
for(let x of [149,189,295,419,544,691,748,927,960,1150,1460]){let y=x<300||x>1399?-95:-157;r(x,y-17,6,19,dark);ell(x+4,y-17,6,5,dark);r(x,y-15,3,14,w)}
rail(7,148,-91);rail(1445,1597,-110);line(34,-86,24,-156,dark,3);path('M24 -155q-12 8 -39 1v18q22 5 42 -4Z','#9b3823');line(24,-155,147,-95,dark,1);line(1534,-100,1531,-150,dark,3);line(1531,-150,1595,-110,dark,1);
let hull='M0 -99Q46 -94 117 -94L118 -78H271V-96H1324V-85H1442V-103Q1501 -101 1600 -115L1585 -14Q1573 10 1545 16H140Q118 12 110 -13L62 -36Q14 -48 0 -99Z';g.save();g.clip(new Path2D(hull));r(0,-120,1600,142,dark);for(let j=-120;j<0;j+=9)r(0,j,1600,1,'#b6c3b31f');for(let j=0;j<1100;j++){let a=rand()*1600,y=rand()*89-89;line(a,y,a+rand()*16,y,'#7da59930',.7)}
path('M0 -94Q470 -66 1136 -76Q1392 -79 1600 -109',night?'#bc7039':'#ecab44',3);path('M0 -22Q620 18 1600 -14V40H0Z',night?'#6c3631':rust);
for(let j=0;j<3;j++)for(let x=40;x<1530;x+=14){if(rand()<.13)continue;let y=-66+16*j-13*((x-730)/800)**2;dot(x,y,2.5,rand()<.48&&night?lamp:mid)}g.restore();dot(1565,-77,6,mid);dot(1565,-77,3,dark);g.font='10px Plex';g.fillStyle=w;g.fillText('TITANIC',1501,-84);
},2)}
function iceberg(id){let rand=film.rand(id*11+102);return make(1100,660,()=>{
let tops=[[0,612],[64,561],[110,495],[147,480],[202,318],[263,280],[300,211],[382,192],[422,135],[489,125],[526,54],[595,27],[628,65],[674,69],[731,241],[769,229],[811,302],[869,328],[949,480],[988,482],[1034,573],[1100,616]].map(([x,y],i)=>[x,Math.min(615,y+rand()*32+(id==1?0:95*sin(.6*i+id)))])
let bands=tops.map(([x,y])=>[Math.max(0,x-64+rand()*60),y+(615-y)*(.28+rand()*.36)]),foot=tops.map(([x,y])=>[x+70*rand()-25,640]);
for(let layer=0;layer<2;layer++){
let t=layer?bands:tops,b=layer?foot:bands;for(let i=1;i<t.length;i++){
let fill=['#d5e6d4','#c4dedd','#84b0b6','#6395ac','#3f6e86','#22516b','#13384c'],j=Math.min(6,Math.max(0,Math.floor((i<11?1:3)+rand()*2+(layer?1:-1)+(i%3==0?1:0))));let p=[t[i-1],t[i],b[i],b[i-1]];g.save();let poly='M'+p.join('L')+'Z';path(poly,fill[j],2);path(poly,fill[j]);g.clip(new Path2D(poly));let [x,y]=t[i],dx=b[i][0]-x,dy=b[i][1]-y;for(let a=-210;a<200;a+=2+rand()*3){let v=rand()*.42;line(x+a+dx*v,y+dy*v-135,x+a+dx+rand()*18,650,'#09243c39',rand()*3);line(x+a,y-157,x+a+dx,y+dy*rand(),'#ffffe864',1.5)}g.restore()}}
for(let i=1;i<tops.length;i++){let [x,y]=tops[i];line(...tops[i-1],x,y,'#edf1d8',4);if(i%3==0)path(`M${x} ${y}l-42 152 17 -22 -25 126 11 -101 -18 24Z`,'#09293e7f')}
},1.5)}
function sky(n){let rand=film.rand(42);return make(2150,1080,()=>{
r(0,0,2150,1080,grad(0,820,...[[ '#9fbfc0','#f3e4c3','#ffe1a2'],['#c59c71','#f8cd8d','#e69857'],['#041725','#0c2d41','#457081'],['#041622','#082337','#1e4052']][n]));
if(n>=2){for(let i=0;i<1200;i++){let x=rand()*2150,y=rand()*790;g.globalAlpha=(.12+rand()*.68)*(x<1170&&y<500?.32:1);dot(x,y,rand()**5*1.85+.5,pale)}g.globalAlpha=1}
for(let i=0;i<65;i++){let x=rand()*2450-200,y=rand()*430+330;let w=rand()*345+65;g.globalAlpha=rand()*.12;for(let j=0;j<16;j++){let a=rand(),b=rand();ell(x+w*(a-.5),y+25*b,w*.54*(1-b)+7,rand()*3+.6,n<2?pale:'#8fbfc7')}}g.globalAlpha=1;
for(let y=500;y<900;y+=5)line(0,y,2150,y,n<2?'#7044221a':'#131d2f35',.6+2*(y-500)/400)
})}
function water(n,i){let rand=film.rand(933+i);return make(2592,460,()=>{let p='M0 460V30';let h=x=>28+(2+i*2)*(sin(x*.028+i)+.46*sin(x*.063+i)+.31*cos(x*.101));for(let x=0;x<2600;x+=6)p+=`L${x} ${h(x)}`;p+='V460Z';let f=[['#557d84','#356073','#174253','#0f3042'],['#6a6961','#355363','#203d4e','#102f40'],['#234657','#163447','#0b2639','#061d2b'],['#163649','#0b2739','#061d2c','#04141e']][n][i];path(p,f);g.clip(new Path2D(p));for(let j=0;j<2300;j++){let x=rand()*2630,y=rand()*435+25,w=5+rand()**3*102;g.globalAlpha=rand()*(n<2?.7:.48);let c=rand()<.59?ink:n<2?pale:'#5a8891';path(`M${x} ${y}q${w*.38} ${-rand()*(5+i)} ${w} -1q${-w*.6} ${rand()*(2+i)} -${w} 1`,c)}g.globalAlpha=1;for(let j=0;j<140;j++){let x=rand()*2590;line(x,h(x),x+rand()*32,h(x+10),n<2?'#ffedc4bd':'#75a3a878',2)}
})}
function boat(){return make(660,270,()=>{path('M12 145Q340 180 642 129L588 204Q330 237 70 216Z',deep);path('M12 145Q340 180 642 129L630 145Q340 193 24 156Z','#7799a0');for(let i=0;i<4;i++)path(`M${42+i*10} ${166+12*i}q260 40 ${580-i*18} -8`,'#426071',2);let rand=film.rand(3);for(let i=0;i<16;i++){let x=87+i*31,y=rand()*26+82;dot(x,y,13,deep);path(`M${x-23} 164q0 -50 22 ${y-158}q23 0 23 ${161-y}Z`,deep);if(i%4==1)line(x-18,y,x+17,y-2,deep,6)}for(let x of [124,326,506]){line(x,114,x-112,231,deep,6);line(x-93,212,x-122,242,deep,13)}line(555,160,555,89,deep,5);r(548,84,16,20,gold);dot(556,94,6,pale)})}
