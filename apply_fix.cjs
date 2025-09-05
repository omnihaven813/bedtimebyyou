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

// --- 1) SERVER: ensure Supabase magic-link uses APP_URL and a distinct callback path ---
[
  'server/supabaseAuth.ts',
  'bedtimebyyou/server/supabaseAuth.ts'
].forEach(f=>{
  edit(f, (src)=>{
    if (!/auth\/callback\/supabase/.test(src)) {
      let patched = src.replace(
        /const\s+redirectUrl\s*=\s*[^;]+;/m,
        `const baseUrl = process.env.APP_URL || process.env.REPLIT_DEV_DOMAIN || "http://localhost:5000";
const redirectUrl = sessionId
  ? \`\${baseUrl}/auth/callback/supabase?session_id=\${sessionId}\`
  : \`\${baseUrl}/auth/callback/supabase\`;`
      );
      if (patched === src) {
        patched = src.replace(
          /(signInWithOtp|signUp)\([^)]*\)\s*;/m,
          `const baseUrl = process.env.APP_URL || process.env.REPLIT_DEV_DOMAIN || "http://localhost:5000";
const redirectUrl = sessionId
  ? \`\${baseUrl}/auth/callback/supabase?session_id=\${sessionId}\`
  : \`\${baseUrl}/auth/callback/supabase\`;
$& // uses emailRedirectTo: redirectUrl if supported`
        );
      }
      src = patched;
    }
    return src;
  });
});

// --- 2) CLIENT: make Supabase emailRedirectTo point to /auth/callback/supabase ---
[
  'client/src/contexts/AuthContext.tsx',
  'client/src/lib/auth.ts',
  'bedtimebyyou/client/src/contexts/AuthContext.tsx',
  'bedtimebyyou/client/src/lib/auth.ts'
].forEach(f=>{
  edit(f, (src)=>{
    return src
      .replace(/emailRedirectTo:\s*`[^`]+`/g, 'emailRedirectTo: `${window.location.origin}/auth/callback/supabase`')
      .replace(/emailRedirectTo:\s*['"][^'"]+['"]/g, 'emailRedirectTo: `${window.location.origin}/auth/callback/supabase`');
  });
});

// --- 3) CLIENT: create Supabase callback page that finalizes session and routes back ---
const cbDirCandidates = [
  'client/src/pages/auth',
  'bedtimebyyou/client/src/pages/auth'
];
let cbPathWritten = null;
for (const dir of cbDirCandidates) {
  try {
    fs.mkdirSync(dir, { recursive: true });
    const p = path.join(dir, 'supabase-callback.tsx');
    fs.writeFileSync(p, `
import { useEffect } from "react";
import { useLocation } from "wouter";
import { supabase } from "@/lib/supabase";

export default function SupabaseCallback() {
  const [, setLocation] = useLocation();
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sessionId = params.get("session_id") || "";
    (async () => {
      try {
        await new Promise(r => setTimeout(r, 200));
        await supabase?.auth?.getSession?.();
        const next = sessionId ? \`/post-checkout?session_id=\${sessionId}\` : "/library";
        window.history.replaceState({}, "", window.location.pathname + (sessionId ? \`?session_id=\${sessionId}\` : ""));
        setLocation(next);
      } catch (e) {
        setLocation("/account");
      }
    })();
  }, [setLocation]);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-white text-lg">Signing you in…</div>
    </div>
  );
}
`.trim());
    cbPathWritten = p;
    console.log("✓ created", p);
    break;
  } catch (e) {}
}

if (!cbPathWritten) console.log("! could not create supabase-callback.tsx (no known pages dir)");

// --- 4) CLIENT: wire the route in App.tsx ---
[
  'client/src/App.tsx',
  'bedtimebyyou/client/src/App.tsx'
].forEach(f=>{
  edit(f, (src)=>{
    if (!/SupabaseCallback/.test(src)) {
      src = src.replace(/import\s+.*TermsOfService.*;\n?/, m => m + 'import SupabaseCallback from "@/pages/auth/supabase-callback";\n');
    }
    if (!/path="\/auth\/callback\/supabase"/.test(src)) {
      src = src.replace(
        /<Route component=\{NotFound\}\s*\/>/,
        '<Route path="/auth/callback/supabase" component={SupabaseCallback} />\n          <Route component={NotFound} />'
      );
    }
    return src;
  });
});

// --- 5) SERVER: disable "Extra Images" add-on in line items ---
[
  'server/routes.ts',
  'bedtimebyyou/server/routes.ts'
].forEach(f=>{
  edit(f, (src)=>{
    if (/function\s+addonLineItems\s*\(/.test(src)) {
      return src.replace(
        /function\s+addonLineItems\([^)]+\)\s*\{[\s\S]*?return\s+items;\s*\}/m,
        `function addonLineItems(body:any){
  const items:any[] = [];
  // Extra Images add-on disabled site-wide
  // if (body?.extraImages) { items.push({ price: process.env.STRIPE_PRICE_ID_ADDON_IMAGES, quantity: 1 }); }
  if (body?.voiceClone) { items.push({ price: process.env.STRIPE_PRICE_ID_ADDON_VOICE, quantity: 1 }); }
  return items;
}`
      );
    }
    return src;
  });
});

// --- 6) CLIENT: never send extraImages=true from UI or checkout payload ---
[
  'client/src/components/pricing-section.tsx',
  'client/src/pages/checkout.tsx',
  'bedtimebyyou/client/src/components/pricing-section.tsx',
  'bedtimebyyou/client/src/pages/checkout.tsx'
].forEach(f=>{
  edit(f, (src)=>{
    return src
      .replace(/extraImages:\s*[^,}]+/g, 'extraImages: false')
      .replace(/['"]extraImages['"]\s*:\s*[^,}]+/g, '"extraImages": false');
  });
});

console.log("All patches attempted.");