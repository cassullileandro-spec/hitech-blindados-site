// Print do painel de detalhe dos 6 pontos (textos novos): node qa/tour-print.cjs <pasta>
const fs=require('fs'),path=require('path'),http=require('http');
const puppeteer=require('/Users/leandrocassulli/.npm/_npx/0f94ee7615faf582/node_modules/puppeteer-core');
const root=path.resolve(__dirname,'..'),out=path.resolve(process.argv[2]);fs.mkdirSync(out,{recursive:true});
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.json':'application/json'};
const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.statusCode=404;return r.end()}r.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+srv.address().port+'/blindagem.html';
const b=await puppeteer.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new',args:['--no-sandbox']});
const errs=[];
for(const [w,h,tag] of [[1440,900,'desktop'],[390,844,'celular']]){
 const p=await b.newPage();p.on('pageerror',e=>errs.push(e.message));await p.setViewport({width:w,height:h,isMobile:w<800,hasTouch:w<800});
 await p.evaluateOnNewDocument(()=>localStorage.setItem('hitech-theme','light'));
 await p.goto(base,{waitUntil:'load'});await sleep(4000);
 for(const part of ['portas','opaca','mecanismos']){
  await p.evaluate(k=>document.querySelector(`.tour-parts button[data-part="${k}"]`).click(),part);await sleep(1800);
  await p.screenshot({path:`${out}/tour-${tag}-${part}.png`});
  const t=await p.evaluate(()=>{const a=document.querySelector('.tour-detail article:not([hidden])');return a?a.querySelector('h2').textContent+' | '+a.querySelector('.tour-kicker').textContent:'(nenhum aberto)'});console.log(tag,part,t);
  await p.evaluate(()=>document.querySelector('.tour-close')?.click());await sleep(500)}
 await p.close()}
console.log('erros',errs.length,errs.slice(0,3));await b.close();srv.close()})();
