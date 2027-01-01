'use strict';
// Offline export only: no writes to the live D1 database.
const fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path');
const dir=process.argv[2],id=process.argv[3],out=process.argv[4];
try{
 const hex=process.env.BACKUP_KEY_HEX;
 if(!dir||!/^[a-f0-9-]{36}$/i.test(id||'')||!out||! /^[a-f0-9]{64}$/i.test(hex||''))throw Error('Usage: set BACKUP_KEY_HEX; node cloud/restore-export.js BACKUP_DOWNLOAD_DIR BACKUP_ID NEW_DB_JSON');
 const parts=fs.readdirSync(dir).map(f=>({f,m:f.match(/^rev-(\d+)_([a-f0-9-]{36})_part-(\d+)-of-(\d+)\.enc$/i)})).filter(x=>x.m&&x.m[2]===id).sort((a,b)=>+a.m[3]-+b.m[3]);
 if(!parts.length||parts.length!==+parts[0].m[4]||parts.some((p,i)=>+p.m[3]!==i+1||p.m[4]!==parts[0].m[4]||p.m[1]!==parts[0].m[1]))throw Error('Missing or inconsistent backup parts');
 const b=Buffer.concat(parts.map(p=>fs.readFileSync(path.join(dir,p.f))));
 const dc=crypto.createDecipheriv('aes-256-gcm',Buffer.from(hex,'hex'),b.subarray(0,12));dc.setAuthTag(b.subarray(b.length-16));
 const v=JSON.parse(Buffer.concat([dc.update(b.subarray(12,b.length-16)),dc.final()]));
 if(v.format!=='stockmitra-backup-v1'||v.revision!==+parts[0].m[1]||!v.state.users)throw Error('Invalid backup');
 fs.writeFileSync(out,JSON.stringify(v.state,null,2),{mode:0o600,flag:'wx'});
 console.log('Verified backup revision '+v.revision+'. Exported private db.json; protect/delete when finished.');
}catch(e){console.error(e.message);process.exitCode=1;}
