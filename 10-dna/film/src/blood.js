// A foreground red cell covers the cut to cell scale. Depth bands have independent focus.
function blood(t){
 const u=t-27.42,b=stage,f=S(u,-.8,7.2),x=1325-225*f,drift=23*sin(1.25*u),z=R(t,26.67,28.19);
 function cells(arr,blur=0,op=1){b.clear();for(let [x,y,r,a,h,i,m] of arr){
    if(x< -r||x>W+r||y< -r||y>H+r)continue;
    b.paint(b.rbc,5,V.rot(a,h,i),r,[0,0,0],[x,y,m||0]);}
    on(op,()=>depth(c,b.bin,0,0,W,H,blur));
 }
 if(u>=0){
   c.fillStyle=radial(c,x+205,140+58*f,1780,[[0,'#e3735c'],[.24,'#ae2834'],[.52,'#690e27'],[.79,'#390b20'],[1,'#210919']]);c.fillRect(0,0,W,H);
   const far=[];for(let i=0;i<19;i++){
      const px=((i*331+2797-259*f)%2400)-250,py=90+(i*167)%1100+64*cos(i*5+u*.7);
      far.push([px,py,54+52*sin(5+i)**2,i*.85-.5*f,i*3+.63*f,1.5*i+.35*f,0]);
   }cells(far,13,.55);
   cells([[172-362*f,34+153*f,230,.95+.28*f,.33*f,.3+.8*f],[1893-527*f,122-80*f,225,.34+.76*f,.23,1.15-.6*f],[1149-398*f,944+drift,194,.78+.5*f,-.07,.63+.6*f],[907-290*f,87+66*f,144,1.05-.48*f,.21,.3+.94*f],[2240-477*f,746+51*f,243,.38+.37*f,.44,-.91+.57*f],[1314-560*f,256-130*f,132,.99,.52,.51+1.3*f]],5.4,.88);
   c.fillStyle=radial(c,170,541,1142,[[0,'#2e061aee'],[.42,'#37071ad2'],[1,'#47071900']]);c.fillRect(0,0,W,H);
   const d=.022*sin(u*2.9);
   cells([[1440-150*f,515+55*f+drift*.47,435+48*f,.49+.58*f+d,-.31+.52*f,.29+.46*f,200]]);
   cells([[641-1109*f,1163-106*f,313,1.06,.32,.44+.78*f],[2230-422*f,-250+125*f,401,.53,.13,.67+.94*f], [3179-1440*f,1273-190*f,408,1.03,.18,-.63-.38*f]],10,.95);
   c.save();c.translate(0,11*sin(.38*u));
   words('In red blood cells,',124,433,87,t,28.16,36,bone,'News');
   words('hemoglobin carries',124,535,87,t,28.37,36,bone,'News');
   words('oxygen.',116,724,178,t,28.84,36,'#ffd3b2','NewsIt',490);
   c.restore();
 }
 if(z<1){const wipe=S(z,0,1),cx=3900-5880*wipe;cells([[cx,520,1840,.22,-.29,-.33,0]],0,1)}
}
