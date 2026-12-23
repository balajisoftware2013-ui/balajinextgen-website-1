// Saves Balaji Education Hub forms in D1. Separate from your login API.
// Bindings: DB (your D1 database). Secret: ADMIN_KEY (long random text).
const ORIGINS = ['https://balajinextgen.in', 'https://www.balajinextgen.in', 'https://localhost', 'capacitor://localhost'];
const FIELDS = ['roll', 'name', 'phone', 'parent', 'pphone', 'email', 'course', 'education', 'school', 'city', 'address', 'pro', 'profession', 'company', 'experience', 'skills', 'testMark', 'coupon', 'payable', 'message'];

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin') || '';
    const reply = (body, status = 200) => Response.json(body, {
      status,
      headers: { 'Access-Control-Allow-Origin': ORIGINS.includes(origin) ? origin : ORIGINS[0], 'Vary': 'Origin', 'Cache-Control': 'no-store', 'Access-Control-Allow-Headers':'Authorization, Content-Type', 'Access-Control-Allow-Methods':'GET, POST, OPTIONS' }
    });
    try {
      if (request.method === 'OPTIONS') return reply({ok:true});
      if (url.pathname.startsWith('/lms/')) return await lms(request,env,url,reply);
      if (url.pathname.startsWith('/faculty/')) {
        const admin = !!env.ADMIN_KEY && request.headers.get('Authorization') === 'Bearer ' + env.ADMIN_KEY;
        const route = url.pathname.split('/').pop();
        if (route === 'published' && request.method === 'GET') {
          const {results}=await env.DB.prepare("SELECT title,subject,body FROM faculty_lessons WHERE status='approved' ORDER BY created_at DESC LIMIT 100").all(); return reply({ok:true,results});
        }
        if (route === 'list' && request.method === 'GET' && admin) {
          const {results}=await env.DB.prepare('SELECT id,name,email,subject,status FROM faculty_teachers ORDER BY created_at DESC').all();
          const lessons=(await env.DB.prepare('SELECT id,title,subject,body,status FROM faculty_lessons ORDER BY created_at DESC').all()).results; return reply({ok:true,results,lessons});
        }
        if(request.method !== 'POST' || !ORIGINS.includes(origin)) return reply({ok:false},403);
        const raw=await request.text(); if(raw.length>20000)return reply({ok:false},413);
        const d=JSON.parse(raw); const get=k=>String(d[k]||'').trim().slice(0,k==='body'?12000:300);
        if(route==='apply') {
          if(!get('name')||!get('subject')||!/^\S+@\S+\.\S+$/.test(get('email')))return reply({ok:false},400);
          await env.DB.prepare("INSERT INTO faculty_teachers(id,name,email,subject,status) VALUES(?,?,?,?, 'pending')").bind(crypto.randomUUID(),get('name'),get('email'),get('subject')).run();return reply({ok:true});
        }
        if(route==='approve' && admin){const token=crypto.randomUUID()+crypto.randomUUID(); const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))),x=>x.toString(16).padStart(2,'0')).join(''); const r=await env.DB.prepare("UPDATE faculty_teachers SET status='approved',token_hash=? WHERE id=?").bind(hash,get('id')).run();return reply({ok:!!r.meta.changes,token:r.meta.changes?token:null});}
        if(route==='revoke' && admin){await env.DB.prepare("UPDATE faculty_teachers SET status='revoked',token_hash=NULL WHERE id=?").bind(get('id')).run();return reply({ok:true});}
        if(route==='submit') {const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(get('token')))),x=>x.toString(16).padStart(2,'0')).join('');const t=await env.DB.prepare("SELECT id FROM faculty_teachers WHERE token_hash=? AND status='approved'").bind(hash).first();if(!t)return reply({ok:false},401);if(!get('title')||!get('subject')||!get('body'))return reply({ok:false},400);await env.DB.prepare("INSERT INTO faculty_lessons(id,teacher_id,title,subject,body,status) VALUES(?,?,?,?,?,'pending')").bind(crypto.randomUUID(),t.id,get('title'),get('subject'),get('body')).run();return reply({ok:true});}
        if(route==='publish' && admin){await env.DB.prepare("UPDATE faculty_lessons SET status='approved' WHERE id=?").bind(get('id')).run();return reply({ok:true});}
        return reply({ok:false},403);
      }

      if (url.pathname === '/forms' && request.method === 'POST') {
        if (!ORIGINS.includes(origin)) return reply({ ok: false }, 403);
        const text = await request.text();
        if (text.length > 10000) return reply({ ok: false }, 413);
        const p = new URLSearchParams(text);
        const get = k => (p.get(k) || '').trim().slice(0, 500);
        const id = get('id'), name = get('name'), phone = get('phone');
        if (!/^[a-z0-9]{6,40}$/i.test(id) || !name || !/^\d{10}$/.test(phone)) return reply({ ok: false }, 400);
        const data = Object.fromEntries(FIELDS.map(k => [k, get(k)]).filter(([, v]) => v));
        const type = get('type') === 'admission' ? 'admission' : 'enquiry';
        await env.DB.prepare('INSERT OR IGNORE INTO app_forms (id, type, name, phone, course, data) VALUES (?, ?, ?, ?, ?, ?)')
          .bind(id, type, name, phone, get('course'), JSON.stringify(data)).run();
        return reply({ ok: true });
      }
      // Read entries: send header  Authorization: Bearer YOUR_ADMIN_KEY
      if (url.pathname === '/forms' && request.method === 'GET') {
        if (!env.ADMIN_KEY || request.headers.get('Authorization') !== 'Bearer ' + env.ADMIN_KEY) return reply({ ok: false }, 401);
        const { results } = await env.DB.prepare('SELECT * FROM app_forms ORDER BY created_at DESC LIMIT 500').all();
        return reply({ ok: true, forms: results });
      }
      return reply({ ok: false }, 404);
    } catch (e) {
      console.error(e);
      return reply({ ok: false }, 500);
    }
  }
};

const LMS_MODULES={admin:['Courses','Batches','Live classes','Study materials','Examinations','Fees','Reports','Certificates','Notifications'],teacher:['Assigned classes','Lessons','Assignments','Attendance','Student doubts','Performance'],student:['My learning','Live classes','Recorded classes','Study materials','Tests','Doubts','Performance','Schedule','Certificates','Notifications','Bookmarks','Profile']};
async function lmsHash(t){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t))),x=>x.toString(16).padStart(2,'0')).join('')}
async function lms(request,env,url,reply){
 const token=(request.headers.get('Authorization')||'').replace(/^Bearer /,'');if(!token)return reply({ok:false},401);
 let role=env.ADMIN_KEY&&token===env.ADMIN_KEY?'admin':null;
 if(!role){const u=await env.DB.prepare("SELECT role FROM lms_accounts WHERE token_hash=? AND status='active'").bind(await lmsHash(token)).first();role=u?.role;}
 if(!role||!LMS_MODULES[role])return reply({ok:false},401);
 const route=url.pathname.split('/').pop();
 if(route==='me'&&request.method==='GET')return reply({ok:true,role,modules:LMS_MODULES[role]});
 if(role!=='admin')return reply({ok:false},403);
 if(route==='accounts'&&request.method==='GET'){const {results}=await env.DB.prepare('SELECT id,name,role,status FROM lms_accounts ORDER BY created_at DESC LIMIT 500').all();return reply({ok:true,accounts:results});}
 if(request.method!=='POST')return reply({ok:false},405);
 const raw=await request.text();if(raw.length>4096)return reply({ok:false},413);const d=JSON.parse(raw);
 if(route==='create'){const name=String(d.name||'').trim();if(!name||name.length>120||!['teacher','student'].includes(d.role))return reply({ok:false},400);const t=crypto.randomUUID()+crypto.randomUUID();await env.DB.prepare("INSERT INTO lms_accounts(id,name,role,token_hash,status) VALUES(?,?,?,?,'active')").bind(crypto.randomUUID(),name,d.role,await lmsHash(t)).run();return reply({ok:true,token:t});}
 if(route==='revoke'){await env.DB.prepare("UPDATE lms_accounts SET status='revoked' WHERE id=?").bind(String(d.id||'')).run();return reply({ok:true});}return reply({ok:false},404);
}
