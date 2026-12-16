const W=1920,H=1080,pi=Math.PI,tau=2*pi,wh=document.querySelector('canvas'),c=wh.getContext('2d',{alpha:false}),
 {sin,cos,exp,pow,floor,sqrt,abs}=Math, clamp=x=>Math.max(0,Math.min(1,x)),L=(a,b,t)=>a+(b-a)*t,
 R=(t,a,b)=>clamp((t-a)/(b-a)),S=(t,a=0,b=1)=>{let x=R(t,a,b);return x*x*(3-2*x)},Q=(t,a=0,b=1)=>{let x=R(t,a,b);return x*x*x*(10+x*(-15+6*x))}, out=(t,a,b)=>1-(1-R(t,a,b))**4,
 ink='#321e23',red='#bd1a2d',brick='#9c1924',paper='#faf2e5',blue='#2a596e',bone='#fff7e9',grey='#735d55';
let stage,data,seq,aa,codons,grain,deck,sun;
function on(k,draw){if(k<=0)return;c.save();c.globalAlpha*=Math.min(k,1);draw();c.restore()}
function circle(x,y,r,col){if(r<=0)return;c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=col;c.fill()}
function line(a,b,d,e,col,w=1){c.beginPath();c.moveTo(a,b);c.lineTo(d,e);c.strokeStyle=col;c.lineWidth=w;c.stroke()}
function type(s,x,y,px,col=ink,font='News',align='left',weight=480,spacing=undefined){c.save();c.font=`${font==='Plex'?500:weight} ${px}px ${font}`;c.letterSpacing=(spacing??(font==='Plex'?0:-.032*px))+'px';c.textAlign=align;c.textBaseline='alphabetic';c.fillStyle=col;c.fillText(s,x,y);c.restore()}
function words(s,x,y,px,t,start,end,color=ink,face='News',weight=480,align='left'){
 const enter=out(t,start,start+.82),exit=S(t,end-.34,end),u=enter*(1-exit);
 on(u,()=>{c.translate(x,y+(1-enter)*39-22*exit);c.scale(.978+.022*enter,1);type(s,0,0,px,color,face,align,weight)})}
function layer(w,h){let a=document.createElement('canvas');a.width=w;a.height=h;return a}
function radial(ctx,x,y,r,stops){let p=ctx.createRadialGradient(x,y,0,x,y,r);stops.forEach(([at,color])=>p.addColorStop(at,color));return p}
function field(){
 let seed=553,rand=()=>((seed=(seed*16807)%2147483647)/2147483647);grain=layer(740,631);let a=grain.getContext('2d'),im=a.createImageData(grain.width,grain.height);
 for(let i=0;i<im.data.length;i+=4){const v=(rand()+rand()+rand()-1.5);let z=v>0?252:27;im.data.set([z,z,z,Math.abs(v)*22],i)}a.putImageData(im,0,0);
 deck=layer(W,H);const d=deck.getContext('2d');d.fillStyle=radial(d,820,380,1360,[[0,'#fffaf0'],[.78,'#f6eee0'],[1,'#ecdfd3']]);d.fillRect(0,0,W,H);
 for(let i=0;i<145;i++){let x=rand()*W,y=rand()*H,r=40+rand()*230;d.fillStyle=radial(d,x,y,r,[[0,rand()>.4?'#9f482002':'#ffffff24'],[1,'#fff3e400']]);d.fillRect(x-r,y-r,2*r,2*r)}
 for(let i=0;i<17000;i++){let x=rand()*W,y=rand()*H; d.beginPath();d.moveTo(x,y);d.lineTo(x+rand()*7-3,y+rand()*6-3);d.lineWidth=rand()*.8;d.strokeStyle=rand()>.62?'#9a593310':'#fffaf045';d.stroke()}
 d.fillStyle=d.createPattern(grain,'repeat');d.globalAlpha=.67;d.fillRect(0,0,W,H);
}
function depth(ctx,object,x=0,y=0,w=W,h=H,r=0){ctx.save();if(r>0)ctx.filter=`blur(${r}px)`;ctx.drawImage(object,x,y,w,h);ctx.restore()}
function finish(t){c.save();let h=floor(t*12+.0001),x=(h*67)%600,y=(h*39)%550;c.translate(-x,-y);c.fillStyle=c.createPattern(grain,'repeat');c.globalAlpha=.37;c.fillRect(x,y,W,H);c.restore()}
const get=url=>fetch(url).then(x=>x.json());
film.wait(Promise.all([get('source/source.json'),get('source/structure.json'),document.fonts.load('480 180px News'),document.fonts.load('480 130px NewsIt'),document.fonts.load('500 130px Plex')]).then(([src,model])=>{
 data=model;stage=bench(model);seq=src.structure.sequences[0].letters;aa=src.structure.protein;codons=src.structure.codons;field();
}));
film.seek=(t)=>{c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.drawImage(deck,0,0);
 if(t<9.8)printFile(t);
 if(t>4.3&&t<17.99)strand(t);
 if(t>15.16&&t<28.14)fold(t);
 if(t>=26.6)blood(t);
 finish(t);
};
