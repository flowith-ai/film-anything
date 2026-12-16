// The crane is made of folded triangles. Project each crease after folding,
// so foreshortening and the near / far wing order follow the turn.
function crane(x,y,size,t,yaw,roll,phase,sewn){
 const k=size/403; c.save();c.translate(x,y);c.rotate(roll);c.scale(k,k);
 const a=yaw,b=.41+.14*sin(.84*t)*(1-sewn),ca=cos(a),sa=sin(a),cb=cos(b),sb=sin(b);
 const fold=mix(.39+.70*sin(phase),.61,sewn),lift=sin(fold),reach=cos(fold);
 function pr([x,y,z=0]){let h=x*ca+z*sa,zz=z*ca-x*sa,d=1300/(1300-zz);return[d*h,d*(y*cb+zz*sb)]}
 const A=[-64,1],B=[62,-8],C=[0,-57],D=[3,41],E=[-9,3,24],F=[168,-136],K=[205,-79];
 const tail=[-198,-96],beak=[151,-125];
 const s=ca>=0?1:-1;
 function facet(p,col,col2,pattern=false){let pts=p.map(pr);let f=grad(...pts[0],...pts[2],col,col2);let face=poly(pts,f,'#b87231',1.6);
  if(pattern){c.save();c.clip(face);
   let [u,v]=pts[2],[g,h]=pts[1];c.translate(u,v);c.rotate(Math.atan2(h-v,g-u));const stretch=hypot(u-g,v-h)/250;c.scale(stretch,stretch*.92+.08);
   for(let i=-2;i<7;i++)for(let j=-3;j<4;j++){
    let x=16+i*40,y=j*40+(i%2)*20;
    for(let a=0;a<4;a++){let q=new Path2D;q.arc(x,y,5+4.6*a,-1.57,1.57);paint(q,null,'#bc642768',1.3)}
   }c.restore()}
  if(sewn>.03){c.save();c.globalAlpha*=sewn;c.clip(face);for(let j=-350;j<350;j+=4)line(j,-290,j+170,290,'#a46f3888',1.1);c.restore()}
  paint(face,null,'#fff1bcda',1.03);
 }
 function wing(side,near){
  const end=[-98-25*reach,-213*lift-7,side*212*reach],hip=[-15,12,side*23];
  const ridge=[-49,-20-82*lift,side*(79*reach+8)];
  facet([A,ridge,end],near?'#ce7333':'#d99136','#ffe6a5');
  facet([ridge,B,end],near?'#f4b54c':'#fff9de',near?'#fff5d2':'#f6cb6e',true);
  facet([A,hip,ridge],near?'#9a4523':'#be6927','#c88539');
  facet([hip,B,ridge],near?'#fff4c3':'#e69a40','#f8b848');
  let [xx,yy]=pr(end),[bx,by]=pr(B);line(xx,yy,bx,by,ivory,1.6);
 }
 light(-10,-38,258,'#feb65a',.23*(1-sewn));
 wing(-s,false);
 facet([tail,[-43,-13],D],'#ffe394','#ae5629');facet([tail,A,[-27,7]],'#fff9d7','#eba845');
 facet([A,C,B],'#ffdc7f','#fff9ce');facet([A,D,B],'#ffdf75','#a75620');facet([D,[34,-8],F],'#a95a24','#f8ae4e');
 facet([[33,-4],F,[71,-2]],'#ffe397','#ffffe1');facet([beak,K,F],'#ae461e','#ec9035');
 facet([[157,-112],K,[165,-126]],'#ffd47d','#ed9b31');
 facet([A,D,E],'#f9be51','#fff1b6');facet([E,D,B],'#bd6429','#ffda79');
 wing(s,true);
 c.restore()
}
// Shape-preserving cubic Hermite timeline with smooth speed through key poses.
function curve(t,a){let i=0;while(i<a.length-2&&t>a[i+1][0])i++;
 let lo=a[i],hi=a[i+1],before=a[max(0,i-1)],after=a[min(i+2,a.length-1)],dt=hi[0]-lo[0],z=clamp((t-lo[0])/dt),u=z*z*(3-2*z);
 return lo.slice(1).map((v,j)=>{j++;let p=(hi[j]-before[j])/(hi[0]-before[0]),q=(after[j]-lo[j])/(after[0]-lo[0]);return mix(v,hi[j],u)+dt*z*(1-z)*(p*(1-z)-q*z)})}
// x, y, wing scale, yaw and tilt. Time relative to the piano pickup.
const flight=[[-1,-170,1080,600,.47,-.13],[0,509,933,517,.47,-.14],[1.43,816,813,370,.21,.10],[2.74,839,987,247,-1.12,.16],[3.65,712,1088,202,-2.31,-.13],[4.76,481,973,211,-2.82,.27],[5.91,299,749,248,-3.48,.53],[6.85,285,679,265,-4.1,.35],[7.73,167,894,213,-4.83,-.12],[8.64,297,755,186,-5.87,-.18],[9.83,441,650,237,-6.10,-.07],[11.06,733,677,224,-5.89,.21],[12.04,846,749,212,-5.53,.12],[13.05,858,1008,332,-4.51,.11],[14.42,678,1217,480,-3.59,-.05],[15.68,307,1146,412,-3.1,.31],[16.62,271,913,331,-2.13,.17],[17.54,326,802,287,-.76,.16],[18.65,512,975,240,.11,.03],[20.33,570,1258,219,.34,-.04],[21.82,540,1298,222,.43,-.045],[26,540,1298,222,.43,-.045]];
function flap(t){return t*4.94+.36*sin(t*1.06)+1.62}
function motion(t){let [x,y,w,a,b]=curve(t,flight),s=1-at(t,18.29,21.35);
 return [x,y+s*13*cos(flap(t)+.55),w,a,b+.046*s*cos(flap(t)-.5)]}
