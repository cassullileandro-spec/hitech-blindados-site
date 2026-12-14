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
 const actions=Object.fromEntries(['previous','next','play','home','retry','close','previous-detail','next-detail'].map(action=>[action,element({action})]));
 const stage=element(),image=Object.assign(element(),{src:'assets/media/suv-verde/visao-geral.webp?v=verde1'}),camera=element(),cut=element(),slider=element(),pins=element(),panel=element(),content=element(),status=element(),hint=element(),counter=element();
 const video=Object.assign(element(),{hidden:true,readyState:0,duration:NaN,currentTime:0,paused:true,error:null,loads:0,plays:0,
  load(){this.loads++;this.error=null;},pause(){this.paused=true;},play(){this.plays++;this.paused=false;return Promise.resolve();}});
 const nodes={'.tour-frame':image,'.tour-spin':video,'.tour-camera':camera,'.tour-cut':cut,'.tour-drag':slider,'.tour-pins':pins,'.tour-detail':panel,'.tour-panel-content':content,'.tour-status':status,'#tour-hint':hint,'.tour-detail-count':counter};
 stage.querySelector=s=>nodes[s]||actions[s.match(/data-action="([^"]+)"/)?.[1]];
 stage.querySelectorAll=s=>s==='[data-part]'?parts:s==='[data-action]'?Object.values(actions):[actions.previous,actions.next,actions.play];
 panel.querySelectorAll=()=>articles;
 const document=Object.assign(element(),{querySelector:()=>stage}),window=element(),motion=Object.assign(element(),{matches:false});
 const loads=[],timeouts=new Map();let id=0,observer;
 vm.runInNewContext(source,{document,window,matchMedia:()=>motion,Image:class{set src(v){this.url=v;loads.push(this);}},
  IntersectionObserver:class{constructor(fn){observer=fn;}observe(){}},
  setTimeout:fn=>{timeouts.set(++id,fn);return id;},clearTimeout:i=>timeouts.delete(i)});
 return {stage,image,camera,cut,slider,pins,panel,content,status,hint,counter,video,parts,articles,actions,document,window,motion,loads,timeouts,offscreen:()=>observer([{isIntersecting:false}])};
}
const flush=()=>new Promise(setImmediate);
function finishImages(s){for(const image of s.loads)if(!image.done){image.done=true;image.onload();}}
function finishVideo(s){s.video.readyState=2;s.video.duration=10;s.video.fire('loadeddata');}
(async()=>{
 const html=fs.readFileSync(path.join(base,'blindagem.html'),'utf8');
 assert(html.includes('assets/blindagem-v3.js'));
 assert.match(html,/<video class="tour-spin"[^>]*preload="metadata"[^>]*muted loop playsinline[^>]*hidden>/);
 assert(!/<video class="tour-spin"[^>]*(?:autoplay|controls)/.test(html));
 assert.equal((html.match(/data-cut-clip=/g)||[]).length,6);
 assert(!html.includes('data-cut="pending"'));
 assert(!html.includes('assets/media/suv-generico/'));
 assert.equal((html.match(/class="tour-pin"/g)||[]).length,6);
 assert.match(html,/class="tour-camera">\s*<img class="tour-frame"[^>]*>\s*<video.*?<\/video>\s*<img class="tour-cut"/s);
 for(const name of ['visao-geral',...keys.map(key=>'cortes/'+key)]){
  const bytes=fs.readFileSync(path.join(base,'assets/media/suv-verde',name+'.webp'));
  assert.equal(bytes.toString('ascii',0,4),'RIFF');assert.equal(bytes.toString('ascii',8,12),'WEBP');
  const start=bytes.indexOf(Buffer.from([0x9d,0x01,0x2a]),20);
  assert(start>=0);assert.deepEqual([bytes.readUInt16LE(start+3)&0x3fff,bytes.readUInt16LE(start+5)&0x3fff],[1672,941]);
 }
 const s=setup();assert.equal(s.loads.length,1);assert.equal(s.video.loads,0);assert(s.actions.play.disabled);
 finishImages(s);await flush();assert(!s.pins.hidden);assert.equal(s.video.plays,0,'No automatic spin');
 const original=s.image.src;
 for(let i=0;i<6;i++){
  s.parts[i].fire('click');finishImages(s);await flush();
  assert(!s.panel.hidden);assert(s.video.hidden);assert(!s.cut.hidden);assert.equal(s.image.src,original,'The original car is never replaced by a cut');
  assert.equal(s.cut.style.clipPath,'inset(25%)','Cut is restricted to its selected region');
  assert.match(s.cut.src,new RegExp(`/cortes/${keys[i]}.webp`));
  assert.equal(s.articles.filter(a=>!a.hidden).length,1);
  assert.match(s.camera.style.transform,/scale\(1\.15\)/);
 }
 s.actions.close.fire('click');await flush();assert(s.panel.hidden);assert(s.cut.hidden);assert(!s.pins.hidden);assert.equal(s.camera.style.transform,'none');
 s.actions.play.fire('click');assert.equal(s.video.loads,1);finishVideo(s);await flush();assert(!s.video.hidden);assert(!s.video.paused);assert(s.pins.hidden);
 s.actions.play.fire('click');assert(s.video.paused);
 s.slider.fire('keydown',{key:'End'});await flush();assert.equal(s.video.currentTime,9.98);
 s.actions.next.fire('click');await flush();assert(Math.abs(s.video.currentTime-.48)<.001,'Full spin wraps');
 s.slider.fire('keydown',{key:'Home'});await flush();assert(s.video.hidden);assert(!s.pins.hidden);s.video.fire('timeupdate');assert.equal(s.slider.attrs['aria-valuenow'],'0','Hidden video must not overwrite overview status');
 s.slider.fire('pointerdown',{isPrimary:true,button:0,clientX:100,clientY:100,pointerId:1});
 s.slider.fire('pointermove',{clientX:102,clientY:140,pointerId:1});assert(s.video.hidden,'Vertical gesture scrolls the page');
 s.slider.fire('pointerdown',{isPrimary:true,button:0,clientX:100,clientY:100,pointerId:2});
 s.slider.fire('pointermove',{clientX:50,clientY:101,pointerId:2,cancelable:true});assert(!s.video.hidden);assert.equal(s.video.currentTime,.5);
 s.slider.fire('pointerup');s.actions.play.fire('click');await flush();s.offscreen();assert(s.video.paused);
 s.actions.play.fire('click');await flush();s.motion.fire('change');assert(s.video.paused);
 s.motion.matches=true;const animations=s.content.animations;s.parts[0].fire('click');await flush();assert.equal(s.content.animations,animations);
 s.stage.fire('keydown',{key:'Escape'});await flush();assert(s.panel.hidden);assert(s.parts[0].focused);
 const race=setup();finishImages(race);await flush();race.actions.play.fire('click');race.parts[1].fire('click');finishImages(race);finishVideo(race);await flush();assert(race.video.hidden);assert(!race.articles[1].hidden);assert(race.video.paused);
 const dismissed=setup();finishImages(dismissed);await flush();dismissed.parts[2].fire('click');dismissed.actions.home.fire('click');finishImages(dismissed);await flush();assert(dismissed.panel.hidden);assert(dismissed.cut.hidden);
 const failed=setup();finishImages(failed);await flush();failed.actions.play.fire('click');failed.video.fire('error');await flush();assert(!failed.actions.retry.hidden);assert(!failed.pins.hidden);
 failed.actions.retry.fire('click');finishVideo(failed);await flush();assert(failed.actions.retry.hidden);assert(!failed.video.hidden);
 s.stage.getBoundingClientRect=()=>({top:-100});s.parts[2].fire('click');await flush();assert(s.stage.scrolled,'Selecting a point brings a scrolled viewer back into view');
 const badCut=setup();finishImages(badCut);await flush();badCut.parts[0].fire('click');badCut.loads.at(-1).onerror();await flush();assert(!badCut.panel.hidden);assert(!badCut.actions.retry.hidden);badCut.actions.retry.fire('click');finishImages(badCut);await flush();assert(badCut.actions.retry.hidden);
 const timeout=setup();[...timeout.timeouts.values()][0]();await flush();assert(!timeout.actions.retry.hidden);
 console.log('PASS: six clipped cuts, original image preserved, zoom 1.15, native spin, gestures, keyboard, reduced motion, stale loads, error fallback and retries.');
})().catch(error=>{console.error(error);process.exitCode=1;});
