import {spring,Easing} from 'remotion';
const theme={chalk:'#fff6e5',ink:'#17272e',spice:'#ffc078',smooth:{mass:1,damping:23,stiffness:146}};
const c=document.querySelector('canvas').getContext('2d',{alpha:false}),W=1920,H=1080;
const vignette=c.createRadialGradient(960,520,420,960,520,1150);vignette.addColorStop(0,'#0f1c2900');vignette.addColorStop(1,'#160e062d');
film.wait(Promise.all([document.fonts.load('650 100px Manrope'),document.fonts.load('800 36px Manrope')]));
const clip=x=>Math.max(0,Math.min(x,1));
function line(str,x,y,size,color,t,until=15,wt=650,spacing=-.055){
 c.save();c.font=`${wt} ${size}px Manrope`;c.letterSpacing=`${size*spacing}px`;c.fillStyle=color;
 for(const [i,w] of str.split(' ').entries()){
 const p=clip(spring({fps:film.fps,frame:Math.max(0,(t-i*.083)*film.fps),config:theme.smooth}));
 const k=Easing.cubic(clip((t-until+.26)/.26));c.save();c.globalAlpha=p*(1-k);c.translate(x,y+size*((1-p)*.35-k*.16));c.scale(.97+.03*p,.97+.03*p);c.fillText(w,0,0);c.restore();x+=c.measureText(w).width+size*.235;
 }c.restore();return x-size*.235;
}
film.seek=async t=>{
 let f=Math.min(359,Math.round(t*30));let pic=new Image();pic.src='plates/'+String(f).padStart(4,'0')+'.jpg';await pic.decode();c.drawImage(pic,0,0,W,H);c.fillStyle=vignette;c.fillRect(0,0,W,H);
 if(t<2.5)line(film.props.opener,846,232,100,theme.chalk,t,2.47);
 if(t>=8.5){const edge=line(film.props.name,120,240,142,theme.ink,t-8.65);line(film.props.stamp,edge+29,169,45,theme.ink,t-8.99,15,750,.09);}
};
