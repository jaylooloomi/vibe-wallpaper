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
