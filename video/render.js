// node render.js            => silent.mp4 (30fps)   |  node render.js --at 1,2,3 dir => stills
const {chromium}=require('playwright'),{spawn}=require('child_process'),fs=require('fs'),path=require('path');
const FPS=30,DUR=69.5,N=4,at=process.argv.indexOf('--at');
(async()=>{const b=await chromium.launch();const pg=async()=>{const p=await b.newPage({viewport:{width:1080,height:1920}});p.on('pageerror',e=>{console.error(e);process.exit(1)});await p.goto('file://'+path.join(__dirname,'film.html')+'?render');await p.evaluate(async()=>{await Promise.all([...document.fonts].map(f=>f.load()));await Promise.all([...document.images].map(i=>i.decode()))});return p};
if(at>0){const p=await pg(),d=process.argv[at+2];fs.mkdirSync(d,{recursive:true});for(const t of process.argv[at+1].split(',')){await p.evaluate(t=>seek(t),+t);await p.screenshot({path:`${d}/${(+t).toFixed(2).padStart(5,'0')}.jpg`,type:'jpeg',quality:85})}return b.close()}
const out=process.argv[2]||'silent.mp4',parts=[];
await Promise.all(Array.from({length:N},async(_,w)=>{const p=await pg(),a=Math.round(w*DUR*FPS/N),z=Math.round((w+1)*DUR*FPS/N),f=`${out}.${w}.mp4`;parts[w]=f;
const ff=spawn('ffmpeg',['-y','-v','error','-f','image2pipe','-c:v','mjpeg','-r',FPS,'-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-threads','1','-preset','veryfast','-crf','17',f],{stdio:['pipe','inherit','inherit']});
for(let i=a;i<z;i++){await p.evaluate(t=>seek(t),i/FPS);const s=await p.screenshot({type:'jpeg',quality:93});if(!ff.stdin.write(s))await new Promise(r=>ff.stdin.once('drain',r))}
ff.stdin.end();await new Promise(r=>ff.on('close',r))}));
await b.close();fs.writeFileSync(out+'.txt',parts.map(f=>`file '${path.resolve(f)}'`).join('\n'));
await new Promise(r=>spawn('ffmpeg',['-y','-v','error','-f','concat','-safe','0','-i',out+'.txt','-c','copy',out],{stdio:'inherit'}).on('close',r));
[...parts,out+'.txt'].forEach(f=>fs.unlinkSync(f))})()
