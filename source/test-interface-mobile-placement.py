from pathlib import Path
from playwright.sync_api import sync_playwright
from urllib.parse import urlparse,unquote
import mimetypes,json
R=Path(__file__).resolve().parents[1];checks=[];errors=[]
def serve(route):
 u=urlparse(route.request.url)
 if u.netloc!='upb.local':route.fulfill(status=200,content_type='text/css',body='');return
 f=(R/unquote(u.path).lstrip('/')).resolve()
 if not f.is_relative_to(R) or not f.is_file():raise ValueError(str(f))
 route.fulfill(status=200,body=f.read_bytes(),content_type=mimetypes.guess_type(str(f))[0] or 'application/octet-stream')
def check(name,ok):
 checks.append({'test':name,'pass':bool(ok)});print(('PASS ' if ok else 'FAIL ')+name,flush=True)
 assert ok,name
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=False,args=['--no-sandbox','--disable-gpu-sandbox','--ignore-gpu-blocklist','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':430,'height':932},is_mobile=True,has_touch=True,device_scale_factor=1)
 p.route('**/*',serve);p.on('pageerror',lambda e:errors.append(str(e)));p.emulate_media(reduced_motion='reduce')
 p.set_content((R/'index.html').read_text().replace('<head>','<head><base href="http://upb.local/">'),wait_until='domcontentloaded')
 p.wait_for_function('window.UPB_READY||window.UPB_ERROR',timeout=90000)
 check('Final mobile layout starts with actual WebGL',p.evaluate('!!window.UPB_READY&&!window.UPB_ERROR'))
 p.evaluate('UPB_APP.renderer.dpr=.6;UPB_APP.renderer.resize();UPB_APP.openSources("plan");')
 p.locator('#showPlanButton').tap();p.locator('#closeSources').tap();p.wait_for_timeout(200);p.evaluate('UPB_APP.renderer.render()')
 for w in [430,360]:
  p.set_viewport_size({'width':w,'height':932});p.wait_for_timeout(150);p.evaluate('UPB_APP.renderer.render()')
  check(f'{w}px hide control clears compass and viewport edges',p.evaluate('''()=>{const a=document.getElementById('hidePlanButton').getBoundingClientRect(),b=document.querySelector('.compass').getBoundingClientRect();return a.left>=0&&a.right<=innerWidth&&(a.right<=b.left||a.left>=b.right||a.bottom<=b.top||a.top>=b.bottom);}'''))
 p.set_viewport_size({'width':430,'height':932});p.wait_for_timeout(100);p.evaluate('UPB_APP.renderer.render()')
 p.screenshot(path=str(R/'source/interface-screenshots/mobile-plan-visible.png'))
 p.locator('#hidePlanButton').tap();p.evaluate('UPB_APP.renderer.render()')
 check('Final mobile hide control works by touch',p.evaluate('!UPB_APP.renderer.state.plan&&document.getElementById("hidePlanButton").hidden&&!document.getElementById("planOverlay").checked'))
 check('Final mobile render has no JavaScript or WebGL errors',not errors and p.evaluate('UPB_APP.renderer.gl.getError()===0'))
 b.close()
(R/'source/interface-mobile-placement-tests.json').write_text(json.dumps({'method':'Actual Chromium/WebGL2 via SwiftShader, emulated touch, final CSS placement check','tests':checks,'errors':errors},indent=2))
print('COMPLETE',len(checks),'placement checks',flush=True)
