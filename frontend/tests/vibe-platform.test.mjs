import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
const read=path=>fs.readFileSync(new URL('../../'+path,import.meta.url),'utf8');
const rows=JSON.parse(read('wallpapers/catalog.json'));
test('catalog keeps all 40 stable ids and three engine families',()=>{
 assert.equal(new Set(rows.map(r=>r.id)).size,40);
 for(const [engine,n] of Object.entries({scenery:22,three:3,mossmere:15}))assert.equal(rows.filter(r=>r.engine===engine).length,n);
 assert.equal(rows[0].id,'moss-panorama');
 assert.ok(rows.every(r=>r.tags.length));
});
test('bundles have immutable content addresses and textures stay outside scripts',()=>{
 const dir=new URL('../dist/',import.meta.url);
 const names=fs.readdirSync(dir).filter(n=>n.startsWith('vibe-'));
 assert.equal(names.length,9);
 const binary=names.filter(n=>n.endsWith('.bin'));
 assert.equal(binary.length,1);
 const packed=fs.readFileSync(new URL(binary[0],dir));
 assert.ok(packed.length<=16*1024*1024);
 const integrity='sha256-'+createHash('sha256').update(packed).digest('base64');
 const gallery=fs.readFileSync(new URL('gallery.js',dir),'utf8');
 assert.ok(gallery.includes('"sceneAsset":"/'+binary[0]+'"'));
 assert.ok(gallery.includes('"sceneIntegrity":"'+integrity+'"'));
 const scripts=names.filter(n=>n.endsWith('.js')).map(n=>fs.readFileSync(new URL(n,dir),'utf8'));
 const painter=scripts.find(s=>s.includes('const image=xae(data,'));
 assert.ok(painter);
 const path='/vibe-'+createHash('sha256').update(painter).digest('hex')+'.js';
 assert.ok(scripts.some(s=>s.includes('new Worker("'+path+'")')));
 for(const n of names){
  const bytes=fs.readFileSync(new URL(n,dir));
  assert.equal(createHash('sha256').update(bytes).digest('hex'),n.slice(5,69));
  if(n.endsWith('.js'))assert.doesNotMatch(bytes.toString(),/data:image\/png;base64,[A-Za-z0-9+/=]{100000}/);
 }
});
test('v2 templates import as isolated programs, not executable manager HTML',async()=>{
 const window={};
 vm.runInNewContext(read('apps/marketplace/import.js'),{window});
 const schema=JSON.parse(read('packages/wallpaper-schema/wallpaper.schema.json'));
 for(const kind of schema.properties.type.enum){
  const project=['wallpaper.json','index.html','main.js'].map(name=>({name,size:10,text:async()=>read('wallpaper-kit/templates/'+kind+'/'+name)}));
  const data=await window.readWallpaper(project);
  assert.equal(data.manifest.type,kind);
  assert.doesNotMatch(data.html,/<script/i);
  assert.equal(typeof data.js,'string');
 }
 await assert.rejects(window.readWallpaper([{name:'bad.vibe',size:2097153}]),/2 MiB/);
});

test('Mossmere preloads only a settled selection and releases cancelled previews',async()=>{
 const workers=[],timers=new Map(),events={};
 const window={addEventListener:(name,fn)=>{events[name]=fn}};
 const root={append(){}};
 const document={
  body:{},querySelector(){},addEventListener(){},
  createElement(tag){
   assert.equal(tag,'canvas');
   return {style:{},dataset:{},transferControlToOffscreen:()=>({}),remove(){}};
  }
 };
 class Worker {
  constructor(){workers.push(this)}
  postMessage(message){this.message=message}
  terminate(){this.terminated=true}
 }
 vm.runInNewContext(read('runtime/preview/player.js'),{
  window,document,Worker,programs:{},resources:{world:'local'},sleepRenderer(){},
  innerWidth:1100,innerHeight:766,devicePixelRatio:1,
  setTimeout(fn,delay){timers.set(fn,delay);return fn},clearTimeout:fn=>timers.delete(fn)
 });
 function settle(){
  for(const [fn,delay] of timers)if(delay===350){timers.delete(fn);fn()}
 }
 window.prepareMossmere('moss-pack01',root);
 window.prepareMossmere('moss-pack02',root);
 settle();
 assert.equal(workers.length,1);
 assert.equal(workers[0].message.scene,'borealis');
 const play=window.showMossmere('moss-pack02',root);
 assert.equal(workers.length,1);
 await window.showMossmere(null,root);
 await play;
 assert.ok(workers[0].terminated);
 for(const policy of [{paused:true},{informationMode:true},{effectiveAnimationFps:0}]){
  window.AtmosRuntimePolicy=policy;
  window.prepareMossmere('moss-pack01',root);
  settle();
  assert.equal(workers.length,1);
 }
 window.AtmosRuntimePolicy={};
 window.prepareMossmere('moss-pack01',root);
 settle();
 assert.equal(workers[1].message.scene,'lanterns');
 events.pagehide();
 assert.ok(workers[1].terminated);
 assert.equal(timers.size,0);
});
