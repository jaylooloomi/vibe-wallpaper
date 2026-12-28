  const previews=new Map();
  const versions=new Map();
  function addLocal(entry){
    const id=entry.manifest?.id;
    if(id){
      const previous=versions.get(id);
      if(previous&&String(previous.manifest.version).localeCompare(String(entry.manifest.version),'en',{numeric:true})>0)return;
      versions.set(id,entry);
      if(previous){
        const index=items.findIndex(row=>row[0]===previous.key);
        if(index>=0)items[index]=[entry.key,entry.name,'clear'];
        previews.delete(previous.key);
      }
    }
    if(typeof entry.preview==='string'&&entry.preview.startsWith('data:image/png;base64,'))previews.set(entry.key,entry.preview);
    if(!items.some(row=>row[0]===entry.key))items.push([entry.key,entry.name,'clear']);
    installed.add(entry.key);
  }
  const installed=new Set();
  const needsInstall=()=>items[current][3]==='pack'&&!installed.has(items[current][0]);
  function refreshAction(){
    q('#applyLabel').textContent=t(needsInstall()?'安裝':'套用');
  }
  const scenery=items.filter(row=>row[3]==='scenery').map(row=>row[0]);
  const group=k=>k.startsWith('local-')?'全部':scenery.includes(k)?'氛圍風景':'3D 場景';
  const drawer=q('#drawer'),search=q('#search');
  const recent=JSON.parse(localStorage.getItem('recent')||'[]');
  let series='全部', current=0, playing=false, list=[],filter='全部';
  const tabs=['全部','3D 場景','氛圍風景'];
  const categories=['冒險','生活','奇幻','自然','城市','星空'];
  const tags=new Map(categories.map(name=>[name,new Set(items.filter(row=>row[4]?.includes(name)).map(row=>row[0]))]));
  let hiddenKeys=new Set(['moss-petals','moss-garden','moss-orrery','moss-lilies','moss-ivorybell','moss-miststair']);
  const allIndices=()=>items.map((_,i)=>i);
  const visible=i=>!hiddenKeys.has(items[i][0]);
  const indices=()=>allIndices().filter(visible);
  function rebuildGallery(){
    strip(series);
    if(!list.length)strip('全部');
    for(const el of [apply,q('aside')])el.hidden=!list.length;
    if(list.length)select(list.includes(current)?current:list[0]);
    else{
      stopPreview();play.hidden=art.hidden=true;
      window.localWallpaper(null,root,headers);
      q('h1').textContent=t('所有桌布已隱藏');msg.textContent='';
    }
    if(!drawer.hidden)results();
  }
  let updating=false;
  async function toggleVisibility(id,hidden){
    if(updating||apply.disabled)return;
    updating=true;
    const error=q('#visibilityError');
    error.textContent='';
    try{
      const data=await request('/api/marketplace/visibility',{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify({id,hidden})});
      if(!Array.isArray(data.hidden))throw Error();
      hiddenKeys=new Set(data.hidden);
      rebuildGallery();
    }catch{error.textContent=t('無法儲存顯示設定');error.scrollIntoView({block:'nearest'})}
    finally{updating=false}
  }
  function matches(i,f){
    const [k]=items[i];
    return (f==='已安裝'&&installed.has(k))||f==='全部'||group(k)===f||tags.get(f)?.has(k)||(f==='最近使用'&&recent.includes(k));
  }
  function button(text,fn){
    const b=document.createElement('button');b.textContent=text;b.onclick=fn;return b;
  }
  function card(i,details){
    const key=items[i][0],title=titleOf(i);
    const b=button('',()=>{drawer.hidden=true;select(i)});
    b.title=title;b.setAttribute('aria-label',title);
    b.setAttribute('aria-pressed',i===current);
    if(previews.has(key)){const img=new Image();img.alt=title;img.src=previews.get(key);b.append(img)}else if(!key.startsWith('local-')){
      const image=new Image();image.alt=title;image.loading='lazy';image.decoding='async';image.src='assets/'+key+(scenery.includes(key)?(["forestlake", "city", "future", "coast", "alpine", "desert", "warmlake"].includes(key)?'.png':'-small.webp'):'.webp');b.append(image);
    }
    if(details||(key.startsWith('local-')&&!previews.has(key)))b.append(document.createTextNode(title));
    if(details&&items[i][3]==='pack'&&!installed.has(key)){
      const badge=document.createElement('small');
      badge.textContent=t('安裝');
      badge.className='packBadge';b.append(badge);
    }
    if(!details)return b;
    const show=visible(i);
    const tile=document.createElement('div');
    tile.className='libraryTile';
    const eye=button('',()=>toggleVisibility(key,show));
    eye.className='visibilityToggle';
    eye.title=t(show?'隱藏':'顯示')+' '+title;
    eye.setAttribute('aria-label',eye.title);
    eye.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M2 12Q12 -3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3"/>'+(show?'':'<path d="M3 3L21 21"/>')+'</svg>';
    if(!show){b.onclick=eye.onclick;b.setAttribute('aria-label',eye.title)}
    tile.append(b,eye);
    return tile;
  }
  function searchText(i){
    const [key,name]=items[i];
    const names=key.startsWith('local-')?[name]:scenes[key]??words.get(name)??[name];
    return [...names,...items[i]].join(' ').normalize('NFKC').toLowerCase();
  }
  function results(){
    const query=search.value.trim().normalize('NFKC').toLowerCase();
    const ids=allIndices().filter(i=>(filter==="已隱藏"?!visible(i):visible(i)&&matches(i,filter))&&searchText(i).includes(query));
    if(filter==='最近使用')ids.sort((a,b)=>recent.indexOf(items[a][0])-recent.indexOf(items[b][0]));
    q('#results').replaceChildren(...ids.map(i=>card(i,true)));
    if(!ids.length)q('#results').textContent=t('尚無符合的桌布');
    for(const b of q('#filters').children)b.setAttribute('aria-pressed',b.dataset.filter===filter);
  }
  function openDrawer(f='全部'){
    stopPreview();filter=indices().length?f:"已隱藏";search.value='';drawer.hidden=false;results();search.focus();
  }
  const rail=q('nav');
  const backPage=q('#backPage'),nextPage=q('#nextPage');
  function pageEdges(){
    backPage.hidden=rail.scrollLeft<=1;
    nextPage.hidden=rail.scrollWidth-rail.clientWidth-rail.scrollLeft<=1;
  }
  function pageBy(direction){
    const stride=rail.children[1]?.offsetLeft-rail.firstElementChild?.offsetLeft;
    if(!stride)return;
    const count=Math.max(1,Math.floor(rail.clientWidth/stride));
    rail.scrollBy({left:direction*count*stride,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  }
  backPage.onclick=()=>pageBy(-1);
  nextPage.onclick=()=>pageBy(1);
  rail.onscroll=pageEdges;
  function revealSelection(){
    const selected=rail.querySelector('[aria-pressed=true]');
    if(!selected)return;
    pageEdges();
    const bounds=rail.getBoundingClientRect(),tile=selected.getBoundingClientRect();
    // The page buttons overlay the scrollport. Leave room for the gold outline.
    if(tile.left<bounds.left+backPage.offsetWidth+1 || tile.right>bounds.right-nextPage.offsetWidth-1){
      rail.scrollBy({left:(tile.left+tile.right-bounds.left-bounds.right)/2,behavior:"instant"});
      pageEdges();
    }
  }
  new ResizeObserver(()=>{pageEdges();revealSelection()}).observe(rail);
  window.addEventListener("resize",revealSelection);
  let drag=null;
  rail.ondragstart=e=>e.preventDefault();
  rail.onpointerdown=e=>{
    if(e.pointerType==='touch'||!e.isPrimary||e.button!==0)return;
    drag={id:e.pointerId,x:e.clientX,left:rail.scrollLeft};
  };
  rail.onpointermove=e=>{
    if(drag?.id!==e.pointerId||!(e.buttons&1))return;
    const dx=e.clientX-drag.x;
    if(!rail.hasPointerCapture(e.pointerId)){
      if(Math.abs(dx)<5)return;
      // Capturing on the rail keeps the release click off the thumbnail.
      rail.setPointerCapture(e.pointerId);
      rail.classList.add('dragging');
    }
    rail.scrollLeft=drag.left-dx;
  };
  function endDrag(e){
    if(drag?.id!==e.pointerId)return;
    drag=null;
    rail.classList.remove('dragging');
  }
  rail.onpointerup=rail.onpointercancel=rail.onlostpointercapture=endDrag;
  function strip(f){
    series=f;
    list=indices().filter(i=>matches(i,f));
    q('nav').replaceChildren(...list.map(i=>card(i,false)));
    requestAnimationFrame(pageEdges);
    q('#tabs').replaceChildren(...tabs.map(tab=>{
      const count=indices().filter(i=>matches(i,tab)).length;
      const b=button(t(tab)+(count?'  '+count:''),()=>{
        if(!count)return openDrawer(tab);
        strip(tab);select(list.includes(current)?current:list[0]);
      });
      b.setAttribute('aria-pressed',tab===f);return b;
    }));
  }
  const play=q('#play');
  const status=q('#previewStatus'),notice=status.querySelector('span'),elapsed=status.querySelector('time');
  let generation=0,loading=false,failed=false,startedAt=0,clock;
  function renderPreviewStatus(){
    const seconds=loading?Math.floor((performance.now()-startedAt)/1000):0;
    const label=failed?'無法載入場景，請重試或確認 WebGL 2 支援':
      seconds>=10?'仍在載入，可隨時停止或切換桌布':'正在準備 3D 場景，首次載入可能較久';
    status.hidden=!loading&&!failed;
    status.classList.toggle('busy',loading);
    const text=status.hidden?'':t(label);
    if(notice.textContent!==text)notice.textContent=text;
    elapsed.textContent=loading?seconds+' s':'';
    const action=t(loading?'停止載入':playing?'停止預覽':failed?'重試 3D':'▷ 播放 3D');
    if(play.textContent!==action)play.textContent=action;
  }
  function stopPreview(error=false){
    generation++;
    clearInterval(clock);
    loading=playing=false;
    failed=error;
    window.showMossmere(null,root);
    renderPreviewStatus();
  }
  play.onclick=()=>{
    if(playing)return stopPreview();
    const ticket=++generation,key=items[current][0];
    failed=false;
    loading=playing=true;
    startedAt=performance.now();
    renderPreviewStatus();
    clock=setInterval(renderPreviewStatus,1000);
    requestAnimationFrame(()=>requestAnimationFrame(async()=>{
      if(ticket!==generation)return;
      try{
        await window.showMossmere(key,root);
        if(ticket!==generation)return;
        clearInterval(clock);
        loading=false;
        renderPreviewStatus();
      }catch{
        if(ticket===generation)stopPreview(true);
      }
    }));
  };
  function select(i){
    if(apply.disabled||!visible(i))return;
    current=i;refreshAction();
    const key=items[i][0],title=titleOf(i);
    if(!list.includes(i))strip(group(key));
    art.hidden=key.startsWith('local-');
    if(!art.hidden)art.src='assets/'+key+(scenery.includes(key)?'.png':'.webp');
    q('h1').textContent=title;
    msg.textContent='';
    stopPreview();
    play.hidden=group(key)!=='3D 場景';
    if(!play.hidden&&!document.hidden)window.prepareMossmere(key,root);
    window.localWallpaper(key,root,headers).catch(e=>msg.textContent=e.message);
    Array.from(q('nav').children).forEach((b,j)=>{
      b.setAttribute('aria-pressed',list[j]===i);
    });
    revealSelection();
  }
  q('#menu').onclick=()=>openDrawer();
  q('#close').onclick=()=>{drawer.hidden=true;q('#menu').focus()};
  search.oninput=results;
  for(const t of [...tabs,'已安裝','最近使用','已隱藏',...categories]){const b=button(t,()=>{filter=t;results()});b.dataset.filter=t;q('#filters').append(b)}
  q('nav').onwheel=e=>{if(e.deltaY){e.preventDefault();q('nav').scrollLeft+=e.deltaY}};
  for(const type of ['file','folder']){
    const input=q('#'+type);
    q('#pick-'+type).onclick=()=>input.click();
    input.onchange=async()=>{
      try{
        const payload=await window.readWallpaper([...input.files]);
        const entry=await request('/api/marketplace/import',{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify(payload)});
        addLocal({...entry,manifest:payload.manifest,preview:payload.preview});
        if(!items.some(row=>row[0]===entry.key))throw Error('A newer version is installed');
        drawer.hidden=true;strip('全部');select(items.findIndex(row=>row[0]===entry.key));
      }catch(e){q('#hint').textContent=e.message}finally{input.value=''}
    };
  }
  function step(n){if(list.length)select(list[(list.indexOf(current)+n+list.length)%list.length])}
  /* LOCALE */
  translate();
