// Pinned Mossmere 4.5.0. Keep simulation and sound cues, drop hidden HUD and replay saves.
export function wallpaperWorld(source){
 const edits=[
  // Submit visible shader variants together before first-use uniform lookups
  // can block on linking. Use the actual render list and target (including HDR).
  ['let Se=x.state.shadowsArray;Tt.render(Se,G,fe)',`let Se=x.state.shadowsArray;
   if(!v.info.render.calls&&v.info.render.frame===1&&v.extensions.has("KHR_parallel_shader_compile")){
    x.setupLights();
    const seen=new Set();
    for(const list of [g.opaque,g.transmissive,g.transparent])for(const item of list){
     if(!seen.has(item.material)){seen.add(item.material);Rs(item.material,G,item.object)}
    }
   }
   Tt.render(Se,G,fe)`],
  // The desktop never opens the Moments dialog or accepts pointer input.
  // Keep the original controller for tours and time lapses.
  ['pm=wn.book=new m9(wn,Ul,fA,SO)', 'pm=wn.book=Ul&&!SO&&!$g?{active:false,playing:false,delta:e=>e,tick(){}}:new m9(wn,Ul,fA,SO)'],
  ['this.controls(o,s),',''],
  ['requestAnimationFrame(()=>requestAnimationFrame(cfe))','requestAnimationFrame(cfe)'],
  // Normal wallpaper snapshots have no interactive HUD. Keep it for time lapses.
  ['ja=new p9(Do,wn);','ja=$g?new p9(Do,wn):null;'],
  ['ja.project(),!Ul','ja?.project(),!Ul'],
  // The software preview spends nearly a million triangles on the first
  // sun shadow pass alone. Defer it for one frame, keeping native resolution.
  // Toggle the light itself so Three refreshes its shadow shader variants.
  ['Do.frame(.01,0);',`
   const bootstrap=Do.soft&&!Do.room&&!Do.below&&Do.sun.castShadow&&
     typeof OffscreenCanvas!=="undefined"&&Do.renderer.domElement instanceof OffscreenCanvas;
   if(bootstrap){
    Do.sun.castShadow=false;
   }
   try{Do.frame(.01,0)}finally{
    if(bootstrap){
     Do.sun.castShadow=true;
     Do.renderer.shadowMap.needsUpdate=true;
     Do.changed=true;
    }
   }
   if(Do.renderer.info.render.calls){
    window.shown=true;
    requestAnimationFrame(()=>parent.postMessage({rendered:window.sceneKey},"*"));
   }`],
  ['ja.update(),ja.watch.tick(l),',''],
  ['pm.tick(),ja.project();','pm.tick();'],
  ['n+=l,(n>5&&wn.speed||d.length)&&(wn.save(),n=0)}wn.save(),','void 0}'],
  ['document.hidden&&wn.save()}),window.addEventListener("pagehide",()=>wn.save()),','void 0}),']
 ];
 for(const [from,to] of edits){
  if(source.split(from).length!==2)throw Error('Review Mossmere adapter: '+from);
  source=source.replace(from,()=>to);
 }
 return source;
}
