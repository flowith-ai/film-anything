// Burn, Baby, Burn | animation stand / times in film seconds
function opening(t){
 const p=at(t,-.6,4.12), r=at(t,-.17,1.18,'outQuint'), h=at(t,3.74,4.12,'in');
 paperBase(-11*p);place(1300+27*h,448-.25*h,-.016+.016*r,.977+(.20*(1-r))+.057*p,()=>{
   const x=-12+50*p,y=-2-15*p;
   circ(x,y,382,hot);circ(x,y,400,ink,2,.11,4.83);
   const a=4.7+p*.48;circ(x+400*cos(a),y+400*sin(a),8,ink);
   save(()=>{c.translate(x,y);c.rotate(-.23+p*.16);for(let i=0;i<105;i++){let b=i*PI/85-.5;let rad=i%5?411:420;line(405*cos(b),405*sin(b),rad*cos(b),rad*sin(b),ink,i%5?1.3:2.8)}});
   cross(-450,4,23);cross(454,4,23);
 });
 // A cropped lunar limb, moving independently of the craft.
 const a=-.32-.04*p;place(1960-270*p,2025-50*p,a,1,()=>c.drawImage(I.orb,-1300,-1300,2600,2600));
 place(143,0,0,1,()=>{
   small('APOLLO 11',8,99);circ(218,89,6,red);small('LUNAR MODULE',244,99);line(7,127,600,127,ink,3);
   for(let j=0;j<3;j++){
      const show=at(t,j*.135-.10,.44+j*.135,'outQuint');let base=380+j*241;
      place(-19,base,0,1,()=>{if(j===1)c.scale(1.118,1);if(show<1)bold(film.props.title[j],10+10*(1-show),5*(1-show),300,hot,710);bold(film.props.title[j],10,0,300,ink,710)});
   }
   shade(6,915,590,5,hot);mono(film.props.subhead,9,986,34,ink,1.15,'left',596);
 });
 lander(1300+65*p,449-47*p,(825+112*(1-r))*(1-.10*p),-.128+.08*p,5);
 reg(1815,97);reg(89,995);
}
function exhaust(t,dx,dy,grow){
 place(dx,dy,0,1,()=>{
  let n=1.6*at(t,.04,.88,'out')+.63*at(t,.5,5),l=(940+80*n)*grow;
  if(l<=0)return;
  c.beginPath();c.moveTo(-40,-19);c.lineTo(40,-19);c.lineTo(40+l*.68,l);c.lineTo(-40-l*.68,l);c.closePath();c.clip();
  const jet=(base,a,b,cl)=>{path([[-base,-19],[base,-19],[base+l*a,l],[-base-l*b,l]],cl)};
  jet(36,.68,.68,hot); jet(31,.47,.47,'#ee4a24');jet(19,.12,.12,'#fb6c30');
  for(let i=-5;i<=5;i++){
    const a=.114*i,source=AGC.plume, atY=33*(i%2);
    place(i*6,-17,-a,1,()=>{
      let u=(t*360+atY+600+1200*i+6500);let ri=floor(u/245),z=u%245;
      for(let k=-1;k<7;k++){
       let y=z+k*245;if(y>l/cos(a)||y+245<0)continue;
       let off=(i*20+ri-k+1500)%source.length;
       let s=source[off].replace(/ +/g,' ');
       place(0,y,PI/2,1,()=>{
          let size=clamp(15+(y+100)*.045,14,52),col=abs(i)%3===2?paper:ink;
          if(i===0||abs(i)===3)col=light;
          txt(s,0,size*.31,size,col,'Plex',600,.55,'left',194);
       })
      }
    })
  }
 });
}
function burn(t){
 const z=at(t,-.28,4.9,'out'),u=at(t,-.14,9),fire=at(t,0,.48,'out');
 paperBase(9*sin(t));
 let sx=1184+85*u,sy=418-157*z+43*u,sz=1010-517*z-64*u,angle=-.13-.116*z-.035*u;
 const arcX=1178,arcY=317;
 for(let k=0;k<3;k++){const rr=450+k*104-80*z;circ(arcX+93*u,arcY,rr,ink,k==1?2:1,PI*(1.31+u*.045),PI*1.98)}
 save(()=>{
   c.translate(sx,sy);c.rotate(angle);exhaust(t,-sz*.014,sz*.22,fire);
 });
 lander(sx,sy,sz,angle,4);
 // A cutout of lunar terrain masks the end of the stream.
 place(180+30*u,2280-130*z,.14*u,1,()=>{c.drawImage(I.orb,-1530,-1530,3060,3060)});
 const q=at(t,.24,1.12,'out');
 cut(95,70,930,388,()=>{
   place(132,180+(1-q)*413,0,1,()=>{
     small('LUMINARY 1A  /  099',0,-54);line(0,-24,548,-24,ink,3);
     bold('IGNITION',-5,146,221,ink,687);
     mono('# TURN ON THE ENGINE.',1,218,35,red,.25);
   })
 });
 reg(1810,99);cross(1740,556,15);
}
film.seek=t=>{
 c.setTransform(screenCanvas.width/W,0,0,screenCanvas.height/H,0,0);
 if(t<8){
   if(t<4.4)opening(t);
   if(t>=7.45)clockScene(t);
   if(t>=3.71){
     const dy=round(1110*(1-at(t,3.71,4.4,'inOut'))-1110*at(t,7.45,8,'inOut'));
     place(0,dy,0,1,()=>{shade(0,-8,W,H+17,ink);cut(0,0,W,H,()=>listing(t-4.1))});
   }
 }else if(t<21)clockScene(t);else if(t<25.5)question(t-21);else if(t<27.5)answer(t-25.5);else if(t<30)zero(t-27.5);else if(t<34.4)burn(t-30);else wide(t-34.4);
 fin(t);
};
