const centerB=[12.45,34,8.2],middle=[28.8,28.8,0],rev=[[0,1,0],[1,0,0],[0,0,-1]],eye=V.rot(0,0,0);
function arrangement(t){
 const u=Q(t,20.16,22.98),v=Q(t,14.7,18.23),w=Q(t,26.56,28.6),a=S(t,14.5,20.95),b=S(t,20.42,27.8);
 const pose=V.rot(-.285+.52*a-.47*b,.52-1.42*a-.96*b,.18-.32*a+.41*b),center=V.lerp(centerB,middle,u);
 const ctr=[L(1210,1300,v)+47*u+80*w,516-15*v+22*u+15*sin((t-15)*.56),0],z=L(18.4+3.7*a,13.86+.66*b,u)*(1+.39*w);
 return{u,pose,center,ctr,z};
}
function panel(t,A){const {u,pose,center,ctr,z}=A;
 
 const {paint,chains}=stage;
 const specs=[['B',false,1],['A',false,S(t,20.7,22.95)],['B',true,S(t,21.15,23.46)],['A',true,S(t,21.46,23.82)]];
 specs.forEach(([id,side,inlet],i)=>{
  if(!inlet)return;
  let ob=chains[id],m=side?V.matrix(pose,rev):pose, orig=side?V.mv(rev,center):center;
  let offs=[[0,0,0],[1300,-650,-210],[-500,1400,0],[1050,1030,-480]][i];
  let target=V.add(ctr,V.mul(offs,1-inlet));
  let b=id=='B'&&!side?Q(t,15.45,17.98):1;
  if(b>0)paint(ob.ribbon,id=='B'?0:1,m,z,orig,target,0,b);
  let p=out(t,17.28,18.39);if(p>0){const pivot=data[id].iron;
    const mid=V.mul(V.mv(m,V.sub(pivot,orig)),z), anchor=V.add(target,[mid[0],-mid[1],mid[2]]);
    paint(ob.heme,2,m,z*p,pivot,anchor);paint(ob.iron,3,m,z*p,pivot,anchor);
    let link=Q(t,23.4+i*.28,24.45+i*.28);if(link>0){
      let o=data[id].oxygen[0],v=V.mul(V.mv(m,V.sub(o,orig)),z),spot=V.add(target,[v[0],-v[1],v[2]]),off=[[-650,-430,0],[670,-520,0],[-820,540,0],[660,590,0]][i];
      paint(ob.oxy,4,m,z*(1.7-.7*link)*out(link,0,.24),o,V.add(spot,V.mul(off,1-link)));
    }
  }
 });
}
function fold(t){
 const a=arrangement(t);stage.clear();panel(t,a);
 // A kiss of shadow on the paper under the cut-silk model.
 c.save();c.globalAlpha=.21;c.filter='blur(21px) brightness(.3) saturate(.7)';c.drawImage(stage.bin,12,26,W,H);c.restore();c.drawImage(stage.bin,0,0,W,H);
 c.save();c.translate(0,5*cos((t-17)*1.2));
 words('The chain folds',126,448,103,t,16.25,20.57);
 words('into beta globin.',126,567,104,t,16.46,20.68,red,'NewsIt');
 words('Hemoglobin A',121,414,107,t,21.82,26.93,ink,'News',540);
 words('Two beta chains',126,555,69,t,22.1,26.82,brick,'NewsIt');
 words('Two alpha chains',126,640,69,t,22.36,26.75,blue,'NewsIt');
 const tag=out(t,23.62,24.18)*(1-S(t,26.45,26.83));
 on(tag,()=>{c.translate(128,742+18*(1-tag));for(let i=0;i<2;i++){let x=17+i*24,y=10-i*12;circle(x,y,17,radial(c,x-7,y-6,23,[[0,'#fbffff'],[.44,'#b2dce2'],[1,'#3d7c8c']]))} type('Oxygen',88,23,51,ink,'News');});
 c.restore();
}
