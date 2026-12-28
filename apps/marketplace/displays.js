  const displayPath='/api/host/displays', layoutPath='/api/host/layout';
  const sameIds=(a,b)=>a.length===b.length&&a.every((id,i)=>id===b[i]);
  function routeTo(mode,id){
    delete headers['X-Atmos-Target'];
    delete headers['X-Atmos-Scope'];
    if(mode!=='single'){
      headers['X-Atmos-Target']=id;
      headers['X-Atmos-Scope']=mode==='independent'?id:'shared';
    }
  }
  async function updateLayout(settings,mode,targets){
    const old=settings.layout;
    if(old.mode===mode&&sameIds(old.targets,targets))return;
    const result=await request(layoutPath,{method:'POST',headers:{...headers,'Content-Type':'application/json'},
      body:JSON.stringify({schemaVersion:1,expectedRevision:settings.revision,requestId:'layout.'+crypto.randomUUID(),
        layout:{mode,targets,askOnApply:old.askOnApply}})});
    const saved=result.settings?.layout;
    if(saved?.mode!==mode||!sameIds(saved.targets,targets))throw Error('LAYOUT_CONFLICT');
    return result.settings;
  }
  function chooseDisplay(list,initial,selected,restoreMode){
    return new Promise(resolve=>{
      const panel=document.createElement('dialog');
      panel.id='displayPicker';
      panel.setAttribute('aria-labelledby','displayTitle');
      panel.innerHTML='<div class="pickerTitle"><h2 id="displayTitle"></h2><button class="dismiss">×</button></div><div class="modes"></div><div class="map"><div class="screens"></div></div><p role="status"></p><label><input type="checkbox"> <span></span></label><div class="actions"><button></button><button></button></div>';
      const find=s=>panel.querySelector(s);
      find('h2').textContent=t(restoreMode?'還原原始桌布':'選擇螢幕');
      find('.dismiss').setAttribute('aria-label',t('關閉'));
      find('.dismiss').onclick=()=>panel.close();
      find('span').textContent=t('記住選擇');
      find('label').hidden=restoreMode;
      const [cancel,ok]=panel.querySelectorAll('.actions button');
      cancel.textContent=t('取消');
      ok.textContent=t(restoreMode?'還原':'套用');
      const modes=restoreMode?{all:'全部',one:'指定螢幕'}:list.length===1?{single:'指定螢幕'}:{single:'指定螢幕',independent:'各自獨立',duplicate:'同步顯示',span:'跨螢幕延伸'};
      let mode=restoreMode?'all':initial,id=selected,answer=null;
      function button(parent,title,active,onClick){
        const b=document.createElement('button');
        b.textContent=title;b.setAttribute('aria-pressed',String(active));b.onclick=onClick;
        find(parent).append(b);return b;
      }
      const minX=Math.min(...list.map(d=>d.bounds.x)),minY=Math.min(...list.map(d=>d.bounds.y));
      const width=Math.max(...list.map(d=>d.bounds.x+d.bounds.width))-minX;
      const height=Math.max(...list.map(d=>d.bounds.y+d.bounds.height))-minY;
      function render(){
        find('.modes').replaceChildren();find('.screens').replaceChildren();
        const group=['all','duplicate','span'].includes(mode);
        for(const [key,label] of Object.entries(modes)){
          const option=button('.modes',t(label),mode===key,()=>{mode=key;render();find('.modes [aria-pressed=true]').focus()});
          option.dataset.mode=key;
          const icon=document.createElement('i');
          icon.setAttribute('aria-hidden','true');
          option.prepend(icon);
        }
        const scale=Math.min(100/width,100/height*0.44);
        for(const d of list){
          const b=button('.screens',String(d.number),group||id===d.id,()=>{
            id=d.id;render();find('.screens [aria-pressed=true]')?.focus();
          });
          const r=d.bounds;
          b.disabled=group;
          b.title=d.name+' · '+r.width+' × '+r.height;
          b.setAttribute('aria-label',d.number+' · '+(d.primary?t('主螢幕')+' · ':'')+b.title);
          if(!restoreMode&&!art.hidden&&art.src&&(group||id===d.id)){
            const image=document.createElement('img');
            image.src=art.src;image.alt='';image.draggable=false;
            b.prepend(image);
          }
          Object.assign(b.style,{left:(50+(r.x-minX-width/2)*scale)+'%',top:(50+(r.y-minY-height/2)*scale/0.44)+'%',
            width:r.width*scale+'%',height:r.height*scale/0.44+'%'});
        }
        const current=list.find(d=>d.id===id);
        find('p').textContent=group?t('所有螢幕')+' · '+list.length:
          (current.primary?t('主螢幕')+' · ':'')+current.name+' · '+current.bounds.width+' × '+current.bounds.height;
      }
      panel.onclose=()=>{panel.remove();resolve(answer)};
      cancel.onclick=()=>panel.close();
      ok.onclick=()=>{answer={mode,id,remember:find('input').checked};panel.close()};
      root.append(panel);render();panel.showModal();
    });
  }
  async function displayChoice(restoring=false,forcePicker=false){
    const [config,state]=await Promise.all([request(layoutPath),request(displayPath)]);
    if(!config.available||!state.available)throw Error('HOST_UNAVAILABLE');
    const layout=config.settings.layout,placement=state.settings.placement;
    const list=state.displays.filter(d=>d.selectable!==false);
    const ids=list.map(d=>d.id);
    const single=placement.target==='primary'?list.find(d=>d.primary)?.id:placement.target;
    const active=layout.mode==='single'?[single]:layout.targets;
    const selected=[headers['X-Atmos-Target'],...active,ids[0]].find(x=>ids.includes(x));
    const key='vibe.displayChoice';
    if(restoring){
      const attached=list.filter(d=>active.includes(d.id));
      if(attached.length>1&&layout.mode!=='span'){
        const choice=await chooseDisplay(attached,layout.mode,selected,true);
        if(!choice)return false;
        if(choice.mode==='one'){
          const remaining=active.filter(x=>x!==choice.id);
          await updateLayout(config.settings,layout.mode,remaining);
          routeTo(layout.mode,remaining[0]);localStorage.removeItem(key);return true;
        }
      }
      await setPlacement(false);return true;
    }
    if(!ids.length)throw Error('DISPLAY_OFFLINE');
    if(!forcePicker&&ids.length===1&&active.includes(ids[0])){
      if(layout.askOnApply&&!confirm(t('確認套用到目前的螢幕配置？')))return false;
      routeTo(layout.mode,ids[0]);return {};
    }
    let cached;
    try{cached=JSON.parse(localStorage.getItem(key))}catch{}
    const reuse=!layout.askOnApply&&cached?.mode===layout.mode&&ids.includes(cached.id)&&
      sameIds(ids,cached.ids||[])&&sameIds(active,cached.active||[]);
    let choice;
    if(forcePicker&&ids.length===1&&active.includes(ids[0])&&list[0].primary&&state.displays.length===1){
      choice=await chooseDisplay(list,'single',ids[0],false);
    }else if(ids.length===1){
      if(state.displays.length!==1||!list[0].primary)throw Error('DISPLAY_OFFLINE');
      if(!confirm(t('原螢幕已離線。切換到單螢幕模式並套用到目前的主螢幕？')))return false;
      choice={mode:'single',id:ids[0]};
    }else{
      choice=reuse&&!forcePicker?cached:await chooseDisplay(list,layout.mode,selected,false);
    }
    if(!choice)return false;
    const {mode,id}=choice;
    const targets=mode==='single'?[]:mode==='independent'&&layout.mode===mode?
      [...new Set([...active,id])]:[...ids];
    const latest=await request(displayPath);
    if(!latest.available||(ids.length===1&&(latest.displays.length!==1||!latest.displays[0].primary))||
       latest.settings.revision!==state.settings.revision||
       !sameIds(ids,latest.displays.filter(d=>d.selectable!==false).map(d=>d.id)))throw Error('REVISION_CONFLICT');
    const changed=await updateLayout(config.settings,mode,targets);
    routeTo(mode,id);
    return {target:mode==='single'?id:undefined,revision:state.settings.revision,
      async undo(){
        if(!changed)return;
        await updateLayout(changed,layout.mode,layout.targets);
        routeTo(layout.mode,selected);
      },
      finish(){
      if(choice.remember)localStorage.setItem(key,JSON.stringify({...choice,ids,active:mode==='single'?[id]:targets}));
      else localStorage.removeItem(key);
    }};
  }
