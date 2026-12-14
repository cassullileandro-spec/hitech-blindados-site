const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const base = path.join(__dirname, '..');
const source = readFileSync(path.join(base, 'assets/processo.js'), 'utf8');
const html = readFileSync(path.join(base, 'blindagem.html'), 'utf8');
const element = () => ({
  attrs: {}, events: {}, complete: false,
  classList: { toggle() {} },
  setAttribute(name, value) { this.attrs[name] = value; },
  toggleAttribute(name, enabled) { if (enabled) this.attrs[name] = ''; else delete this.attrs[name]; },
  addEventListener(name, callback) { this.events[name] = callback; }
});
const buttons = Array.from({ length: 4 }, element);
const scenes = Array.from({ length: 4 }, element);
const section = { querySelectorAll: selector => selector.includes('step') ? buttons : scenes };
vm.runInNewContext(source, { document: { getElementById: () => section } });
function check(selected) {
  buttons.forEach((b,i) => assert.equal(b.attrs['aria-pressed'], String(i === selected)));
  scenes.forEach((scene,i) => assert.equal('hidden' in scene.attrs, i !== selected));
}
for (let i=0;i<4;i++) { assert(html.includes(`id="process-photo-${i}"`)); assert(html.includes(`aria-controls="process-photo-${i}"`)); }
check(0);
for (const i of [1,2,3,0]) { buttons[i].events.click(); check(i); }
assert.doesNotMatch(html, /process-playback|process-play[" ]|Do planejamento à entrega\./);
const details = [...html.matchAll(/<div[^>]*data-process-detail="\d"[^>]*>/g)];
assert.equal(details.length,4);
assert(details.every(match => !/\bhidden\b/.test(match[0])), 'All stage explanations stay visible');
vm.runInNewContext(source, { document: { getElementById: () => null } });
console.log('Process stages: four manual photo selections, one active button/photo, all explanations visible, no playback bar.');
