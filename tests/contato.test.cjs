const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '..');
const code = fs.readFileSync(path.join(root, 'assets/institucional.js'), 'utf8');
let submit, destination;
const values = new Map([['nome','  Teste V2  '],['email','pessoa+teste@example.com'],['assunto','estoque'],['veiculo','SUV & modelo'],['text','Mensagem\ncom acentuação.']]);
const ctx = {CONTACT_MESSAGES:{estoque:'Compra de veículo',empresa:'Outras informações'},renderChrome(){},location:{hash:''},window:{addEventListener(){},location:{assign(url){destination=url;}}},document:{body:{dataset:{page:'contato'}},getElementById(id){return id==='inquiry-form'?{addEventListener(type,fn){assert.equal(type,'submit');submit=fn;}}:null;},querySelectorAll(){return[];}},FormData:class {constructor(){return values;}},requestAnimationFrame(fn){fn();}};
vm.createContext(ctx);
const shared = fs.readFileSync(path.join(root, 'assets/app.js'), 'utf8');
vm.runInContext(shared.match(/const whatsappNumber = [^;]+;/)[0], ctx);
vm.runInContext(code,ctx);
let prevented=false;submit({preventDefault(){prevented=true;}});
assert(prevented);
const url=new URL(destination);
assert.equal(url.origin,'https://wa.me');assert.equal(url.pathname,'/5511975548105');
assert.equal(url.searchParams.get('text'),'Compra de veículo\n\nMeu nome é Teste V2.\n\nE-mail para retorno: pessoa+teste@example.com\n\nVeículo: SUV & modelo\n\nMensagem\ncom acentuação.');
values.delete('email');values.delete('veiculo');values.set('assunto','unknown');submit({preventDefault(){}});
assert.equal(new URL(destination).searchParams.get('text'),'Outras informações\n\nMeu nome é Teste V2.\n\nMensagem\ncom acentuação.');
for (const subject of ['assistencia','revisao']) {
  values.set('assunto',subject);submit({preventDefault(){}});
  assert.equal(new URL(destination).pathname,'/5511975305417');
}
const html=fs.readFileSync(path.join(root,'contato.html'),'utf8');
assert.match(html,/<input[^>]+id="contact-email"[^>]+type="email"[^>]+autocomplete="email"/);
assert(!/sendBeacon|recipients|gabriel\.costa@|junior@|fernando@/.test(code+html),'Internal routing must not be published in the browser');
console.log('Contato V2: optional reply address, encoding, subject fallback and internal recipient privacy passed.');
