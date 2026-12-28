// Pinned Mossmere 4.5.0. Keep simulation and sound cues, drop hidden HUD and replay saves.
export function wallpaperWorld(source){
 const edits=[
  ['function Xx(t){','const staticPatina=new WeakSet();function Xx(t){'],
  ['r.onBeforeCompile=function(c,f){l.call(this,c,f)',`r.onBeforeCompile=patina;
   if(l===Object.getPrototypeOf(r).onBeforeCompile)staticPatina.add(patina);
   function patina(c,f){l.call(this,c,f)`],
  ['this.renderBufferDirect=function(G,fe,Se,_e,pe,Qe){',`
   let pool,indices,codes;
   this.finishPreviewClip=()=>{
    if(pool)Y.deleteBuffer(pool);
    pool=indices=codes=null;
   };
   function clip(camera,geometry,material,mesh,start,count){
 const p=geometry.attributes.position;
 if(count<1500||!camera.isPerspectiveCamera||!mesh.isMesh||!mesh.frustumCulled||
    mesh.isSkinnedMesh||geometry.morphAttributes.position||material.wireframe||
    material.displacementMap||!material.isMeshLambertMaterial||count%3||
    (Object.hasOwn(material,'onBeforeCompile')&&!staticPatina.has(material.onBeforeCompile))||
    !p?.isBufferAttribute||p.normalized||p.itemSize!==3||!(p.array instanceof Float32Array))return false;
 // Only reject triangles with all three vertices outside the same
 // homogeneous clip plane. Keep the near and far planes and a guard band.
 const m=camera.projectionMatrix.clone().multiply(mesh.modelViewMatrix).elements;
 const pos=p.array,idx=geometry.index?.array,end=start+count;

 if(!indices||indices.length<count)indices=new Uint32Array(count);
 if(!codes||codes.length<p.count)codes=new Uint8Array(p.count);
 for(let i=0,k=0;i<p.count;i++,k+=3){
  const x=pos[k],y=pos[k+1],z=pos[k+2];
  const u=x*m[0]+y*m[4]+z*m[8]+m[12],v=x*m[1]+y*m[5]+z*m[9]+m[13];
  const w=x*m[3]+y*m[7]+z*m[11]+m[15]+.01;
  codes[i]=(u< -w?1:0)|(u>w?2:0)|(v< -w?4:0)|(v>w?8:0);
 }
 let n=0;
 for(let i=start;i<end;i+=3){
  const a=idx?idx[i]:i,b=idx?idx[i+1]:i+1,c=idx?idx[i+2]:i+2;
  if(codes[a]&codes[b]&codes[c])continue;
  indices[n++]=a;indices[n++]=b;indices[n++]=c;
 }
 // Preserve primitive order and skip the upload for mostly visible meshes.
 if(!n)return true;
 if(n>count*.9)return false;
 pool??=Y.createBuffer();
 if(!pool)return false;
 // Three has already bound the VAO. Restore its original element binding
 // even on error so other passes (especially shadow maps) see the full mesh.
 const target=Y.ELEMENT_ARRAY_BUFFER;
 Y.bindBuffer(target,pool);
 try{
  Y.bufferData(target,indices,Y.STREAM_DRAW,0,n);
  Y.drawElements(Y.TRIANGLES,n,Y.UNSIGNED_INT,0);
  v.info.update(n,Y.TRIANGLES,1);
 }finally{Y.bindBuffer(target,idx?j.get(geometry.index).buffer:null)}
 return true;
}

   this.renderBufferDirect=function(G,fe,Se,_e,pe,Qe){`],
  ['else Ts.render(vo,fn)};', 'else if(!v.clipPreview||!clip(G,Se,_e,pe,vo,fn))Ts.render(vo,fn)};'],
  // Keep route order for painting. Search a separate x-sorted index from
  // the insertion point outwards. X distance alone bounds each remaining side.
  ['let T=(C,I)=>{let P=1e3;for(let R of k)for(let L of R){let z=(L[0]-C)**2+(L[1]-I)**2;z<P&&(P=z)}return Math.sqrt(P)}',`const points=k.flat().sort((a,b)=>a[0]-b[0]);
   let T=(x,z)=>{
    let lo=0,hi=points.length,best=1e3;
    while(lo<hi){
     const mid=(lo+hi)>>>1;
     if(points[mid][0]<x)lo=mid+1;else hi=mid;
    }
    for(let direction=-1;direction<=1;direction+=2){
     for(let i=direction<0?lo-1:lo;i>=0&&i<points.length;i+=direction){
      const point=points[i],dx2=(point[0]-x)**2;
      if(dx2>=best)break;
      const distance=dx2+(point[1]-z)**2;
      if(distance<best)best=distance;
     }
    }
    return Math.sqrt(best);
   }`],
  // Submit visible shader variants together before first-use uniform lookups
  // can block on linking. Use the actual render list and target (including HDR).
  ['let Se=x.state.shadowsArray;Tt.render(Se,G,fe)',`let Se=x.state.shadowsArray;
   if(!v.info.render.calls&&v.info.render.frame===1&&v.extensions.has("KHR_parallel_shader_compile")){
    x.setupLights();
    const seen=new Set();
    for(const list of [g.opaque,g.transmissive,g.transparent])for(const item of list){
     if(!seen.has(item.material)){seen.add(item.material);Rs(item.material,G,item.object)}
    }
   }
   Tt.render(Se,G,fe)`],
  // The desktop never opens the Moments dialog or accepts pointer input.
  // Keep the original controller for tours and time lapses.
  ['pm=wn.book=new m9(wn,Ul,fA,SO)', 'pm=wn.book=Ul&&!SO&&!$g?{active:false,playing:false,delta:e=>e,tick(){}}:new m9(wn,Ul,fA,SO)'],
  ['this.controls(o,s),',''],
  ['requestAnimationFrame(()=>requestAnimationFrame(cfe))','requestAnimationFrame(cfe)'],
  // Normal wallpaper snapshots have no interactive HUD. Keep it for time lapses.
  ['ja=new p9(Do,wn);','ja=$g?new p9(Do,wn):null;'],
  ['ja.project(),!Ul','ja?.project(),!Ul'],
  // The software preview spends nearly a million triangles on the first
  // sun shadow pass alone. Defer it for one frame, keeping native resolution.
  // Toggle the light itself so Three refreshes its shadow shader variants.
  ['Do.frame(.01,0);',`
   const bootstrap=Do.soft&&!Do.room&&!Do.below&&Do.sun.castShadow&&
     typeof OffscreenCanvas!=="undefined"&&Do.renderer.domElement instanceof OffscreenCanvas;
   if(bootstrap){
    Do.renderer.clipPreview=true;
    Do.sun.castShadow=false;
   }
   try{Do.frame(.01,0)}finally{
    if(bootstrap){
     Do.renderer.clipPreview=false;
     Do.renderer.finishPreviewClip?.();
     Do.sun.castShadow=true;
     Do.renderer.shadowMap.needsUpdate=true;
     Do.changed=true;
    }
   }
   if(Do.renderer.info.render.calls){
    window.shown=true;
    requestAnimationFrame(()=>parent.postMessage({rendered:window.sceneKey},"*"));
   }`],
  ['ja.update(),ja.watch.tick(l),',''],
  ['pm.tick(),ja.project();','pm.tick();'],
  ['n+=l,(n>5&&wn.speed||d.length)&&(wn.save(),n=0)}wn.save(),','void 0}'],
  ['document.hidden&&wn.save()}),window.addEventListener("pagehide",()=>wn.save()),','void 0}),']
 ];
 for(const [from,to] of edits){
  if(source.split(from).length!==2)throw Error('Review Mossmere adapter: '+from);
  source=source.replace(from,()=>to);
 }
 return source;
}

// Build the preview painter from the pinned functions so both paths use
// identical canvas operations, including gradient blending and antialiasing.
export function parallelTerrain(source,cacheAsset){
 const rng=source.match(/function he\(t\).*?(?=var Q=)/)?.[0];
 const paint=source.match(/function xae\(t,e\).*?(?=function bae\()/)?.[0];
 if(!rng||!paint)throw Error('Review Mossmere terrain painter');
 const url=cacheAsset(`
 const E=Math.PI*2,{cos:Vi,sin:Rn}=Math;
 const document={createElement:()=>new OffscreenCanvas(300,150)};
 ${rng}
 ${paint}
 self.onmessage=({data})=>{
  const image=xae(data,he(data.seed+"valley")).canvas.transferToImageBitmap();
  self.postMessage(image,[image]);
 };`,'js');
 const edits=[
  ['function lfe(){Do=new Db', 'async function lfe(){Do=new Db'],
  ['function cfe(){try{lfe()','async function cfe(){try{await lfe()'],
  ['s=xae(t,o),{canopy:', 's=beginTerrain(t,o),{canopy:'],
  ['const bootstrap=Do.soft','if(terrainReady)await terrainReady;const bootstrap=Do.soft'],
  ['function RU(t){',`var terrainReady;
  function beginTerrain(map,random){
   if(typeof self.document!=="undefined"||typeof Worker==="undefined")return xae(map,random);
   const {seed,lines,slots,outposts}=map;
   let painter,timer;
   try{painter=new Worker("${url}")}catch{return xae(map,random)}
   const result=new Promise(resolve=>{
    timer=setTimeout(()=>resolve(null),5000);
    painter.onmessage=e=>resolve(e.data);
    painter.onerror=e=>{e.preventDefault();resolve(null)};
    painter.postMessage({seed,lines,slots,outposts});
   }).catch(()=>null);
   // Advance past 3950 gradients, 86k flecks and 36 marks per path point.
   const calls=3950*3+86000*3+lines.reduce((sum,line)=>sum+line.length*36*5,0);
   for(let i=0;i<calls;i++)random();
   const canvas=new OffscreenCanvas(3072,3072),spots=[];
   terrainReady=result.then(image=>{
    clearTimeout(timer);painter.terminate();
    const ctx=canvas.getContext("2d");
    ctx.drawImage(image||xae(map,he(seed+"valley")).canvas,0,0);
    image?.close();
    ctx.scale(24,24);ctx.translate(64,64);
    for(const [x,z,r,color,aspect=1] of spots){
     ctx.save();ctx.translate(x,z);ctx.scale(1,aspect);
     const gradient=ctx.createRadialGradient(0,0,0,0,0,r);
     gradient.addColorStop(0,color);gradient.addColorStop(1,"transparent");
     ctx.fillStyle=gradient;ctx.fillRect(-r,-r,r*2,r*2);ctx.restore();
    }
   });
   return {canvas,spot:(...args)=>spots.push(args)};
  }
  function RU(t){`]
 ];
 for(const [from,to] of edits){
  if(source.split(from).length!==2)throw Error('Review terrain adapter: '+from);
  source=source.replace(from,()=>to);
 }
 return source;
}
