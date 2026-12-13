window.localWallpaper=async(key,parent,headers)=>{
  const previous=parent.querySelector('iframe[data-local]');
  previous?.remove();
  if(!key?.startsWith('local-'))return;
  const response=await fetch('/api/marketplace/package/'+key,{headers,cache:'no-store'});
  if(!response.ok)throw Error('找不到作品');
  const {html}=await response.json();
  const frame=document.createElement('iframe');
  frame.setAttribute('sandbox','');
  frame.dataset.local=key;
  frame.style.cssText='position:fixed;inset:0;width:100%;height:100%;border:none;pointer-events:none;z-index:'+(parent===document.body?'2147483600':'-1');
  frame.srcdoc=`<meta http-equiv="Content-Security-Policy" content="default-src 'none';style-src 'unsafe-inline';img-src data:;font-src data:;base-uri 'none';form-action 'none'"><style>body{margin:0;overflow:hidden}</style>`+html;
  await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(Error('作品載入逾時')),8000);
    frame.onload=()=>{clearTimeout(timer);resolve()};
    parent.append(frame);
  });
};
