"""Real Chromium/WebGL integration smoke checks. Run with DISPLAY set to Xvfb."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from urllib.parse import urlparse, unquote
import json,mimetypes
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'source/grass-trim-screenshots';OUT.mkdir(exist_ok=True)
tests=[];errors=[];missing=[]
def check(name,ok):
 tests.append({'test':name,'pass':bool(ok)});print(('PASS ' if ok else 'FAIL ')+name,flush=True)
 (ROOT/'source/grass-trim-browser-tests.json').write_text(json.dumps({'method':'Actual Chromium/WebGL2 using SwiftShader under Xvfb; reduced test pixel density; external fonts blocked. No renderer stub.','tests':tests,'errors':errors,'missing':missing},indent=2));assert ok,name

def serve(route):
 u=urlparse(route.request.url)
 if u.netloc!='upb.local':route.fulfill(status=200,content_type='text/css',body='');return
 f=(ROOT/unquote(u.path).lstrip('/')).resolve()
 if not f.is_relative_to(ROOT) or not f.is_file():missing.append(str(f));route.fulfill(status=404,body='missing');return
 data=f.read_bytes()
 if f.name=='engine.js':data=data.decode().replace('this.dpr=Math.min(devicePixelRatio||1,1.5)','this.dpr=.45').replace('mode:0,shadows:true','mode:0,shadows:false').encode()
 route.fulfill(status=200,body=data,content_type=mimetypes.guess_type(str(f))[0] or 'application/octet-stream')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=False,args=['--no-sandbox','--disable-gpu-sandbox','--ignore-gpu-blocklist','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':1600,'height':1080});p.route('**/*',serve);p.on('pageerror',lambda e:errors.append(str(e)));p.emulate_media(reduced_motion='reduce');p.set_default_timeout(90000)
 p.set_content((ROOT/'index.html').read_text().replace('<head>','<head><base href="http://upb.local/">'),wait_until='domcontentloaded');p.wait_for_function('window.UPB_READY||window.UPB_ERROR',timeout=120000)
 check('Viewer starts with a genuine WebGL2 context',p.evaluate('!!window.UPB_READY&&!window.UPB_ERROR&&UPB_APP.renderer.gl instanceof WebGL2RenderingContext'))
 check('Surroundings remain hidden by default',p.evaluate('!UPB_APP.renderer.state.surroundings') and not p.locator('#surroundings').is_checked())
 check('The live model includes the five-metre trim',p.evaluate('UPB.GrassTrim.data.setbackMetres===5&&UPB_APP.model.scene.grassTrimAudit.surfaces.length===3'))
 p.locator('[data-view="canalNetwork"]').click();p.wait_for_function('UPB_APP.renderer.state.surroundings');p.wait_for_timeout(300)
 check('Full-canal preset still enables surroundings',p.locator('#surroundings').is_checked())
 check('Retained-park trim uses its existing optional layer',p.evaluate('UPB_APP.model.context.audit.grassTrim.surfaces.some(s=>s.key==="retainedPark"&&s.layerId===300)'))
 check('The 30-metre width and both-bank paths are retained',p.evaluate('UPB.Canal.data.waterWidth===30&&UPB_APP.model.scene.canalAudit.segments.every(s=>s.walkingPaths===2&&s.cyclingLanes===2)'))
 check('Removed infrastructure labels remain absent',p.locator('.model-label').evaluate_all('(es)=>es.every(e=>!/VIADUCT|COMMONWEALTH AVENUE WEST|GHIM MOH/i.test(e.textContent))'))
 check('Dover retains plaza midpoint alignment',p.evaluate('Math.abs(UPB_APP.model.context.audit.stations[0].midpointStation-UPB_APP.model.context.audit.stations[0].plazaStation)<1e-8'))
 p.locator('#unitModeButton').click()
 pt=p.evaluate('''()=>{const a=UPB_APP,m=a.model,r=a.renderer,u=a.unitMode,w=m.data.pairs.find(p=>p.block==='58C'&&p.units.includes(315)),c=m.W(w.center),n=w.outward;r.cam={target:[c[0],m.F(23)+1.5,c[1]],distance:45,az:Math.atan2(n[0],n[1]),polar:1.55,ortho:false};r.render();for(const w of m.scene.windowAudit.filter(w=>w.block==='58C'&&w.unit===315&&w.level===23)){const p=r.project([w.position[0]+w.normal[0]*.08,w.position[1],w.position[2]+w.normal[1]*.08]);if(!p.visible)continue;const h=u.at(p.x,p.y);if(u.valid(h)&&u.describe(h).unit===315)return {x:p.x,y:p.y};}return null;}''')
 check('Banks #315 remains pickable in the rendered scene',bool(pt))
 box=p.locator('#modelCanvas').bounding_box();p.mouse.move(box['x']+pt['x'],box['y']+pt['y']);p.wait_for_function('!UPB_APP.unitMode.hoverFrame&&!document.getElementById("unitHover").hidden')
 check('Hover still displays the unit number','#315' in p.locator('#unitHover').inner_text())
 p.mouse.click(box['x']+pt['x'],box['y']+pt['y']);check('Façade selection enters Unit Perspective Mode',p.evaluate('UPB_APP.unitMode.phase==="view"&&UPB_APP.unitMode.spot.unit===315'))
 cam=p.evaluate('structuredClone(UPB_APP.renderer.fp)');p.locator('#unitHUDToggle').click(force=True)
 check('Minimising the HUD preserves the viewpoint',p.locator('#unitHUDDetails').is_hidden() and p.evaluate('UPB_APP.renderer.fp')==cam)
 p.locator('#unitHUDToggle').click(force=True);p.locator('#unitExit').click()
 check('Return to estate exits unit mode',p.evaluate('UPB_APP.unitMode.phase==="off"&&UPB_APP.renderer.fp===null'))
 p.evaluate('UPB_APP.setView("canalNetwork",true)')
 check('No pending WebGL errors',p.evaluate('UPB_APP.renderer.gl.getError()')==0)
 check('No uncaught JavaScript errors or missing resources',not errors and not missing)
 b.close();print('COMPLETE',len(tests),'browser checks',flush=True)
