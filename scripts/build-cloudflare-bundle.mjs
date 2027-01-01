// Builds a single-file Worker (API + embedded static assets) for API-based deployment.
// Normal deployment remains `npx wrangler deploy` with Workers Static Assets.
import fs from 'node:fs';
import path from 'node:path';
const root = new URL('..', import.meta.url).pathname;
const types = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'};
const assets = {};
for (const name of fs.readdirSync(path.join(root,'public'))) {
  const file = path.join(root,'public',name);
  if (!fs.statSync(file).isFile()) continue;
  assets['/'+name] = {type: types[path.extname(name)] || 'text/plain', body: fs.readFileSync(file,'utf8')};
}
assets['/'] = assets['/index.html'];
// Inline the pure swarm-core module (strip ESM export/import syntax).
const core = fs.readFileSync(path.join(root,'src/swarm-core.js'),'utf8')
  .replace(/^export (async function|function|const)/gm, '$1');
const api = fs.readFileSync(path.join(root,'src/worker.js'),'utf8')
  .replace(/import \{[\s\S]*?\} from '\.\/swarm-core\.js';/, '')
  .replace("if(env.ASSETS)return env.ASSETS.fetch(req);", "const asset=ASSETS[url.pathname]; if(asset)return withSecHeaders(new Response(asset.body,{headers:{'content-type':asset.type,'cache-control':'public, max-age=300'}}));");
const out = `const ASSETS=${JSON.stringify(assets)};\n${core}\n${api}`;
fs.mkdirSync(path.join(root,'dist'),{recursive:true});
fs.writeFileSync(path.join(root,'dist/worker.bundle.js'), out);
console.log('bundle bytes', out.length);
