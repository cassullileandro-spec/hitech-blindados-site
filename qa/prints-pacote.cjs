// Prints antes/depois do pacote: node hitech_prints.cjs <pasta-saida> <pacote> pagina1,pagina2 [ONLYW=1440] [THEMES=light,dark]
const fs=require('fs'),path=require('path'),http=require('http');
const puppeteer=require('/Users/leandrocassulli/.npm/_npx/0f94ee7615faf582/node_modules/puppeteer-core');
const after=path.resolve(process.env.AFTER||'.'),before='/tmp/v3e/hitech-before',out=path.resolve(process.argv[2]);
const pages=(process.argv[3]||'').split(',').filter(Boolean);fs.mkdirSync(out,{recursive:true});
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.mp4':'video/mp4','.json':'application/json','.woff2':'font/woff2','.pdf':'application/pdf'};
const serve=root=>http.createServer((q,r)=>{let u=decodeURIComponent(q.url.split('?')[0]);let f=path.join(root,u);if(u.endsWith('/'))f=path.join(f,'index.html');if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.statusCode=404;return r.end()}r.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const sA=serve(after),sB=serve(before);await Promise.all([new Promise(r=>sA.listen(0,'127.0.0.1',r)),new Promise(r=>sB.listen(0,'127.0.0.1',r))]);
const base={depois:'http://127.0.0.1:'+sA.address().port+'/',antes:'http://127.0.0.1:'+sB.address().port+'/'};
const b=await puppeteer.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new',args:['--no-sandbox']});
const errs=[],over=[];
for(const [w,h,tag] of [[1440,900,'desktop'],[768,1024,'tablet'],[390,844,'celular']]){
 if(process.env.ONLYW&&+process.env.ONLYW!==w)continue;
 for(const theme of (process.env.THEMES||'light,dark').split(',')) for(const pg of pages) for(const [ver,root] of Object.entries(base)){
  if(process.env.ONLYAFTER&&ver==='antes')continue;
  const p=await b.newPage();p.on('pageerror',e=>errs.push(`${pg} ${tag} ${theme}: ${e.message}`));p.on('console',m=>{if(m.type()==='error'&&!/fonts\.g|ERR_NAME|net::ERR|favicon|Failed to load resource/.test(m.text()))errs.push(`${pg} ${tag} ${theme}: ${m.text()}`)});
  await p.evaluateOnNewDocument(t=>{try{localStorage.setItem('hitech-theme',t)}catch{}},theme);
  await p.setViewport({width:w,height:h,isMobile:w<800,hasTouch:w<800,deviceScaleFactor:1});
  await p.goto(root+pg,{waitUntil:'load',timeout:60000}).catch(()=>{});await sleep(1500);
  // percorre a página para disparar imagens preguiçosas
  await p.evaluate(async()=>{const hh=document.documentElement.scrollHeight;for(let y=0;y<hh;y+=700){scrollTo(0,y);await new Promise(r=>setTimeout(r,60))}scrollTo(0,0)});await sleep(600);
  if(ver==='depois')over.push(`${pg} ${tag} ${theme}: overflow ${await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth)}px, altura ${await p.evaluate(()=>document.documentElement.scrollHeight)}`);
  const name=pg.replace(/[\/.]/g,'_').replace(/_html$/,'');
  await p.screenshot({path:`${out}/${ver}-${name}-${tag}-${theme}.png`,fullPage:true});
  await p.close()}}
console.log(over.join('\n'));console.log('erros de console:',errs.length,errs.slice(0,8));
await b.close();sA.close();sB.close()})();
