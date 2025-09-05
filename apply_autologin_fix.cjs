const fs = require('fs');
const path = require('path');

function edit(file, transform) {
  const p = path.resolve(file);
  if (!fs.existsSync(p)) { console.log("… skip (missing)", file); return; }
  const src = fs.readFileSync(p, 'utf8');
  const out = transform(src);
  if (out !== src) { fs.writeFileSync(p, out); console.log("✓ patched", file); }
  else { console.log("… no change", file); }
}

const serverEntries = [
  'server/index.ts','server/index.js',
  'bedtimebyyou/server/index.ts','bedtimebyyou/server/index.js',
  'src/server/index.ts','src/server/index.js'
];

// 1) SERVER: add cookie/session utils, /api/autologin, /api/me, /healthz
for (const f of serverEntries) {
  edit(f, (s) => {
    // imports
    if (!/cookie-parser/.test(s)) s = `import cookieParser from "cookie-parser";\n` + s;
    if (!/jsonwebtoken/.test(s)) s = `import jwt from "jsonwebtoken";\n` + s;
    if (!/from "pg"/.test(s)) s = `import { Pool } from "pg";\n` + s;

    // cookie parser
    if (/const app = express\(\)/.test(s) && !/cookieParser\(\)/.test(s)) {
      s = s.replace(/const app = express\(\);\s*/, m => m + `\napp.use(cookieParser());\n`);
    }

    // DB pool + helpers (once)
    if (!/const pool = new Pool/.test(s)) {
      s = s.replace(/const app = express\(\);/, m => 
`${m}
const pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } });

async function ensureTables() {
  try {
    await pool.query('create table if not exists users (email text primary key, created_at timestamptz default now())');
    await pool.query('create table if not exists orders (id text primary key, email text not null, created_at timestamptz default now())');
  } catch (e) { console.warn("ensureTables error", e.message); }
}
ensureTables();

const COOKIE_NAME = "bbysess";
function setUserSession(res, email) {
  const token = jwt.sign({ sub: email, email }, process.env.SESSION_SECRET, { expiresIn: "30d" });
  res.cookie(COOKIE_NAME, token, { httpOnly: true, secure: true, sameSite: "lax", path: "/" });
}
function getUserSession(req) {
  const t = req.cookies && req.cookies[COOKIE_NAME];
  if (!t) return null;
  try { return jwt.verify(t, process.env.SESSION_SECRET); } catch { return null; }
}
`);
    }

    // health + me, inserted BEFORE static/SPA
    if (!/app\.get\('\/healthz'/.test(s)) {
      s = s.replace(/app\.use\([^)]*express\.static[\s\S]*?\);\s*/m, (m) =>
`// --- health + me ---
app.get('/healthz', (_req, res) => res.type('text/plain').send('ok'));
app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
app.get('/api/me', (req, res) => {
  const u = getUserSession(req);
  if (!u) return res.status(401).json({ ok: false });
  res.json({ ok: true, email: u.email });
});
// --- end health + me ---
` + m);
    }

    // /api/autologin — does the Stripe session→cookie and returns JSON
    if (!/app\.get\('\/api\/autologin'/.test(s)) {
      s = s.replace(/app\.get\('\/api\/health'[\s\S]*?\);\n/, (m) => m + `
app.get('/api/autologin', async (req, res) => {
  const sid = String(req.query.session_id || '');
  if (!sid) return res.status(400).json({ ok:false, error:'missing session_id' });
  try {
    const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
    const sess = await stripe.checkout.sessions.retrieve(sid);
    const email = (sess.customer_details && sess.customer_details.email) || sess.customer_email;
    if (!email) return res.status(400).json({ ok:false, error:'no email on session' });
    await pool.query('insert into users(email) values($1) on conflict (email) do nothing', [email]);
    await pool.query('insert into orders(id, email) values($1, $2) on conflict (id) do nothing', [sid, email]);
    setUserSession(res, email);
    return res.json({ ok:true, email });
  } catch (e) {
    return res.status(500).json({ ok:false, error:String(e.message || e) });
  }
});
`);
    }

    return s;
  });
}

// 2) CLIENT: on post-checkout page, call /api/autologin automatically and route to /library (or story flow). Also hide magic-link prompt.
const postPages = [
  'client/src/pages/post-checkout.tsx',
  'client/src/pages/PostCheckout.tsx',
  'bedtimebyyou/client/src/pages/post-checkout.tsx',
  'bedtimebyyou/client/src/pages/PostCheckout.tsx'
];
for (const f of postPages) {
  edit(f, (src) => {
    let s = src;
    if (!/useEffect/.test(s)) s = `import { useEffect } from "react";\n` + s;
    if (!/useLocation/.test(s)) s = `import { useLocation } from "wouter";\n` + s;
    // add auto-login effect
    if (!/AUTOCALL_AUTOLOGIN/.test(s)) {
      s = s.replace(/export default function .*?\{/s, (m) => 
`${m}
  // AUTOCALL_AUTOLOGIN
  const [, setLocation] = useLocation();
  useEffect(() => {
    const sid = new URLSearchParams(window.location.search).get('session_id') || '';
    if (!sid) return;
    (async () => {
      try {
        const r = await fetch(\`/api/autologin?session_id=\${encodeURIComponent(sid)}\`, { credentials: 'include' });
        const j = await r.json();
        if (j && j.ok) {
          setLocation('/library');
        }
      } catch {}
    })();
  }, [setLocation]);
`);
    }
    // hide any magic-link UI by default
    s = s.replace(/Sign In with Magic Link/gi, ''); // crude but effective if present
    return s;
  });
}

// 3) Remove "Extra Images" everywhere (server + client)
['server/routes.ts','bedtimebyyou/server/routes.ts'].forEach(f=>{
  edit(f, (s)=>{
    if (/function\s+addonLineItems/.test(s)) {
      return s.replace(
        /function\s+addonLineItems\([^)]+\)\s*\{[\s\S]*?return\s+items;\s*\}/m,
`function addonLineItems(body:any){
  const items:any[] = [];
  // Extra Images disabled
  if (body?.voiceClone) { items.push({ price: process.env.STRIPE_PRICE_ID_ADDON_VOICE, quantity: 1 }); }
  return items;
}`);
    }
    return s;
  });
});
['client/src/components/pricing-section.tsx','client/src/pages/checkout.tsx','bedtimebyyou/client/src/components/pricing-section.tsx','bedtimebyyou/client/src/pages/checkout.tsx'].forEach(f=>{
  edit(f, (s)=> s.replace(/extraImages:\s*[^,}]+/g, 'extraImages: false').replace(/['"]extraImages['"]\s*:\s*[^,}]+/g, '"extraImages": false'));
});

console.log('All patches attempted.');