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
 window.updateScenePolicy=()=>policy(active);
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
   if(document.hidden||policy.paused||policy.informationMode)return;
   if(programs[key])resident(programs[key],parent,true).catch(()=>{});
   else loadBundle().catch(()=>{});
  },350);
 };
 window.showMossmere=(key,parent)=>{
   clearTimeout(timer);
   clearTimeout(retire);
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
   if(active?.dataset.key===key){active.hidden=false;policy(active);syncSound();

     return Promise.resolve();
   }
   if(pending?.key===key){

     return pending.promise;
   }
   pending?.cancel();
   active?.remove();active=null;
   const scene=sceneIds[key]||key.replace(/^moss-/,'');
   const frame=document.createElement('iframe');
   frame.dataset.key=key;
   frame.title='Mossmere';
   frame.sandbox='allow-scripts';
   if(parent===document.body)frame.allow='autoplay';
   frame.style.cssText='position:fixed;inset:0;width:100%;height:100%;border:0;pointer-events:none;opacity:0.01;z-index:'+(parent===document.body?'2147483600':'-1');
   const job={key};pending=job;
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
