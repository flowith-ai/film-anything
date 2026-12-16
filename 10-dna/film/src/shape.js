// Geometry from C-alpha coordinates. Both generator and film run offline.
const V = (() => {
  const add=(a,b)=>a.map((x,i)=>x+b[i]), sub=(a,b)=>a.map((x,i)=>x-b[i]);
  const mul=(a,k)=>a.map(x=>x*k),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0), cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u],
    norm=a=>mul(a,1/(Math.hypot(...a)||1)), lerp=(a,b,t)=>add(mul(a,1-t),mul(b,t)),sum=a=>a.reduce(add,[0,0,0]),mean=a=>mul(sum(a),1/a.length),
    matrix=(a,b)=>a.map(r=>b[0].map((v,i)=>dot(r,b.map(row=>row[i])))),mv=(m,v)=>m.map(r=>dot(r,v)), rx=a=>[[1,0,0],[0,Math.cos(a),-Math.sin(a)],[0,Math.sin(a),Math.cos(a)]],ry=a=>[[Math.cos(a),0,Math.sin(a)],[0,1,0],[-Math.sin(a),0,Math.cos(a)]],rz=a=>[[Math.cos(a),-Math.sin(a),0],[Math.sin(a),Math.cos(a),0],[0,0,1]],rot=(x,y,z)=>matrix(rz(z),matrix(ry(y),rx(x))),
    flatten=m=>m[0].flatMap((_,j)=>m.map(r=>r[j]));
  return {add,sub,mul,dot,cross,norm,lerp,sum,mean,matrix,mv,rx,ry,rz,rot,flatten};
})();
function shapeKit() {
 const {add,sub,mul,dot,cross,norm,lerp,sum,mean,matrix,mv,rot,flatten}=V;
 const pi=Math.PI, tau=2*pi, mix=(a,b,t)=>a+(b-a)*t,clamp=x=>Math.min(1,Math.max(0,x)),smooth=x=>clamp(x)**2*(3-2*clamp(x));
 function grid(out,n,m,fn) {
   const base=out.v.length/9;
   for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
      let {p,N,uv,ao}=fn(i/n,j/m,i,j);out.v.push(...p,...N,uv?.[0]??i/n,uv?.[1]??j/m,ao??1);
      if(i*j){let k=base+(m+1)*i+j;out.f.push(k-m-2,k-1,k,k-m-2,k,k-m-1)}
   }
 }
 const blank=()=>({v:[],f:[]});
 function sphere(s,center,r,n=12,m=16){grid(s,n,m,(u,v)=>{let a=u*pi,b=v*tau,N=[Math.sin(a)*Math.cos(b),Math.sin(a)*Math.sin(b),Math.cos(a)];return{p:add(center,mul(N,r)),N}})}
 function tube(s,a,b,r){const D=norm(sub(a,b)),A=norm(cross(D,Math.abs(D[0])<.8?[1,0,0]:[0,1,0])),B=cross(D,A);grid(s,1,8,(u,v)=>{let N=add(mul(A,Math.cos(tau*v)),mul(B,Math.sin(tau*v)));return{p:add(lerp(a,b,u),mul(N,r)),N}})}
 function ligands(data){
  const h=blank(),f=blank(),o=blank(),ats=data.heme;
  for(let i=0;i<ats.length;i++){
   let a=ats[i]; sphere(h,a,.285,5,8);
   for(let j=0;j<i;j++)if(Math.hypot(...sub(a,ats[j]))<2.18)tube(h,a,ats[j],.185);
  }
  sphere(f,data.iron,.97,16,24);for(let p of data.oxygen)sphere(o,p,1.12,18,24);
  return {heme:h,iron:f,oxy:o}
 }
 function curve(data){
  // First valine is unresolved in 2DN1; start the measured ribbon at residue 2.
  const ca=data.carbon, n=ca.length-1,at=(a,x)=>a[Math.max(0,Math.min(x,n))];
  const h=ca.map((_,i)=>Math.max(...data.helices.map(([a,b])=>smooth(Math.min(i+2-a+1.6,b-(i+2)+1.6)/2))));
  const pts=ca.map((v,i)=>lerp(v,mean([at(ca,i-1),at(ca,i+1)]),.4-.23*h[i]));
  const C=x=>{let i=Math.floor(x),t=x-i;const a=at(pts,i-1),b=at(pts,i),c=at(pts,i+1),d=at(pts,i+2);
   return b.map((v,j)=>v+.5*t*((c[j]-a[j])+t*((2*a[j]-5*v+4*c[j]-d[j])+t*(3*(v-c[j])+d[j]-a[j]))))};
  let prev,frames=[];const res=8;
  for(let i=0;i<=n*res;i++){
   const t=i/res,p=C(t),T=norm(sub(C(t+.02),C(t-.02))),r=Math.floor(t),q=mix(h[r],at(h,r+1),t-r);
   let axis=norm(sub(C(t+1.8),C(t-1.8))),wide=norm(sub(axis,mul(T,dot(axis,T))));
   if(prev){let proj=norm(sub(prev,mul(T,dot(prev,T))));if(dot(proj,wide)<0)wide=mul(wide,-1);wide=norm(lerp(proj,wide,q*.48));}
   prev=wide;const up=norm(cross(T,wide));let oc=0;let light=[0,0,0];
   for(let k=0;k<=n;k+=2){if(Math.abs(t-k)<2.15)continue;const D=sub(pts[k],p),l=dot(D,D);if(l>240)continue;const w=1/(l+3);oc+=w;light=add(light,mul(norm(D),w))}
   frames.push({p,T,wide,up,q,oc,light});
  }
  const mesh=blank(),m=16,loc=(i,v)=>{
    const a=frames[i],c=Math.cos(tau*v),s=Math.sin(tau*v),w=.49+1.28*a.q,h=.48-.214*a.q;
    const exp=1-.37*a.q, signed=x=>Math.sign(x)*Math.pow(Math.abs(x),exp);
    return add(a.p,add(mul(a.wide,w*signed(c)),mul(a.up,h*signed(s))))};
  grid(mesh,n*res,m,(u,v,i,j)=>{
    let a=frames[i],p=loc(i,v),U=sub(loc(Math.min(i+1,n*res),v),loc(Math.max(i-1,0),v)),D=sub(loc(i,v+.001),loc(i,v-.001)),N=norm(cross(D,U));
    if(dot(N,sub(p,a.p))<0)N=mul(N,-1);
    const ao=Math.max(.24,1.02-.93*a.oc-1.7*dot(a.light,N));
    return {p,N,uv:[u,v],ao};
  });
  mesh.path=frames.map(a=>a.p);mesh.stride=m*6;return mesh;
 }
 function disc(){// Biconcave disk • normalized radius, smoothly closed rim
  let g=blank();function prof(a){let r=Math.sin(a),q=r*r;return [r,.5*Math.cos(a)*(.207+2.003*q-1.123*q*q)]}
  grid(g,92,144,(u,v)=>{const a=u*pi,b=v*tau,[r,z]=prof(a),[r1,z1]=prof(a+.0005),[r2,z2]=prof(a-.0005),X=Math.cos(b),Y=Math.sin(b);return{p:[r*X,r*Y,z],N:norm([(z2-z1)*X,(z2-z1)*Y,r1-r2]),ao:.78+.22*smooth(r*1.54)}});return g;
 }
 return {curve,ligands,disc,sphere,blank};
}
