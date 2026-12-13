import {WebGLRenderer,Texture} from 'three';
import {street} from '../../implementation-p4_2_5/src/marketplace/night.js';
import {landscape} from '../../implementation-p4_2_5/src/marketplace/live.js';

window.createVibeRenderer=()=>{
 const renderer=new WebGLRenderer({antialias:true,powerPreference:'low-power'});
 const canvas=renderer.domElement;
 canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
 const scenes=new Map();
 function release(entry){
  entry.scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});
  entry.tex.dispose();entry.tex.image.close();
 }
 async function prepare(name,bitmap){
  const tex=new Texture(bitmap);
  tex.flipY=false;
  tex.needsUpdate=true;
  const item=name==='night-store'?street(tex):landscape(tex,name==='moon');
  item.tex=tex;
  try{
   renderer.initTexture(tex);
   await renderer.compileAsync(item.scene,item.camera);
   scenes.set(name,item);
  }catch(e){release(item);throw e}
 }
 function render(name,t){
  const {scene,camera,time}=scenes.get(name);
  const width=Math.min(1920,canvas.clientWidth||innerWidth);
  const height=Math.max(1,Math.round((canvas.clientHeight||innerHeight)*width/(canvas.clientWidth||innerWidth)));
  if(canvas.width!==width||canvas.height!==height)renderer.setSize(width,height,false);
  if(camera.aspect!==width/height){
   camera.aspect=width/height;
   camera.zoom=Math.max(1,camera.aspect/(16/9));
   camera.updateProjectionMatrix();
  }
  time.value=t*.001;
  renderer.render(scene,camera);
  if(!renderer.info.render.calls||renderer.getContext().isContextLost())throw Error('WebGL unavailable');
 }
 return {canvas,prepare,has:name=>scenes.has(name),render,
  check(){
   if(renderer.getContext().getError()||renderer.info.programs.some(p=>p.diagnostics?.runnable===false))throw Error('Shader failed');
  },
  dispose(){
   scenes.forEach(release);scenes.clear();
   renderer.dispose();renderer.forceContextLoss();canvas.remove();
  }
 };
};
