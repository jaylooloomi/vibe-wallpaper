/* Only the bundled Marketplace preview runs in this worker. The desktop
   retains its sandbox and Web Audio support. */
function runPreview({data}) {
 const {canvas,scene,width,height,dpr}=data;
 const parent={postMessage:message=>self.postMessage(message)};
 let innerWidth=width,innerHeight=height,devicePixelRatio=dpr;
 const matchMedia=()=>({matches:false});
 const placeholder={style:{},remove(){},appendChild(){}};
 const classes=new Set();
 const document={
  hidden:false,body:{classList:{
   add:key=>classes.add(key),remove:key=>classes.delete(key),contains:key=>classes.has(key),
   toggle(key,on=!classes.has(key)){if(on)classes.add(key);else classes.delete(key);return on}
  }},
  createElement(tag){
   if(tag!=='canvas')throw Error('Unexpected DOM dependency: '+tag);
   return new OffscreenCanvas(300,150);
  },
  createElementNS(){return canvas},
  querySelector(){return placeholder},
  getElementById(){return placeholder},
  addEventListener(){}
 };
 canvas.style={};canvas.setAttribute=()=>{};
 self.sceneKey=scene;
 let fps=30,last=-Infinity,scheduled;
 const callbacks=[];
 function pump(now){
  scheduled=null;
  if(!fps||!callbacks.length)return;
  if(now-last<1000/fps-1){scheduled=self.requestAnimationFrame(pump);return}
  last=now;
  for(const next of callbacks.splice(0))next(now);
 }
 function requestAnimationFrame(fn){
  callbacks.push(fn);
  if(fps&&scheduled==null)scheduled=self.requestAnimationFrame(pump);
 }
 let deliver;
 const sceneLoad=data.packed?new Promise(resolve=>{deliver=resolve}):null;
 self.onmessage=({data})=>{
  if('sceneBytes' in data){deliver?.(data.sceneBytes);deliver=null;return}
  if(data.resize){
   innerWidth=data.width;innerHeight=data.height;devicePixelRatio=data.dpr;
   self.dispatchEvent(new Event('resize'));
  }
  if(Number.isFinite(data.sceneFps)){
   fps=Math.max(0,Math.min(30,data.sceneFps));
   if(fps&&callbacks.length&&scheduled==null)scheduled=self.requestAnimationFrame(pump);
  }
 };
 launch(self,parent,document,matchMedia,requestAnimationFrame,()=>[innerWidth,innerHeight,devicePixelRatio],sceneLoad);
}
if(typeof document==='undefined')self.onmessage=runPreview;
else {
 launch(window,parent,document,matchMedia,requestAnimationFrame,()=>[innerWidth,innerHeight,devicePixelRatio]);
}

function launch(window,parent,document,matchMedia,requestAnimationFrame,size,sceneLoad=null){
 let [innerWidth,innerHeight,devicePixelRatio]=size();
 window.addEventListener('resize',()=>{[innerWidth,innerHeight,devicePixelRatio]=size()});
 /* WORLD */
}
