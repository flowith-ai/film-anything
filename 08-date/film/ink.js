// Stage coordinates are always 1080 × 1920, including for drafts.
const W=1080,H=1920,PI=Math.PI,T=PI*2,{sin,cos,abs,pow,sqrt,min,max,exp,hypot}=Math;
const {at,span,clamp,lerp:mix,keys}=film;
const main=document.querySelector('canvas');let c=main.getContext('2d',{alpha:false});
let plates={},lamp,fibre,clouds=[];
const {rand}=film, r=rand(210040), add=(g,list)=>{for(let [p,col]of list)g.addColorStop(p,col);return g};
const theme={ivory:'#fff0ce',gold:'#eebe67',pale:'#ffe6a8',russet:'#a94323',ink:'#0a1930',deep:'#061428',blue:'#214760'};
const {ivory,gold,pale,ink,blue}=theme;
function raster(w,h,draw){const p=document.createElement('canvas'),was=c;p.width=w;p.height=h;c=p.getContext('2d');c.lineCap='round';c.lineJoin='round';draw();c=was;return p}
const path=s=>typeof s==='string'?new Path2D(s):s;
function paint(p,f,b,l=1){p=path(p);if(f){c.fillStyle=f;c.fill(p)}if(b){c.strokeStyle=b;c.lineWidth=l;c.stroke(p)}}
function line(x,y,x1,y1,b,l){c.beginPath();c.moveTo(x,y);c.lineTo(x1,y1);c.lineWidth=l;c.strokeStyle=b;c.stroke()}
function oval(x,y,w,h,col,stroke,l){let p=new Path2D();p.ellipse(x,y,w,h,0,0,T);paint(p,col,stroke,l)}
const grad=(x1,y1,x2,y2,...cols)=>add(c.createLinearGradient(x1,y1,x2,y2),cols.map((v,i)=>[i/(cols.length-1),v]));
function light(x,y,rad,col,a=1){if(rad<=0||a<=0)return;c.save();c.globalAlpha*=clamp(a);c.fillStyle=add(c.createRadialGradient(x,y,0,x,y,rad),[[0,col+'ff'],[.2,col+'ab'],[.55,col+'3a'],[1,col+'00']]);c.fillRect(x-rad,y-rad,rad*2,rad*2);c.restore()}
function poly(pts,f,b,w){let p=new Path2D;p.moveTo(...pts[0]);for(let a=1;a<pts.length;a++)p.lineTo(...pts[a]);p.closePath();paint(p,f,b,w);return p}
function texture(alpha=0.19,x=0,y=0,w=W,h=H){c.save();c.globalAlpha*=alpha;c.globalCompositeOperation='overlay';c.drawImage(plates.fibre,x,y,w,h);c.restore()}
function star4(x,y,sz,col,ratio=.7){c.save();c.translate(x,y);c.scale(sz*ratio,sz);paint('M0 -1 Q.075 -.11 1 0 Q.08 .12 0 1 Q-.07 .15 -1 0 Q-.13 -.12 0 -1',col);c.restore()}
// Red maple leaves printed on the lantern, each composed of individual knife cuts.
function leaf(x,y,k,a,colour){c.save();c.translate(x,y);c.rotate(a);c.scale(k,k);
 for(let i=-3;i<=3;i++){
  c.save();c.rotate(i*.65);let q=[1,.9,.71,.43][abs(i)];c.scale(q,q);
  paint('M0 4L-5 -8L-19 -25L-12 -24L-19 -43L-12 -39L-16 -61L-11 -55L-10 -73L-7 -70L-1 -108L5 -75L9 -79L8 -59L15 -64L11 -45L17 -51L12 -30L20 -33L7 -9Z',colour);
  line(0,0,-2,-78,'#ffcd7b99',1.8);c.restore();
 }paint('M0 -7Q-2 14 9 45',null,colour,3);c.restore()}
function makeLamp(){return raster(864,1600,()=>{
 c.translate(432,580);c.scale(1.16,1.16);
 const body=path('M-161 -374C-249 -344 -313 -218 -318 -43C-327 189 -254 316 -150 375Q0 416 150 375C265 314 335 139 317 -61C310 -229 235 -353 162 -374Q0 -404 -161 -374Z');
 paint(body,add(c.createRadialGradient(5,42,3,8,40,423),[[0,'#ffed99'],[.28,'#ffd273'],[.59,'#fa8b38'],[.78,'#d54b21'],[.92,'#9a2e20'],[1,'#5f2422']]),'#421c16',5);
 c.save();c.clip(body);
 for(let i=0;i<140;i++){
   let x=r()*680-340;paint(`M${x} -440Q${x*1.31} -70 ${x} 448`,null,i%3?'#ffca6736':'#6d201233',r()*1.4+.4)
 }
 // printed spray on the ribbed shade
 c.save();c.translate(-26,15);c.rotate(.11);c.scale(1.15,1.15);
 paint('M-380 201Q-245 176 -133 58T232 -131Q32 -64 -66 21Q-158 83 -174 139L-340 272Z','#792a1b');
 for(let a of [[-106,42,-135,-50],[-30,0,16,58],[41,-51,30,-171],[114,-97,203,-66],[-202,138,-183,192]])line(...a,'#8e301e',4);
 for(let a of [[-130,-57,1.31,-.56],[35,-167,.81,-.1],[226,-128,1.02,.51],[184,-68,.91,1.91],[11,59,1.04,2.67],[-185,181,1.34,-2.34],[122,194,.55,.9],[-225,-201,.65,-.54],[63,259,.36,2.4]])leaf(...a,'#9d3720');c.restore();
 for(let i=-21;i<=21;i++){
  const y=19*i,arc=50-39*(y/398)**2;
  let p=`M-349 ${y}q340 ${arc} 698 -3`;
  paint(p,null,'#5f221ca5',3.2);c.translate(0,3);paint(p,null,'#ffe4a27c',2.6);c.translate(0,-3);
 }
 texture(.56,-360,-440,720,880);c.restore();
 for(let side of [-1,1]){c.save();c.translate(0,side*376);c.scale(1,side);
 const a='M-160 -19Q-8 8 161 -19L157 49Q21 78 -157 49Z';
 paint(a,grad(-160,0,161,0,'#111625','#2b2023','#663527','#171a23','#0b1120'),'#141622',6);
 for(let n of [-14,-8,29,39,45])paint(`M-154 ${n}Q7 ${n+25} 156 ${n}`,null,n<30?'#e98b47':'#974426',n==-8?4:1.5);
 for(let j=-6;j<=6;j++)oval(j*22,14-j*j*.35,2,3,'#edab61');
 c.restore()}
 for(let i=-3;i<4;i++){line(0,432,i*3,489,'#b94722',4);line(0,432,i*2,475,'#dc8238',1.3)}
 for(let i=0;i<2;i++)oval(0,470+i*28,i?23:17,i?21:12,i?'#b74521':'#ffc25c','#47201b',3);
 for(let i=0;i<94;i++){let a=r()-.5;paint(`M${a*36} 515 Q${a*68} 568 ${a*111+9} ${674+r()*39}`,null,['#7f201b','#d4401f','#ef632b','#f9a74a'][i%4],r()*3.5+1)}
 for(let i=0;i<5;i++)line(-22,513+4*i,22,513+4*i,i%2?'#c54823':gold,4);
})}
function lantern(t){
 const s=1.17-.37*at(t,-.9,4.2),x=260-790*at(t,-1.88,4.92),y=621-290*at(t,-.7,6);
 if(x< -460)return;
 c.save();c.translate(x,y-720*s);c.rotate(.048*sin(1.55*t+.5)-.035);c.scale(s,s);c.translate(0,720);
 for(let u=-2;u<3;u++){line(3*u,-1600,4*u,-464,u%2?'#aa6339':'#2a1c1e',4)}
 light(0,10,835,'#fc7938',.42);c.drawImage(lamp,-432,-580);light(27,13,463,'#ffe697',.075+.023*sin(5*t));c.restore();
}
