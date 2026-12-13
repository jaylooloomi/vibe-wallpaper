import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
const read=path=>fs.readFileSync(new URL('../../'+path,import.meta.url),'utf8');
const rows=JSON.parse(read('wallpapers/catalog.json'));
test('catalog keeps all 40 stable ids and three engine families',()=>{
 assert.equal(new Set(rows.map(r=>r.id)).size,40);
 for(const [engine,n] of Object.entries({scenery:22,three:3,mossmere:15}))assert.equal(rows.filter(r=>r.engine===engine).length,n);
 assert.equal(rows[0].id,'moss-panorama');
 assert.ok(rows.every(r=>r.tags.length));
});
test('bundles have immutable content addresses and textures stay outside scripts',()=>{
 const dir=new URL('../dist/',import.meta.url);
 const names=fs.readdirSync(dir).filter(n=>n.startsWith('vibe-'));
 assert.equal(names.length,7);
 for(const n of names){
  const bytes=fs.readFileSync(new URL(n,dir));
  assert.equal(createHash('sha256').update(bytes).digest('hex'),n.slice(5,69));
  if(n.endsWith('.js'))assert.doesNotMatch(bytes.toString(),/data:image\/png;base64,[A-Za-z0-9+/=]{100000}/);
 }
});
test('v2 templates import as isolated programs, not executable manager HTML',async()=>{
 const window={};
 vm.runInNewContext(read('apps/marketplace/import.js'),{window});
 const schema=JSON.parse(read('packages/wallpaper-schema/wallpaper.schema.json'));
 for(const kind of schema.properties.type.enum){
  const project=['wallpaper.json','index.html','main.js'].map(name=>({name,size:10,text:async()=>read('wallpaper-kit/templates/'+kind+'/'+name)}));
  const data=await window.readWallpaper(project);
  assert.equal(data.manifest.type,kind);
  assert.doesNotMatch(data.html,/<script/i);
  assert.equal(typeof data.js,'string');
 }
 await assert.rejects(window.readWallpaper([{name:'bad.vibe',size:2097153}]),/2 MiB/);
});
