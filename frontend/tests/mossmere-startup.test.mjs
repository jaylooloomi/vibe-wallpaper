import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {wallpaperWorld} from '../../engines/mossmere/wallpaper.mjs';

// Exercise the actual adapter insertions against the pinned bundle. Stop before
// the renderer acknowledgement: the unit fixture has no WebGL surface.
const world=wallpaperWorld(readFileSync(new URL('../src/mossmere/world.js',import.meta.url),'utf8'));
function block(start,end){
  const from=world.indexOf(start),to=world.indexOf(end,from);
  assert.ok(from>=0&&to>from);
  return world.slice(from,to);
}
const start=block('const bootstrap=Do.soft','if(Do.renderer.info.render.calls)');
class OffscreenCanvas {width=1440;height=900}
function fixture(){
  const renderer={domElement:new OffscreenCanvas(),shadowMap:{needsUpdate:false}};
  const samples=[];
  function frame(){
    samples.push(this.sun.castShadow);
  }
  const Do={renderer,frame,soft:true,sun:{castShadow:true},changed:false};
  return {Do,samples,run:()=>runInNewContext(start,{Do,OffscreenCanvas})};
}

test('software preview limits just the first render and invalidates the lighting cache',()=>{
  const {Do,samples,run}=fixture();
  run();
  assert.equal(Do.changed,true);
  assert.equal(Do.renderer.shadowMap.needsUpdate,true);
  Do.frame();
  assert.deepEqual(samples,[false,true]);
});

test('hardware, desktop, room and underwater scenes retain their rendering settings',()=>{
  for(const settings of [{soft:false},{room:{}},{below:true},{soft:true}]){
    const {Do,samples,run}=fixture();
    Object.assign(Do,settings);
    if(settings.soft===true)Do.renderer.domElement={width:1440,height:900};
    run();
    assert.deepEqual(samples,[true]);
    assert.equal(Do.renderer.shadowMap.needsUpdate,false);
  }
});

test('failed first draw restores the sun before propagating the error',()=>{
  const {Do,run}=fixture();
  Do.frame=()=>{throw Error('draw failed')};
  assert.throws(run,/draw failed/);
  assert.equal(Do.sun.castShadow,true);
});

test('indexed track distance matches exhaustive search without reordering painted paths',()=>{
 const k=[[[0,1],[0,-2],[5,7]],[],[[-4,1],[5,1],[10,-3]]];
 const original=structuredClone(k);
 const nearest=runInNewContext(block('const points=k.flat()',',_=(C,I)=>Bl')+';T',{k});
 for(let x=-35;x<=35;x+=.5)for(let z=-7;z<=7;z++){
  const expected=Math.sqrt(Math.min(1000,...k.flat().map(([a,b])=>(a-x)**2+(b-z)**2)));
  assert.equal(nearest(x,z),expected);
 }
 assert.deepEqual(k,original);
});

test('parallel paint advances the valley RNG exactly as far as the pinned painter',async()=>{
 const {parallelTerrain}=await import('../../engines/mossmere/wallpaper.mjs');
 let worker;
 const source=parallelTerrain(world,code=>{worker=code;return '/test.js'});
 const calls=source.slice(source.indexOf('const calls=3950'),source.indexOf('const canvas=new OffscreenCanvas(3072'));
 const noop=()=>{};
 const ctx=new Proxy({createRadialGradient:()=>({addColorStop:noop})},{get:(obj,key)=>obj[key]||noop});
 const map={lines:[[[0,1],[3,4]],[],[[5,2]]],outposts:{west:[0,0]},slots:{castle:[1,1]}};
 const expected=runInNewContext(worker+`
  let count=0;xae(map,()=>{count++;return .5});count`,
  {self:{},map,OffscreenCanvas:class{getContext(){return ctx}}});
 const actual=runInNewContext('let count=0;const random=()=>count++;'+calls+'count',{lines:map.lines});
 assert.equal(actual,expected);
});

test('scene cache shares only the immutable source across successive previews',async()=>{
 const player=readFileSync(new URL('../../runtime/preview/player.js',import.meta.url),'utf8');
 const code=player.slice(player.indexOf('let sceneBytes,'),player.indexOf('async function start('));
 const messages=[],timers=new Set();
 const job=()=>({worker:{postMessage:value=>messages.push(structuredClone(value.sceneBytes))}});
 let fetches=0,successful=true;
 const ctx={resources:{sceneAsset:'model',sceneIntegrity:'sha256-test'},AbortSignal,
  fetch:async(url,options)=>{
   assert.equal(url,'model');
   assert.equal(options.integrity,'sha256-test');
   fetches++;
   return {ok:successful,body:{pipeThrough(){return new ArrayBuffer(4)}}};
  },
  Response,DecompressionStream,
  setTimeout(fn){timers.add(fn);return fn},clearTimeout(fn){timers.delete(fn)}
 };
 const supply=runInNewContext(code+';supplyScene',ctx);
 const settle=()=>new Promise(resolve=>setImmediate(resolve));
 supply(ctx.preview=job());
 supply(ctx.preview=job());
 await settle();
 assert.equal(fetches,1);
 assert.equal(messages.length,1);
 new Uint8Array(messages[0])[0]=12;
 supply(ctx.preview=job());
 await settle();
 assert.equal(new Uint8Array(messages[1])[0],0);
 assert.equal(fetches,1);
 for(const expire of timers)expire();
 successful=false;
 supply(ctx.preview=job());
 await settle();
 assert.equal(messages[2],null);
 successful=true;
 supply(ctx.preview=job());
 await settle();
 assert.equal(fetches,3);
 assert.equal(messages[3].byteLength,4);
});
