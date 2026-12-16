// Optional native path for long renders. Same sketch, fed as RGBA to FFmpeg.
// Direct master render with no on-disk print. Node 24, @napi-rs/canvas 1.2.1.
const {createCanvas}=require('@napi-rs/canvas'), pond=require('./pond.js'), S=require('./source/sound.json');
const {spawn}=require('node:child_process'), {once}=require('node:events');
process.chdir(__dirname);
const plan=require('./film.json'), [w,h]=plan.size, rate=plan.fps;
const duration=Math.min(plan.seconds, +process.argv[2]||plan.seconds);
const frames=Math.round(duration*rate), full=duration===plan.seconds;
require('node:fs').mkdirSync('out',{recursive:true});
const output=full?'out/film.mp4':'out/test.mp4';
const c=createCanvas(w,h), draw=pond(c,S,createCanvas);
const ff=spawn('ffmpeg',['-y','-hide_banner','-loglevel','error','-f','rawvideo','-pix_fmt','rgba','-s',`${w}x${h}`,'-r',String(rate),'-i','-','-i','source/aria.ogg','-map','0:v','-map','1:a','-af','aresample=48000,volume=6.3dB','-c:a','aac','-b:a','256k','-vf','scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-c:v','libx264','-crf','21','-maxrate','4740k','-bufsize','8800k','-preset','fast','-movflags','+faststart','-metadata','title=Aria','-metadata','artist=Kimiko Ishizaka','-metadata','composer=J.S. Bach','-t',String(duration),output],{stdio:['pipe','inherit','inherit']});
const closed=once(ff,'close');
(async()=>{
 const start=Date.now();
 for(let i=0;i<frames;i++){
   draw(i/rate);
   if(!ff.stdin.write(c.data()))await once(ff.stdin,'drain');
   if(i%450===0)console.log(`${i} / ${frames} frames · ${((Date.now()-start)/1000).toFixed(0)}s`);
 }
 ff.stdin.end(); const [code]=await closed;if(code!==0)throw Error('Encoder stopped.');
})().catch(e=>{ff.kill();console.error(e);process.exitCode=1});
