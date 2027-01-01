'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{spawn}=require('node:child_process');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'stockmitra-video-'));
const base='http://127.0.0.1:19023',child=spawn(process.execPath,['server.js'],{cwd:path.join(__dirname,'..'),env:{...process.env,PORT:'19023',BNX_MODE:'demo',BNX_DATA_DIR:dir},stdio:'inherit'});
(async()=>{try{
 for(let i=0;i<60;i++){try{if((await fetch(base+'/api/info')).ok)break;}catch{}await new Promise(r=>setTimeout(r,100));}
 const media=fs.readFileSync(path.join(__dirname,'../public/stockmitra-demo.mp4'));
 const head=await fetch(base+'/stockmitra-demo.mp4',{method:'HEAD'});assert.equal(head.status,200);assert.equal(+head.headers.get('content-length'),media.length);
 const part=await fetch(base+'/stockmitra-demo.mp4',{headers:{Range:'bytes=0-127'}});assert.equal(part.status,206);assert.equal(part.headers.get('content-type'),'video/mp4');assert.equal(part.headers.get('accept-ranges'),'bytes');assert.equal(part.headers.get('content-range'),'bytes 0-127/'+media.length);assert.deepEqual(Buffer.from(await part.arrayBuffer()),media.subarray(0,128));
 const suffix=await fetch(base+'/stockmitra-demo.mp4',{headers:{Range:'bytes=-128'}});assert.equal(suffix.status,206);assert.deepEqual(Buffer.from(await suffix.arrayBuffer()),media.subarray(-128));
 const invalid=await fetch(base+'/stockmitra-demo.mp4',{headers:{Range:'bytes='+media.length+'-'}});assert.equal(invalid.status,416);
 assert.equal((await fetch(base+'/stockmitra-demo.html')).status,200);
 for(const lang of ['en','bn','hi']){const r=await fetch(base+'/stockmitra-demo-'+lang+'.vtt');assert.equal(r.status,200);assert.match(await r.text(),/^WEBVTT/)}
 const poster=await fetch(base+'/stockmitra-demo-poster.png');assert.equal(poster.status,200);assert.match(poster.headers.get('content-type'),/image\/png/);
 console.log('PASS: public demo player, MP4 metadata, byte-range seek, subtitle tracks, poster, unauthenticated access.');
}finally{child.kill();fs.rmSync(dir,{recursive:true,force:true})}})().catch(e=>{console.error(e);process.exitCode=1});
