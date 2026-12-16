// Rebuild with NODE_PATH pointing to an installation of astronomy-engine 2.1.19.
const A=require('astronomy-engine'), fs=require('node:fs');
process.chdir(__dirname+'/..');
const instant='1998-10-23T21:40:00+09:00';
const d=new Date(instant), obs=new A.Observer(35.0211,135.7538,0);
const now=A.MakeTime(d), mat=A.Rotation_EQJ_HOR(now,obs);
const stars=require('../source/stars.6.json').features.map(f=>{
 const [ra,dec]=f.geometry.coordinates;
 const eqj=A.VectorFromSphere(new A.Spherical(dec,ra,1),now);
 const hz=A.HorizonFromVector(A.RotateVector(mat,eqj),'normal');
 return [+hz.lon.toFixed(4),+hz.lat.toFixed(4),f.properties.mag,+(f.properties.bv||0),f.id];
}).filter(s=>s[1]>0);
const bodies={};
for(const body of ['Sun','Moon','Jupiter','Saturn']) {
 const eq=A.Equator(body,d,obs,true,true);
 const h=A.Horizon(d,obs,eq.ra,eq.dec,'normal'),geometric=A.Horizon(d,obs,eq.ra,eq.dec);
 const b=bodies[body]={az:h.azimuth,alt:h.altitude,geometricAltitude:geometric.altitude};
 if(body!='Sun'&&body!='Moon') stars.push([b.az,b.alt,A.Illumination(body,d).mag,.81,body]);
}
const set=A.SearchRiseSet('Moon',obs,-1,new Date('1998-10-23T00:00:00+09:00'),1).date;
const sky={instant,utc:d.toISOString(),observer:obs,moonsetUTC:set.toISOString(),bodies,stars};
fs.writeFileSync('assets/sky.js','const SKY='+JSON.stringify(sky)+';\n');
const {stars:_,...summary}=sky;
console.log(summary,stars.length);
const text='23 October 1998, 21:40, Kyoto. The night she was born.';
const where='Astronomy Engine 2.1.19; tools/sky.cjs. https://github.com/cosinekitty/astronomy';
const src={version:1,kind:'date',title:text,origin:{typed:text},facts:[
 ['date','23 October 1998','as typed'],['time there','21:40','as typed'],['place','Kyoto','as typed'],['dedication','The night she was born.','as typed'],['reference location',obs,'Kyoto city centre, rounded city reference, https://www.geonames.org/1857910/kyoto.html ; not a birth address'],['local time to UTC',sky.utc,'Asia/Tokyo; IANA tzdb via Python zoneinfo: https://data.iana.org/time-zones/tzdb/asia'],['local sky',bodies,where],['moonset UTC',sky.moonsetUTC,where],['stellar catalogue','J2000 stars from XHIP (Anderson & Francis), encoded by Olaf Frohn','https://github.com/ofrohn/d3-celestial/blob/master/data/stars.6.json']
].map(([what,value,where])=>({what,value,where})),media:['assets/city.webp','assets/sleep.webp'],palette:['#0d2137','#335974','#e7b55f','#ffecca','#bc3923'],structure:summary,text};
fs.writeFileSync('source/source.json',JSON.stringify(src,null,2)+'\n');
