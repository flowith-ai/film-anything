/* The path: find a radius; turn the plate; erect the centre; give it back. */
function plot(t){
  const cr=travel(t,-.38,3.8,.28),pull=travel(t,2.65,6.96,.39),
    T=at(t,6.5,13.1), U=travel(t,7.2,17.9,.3), V=travel(t,17.5,23.52,.37),
    roll=-.318*(1-at(t,-2,6.6))+.707*U*(1-V),
    el=max(.002,pi/2-.71*T-.096*at(t,12,17.8)-.7648*V),
    scale=3.86-.55*travel(t,-2,4.6)-2.487*pull-.016*T+.057*at(t,13.1,16.9)-.026*V,
    center=814+57*(1-pull)+24*at(t,7.3,10.7)+64*at(t,9.4,13.2)+52*at(t,12.7,17.3)+148*V,
    x=CX-56*(1-pull)+21*sin(U*pi)*sin(pi*T),
    r=123.4, a=-pi*.875+tau*cr,off=at(t,3.87,4.82,'in'),
    guide=at(t,2.4,4.8)*(1-at(t,8.9,11.6));
  push(x,center,scale,0,()=>{
    theatre(t,roll,el,scale);
    save(()=>{c.transform(cos(roll),sin(roll)*sin(el),-sin(roll),cos(roll)*sin(el),0,0);
      opacity(1-at(t,7.57,8.35),()=>{
       arcP(0,0,r,-pi*.875,a,red,2.5);arcP(0,0,r+2.35,-pi*.875,a,'#962106ac',.5);
       opacity(.18,()=>{c.beginPath();c.moveTo(0,0);c.arc(0,0,r,-pi*.875,a);fill(verm)});
       circle(0,0,2.1,red);
       if(t<4.82)tool(t,r,a,off)
      });
      opacity(guide,()=>{
        let k=travel(t,3.22,6.55),l=travel(t,4.4,6.88);
        for(let i=0;i<4;i++)push(0,0,1,i*pi/2,()=>{
           const u=travel(t,3.86+i*.26,5.95+i*.23,.37);
           dashes([133,0],[749,0],0,u,red,1.8,[14,4,1.2,4]);
           let end=123+u*444;
           if(u>.001){circle(end,0,5,red);circle(end,0,2,paper)}
           line([[123,-11],[123,11]],red,1.8);
           opacity(u,()=>{
             line([[288,326],[288,266]],burnt,1);line([[326,288],[266,288]],burnt,1);
             dashes([288,288],[776,288],0,k,burnt,1.1,[4,4]);
             dashes([288,288],[288,775],0,k,burnt,1.1,[4,4]);
             line([[150,558],[150,626]],red,1.3);line([[159,570],[136,570]],red,1.5);
           });
        });
        arcP(0,0,569,-pi/2,-pi/2+tau*k,red,1.98);
        arcP(0,0,579,-pi/2,-pi/2+tau*l,'#7f361dc9',.91);
        for(let j=0;j<144*l-1;j++){let b=tau*j/144-pi/2;line([[583*cos(b),583*sin(b)],[(583+(j%6==0?16:6))*cos(b),(583+(j%6==0?16:6))*sin(b)]],burnt,j%6==0?1.6:.86)}
      })
    });
  });
}
function endPlate(t){
  const pushIn=at(t,24.97,26.78),pull=travel(t,26.7,31.94,.45),
    z=.838+.599*pushIn-.5661*pull,
    foot=1102+290*pushIn+179.8*pull;
  push(CX,foot,z,0,()=>{
   c.drawImage(A.section,-620,-1805+2396*sx,1240,1365*sx);
   // The stairs return first; the frame follows the rail up onto the sheet.
   let join=at(t,25.1,28.7);
   save(()=>{c.beginPath();c.rect(-620,-1806+1185*(1-join),1240,1206);c.clip();c.drawImage(A.plan,-620,-1805,1240,2410*sx)});
   opacity(span(t,24.16,30.26,.45,.92),()=>{
     let q=at(t,24.2,25.58);
     arcP(1,-418,133,pi+pi*(at(t,26.05,27.53)),pi+pi*q,red,2.34);
     dashes([2,-550],[2,-1201],at(t,28.5,29.5),at(t,25.49,28.64),red,2.1,[11,4,2,5]);
     arcP(0,-1199,123,pi/2,pi/2+tau*at(t,27.7,29.42),red,4.6);
   });
   opacity(at(t,28.4,31.17),()=>c.drawImage(A.folio,-620,-1805,1240,sy));
  });
}
film.seek=t=>{
 paperBase(t);
 const a=at(t,23.39,24.21),b=at(t,24.2,25.08);
 if(a<.001)plot(t);
 else if(b>=.999)endPlate(t);
 else {
   // Cut the page on the printed axis; keep the left elevation as the right opens.
   for(let i of [-1,1])save(()=>{
    c.beginPath();c.rect(i<0?0:CX,0,CX,H);c.clip();let p=i<0?b:a;
    opacity(1-p,()=>plot(t));opacity(p,()=>endPlate(t));
   });
 }
 opacity(span(t,22.95,25.62,.57,.63),()=>{
  let h=at(t,22.95,23.77),y=at(t,24.46,25.51);
  dashes([CX,1192],[CX,441],y,h,red,2.15,[16,6,2,6]);
  line([[CX-9,1192-751*h],[CX+9,1192-751*h]],red,2);
 });
 finish(t,1-.81*at(t,28.8,31.95));
};
// A short shutter on the fastest gestures. Keep single exposures when the
// little cut-paper columns are standing still so the ink remains very crisp.
if(film.shooting&&film.fps>=30){
 const expose=film.seek;
 const samples=document.createElement('canvas');samples.width=canvas.width;samples.height=canvas.height;
 const accum=samples.getContext('2d',{alpha:false});
 film.seek=t=>{
  const n=t<6.6?4:(t>19&&t<22.7||t>25&&t<31.25)?3:1;
  if(n===1){expose(t);return}
  for(let i=0;i<n;i++){
   expose(t+.42*((i+.5)/n-.5)/film.fps);
   accum.globalAlpha=1/(i+1);accum.drawImage(canvas,0,0)
  }
  c.drawImage(samples,0,0,W,H);
 };
}
