// The actual 628 letters lay out in 17 lines. Reflow on the same start codon.
const pos=i=>[812+(i%37)*26.5,128+floor(i/37)*51.4];
function printFile(t){
 let k=Q(t,-.57,1.94),jump=Q(t,4.1,5.42),z=exp(L(2.546,0,k)),[x0,y0]=pos(51);
 if(jump<1){c.save();c.translate(L(881,x0,k),L(614,y0,k));c.rotate(-.131*(1-k));c.scale(z,z);c.translate(-x0,-y0);
   c.translate(-280*jump,0);let o=1-S(t,4.03,4.59);
   on(o,()=>{
     type('HBB',112,422,249,ink,'News', 'left',570,-13);
     type('628 letters of',124,563,81,red,'NewsIt');type('messenger RNA',124,648,79,red,'NewsIt');
     type('Coding region: 51–494',130,765,33,brick,'Plex','left',500,0);
     type('NM_000518.5',130,823,30,grey,'Plex','left',500,.45);
     type('Here, T stands for U.',130,879,30,grey,'Plex','left',500,.15);
     line(130,704,560,704,'#9c6d5e',1.5);
   });c.restore()}
 c.save();
 for(let i=0;i<seq.length;i++){
   let j=i-50,is=j>=0&&j<18, [x,y]=pos(i);
   if(jump==1&&!is)continue;
   let alt=sin(-.131*(1-k)),b=cos(.131*(1-k));let xx=L(881,x0,k)+z*((x-x0)*b-(y-y0)*alt),yy=L(614,y0,k)+z*((y-y0)*b+(x-x0)*alt);
   let q=jump;
   if(is){let xx2=260+floor(j/3)*280+(j%3-1)*63;xx=L(xx,xx2,q);yy=L(yy,486,q)-77*q*(1-q)*sin(.35*j);}
   else{xx+=jump*(x-1310)*2; yy+=jump*(y-y0)*1.5}
   if(xx<-300||xx>2240||yy<-60||yy>1620)continue;
   const inside=i>=50&&i<494,mark=S(t,1.31+(i-50)*.003,1.76+(i-50)*.003);
   let col=inside?(i<53||mark>.26?red:ink):'#8b7970';
   if(jump>.5&&is)col=red;
   const left=is?S(t,8.9+.03*floor(j/3),9.31+.03*floor(j/3)):0;
   c.save();c.globalAlpha=is?1-left:1-S(t,4.09,4.89);c.translate(xx,yy-left*88);c.rotate(-.131*(1-k));
   type(seq[i],0,0,L(37*z,100,q),col,'Plex','center');c.restore();
 }
 c.restore();
 if(t>=4.6){
   words('Three letters',843,216,96,t,4.83,9.44,ink,'News',475,'right');words('for each amino acid.',868,216,96,t,5.02,9.40,red,'NewsIt');
   words('147 triplets, then a stop signal.',960,968,54,t,5.87,9.39,grey,'News',490,'center');
   for(let i=0;i<6;i++){
     const x=260+280*i,st=5.27+i*.46,q=out(t,st,st+.45),clear=S(t,8.84+i*.034,9.26+i*.034);
     on(q*(1-clear),()=>{
       c.translate(0,-51*clear);line(x-94*q,540,x+94*q,540,brick,2);line(x,540,x,540+q*94,brick,2);circle(x,540,4.5,brick);
     });
   }
 }
}
const pearlImages={};
function pearl(x,y,r,letter,shade,alpha=1,ang=0){if(r<.5||x< -2*r||x>W+2*r||y< -2*r||y>H+2*r||alpha<.01)return;
 let w=320,key=shade?'m':'a';
 if(!pearlImages[key]){let a=layer(w,w),d=a.getContext('2d');
  d.fillStyle=radial(d,168,188,127,[[0,'#4304166e'],[.6,'#5007194f'],[1,'#57031300']]);d.fillRect(0,0,w,w);
  let g=d.createRadialGradient(121,106,4,160,160,107);[...(shade?['#fed8a1','#fa994a','#bd4e19','#86291e','#e28847']:['#ff9e83','#f64b3c','#c01b29','#730924','#b11625'])].forEach((s,i)=>g.addColorStop([0,.27,.61,.927,1][i],s));
  d.fillStyle=g;d.beginPath();d.arc(160,160,107,0,tau);d.fill();
  d.fillStyle=radial(d,122,98,40,[[0,'#fff7d892'],[1,'#fff7d800']]);d.fillRect(70,58,96,110);pearlImages[key]=a;
 }
 c.save();c.translate(x,y);c.globalAlpha*=alpha;c.drawImage(pearlImages[key],-r*160/107,-r*160/107,r*320/107,r*320/107);
 if(r>15){c.rotate(ang);c.globalAlpha*=S(r,15,25);type(letter,0,.333*r,.97*r,bone,'Plex','center')}
 c.restore();
}
function place(i,t){
 if(i===0&&t>=12.9)return {x:-99,y:1290,r:0,a:0,z:0};
 const q=Q(t,8.87,10.77), off=Q(t,11.65,12.52),fall=R(t,11.82,12.98),pull=Q(t,12.88,15.19),bend=Q(t,9.78,11.89);
 let X=L(260+i*280,367+i*238,q)-238*off,Y=L(749,603,q)+bend*(-91*sin((i-.35)*.79+t*.68)+36*sin(i*1.36+t*.56));
 if(i===0){X-=off*25;Y+=fall*fall*890-42*sin(pi*fall);}
 let u=(i-1)/145;const arc=u*3.05*tau,
    px=1040+586*sin(arc+.38)*(.86+.13*sin(u*6.28)) + 33*sin(arc*2-t),py=163+735*u-46*cos(arc+.38)+43*sin(arc+.57*t),radius=13.6+5*sin(arc+.85);
 X=px*pull+X*((1-pull)/(1+pull*4.2));Y=L(Y,py,pull);let r=L(L(81,90+12*cos((i-.35)*.79+t*.68),q),radius,1-(1-pull)/(1+pull*2.8));
 let enter=out(t,5.49+i*.46,5.94+i*.46);if(i>5)enter=S(t,9.15,9.72);
 const b=Q(t,15.45,17.98),w=S(t,14.75+.94*u,15.85+1.83*u);
 if(w>0){const A=arrangement(t),path=stage.chains.B.ribbon.path,pt=path[Math.round(u*(path.length-1))];let p=V.mul(V.mv(A.pose,V.sub(pt,A.center)),A.z);X=L(X,A.ctr[0]+p[0],w);Y=L(Y,A.ctr[1]-p[1],w);r=L(r,11.4,w)}
 const alpha=enter*(1-S(t,15.35,15.65)*S(b,u-.025,u+.067));return {x:X,y:Y-61*(1-enter),r:r*(1.13-.13*enter),a:alpha,theta:i?0:fall*1.03,z:sin(arc+.85)};
}
function strand(t){
 const ps=[],end=t<12.92?11:147;
 for(let i=0;i<end;i++)ps.push({...place(i,t),i});
 for(let i=1;i<end;i++){
   let p=ps[i-1],q=ps[i],f=i==1?1-S(t,11.63,11.9):1;
   if(i===6)f*=S(t,9.14,9.63);
   if(q.x>2100&&p.x>2100)continue;
   on(Math.min(p.a,q.a)*f,()=>line(p.x,p.y,q.x,q.y,brick,Math.min(10,Math.max(2,p.r*.21))))}
 for(const p of ps.sort((a,b)=>a.z-b.z))pearl(p.x,p.y,p.r,aa[p.i],p.i===0,p.a,p.theta);
 const v=Q(t,12.94,14.91);
 c.save();c.translate(-v*64,-v*45);
 words(t<11.97?'147':'146',205,302,166,t,9.52,13.85,red,'News',530);
 words('amino acids',546,303,88,t,9.68,13.85,ink,'NewsIt');
 words('The first amino acid comes off.',214,389,58,t,10.34,13.65,ink,'News');

 c.restore();
}
