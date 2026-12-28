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

test('preview compaction preserves crossing triangles, order and VAO index binding',()=>{
 const bindings=[],uploads=[];
 const Y={
  createBuffer:()=>42,bindBuffer:(_,id)=>bindings.push(id),
  bufferData:(_,data,usage,start,n)=>uploads.push([...data.slice(start,start+n)]),
  drawElements(){},deleteBuffer:id=>assert.equal(id,42)
 };
 const ctx={Y,Uint32Array,Float32Array,staticPatina:new WeakSet(),
  j:{get:()=>({buffer:17})},v:{info:{update(){}}}};
 const clip=runInNewContext(block('let pool,indices,codes;', 'this.renderBufferDirect=function(G,fe,Se,_e,pe,Qe)')+';clip',ctx);
 const camera={isPerspectiveCamera:true,projectionMatrix:{clone:()=>({
  multiply:()=>({elements:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]})
 })}};
 const mesh={isMesh:true,frustumCulled:true},material={isMeshLambertMaterial:true};
 const index=new Uint32Array(1500);
 index.set([0,1,2,3,1,0]);
 const position={array:new Float32Array([2,0,0,-2,0,0,0,2,0,1.001,0,0]),itemSize:3,count:4,isBufferAttribute:true};
 const geo={attributes:{position},index:{array:index},morphAttributes:{}};
 const run=()=>clip(camera,geo,material,mesh,0,index.length);
 assert.equal(run(),true);
 assert.deepEqual(uploads,[[0,1,2,3,1,0]]);
 assert.deepEqual(bindings,[42,17]);
 material.onBeforeCompile=()=>{};
 assert.equal(run(),false);
 delete material.onBeforeCompile;
 Y.drawElements=()=>{throw Error('lost')};
 assert.throws(run,/lost/);
 assert.deepEqual(bindings,[42,17,42,17]);
 ctx.finishPreviewClip();
});
