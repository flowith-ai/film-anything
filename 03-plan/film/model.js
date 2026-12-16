/* An orthographic theatre. Each arm has its own two tangent axes.
   Draw the distant porches first, then the core, then the two nearer porches. */
function theatre(t,az,el,baseScale){
 const ca=cos(az),sa=sin(az), ce=cos(el),se=sin(el);
 const P=(x,y,z=0)=>[ca*x-sa*y,(sa*x+ca*y)*se-z*ce];
 const arm=(i)=>(x,y,z=0)=>[P(x,y,z),P(y,-x,z),P(-x,-y,z),P(-y,x,z)][i];
 const flat=(z,fn)=>save(()=>{c.transform(ca,sa*se,-sa,ca*se,0,-z*ce);fn()});
 const draw=(p,col,ed=ink,w=1.15)=>poly(p,col,ed,w), shadow='#44210c66';
 const tex=c.createPattern(A.stock,'repeat');
 // Thin printed paper with a directional screen of hatch marks.
 function sheet(pts,color,h=0,tilt=-.63,str=1,ed=ink){
   save(()=>{path(pts,true);fill(tex);fill(color);if(h){c.clip();let xs=pts.map(([x,y])=>x),ys=pts.map(([x,y])=>y),l=min(...xs),r=max(...xs),u=min(...ys),b=max(...ys),a=(b-u)*tilt;
     c.beginPath();for(let x=l-abs(a);x<r+abs(a);x+=abs(h)){c.moveTo(x,u-1);c.lineTo(x+a+.44*sin(x),b+1)}stroke(h<0?'#291909a6':'#3e2b197b',h<0?1:.74)}
   });if(ed)line([...pts,pts[0]],ed,str);
 }
 function aff(a,b,d,fn){save(()=>{c.transform(b[0]-a[0],b[1]-a[1],d[0]-a[0],d[1]-a[1],...a);fn()})}
 function mural(im,a,b,d,l=1){opacity(l,()=>aff(a,b,d,()=>c.drawImage(im,0,0,1,1)))}
 function facade(im,F,x1,x2,y,z,h,l=1){if(h>.01)mural(im,F(x1,y,z+h),F(x2,y,z+h),F(x1,y,z),l)}
 function block(F,x1,x2,y1,y2,z,Z,tint=0,roof=true){
  const dx=F(1,0)[0],dy=F(0,1)[0],X=dy<0?x2:x1,Y=dx<0?y1:y2;
  if(abs(dy)>.002)sheet([F(X,y1,z),F(X,y2,z),F(X,y2,Z),F(X,y1,Z)],tint?'#66391d71':'#77431863',4.4);
  if(abs(dx)>.002)sheet([F(x1,Y,z),F(x2,Y,z),F(x2,Y,Z),F(x1,Y,Z)],tint?'#6c3a1c5c':'#7c532024',tint?4.3:0);
  if(roof)sheet([F(x1,y1,Z),F(x2,y1,Z),F(x2,y2,Z),F(x1,y2,Z)],'#fff4d42b');
 }
 const foot=at(t,7.4,9.6), b=83*foot, wallUp=at(t,9,12.8), eaves=b+254*wallUp,
    roofUp=at(t,12.7,15.3), neck=at(t,14.1,15.45), rise=at(t,14.5,17.4),
    split=at(t,14.41,17.88)*(1-at(t,17.9,20.28)), domeBase=eaves+66*roofUp+15*neck+split*290,
    vanish=1-at(t,19.9,22.4);
 function projectPlan(z){flat(z,()=>{c.drawImage(A.plan,-620,-606,1240,A.plan.height*sx)})}
 // Print's original footprint and the extension lines of the drafting square.
 opacity(1-.77*foot,()=>projectPlan(0));
 if(t<7.45)return;
 opacity(foot*vanish,()=>flat(0,()=>{
   for(let i=0;i<4;i++)push(0,0,1,i*pi/2,()=>{
    dashes([-139,290],[-139,992],0,1,'#7638118c',1.25,[10,5]);line([[-283,303],[-283,1130]],'#6d321956',1.1);
    line([[-639,571],[640,571]],'#56251280',.84);
    for(let k=-28;k<=28;k++)line([[k*20,571],[k*20,571+(k%5==0?17:7)]],'#672909ab',1);
   });
   arcP(0,0,569,0,tau,'#78290794',1);arcP(0,0,553,0,tau,'#61280665',.72);
   dab(110,9,645,507,'#38160292',.24);
   for(let i=0;i<4;i++){push(0,0,1,i*pi/2,()=>dab(30,387,239,202,'#2e170e89'));}
   opacity(wallUp,()=>{for(let j=12;j>=0;j--){poly([[-279,-280],[281,-282],[282,274],[-280,280]].map(([x,y])=>[x+(169+j*4),y+58+j]),'#491f0e0a')}})
 }));
 function terrace(i){let F=arm(i),xFlip=F(0,1)[0]<0?1:-1;
  // outer terrace, treads, ramped edges
  block(F,-145,145,275,402,0,b, i==1||i==3);
  let side=xFlip*145;
  sheet([F(side,401,0),F(side,401,b),F(side,570,b),F(side,570,0)],i%2?'#66331069':'#ad703b2c',4);
  if(abs(F(1,0)[0])>.01)facade(A.light,F,side*.3-12,side*.3+12,402,21*foot,23*foot);
  for(let j=0;j<22;j++){
    let y=402+(168/22)*j,Y=y+168/22,z=b*(1-j/22);
    draw([F(-119,y,z),F(119,y,z),F(119,Y,z),F(-119,Y,z)],'#f3e6c9',ink,.7);
    if(F(1,0)[0]>.001)draw([F(-119,Y,z),F(119,Y,z),F(119,Y,z-b/22),F(-119,Y,z-b/22)],'#ac8862',ink,.65)
  }
  for(let s of [-1,1]){
   block(F,min(118*s,145*s),max(118*s,145*s),402,570,0,b,s<0);
   block(F,min(116*s,147*s),max(116*s,147*s),398,572,b-.5,b+5*foot);
  }
 }
 function porch(i){
  const F=arm(i),flip=F(0,1)[0]<0?1:-1, x=flip*137,
   u=at(t,10.3+.19*i,12.6+.19*i),peak=at(t,12.3+.12*i,14+.12*i),z=b+152*u,R=peak*88;
  if(!u)return;
  // Shadow in the loggia, behind each of six cut-out leaves.
  sheet([F(x,279,b),F(x,386,b),F(x,386,z),F(x,279,z)],(i%2)?'#68310e80':'#693b1d24',i%2?4:0);
  mural(A.arch,F(x,303,b+134*u),F(x,357,b+134*u),F(x,303,b+13*u));
  draw([F(x,279,z-9*u),F(x,388,z-9*u),F(x,388,z+3*u),F(x,279,z+3*u)],'#a07852');
  const columns=[-134,-82,-29,29,82,134];
  // The portico lies under the pediment, beyond the direct light.
  opacity(u,()=>{
   draw([F(-134,282,b),F(134,282,b),F(134,393,b),F(-134,393,b)],strip(0,F(0,282,b)[1],0,F(0,393,b)[1]+.01,'#71472baf','#aa835369'),'#42281999',.64);
   for(let j=-4;j<=4;j++)line([F(j*28,282,b),F(j*28,396,b)],'#522f164d',.76);
   for(let n of [311,336,361,387])line([F(-134,n,b),F(134,n,b)],'#562a1166',.8);
   for(let x of columns)draw([F(x-6,393,b),F(x+6,393,b),F(x+25,309,b),F(x+14,309,b)],'#5c37183a',null)
  });
  if(flip===-1)columns.reverse();
  for(let j=0;j<6;j++){
   let X=columns[j],U=at(t,10.15+.12*i+.082*j,12.24+.12*i+.082*j),h=U*153;
   let [X1,Y1]=F(X,393,b),s=hypot(F(1,0)[0],.45)*.917;
   if(U>.01){dab(X1,Y1,25,9*se,'#29170cca');c.drawImage(A.column,X1-14*s,Y1-h*ce,28*s,h*ce+1);}
  }
  if(peak>0){
   let y=400;sheet([F(x,277,z),F(x,y,z),F(x,y,z+R*.36),F(x,277,z+R*.36)],'#73411e59',4);
   for(let s of [-flip,flip]){let X=151*s;sheet([F(X,240,z+R*.36),F(X,y,z+R*.36),F(0,y,z+R),F(0,237,z+R)],s>0?'#652e1758':'#fff7d919',s>0?5:0);
     for(let j=0;j<=8;j++)line([F(X*j/8,240,z+R*(1-.64*j/8)),F(X*j/8,401,z+R*(1-.64*j/8))],'#371c1470',.76)
   }
   facade(A.pediment,F,-157,157,401,z-4,R+6);
   for(const [k,s] of [0,-1,1].entries()){
    let p=at(t,13.65+.085*k+.12*i,14.55+.1*k+.12*i),[X,Y]=F(133*s,395,z+R*(s?.385:1));
    if(p>0)save(()=>{c.translate(X,Y);c.scale(s==1?-1:1,1);c.drawImage(s?A.muse:A.figure,-15,-p*ce*74,29,p*ce*77+1)})
   }
  }
 }
 function side(i){let F=arm(i),z=b+wallUp*254;
   sheet([F(-281,281,b),F(281,281,b),F(281,281,z),F(-281,281,z)],i?'#6c301358':'#fff5ca28',i?5:0);
   let g=wallUp;
   if(g<.002)return;
   for(let x of [-208,-100,-49,49,100,208]){
    facade(A.window,F,x-12,x+12,281,b+23*g,59*g);
    if(abs(x)>90)facade(A.light,F,x-12,x+12,281,b+203*g,36*g);
   }
   let dz=q=>b+g*q;
   for(let [p,h,k] of [[0,8,0],[155,6,1],[161,4,0],[165,5,1],[170,14,0],[184,4,1],[246,5,1],[251,4,0]]){
    draw([F(-282,282,dz(p)),F(282,282,dz(p)),F(282,282,dz(p+h)),F(-282,282,dz(p+h))],k?'#b59974':'#efdfbd',ink,1.1)
   }
   sheet([F(-138,282,b),F(138,282,b),F(138,282,dz(153)),F(-138,282,dz(153))],'#4e2c1680',-3.65,.7);
   facade(A.door,F,-21,21,283,b+3,104*g);line([F(-27,283,dz(4)),F(-27,283,dz(112)),F(27,283,dz(112)),F(27,283,dz(4))],paper,4);
   for(let j=0;j<10;j++)line([F(281-2*j,282,dz(2)),F(281,282,dz(2+j*3))],ink,.8);
 }
 function drum(z,Z,r,face='#ecddbf',edge=ink){
  const delta=Z-z,R=r*se,Y=-z*ce,B=-Z*ce;
  c.beginPath();c.ellipse(0,Y,r,R,0,0,pi);c.lineTo(-r,B);c.ellipse(0,B,r,R,0,pi,0,true);c.closePath();
  fill(strip(-r,0,r,0,'#ad8866',face,'#f9edcf','#c8a678','#967151'));stroke(edge,1.6);
  c.beginPath();c.ellipse(0,B,r,R,0,0,tau);fill(face);stroke(edge,1.25);
  for(let i=0;i<39;i++){
    let a=pi*.034*i*.47;line([[r*cos(a),Y+R*sin(a)],[r*cos(a),B+R*sin(a)]],'#371d0e85',.82)
  }
 }
 function dome(){let z=domeBase,R=133, h=rise*128.5,dr=neck*16, high=cos(el), y=-z*ce;
  let a1=at(t,11.6,15.65)*(1-at(t,19.75,21.8));
  opacity(a1,()=>{for(let a of [0,.5*pi,pi,1.5*pi]){let x=123*cos(a),Y=123*sin(a);dashes(P(x,Y,b),P(x,Y,z+h+164),0,1,red,1.35,[14,6,3,6]);} });
  if(dr>.01)opacity(at(t,14.47,15.19),()=>drum(z-dr,z,R+5));
  if(h>.02)opacity(at(t,14.47,15.19),()=>{
    // Hemispherical engraved shell in latitudes. The rim facing the eye
    // hides the lower ribs; a small open lantern completes the profile.
    function M(a,w){return [R*cos(w)*cos(a),y+R*cos(w)*sin(a)*se-h*sin(w)*ce]}
    let rtop=hypot(R*se,h*ce),s=.01;
    c.beginPath();c.ellipse(0,y,R,R*se,0,0,pi);c.ellipse(0,y,R,rtop,0,pi,2*pi);c.closePath();
    fill(grad(c.createRadialGradient(-43,y-.44*rtop,6,-23,y-rtop*.3,166),['#fff2cf','#ecd7b0','#b49368','#755037']));stroke(ink,1.9);
    const visible=(a,w)=>sin(a)*ce*h+R*se*Math.tan(w)>-.01;
    for(let k=0;k<16;k++){
     let a=az+k*tau/16,l=[];
     for(let j=0;j<41;j++){let w=j*pi/80;if(visible(a,w))l.push(M(a,w))}
     if(l.length>1)line(l,ink,1.45);
    }
    for(let k=0;k<52;k++){
     let a=.026*k-.13,l=[];
     for(let j=0;j<33;j++){
      let w=j*pi/79;if(visible(a,w))l.push(M(a,w));
     }
     if(l.length>1)line(l,'#3d2519bf',.75);
    }
    for(let j=0;j<31;j++){
      let w=j*.042,pts=[];for(let a=pi-.22-.023*(31-j);a<=pi+.22;a+=.02)if(visible(a,w))pts.push(M(a,w));
      if(pts.length>1)line(pts,'#322115bc',.85)
    }
    const m=at(t,16.39,17.7),Z=z+h*.929;
    if(m>0){drum(Z,Z+12*m,49*m);drum(Z+12*m,Z+18*m,41*m);let hh=m*73*ce;c.drawImage(A.lantern,-51*m,-(Z+10*m)*ce-hh,102*m,hh+1);circle(0,-(Z+10*m)*ce-hh,3.6*m,'#bfa06a',ink,1.25)}
  });
  opacity(1-at(t,19.8,22.7),()=>flat(z-dr,()=>{arcP(0,0,L(123,139,neck),0,tau-pi*at(t,15.4,16.1),red,3.9);arcP(0,0,L(129,146,neck),0,tau-pi*at(t,15.4,16.1),red,1.16)}));
 }
 opacity(at(t,7.45,8.2),()=>{
   for(let i of [2,3]){terrace(i);porch(i)}
   // Main stepped socle and piano nobile
   block(P,-285,285,-285,285,0,b);
   for(let i of [1,0]){
    let F=arm(i);
    for(let x of [-204,204])facade(A.light,F,x-12,x+12,285,39*foot,23*foot);
    for(let k of [15,21,27,74,81])line([F(-285,285,k*foot),F(285,285,k*foot)],ink,1.25);
   }
   if(wallUp>0){side(1);side(0)}
   sheet([P(-281,-281,eaves),P(281,-281,eaves),P(281,281,eaves),P(-281,281,eaves)],'#fff0d03d');
   flat(eaves,()=>{
    save(()=>{c.beginPath();c.rect(-280,-280,560,560);c.clip();c.drawImage(A.plan,-620,-606,1240,A.plan.height*sx)});
    arcP(0,0,123,0,tau,red,3.3);
   });
   if(roofUp>.001){
    let z=eaves+66*roofUp;
    for(let i of [2,3,0,1]){let F=arm(i), pts=[F(-291,291,eaves),F(291,291,eaves),F(126,126,z),F(-126,126,z)];
     opacity(at(t,12.7,13.7),()=>{
      sheet(pts,['#fff0c438','#60351355','#82482130','#efd2a422'][i],i===1?4.5:0,.7);
      for(let j=-21;j<=21;j++){let x=j/21;line([F(291*x,291,eaves),F(126*x,126,z)],j%7==0?'#28170cbf':'#4d240d5c',j%7==0?1.21:.69)}
      if(i<2)draw([F(-291,291,eaves),F(291,291,eaves),F(284,284,eaves-8*roofUp),F(-284,284,eaves-8*roofUp)],'#dec396',ink,1.3)
     });
    }
    opacity(at(t,12.92,13.67),()=>flat(z,()=>{
      circle(0,0,140,'#e6ceb1',ink,1.35);
      circle(0,0,131,strip(0,-130,0,130,'#71462b','#ad895e','#eee1bc'),ink,1.9);
      // The open room. Inscribed balcony above the floor, its marks
      // taken from the cut side of the source. The light catches the far wall.
      save(()=>{c.clip();c.rotate(-az);
       for(let j=-50;j<=50;j++){
         let x=sin(j*.031)*131,Y=-sqrt(max(0,131*131-x*x));
         line([[x,Y],[x,Y+75]],'#2f1b13ad',.88)
       }
       for(let j of [34,39,55,58])arcP(0,j,131,pi,tau,ink,1.85);
       for(let j=-9;j<=9;j++){
        let x=sin(j*.158)*130,y=-cos(j*.158)*130;
        circle(x,y+47,4,'#ecdbb4',ink,.75);
        line([[x-1,y+38],[x-1,y+58]],ink,1)
       }
       circle(0,84,131,'#edd6b1',ink,1.4);
       for(let j=0;j<28;j++){
         let a=az+tau*j/28;line([[0,84],[131*cos(a),84+131*sin(a)]],'#622f20a4',1)
       }
       for(let j of [113,105,79,58,53,33])circle(0,84,j,null,j==53?red:ink,1.1);
       circle(0,84,20,'#b75330',ink,2);circle(0,84,6,paper,ink,1);
       rect(-136,-131,272,270,strip(-110,-128,75,114,'#3d1a0ca8','#471c072a','#400c0362'));
      });arcP(0,0,134,0,tau,red,3);
    }));
   }
   if(t>12.7)dome();
   for(let i of [1,0]){terrace(i);porch(i)}
 });
}
