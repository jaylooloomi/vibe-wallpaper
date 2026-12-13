window.readWallpaper=async files=>{
  if(files.length===1&&files[0].name.endsWith('.vibe')){
    if(files[0].size>2097152)throw Error('2 MiB');
    const data=JSON.parse(await files[0].text());
    if(data.manifest?.schemaVersion!==2||typeof data.js!=='string'||typeof data.html!=='string')throw Error('Invalid .vibe');
    return data;
  }
  if(!files.length||files.length>100||files.reduce((n,f)=>n+f.size,0)>1400000)throw Error('作品上限 100 個檔案、1.4 MB');
  const entries=new Map(files.map(f=>[f.webkitRelativePath?.split('/').slice(1).join('/')||f.name,f]));
  const manifest=entries.get('wallpaper.json');
  const meta=manifest?JSON.parse(await manifest.text()):{};
  if(meta.schemaVersion===2){
    const html=await entries.get('index.html')?.text();
    if(!html||meta.entry!=='index.html'||!meta.name)throw Error('Invalid wallpaper.json');
    const js=await entries.get('main.js')?.text()||'';
    const dataURL=file=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(file)});
    const css=await entries.get('style.css')?.text();
    if(css&&/<\/style/i.test(css))throw Error('Invalid CSS');
    let content=css?'<style>'+css+'</style>'+html:html;
    for(const [path,file] of entries){
      if(/^assets\/[\w.-]+\.(png|jpg|jpeg|webp)$/i.test(path)&&content.includes(path))content=content.replace(path,await dataURL(file));
    }
    const preview=entries.has('preview.png')?await dataURL(entries.get('preview.png')):'';
    return {manifest:meta,name:meta.name,js,html:content,preview};
  }
  const entry=entries.get(meta.entry|| (files.length===1?files[0].name:'index.html'));
  if(!entry||!/\.html?$/i.test(entry.name))throw Error('找不到 HTML 入口');
  const html=await entry.text();
  const doc=new DOMParser().parseFromString(html,'text/html');
  if(doc.querySelector('script,iframe,object,embed,base,meta[http-equiv],form,svg,video,audio')||[...doc.querySelectorAll('*')].some(el=>[...el.attributes].some(a=>/^on|srcset/i.test(a.name))))throw Error('目前限靜態 HTML 與 CSS 動畫，不支援腳本或嵌入內容');
  for(const link of doc.querySelectorAll('link')){
    const file=entries.get(link.getAttribute('href')?.replace(/^\.\//,''));
    if(link.rel!=='stylesheet'||!file)throw Error('需使用套件內的樣式表');
    const style=doc.createElement('style');
    style.textContent=await file.text();
    link.replaceWith(style);
  }
  for(const img of doc.images){
    const src=img.getAttribute('src')||'';
    if(/^data:image\/(png|jpeg|webp|gif);base64,/i.test(src))continue;
    const file=entries.get(src.replace(/^\.\//,''));
    if(!file||!/^image\/(png|jpeg|webp|gif)$/.test(file.type))throw Error('需使用套件內的圖片');
    img.src=await new Promise((ok,no)=>{const reader=new FileReader();reader.onload=()=>ok(reader.result);reader.onerror=no;reader.readAsDataURL(file)});
  }
  if(/<\/style/i.test([...doc.querySelectorAll('style')].map(s=>s.textContent).join('')))throw Error('樣式內容無效');
  return {name:meta.name||doc.title||entry.name,html:doc.documentElement.outerHTML};
};
