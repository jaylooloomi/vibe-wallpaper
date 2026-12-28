import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const source=fs.readFileSync(new URL('../../apps/marketplace/displays.js',import.meta.url),'utf8');
function fixture(mode='single',targets=[],ids=['left','right']){
  const headers={},writes=[],storage=new Map();
  const config={available:true,settings:{revision:4,layout:{mode,targets,askOnApply:false}}};
  const state={available:true,settings:{revision:2,placement:{target:'primary'}},displays:ids.map((id,i)=>({id,primary:!i}))};
  const request=async(path,options)=>{
    if(options){
      const body=JSON.parse(options.body);writes.push(body);
      assert.equal(body.expectedRevision,4);
      return {settings:{layout:body.layout}};
    }
    return path.endsWith('layout')?config:state;
  };
  const prompts=[];
  const api=new Function('confirm','t','headers','request','localStorage','setPlacement',source+
    '\nreturn choose=>{chooseDisplay=choose;return displayChoice}')(
    text=>{prompts.push(text);return state.accept},key=>key,headers,request,{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},()=>writes.push('clear'));
  return {api,prompts,headers,writes,state,config,storage};
}
test('one display skips picker, disconnected target never redirects without consent',async()=>{
  const f=fixture('single',[],['a']);
  const run=f.api(()=>assert.fail());
  await run();f.state.settings.placement.target='gone';
  assert.equal(f.prompts.length,0);
  assert.equal(await run(),false);
  assert.equal(f.prompts.length,1);
  f.state.accept=true;
  const choice=await run();
  assert.equal(choice.target,'a');
  assert.equal(choice.revision,2);
  assert.equal(f.prompts.length,2);
  assert.deepEqual(f.writes,[]);
});
test('cancel and hot unplug do not write',async()=>{
  const f=fixture();
  assert.equal(await f.api(()=>null)(),false);
  await assert.rejects(f.api(()=>{f.state.displays.pop();return {mode:'single',id:'right'}})(),/REVISION_CONFLICT/);
  assert.deepEqual(f.writes,[]);
});
for(const mode of ['single','duplicate','span','independent']){
  test('route '+mode,async()=>{
    const f=fixture();
    const result=await f.api(()=>({mode,id:'right'}))();
    if(mode==='single'){assert.equal(result.target,'right');assert.deepEqual(f.writes,[]);return}
    assert.deepEqual(f.writes[0].layout,{mode,targets:['left','right'],askOnApply:false});
    assert.equal(f.headers['X-Atmos-Scope'],mode==='independent'?'right':'shared');
    assert.equal(f.headers['X-Atmos-Target'],'right');
  });
}
test('remember only after success, ask policy overrides',async()=>{
  const f=fixture();let count=0;
  const run=f.api(()=>{count++;return {mode:'single',id:'left',remember:true}});
  await run();(await run()).finish();await run();assert.equal(count,2);
  f.config.settings.layout.askOnApply=true;await run();assert.equal(count,3);
});
test('restore one screen without clearing other targets',async()=>{
  const f=fixture('independent',['left','right']);
  await f.api(()=>({mode:'one',id:'right'}))(true);
  assert.deepEqual(f.writes[0].layout.targets,['left']);
  assert.equal(f.headers['X-Atmos-Scope'],'left');
});

test('disconnected target cannot redirect when topology changes during confirmation',async()=>{
  const f=fixture('single',[],['a']);
  f.state.settings.placement.target='gone';
  Object.defineProperty(f.state,'accept',{get(){f.state.displays.push({id:'b'});return true}});
  await assert.rejects(f.api(()=>assert.fail())(),/REVISION_CONFLICT/);
  assert.deepEqual(f.writes,[]);
});
test('no display or unresolved second display cannot trigger reassignment',async()=>{
  for(const displays of [[],[{id:'a',primary:true},{id:'b',selectable:false}]]){
    const f=fixture();
    f.state.displays=displays;
    f.state.settings.placement.target='gone';
    await assert.rejects(f.api(()=>assert.fail())(),/DISPLAY_OFFLINE/);
    assert.equal(f.prompts.length,0);
  }
});

test('explicit settings picker bypasses remembered selection and cancel never writes',async()=>{
  for(const ids of [['left'],['left','right']]){
    const f=fixture('single',[],ids);
    f.storage.set('vibe.displayChoice',JSON.stringify({mode:'single',id:'left',ids,active:['left']}));
    let opened=false;
    const run=f.api(()=>{opened=true;return null});
    assert.equal(await run(false,true),false);
    assert.ok(opened);
    assert.equal(f.writes.length,0);
  }
});
