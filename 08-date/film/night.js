// One uninterrupted movement; the embroidery inherits the initial sky projection.
const DEG=PI/180,EL=50*DEG;
let catalogue=SKY.stars.map(([az,alt,m,bv,id],i)=>{
 let e=alt*DEG,x=(az-157.5)*DEG,front=cos(e)*cos(x)*cos(EL)+sin(e)*sin(EL),k=2*960/(1+front);
 return {x:540+k*cos(e)*sin(x),y:889-k*(sin(e)*cos(EL)-cos(e)*cos(x)*sin(EL)),m,id,colour:bv>.7?pale:'#fff7d7',p:r()*T,v:r()*2};
}).filter(s=>s.x>-780&&s.x<1800&&s.y>-550&&s.y<2150);
// A symmetric palmette with the print broken into little stitches.
function knot(x,y,a,t,large){
 const radius=large?111:83;
 c.save();c.translate(x,y);c.rotate(.042*sin(.98*t+x));
 let h=radius*(1-.55*exp(-7*a))*(1+.025*sin(3*t));
 c.globalAlpha*=min(1,a*3);c.lineWidth=2;
 for(let j=0;j<2;j++){
  let w=h*[.67,1.15][j],p=new Path2D();p.arc(0,0,w,-1.57+j*PI,(-1.57+j*PI+T*clamp(a*1.4-.23*j)));
  c.setLineDash(j?[1,8]:[.45*w,.074*w]);paint(p,null,j?'#ffe4a5bb':'#f4bc65a8',j?2.55:1.5)
 }c.setLineDash([]);
 for(let j=0;j<8;j++){
  c.save();c.rotate(j*T/8);let l=h*(j%2?.44:.67)*at(a,0,.79);c.scale(l,l);
  paint('M0 -1.55Q-.07 -.69 -.229 -.48Q.02 -.211 0 0Q-.01 -.52 0 -1.55Z','#f9d37a');
  paint('M0 -1.55Q.07 -.69 .229 -.48Q-.02 -.211 0 0Z','#b88340');
  paint('M.172 -.38Q.425 -.64 .315 -.795Q.181 -.768 .172 -.38',pale);
  c.restore()
 }c.restore();
}
function twine(p,t,w,emb=0){
 c.save();c.lineJoin='round';c.lineCap='round';
 c.translate(0,1.8);paint(p,null,'#461c1473',w+1);c.translate(0,-1.8);
 const x=-400+310*sin(t*2.38);paint(p,null,grad(x,0,1140+x*.46,220,'#c8762e','#ffe594','#e49437','#ffeeb3','#f8bd51'),w);
 c.setLineDash([w*1.12,w*(.66+1.1*emb)]);c.lineDashOffset=t*(-9+9*emb);paint(p,null,'#fff5c9cd',w*.51);
 c.restore()
}
const rise=t=>at(t,4.74,10.75),pull=t=>at(t,15.28,21.22),weave=t=>at(t,13.5,19.7);
const breath=t=>sin((t-19.56)*3.33)+.22*sin((t-19.56)*6.66+.9);
function starWarp(t,x,y){
 let p=pull(t),z=weave(t),b=breath(t);
 const lift=1-at(t,4.1,8.63),open=at(t,-.4,3.94);
 const roll=.034*sin(.64*t)*(1-p)-.08*p,zoom=(.968+.05*open+.104*at(t,12,15.98)-.173*p);
 let u=(x-540)*zoom+mix(43,-20,open)*lift,v=(y-811)*zoom;
 let ripple=(sin(.006*u+.0051*v+1.44*t)*28+sin(.006*u+.0034*v-1.9*t)*19)*z*(1-.90*p);
 return [540+u*cos(roll)-v*sin(roll)+.37*ripple,811+u*sin(roll)+v*cos(roll)+ripple+.9*p*b*-6-648*lift+492*p];
}
function heavens(t){
 let p=pull(t),z=weave(t),w=1-at(t,7.3,8.46),brite=at(t,4.12,9.12);
 for(let s of catalogue){
  let [x,y]=starWarp(t,s.x,s.y);if(x< -145||x>W+145||y< -175||y>H+100)continue;
  const planet=typeof s.id=='string',j=s.id==='Jupiter';
  let a=(1-at(y,503+rise(t)*1600,866+rise(t)*1600))*(1-p*at(1150-y,0,156));
  const twinkle=.86+.14*sin(t*(1.7+s.v)+s.p);
  if(!planet){
   const protect=(l,u,w,h,f)=>{let dist=hypot(max(0,abs(x-l)-w),max(0,abs(y-u)-h));return 1-(1-at(dist,0,68))*f};
   a*=protect(364,522,298,148,span(t,1.79,6.58,.55,.37))*protect(540,1101,207,88,span(t,8.67,12.9,.52,.28))*protect(540,1519,398,68,at(t,19.44,20.78));
  }
  if(a<=0)continue;
  let size=max(.89,5.48-.768*s.m)*(.81+.4*brite),pulse=(.72+twinkle*.32);
  if(planet){
   let start=j?12.01:8.58,f=at(t,start,start+1.31),force=exp(-(((t-start-.22)/.268)**2));
   c.save();c.globalAlpha*=a;
   light(x,y,(j?130:91)*(1+force)*pulse,'#fcc372',.36+.3*f+.24*force);
   if(f>0)knot(x,y,f,t,j);
   star4(x,y,(27+brite*20+force*46-14*p)*twinkle,ivory);oval(x,y,size*1.28,size*1.28,'#fffce4');c.restore();
  }else{
   let alpha=clamp(1.59-.207*s.m)*(.67+.42*brite)*twinkle;
   c.save();c.globalAlpha*=a*alpha;
   if(s.m<3.5){light(x,y,44*twinkle,'#ffe6bc',.29);star4(x,y,size*3.87*pulse,s.colour)}
   if(s.m<4.7&&z>.001){c.save();c.globalAlpha*=z;star4(x,y,9,s.colour);c.restore()}
   oval(x,y,size*pulse,size*pulse,s.colour);c.restore();
  }
 }
}
function thread(t,X,Y){
 // the tip of the thread follows the crease, as the loose tail slowly settles
 const p=pull(t),z=weave(t),b=breath(t),a=at(t,8.59,12.02),k=at(t,18.78,21.66);
 const left=starWarp(t,201,792),right=starWarp(t,900,830);
 if(t<10.38){
  c.save();c.globalAlpha*=1-at(t,8.76,10.38);
  const m=at(t,3.1,8.75),fly=at(t,1.14,5.79),d=at(t,8.21,8.59);
  let x=mix(X,left[0],d),y=mix(Y,left[1],d);
  const bottom=1254+386*m+41*cos(t*1.75);
  // A swinging S with a common tangent. The wind straightens it on the climb.
  let f=new Path2D(),xc=346+97*sin(.94*t)-122*m, yc=1420+447*m+33*sin(1.6*t);
  f.moveTo(-209,bottom);f.bezierCurveTo(111,bottom-27,xc-171,yc+5,xc,yc);
  f.bezierCurveTo(xc+128,yc-4, x-401+698*fly,y+178+154*sin(1.31*t+.22),x,y);
  twine(f,t,4.77-1.6*m);c.restore();
 }
 if(t>8.18){
  const g=at(t,11.37,12.08),go=at(t,8.18,8.6),endX=mix(X,right[0],g),endY=mix(Y,right[1],g);
  c.save();c.globalAlpha*=go;
  let mid=new Path2D(),sag=sin(1.41*t)*24*(1-p)+127+21*p;
  for(let i=0;i<=120;i++){
   let q=i/120,[xx,yy]=starWarp(t,mix(201,900,q),mix(792,830,q));
   xx+=(endX-right[0])*q; yy+=(endY-right[1])*q; yy+=sin(PI*q)*sag*min(1,.18+1.16*a);
   if(!i)mid.moveTo(xx,yy);else mid.lineTo(xx,yy)
  }twine(mid,t,3.63,z);c.restore()
 }
 if(t>11.4){
  c.save();c.globalAlpha*=at(t,11.4,11.94)*(1-k);
  let f=new Path2D(),decay=at(t,16.37,18.93),arc=at(t,11.5,14.53)*(1-.855*decay);
  let h=arc*(194+120*sin(t*2.12));
  f.moveTo(...right);f.bezierCurveTo(right[0]+h,right[1]+361*arc,X+245*arc,Y+h+85*arc,X,Y);twine(f,t,4.1,z);c.restore();
 }
}
function bank(j){
 return raster(1590,720,()=>{
 const R=rand(j+8373);c.translate(10,68);
 // Layers of indigo bands and hairline gold edges, each cut with a slightly different gouge.
 let pts=[];
 for(let i=0;i<12;i++){
 let v=45*i+22,w=R()*45,k=R()*10;
 let d=`M-10 ${v+65}C369 ${v+186-w} 436 ${v-145+w} 759 ${v+w}S1139 ${v+114-k} 1582 ${v-100+w}`;
 let f=path(d+'L1583 693H-10Z');
 paint(f,grad(0,v-120,0,v+84,['#33728a74','#72959885','#25537579'][i%3],'#12335535'));
 for(let a=0;a<3;a++){c.save();c.translate(0,-a*4);paint(d,null,a===0?'#ecc570ad':'#97bdbe57',a===0?1.67:1.05);c.restore()}
 c.save();c.clip(f);
 for(let a=0;a<96;a++){let x=R()*1580,y=v-110+245*R();c.fillStyle=R()>.24?'#e3b765aa':'#fbde96d9';c.fillRect(x,y,2+R()*4,1+R()*2)}c.restore();
 }
 c.globalCompositeOperation='destination-in';c.fillStyle=grad(0,195,0,567,'#ffffff','#ffffffaa','#ffffff00');c.fillRect(-10,-68,1590,720);
 })
}
function silk(t){
 let z=span(t,5.7,20.5,4.3,2.57);if(!z)return;
 for(let j=0;j<2;j++){
  c.save();c.globalAlpha*=z*[.88,.63][j];
  let s=sin(t*.6+j),top=at(t,13.1,17.9);
  if(!j){c.translate(540,1510+90*s-140*top);c.rotate(-.202-.06*s);c.scale(1+top*.32,1.4)}
  else{c.translate(443,199-79*s-110*top);c.rotate(PI-.165+.08*s);c.scale(1.1+top*.34,1.77)}
  c.drawImage(clouds[j],-825+131*cos(.54*t+j),-50);c.restore()
 }
}
function town(t){
 const g=rise(t),zoom=.911+.20*(1-at(t,-1,5.45))+.015*sin(.4*t);
 const x=539-616*zoom+mix(91,-5,at(t,-2,5.83)),y=mix(681,2075,g)+22*cos(t*.768);
 c.drawImage(plates.high,x,y-2734*zoom,1232*zoom,4132*zoom);
 for(let [u,v,l]of[[295,1340,138],[528,1160,99],[143,1226,52],[648,1130,78],[785,1190,33],[280,1024,28],[442,1080,25]]){
  let X=x+(u*1360/864-64)*zoom,Y=y+(v*1360/864-87+982-1834)*zoom;
  light(X,Y,l*zoom*(1+.07*cos(t*4.1+v)),'#ff9f42',.23+.035*sin(t*4.78+u));
 }
}
function blanket(t){
 let a=at(t,13.63,17.73);if(!a)return;
 const b=breath(t),p=at(t,15.12,21.31),h=at(t,18.38,25.9),z=1.04+.061*(1-h)+2.18*(1-p)**1.35;
 c.save();c.globalAlpha*=a;
 // The camera starts in a fold. Its centre of interest moves north as the silk comes into focus.
 const y0=mix(1533,976,p),x0=mix(520,540,p),x=540-x0*z,y=960-y0*z;
 let q=plates.sleep;
 c.drawImage(q,x,y,W*z,H*z);
 if(t>=16.8){
 let v=at(t,16.8,19.13);c.globalAlpha*=v;
 for(let yy=0;yy<H;yy+=3){
  const u=(yy-y)/z;let chest=exp(-(((u-1090)/253)**2)),chin=exp(-(((u-740)/130)**2));
  let dy=(chest*9.5+1.4*chin)*b*v;
  let rad=(chest*5.4+chin*.44)*b*v;
  c.drawImage(q,0,(u+dy)*q.height/H,q.width,(3.12/z)*q.height/H,x-rad,yy,W*z+2*rad,3.13);
 }
 c.globalAlpha=a;
 }
 // warm side light reaches the cheek as the child comes into view
 light(x+428*z,y+642*z,600*z,'#ffca8b',.046+.019*cos(2*t));
 c.fillStyle=grad(0,1090,0,H,'#06102200','#0611261d','#020d2153');c.fillRect(0,1000,W,H-1000);c.restore()
}
function words(t,txt,x,y,start,end,size,face,spacing,align='left'){
 const alpha=span(t,start,end,.86,.46),h=at(t,start,start+.91,'out'),gone=at(t,end-.47,end);
 if(!alpha)return;
 c.save();c.translate(x,y+(1-h)*25-15*gone);c.scale(.958+h*.042,.958+h*.042);c.textAlign=align;c.textBaseline='alphabetic';
 c.letterSpacing=spacing+'px';c.font=`${size}px ${face}`;c.fillStyle=ivory;c.globalAlpha*=alpha;c.fillText(txt,0,0);c.restore();
}
function action(t){
 const p=film.props, s=at(t,19.1,21.66), b=breath(t);
 c.fillStyle=ink;c.fillRect(0,0,W,H);c.lineCap=c.lineJoin='round';
 if(t<17.8)town(t);
 blanket(t);silk(t);heavens(t);
 let [x,y,size,angle,tilt]=motion(t);y-=s*5.3*b;
 if(t<4.95)lantern(t);
 thread(t,x,y);
 let d=.6+sin(t)*.1;
 if(s>0){c.save();c.globalAlpha=s*.18;light(x,y+25,size*.83,'#010715');c.restore()}
 crane(x,y,size,t,angle,tilt,flap(t),s);
 const dx=11*at(t,2,6.15);
 words(t,p.place,110-dx,530,2.06,5.73,171,'Print',-3.2);
 words(t,p.date,118-dx,636,2.48,5.86,69,'Print',3.8);
 words(t,p.time,540,1140,8.82,12.68,158,'Print',5,'center');
 words(t,p.line,540,1541-5*at(t,21,26),20.57,28,83,'Letter',.25,'center');
 c.save();c.scale(1,1.47);c.fillStyle=add(c.createRadialGradient(538,612,251,541,632,897),[[0,'#0b121700'],[.52,'#07112c0c'],[1,'#02082362']]);c.fillRect(0,0,W,1480);c.restore();
 texture(.16);
}
film.wait((async()=>{
 await Promise.all([...['sleep','high','fibre'].map(async k=>{let i=new Image;i.src='assets/'+k+'.webp';await i.decode();plates[k]=i}),document.fonts.load('88px Print'),document.fonts.load('88px Letter')]);
 lamp=makeLamp();clouds=[bank(1),bank(2)];
})());
film.seek=action;
