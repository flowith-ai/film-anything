/* La Rotonda | All coordinates are printer's units. The scan is 1240 units wide. */
const canvas=document.querySelector('canvas'), c=canvas.getContext('2d',{alpha:false});
const W=1080,H=1602, CX=W/2,CY=H/2, pi=Math.PI,tau=2*pi, sx=1240/2534, sy=3761*sx,
  {sin,cos,sqrt,abs,max,min,pow,exp,hypot,atan2}=Math, {at,clamp,lerp:L,span}=film,
  paper='#f0e2c5', burnt='#5b301b',ink='#30231a', red='#ad321b', verm='#c63c20', A={};
function setup(w,h){canvas.width=w;canvas.height=h;canvas.style.width='100%';canvas.style.height='100%';c.scale(w/W,h/H);c.imageSmoothingQuality='high';c.lineCap=c.lineJoin='round'}
setup(film.width||W,film.height||H);
film.wait(Promise.all('stock.jpg folio.jpg plan.png section.png pediment.png column.png figure.png muse.png lantern.png window.png arch.png door.png light.png'.split(' ').map(async f=>{let im=new Image(); im.src='assets/'+f;await im.decode();A[f.split('.')[0]]=im})));
function save(fn){c.save();fn();c.restore()}
function opacity(o,fn){if(o>.001)save(()=>{c.globalAlpha*=min(1,o);fn()})}
function push(x,y,s,r,fn){save(()=>{c.translate(x,y);c.scale(s,s);c.rotate(r);fn()})}
function path(pts,close=false){c.beginPath();c.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)c.lineTo(...pts[i]);if(close)c.closePath()}
function fill(f){if(f){c.fillStyle=f;c.fill()}}
function stroke(f,w=1){if(f&&w>0){c.strokeStyle=f;c.lineWidth=w;c.stroke()}}
function poly(pts,f,g,w){path(pts,true);fill(f);stroke(g,w)}
function line(pts,g=ink,w=1.1){path(pts);stroke(g,w)}
function circle(x,y,r,f,g,w){c.beginPath();c.arc(x,y,r,0,tau);fill(f);stroke(g,w)}
function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
function grad(g,colors){colors.forEach((q,i)=>Array.isArray(q)?g.addColorStop(...q):g.addColorStop(i/(colors.length-1),q));return g}
function strip(x,y,X,Y,...cols){return grad(c.createLinearGradient(x,y,X,Y),cols)}
function dab(x,y,w,h,color,rotation=0){save(()=>{c.translate(x,y);c.rotate(rotation);c.scale(w,h);circle(0,0,1,grad(c.createRadialGradient(0,0,0,0,0,1),[color,'#4e230e00']))})}
function paperBase(t){let z=1+.076*cos(.26*t+.4);push(CX,CY,z,-.015*sin(t*.4),()=>{c.drawImage(A.stock,-935+44*cos(.24*t),-965+52*sin(.26*t));});}
function finish(t,f=1){opacity(f,()=>{
 let a=-315+470*sin(t*.46-.7);c.globalCompositeOperation='multiply';rect(0,0,W,H,strip(a-500,884,a+1060,385,'#86543085','#9c764529','#ecbd6404','#ad81501d','#5425044d'));
 rect(0,0,W,H,grad(c.createRadialGradient(568,661,315,CX,CY,1035),['#fffaef00','#ecd18d16','#814e2442']));c.globalCompositeOperation='screen';dab(554+340*sin(.36*t),710+270*sin(.5*t),825,963,'#f6b85c19');
})}
function arcP(x,y,r,a,b,col=red,w=1.3,rough=.2){let pts=[],n=Math.ceil(abs(b-a)*65);if(n<1)return;for(let i=0;i<=n;i++){let v=L(a,b,i/n),R=r+rough*(sin(v*14)+.47*sin(29*v)+.25*sin(97*v));pts.push([x+R*cos(v),y+R*sin(v)])}line(pts,col,w)}
// Accelerate and brake with a sinusoidal ramp, cruising between ramps.
function travel(t,a,b,r=.23){let u=clamp((t-a)/(b-a));let v=min(u,1-u);let h=v<r?.5*(v-r/pi*sin(pi*v/r)):v-.5*r;return u>.5?1-h/(1-r):h/(1-r)}
function dashes(p,q,a,b,f=red,w=1,d=[8,4,1,4]){if(b<=a)return;save(()=>{c.setLineDash(d);line([p.map((v,i)=>L(v,q[i],a)),p.map((v,i)=>L(v,q[i],b))],f,w)})}
