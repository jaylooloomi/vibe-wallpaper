import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {wallpaperWorld} from './wallpaper.mjs';

// Run only the reviewed bundle's deterministic CPU builders. Textures,
// lighting, animation, materials and WebGL stay in the live renderer.
export function bakeScene(raw){
 if(createHash('sha256').update(raw).digest('hex')!=='6e7c715fe8e3ae35e857377301cc48db1d31e835505e6a73eec60eaf2c3f3004')
  throw Error('Review Mossmere scene compiler before changing the bundle');
 const source=wallpaperWorld(raw);
 const program=source.slice(0,source.indexOf('function lfe('))
  .replace('function KZ(t){','function KZ(t){return null;')
  .replace('let N=T.map(D=>D.mesh());','out.sites=_;let N=T.map(D=>D.mesh());')+`
  const map=IU(Fo.seed),rng=he(map.seed+"valley"),group=new we;
  const skip=3950*3+86000*3+map.lines.reduce((sum,line)=>sum+line.length*180,0);
  for(let i=0;i<skip;i++)rng();
  wae(map,{spot:(...args)=>out.spots.push(args)},()=>{out.calls++;return rng()},group);
  out.seed=map.seed;
  out.meshes=[...group.children,bae(map,null)];
 })();`;
 const scene={spots:[],calls:0};
 const window={sceneKey:'whalesong',addEventListener(){}};
 const document={createElement:()=>({style:{}}),querySelector:()=>({}),addEventListener(){}};
 new Function('window','document','out','matchMedia','location','self',program)(
  window,document,scene,()=>({matches:false}),{hash:''},window);
 const blocks=[];
 let offset=0;
 function attribute({array,itemSize}){
  if(![Float32Array,Uint16Array,Uint32Array].includes(array.constructor))throw Error('Unexpected attribute');
  const descriptor=[array.constructor.name,offset,array.length,itemSize];
  const padding=(-array.byteLength)&3;
  blocks.push(Buffer.from(array.buffer,array.byteOffset,array.byteLength),Buffer.alloc(padding));
  offset+=array.byteLength+padding;
  return descriptor;
 }
 scene.meshes=scene.meshes.map(({geometry:g})=>({
  parameters:g.parameters,index:attribute(g.index),
  attrs:Object.entries(g.attributes).map(([name,a])=>[name,attribute(a)])
 }));
 const header=Buffer.from(JSON.stringify(scene));
 const size=Buffer.alloc(4);
 size.writeUInt32LE(header.length);
 const packed=gzipSync(Buffer.concat([size,header,Buffer.alloc((-header.length)&3),...blocks]),{level:3});
 if(packed.length>16*1024*1024)throw Error('Scene exceeds native asset limit');
 return packed;
}

export function attachScene(source){
 const edits=[
  ['async function lfe(){Do=new Db',`async function lfe(){
    const bytes=await sceneLoad;
    if(bytes)try{
     const data=decodeScene(bytes);
     if(data.seed===Fo.seed)compiled=data;
    }catch{ /* Use the original generators when decoding fails. */ }
    Do=new Db`],
  ['function wae(t,e,o,s){',`function wae(t,e,o,s){
   if(compiled){
    const {calls,spots,sites,meshes}=compiled;
    for(let k=0;k<calls;k++)o();
    for(const args of spots)e.spot(...args);
    const canopy=new il(t.seed);
    const trees=[new te().mesh(),new te().mesh(),new te().mesh(),canopy.mesh()];
    const children=[trees[0],new te().mesh(null,false),...trees.slice(1)];
    children.forEach((m,k)=>m.geometry=meshes[k]);
    s.add(...children);
    return treeSites(trees,sites);
   }`],
  ['N[2],N[3]);function $(D){','N[2],N[3]);return treeSites(N,_)}function treeSites(N,_){function $(D){'],
  ['function bae(t,e){','function bae(t,e){if(compiled)return groundMesh(compiled.meshes[5],e);'],
  ['let i=new Ur(e);','return groundMesh(o,e)}function groundMesh(o,e){let i=new Ur(e);'],
  ['function RU(t){',`let compiled;
   function decodeScene(bytes){
    const size=new DataView(bytes).getUint32(0,true),offset=4+((size+3)&~3);
    const data=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,4,size)));
    function attr([type,start,count,width]){
     const ArrayType={Float32Array,Uint16Array,Uint32Array}[type];
     return new no(new ArrayType(bytes,offset+start,count),width);
    }
    data.meshes=data.meshes.map(({parameters,index,attrs})=>{
     const g=parameters?new zt(1,1):new $e;
     if(parameters)g.parameters=parameters;
     g.setIndex(attr(index));
     for(const [name,a] of attrs)g.setAttribute(name,attr(a));
     return g;
    });
    return data;
   }
   function RU(t){`]
 ];
 for(const [from,to] of edits){
  if(source.split(from).length!==2)throw Error('Review baked scene adapter: '+from);
  source=source.replace(from,()=>to);
 }
 return source;
}
