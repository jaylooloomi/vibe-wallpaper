"""Separate diagnostic runs: synchronous readback here never counts as a speed trial."""
import base64
import json
import statistics
from PIL import Image, ImageChops, ImageStat

PROBE = """
const stamps={worker:performance.timeOrigin+performance.now()};
function stamp(key){stamps[key]=performance.timeOrigin+performance.now()}
let snapshots=[];
function capture(world){
 if(snapshots.length>=2)return;
 const gl=world.renderer.getContext(), w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
 const image=new Uint8ClampedArray(w*h*4);
 const phase=snapshots.length?'next':'first';
 stamp(phase+'Issued');
 gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(image.buffer));
 stamp(phase+'Read');
 if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('WebGL readback failed');
 const info=gl.getExtension('WEBGL_debug_renderer_info');
 snapshots.push({phase,image,w,h,shadow:!!(world.sun.castShadow&&world.sun.shadow.map),
   renderer:info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):'unknown'});
 if(snapshots.length===2)for(const shot of snapshots){
   const {image,...meta}=shot;
   const surface=new OffscreenCanvas(shot.w,shot.h);
   surface.getContext('2d').putImageData(new ImageData(image,shot.w,shot.h),0,0);
   surface.convertToBlob().then(blob=>self.postMessage({bench:{...meta,stamps,
      png:new FileReaderSync().readAsDataURL(blob)}}));
 }
}
"""


def patch(route):
    response=route.fetch()
    source=response.body().decode()
    if 'function runPreview({data})' not in source:
        return route.fulfill(response=response)
    edits={
        'Do=new Db':'stamp("build");Do=new Db',
        'let t=Ul?.room':'stamp("built");let t=Ul?.room',
        'Do.frame(.01,0)':'stamp("draw");Do.frame(.01,0);capture(Do)',
        'Do.frame(l,window.sceneKey==="panorama"?1:wn.speed)':
        'Do.frame(l,window.sceneKey==="panorama"?1:wn.speed),capture(Do)',
        't.render(b,y);let S=h.uniforms':
        't.render(b,y);if(!snapshots.length){stamp("mainPass");stamps.triangles=t.info.render.triangles}let S=h.uniforms',
    }
    if 'const bytes=await sceneLoad;' in source:
        edits['if(data.seed===Fo.seed)compiled=data;']='if(data.seed===Fo.seed){compiled=data;stamps.cacheApplied=true}'
    for key,value in edits.items():
        if source.count(key)!=1:
            raise ValueError('Review diagnostic hook '+key)
        source=source.replace(key,value)
    route.fulfill(response=response,body=PROBE+source)


def collect(page,dest):
    page.wait_for_function('samples.length===2',timeout=65000)
    start=page.evaluate('performance.timeOrigin+result.start')
    samples=page.evaluate('samples')
    output={}
    for sample in samples:
        phase=sample['phase']
        png=base64.b64decode(sample.pop('png').split(',')[1])
        path=dest.with_name(dest.stem+'-'+phase+'.png')
        path.write_bytes(png)
        with Image.open(path) as img:
            pixels=img.convert('RGB').transpose(Image.Transpose.FLIP_TOP_BOTTOM)
        if pixels.size!=(1440,900) or max(ImageStat.Stat(pixels).stddev)<5:
            raise ValueError('Invalid diagnostic framebuffer')
        pixels.save(path)
        t=sample.pop('stamps')
        output[phase]=sample
    output['ms']={
        'launch':t['build']-start,'geometry':t['built']-t['build'],
        'setup':t['draw']-t['built'],'mainSubmission':t['mainPass']-t['draw'],
        'postSubmission':t['firstIssued']-t['mainPass'],
        'firstWaitAndRead':t['firstRead']-t['firstIssued'],
        'firstComplete':t['firstRead']-start,'secondComplete':t['nextRead']-start,
    }
    output['cacheApplied']=t.get('cacheApplied',False)
    output['triangles']=t['triangles']
    return output


def difference(ref,candidate):
    with Image.open(ref) as a, Image.open(candidate) as b:
        if a.size!=b.size:
            raise ValueError('Frame size mismatch')
        delta=ImageChops.difference(a.convert('RGB'),b.convert('RGB'))
    r,g,b=delta.split()
    changed=ImageChops.lighter(ImageChops.lighter(r,g),b)
    return {'pixels':delta.width*delta.height-changed.histogram()[0],
            'maxChannelDelta':changed.getextrema()[1]}


def report(out,rows,profiles,cards,diagnostic):
    from bench import hardware
    results={}
    all_runs=rows+list(profiles.values())
    same_device=len({(r['browser'],r['renderer']) for r in all_runs})==1
    for name,row in profiles.items():
        runs=[r for r in rows if r['version']==name]
        samples=[r['paint'] for r in runs]
        diff={k:difference(out/f'main-profile-{k}.png',out/f'{name}-profile-{k}.png')
              for k in ('first','next')}
        profile=row['profile']
        genuine=any(all(hardware(renderer,[card]) for renderer in (
            row['renderer'],profile['first']['renderer'],profile['next']['renderer'])) for card in cards)
        quality=all(d['pixels']==0 for d in diff.values()) and profile['next']['shadow'] and (
            profile['first']['shadow']==profiles['main']['profile']['first']['shadow'])
        cache_ok=name!='binary' or profile.get('cacheApplied',False)
        passed=(not diagnostic and same_device and genuine and quality and len(samples)>=3
                and max(samples)<3000 and profile['first']['shadow'] and cache_ok)
        results[name]=dict(samples=samples,median=statistics.median(samples) if samples else None,
                           diff=diff,cacheOK=cache_ok,hardware=genuine,quality=quality,eligibleForReview=passed,
                           stages=profile['ms'])
    data=dict(diagnosticOnly=diagnostic,adapters=cards,sameDevice=same_device,results=results)
    (out/'summary.json').write_text(json.dumps(data,indent=2))
    print(json.dumps(data,indent=2))
    return data
