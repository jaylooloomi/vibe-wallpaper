function galleryStart(items) {
  const host=document.querySelector('main');
  const headers={'X-Atmos-Session':window.atmosBridgeSession};
  const routing=window.atmosBridgeRouting;
  delete window.atmosBridgeSession;
  if(routing){
    headers['X-Atmos-Target']=routing.targetId;
    headers['X-Atmos-Scope']=routing.scopeId;
  }
  let snapshot;
  async function request(path,options={}){
    const response=await fetch(path,{headers,cache:'no-store',signal:AbortSignal.timeout(8000),...options});
    const data=await response.json();
    if(!response.ok)throw Error(data.error?.code||response.status);
    return data;
  }
  /* DISPLAY_PICKER */
  async function setPlacement(enabled,{target,revision:expected}={}){

    const path='/api/host/displays';
    const state=await request(path);
    if(!state.available)throw Error('HOST_UNAVAILABLE');
    const {revision,placement}=state.settings;
    if(expected!==undefined&&revision!==expected)throw Error('REVISION_CONFLICT');
    const changed=placement.enabled!==enabled||(target&&placement.target!==target);
    if(changed){
      const updated=await request(path,{
        method:'POST',headers:{...headers,'Content-Type':'application/json'},
        body:JSON.stringify({schemaVersion:1,expectedRevision:revision,placement:{...placement,enabled,target:target||placement.target}})
      });
      if(updated.settings?.placement.enabled!==enabled||(target&&updated.settings.placement.target!==target))throw Error('HOST_UPDATE_FAILED');
    }
    if(enabled)return;
    for(let i=0;i<24;i++){
      const status=await request(path);
      if(status.settings.placement.enabled)throw Error('HOST_SETTINGS_CONFLICT');
      if(status.runtimeFresh&&status.runtime?.settingsRevision===status.settings.revision&&
         status.runtime.state==='cleared'&&!status.runtime.nativeAttached)return;
      await new Promise(resolve=>setTimeout(resolve,500));
    }
    throw Error('HOST_PENDING');
  }
  async function save(background,effect,pickDisplay){

    const choice=(window.__ATMOS_NATIVE_MANAGER__||routing)?await displayChoice(false,pickDisplay):{};
    if(!choice)return t('已取消');
    snapshot=await request('/api/snapshot');
    const changes={visual:{background,effect,lockScene:true}};
    if(snapshot.desired.assetId)changes.assetId=null;
    const requestId=crypto.randomUUID();
    let reply;
    try{
      reply=await request('/api/commands',{
      method:'POST',headers:{...headers,'Content-Type':'application/json'},
      body:JSON.stringify({schemaVersion:1,type:'settings.update',requestId,expectedRevision:snapshot.revision,changes})
    });
    }catch(error){
      if(error.message==='REVISION_CONFLICT')await choice.undo?.();
      throw error;
    }
    if(!reply.ok||!reply.result?.committed||reply.result.requestId!==requestId)throw Error('儲存結果未確認');
    snapshot=await request('/api/snapshot');
    if(snapshot.desired.visual.background!==background)throw Error('設定已變更，請重新整理');
    if(window.__ATMOS_NATIVE_MANAGER__||routing)await setPlacement(true,choice);
    choice.finish?.();
    recent.splice(0,recent.length,background,...recent.filter(k=>k!==background).slice(0,19));
    localStorage.setItem('recent',JSON.stringify(recent));
    return t('已儲存桌布');
  }
  const root=host.attachShadow({mode:'open'});
  root.innerHTML=`
  <style>
  :host{display:block;isolation:isolate;position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;padding:0;border:0;background:#141415;color:white;font:16px system-ui;overflow:hidden}
  *{box-sizing:border-box}
  section{height:100%;display:flex;flex-direction:column;justify-content:space-between;padding:clamp(16px,2.4vw,42px);background:linear-gradient(#0006,transparent 25%,transparent 48%,#090708f7)}
  #art,canvas{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:-1}
  header,footer,nav{display:flex;align-items:center;gap:1vw}
  header{font:300 31px system-ui;letter-spacing:-1px;text-shadow:0 2px 8px black}
  button{cursor:pointer;background:transparent;color:white;border:0;padding:0;min-width:42px;min-height:44px;font:inherit}
  button:hover{filter:brightness(1.22);color:#ffdc97}
  button:focus-visible{outline:3px solid white}
  svg{width:30px;height:30px;fill:none;stroke:currentColor;stroke-width:1.7;filter:drop-shadow(0 1px 4px #000)}
  #settings{margin-left:auto;display:grid;place-items:center}
  #settings:has(+ :popover-open){color:#ffdc97}
  aside{position:absolute;top:42%;inset-inline:1%;display:flex;justify-content:space-between}
  aside svg{height:48px;width:42px}
  h1{overflow-wrap:anywhere;font:400 clamp(34px,4.6vw,84px) Georgia,"PMingLiU",serif;letter-spacing:.1em;margin:0 0 4vh;text-shadow:0 2px 14px black}
  nav{flex:1;min-width:0;overflow-x:auto;scrollbar-width:thin}nav button{flex:0 0 16%;min-width:86px;border:2px solid #ffffff40;border-radius:10px;overflow:hidden}
  nav button[aria-pressed=true]{border-color:#ffc35e;box-shadow:0 0 0 1px #ffc35e}
  nav img{display:block;width:100%;height:min(6.8vw,16vh);object-fit:cover}
  #apply{display:flex;align-items:center;justify-content:center;gap:9px;width:116px;height:44px;flex:none;margin-left:2vw;border:1px solid #ffda92a8;border-radius:12px;background:#1c1917e6;color:#ffe3ae;font:600 15px/20px system-ui,sans-serif;letter-spacing:.02em;box-shadow:0 3px 12px #0003}
  #apply svg{width:19px;height:19px;stroke-linecap:round;filter:none}
  #apply:hover{background:#483521;color:#fff2d6}
  #apply:active{background:#584126}
  #apply:disabled{opacity:.65}

  output{display:block;text-shadow:0 1px 5px black;margin-bottom:10px}
  @media(max-width:620px){footer{display:grid;gap:16px}#apply{margin:0;justify-self:end}nav{gap:6px}nav img{height:13vw}}
  /* GALLERY_CSS */</style>
  <img id="art" alt=""><canvas></canvas>
  <section><header>Vibe Wallpaper
  <button id="settings" popovertarget="preferences" aria-label="設定"><svg viewBox="0 0 24 24" stroke-linejoin="round" stroke-width="1.5" aria-hidden="true"><path d="M19.73,9.93 22.27,10.37 22.27,13.63 19.73,14.07 18.93,16.00 20.41,18.11 18.11,20.41 16.00,18.93 14.07,19.73 13.63,22.27 10.37,22.27 9.93,19.73 8.00,18.93 5.89,20.41 3.59,18.11 5.07,16.00 4.27,14.07 1.73,13.63 1.73,10.37 4.27,9.93 5.07,8.00 3.59,5.89 5.89,3.59 8.00,5.07 9.93,4.27 10.37,1.73 13.63,1.73 14.07,4.27 16.00,5.07 18.11,3.59 20.41,5.89 18.93,8.00Z"/><circle cx="12" cy="12" r="3.5"/></svg></button>
  <div id="preferences" popover role="group" aria-labelledby="settingsTitle">
    <div class="prefTitle"><strong id="settingsTitle">設定</strong><button aria-label="關閉" id="closeSettings" popovertarget="preferences" popovertargetaction="hide">×</button></div>
    <button id="startup" disabled role="switch" aria-checked="false" aria-describedby="startupStatus"><span id="startupLabel">開機啟動</span></button>
    <small id="startupStatus" role="status"></small>
    <button hidden role="switch" aria-checked="false" id="sceneSound"><span id="soundLabel">3D 桌布音效</span></button>
    <div class="langGroup">
    <span id="languageLabel">語言</span>
    <button lang="zh-TW">繁體中文</button>
    <button lang="zh-CN">简体中文</button>
    <button lang="en">English</button>
    <button lang="ja">日本語</button>
    <button lang="ko">한국어</button>
    </div>
    <button hidden id="chooseDisplays"><svg aria-hidden="true" viewBox="0 0 24 24"><rect x="2" y="4" width="20" height="14" rx="3"/><path d="M12 18v3m-5 0h10"/></svg><span id="displayLabel">選擇螢幕</span></button>
    <button hidden id="resetDisplays">下次重新選擇螢幕</button>
    <button hidden id="restore">還原原始桌布</button>
  </div></header>
  <aside><button aria-label="上一張"><svg viewBox="0 0 32 32"><path d="M22 2 8 16l14 14"/></svg></button><button aria-label="下一張"><svg viewBox="0 0 32 32"><path d="M10 2l14 14-14 14"/></svg></button></aside>
  <div><output></output><div id="previewStatus" hidden><span role="status"></span><time aria-hidden="true"></time></div><div class="caption"><h1></h1><button hidden id="play">▷ 播放 3D</button></div><div id="tabs"></div><footer><button id="menu" aria-label="桌布總覽">⠿</button><div id="rail"><nav></nav><button hidden id="backPage" aria-label="上一頁"><svg viewBox="0 0 24 24"><path d="m15 5-7 7 7 7"/></svg></button><button hidden id="nextPage" aria-label="下一頁"><svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg></button></div><button id="apply"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="4" width="20" height="14" rx="2.5"/><path d="M12 18v3m-5 0h10"/></svg><span id="applyLabel">套用</span></button></footer></div></section>
  <div id="drawer" hidden><header><span id="drawerTitle">桌布庫</span><button id="close" aria-label="關閉">×</button></header>
  <div id="drawerBody"><input id="search" type="search" placeholder="搜尋桌布" aria-label="搜尋桌布"><div id="filters"></div>
  <div id="imports"><button id="pick-file">匯入檔案</button><button id="pick-folder">匯入資料夾</button></div>
  <input hidden id="file" type="file" accept=".html,.htm,.vibe"><input hidden id="folder" type="file" webkitdirectory multiple>
  <p id="hint">支援 HTML、.vibe 和 SDK 資料夾。僅匯入可信任的作品。</p><div id="visibilityError" role="status"></div><div id="results"></div></div></div>`;
  if(window.__ATMOS_NATIVE_MANAGER__){
    const bar=document.createElement('div');
    bar.id='caption';
    bar.innerHTML='<div id="grip"><img src="/assets/vibe-icon.png" alt="" draggable="false">Vibe Wallpaper</div><button aria-label="Minimize" data-action="minimize"><svg viewBox="0 0 16 16"><path d="M2 10h12"/></svg></button><button aria-label="Close" data-action="close"><svg viewBox="0 0 16 16"><path d="m3 3 10 10M3 13 13 3"/></svg></button>';
    host.classList.add('native');
    root.prepend(bar);
    bar.querySelector('#grip').onmousedown=e=>{
      if(e.button===0){e.preventDefault();location.assign('/manager-window?drag')}
    };
    bar.onclick=e=>{
      const action=e.target.closest('button')?.dataset.action;
      if(action)location.assign('/manager-window?'+action);
    };
  }
  const q=s=>root.querySelector(s);
  const art=q('#art'),apply=q('#apply'),msg=q('output');
  /* LIBRARY */
  q('aside button').onclick=()=>step(-1);
  q('aside button:last-child').onclick=()=>step(1);
  document.onkeydown=e=>{
    if(q("#displayPicker"))return;
    if(!drawer.hidden){if(e.key==='Escape')q('#close').click();return}
    if(q('#preferences').matches(':popover-open'))return;
    if(e.key==='ArrowLeft'){e.preventDefault();step(-1)}
    if(e.key==='ArrowRight'){e.preventDefault();step(1)}
  };

  const nativeSettings=!!(window.__ATMOS_NATIVE_MANAGER__||routing);
  const startup=q('#startup'),startupStatus=q('#startupStatus');
  const startupPath='/api/host/startup';
  let startupBusy=false;
  async function syncStartup(enabled){
    if(startupBusy)return;
    if(!nativeSettings){startupStatus.textContent=t('僅適用於 Windows 桌面版');return}
    startupBusy=startup.disabled=true;
    startupStatus.textContent=t('正在確認設定…');
    try{
      const writing=typeof enabled==='boolean';
      const data=await request(startupPath,writing?{
        method:'POST',headers:{...headers,'Content-Type':'application/json'},
        body:JSON.stringify({enabled}),signal:AbortSignal.timeout(20000)
      }:{});
      if(!data.available){startupStatus.textContent=t('僅適用於 Windows 桌面版');return}
      if(typeof data.enabled!=='boolean'||(writing&&data.enabled!==enabled))throw Error('STARTUP_FAILED');
      startup.setAttribute('aria-checked',String(data.enabled));
      startupStatus.textContent=t('登入 Windows 時自動啟動');
      startup.disabled=false;
    }catch{
      startupStatus.textContent=t('無法確認設定，請重新開啟設定');
      startup.disabled=true;
    }finally{startupBusy=false}
  }
  startup.onclick=()=>syncStartup(startup.getAttribute('aria-checked')!=='true');
  const chooseDisplays=q('#chooseDisplays');
  chooseDisplays.onclick=()=>{
    if(apply.disabled||apply.hidden||needsInstall())return;
    preferences.hidePopover();
    applySelection(true);
  };
  const sound=q('#sceneSound');
  const soundPath='/api/host/scene-sound';
  if(window.__ATMOS_NATIVE_MANAGER__||routing){
    request(soundPath).then(v=>{
      if(typeof v.enabled!=='boolean')return;
      sound.setAttribute('aria-checked',String(v.enabled));
      sound.hidden=false;
    }).catch(()=>{});
  }
  sound.onclick=async()=>{
    const enabled=sound.getAttribute('aria-checked')!=='true';
    sound.disabled=true;
    try{
      const saved=await request(soundPath,{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify({enabled})});
      if(saved.enabled!==enabled)throw Error('SCENE_SOUND_FAILED');
      sound.setAttribute('aria-checked',String(enabled));
    }catch(error){msg.textContent=t('儲存未確認')+' · '+error.message}
    finally{sound.disabled=false}
  };
  const resetDisplays=q('#resetDisplays');
  q('#preferences').addEventListener('beforetoggle',event=>{
    if(event.newState!=='open')return;
    syncStartup();
    chooseDisplays.hidden=!nativeSettings||apply.hidden||needsInstall();
    chooseDisplays.disabled=apply.disabled;
    resetDisplays.hidden=!localStorage.getItem('vibe.displayChoice');
  });
  resetDisplays.onclick=()=>{localStorage.removeItem('vibe.displayChoice');preferences.hidePopover()};
  const restore=q('#restore');
  restore.hidden=!window.__ATMOS_NATIVE_MANAGER__&&!routing;
  restore.onclick=async()=>{
    if(apply.disabled)return;
    preferences.hidePopover();
    stopPreview();
    restore.disabled=apply.disabled=true;
    msg.textContent=t('還原中…');
    try{msg.textContent=t(await displayChoice(true)?'已還原原始桌布':'已取消')}
    catch(error){msg.textContent=t('尚未確認還原')+' · '+error.message}
    finally{restore.disabled=apply.disabled=false}
  };
  apply.onclick=()=>applySelection(false);
  async function applySelection(pickDisplay){
    stopPreview();
    apply.disabled=true;
    if(needsInstall()){
      const id=items[current][0];
      msg.textContent=t('安裝中…');
      try{
        const pack=await request('/api/marketplace/install',{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify({id})});
        if(pack.id!==id||pack.version!=='1.0.0')throw Error('PACKAGE_WRITE');
        installed.add(id);refreshAction();strip(series);revealSelection();
        msg.textContent=t('已安裝');
      }catch(e){msg.textContent=e.message}
      finally{apply.disabled=false}
      return;
    }
    msg.textContent=t('儲存中…');
    try{msg.textContent=await save(items[current][0],items[current][2],pickDisplay)}
    catch(error){msg.textContent=error.message==='REVISION_CONFLICT'?t('設定剛有變更，請再按一次套用'):t('儲存未確認')+' · '+error.message}
    finally{apply.disabled=false}
  };
  window.addEventListener('pagehide',()=>stopPreview());
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopPreview()});
  select(current);
  Promise.all([request('/api/snapshot'),request('/api/marketplace').catch(()=>({items:[]}))]).then(([data,catalog])=>{
    for(const key of catalog.installed||[])installed.add(key);
    refreshAction();
    for(const entry of catalog.items)addLocal(entry);
    if(Array.isArray(catalog.hidden))hiddenKeys=new Set(catalog.hidden);
    rebuildGallery();
    if(snapshot || apply.disabled)return;
    snapshot=data;
  }).catch(()=>{msg.textContent=t('無法讀取設定，套用時將重試')});
  const canvas=q('canvas:not([data-vibe])'),ctx=canvas.getContext('2d');
  const particles=Array.from({length:110},()=>[Math.random(),Math.random(),Math.random()+.4]);
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  function draw(){
    const effect=items[current][2];
    const n=scenery.includes(items[current][0])?['firefly','rain','sakura','snow','galaxy','meteor'].indexOf(effect):-1;
    if(!list.length||document.hidden||n<0){ctx.clearRect(0,0,canvas.width,canvas.height);return}
    const width=canvas.clientWidth,height=canvas.clientHeight;
    if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
    ctx.clearRect(0,0,innerWidth,innerHeight);
    if(motion.matches||snapshot?.desired.visual.reduced||snapshot?.runtimePolicy?.paused)return;
    if(items[current][0]==='future'||(effect!=='rain'&&effect!=='snow')){
      window.AtmosParticles.draw(ctx,{width:canvas.width,height:canvas.height,background:items[current][0],effect,intensity:snapshot?.desired?.visual?.intensity??70,elapsedMs:items[current][0]==="city"?Date.now():performance.now()});
      return;
    }
    const t=performance.now()/1000;
    ctx.fillStyle=['#ffdf8599','#d4eaff60','#ffd3e9ce','#ffffffbb','#dcecffaa'][n];
    for(const [a,b,r] of particles){
      const x=a*innerWidth+Math.sin(t*r+a*30)*12;
      const y=((b+t*r*[-.025,.58,.065,.038,-.005][n])%1+1)%1*innerHeight;
      ctx.beginPath();
      ctx.ellipse(x,y,r,n===1?10:r*1.8,t*r*(n===2?1:0)+.16,0,Math.PI*2);
      ctx.fill();
    }
  }
  setInterval(draw,50);
}
