const [c,W,H]=film.canvas(), tau=Math.PI*2, cos=Math.cos,sin=Math.sin,PI=Math.PI;
const ink='#101c26', cream='#f7efd9', fire='#ffab50', rusty='#b83b1e', steel='#48616a',grey='#aec0bd';
const clamp=x=>Math.min(1,Math.max(0,x)),soft=x=>x*x*(3-2*x),sm=(a,b,x)=>soft(clamp((x-a)/(b-a))),lerp=(a,b,x)=>a+(b-a)*x;
const img={};let D, dots, P,nT,example;
const load=(id,name)=>{let v=img[id]=new Image();v.src='art/'+name;return v.decode()};
film.wait(Promise.all([load('star','surface.jpg'),load('day','day.png'),load('night','night.png'),document.fonts.load('400 100px Book'),document.fonts.load('28px Type'),fetch('source/lightcurve.json').then(r=>r.json()).then(x=>D=x),fetch('source/rows.json').then(r=>r.json()).then(rows=>{
  example=rows.find(x=>x.pl_name==='TrES-2 b');P=example.pl_orbper;
  const sorted=rows.slice().sort((a,b)=>Number(b.discoverymethod==='Transit')-Number(a.discoverymethod==='Transit'));nT=sorted.filter(v=>v.discoverymethod==='Transit').length;
  // Allocate one equal-area mark per row in angular order, transit rows first.
  dots=sorted.map((r,i)=>({a:(i*2.399963229728653)%tau,d:Math.sqrt((i+.5)/rows.length)})).sort((a,b)=>a.a-b.a).map((pt,i)=>({...pt,row:sorted[i]}));
})]));
function group(alpha,fn){if(alpha<=0)return;c.save();c.globalAlpha*=alpha;fn();c.restore()}
function txt(s,x,y,size,col=ink,mono=false,align='left',weight=400){c.fillStyle=col;c.textAlign=align;c.font=mono?`${size}px Type`:`${weight} ${size}px Book`;c.letterSpacing=(mono?size*.061:-size*.035)+'px';c.fillText(s,x,y)}
function tag(s,x,y,col=ink,align='left'){txt(s,x,y,27,col,true,align)}
function line(x,y,a,b,col,w=1.5){c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke()}
function circ(x,y,r,col,sw=0){c.beginPath();c.arc(x,y,r,0,tau);if(sw){c.lineWidth=sw;c.strokeStyle=col;c.stroke()}else{c.fillStyle=col;c.fill()}}
function plus(x,y,l,col){line(x-l,y,x+l,y,col,1.7);line(x,y-l,x,y+l,col,1.7)}
function dial(x,y,r,n,offset,col,amp=1){for(let i=0;i<n;i++){
 let a=tau*i/n+offset,l=(i%15===0?28:i%5===0?15:6)*amp;line(x+r*cos(a),y+r*sin(a),x+(r+l)*cos(a),y+(r+l)*sin(a),col,i%15===0?2.4:1.25)
}}
function sun(x,y,r,t){
 c.save();c.translate(x,y);c.rotate(.018*t-.095);c.beginPath();c.arc(0,0,r,0,tau);c.clip();c.drawImage(img.star,-r,-r,2*r,2*r);c.restore();
 circ(x,y,r+2,'#f59d47',2);circ(x,y,r+12,'#ff9b5160',1.5);dial(x,y,r+24,360,.006*t,'#eebd83ae');
}
function planet(x,y,r){circ(x,y,r+1,'#fff1be',1.6);circ(x,y,r,'#0c151f')}
function graphite(){c.drawImage(img.night,0,0)}
function hero(t,last=false){
 graphite();const dt=last?t-29:t;
 let k=last?sm(0,6,dt):sm(-2,8,dt);let x=last?1480-100*k:1550-180*k,y=last?613:548,r=last?602+65*k:744-250*k;
 let bx=x+r*(last?-.71+dt*.225:-.72+.233*dt),by=y+r*(last?.25-dt*.035:-.11+dt*.032);
 sun(x,y,r,dt+(last?10:0));planet(bx,by,r*.129);
 const px=106;plus(px,102,12,fire);line(px+34,102,px+104,102,fire,2);tag(last?'TRANSIT':'EXOPLANET   /   TrES-2 b',px+131,111,cream);
 if(!last){
  txt('A passing',px-2,487,151,cream);txt('shadow',px-2,635,162,fire);
  tag('TRANSIT',px,854,fire);
  txt('A planet crosses its star.',px,924,55,cream);
 }else{
  txt('The light',px,471,133,cream);
  txt('gives it',px,605,133,cream);txt('away.',px,739,133,fire);
  tag('TrES-2 b',px,960,cream);
 }
}
function curve(t){
 c.drawImage(img.day,0,0);const expand=sm(10.6,13.65,t), span=.12*Math.pow(3.72/.12,expand),scale=824/span;
 const X=u=>965+scale*u, Y=f=>476+(1-f)*25000;
 plus(110,99,12,rusty);line(144,99,214,99,rusty,2);tag('KEPLER   /   TrES-2',242,108,ink); tag('STELLAR BRIGHTNESS',1810,108,steel,'right');
 group(1-sm(10.3,11,t),()=>txt('The starlight dips.',107,307,125,ink));
 group(sm(11.1,12.1,t),()=>{txt('Every '+P.toFixed(2)+' days.',107,307,125,ink);tag('ONE DIP PER ORBIT',1806,295,rusty,'right')});
 const y=Y(.99);for(let [v,h] of [['100%',476],['99%',y]]){line(142,h,1789,h,'#4a5b5b55',1.5);tag(v,125,h+9,steel,'right')}
 c.save();c.beginPath();c.rect(141,388,1648,510);c.clip();
 let head=lerp(-.112,.172,clamp((t-6.5)/5.25)),edge=t<10.8?Math.min(X(head),1790):1790;
 const pts=D.map(([d,f])=>[X(d),Y(f)]);c.lineJoin='round';c.lineCap='round';c.strokeStyle=ink;c.lineWidth=4.5;c.beginPath();let end;
 for(let i=1;i<pts.length;i++){let [a,b]=pts[i-1],[x,y]=pts[i];if(a>edge)break;const xx=Math.min(x,edge),yy=lerp(b,y,(xx-a)/(x-a));if(i===1)c.moveTo(a,b);c.lineTo(xx,yy);end=[xx,yy]}
 c.stroke();for(let [x,y] of pts)if(x<=edge&&x>115&&x<1810)circ(x,y,lerp(8,2.7,expand),ink);
 if(end&&t<10.74&&end[0]<1789){line(end[0],388,end[0],912,rusty,2);circ(...end,14,rusty)}c.restore();
 for(let i=-1;i<=1;i++){let [u,v]=D.filter(([d])=>Math.abs(d-i*P)<.075).reduce((m,n)=>m[1]<n[1]?m:n),x=X(u),a=i===0?sm(8.55,8.84,t):sm(13.26,13.62,t);group(a,()=>{const r=14+5*Math.sin(t*3+i);circ(x,Y(v),r+9,rusty,1.6);circ(x,Y(v),10,rusty)})}
 const bracket=sm(13.6,14.7,t);group(bracket,()=>{for(let i=-1;i<1;i++){let a=X(i*P),b=a+bracket*P*scale;line(a,411,b,411,rusty,2.3);for(let x of [a,b])line(x,402,x,420,rusty,2.3)}});
 line(142,932,1790,932,ink);for(let j=0;j<=96;j++)line(142+1647*j/96,932,142+1647*j/96,932+(j%12===0?19:7),ink);tag('TIME',1788,998,steel,'right');group(sm(8.6,9.2,t),()=>tag('TRANSIT',966,998,rusty,'center'));
}
function catalog(t){
 graphite();let t0=t-17, rise=sm(-.3,5.1,t0),sweep=sm(5.4,8.9,t0),zoom=sm(0,13,t0),x=1360,y=541,r=406+zoom*31;let lit=Math.round(nT*sweep);
 circ(x,y,r+15,'#e6c38966',1.3);dial(x,y,r+28,180,0,'#e6c389aa',sm(-2,2,t0));
 // Each row is a unique point in a sunflower disc. Reveal from core to limb, highlight in polar order.
 const angle=-PI/2+.085*(1-rise),bound=Math.sqrt(rise);let shown=0;
 for(let h=0;h<2;h++){
 c.beginPath();for(let i=0;i<dots.length;i++){let {a,d}=dots[i];if(d>bound||+(i<lit)!==h)continue;shown++;let f=clamp((bound-d)*20+sm(4.4,5.1,t0)),rr=(r*d+10*(1-f)),xx=x+rr*cos(a+angle),yy=y+rr*sin(a+angle);let sz=(h?3.93:3.56)*f*(r/437);c.moveTo(xx+sz,yy);c.arc(xx,yy,sz,0,tau)}c.fillStyle=h?fire:cream;c.fill()}
 if(lit>0){const a=dots[lit-1].a+angle;line(x+(r+8)*cos(a),y+(r+8)*sin(a),x+(r+60)*cos(a),y+(r+60)*sin(a),fire,4)}
 plus(110,99,12,fire);line(144,99,214,99,fire,2);tag('EXOPLANETS   /   1992–2026',242,108,cream);
 const format=v=>v.toLocaleString('en-US');
 txt(format(shown),101,422,201,cream);txt('planets in the catalog',110,508,61,cream);
 line(113,568,749,568,'#f5e8cd66',2);
 group(1-sm(4.93,5.24,t0),()=>{txt('One dot per planet.',110,697,60,cream);tag('ALL DISCOVERY METHODS',110,947,grey)});
 group(sm(5.16,5.54,t0),()=>{txt(format(lit),101,768,180,fire);txt('found by transit',110,859,65,cream);group(sm(8.85,9.3,t0),()=>tag(Math.round(100*nT/dots.length)+'% OF THE CATALOG',110,958,fire))});
}
film.seek=t=>{if(t<6.5)hero(t);else if(t<17)curve(t);else if(t<29)catalog(t);else hero(t,true)};
