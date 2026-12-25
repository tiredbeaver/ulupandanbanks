"""Real WebGL2 integration checks. Run under Xvfb, e.g. DISPLAY=:99 python this.py.
No renderer stub. External fonts are blocked, and test pixel density is reduced.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
from urllib.parse import urlparse,unquote
import json,mimetypes,os,base64
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'source/canal30-screenshots';OUT.mkdir(exist_ok=True)
checks=[];errors=[];missing=[]
def check(name,ok,**details):
 checks.append({'test':name,'pass':bool(ok),**details});print(('PASS ' if ok else 'FAIL ')+name,flush=True)
 (ROOT/'source/canal30-browser-tests.json').write_text(json.dumps({'method':'Actual Chromium/WebGL2 using SwiftShader under Xvfb; reduced pixel density, shadows disabled for testing; external fonts blocked. No renderer stub.','tests':checks,'passed':sum(t['pass'] for t in checks),'errors':errors,'missingFiles':missing},indent=2));assert ok,name

def serve(route):
 u=urlparse(route.request.url)
 if u.netloc!='upb.local':route.fulfill(status=200,content_type='text/css',body='');return
 f=(ROOT/unquote(u.path).lstrip('/')).resolve()
 if not f.is_relative_to(ROOT) or not f.is_file():missing.append(str(f));route.fulfill(status=404,body='missing');return
 data=f.read_bytes()
 if f.name=='engine.js':data=data.decode().replace('this.dpr=Math.min(devicePixelRatio||1,1.5)','this.dpr=.35').replace('mode:0,shadows:true','mode:0,shadows:false').encode()
 route.fulfill(status=200,body=data,content_type=mimetypes.guess_type(f)[0] or 'application/octet-stream')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=False,args=['--no-sandbox','--disable-gpu-sandbox','--ignore-gpu-blocklist','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':1480,'height':980});p.route('**/*',serve);p.on('pageerror',lambda e:errors.append(str(e)));p.emulate_media(reduced_motion='reduce');p.set_default_timeout(90000)
 p.set_content((ROOT/'index.html').read_text().replace('<head>','<head><base href="http://upb.local/">'),wait_until='domcontentloaded');p.wait_for_function('window.UPB_READY||window.UPB_ERROR',timeout=120000)
 check('Viewer starts with a genuine WebGL2 context',p.evaluate('!!window.UPB_READY&&!window.UPB_ERROR&&UPB_APP.renderer.gl instanceof WebGL2RenderingContext'))
 check('Neighbouring projects start hidden',p.evaluate('!UPB_APP.renderer.state.surroundings') and not p.locator('#surroundings').is_checked())
 check('The Banks-only reach has two walking and two cycling paths',p.evaluate('UPB_APP.model.scene.canalAudit.segments[0].walkingPaths===2&&UPB_APP.model.scene.canalAudit.segments[0].cyclingLanes===2'))
 check('All corrected residential opening totals remain',p.evaluate('UPB_APP.stats().fullHeightWindows===5050&&UPB_APP.stats().standardSideWindows===0&&UPB_APP.stats().corridorWindows===0'))
 check('New both-bank inspection preset is available',p.locator('[data-view="canalNetwork"]').count()==1)
 p.locator('[data-view="canalNetwork"]').click();p.wait_for_function('UPB_APP.renderer.state.surroundings')
 check('New preset enables surroundings and frames the canal',p.locator('#viewName').inner_text()=='30 m canal · both banks' and p.locator('#surroundings').is_checked())
 check('West, Banks and east are all generated from the shared canal',p.evaluate('UPB_APP.model.scene.canalAudit.segments.length+UPB_APP.model.context.audit.canal.segments.length===3'))
 check('Runtime perpendicular widths are all 30 metres',p.evaluate('''()=>{const c=UPB.Canal.data;return c.nearBank.slice(1).every((b,j)=>{const a=c.nearBank[j],q=c.northBank[j],dx=b[0]-a[0],dz=b[1]-a[1];return Math.abs(((q[0]-a[0])*dz-(q[1]-a[1])*dx)/Math.hypot(dx,dz)-30)<1e-7;});}'''))
 check('Removed infrastructure labels have not returned',p.locator('.model-label').evaluate_all('(es)=>es.every(e=>!/VIADUCT|COMMONWEALTH AVENUE WEST|GHIM MOH/i.test(e.textContent))'))
 check('Dover retains its alignment to the green plaza',p.evaluate('Math.abs(UPB_APP.model.context.audit.stations[0].midpointStation-UPB_APP.model.context.audit.stations[0].plazaStation)<1e-8'))
 hits=p.evaluate('''()=>{const a=UPB_APP,picker=new UPB.GeometryPicker(a.model.scene),state={...a.renderer.state,trees:false};return [-4.7,-2.1,15,32.1,34.7].map(o=>{const p=UPB.Canal.at(270,o),h=picker.cast({origin:[p[0],2,p[1]],direction:[0,-1,0]},state,{maxDistance:8});return h?{category:h.category,y:h.point[1]}:null;})}''')
 check('Rendered meshes pick as path / path / water / path / path', [h['category'] if h else None for h in hits]==[9,9,11,9,9])
 check('Both banks are above water level, not floating water decals',hits[2]['y']<0 and all(hits[i]['y']>.23 for i in [0,1,3,4]))
 p.locator('#fidelityButton').click();check('Source notes disclose 30m water and path dimensions','30-metre perpendicular' in p.locator('#sourceContent').inner_text() and '2.2-metre' in p.locator('#sourceContent').inner_text());p.locator('#closeSources').click()
 # Real facade hit through the canvas, not a forced unit state.
 p.locator('#unitModeButton').click()
 pt=p.evaluate('''()=>{const a=UPB_APP,m=a.model,r=a.renderer,u=a.unitMode,w=m.data.pairs.find(p=>p.block==='58C'&&p.units.includes(315)),c=m.W(w.center),n=w.outward;r.cam={target:[c[0],m.F(23)+1.5,c[1]],distance:45,az:Math.atan2(n[0],n[1]),polar:1.55,ortho:false};r.render();for(const w of m.scene.windowAudit.filter(w=>w.block==='58C'&&w.unit===315&&w.level===23)){const p=r.project([w.position[0]+w.normal[0]*.08,w.position[1],w.position[2]+w.normal[1]*.08]);if(!p.visible)continue;const h=u.at(p.x,p.y);if(u.valid(h)&&u.describe(h).unit===315)return {x:p.x,y:p.y};}return null;}''')
 check('An actual Banks #315 window is still pickable',bool(pt))
 box=p.locator('#modelCanvas').bounding_box();p.mouse.move(box['x']+pt['x'],box['y']+pt['y']);p.wait_for_function('!UPB_APP.unitMode.hoverFrame&&!document.getElementById("unitHover").hidden')
 check('Unit hover still displays the unit number','#315' in p.locator('#unitHover').inner_text())
 p.mouse.click(box['x']+pt['x'],box['y']+pt['y']);check('Facade click enters fixed-eye unit mode',p.evaluate('UPB_APP.unitMode.phase==="view"&&UPB_APP.unitMode.spot.unit===315'))
 camera=p.evaluate('structuredClone(UPB_APP.renderer.fp)');p.locator('#unitHUDToggle').click(force=True)
 check('HUD minimises without moving the camera',p.locator('#unitHUDDetails').is_hidden() and p.evaluate('UPB_APP.renderer.fp')==camera)
 p.locator('#unitHUDToggle').click(force=True);check('HUD restores without moving the camera',p.locator('#unitHUDDetails').is_visible() and p.evaluate('UPB_APP.renderer.fp')==camera)
 p.locator('.surroundings-section .toggle-row').click();check('Context can be hidden without moving the unit viewpoint',p.evaluate('!UPB_APP.renderer.state.surroundings') and p.evaluate('UPB_APP.renderer.fp')==camera)
 p.locator('#unitExit').click();check('Return to estate exits unit mode',p.evaluate('UPB_APP.unitMode.phase==="off"&&UPB_APP.renderer.fp===null'))
 p.evaluate('UPB_APP.setView("canalNetwork",true)')
 with p.expect_download(timeout=120000) as download:p.locator('#exportButton').click()
 download.value.save_as(str(OUT/'canal30-export.png'))
 check('PNG export works with the complete canal',(OUT/'canal30-export.png').stat().st_size>20000)
 p.evaluate('''()=>{const r=UPB_APP.renderer;r.cam={target:[-180,0,-140],az:2.78,polar:.001,distance:380,ortho:true};r.render();}''')
 p.screenshot(path=str(OUT/'canal30-plan.png'),timeout=120000)
 check('Orthographic canal inspection renders successfully',(OUT/'canal30-plan.png').stat().st_size>20000)
 check('No WebGL error is pending',p.evaluate('UPB_APP.renderer.gl.getError()')==0)
 p.locator('#resetButton').click();check('Reset returns to the hidden-context default',p.evaluate('!UPB_APP.renderer.state.surroundings'))
 check('No JavaScript errors or missing local resources',not errors and not missing)
 b.close();print('COMPLETE',len(checks),'real-browser checks',flush=True)
