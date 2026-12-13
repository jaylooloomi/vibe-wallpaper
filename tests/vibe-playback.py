from pathlib import Path
from playwright.sync_api import sync_playwright
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
import threading,os,json,sys,time
class Handler(SimpleHTTPRequestHandler):
 def __init__(self,*args,**kwargs):super().__init__(*args,**kwargs)
 def log_message(self,*a):pass
os.chdir(Path(__file__).resolve().parents[1]/'frontend/dist')
server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chromium')
 p=b.new_page(viewport={'width':1100,'height':766})
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto('http://127.0.0.1:%d/marketplace.html'%server.server_port)
 p.wait_for_selector('nav button')
 p.evaluate('''()=>{window.testRoot=document.querySelector("main").shadowRoot;window.showMossmere(null,testRoot)}''')
 keys=[r['id'] for r in json.loads(Path('../../wallpapers/catalog.json').read_text(encoding='utf8')) if r['engine']!='scenery']
 for key in ['moss-pack03','moss-pack07','moss-pack08']*2+[k for k in keys if k not in ['moss-pack03','moss-pack07','moss-pack08']]:
  try:
   result=p.evaluate("""async key=>{const root=testRoot;await showMossmere(null,root);const t=performance.now();await showMossmere(key,root);await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));return [Math.round(performance.now()-t),root.querySelector('canvas[data-vibe]:not([hidden])')?.width||root.querySelector('canvas[data-ready]:not([hidden])')?.dataset.scene||root.querySelector('iframe[data-key]:not([hidden])')?.dataset.key]}""",key)
   print(key,result,flush=True)
   assert result[1]==key or (key in ['moss-pack03','moss-pack07','moss-pack08'] and isinstance(result[1],int) and result[1]>0)
   if key not in ['moss-pack03','moss-pack07','moss-pack08']:
    print('resume',key,p.evaluate("""async key=>{const root=testRoot;await showMossmere(null,root);const t=performance.now();await showMossmere(key,root);await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));return Math.round(performance.now()-t)}""",key))
  except Exception as e:raise RuntimeError(key) from e
 assert not errors,errors
 b.close()
