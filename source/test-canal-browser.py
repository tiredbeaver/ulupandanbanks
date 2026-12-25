"""Real Chromium/WebGL2 checks. Run DISPLAY=:99 python source/test-canal-browser.py under Xvfb.
Test-only reduced pixel density and disabled shadows keep software rendering tractable.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
from urllib.parse import urlparse,unquote
import json,mimetypes,base64
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'source/canal-screenshots';OUT.mkdir(exist_ok=True)
checks=[];errors=[];missing=[]
def check(name,ok):
 checks.append({'test':name,'pass':bool(ok)});print(('PASS ' if ok else 'FAIL ')+name,flush=True)
 (ROOT/'source/canal-browser-tests.json').write_text(json.dumps({'method':'Actual Chromium/WebGL 2, SwiftShader under Xvfb; reduced pixel density, shadows disabled in test configuration; external fonts blocked. No renderer stub.','tests':checks,'errors':errors,'missingFiles':missing},indent=2));assert ok,name
def serve(route):
 u=urlparse(route.request.url)
 if u.netloc!='upb.local':route.fulfill(status=200,content_type='text/css',body='');return
 f=(ROOT/unquote(u.path).lstrip('/')).resolve()
 if not f.is_relative_to(ROOT) or not f.is_file():missing.append(str(f));route.fulfill(status=404,body='missing');return
 data=f.read_bytes()
 if f.name=='engine.js':data=data.decode().replace('this.dpr=Math.min(devicePixelRatio||1,1.5)','this.dpr=.25').replace('mode:0,shadows:true','mode:0,shadows:false').encode()
 route.fulfill(status=200,body=data,content_type=mimetypes.guess_type(f)[0] or 'application/octet-stream')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=False,args=['--no-sandbox','--disable-gpu-sandbox','--ignore-gpu-blocklist','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':1280,'height':850});p.route('**/*',serve);p.on('pageerror',lambda e:errors.append(str(e)));p.emulate_media(reduced_motion='reduce');p.set_default_timeout(60000)
 p.set_content((ROOT/'index.html').read_text().replace('<head>','<head><base href="http://upb.local/">'),wait_until='domcontentloaded');p.wait_for_function('window.UPB_READY||window.UPB_ERROR',timeout=120000)
 check('Viewer starts with a real WebGL2 context',p.evaluate('!!UPB_READY&&!window.UPB_ERROR&&!!UPB_APP.renderer.gl'))
 check('Surroundings are still hidden initially',p.evaluate('!UPB_APP.renderer.state.surroundings'))
 check('New inspection preset is present',p.locator('[data-view="westCanal"]').count()==1)
 check('Seven selectable Banks blocks remain',p.locator('.block-button').count()==7)
 check('Corrected opening totals are unchanged',p.evaluate('UPB_APP.stats().fullHeightWindows===5050&&UPB_APP.stats().standardSideWindows===0'))
 p.locator('[data-view="westCanal"]').click();p.wait_for_function('UPB_APP.renderer.state.surroundings')
 check('Inspection preset enables the corrected surroundings',p.evaluate('UPB_APP.renderer.state.surroundings') and p.locator('#viewName').inner_text()=='Corrected western canal')
 check('Runtime audit reports the obsolete water mesh removed',p.evaluate('UPB_APP.model.context.audit.westCanal.oldWaterRemoved===true'))
 check('Dover station midpoint still matches the plaza',p.evaluate('Math.abs(UPB_APP.model.context.audit.stations[0].midpointStation-UPB_APP.model.context.audit.stations[0].plazaStation)<1e-8'))
 check('Removed infrastructure labels have not returned',p.locator('.model-label').evaluate_all('(es)=>es.every(e=>!/VIADUCT|COMMONWEALTH AVENUE WEST|GHIM MOH/i.test(e.textContent))'))
 # Pick the actual rendered mesh from above, with foliage off solely for the surface diagnostic.
 hits=p.evaluate('''()=>{const a=UPB_APP,U=UPB,picker=new U.GeometryPicker(a.model.scene),state={...a.renderer.state,trees:false,amenities:true};return [[-255,-152],[-270,-230]].map(q=>{let h=picker.cast({origin:[q[0],3,q[1]],direction:[0,-1,0]},state,{maxDistance:8});return h?{category:h.category,y:h.point[1],block:h.block}:null})}''')
 check('Old inward water tongue now picks as land',hits[0] is not None and hits[0]['category']==0)
 check('Blue-side location now picks as canal water',hits[1] is not None and hits[1]['category']==11 and abs(hits[1]['y']+1.18)<.001)
 data=p.evaluate('UPB_APP.renderer.canvas.toDataURL("image/png")');(OUT/'west-canal-viewer.png').write_bytes(base64.b64decode(data.split(',')[1]))
 check('Canvas export contains a rendered image',(OUT/'west-canal-viewer.png').stat().st_size>15000)
 check('No WebGL error is pending',p.evaluate('UPB_APP.renderer.gl.getError()')==0)
 p.locator('#resetButton').click();check('Reset returns to hidden-context default',p.evaluate('!UPB_APP.renderer.state.surroundings'))
 check('No missing local files or JavaScript exceptions',not missing and not errors)
 b.close();print('COMPLETE',len(checks),'browser checks',flush=True)
