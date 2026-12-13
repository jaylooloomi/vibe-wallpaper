(()=>{
 const listeners=new Map();
 const emit=(key,v)=>listeners.get(key)?.forEach(cb=>cb(v));
 let paused=false,rate=30,last=0;
 const api={};
 for(const name of ['Ready','Pause','Resume','Resize','SettingsChanged','Frame']){
  api['on'+name]=fn=>{
   if(!listeners.has(name))listeners.set(name,new Set());
   listeners.get(name).add(fn);
   return ()=>listeners.get(name).delete(fn);
  };
 }
 window.Vibe=Object.freeze(api);
 const resize=()=>emit('Resize',{width:innerWidth,height:innerHeight});
 addEventListener('resize',resize);
 function policy(p){
  const stop=!!p.paused||document.hidden||p.effectiveAnimationFps===0;
  rate=Math.max(1,Math.min(30,p.informationMode?5:p.effectiveAnimationFps??30));
  document.documentElement.style.setProperty('--vibe-play',stop?'paused':'running');
  if(stop!==paused){paused=stop;emit(paused?'Pause':'Resume')}
  emit('SettingsChanged',{paused,fps:rate,muted:true});
 }
 let current={};
 addEventListener('message',e=>{
  if(e.source===parent&&e.data?.vibePolicy)policy(current=e.data.vibePolicy);
 });
 addEventListener('visibilitychange',()=>policy(current));
 addEventListener('load',()=>{
  emit('Ready');resize();policy(current);
  function tick(now){
   if(!paused&&now-last>=1000/rate-1){last=now;emit('Frame',now)}
   requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
 });
})();