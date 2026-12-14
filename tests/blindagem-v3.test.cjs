const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const base=path.join(__dirname,'..');
const source=fs.readFileSync(path.join(base,'assets/blindagem-v3.js'),'utf8');
const keys=['vidros','portas','opaca','unioes','pneus','mecanismos'];
function element(dataset={}) {
 const events=new Map();
 return {dataset,hidden:false,disabled:false,attrs:{},style:{},clientWidth:1000,animations:0,
  classList:{add(){},remove(){}},setAttribute(k,v){this.attrs[k]=String(v);},
  addEventListener(k,f){if(!events.has(k))events.set(k,new Set());events.get(k).add(f);},
  removeEventListener(k,f){events.get(k)?.delete(f);},
  fire(k,props={}){for(const f of [...(events.get(k)||[])])f({preventDefault(){},...props});},
  setPointerCapture(){},focus(){this.focused=true;},getBoundingClientRect(){return {top:0};},scrollIntoView(){this.scrolled=true;},
  animate(){this.animations++;return {cancel(){}};}
 };
}
function setup(){
 const parts=keys.map(part=>element({part}));
 const articles=keys.map(detail=>Object.assign(element({detail,cutClip:'inset(25%)'}),{querySelector:()=>({textContent:detail})}));
 const actions=Object.fromEntries(['home','retry','close','previous-detail','next-detail'].map(action=>[action,element({action})]));
 const stage=element(),image=Object.assign(element(),{src:'assets/media/suv-verde/visao-geral.webp?v=verde1'}),camera=element(),cut=element(),slider=element(),pins=element(),panel=element(),content=element(),status=element(),hint=element(),counter=element();
 const nodes={'.tour-frame':image,'.tour-camera':camera,'.tour-cut':cut,'.tour-pins':pins,'.tour-detail':panel,'.tour-panel-content':content,'.tour-status':status,'#tour-hint':hint,'.tour-detail-count':counter};
 stage.querySelector=s=>nodes[s]||actions[s.match(/data-action="([^"]+)"/)?.[1]];
 stage.querySelectorAll=s=>s==='[data-part]'?parts:Object.values(actions);
 panel.querySelectorAll=()=>articles;
 const document=Object.assign(element(),{querySelector:()=>stage}),window=element(),motion=Object.assign(element(),{matches:false});
 const loads=[],timeouts=new Map();let id=0,observer;
 vm.runInNewContext(source,{document,window,matchMedia:()=>motion,Image:class{set src(v){this.url=v;loads.push(this);}},
  IntersectionObserver:class{constructor(fn){observer=fn;}observe(){}},
  setTimeout:fn=>{timeouts.set(++id,fn);return id;},clearTimeout:i=>timeouts.delete(i)});
 return {stage,image,camera,cut,slider,pins,panel,content,status,hint,counter,parts,articles,actions,document,window,motion,loads,timeouts,offscreen:()=>observer([{isIntersecting:false}])};
}
const flush=()=>new Promise(setImmediate);
function finishImages(s){for(const image of s.loads)if(!image.done){image.done=true;image.onload();}}
(async()=>{
 const html=fs.readFileSync(path.join(base,'blindagem.html'),'utf8');
 assert(html.includes('assets/blindagem-v3.js'));
 assert(!html.includes('<video'));
 assert(!html.includes('class="tour-drag"'));
 assert(!html.includes('Arraste para girar'));
 assert(!html.includes('data-action="play"'));
 assert.equal((html.match(/data-cut-clip=/g)||[]).length,6);
 assert(!html.includes('data-cut="pending"'));
 assert(!html.includes('assets/media/suv-generico/'));
 assert.equal((html.match(/class="tour-pin"/g)||[]).length,6);
 assert.match(html,/class="tour-camera">\s*<img class="tour-frame"[^>]*>\s*<img class="tour-cut"/s);
 for(const name of ['visao-geral',...keys.map(key=>'cortes/'+key)]){
  const bytes=fs.readFileSync(path.join(base,'assets/media/suv-verde',name+'.webp'));
  assert.equal(bytes.toString('ascii',0,4),'RIFF');assert.equal(bytes.toString('ascii',8,12),'WEBP');
  const start=bytes.indexOf(Buffer.from([0x9d,0x01,0x2a]),20);
  assert(start>=0);assert.deepEqual([bytes.readUInt16LE(start+3)&0x3fff,bytes.readUInt16LE(start+5)&0x3fff],[1672,941]);
 }
 const s=setup();assert.equal(s.loads.length,1);
 finishImages(s);await flush();assert(!s.pins.hidden);
 const original=s.image.src;
 for(let i=0;i<6;i++){
  s.parts[i].fire('click');finishImages(s);await flush();
  assert(!s.panel.hidden);assert(!s.cut.hidden);assert.equal(s.image.src,original,'The original car is never replaced by a cut');
  assert.equal(s.cut.style.clipPath,'inset(25%)','Cut is restricted to its selected region');
  assert.match(s.cut.src,new RegExp(`/cortes/${keys[i]}.webp`));
  assert.equal(s.articles.filter(a=>!a.hidden).length,1);
  assert.match(s.camera.style.transform,/scale\(1\.15\)/);
 }
 s.actions.close.fire('click');await flush();assert(s.panel.hidden);assert(s.cut.hidden);assert(!s.pins.hidden);assert.equal(s.camera.style.transform,'none');
 s.motion.matches=true;const animations=s.content.animations;s.parts[0].fire('click');await flush();assert.equal(s.content.animations,animations);
 s.stage.fire('keydown',{key:'Escape'});await flush();assert(s.panel.hidden);assert(s.parts[0].focused);
 const race=setup();finishImages(race);await flush();race.parts[0].fire('click');race.parts[1].fire('click');finishImages(race);await flush();assert(!race.articles[1].hidden);assert.match(race.cut.src,/portas.webp/);
 const dismissed=setup();finishImages(dismissed);await flush();dismissed.parts[2].fire('click');dismissed.actions.home.fire('click');finishImages(dismissed);await flush();assert(dismissed.panel.hidden);assert(dismissed.cut.hidden);
 s.stage.getBoundingClientRect=()=>({top:-100});s.parts[2].fire('click');await flush();assert(s.stage.scrolled,'Selecting a point brings a scrolled viewer back into view');
 const badCut=setup();finishImages(badCut);await flush();badCut.parts[0].fire('click');badCut.loads.at(-1).onerror();await flush();assert(!badCut.panel.hidden);assert(!badCut.actions.retry.hidden);badCut.actions.retry.fire('click');finishImages(badCut);await flush();assert(badCut.actions.retry.hidden);
 const timeout=setup();[...timeout.timeouts.values()][0]();await flush();assert(!timeout.actions.retry.hidden);
 console.log('PASS: six clipped cuts, original image preserved, zoom 1.15, no video or spin controls, Escape, reduced motion, stale loads, error fallback and retries.');
})().catch(error=>{console.error(error);process.exitCode=1;});
