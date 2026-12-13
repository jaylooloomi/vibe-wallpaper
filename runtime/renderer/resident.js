const programs={'moss-pack03':'night-store','moss-pack07':'moon','moss-pack08':'sunset'};
let engine,engineLoad,decoder,serial=0,queue=Promise.resolve(),expire,animation,requested;
function loadThree(){
 if(!engineLoad)engineLoad=new Promise((resolve,reject)=>{
  const script=document.createElement('script');
  script.src=resources.engine;
  script.onload=resolve;
  script.onerror=()=>{engineLoad=null;reject(Error('Renderer unavailable'))};
  document.head.append(script);
 });
 return engineLoad;
}
async function decode(blob){
 if(typeof Worker==='function'){
  try{
   decoder??=new Worker(resources.worker);
   const bitmap=await new Promise((resolve,reject)=>{
    const timeout=setTimeout(()=>reject(Error('decode timeout')),6000);
    decoder.onmessage=e=>{clearTimeout(timeout);resolve(e.data)};
    decoder.onerror=e=>{clearTimeout(timeout);reject(Error(e.message))};
    decoder.postMessage(blob);
   });
   if(bitmap)return bitmap;
  }catch{decoder?.terminate();decoder=null}
 }
 return createImageBitmap(blob,{imageOrientation:'flipY',colorSpaceConversion:'none'});
}
function sleepRenderer(){
 serial++;requested?.abort.abort();requested=null;cancelAnimationFrame(animation);
 if(engine)engine.canvas.hidden=true;
 clearTimeout(expire);
 const id=serial;
 expire=setTimeout(()=>queue.then(()=>{
  if(serial!==id)return;
  engine?.dispose();engine=null;
  decoder?.terminate();decoder=null;
 }),30000);
}
function resident(name,parent,warm=false){
 if(requested?.name===name&&requested.parent===parent){
  if(!warm)requested.warm=false;
  return requested.promise;
 }
 sleepRenderer();clearTimeout(expire);
 const ticket=serial,job=requested={name,parent,warm,abort:new AbortController()};
 const current=()=>ticket===serial;
 async function prepare(){
  if(!current())return;
  await loadThree();
  if(!current())return;
  engine??=window.createVibeRenderer();
  if(!engine.has(name)){
   const response=await fetch(resources.textures[name],{signal:job.abort.signal});
   if(!response.ok)throw Error('Texture unavailable');
   const bitmap=await decode(await response.blob());
   if(!current()){bitmap.close();return}
   await engine.prepare(name,bitmap);
  }
  if(!current())return;
  const c=engine.canvas;
  c.dataset.vibe=name;
  c.style.zIndex=parent===document.body?'2147483600':'-1';
  c.style.opacity='0';c.hidden=false;
  if(c.parentNode!==parent)parent.append(c);
  engine.render(name,performance.now());engine.check();
  if(job.warm){sleepRenderer();return}
  c.style.opacity='1';
  let last=performance.now();
  function tick(now){
   if(!current())return;
   const p=window.AtmosRuntimePolicy||{};
   const fps=Math.min(p.informationMode?5:30,p.effectiveAnimationFps??30);
   if(!document.hidden&&!p.paused&&fps>0&&now-last>=1000/fps-1){
    engine.render(name,now);last=now;
   }
   animation=requestAnimationFrame(tick);
  }
  animation=requestAnimationFrame(tick);
 }
 job.promise=queue.then(prepare).catch(e=>{if(current())throw e});
 queue=job.promise.catch(()=>{if(current())sleepRenderer()});
 return job.promise;
}
