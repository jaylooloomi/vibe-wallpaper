from pathlib import Path
from playwright.sync_api import sync_playwright
import json,os,sys,subprocess,tempfile
os.chdir(Path(__file__).resolve().parents[1]/'implementation-p4_2_5')
tmp=tempfile.TemporaryDirectory()
d=Path(tmp.name)
cli=Path('../packages/wallpaper-cli/target/debug/vibe.exe').resolve()
for kind in ['basic-html','css-animation','canvas-particles','shader','threejs']:
 for cmd in [['create',d/kind,'--template',kind],['validate',d/kind],['screenshot',d/kind],['pack',d/kind]]:
  subprocess.run([cli,*cmd],check=True,stdout=subprocess.PIPE)
display={'id':'display-'+'a'*64,'deviceName':'DISPLAY1','name':'DISPLAY1','primary':True,'bounds':dict(x=0,y=0,width=1920,height=1080),'scalePercent':100,'identityConfidence':'fixture','number':1,'selectable':True}
(d/'displays.json').write_text(json.dumps([display]))
proc=subprocess.Popen(['../desktop-host/target/debug/atmos-wallpaper.exe','--core-http-fixture',str(d/'native'),str(Path('dist').resolve()),str(Path('../prototype-v8.1-frozen').resolve()),str(d/'displays.json'),sys.executable,str(Path('../implementation-p1/src/decode-image.py').resolve())],stdin=subprocess.PIPE,stdout=subprocess.PIPE,creationflags=subprocess.CREATE_NO_WINDOW)
try:
 origin=json.loads(proc.stdout.readline())['origin']
 for name in ['basic-html','css-animation','canvas-particles','shader','threejs']:
  subprocess.run(['../packages/wallpaper-cli/target/debug/vibe.exe','install',str(d/name),'--store',str(d/'native')],check=True,stdout=subprocess.PIPE)
 with sync_playwright() as pw:
  b=pw.chromium.launch(channel='chromium')
  p=b.new_page(viewport={'width':1100,'height':800})
  p.set_default_timeout(10000)
  def wait(f,expr):
   for _ in range(120):
    if f.evaluate('()=>'+expr):return
    p.wait_for_timeout(80)
   raise RuntimeError(expr)
  errors=[]
  p.on('response',lambda r: print('url-error',r.url) if r.status>=400 else None)
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.on('console',lambda m:print(m.text[:140]) if m.type=='error' else None)
  p.goto(origin+'/manager')
  p.wait_for_selector('nav button[title="threejs"]')
  for k in ['basic-html','css-animation','canvas-particles','shader','threejs']:
   p.locator('nav button[title="'+k+'"]').click()
   p.wait_for_selector('iframe[data-local]')
   frame=p.frames[-1]
   wait(frame,"typeof Vibe==='object'&&document.querySelector('canvas')!==null")
   if k in ['threejs','shader','canvas-particles']:
    wait(frame,"document.querySelector('canvas').width>300")
    frame.evaluate('()=>{window.count=0;Vibe.onFrame(()=>count++)}')
    wait(frame,'window.count>1')
    p.evaluate("()=>{window.AtmosRuntimePolicy={paused:true};updateScenePolicy()}")
    p.wait_for_timeout(200)
    n=frame.evaluate('count')
    p.wait_for_timeout(250)
    assert frame.evaluate('count')==n
    p.evaluate("()=>{window.AtmosRuntimePolicy={paused:false};updateScenePolicy()}")
    wait(frame,'window.count>'+str(n))
   p.wait_for_timeout(100)
   print(k,p.frames[-1].evaluate('()=>[typeof Vibe,typeof THREE,document.querySelector("canvas")?.width]'))
  assert p.locator('nav button[title="城市夜景"]').count()==1
  p.evaluate("()=>showMossmere('moss-pack03',document.querySelector('main').shadowRoot)")
  print('renderer',p.locator('[data-vibe]').count(),errors)
  p.locator('#menu').click()
  p.locator('#file').set_input_files(str(d/'shader'/'wallpaper.vibe'))
  p.wait_for_timeout(850)
  assert p.locator('#drawer').is_hidden()
  print('import',p.locator('#drawer').is_hidden(),p.locator('#hint').text_content(),errors)
  p.on('dialog',lambda dialog:dialog.accept())
  p.locator('#apply').click()
  p.wait_for_timeout(1800)
  print('apply',p.locator('main output').first.inner_text())
  wall=b.new_page()
  wall.on('pageerror',lambda e:errors.append(str(e)))
  wall.goto(origin+'/wallpaper')
  wall.wait_for_selector('iframe[data-local]',timeout=13000)
  wall.wait_for_timeout(900)
  assert wall.frames[-1].evaluate('()=>typeof Vibe')=='object'
  print('wall',wall.frames[-1].evaluate('()=>[typeof Vibe,document.querySelector("canvas").width]'))
  first=wall.screenshot()
  wall.wait_for_timeout(400)
  assert first!=wall.screenshot()
  print('desktop route animation',errors)
  assert not errors
  b.close()
finally:
 proc.stdin.close();proc.wait(timeout=10)