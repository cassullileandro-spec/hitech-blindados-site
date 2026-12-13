const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

test('shared WhatsApp routes sales and assistance without changing vehicle contacts', () => {
  const source = read('assets/app.js').split('const I =')[0];
  const context = {URL};
  vm.runInNewContext(source + '\nthis.links = Object.fromEntries(["blindagem","estoque","assistencia","revisao","visita","unknown"].map(key=>[key,whatsappLink(key)]));', context);
  for (const key of ['assistencia','revisao']) assert.equal(new URL(context.links[key]).pathname, '/5511975305417');
  for (const key of ['blindagem','estoque','visita','unknown']) assert.equal(new URL(context.links[key]).pathname, '/5511975548105');
  assert.match(new URL(context.links.visita).searchParams.get('text'), /agendar uma visita/);
});

test('Brazil map covers every UF and every capital with the assistance contact', () => {
  const html = read('assistencia.html');
  const paths = [...html.matchAll(/data-state="([A-Z]{2})"/g)].map(m=>m[1]);
  const expected = 'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ').sort();
  assert.deepEqual(paths.sort(), expected);
  assert.equal((html.match(/data-capital=/g)||[]).length, 27);
  assert.equal((html.match(/aria-label="Agendar revisão em/g)||[]).length, 27);
  const ctas = [...html.matchAll(/<a[^>]*href="([^"]+)"[^>]*data-contact="(?:assistencia|revisao)"/g)];
  assert(ctas.length >= 3);
  for (const link of ctas) assert.equal(new URL(link[1]).pathname, '/5511975305417');
});

test('approved copy stays visible and old content does not survive generators', () => {
  const blindagem = read('blindagem.html');
  for (const name of ['Vidros balísticos','Proteção das áreas críticas','Manta de aramida','Teto solar','Opcionais','Polietileno']) assert(blindagem.includes(name));
  assert.match(blindagem, /A proteção <span class="light">em detalhes/);
  assert.doesNotMatch(blindagem, /id="integracao"|Tensylon|UltraPoly|prazo médio é de 30 dias|Ver documentação/);
  assert.equal((blindagem.match(/data-process-detail="\d" hidden/g)||[]).length,0);
  const cert = read('homologacoes.html');
  assert.equal((cert.match(/class="homolog-program"/g)||[]).length,8);
  assert.doesNotMatch(cert, /<details|class="hh-models"|Saiba mais|Quer consultar outro modelo|id="coberturas"/);
  assert.equal((cert.match(/Solicitar orçamento/g)||[]).length,8);
  for (const file of ['assistencia.html','perguntas-frequentes.html']) assert.doesNotMatch(read(file), /<details|<summary/);
  const company = read('empresa.html');
  assert.doesNotMatch(company, /Showroom Aeroporto|Conheça de perto a Hi-Tech|company-transparency-card/);
  assert.match(company, /Agende uma visita/);
  assert.match(company, /14\.000 m² na Mooca/);
  assert.match(company, /Relatório de transparência e igualdade salarial \(PDF\)/);
  assert.doesNotMatch(read('content/faq.json')+read('content/blog.json'), /Tensylon|UltraPoly/);
});
