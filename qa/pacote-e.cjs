// Pacote E: verificações funcionais + prints. Uso: node qa/pacote-e.cjs <pasta-prints>  (MODE=check|prints|all)
const fs=require('fs'),path=require('path'),http=require('http');
const puppeteer=require('/Users/leandrocassulli/.npm/_npx/0f94ee7615faf582/node_modules/puppeteer-core');
const root=path.resolve(process.env.AFTER||'.'),before='/tmp/v3e/hitech-before-e',out=path.resolve(process.argv[2]||'/tmp/pe');fs.mkdirSync(out,{recursive:true});
const mode=process.env.MODE||'all';
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.mp4':'video/mp4','.json':'application/json','.woff2':'font/woff2','.xml':'text/xml'};
const serve=r=>http.createServer((q,res)=>{let u=decodeURIComponent(q.url.split('?')[0]);let f=path.join(r,u);if(u.endsWith('/'))f=path.join(f,'index.html');if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);return res.end('404')}res.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const results=[];const ok=(n,c,d='')=>{results.push([c?'OK ':'FALHA',n,d]);};
(async()=>{const sA=serve(root),sB=serve(before);await Promise.all([new Promise(r=>sA.listen(0,'127.0.0.1',r)),new Promise(r=>sB.listen(0,'127.0.0.1',r))]);
const A='http://127.0.0.1:'+sA.address().port+'/',B='http://127.0.0.1:'+sB.address().port+'/';
const b=await puppeteer.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new',args:['--no-sandbox']});
const errs=[];
const open=async(url,w,h,theme='light',extra=async()=>{})=>{const p=await b.newPage();p.on('pageerror',e=>errs.push(`${url} ${w}: ${e.message}`));p.on('console',m=>{if(m.type()==='error'&&!/fonts\.g|ERR_NAME|net::ERR|favicon|Failed to load resource/.test(m.text()))errs.push(`${url} ${w}: ${m.text()}`)});
 await p.evaluateOnNewDocument(t=>{try{localStorage.setItem('hitech-theme',t)}catch{}},theme);await extra(p);
 await p.setViewport({width:w,height:h,isMobile:w<800,hasTouch:w<800,deviceScaleFactor:1});await p.goto(url,{waitUntil:'load',timeout:60000}).catch(()=>{});await sleep(1200);return p};
const insideCard=p=>p.evaluate(()=>!!document.activeElement.closest('.wa-card,.quote-dialog'));
if(mode!=='prints'){
 // ---- cartão do botão flutuante (desktop)
 let p=await open(A+'index.html',1440,900);
 ok('botão flutuante é <button> e fechado',await p.evaluate(()=>{const f=document.querySelector('.wa-float');return f.tagName==='BUTTON'&&f.getAttribute('aria-expanded')==='false'}));
 await p.click('.wa-float');await sleep(500);
 ok('cartão abre e foco entra',await p.evaluate(()=>!document.querySelector('.hx-layer').hidden)&&await insideCard(p));
 const hrefs=await p.evaluate(()=>[...document.querySelectorAll('.wa-card .wa-option')].map(a=>a.href));
 ok('2 opções: comercial e assistência',hrefs.length===2&&hrefs[0].includes('wa.me/5511975548105')&&hrefs[1].includes('wa.me/5511975305417'),hrefs.map(h=>h.slice(0,40)).join(' | '));
 ok('texto do cartão',await p.evaluate(()=>/Como podemos ajudar\?/.test(document.querySelector('.wa-card').innerText)&&/Comprar ou blindar/.test(document.querySelector('.wa-card').innerText)&&/Assistência técnica/.test(document.querySelector('.wa-card').innerText)));
 let trapped=true;for(let i=0;i<8;i++){await p.keyboard.press('Tab');if(!await insideCard(p))trapped=false}
 for(let i=0;i<8;i++){await p.keyboard.down('Shift');await p.keyboard.press('Tab');await p.keyboard.up('Shift');if(!await insideCard(p))trapped=false}
 ok('foco preso no cartão (Tab e Shift+Tab)',trapped);
 await p.keyboard.press('Escape');await sleep(300);
 ok('Esc fecha e foco volta ao botão',await p.evaluate(()=>document.querySelector('.hx-layer').hidden&&document.activeElement.classList.contains('wa-float')&&document.querySelector('.wa-float').getAttribute('aria-expanded')==='false'));
 await p.click('.wa-float');await sleep(400);await p.mouse.click(200,300);await sleep(300);
 ok('clique fora fecha',await p.evaluate(()=>document.querySelector('.hx-layer').hidden));
 // ---- orçamento
 await p.click('.header .btn-quote');await sleep(500);
 ok('"Faça seu orçamento" abre formulário',await p.evaluate(()=>!!document.querySelector('.quote-dialog')&&!document.querySelectorAll('.hx-layer')[1].hidden));
 await p.evaluate(()=>{window.__opened=[];window.open=(u)=>{window.__opened.push(u);return {}}});
 await p.click('.quote-dialog button[type=submit]');await sleep(200);
 ok('envio vazio mostra erros e não abre WhatsApp',await p.evaluate(()=>document.querySelectorAll('.quote-dialog .hx-error').length>=3&&window.__opened.length===0&&document.activeElement.id==='quote-nome'));
 await p.type('#quote-nome','Teste Um');await p.type('#quote-whatsapp','11 98888-7777');await p.type('#quote-veiculo','Jeep Compass 2026');await p.type('#quote-mensagem','Quero saber prazos.');
 await p.click('.quote-dialog button[type=submit]');await sleep(300);
 const url=await p.evaluate(()=>window.__opened[0]||'');const msg=decodeURIComponent((url.split('text=')[1]||''));
 ok('mensagem montada p/ comercial',url.startsWith('https://wa.me/5511975548105?text=')&&/Nome: Teste Um/.test(msg)&&/WhatsApp: 11 98888-7777/.test(msg)&&/Veículo de interesse: Jeep Compass 2026/.test(msg)&&/Mensagem: Quero saber prazos\./.test(msg)&&!/E-mail/.test(msg),JSON.stringify(msg));
 ok('aviso de privacidade presente',await p.evaluate(()=>/Privacidade:/.test(document.querySelector('.quote-dialog .hx-privacy').innerText)));
 await p.keyboard.press('Escape');await sleep(300);
 ok('Esc fecha orçamento e foco volta',await p.evaluate(()=>document.querySelectorAll('.hx-layer')[1].hidden&&document.activeElement.classList.contains('btn-quote')));
 await p.close();
 // ---- celular: orçamento pelo menu
 p=await open(A+'index.html',390,844);
 await p.click('.menu-toggle');await sleep(700);await p.click('.mobile-menu [data-open-quote]');await sleep(700);
 ok('celular: menu fecha e orçamento abre',await p.evaluate(()=>!document.querySelector('.mobile-menu').classList.contains('open')&&!document.querySelectorAll('.hx-layer')[1].hidden));
 ok('celular: sem rolagem lateral com diálogo',await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth)<=0);
 await p.close();
 // ---- assistência
 p=await open(A+'assistencia.html',1440,900);
 const as=await p.evaluate(()=>[...document.querySelectorAll('a[data-contact]')].filter(a=>/Agendar/.test(a.innerText)).map(a=>[a.innerText.trim(),a.href.slice(0,38)]));
 ok('Assistência: todos "Agendar…" → (11) 97530-5417',as.length===3&&as.every(x=>x[1].includes('wa.me/5511975305417')),JSON.stringify(as));
 const big=await p.evaluate(()=>{const e=document.querySelector('#revisoes .btn-cta-big');const r=e.getBoundingClientRect();return [r.height,r.width,/01/.test(document.querySelector('#revisoes').innerText)]});
 ok('"Agendar revisão" é CTA grande e sem "01"',big[0]>=60&&big[1]>=240&&!big[2],JSON.stringify(big));
 await p.close();
 // ---- reduzir movimento
 p=await open(A+'index.html',1440,900,'light',async q=>{await q.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}])});
 await p.click('.wa-float');await sleep(300);
 ok('movimento reduzido: sem transição no cartão',await p.evaluate(()=>getComputedStyle(document.querySelector('.wa-card')).transitionDuration==='0s'&&getComputedStyle(document.querySelector('.wa-float')).animationName==='none'));
 await p.close();
 // ---- formulários desenhados
 for(const [pg,sel] of [['empresa.html','#canal-de-denuncia'],['trabalhe-conosco.html','#enviar-curriculo']]){
  p=await open(A+pg,1440,900);
  const st=await p.evaluate(s=>{const f=document.querySelector(s+' form');const els=[...f.querySelectorAll('input,select,textarea,button')];return {n:els.length,disabled:els.every(e=>e.disabled||e.closest('fieldset:disabled')),txt:/Disponível no lançamento do site/.test(f.parentElement.innerText),priv:/Privacidade:/.test(f.innerText),wa:/wa\.me|api\.whatsapp/i.test(f.parentElement.innerHTML)}},sel);
  ok(`${pg}: formulário desenhado, tudo desativado, frase de lançamento, privacidade, sem WhatsApp`,st.n>5&&st.disabled&&st.txt&&st.priv&&!st.wa,JSON.stringify(st));
  await p.close()}
 // ---- sem rolagem lateral nas telas mexidas
 for(const w of [1440,768,390]) for(const pg of ['index.html','assistencia.html','empresa.html','trabalhe-conosco.html','blindagem.html']){
  const q=await open(A+pg,w,900);const o=await q.evaluate(()=>document.documentElement.scrollWidth-innerWidth);ok(`sem rolagem lateral ${pg} @${w}`,o<=0,o+'px');await q.close()}
 // ---- e-mails no código
 const grepEmails=r=>{const set=new Set();(function walk(d){for(const f of fs.readdirSync(d)){if(f==='.git'||f==='node_modules'||f==='qa')continue;const fp=path.join(d,f);const s=fs.statSync(fp);if(s.isDirectory())walk(fp);else if(/\.(html|js|css|json|cjs)$/.test(f))for(const m of fs.readFileSync(fp,'utf8').matchAll(/[\w.+-]+@hitechblindados\.com\.br/g))set.add(m[0])}})(r);return set};
 const ea=grepEmails(root),eb=grepEmails(before);const novos=[...ea].filter(e=>!eb.has(e));
 ok('nenhum e-mail novo no código',novos.length===0,novos.join(',')||'(0 novos)');
}
if(mode!=='check'){
 const shot=async(p,name,full=false)=>p.screenshot({path:`${out}/${name}.png`,fullPage:full});
 for(const theme of ['light','dark']) for(const [w,h,tag] of [[1440,900,'desktop'],[768,1024,'tablet'],[390,844,'celular']]){
  // cartão do WhatsApp (na Assistência) e formulário de orçamento
  let p=await open(A+'assistencia.html',w,h,theme);await p.click('.wa-float');await sleep(800);await shot(p,`depois-cartao-whatsapp-${tag}-${theme}`);await p.close();
  p=await open(A+(w<=760?'index.html':'blindagem.html'),w,h,theme);
  if(w<=760){await p.click('.menu-toggle');await sleep(700);await p.click('.mobile-menu [data-open-quote]')}else await p.click('.header .btn-quote');
  await sleep(800);await shot(p,`depois-orcamento-vazio-${tag}-${theme}`);
  await p.type('#quote-nome','Nome de exemplo');await p.type('#quote-whatsapp','11 90000-0000');await p.click('.quote-dialog button[type=submit]');await sleep(300);await shot(p,`depois-orcamento-erro-${tag}-${theme}`);await p.close();
  // páginas mexidas (antes e depois)
  for(const [pg,name] of [['assistencia.html','assistencia'],['trabalhe-conosco.html','trabalhe-conosco']]) for(const [ver,base] of [['antes',B],['depois',A]]){
   p=await open(base+pg,w,h,theme);await p.evaluate(async()=>{const hh=document.documentElement.scrollHeight;for(let y=0;y<hh;y+=700){scrollTo(0,y);await new Promise(r=>setTimeout(r,50))}scrollTo(0,0)});await sleep(500);await shot(p,`${ver}-${name}-${tag}-${theme}`,true);await p.close()}
  for(const [ver,base] of [['antes',B],['depois',A]]){p=await open(base+'empresa.html',w,h,theme);await p.evaluate(()=>document.querySelector('#compromissos').scrollIntoView());await p.evaluate(async()=>{const hh=document.documentElement.scrollHeight;for(let y=0;y<hh;y+=700){scrollTo(0,y);await new Promise(r=>setTimeout(r,50))}document.querySelector('#compromissos').scrollIntoView()});await sleep(600);
   const box=await p.evaluate(()=>{const r=document.querySelector('#compromissos').getBoundingClientRect();return {x:0,y:r.top+scrollY,width:innerWidth,height:r.height}});await p.screenshot({path:`${out}/${ver}-empresa-compromissos-${tag}-${theme}.png`,clip:box,captureBeyondViewport:true});await p.close()}
 }
}
console.log(results.map(r=>r.join(' | ')).join('\n'));console.log('FALHAS:',results.filter(r=>r[0]==='FALHA').length,'| erros de console:',errs.length,errs.slice(0,6));
await b.close();sA.close();sB.close()})();
