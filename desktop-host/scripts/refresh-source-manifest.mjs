import fs from 'node:fs';
import {execFileSync, spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {once} from 'node:events';

const cwd=fileURLToPath(new URL('../../',import.meta.url));
const git=process.env.ATMOS_GIT || (process.platform==='win32' && fs.existsSync('C:/Program Files/Git/cmd/git.exe')?'C:/Program Files/Git/cmd/git.exe':'git');
const options={cwd,windowsHide:true};
const read=(...args)=>execFileSync(git,args,{...options,encoding:'utf8'});
const name='SOURCE-MANIFEST.json';
const check=process.argv[2]==='--check';
if(process.argv.length!==(check?3:2))throw Error('Usage: refresh-source-manifest.mjs [--check]');
const staged=read('show',':'+name);
const manifest=JSON.parse(staged);
const original=JSON.parse(read('show','HEAD:'+name));
if(!original.source_release_sha256 || manifest.source_release_sha256!==original.source_release_sha256)
  throw Error('MANIFEST_PROVENANCE_CHANGED');
const entries=read('ls-files','--stage','-z').split('\0').filter(Boolean).map(record=>{
  const m=record.match(/^([0-7]+) ([a-f0-9]+) 0\t(.+)$/s);
  if(!m || m[1]==='160000')throw Error('MANIFEST_INVALID_INDEX');
  return {path:m[3],git_blob_sha:m[2]};
}).filter(e=>e.path!==name);

// Consume Git's header, binary body and trailing LF across arbitrary chunk boundaries.
const child=spawn(git,['cat-file','--batch'],{...options,stdio:['pipe','pipe','inherit']});
const closed=once(child,'close');
child.stdin.end(entries.map(e=>e.git_blob_sha+'\n').join(''));
const files=[];
let header='',hash,remaining,size;
for await(const chunk of child.stdout){
  let pos=0;
  while(pos<chunk.length){
    if(!hash){
      const end=chunk.indexOf(10,pos);
      if(end<0){header+=chunk.toString('ascii',pos);break}
      header+=chunk.toString('ascii',pos,end);
      const m=header.match(/^([a-f0-9]+) blob (\d+)$/);
      if(!m || m[1]!==entries[files.length]?.git_blob_sha)throw Error('MANIFEST_BLOB_INVALID');
      header='';
      pos=end+1;
      remaining=size=Number(m[2]);
      hash=createHash('sha256');
    }
    const count=Math.min(remaining,chunk.length-pos);
    hash.update(chunk.subarray(pos,pos+count));
    pos+=count;
    remaining-=count;
    if(pos===chunk.length)break;
    if(chunk[pos++]!==10)throw Error('MANIFEST_BLOB_TRUNCATED');
    const entry=entries[files.length];
    files.push({path:entry.path,bytes:size,sha256:hash.digest('hex'),git_blob_sha:entry.git_blob_sha});
    hash=null;
  }
}
if((await closed)[0]!==0 || hash || header || files.length!==entries.length)throw Error('MANIFEST_BATCH_FAILED');
manifest.files=files;
const output=JSON.stringify(manifest,null,2)+'\n';
if(check){
  if(output!==staged)throw Error('MANIFEST_STALE');
}else{
  const file=new URL('../../SOURCE-MANIFEST.json',import.meta.url);
  const current=fs.readFileSync(file,'utf8').replaceAll('\r\n','\n');
  if(current!==staged && current!==output)throw Error('MANIFEST_UNSTAGED_EDITS');
  fs.writeFileSync(file,output);
}
console.log(JSON.stringify({stagedFilesRecorded:files.length,check}));
