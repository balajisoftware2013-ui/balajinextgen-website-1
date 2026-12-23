// Read-only login test for the D1 test Worker. Saves nothing.
import readline from 'node:readline';
const KEY = 'AIzaSyCCmClP7Cyp4QLu_rDEUjGHhE5L2IAvPkk';
const API = 'https://balaji-nextgen-d1-staging.balajisoftware2013.workers.dev';

const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
let hide = false;
const write = rl._writeToOutput.bind(rl);
rl._writeToOutput = s => { if (!hide) write(s); };
const ask = q => new Promise(done => rl.question(q, done));

const email = (await ask('Firebase login email: ')).trim();
process.stdout.write('Password (stays hidden): ');
hide = true;
const password = await ask('');
hide = false;
rl.close();
console.log();

try {
  const r = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=' + KEY, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, returnSecureToken: true })
  });
  const login = await r.json();
  if (!login.idToken) {
    console.log('FIREBASE LOGIN FAILED:', login.error?.message || r.status);
  } else {
    console.log('FIREBASE LOGIN OK');
    for (const client of ['CL00010', 'CL00011']) {
      const res = await fetch(API + '/api/v1/bootstrap?client_id=' + client, { headers: { Authorization: 'Bearer ' + login.idToken } });
      const j = await res.json();
      console.log(client, res.status, j.success ? 'D1 CONNECTED' : 'FAILED: ' + j.error);
    }
  }
} catch (e) {
  console.log('NETWORK ERROR:', e.message);
}
