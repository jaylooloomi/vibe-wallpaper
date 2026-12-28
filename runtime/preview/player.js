(()=>{
 let active, pending, bundle, sound=false;
 const syncSound=()=>{
   if(active?.parentNode===document.body)active.contentWindow.postMessage({atmosSceneSound:sound},'*');
 };
 window.setSceneSound=enabled=>{
   if(sound===enabled)return;
   sound=enabled;
   syncSound();
 };
 const sceneIds={'moss-pack01':'lanterns','moss-pack02':'borealis','moss-pack04':'harbour'};
 const policy=frame=>{
   if(frame?.hidden)return;
   const p=window.AtmosRuntimePolicy||{};
   const fps=p.paused?0:Math.min(p.informationMode?5:30,p.effectiveAnimationFps??30);
   frame?.contentWindow?.postMessage({sceneFps:fps},'*');
 };
 // Keep one selected replay. Distinct seeds cannot safely share world state.
 let preview,selection=0;
 const size=()=>({width:innerWidth,height:innerHeight,dpr:devicePixelRatio});
 function release(){
   if(!preview)return;
   const job=preview;
   preview=null;
   clearTimeout(job.timer);job.worker.terminate();job.canvas.remove();job.resolve();
 }
 function refresh(){
   if(!preview)return;
   const p=window.AtmosRuntimePolicy||{};
   const fps=document.hidden||p.paused?0:Math.min(p.informationMode?5:30,p.effectiveAnimationFps??30);
   if(!preview.play&&(!fps||p.informationMode))return release();
   if(preview.ready)preview.worker.postMessage({sceneFps:preview.play?fps:0});
 }
 window.updateScenePolicy=()=>{policy(active);refresh()};
 document.addEventListener('visibilitychange',refresh);
 window.addEventListener('resize',()=>preview?.worker.postMessage({resize:true,...size()}));
 window.addEventListener('pagehide',()=>{clearTimeout(timer);release()});
 function park(){
   if(!preview?.ready)return release();
   preview.play=false;preview.canvas.hidden=true;
   clearTimeout(preview.timer);preview.timer=setTimeout(release,30000);
   refresh();
 }
 // Share the fetch across rapid scene changes. Each worker gets a private
 // copy because the simulation edits tree indices when clearing sites.
 let sceneBytes,expiry;
 async function readScene(){
   try{
     const response=await fetch(resources.sceneAsset,{
       integrity:resources.sceneIntegrity,signal:AbortSignal.timeout(1500)
     });
     if(response.ok)return await new Response(response.body.pipeThrough(
       new DecompressionStream('gzip'))).arrayBuffer();
   }catch{ /* Missing or incompatible asset: generate live. */ }
   return null;
 }
 function supplyScene(job){
   clearTimeout(expiry);
   const request=sceneBytes??=readScene();
   request.then(bytes=>{
     if(sceneBytes===request){
       if(!bytes)sceneBytes=null;
       else{
         clearTimeout(expiry);
         expiry=setTimeout(()=>{sceneBytes=null},30000);
       }
     }
     if(preview===job)job.worker.postMessage({sceneBytes:bytes});
   });
 }
 async function start(key,root,play){
   if(preview?.key!==key||preview?.root!==root)release();
   if(preview){
     if(play){
       preview.play=true;
       if(preview.ready){clearTimeout(preview.timer);preview.canvas.hidden=false;refresh()}
     }
     return preview.promise;
   }
   const scene=sceneIds[key]||key.replace(/^moss-/,'');
   const canvas=document.createElement('canvas');
   canvas.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:-1';
   canvas.hidden=true;canvas.dataset.scene=key;
   const surface=canvas.transferControlToOffscreen();
   const worker=new Worker(resources.world);
   const job=preview={key,root,play,canvas,worker};
   job.promise=new Promise((resolve,reject)=>Object.assign(job,{resolve,reject}));
   const fail=()=>{
     if(preview!==job)return;
     job.reject(Error('Mossmere worker unavailable'));release();
   };
   job.timer=setTimeout(fail,60000);
   worker.onerror=fail;
   worker.onmessage=({data})=>{
     if(preview!==job)return;
     if(data.failed||data.error)return fail();
     if(data.rendered!==scene||job.ready)return;
     clearTimeout(job.timer);job.ready=true;canvas.dataset.ready='true';
     if(job.play){canvas.hidden=false;refresh()}else park();
     job.resolve();
   };
   root.append(canvas);
   try{
     const packed=!!resources.sceneAsset&&typeof DecompressionStream!=='undefined';
     worker.postMessage({canvas:surface,scene,packed,...size()},[surface]);
     if(packed)supplyScene(job);
   }catch{fail()}
   return job.promise;
 }

 function budget(){
   const raf=requestAnimationFrame.bind(window);
   let fps=30;
   addEventListener('message',e=>{
     if(e.source===parent&&[0,5,15,30].includes(e.data?.sceneFps))fps=e.data.sceneFps;
   });
   const previous=new WeakMap();window.requestAnimationFrame=fn=>raf(function check(now){
     if(!fps||now-(previous.get(fn)||0)<1000/fps-1){raf(check);return}
     previous.set(fn,now);fn(now);
   });
 }
 const nonce=document.querySelector('script[nonce]')?.nonce;

 const loadBundle=()=>bundle??=fetch(resources.world).then(r=>{
   if(!r.ok)throw Error();
   return r.text();
 }).catch(error=>{bundle=null;throw error});
 let timer,retire;
 window.prepareMossmere=(key,parent)=>{
  clearTimeout(timer);
  timer=setTimeout(()=>{
   const policy=window.AtmosRuntimePolicy||{};
   if(document.hidden||policy.paused||policy.informationMode||policy.effectiveAnimationFps===0)return;
   if(programs[key]){release();resident(programs[key],parent,true).catch(()=>{})}
   else if(parent!==document.body)start(key,parent,false).catch(()=>{});
   else loadBundle().catch(()=>{});
  },350);
 };
 window.showMossmere=(key,parent)=>{
   clearTimeout(timer);
   const ticket=++selection;
   clearTimeout(retire);
   if(!key){if(parent===document.body)release();else park()}
   else if(programs[key]||parent===document.body)release();
   if(programs[key]){
     pending?.cancel();active?.remove();active=null;
     return resident(programs[key],parent);
   }
   sleepRenderer();
   if(!['whalesong','twilight'].includes(key) && !/^moss-[a-z0-9]+$/.test(key)){
     pending?.cancel();
     if(active&&parent!==document.body){
       active.hidden=true;
       active.contentWindow.postMessage({sceneFps:0,atmosSceneSound:false},'*');
       retire=setTimeout(()=>{active?.remove();active=null},15000);
     }else{active?.remove();active=null}
     return Promise.resolve();
   }
   if(active?.dataset.key===key&&active.parentNode===parent){active.hidden=false;policy(active);syncSound();

     return Promise.resolve();
   }
   if(pending?.key===key&&pending.parent===parent){

     return pending.promise;
   }
   pending?.cancel();
   active?.remove();active=null;
   if(parent!==document.body)return start(key,parent,true).catch(()=>{
     if(selection===ticket)return openFrame(key,parent);
   });
   return openFrame(key,parent);
 };
 function openFrame(key,parent){
   const scene=sceneIds[key]||key.replace(/^moss-/,'');
   const frame=document.createElement('iframe');
   frame.dataset.key=key;
   frame.title='Mossmere';
   frame.sandbox='allow-scripts';
   if(parent===document.body)frame.allow='autoplay';
   frame.style.cssText='position:fixed;inset:0;width:100%;height:100%;border:0;pointer-events:none;opacity:0.01;z-index:'+(parent===document.body?'2147483600':'-1');
   const job={key,parent};pending=job;
   job.promise=new Promise((resolve,reject)=>{
     const finish=(ok,cancel=false)=>{
       clearTimeout(timer);removeEventListener('message',receive);
       pending=null;
       if(ok){active?.remove();active=frame;frame.style.opacity='1';syncSound();policy(frame)}
       else frame.remove();
       if(ok||cancel)resolve();else reject(Error('Mossmere WebGL 2 場景載入失敗'));
     };
     const receive=e=>{
       if(e.source!==frame.contentWindow)return;
       if(e.data?.rendered===scene)finish(true);
       else if(e.data?.failed===scene||e.data?.error)finish(false);
     };
     const timer=setTimeout(()=>finish(false),60000);
     job.cancel=()=>finish(false,true);
     addEventListener('message',receive);
     loadBundle().then(code=>{
       if(pending!==job)return;
       frame.srcdoc=`<style>html,body,#world{margin:0;width:100%;height:100%;overflow:hidden;background:#101820}body>:not(#world){display:none!important}canvas{display:block;width:100%;height:100%}</style><div id="loading"></div><main id="world"></main><div id="hud"></div><script nonce="${nonce}">(${budget.toString()})();window.sceneKey="${scene}";window.onerror=m=>parent.postMessage({error:String(m)},'*');${code.replace(/<\/script/gi,'<\\/script')}</script>`;
       parent.append(frame);
     }).catch(()=>{if(pending===job)finish(false)});

   });
   return job.promise;
 };
})();
