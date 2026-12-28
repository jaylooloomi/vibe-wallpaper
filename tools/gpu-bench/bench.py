"""Isolated Chromium Marketplace benchmark. No release or merge side effects."""
import argparse
import functools
import json
import os
import re
import subprocess
import sys
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright
from build import VERSIONS, digest

SOFTWARE = re.compile('swiftshader|llvmpipe|softpipe|software|warp|basic render|virtualbox|vmware', re.I)


def hardware(renderer, adapters):
    if SOFTWARE.search(renderer) or not re.search('direct3d|d3d11|d3d12',renderer,re.I):
        return False
    return any(a['id'].lower() in renderer.lower() and a['driver'] and
               re.search({'10DE':'nvidia','8086':'intel','1002':'amd|radeon','17CB':'qualcomm|adreno'}[a['vendor']],renderer,re.I)
               for a in adapters)


def adapters():
    command = r"""
    [Console]::OutputEncoding=[Text.UTF8Encoding]::new($false)
    Get-CimInstance Win32_VideoController | ForEach-Object {
      if ($_.Status -eq 'OK' -and $_.PNPDeviceID -match '^PCI\\VEN_(10DE|1002|8086|17CB)&DEV_([A-F0-9]{4})'){
         [pscustomobject]@{name=$_.Name; vendor=$Matches[1].ToUpper(); id=('0x0000'+$Matches[2]); driver=$_.DriverVersion}
      }
    } | ConvertTo-Json -Compress
    """
    raw = subprocess.check_output(['powershell.exe','-NoProfile','-Command',command], encoding='utf-8')
    items = json.loads(raw or '[]')
    return items if isinstance(items,list) else [items]


class Server(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


# Disable only speculative selection warming. The real user action, worker,
# renderer acknowledgement and UI state changes still run in the app.
INIT = """
Object.defineProperty(window,'prepareMossmere',{get:()=>()=>{},set(){}});
window.samples=[];
window.Worker=class extends Worker {
 constructor(...args){
  super(...args);
  this.addEventListener('message',({data})=>{
   if(data.bench)window.samples.push(data.bench);
  });
 }
};
"""
OBSERVE = """
()=>{
 const root=document.querySelector('main').shadowRoot;
 const play=root.querySelector('#play');
 window.result={};
 play.addEventListener('click',()=>{
   const start=performance.now();
   result.start=start;
   const observer=new MutationObserver(()=>{
    const c=root.querySelector('canvas[data-scene=whalesong][data-ready=true]');
    if(c&&!c.hidden&&c.checkVisibility()&&c.offsetWidth&&c.offsetHeight&&play.innerText.includes('停止預覽')){
      result.ready=performance.now()-start;
      result.size=[c.width,c.height];
      observer.disconnect();
      requestAnimationFrame(()=>requestAnimationFrame(()=>result.paint=performance.now()-start));
    }else if(play.innerText.includes('重試'))result.failed=true;
   });
   observer.observe(root,{subtree:true,childList:true,attributes:true,characterData:true});
 },{capture:true,once:true});
}
"""


def trial(pw, root, name, dest, smoke, profile=False):
    manifest=json.loads((root/(name+'.json')).read_text())
    folder=root/name
    if manifest['commit']!=VERSIONS[name] or any(digest(folder/k)!=h for k,h in manifest['files'].items()):
        raise ValueError('Wrong or modified build '+name)
    handler=functools.partial(Server,directory=str(folder))
    with ThreadingHTTPServer(('127.0.0.1',0),handler) as http:
        threading.Thread(target=http.serve_forever,daemon=True).start()
        try:
            options={'headless':False,'channel':'msedge'}
            if smoke:
                options={'headless':True,'executable_path':os.environ.get('CHROME','/usr/bin/chromium'),
                         'args':['--enable-unsafe-swiftshader']}
            with pw.chromium.launch(**options) as browser:
                gpu=browser.new_browser_cdp_session().send('SystemInfo.getInfo')['gpu']
                renderer=gpu['auxAttributes']['glRenderer']
                if not smoke and SOFTWARE.search(renderer):
                    raise RuntimeError('Software renderer: '+renderer)
                page=browser.new_page(viewport={'width':1440,'height':900},device_scale_factor=1,locale='zh-TW')
                page.add_init_script(INIT)
                if profile:
                    from profile_scene import patch
                    page.route('**/vibe-*.js',patch)
                page.goto(f'http://127.0.0.1:{http.server_port}/marketplace.html')
                page.get_by_role('button',name='3D 場景').first.click()
                page.get_by_role('button',name='拉拉與飛行城').first.click()
                page.evaluate(OBSERVE)
                if page.workers or page.evaluate('document.hidden'):
                    raise RuntimeError('Unexpected prewarm or hidden window before click')
                page.locator('#play').click()
                page.wait_for_function('result.paint||result.failed',timeout=65000)
                if page.evaluate('!!result.failed'):
                    raise RuntimeError('Preview failed')
                page.screenshot(path=str(dest))
                row=page.evaluate("""()=>({...result,capture:performance.now()-result.start,
                    binary:performance.getEntriesByType('resource').filter(r=>r.name.endsWith('.bin'))
                    .map(r=>[r.startTime-result.start,r.duration,r.transferSize])})""")
                if row['size']!=[1440,900] or any(b[0]<0 for b in row['binary']):
                    raise RuntimeError('Invalid canvas or warm binary')
                if name=='binary' and not any(b[2]>0 for b in row['binary']):
                    raise RuntimeError('Missing cold binary transfer')
                if profile:
                    from profile_scene import collect
                    row['profile']=collect(page,dest)
                return dict(row,version=name,renderer=renderer,browser=browser.version,commit=VERSIONS[name])
        finally:
            http.shutdown()


def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('builds',type=Path)
    ap.add_argument('out',type=Path)
    ap.add_argument('--smoke',action='store_true')
    ap.add_argument('--rounds',type=int,default=3)
    ap.add_argument('--profile-only',action='store_true')
    args=ap.parse_args()
    if not args.smoke and sys.platform!='win32':
        ap.error('Acceptance requires Windows with a physical GPU')
    if args.rounds<1 or (not args.smoke and args.rounds<3):
        ap.error('Acceptance requires at least three rounds')
    cards=[] if args.smoke else adapters()
    if not cards and not args.smoke:
        raise RuntimeError('No supported physical PCI GPU')
    args.out.mkdir(parents=True,exist_ok=False)
    rows=[]
    with sync_playwright() as pw:
        names=list(VERSIONS)
        for i in range(0 if args.profile_only else args.rounds):
            for name in names[::1 if i%2==0 else -1]:
                row=trial(pw,args.builds,name,args.out/f'{name}-{i}.png',args.smoke)
                print(name,round(row['paint']),row['renderer'],flush=True)
                if not args.smoke and not hardware(row['renderer'],cards):
                    raise RuntimeError('Physical adapter mismatch')
                rows.append(row)
                (args.out/'times.json').write_text(json.dumps(rows,indent=2))
        from profile_scene import report
        profiles={}
        for name in names:
            print("Diagnostic:",name,flush=True)
            profiles[name]=trial(pw,args.builds,name,args.out/f'{name}-profile.png',args.smoke,True)
            (args.out/'profiles.json').write_text(json.dumps(profiles,indent=2))
        result=report(args.out,rows,profiles,cards,args.smoke or args.profile_only)
        from onepage import render
        render(args.out,result,profiles)
        if not args.smoke and not args.profile_only and not any(
                r['eligibleForReview'] for k,r in result['results'].items() if k!='main'):
            raise SystemExit('No candidate passed. Review summary.json.')


if __name__=='__main__':
    main()
