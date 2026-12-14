const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const base=path.join(__dirname,'..'),source=fs.readFileSync(path.join(base,'assets/blindagem-v3.js'),'utf8');
const keys=['vidros','portas','opaca','unioes','pneus','mecanismos'];
function element(dataset={}) {
 const events=new Map();
 return {dataset,hidden:false,disabled:false,attrs:{},style:{},clientWidth:1000,animations:0,
  classList:{add(){},remove(){}},setAttribute(k,v){this.attrs[k]=String(v);},removeAttribute(k){delete this.attrs[k];},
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
 const stage=element(),image=Object.assign(element(),{src:'assets/media/suv-verde/visao-geral.webp?v=verde1'}),canvas=element(),camera=element(),cut=element(),slider=element(),pins=element(),panel=element(),content=element(),status=element(),hint=element(),counter=element();
 const video=Object.assign(element({'src-1080':'giro-1080.mp4','src-4k':'giro-4k.mp4'}),{hidden:true,readyState:0,duration:NaN,paused:true,seeking:false,error:null,loads:0,plays:0,
  load(){this.loads++;this.error=null;},pause(){this.paused=true;},play(){this.plays++;this.paused=false;return Promise.resolve();}});
 let currentTime=0;const seeks=[];
 Object.defineProperty(video,'currentTime',{get:()=>currentTime,set:v=>{currentTime=v;seeks.push(v);video.seeking=true;}});
 const nodes={'.tour-frame':image,'.tour-spin':video,'.tour-camera':camera,'.tour-canvas':canvas,'.tour-cut':cut,'.tour-drag':slider,'.tour-pins':pins,'.tour-detail':panel,'.tour-panel-content':content,'.tour-status':status,'#tour-hint':hint,'.tour-detail-count':counter};
 stage.querySelector=s=>nodes[s]||actions[s.match(/data-action="([^"]+)"/)?.[1]];
 stage.querySelectorAll=s=>s==='[data-part]'?parts:s==='[data-action]'?Object.values(actions):[actions.previous,actions.next,actions.play];
 panel.querySelectorAll=()=>articles;
 const document=Object.assign(element(),{querySelector:()=>stage}),window=Object.assign(element(),{devicePixelRatio:1}),motion=Object.assign(element(),{matches:false});
 const loads=[],timeouts=new Map(),frames=new Map(),requests=[],pending=[],revoked=[];let id=0,observer;
 const network={defer:false,fail:false};
 const response=()=>({ok:!network.fail,blob:()=>Promise.resolve({size:100})});
 vm.runInNewContext(source,{document,window,matchMedia:()=>motion,Image:class{set src(v){this.url=v;loads.push(this);}},
  IntersectionObserver:class{constructor(fn){observer=fn;}observe(){}},AbortController,
  URL:{createObjectURL:()=>`blob:video-${requests.length}`,revokeObjectURL:url=>revoked.push(url)},
  fetch:(url,{signal})=>{requests.push(url);return network.defer?new Promise((resolve,reject)=>{pending.push(()=>resolve(response()));signal.addEventListener('abort',()=>reject(new Error('aborted')));}):Promise.resolve(response());},
  requestAnimationFrame:fn=>{frames.set(++id,fn);return id;},cancelAnimationFrame:i=>frames.delete(i),
  setTimeout:fn=>{timeouts.set(++id,fn);return id;},clearTimeout:i=>timeouts.delete(i)});
 return {stage,image,canvas,camera,cut,slider,pins,panel,content,status,hint,counter,video,parts,articles,actions,document,window,motion,loads,timeouts,frames,seeks,requests,pending,revoked,network,offscreen:()=>observer([{isIntersecting:false}])};
}
const flush=()=>new Promise(setImmediate);
function finishImages(s){for(const image of s.loads)if(!image.done){image.done=true;image.onload();}}
function finishVideo(s){s.video.readyState=2;s.video.duration=10;s.video.fire('loadeddata');}
function finishSeek(s){s.video.seeking=false;s.video.fire('seeked');}
async function frame(s){const callbacks=[...s.frames.values()];s.frames.clear();callbacks.forEach(fn=>fn());await flush();}
async function settle(s){for(let i=0;i<4;i++){await flush();await frame(s);if(s.video.seeking)finishSeek(s);}}
(async()=>{
 const html=fs.readFileSync(path.join(base,'blindagem.html'),'utf8');
 assert.match(html,/<video class="tour-spin"[^>]*data-src-1080="assets\/media\/suv-verde\/giro-1080.mp4\?v=20261214-r2"[^>]*data-src-4k="assets\/media\/suv-verde\/giro-4k.mp4"[^>]*preload="none"[^>]*muted loop playsinline[^>]*hidden>/);
 assert(!/<video[^>]*\s(?:src=|autoplay|controls)/.test(html));
 assert.equal((html.match(/data-cut-clip=/g)||[]).length,6);
 assert.equal((html.match(/class="tour-pin"/g)||[]).length,6);
 assert(!html.includes('assets/media/suv-verde/giro.mp4'));
 for(const name of ['visao-geral',...keys.map(key=>'cortes/'+key)]){
  const bytes=fs.readFileSync(path.join(base,'assets/media/suv-verde',name+'.webp'));
  assert.equal(bytes.toString('ascii',0,4),'RIFF');assert.equal(bytes.toString('ascii',8,12),'WEBP');
  const start=bytes.indexOf(Buffer.from([0x9d,0x01,0x2a]),20);
  assert(start>=0);assert.deepEqual([bytes.readUInt16LE(start+3)&0x3fff,bytes.readUInt16LE(start+5)&0x3fff],[1672,941]);
 }
 const s=setup();assert.equal(s.requests.length,0);assert.equal(s.video.plays,0);finishImages(s);await flush();assert(!s.pins.hidden);
 const original=s.image.src;
 for(let i=0;i<6;i++){
  s.parts[i].fire('click');finishImages(s);await flush();
  assert(!s.panel.hidden&&s.video.hidden&&!s.cut.hidden);assert.equal(s.image.src,original);
  assert.equal(s.cut.style.clipPath,'inset(25%)');assert.match(s.cut.src,new RegExp(`/cortes/${keys[i]}.webp`));
  assert.equal(s.articles.filter(a=>!a.hidden).length,1);assert.match(s.camera.style.transform,/scale\(1\.15\)/);
 }
 s.actions.close.fire('click');await flush();assert(s.panel.hidden&&s.cut.hidden&&!s.pins.hidden);assert.equal(s.camera.style.transform,'none');
 s.actions.play.fire('click');await flush();assert.deepEqual(s.requests,['giro-1080.mp4']);assert.equal(s.video.loads,1);assert(!s.pins.hidden,'Points remain usable during initial download');
 assert.equal(s.video.preload,'auto','Decode the downloaded video after interaction');
 finishVideo(s);await settle(s);assert(!s.video.hidden&&!s.video.paused&&s.pins.hidden);assert.match(s.video.src,/^blob:/);
 s.actions.play.fire('click');assert(s.video.paused);
 s.slider.fire('keydown',{key:'End'});await settle(s);assert.equal(s.video.currentTime,9.98);
 s.actions.next.fire('click');await settle(s);assert(Math.abs(s.video.currentTime-.48)<.001);
 s.slider.fire('keydown',{key:'Home'});await settle(s);assert(s.video.hidden&&!s.pins.hidden);s.video.fire('timeupdate');assert.equal(s.slider.attrs['aria-valuenow'],'0');
 s.slider.fire('pointerdown',{isPrimary:true,button:0,clientX:600,clientY:100,pointerId:1});
 s.slider.fire('pointermove',{clientX:602,clientY:140,pointerId:1});assert(s.video.hidden,'Vertical gesture preserves page scrolling');
 s.seeks.length=0;s.slider.fire('pointerdown',{isPrimary:true,button:0,clientX:600,clientY:100,pointerId:2});
 for(const x of [550,500,450])s.slider.fire('pointermove',{clientX:x,clientY:100,pointerId:2,cancelable:true});
 assert.equal(s.seeks.length,0,'Pointer events queue one display-frame update');await frame(s);assert.equal(s.seeks.length,1);assert.equal(s.video.currentTime,1.5);
 for(const x of [400,350,300]){s.slider.fire('pointermove',{clientX:x,clientY:100,pointerId:2,cancelable:true});await frame(s);}
 assert.equal(s.seeks.length,1,'Do not interrupt a decoder seek with more seeks');finishSeek(s);await frame(s);assert.equal(s.seeks.length,2);assert.equal(s.video.currentTime,3);
 finishSeek(s);await settle(s);s.slider.fire('pointerup');assert.equal(s.requests.length,1,'Dragging reuses the complete local video');
 s.actions.play.fire('click');await settle(s);s.offscreen();assert(s.video.paused);
 s.actions.play.fire('click');await settle(s);s.motion.fire('change');assert(s.video.paused);
 s.motion.matches=true;const animations=s.content.animations;s.parts[0].fire('click');await flush();assert.equal(s.content.animations,animations);
 s.stage.fire('keydown',{key:'Escape'});await flush();assert(s.panel.hidden&&s.parts[0].focused);
 const high=setup();high.window.devicePixelRatio=2;finishImages(high);await flush();high.actions.play.fire('click');await flush();assert.deepEqual(high.requests,['giro-4k.mp4']);finishVideo(high);await settle(high);
 const race=setup();race.network.defer=true;finishImages(race);await flush();race.actions.play.fire('click');race.parts[1].fire('click');finishImages(race);race.pending[0]();await flush();finishVideo(race);await settle(race);assert(race.video.hidden&&!race.articles[1].hidden);assert.equal(race.video.plays,0);
 const suspended=setup();suspended.network.defer=true;finishImages(suspended);await flush();suspended.actions.play.fire('click');suspended.offscreen();suspended.pending[0]();await flush();finishVideo(suspended);await settle(suspended);assert.equal(suspended.video.plays,0,'Do not start playback after leaving the viewer during download');
 const dismissed=setup();finishImages(dismissed);await flush();dismissed.parts[2].fire('click');dismissed.actions.home.fire('click');finishImages(dismissed);await flush();assert(dismissed.panel.hidden&&dismissed.cut.hidden);
 const failed=setup();failed.network.fail=true;finishImages(failed);await flush();failed.actions.play.fire('click');await settle(failed);assert(!failed.actions.retry.hidden&&!failed.pins.hidden);
 failed.network.fail=false;failed.actions.retry.fire('click');await flush();finishVideo(failed);await settle(failed);assert(failed.actions.retry.hidden&&!failed.video.hidden);
 const badDecode=setup();finishImages(badDecode);await flush();badDecode.actions.play.fire('click');await flush();badDecode.video.fire('error');await settle(badDecode);assert(!badDecode.actions.retry.hidden);assert.equal(badDecode.revoked.length,1);
 const slow=setup();slow.network.defer=true;finishImages(slow);await flush();slow.actions.play.fire('click');[...slow.timeouts.values()][0]();await settle(slow);assert(!slow.actions.retry.hidden&&!slow.pins.hidden);
 s.stage.getBoundingClientRect=()=>({top:-100});s.parts[2].fire('click');await flush();assert(s.stage.scrolled);
 const badCut=setup();finishImages(badCut);await flush();badCut.parts[0].fire('click');badCut.loads.at(-1).onerror();await flush();assert(!badCut.panel.hidden&&!badCut.actions.retry.hidden);badCut.actions.retry.fire('click');finishImages(badCut);await flush();assert(badCut.actions.retry.hidden);
 console.log('PASS: original photo and six cuts, zoom 1.15, adaptive native video, complete-download cache, coalesced decoder seeks, gestures, keyboard, reduced motion, async races and retries.');
})().catch(error=>{console.error(error);process.exitCode=1;});
