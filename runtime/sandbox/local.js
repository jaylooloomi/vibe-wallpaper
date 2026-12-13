(()=>{
 const sdk='__VIBE_SDK__',threePath='__VIBE_THREE__';
 const nonce=document.querySelector('script[nonce]')?.nonce;
 let ticket=0,active,stop;
 function sync(){
  const p=window.AtmosRuntimePolicy||{};
  active?.contentWindow?.postMessage({vibePolicy:{paused:document.hidden||!!p.paused,informationMode:!!p.informationMode,effectiveAnimationFps:p.effectiveAnimationFps}},'*');
 }
 const previous=window.updateScenePolicy;
 window.updateScenePolicy=()=>{previous?.();sync()};
 document.addEventListener('visibilitychange',sync);
 window.localWallpaper=async(key,parent,headers)=>{
  const id=++ticket;
  stop?.();stop=null;active?.remove();active=null;
  if(!key?.startsWith('local-'))return;
  const response=await fetch('/api/marketplace/package/'+key,{headers,cache:'no-store'});
  if(!response.ok)throw Error('找不到作品');
  const {html,manifest,js}=await response.json();
  const scripted=manifest?.schemaVersion===2;
  const three=scripted&&manifest.type==='threejs'?await fetch(threePath).then(r=>{if(!r.ok)throw Error('Three.js unavailable');return r.text()}):'';
  if(ticket!==id)return;
  const frame=document.createElement('iframe');
  frame.setAttribute('sandbox',scripted?'allow-scripts':'');
  frame.setAttribute('allow',"camera 'none'; microphone 'none'; geolocation 'none'; autoplay 'none'");
  frame.referrerPolicy='no-referrer';
  frame.dataset.local=key;
  frame.style.cssText='position:fixed;inset:0;width:100%;height:100%;border:none;pointer-events:none;z-index:'+(parent===document.body?'2147483600':'-1');
  const script=code=>'<script nonce="'+nonce+'">'+code.replace(/<\/script/gi,'<\\/script')+'</script>';
  const policy=scripted?"'nonce-"+nonce+"'":"'none'";
  frame.srcdoc='<meta http-equiv="Content-Security-Policy" content="default-src \'none\';script-src '+policy+';style-src \'unsafe-inline\';img-src data:;font-src data:;base-uri \'none\';form-action \'none\';connect-src \'none\';frame-src \'none\';worker-src \'none\'"><style>body{margin:0;overflow:hidden}</style>'+(scripted?script(sdk+'\n'+three):'')+html+(scripted?script(js):'');
  active=frame;
  await new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>ticket===id?reject(Error('作品載入逾時')):resolve(),8000);
   stop=()=>{clearTimeout(timer);resolve()};
   frame.onload=()=>{clearTimeout(timer);sync();resolve()};
   parent.append(frame);
  });
 };
})();
