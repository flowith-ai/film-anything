/* A turned divider with burnished arms and a split nib. Local X = the radius. */
function tool(t,r,a,exit){
 const x=r*.474+6*cos(a), y=-62-15*sin(a+.18), wob=.07*sin(1.7*a),
   shine=.49+.23*sin(a*2.0), brass=['#422513','#866038','#dfad58',[.69,'#fce2a2'],'#8c5523','#683b18'],
   edge='#341d10',hi='#ffe1a2',metal=['#332b24','#9f9781','#f7ebc9','#9b957e','#2e201a'],
   gold=(l,w=1)=>strip(l,0,l+w,0,...brass.slice(0,3),[max(.51,shine),'#fff5c2'],'#a36a2a','#532913');
 function spindle(x,y,r,h,steel=false){rect(x-r,y,2*r,h,steel?strip(x-r,0,x+r,0,...metal):gold(x-r,2*r));line([[x-r,y],[x+r,y],[x+r,y+h],[x-r,y+h],[x-r,y]],edge,.46)}
 function screw(x,y,r,theta=0){push(x,y,r,theta,()=>{circle(0,0,1,strip(-.6,-.8,.6,.8,...metal),edge,.1);circle(0,0,.79,null,'#292016',.065);line([[-.78,.075],[.78,.075]],hi,.12);line([[-.72,0],[.72,0]],'#251a14',.16)})}
 function arm(px,nib){let dx=x-px,dy=y,l=hypot(dx,dy),ang=atan2(dx,-dy);push(px,0,1,ang,()=>{
  poly([[0,0],[-2,-10],[-2.4,-l*.37],[2.35,-l*.37],[1.9,-10]],strip(-2.4,0,2.4,0,...metal),edge,.57);
  if(nib){poly([[0,0],[-1.7,-4],[-2.2,-12],[2,-12],[2,-5]],red,edge,.2);line([[.5,-1],[.5,-10]],'#361e12',.37);circle(0,-6,.65,edge);spindle(0,-20,3,8,true);screw(.5,-16,2,.42)}
  spindle(0,-l*.54,3.1,l*.32);spindle(0,-l*.27,3.8,2.6);
  poly([[-3,-l*.37],[-4.7,-l*.43],[-6.1,-l*.89],[-3.1,-l], [3.3,-l],[6.1,-l*.89],[4.7,-l*.43],[3,-l*.37]],gold(-6.1,12.2),edge,.7);
  line([[-3,-l*.44],[-4.2,-l*.87]],hi,.47);line([[3,-l*.44],[4.4,-l*.88]],edge,.52);
  for(let q=0;q<13;q++){const z=-l*(.49+.026*q);line([[-3.7,z],[-(q%4==0?.15:2.2),z]],edge,.36)}
  screw(.1,-l*.4,2.7,.84);screw(.1,-l*.865,2.2,-.48);
 })}
 // Shadows spread with the height of each part above the stock.
 push(320*exit,-435*exit,1+.31*exit,a+.65*exit,()=>{
  const sx=cos(a)*13+sin(a)*41,sy=cos(a)*41-sin(a)*13;
  for(let i=5;i>=1;i--){let k=1+(i-2.6)*.085+exit;
  opacity(.058*(1-.6*exit),()=>{line([[0,0],[x+sx*k*.94,y+sy*k*.94],[r,0]],'#27130a',7+i*3);circle(x+sx*k,y+sy*k,10+2*i,'#27130a')})}
  dab(0,2,5,3,'#371b0de3');dab(r,.9,5,3,'#461e0ada');
  // Split traverse & knurled wheel
  push(.56*x,.56*y,1,wob,()=>{spindle(0,-1.7,1,3);rect(-9,-1.3,74,2.5,strip(0,-1.3,0,1.2,...metal));for(let u=1;u<60;u+=1.6)line([[u,-1.2],[u+.7,1.1]],edge,.38);spindle(26,-7,3.7,14);for(let i=-6;i<7;i+=1.35)line([[22.4,i],[29.8,i]],edge,.32)});
  arm(0,false);arm(r,true);
  push(x,y,1,wob,()=>{spindle(0,-28,4.25,22);spindle(0,-39,5.8,16);spindle(0,-23,6.3,1.85);spindle(0,-40,6.25,2.1);for(let i=-4.7;i<5;i+=1.1)line([[i,-38],[i,-23]],'#452c1988',.49);
    circle(0,0,14.3,strip(-11,-9,12,10,...brass),edge,.82);circle(0,0,12.1,null,'#4c311d',.76);circle(0,0,9.8,null,hi,.6);circle(0,0,8.4,gold(-9,18),edge,.64);for(let j=0;j<24;j++)circle(11*cos(j*pi/12),11*sin(j*pi/12),.48,edge);screw(0,0,5.6,.46+a*.25)
  });
 })
}
