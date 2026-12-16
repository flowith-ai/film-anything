// A two-ink animation stand. All positions are in pixels of the 1920 x 1080 plate.
const W=1920,H=1080, screenCanvas=document.querySelector('canvas');
let c=screenCanvas.getContext('2d',{alpha:false});
const K={ink:'#11191a',paper:'#eee7d2',hot:'#de3920',light:'#fff6da',red:'#cb331c',paler:'#a09e8e',asphalt:'#283232',lamp:'#c4f5b9',dial:'#161e1a',metal:'#686b61'};
const {hot,ink,paper,red,light}=K, {at,clamp,span,lerp:mix}=film, {PI,cos,sin,abs,sqrt,round,floor}=Math;
const I={}, files={eagle:'eagle.webp',grain:'grain.jpg',paper:'rag.jpg',ground:'ground.jpg',limb:'limb.jpg'};
film.wait(Promise.all([...Object.entries(files).map(async ([k,n])=>{let im=new Image(); im.src='assets/'+n;await im.decode(); I[k]=im;}),...['600 33px Plex','500 30px Plex','800 120px Display','600 44px Display'].map(s=>document.fonts.load(s))]).then(()=>prepare()));
function buf(w,h,draw){const z=document.createElement('canvas'); z.width=w;z.height=h;let saved=c;c=z.getContext('2d');draw();c=saved;return z}
function save(f){c.save();f();c.restore()}
function place(x,y,rot,scale,draw){save(()=>{c.translate(x,y);c.rotate(rot);c.scale(scale,scale);draw()})}
function alpha(a,draw){if(a>.0001)save(()=>{c.globalAlpha*=clamp(a);draw()})}
function shade(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
function rr(x,y,w,h,r,col,stroke=0){c.beginPath();c.roundRect(x,y,w,h,r); paint(col,stroke)}
function paint(col,stroke=0){if(stroke){c.lineWidth=stroke;c.strokeStyle=col;c.stroke()}else{c.fillStyle=col;c.fill()}}
function circ(x,y,r,col,sw=0,start=0,end=2*PI){if(r<.01)return;c.beginPath();c.arc(x,y,r,start,end);paint(col,sw)}
function cut(x,y,w,h,draw){save(()=>{c.beginPath();c.rect(x,y,w,h);c.clip();draw()})}
function path(pts,col,sw=0){c.beginPath();c.moveTo(...pts[0]);for(let p of pts.slice(1))c.lineTo(...p);if(!sw)c.closePath();paint(col,sw)}
function line(x,y,u,v,col,sw=2){path([[x,y],[u,v]],col,sw)}
function cross(x,y,r=15,col=ink,sw=2){line(x-r,y,x+r,y,col,sw);line(x,y-r,x,y+r,col,sw)}
function ramp(x,y,u,v,...stops){const m=c.createLinearGradient(x,y,u,v);stops.forEach((p,i)=>Array.isArray(p)?m.addColorStop(...p):m.addColorStop(i/(stops.length-1),p));return m}
function txt(s,x,y,sz,col=ink,face='Plex',weight=600,track=0,align='left',w=1e5){
 c.font=`${weight} ${sz}px ${face}`;c.letterSpacing=track+'px';c.textAlign=align;c.textBaseline='alphabetic';c.fillStyle=col;c.fillText(s,x,y,w);c.letterSpacing='0px';
}
const bold=(s,x,y,sz,col=ink,w,align='left',sp=-.025)=>txt(s,x,y,sz,col,'Display',800,sz*sp,align,w);
const mono=(s,x,y,sz=34,col=ink,track=1,align='left',w)=>txt(s,x,y,sz,col,'Plex',600,track,align,w);
const small=(s,x,y,col=ink,align='left',sz=29)=>mono(s,x,y,sz,col,1.7,align);
function paperBase(dx=0,dy=0){c.drawImage(I.paper,-64+dx,-100+dy,2048,1280)}
function inked(col){return buf(1800,1716,()=>{c.drawImage(I.eagle,0,0);c.globalCompositeOperation='source-in';shade(0,0,1800,1716,col)})}
function prepare(){
 I.edge=inked(light);I.reg=inked(hot);
 I.vign=buf(W,H,()=>{const g=c.createRadialGradient(870,385,185,940,500,1250);g.addColorStop(0,'rgba(255,244,214,.026)');g.addColorStop(.55,'rgba(22,19,10,.007)');g.addColorStop(1,'rgba(38,21,3,.123)');shade(0,0,W,H,g)});
 I.orb=buf(1600,1600,()=>{circ(800,800,799,ink);c.clip();c.drawImage(I.ground,-55,-20,1690,1673);shade(0,0,1600,1600,'#08121033')});
 I.horizon=buf(2600,1500,()=>{
  c.drawImage(I.limb,0,0);
  const field=c.getImageData(0,0,2600,1500),a=field.data;
  for(let x=0;x<2600;x++){
   for(let y=0;y<1500;y++){
    let k=(y*2600+x)*4;
    if(a[k]>130 && y>650)break;
    a[k+3]=0;
   }
  }
  c.putImageData(field,0,0);
 });
 buildInstrument();
}
function fin(t){let f=floor(t*15);c.drawImage(I.vign,0,0);save(()=>{c.globalCompositeOperation='overlay';c.globalAlpha=.16;c.drawImage(I.grain,-(f*157%275),-(f*113%401),2260,2260)});}
// Cut-paper white edge follows the photographic matte rather than the bounding box.
function lander(x,y,w,ang=0,keyline=1,slip=0){place(x,y,ang,w/1000,()=>{
 const blit=(im,dx,dy)=>c.drawImage(im,-500+dx,-411+dy,1000,954);
 if(slip)blit(I.reg,slip,slip*.63);
 if(keyline)for(let i=0;i<6;i++)blit(I.edge,cos(i*PI/3)*keyline,sin(i*PI/3)*keyline);
 blit(I.eagle,0,0);
})}
function reg(x,y,col=ink){cross(x,y,16,col,1.8);circ(x,y,8.2,col,1.6)}
function dash(a,b,d,e,col,w,len=9){save(()=>{c.setLineDash([len,len*.65]);line(a,b,d,e,col,w)})}
function curve(spec,col,width,start=1){c.save();c.strokeStyle=col;c.lineWidth=width;c.beginPath();c.moveTo(...spec[0]);for(let seg of spec.slice(1))c.bezierCurveTo(...seg);if(start<1)c.setLineDash([start*2500,10000]);c.stroke();c.restore()}
function target(x,y,r,p=1,col=hot){
 const a=-.8*PI;circ(x,y,r,col,5,a,a+2*PI*p);circ(x+3,y+2,r+4,col,2.5,a+.11,a+.11+6.6*p)
}
