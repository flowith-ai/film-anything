// Match cut, wide: the next command in the listing, at the nominal +26 mark.
function wide(t){
 const p=at(t,-.64,5.5), pos=at(t,-.3,4.95,'out');
 shade(0,0,W,H,ink);
 const x=1319+50*pos,y=260+125*p,sz=297-68*pos;
 const pulse=at(t,.18,.73,'outQuint');
 place(x,y,-.294-.18*p,1,()=>{
   let h=H*1.23;
   for(let i=0;i<3;i++){
    let a=[.132,.088,.032][i]*(.5+.66*pulse),w=14-i*4;
    path([[-w,sz*.204],[w,sz*.204],[w+h*a,h],[-w-h*a,h]],[hot,'#f65b23',light][i]);
   }
 });
 lander(x,y,sz,-.294-.18*p,4.7);
 // Hard photographic horizon, riding forward underneath the vehicle.
 place(-168-303*p,-160+40*(1-p),-.060+.008*p,1,()=>{
    c.drawImage(I.horizon,0,0,2744,1583);
 });
 const show=at(t,-.035,.58,'out');
 cut(106,78,920,492,()=>{
  place(135,149+440*(1-show),0,1,()=>{
    small('26 SECONDS AFTER IGNITION',0,0,light);line(1,38,700,38,hot,5);
    bold('THROTTLE UP',-4,209,199,light,773);
    mono('P63ZOOM   /   CADR  FLATOUT',0,284,37,paper,.33);
  });
 });
 const cred=at(t,.52,1.05,'outQuint');
 cut(110,762,965,249,()=>{place(138,871+229*(1-cred),0,1,()=>{
  shade(-18,-55,691,150,ink);small('IGNITION ROUTINE BY',8,1,light);mono('PETER ADLER  /  DON EYLES',6,63,38,light,.5);
 })});
 reg(1820,93,paper);cross(1024,284,16,paper);cross(1695,284,16,paper);
}
