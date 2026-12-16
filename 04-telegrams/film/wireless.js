const paper=new Image();paper.src='art/paper.jpg';film.wait(paper.decode());film.wait(document.fonts.load('90px Caslon'));film.wait(document.fonts.load('32px Plex'));
const start=[0,5,10,15,20,24,31,35,39,45,50,57];
const copy=[['ABOUT NOON','BALTIC   /   TITANIC','Wish you and Titanic','all success.'],['5.35 P.M.','CALIFORNIAN   /   TITANIC','Three large bergs 5 miles','to southward of us.'],['9.05 P.M.','CALIFORNIAN   /   TITANIC','We are stopped and','surrounded by ice.'],['9.05 P.M.','TITANIC   /   CALIFORNIAN','Shut up. I am busy.','I am working Cape Race.'],['10.13 P.M.','LOOKOUT   /   BRIDGE','Iceberg','right ahead.'],['10.25 P.M.','TITANIC   /   ALL SHIPS','C.Q.D.','Have struck an iceberg.','Immediate assistance required.'],['ABOUT 10.35 P.M.','CARPATHIA   /   TITANIC','Steaming full speed','toward you.'],['','FRANKFURT   /   TITANIC','What is the matter?'],['','TITANIC   /   CAPE RACE','Sinking by the head.','Women are being put off','in the lifeboats.'],['11.47 P.M.','TITANIC   /   ALL SHIPS','Engine room','getting flooded.'],['12.27 A.M.','VIRGINIAN',"Titanic’s signals blurred,",'and ended abruptly.']];
const snippets=['WISH','BERGS','ICE','BUSY','','CQD CQD','SPEED','WHAT','SINKING','FLOODED','TITANIC'];
let code=Object.fromEntries([...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map((l,i)=>[l,'.- -... -.-. -.. . ..-. --. .... .. .--- -.- .-.. -- -. --- .--. --.- .-. ... - ..- ...- .-- -..- -.-- --..'.split(' ')[i]]));
let pulses=snippets.map((s,i)=>{let a=[],u=.12,d=i===5?.069:i===10?.073:.065;for(let l of s){if(l===' '){u+=4*d;continue}for(let c of code[l]){let w=c==='.'?1:3;a.push([u,w*d,w]);u+=(w+1)*d}u+=2*d}return a});
let cache={};const plate=(k,fn)=>cache[k]??(cache[k]=fn());
function berg(x,y,s,id,alpha=1){g.save();g.globalAlpha=alpha;g.drawImage(plate('berg'+id,()=>iceberg(id)),x,y-626*s,1100*s,660*s);g.restore()}
function ship(x,y,s,angle,night,t,smoke=true){g.save();g.translate(x,y+sin(t*1.3)*2);g.rotate(angle+.0015*sin(t));g.scale(s,s);if(smoke)for(let a of [489,694,899]){for(let i=0;i<42;i++){let j=(i+t*3)%42;g.globalAlpha=.24*(1-j/42);ell(a-15-12*j,-254-4.6*j+6*sin(j*.36+t),31+j*2,5+j*.64,night?'#07121c':'#4e5a5e')}}g.globalAlpha=1;g.drawImage(plate('liner'+night,()=>liner(night)),-20,-391,1640,426);g.restore()}
function radio(x,y,u,i){if(!pulses[i].length)return;g.save();for(let [a,d,w] of pulses[i]){let age=u-a;if(age<0||age>3.8)continue;g.globalAlpha=.65*(1-age/3.8)**2*(i===10?1-at(u,1.45,2.35):1);g.strokeStyle=i<2?rust:gold;g.lineWidth=w==1?1.4:3;g.beginPath();g.arc(x,y,6+age*218,-2.46,-.68);g.stroke();if(age<d)dot(x,y,7,gold)}g.restore()}
function txt(s,x,y,size,col,mono=false,ls=0){g.font=size+'px '+(mono?'Plex':'Caslon');g.letterSpacing=ls+'px';g.fillStyle=col;g.fillText(s,x,y);return g.measureText(s).width}
function type(i,u,t){let [clock,route,...text]=copy[i],x=132,y=i===5?94:117,color=i<2?ink:pale,accent=i<2?'#833323':gold;
if(i===10){g.globalAlpha=1-at(u,5.15,5.74)}
if(clock){let d=i===0?'14 APRIL 1912    /    ':i===10?'15 APRIL 1912    /    ':'';txt(d+clock+(i===0?'    /    NEW YORK TIME':''),x,y,30,color,true,2)}
let a=route.split('   /   '),w=txt(a[0],x,y+80,37,accent,true,3);if(a[1]){let b=x+w+25;line(b,y+67,b+63,y+67,accent,3);path(`M${b+46} ${y+57}l18 10 -18 10`,accent,3);w+=112+txt(a[1],b+87,y+80,37,accent,true,3)}
let dx=x+w+36;for(let [p,d,k] of pulses[i]){if(p>u||(i===10&&p>=2.35))break;r(dx,y+63,9*k,8,accent);dx+=9*k+8}
let sy=y+198;for(let j=0;j<text.length;j++){let size=i===4?121:i===5?j===0?110:75:i===8?78:i===9?105:90;let alpha=g.globalAlpha,show=at(u,j*.32,j*.32+.3);if(i===0&&j===0)show=1;if(i===10&&j===1)show=at(u,2.35,2.65);g.globalAlpha*=show;txt(text[j],x-3,sy+(1-show)*10,size,i===5&&j===0?gold:color,false,-1.6);sy+=size*1.11;g.globalAlpha=alpha}g.globalAlpha=1
}
film.seek=t=>{
let i=Math.max(0,Math.min(10,start.findLastIndex(v=>v<=t))),u=t-start[i],v=u/(start[i+1]-start[i]),q=at(v,-.22,1.22),n=i===0?0:i===1?1:i<=5?2:3,H=[783,718,735,825,790,840,755,736,770,780,767][i];
g.drawImage(plate('sky'+n,()=>sky(n)),-40-v*84,0);if(n<2){let x=i?1410:1515,y=i?645:388;dot(x-50*q,y,157,i?'#ffdf99':'#fff2cc');for(let j=0;j<9;j++)r(x-225-50*q,y+75+j*9,460,j/2+1,i?'#efa96c':'#ebdec0')}
function waves(j){let shift=(u*(j+1)*12+62*j);g.drawImage(plate('water'+n+j,()=>water(n,j)),-23-shift,H-28+[0,67,152,235][j]+sin(t*1.2+j)*4)}
if(i===2||i===4){berg(78-q*61,H,.16,1,.68);berg(671-60*q,H,.27,2,.8)}
waves(0);
switch(i){
case 0:ship(85+212*q,838,.91,0,false,t);radio(85+212*q+1217,548,u,i);break;
case 1:berg(1070-90*q,763,.72,1);berg(190-q*130,775,.32,2);berg(659-110*q,763,.35,3);break;
case 2:berg(1170-120*q,778,.78,2);berg(425-100*q,768,.19,3,.8);for(let j=0;j<14;j++){let x=j*140-60*q,y=753+sin(j)*14;path(`M${x} ${y}l19 -12 27 2 18 -12 13 10 49 11Z`,salt)}break;
case 3:ship(-1320-180*q,906,1.97,0,true,t);radio(1314-180*q,269,u,i);break;
case 4:berg(980-290*q,850,1.26+.11*q,1);ship(-2920+240*q,1005,2.28,0,true,t,false);break;
case 5:{let s=.93-.09*q,x=229+100*q;ship(x,905,s,.013,true,t,false);radio(x+1337*s,905-306*s,u,i);break}
case 6:for(let a=0;a<70;a++){let x=(a*71+2140-450*q)%2140,y=640+sin(a*4)*105;line(x,y,x+25+80*sin(a),y-2,'#88aabb66',2)}radio(1570,680,u,i);break;
case 7:ship(1270+18*q,763,.3,.015,true,t,false);radio(1672,669,u,i);break;
case 8:ship(824+36*q,770+12*q,.62,.053+.014*q,true,t,false);break;
case 9:ship(-1920-180*q,520+148*q,2.05,.157+.021*q,true,t,false);break;
case 10:if(u<2.35){g.save();g.globalAlpha=1-at(u,1.45,2.35);radio(1500,764,u,i);g.restore()}break;
}
if(i!==9)waves(1);
else {g.save();g.translate(0,-100*q);waves(1);g.restore()}
if(i===8){g.save();g.translate(860-260*q,740+sin(t*2)*8);g.rotate(sin(u*1.8)*.025);g.drawImage(plate('boat',boat),0,0,602,246);g.restore()}
waves(2);waves(3);
if(i===6){let rand=film.rand(544);for(let j=0;j<3100;j++){let a=(rand()+u*.34)%1,b=rand()-.5,z=a**1.8,x=974+(b*1250+55*sin(13*a+u))*(.05+z),y=755+375*z+rand()*a*19;g.globalAlpha=(.05+.8*a)*rand();ell(x,y,rand()*32*a+2,rand()*3*a+.8,j%4==0?sea:salt)}g.globalAlpha=1}
if(i===5){txt('41.46 NORTH    /    50.14 WEST',134,1004,32,pale,true,2)}
if(i===9)r(0,0,1920,610,grad(0,610,'#041622ee','#041622cd','#04162200'));if(i===4||i===3){let shade=g.createRadialGradient(360,270,180,360,270,770);shade.addColorStop(0,'#051727de');shade.addColorStop(1,'#05172700');r(0,0,1230,1080,shade)}type(i,u,t);g.save();g.globalCompositeOperation='overlay';g.globalAlpha=.36;g.drawImage(paper,-32-i*9,-16-i*7);g.restore();
}
