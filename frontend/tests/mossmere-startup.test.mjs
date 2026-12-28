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

test('only software previews upload the existing valley maps early',()=>{
 const source=block('if(l&&typeof OffscreenCanvas','for(let m of u.horizon.children)');
 const u={canopy:{material:{map:{}}},ground:{material:{map:{}}}};
 const calls=[];
 const n={initTexture:t=>calls.push(t)};
 const i={flush:()=>calls.push('flush')};
 for(const [l,canvas] of [[false,true],[true,false],[true,true]]){
  n.domElement=canvas?new OffscreenCanvas():{};
  runInNewContext(source,{l,n,u,i,OffscreenCanvas});
  assert.deepEqual(calls,l&&canvas?[u.canopy.material.map,u.ground.material.map,'flush']:[]);
 }
});
