import {buildSync} from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
const root=process.argv[2];
const input=fs.readFileSync(path.join(root,'src/main.js'),'utf8')
.replaceAll("location.href","('https://localhost/?scene='+window.sceneKey)")
.replace("book.mount(ui)","if(!scene||!memory)throw Error('Missing scene')")
.replace('world.soft?78:15','world.soft?100:50')
.replace('world.frame(dt,game.speed)',`world.frame(dt,game.speed)
    if(world.renderer.info.render.calls && !window.shown){
      window.shown=true;parent.postMessage({rendered:window.sceneKey},'*')
    }`)
.replace('console.error(e)',"console.error(e);parent.postMessage({failed:window.sceneKey},'*')");
buildSync({stdin:{contents:input,resolveDir:path.join(root,'src')},bundle:true,minify:true,define:{'import.meta.env.DEV':'false'},loader:{'.css':'empty'},outfile:'src/mossmere/world.js',legalComments:'eof'});

// The upstream minified bundle is pinned. Fail if a rebuild changes adapter anchors.
const file='src/mossmere/world.js';
let world=fs.readFileSync(file,'utf8');
function adapt(token,replacement){
  if(!world.includes(token))throw Error('Mossmere adapter needs review: '+token);
  world=world.replaceAll(token,replacement);
}
adapt('"https://localhost/?scene="+window.sceneKey','"https://localhost/?scene="+(window.sceneKey==="panorama"?"festival":window.sceneKey)');
adapt('var Ul=zl','if(window.sceneKey==="panorama"){mm={...mm,view:null,focus:null,room:null,orbit:null,pace:0};Fo.time=Math.floor(Fo.time)+.46}var Ul=zl');
adapt('Do.frame(l,wn.speed)','window.sceneKey==="panorama"&&(Fo.time=Math.floor(Fo.time)+((Fo.time%1+l/120)%1)),Do.frame(l,window.sceneKey==="panorama"?1:wn.speed)');
adapt('Do.frame(.01,0);let o=', 'window.addEventListener("message",e=>{if(e.source===parent&&typeof e.data?.atmosSceneSound==="boolean")qg.setEnabled(e.data.atmosSceneSound)});Do.frame(.01,0);let o=');
fs.writeFileSync(file,world);
