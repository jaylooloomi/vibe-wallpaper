import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {parseHTML} from 'linkedom';

const source=name=>readFileSync(new URL('../../apps/marketplace/'+name,import.meta.url),'utf8');
const gallery=source('gallery.js').replace('/* LIBRARY */',()=>
  source('library.js').replace('/* LOCALE */',()=>source('locale.js')));

function fixture(nativeFetch){
  const {document,window}=parseHTML('<html><body><main></main></body></html>');
  let now=0;
  const timers=new Set();
  const loads=[];
  window.prepareMossmere=()=>{};
  window.localWallpaper=async()=>{};
  window.showMossmere=key=>{
    if(!key)return;
    const load=Promise.withResolvers();
    loads.push(load);
    return load.promise;
  };
  if(nativeFetch)window.atmosBridgeRouting={targetId:'left',scopeId:'shared'};
  window.atmosBridgeSession='test-session';
  const ctx={
    window,document,Image:window.Image,localStorage:{getItem:()=>null},
    ResizeObserver:class{observe(){}},matchMedia:()=>({matches:false}),
    performance:{now:()=>now},requestAnimationFrame:cb=>cb(),
    setInterval(fn,ms){if(ms===1000)timers.add(fn);return fn},clearInterval:fn=>timers.delete(fn),
    fetch:nativeFetch||(()=>new Promise(()=>{})),AbortSignal,
    items:[['village','極光雪鎮','clear','pack'],['aurora','極光山湖','clear','scenery']]
  };
  vm.runInNewContext(gallery+'\ngalleryStart(items)',ctx);
  const root=document.querySelector('main').shadowRoot;
  return {q:s=>root.querySelector(s),loads,tick(ms){now+=ms;for(const cb of timers)cb()}};
}

test('search finds both translated titles and respects the scenery filter',()=>{
  const {q}=fixture();
  q('#menu').click();
  for(const term of ['極光','极光',' AURORA ','Ａｕｒｏｒａ']){
    q('#search').value=term;
    q('#search').oninput();
    assert.equal(q('#results').children.length,2);
  }
  q('[data-filter="氛圍風景"]').click();
  assert.equal(q('#results').children.length,1);
  assert.ok(q('#results').textContent.includes('極光山湖'));
});

test('cancel and retry isolate stale preview errors and reset the timer',async()=>{
  const {q,tick,loads}=fixture();
  const play=q('#play'),status=q('#previewStatus');
  play.click();
  tick(11000);
  assert.match(status.textContent,/仍在載入.*11 s/);
  play.click();
  assert.equal(status.hidden,true);
  play.click();
  loads[0].reject(Error('cancelled'));
  await new Promise(setImmediate);
  assert.equal(play.textContent,'停止載入');
  assert.match(status.textContent,/0 s/);
  loads[1].reject(Error('unavailable'));
  await new Promise(setImmediate);
  assert.equal(play.textContent,'重試 3D');
  assert.match(status.textContent,/WebGL 2/);
  play.click();
  q('aside button:last-child').click();
  tick(12000);
  assert.equal(status.hidden,true);
  assert.equal(play.hidden,true);
});

test('keyboard step moves the active tile clear of the paging overlay',()=>{
  const {q}=fixture();
  const rail=q('nav');
  Object.assign(rail,{scrollLeft:0,clientWidth:500,scrollWidth:1200});
  rail.scrollBy=({left})=>{rail.scrollLeft+=left};
  rail.getBoundingClientRect=()=>({left:50,right:550});
  q('#nextPage').offsetWidth=32;
  rail.lastElementChild.getBoundingClientRect=()=>({left:440,right:540});
  q('aside button:last-child').click();
  assert.equal(rail.scrollLeft,190);
});

test('startup switch reads on open, confirms writes, and rejects unconfirmed changes',async()=>{
  const calls=[];
  let enabled=false,fail=false;
  const {q}=fixture(async(path,options)=>{
    if(!path.endsWith('/startup'))return new Promise(()=>{});
    calls.push(options);
    if(options.method==='POST'&&!fail)enabled=JSON.parse(options.body).enabled;
    return {ok:true,json:async()=>({available:true,enabled})};
  });
  const toggle=q('#startup'),menu=q('#preferences');
  async function open(){
    const e=new menu.ownerDocument.defaultView.Event('beforetoggle');
    e.newState='open';menu.dispatchEvent(e);
    await new Promise(setImmediate);
  }
  assert.equal(calls.length,0);
  await open();
  assert.equal(toggle.getAttribute('aria-checked'),'false');
  await toggle.onclick();
  assert.equal(calls[1].headers['X-Atmos-Session'],'test-session');
  assert.deepEqual(JSON.parse(calls[1].body),{enabled:true});
  assert.equal(toggle.getAttribute('aria-checked'),'true');
  fail=true;
  await toggle.onclick();
  assert.equal(toggle.getAttribute('aria-checked'),'true');
  assert.equal(toggle.disabled,true);
  assert.match(q('#startupStatus').textContent,/無法確認/);
  await open();
  assert.equal(toggle.disabled,false);
  assert.equal(calls.length,4);
});
