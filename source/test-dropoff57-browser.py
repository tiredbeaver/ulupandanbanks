"""Integration tests with the actual renderer; no renderer stub. Run under Xvfb."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from urllib.parse import urlparse,unquote
import json,mimetypes,os
ROOT=Path(__file__).resolve().parents[1]; OUT=ROOT/'source/dropoff57-screenshots'; OUT.mkdir(exist_ok=True)
tests=[];errors=[];missing=[]
def check(name,ok):
 tests.append({'test':name,'pass':bool(ok)});print(('PASS ' if ok else 'FAIL ')+name,flush=True)
 (ROOT/'source/dropoff57-browser-tests.json').write_text(json.dumps({'method':'Actual Chromium/WebGL2 via SwiftShader under Xvfb; local package assets; external font requests blocked. Reduced render pixel ratio for testing.','tests':tests,'errors':errors,'missing':missing},indent=2))
 assert ok,name

def serve(route):
 u=urlparse(route.request.url)
 if u.netloc!='upb.local':route.fulfill(status=200,content_type='text/css',body='');return
 f=(ROOT/unquote(u.path).lstrip('/')).resolve()
 if not f.is_relative_to(ROOT) or not f.is_file():missing.append(str(f));route.fulfill(status=404,body='missing');return
 data=f.read_bytes()
 if f.name=='engine.js':data=data.decode().replace('this.dpr=Math.min(devicePixelRatio||1,1.5)','this.dpr=.85').replace('mode:0,shadows:true','mode:0,shadows:false').encode()
 route.fulfill(status=200,body=data,content_type=mimetypes.guess_type(str(f))[0] or 'application/octet-stream')

with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=False,args=['--no-sandbox','--disable-gpu-sandbox','--ignore-gpu-blocklist','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':1600,'height':1080});p.route('**/*',serve);p.on('pageerror',lambda e:errors.append(str(e)));p.emulate_media(reduced_motion='reduce');p.set_default_timeout(60000)
 p.set_content((ROOT/'index.html').read_text().replace('<head>','<head><base href="http://upb.local/">'),wait_until='domcontentloaded');p.wait_for_function('window.UPB_READY||window.UPB_ERROR',timeout=120000)
 check('Viewer starts with the genuine WebGL2 renderer',p.evaluate('!!window.UPB_READY&&!window.UPB_ERROR&&UPB_APP.renderer.gl instanceof WebGL2RenderingContext'))
 check('Surrounding projects are still hidden by default',p.evaluate('!UPB_APP.renderer.state.surroundings') and not p.locator('#surroundings').is_checked())
 check('Sidebar ordering is unchanged',p.locator('.sidebar').evaluate('(e)=>e.innerHTML.indexOf("surroundingsTitle")<e.innerHTML.indexOf("<h2>Viewpoints</h2>")'))
 check('The live drop-off has the reduced dimensions',p.evaluate('Math.abs(UPB.Dropoff57.radii[0]-15.84)<1e-9&&Math.abs(UPB.Dropoff57.radii[1]-11.84)<1e-9'))
 check('The live approach joins the spine at 90 degrees',p.evaluate('Math.abs(UPB_APP.model.scene.dropoff57Audit.junctionAngleDegrees-90)<1e-9'))
 check('No old infrastructure labels have reappeared',p.locator('.model-label').evaluate_all(r'(es)=>es.every(e=>!/VIADUCT|COMMONWEALTH AVENUE WEST|GHIM MOH|ULU PANDAN CANAL|Roof garden \/ MSCP/i.test(e.textContent))'))
 # Camera and display settings are changed only in this test, not in the packaged website.
 p.evaluate('''()=>{const r=UPB_APP.renderer;r.cam={target:[25,0,27],az:2.63,polar:.20,distance:155,ortho:true};document.getElementById('viewName').textContent='57C drop-off · reduced pad';document.getElementById('viewSub').textContent='ORTHOGRAPHIC';r.state.shadows=true;r.shadowDirty=true;r.render();}''')
 p.locator('#viewport').screenshot(path=str(OUT/'dropoff57-overview.png'),timeout=60000)
 p.evaluate('''()=>{const r=UPB_APP.renderer;r.cam={target:[24,0,28],az:0,polar:.001,distance:128,ortho:true};document.getElementById('viewName').textContent='57C drop-off · perpendicular approach';document.getElementById('viewSub').textContent='PLAN';r.state.shadows=false;r.render();}''')
 p.locator('#viewport').screenshot(path=str(OUT/'dropoff57-plan.png'),timeout=60000)
 # Sample actual on-screen model rays, not just data dimensions.
 hits=p.evaluate('''()=>{const a=UPB_APP,r=a.renderer,d=UPB.Dropoff57;const out=[];r.render();for(let f=.15;f<.95;f+=.12){const x=d.junction[0]+f*(d.end[0]-d.junction[0]),z=d.junction[1]+f*(d.end[1]-d.junction[1]);const q=r.project([x,.135,z]);const h=a.unitMode.at(q.x,q.y);out.push(!!h&&h.category===9&&h.block===0);}return out;}''')
 check('Screen rays reach both new approach and pad',all(hits))
 p.locator('[data-view="roadSpine"]').click();p.wait_for_timeout(300)
 check('The three-development road-link preset still works',p.locator('#surroundings').is_checked() and p.locator('#viewName').inner_text()=='Vista–Banks road link')
 p.locator('[data-view="canalNetwork"]').click();p.wait_for_timeout(300)
 check('The full canal and paired paths remain intact',p.evaluate('UPB.Canal.data.waterWidth===30&&UPB_APP.model.scene.canalAudit.segments.every(s=>s.walkingPaths===2&&s.cyclingLanes===2)'))
 p.locator('#unitModeButton').click()
 pt=p.evaluate('''()=>{const a=UPB_APP,m=a.model,r=a.renderer,u=a.unitMode,w=m.data.pairs.find(p=>p.block==='58C'&&p.units.includes(315)),c=m.W(w.center),n=w.outward;r.cam={target:[c[0],m.F(23)+1.5,c[1]],distance:45,az:Math.atan2(n[0],n[1]),polar:1.55,ortho:false};r.render();for(const w of m.scene.windowAudit.filter(w=>w.block==='58C'&&w.unit===315&&w.level===23)){const p=r.project([w.position[0]+w.normal[0]*.08,w.position[1],w.position[2]+w.normal[1]*.08]);if(!p.visible)continue;const h=u.at(p.x,p.y);if(u.valid(h)&&u.describe(h).unit===315)return {x:p.x,y:p.y};}return null;}''')
 check('Banks unit 315 is still selectable',bool(pt))
 box=p.locator('#modelCanvas').bounding_box();p.mouse.move(box['x']+pt['x'],box['y']+pt['y']);p.wait_for_function('!UPB_APP.unitMode.hoverFrame&&!document.getElementById("unitHover").hidden')
 check('Hover retains unit numbers','#315' in p.locator('#unitHover').inner_text())
 p.mouse.click(box['x']+pt['x'],box['y']+pt['y'])
 check('Clicking the facade enters Unit Perspective Mode',p.evaluate('UPB_APP.unitMode.phase==="view"&&UPB_APP.unitMode.spot.unit===315'))
 cam=p.evaluate('structuredClone(UPB_APP.renderer.fp)');p.locator('#unitHUDToggle').click(force=True)
 check('The minimisable HUD keeps the camera fixed',p.locator('#unitHUDDetails').is_hidden() and p.evaluate('UPB_APP.renderer.fp')==cam)
 p.locator('#unitHUDToggle').click(force=True);p.locator('#unitExit').click()
 check('Return to estate exits perspective mode',p.evaluate('UPB_APP.unitMode.phase==="off"&&UPB_APP.renderer.fp===null'))
 p.locator('#resetButton').click();p.wait_for_timeout(200)
 check('Reset preserves the initial hidden-context default',p.evaluate('!UPB_APP.renderer.state.surroundings'))
 check('Green landscaping is retained',p.evaluate('UPB_DATA.groundFinish.banksColor==="#8c9761"&&UPB_DATA.groundFinish.banksMaterial===4'))
 check('Olive logo and Lato styling remain',p.locator('.brand-logo').evaluate('(e)=>e.complete&&e.naturalWidth>0') and 'Lato' in p.locator('body').evaluate('(e)=>getComputedStyle(e).fontFamily'))
 check('No pending WebGL errors',p.evaluate('UPB_APP.renderer.gl.getError()')==0)
 check('No uncaught JavaScript errors or missing local files',not errors and not missing)
 b.close();print('COMPLETE',len(tests),'browser checks',flush=True)
