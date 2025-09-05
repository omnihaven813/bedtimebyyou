const fs = require('fs');
const path = require('path');

function tryPatch(file, insertBeforePattern, insertCode) {
  const p = path.resolve(file);
  if (!fs.existsSync(p)) { console.log('… skip (missing)', file); return; }
  let src = fs.readFileSync(p, 'utf8');

  // 1) If routes already exist, do nothing.
  if (src.includes("app.get('/healthz'") && src.includes("app.get('/api/health'")) {
    console.log('… routes already present in', file);
    return;
  }

  // 2) Insert routes before the SPA/static fallback or before first app.use(express.static)
  const re = new RegExp(insertBeforePattern, 'm');
  if (!re.test(src)) {
    console.log('! could not find insertion point in', file);
    return;
  }

  const block = `
// --- health endpoints (must be before SPA/static fallback) ---
app.get('/healthz', (_req, res) => {
  res.type('text/plain').send('ok');
});
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});
// --- end health endpoints ---
`;

  const out = src.replace(re, block + '$&');
  fs.writeFileSync(p, out);
  console.log('✓ patched', file);
}

// Try common server entry files
const candidates = [
  'server/index.ts',
  'server/index.js',
  'bedtimebyyou/server/index.ts',
  'bedtimebyyou/server/index.js',
  'src/server/index.ts',
  'src/server/index.js'
];

// We try to insert BEFORE either the SPA fallback (app.get('*' ...)) or the static middleware.
for (const f of candidates) {
  // Prefer inserting before SPA fallback catch-all
  tryPatch(f, String.raw`app\.get\(['"]\*['"]`, '');
  // If that didn't land, try inserting before express.static line
  tryPatch(f, String.raw`app\.use\([^)]*express\.static`, '');
}

console.log('Done.');