import fs from 'node:fs';
const keys=JSON.parse(fs.readFileSync('src/mossmere/moments.json')).map(m=>m.key).filter(k=>k.startsWith('moss-'));
if(new Set(keys).size!==keys.length||keys.some(k=>!/^moss-[a-z0-9]+$/.test(k)))throw Error('Invalid moment IDs');
fs.writeFileSync('src/mossmere/keys.mjs','export const momentKeys='+JSON.stringify(keys)+';\n');
fs.writeFileSync('../desktop-host/src/moment_keys.rs','&'+JSON.stringify(keys)+'\n');
fs.writeFileSync('../desktop-host/src/moment_art.rs','&[\n'+keys.map(k=>'    ("'+k+'", "'+k+'.png", include_bytes!("../../implementation-p4_2_5/src/gallery/'+k+'.png")),').join('\n')+'\n]\n');
