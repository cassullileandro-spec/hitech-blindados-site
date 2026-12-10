// Verificação leve de links internos (arquivo e âncora) e imagens: node qa/links.cjs
const fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..');
const files=[...fs.readdirSync(root).filter(f=>f.endsWith('.html')).map(f=>f),...fs.readdirSync(path.join(root,'certificacoes')).map(d=>`certificacoes/${d}/index.html`)];
const ids=new Map();const idsOf=f=>{if(!ids.has(f))ids.set(f,new Set([...fs.readFileSync(path.join(root,f),'utf8').matchAll(/\sid="([^"]+)"/g)].map(m=>m[1])));return ids.get(f)};
const bad=[];
for(const f of files){const html=fs.readFileSync(path.join(root,f),'utf8');const dir=html.includes('<base href="../../">')?root:path.dirname(path.join(root,f));
 for(const m of html.matchAll(/\s(?:href|src)="([^"]+)"/g)){let u=m[1];if(/^(https?:|mailto:|tel:|data:|javascript:|\/\/)/.test(u))continue;
  const [pathPart,hash]=u.split('#');const clean=pathPart.split('?')[0];
  if(!clean){if(hash&&!idsOf(f).has(hash)&&hash!=='')bad.push(`${f}: âncora #${hash} não existe`);continue}
  const target=path.join(dir,clean);const t=fs.existsSync(target)&&fs.statSync(target).isDirectory()?path.join(target,'index.html'):target;
  if(!fs.existsSync(t)){bad.push(`${f}: ${u} não existe`);continue}
  if(hash&&t.endsWith('.html')&&!idsOf(path.relative(root,t)).has(hash))bad.push(`${f}: ${u} âncora não existe`)}}
console.log(bad.length?bad.join('\n'):'links internos OK',`(${files.length} páginas)`);
