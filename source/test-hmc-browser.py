"""Actual WebGL integration checks. Run under Xvfb; no renderer stub."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from urllib.parse import urlparse,unquote
import mimetypes,json
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'source/hmc-screenshots';OUT.mkdir(exist_ok=True)
tests=[];errors=[];missing=[]
def check(name,ok,**extra):
 tests.append({'test':name,'pass':bool(ok),**extra});print(('PASS ' if ok else 'FAIL ')+name,flush=True)
 (ROOT/'source/hmc-browser-tests.json').write_text(json.dumps({'method':'Actual Chromium WebGL2 through SwiftShader/Xvfb; external fonts blocked; reduced pixel density .85 during tests.','tests':tests,'errors':errors,'missing':missing},indent=2))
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
 p=b.new_page(viewport={'width':1660,'height':1080});p.route('**/*',serve);p.on('pageerror',lambda e:errors.append(str(e)));p.set_default_timeout(60000);p.emulate_media(reduced_motion='reduce')
 p.set_content((ROOT/'index.html').read_text().replace('<head>','<head><base href="http://upb.local/">'),wait_until='domcontentloaded');p.wait_for_function('window.UPB_READY||window.UPB_ERROR',timeout=120000)
 check('Genuine WebGL2 renderer starts',p.evaluate('!!UPB_READY&&!window.UPB_ERROR&&UPB_APP.renderer.gl instanceof WebGL2RenderingContext'))
 check('Context including H&MC starts hidden',p.evaluate('!UPB_APP.renderer.state.surroundings') and p.locator('.model-label.context').filter(has_text='H&MC').is_hidden())
 check('Exactly four Viewpoint presets are retained',p.locator('.preset-grid .preset').count()==4)
 check('Neighbouring projects remains above Viewpoints',p.locator('.sidebar').evaluate('(e)=>e.innerHTML.indexOf("surroundingsTitle")<e.innerHTML.indexOf("<h2>Viewpoints</h2>")'))
 check('H&MC has twelve genuinely translucent triangles',p.evaluate('UPB_APP.renderer.meshes.filter(m=>m.transparent).length===12'))
 check('Model height follows five storeys',p.evaluate('UPB_APP.model.context.audit.hmc.storeys===5&&Math.abs(UPB_APP.model.context.audit.hmc.height-16.2)<1e-8'))
 check('Landscaping uses the same grass as Glades',p.evaluate('UPB_SURROUNDINGS.hmc.groundColor==="#8c9761"&&UPB_SURROUNDINGS.hmc.groundMaterial===4&&UPB_APP.model.context.audit.hmc.treeCount>20'))
 p.locator('.surroundings-section .toggle-row').click();p.wait_for_timeout(100)
 check('Context toggle enables the new parcel',p.evaluate('UPB_APP.renderer.state.surroundings'))
 p.evaluate('''()=>{const r=UPB_APP.renderer;r.cam={target:[271.5,15,35.5],az:2.85,polar:.35,distance:190,ortho:true};r.render();}''')
 check('H&MC label is visible and noninteractive',p.locator('.model-label.context').filter(has_text='H&MC').is_visible() and p.locator('.model-label.context').filter(has_text='H&MC').evaluate('(e)=>e.tagName==="DIV"&&getComputedStyle(e).pointerEvents==="none"'))
 pixels=p.evaluate('''()=>{const r=UPB_APP.renderer,g=r.gl,c=r.canvas,meshes=r.meshes;const p=r.project([271.5,16.22,35.5]);const read=()=>{let a=new Uint8Array(4);g.readPixels(Math.round(p.x*c.width/c.clientWidth),c.height-1-Math.round(p.y*c.height/c.clientHeight),1,1,g.RGBA,g.UNSIGNED_BYTE,a);return [...a];};r.meshes=meshes.filter(m=>!m.transparent);r.render();const behind=read();r.meshes=meshes;r.render();return {behind,blended:read(),depthWrite:g.getParameter(g.DEPTH_WRITEMASK),blendEnabled:g.isEnabled(g.BLEND),error:g.getError()};}''')
 check('White mass is alpha-blended over visible underlying geometry',sum(pixels['blended'][:3])>sum(pixels['behind'][:3])+15 and min(pixels['blended'][:3])<247,pixels=pixels)
 check('Transparent pass restores depth writes and blending state',pixels['depthWrite'] and not pixels['blendEnabled'] and pixels['error']==0)
 p.evaluate('''()=>{const r=UPB_APP.renderer;r.cam={target:[274,22,42],az:2.88,polar:.72,distance:260,ortho:false};document.getElementById('viewName').textContent='H&MC · five-storey context';document.getElementById('viewSub').textContent='PERSPECTIVE';r.state.shadows=true;r.shadowDirty=true;r.render();}''')
 p.locator('#viewport').screenshot(path=str(OUT/'hmc-overview.png'),timeout=60000)
 p.evaluate('''()=>{const r=UPB_APP.renderer;r.cam={target:[274,0,35],az:0,polar:.001,distance:170,ortho:true};document.getElementById('viewName').textContent='H&MC · landscaped parcel';document.getElementById('viewSub').textContent='PLAN';r.state.shadows=false;r.render();}''')
 p.locator('#viewport').screenshot(path=str(OUT/'hmc-plan.png'),timeout=60000)
 check('No removed infrastructure labels reappear',p.locator('.model-label').evaluate_all(r'(es)=>es.every(e=>!/VIADUCT|COMMONWEALTH AVENUE WEST|GHIM MOH|ULU PANDAN CANAL|Roof garden \/ MSCP/i.test(e.textContent))'))
 # Context is ray-visible but cannot be selected as a Banks apartment.
 check('H&MC remains non-residential for picking',p.evaluate('''()=>{const a=UPB_APP,ray={origin:[271.5,25,35.5],direction:[0,-1,0]},h=a.unitMode.ensurePicker().cast(ray,{...a.renderer.state,surroundings:true});return !!h&&h.block===410&&!a.unitMode.valid(h);}'''))
 with p.expect_download(timeout=60000) as dl:p.locator('#exportButton').click()
 dl.value.save_as(str(OUT/'hmc-export.png'))
 check('PNG export works with the translucent mass',(OUT/'hmc-export.png').stat().st_size>10000)
 p.locator('#unitModeButton').click()
 pt=p.evaluate('''()=>{const a=UPB_APP,m=a.model,r=a.renderer,u=a.unitMode,w=m.data.pairs.find(p=>p.block==='58C'&&p.units.includes(315)),c=m.W(w.center),n=w.outward;r.cam={target:[c[0],m.F(23)+1.5,c[1]],distance:45,az:Math.atan2(n[0],n[1]),polar:1.55,ortho:false};r.render();for(const w of m.scene.windowAudit.filter(w=>w.block==='58C'&&w.unit===315&&w.level===23)){const p=r.project([w.position[0]+w.normal[0]*.08,w.position[1],w.position[2]+w.normal[1]*.08]);if(!p.visible)continue;const h=u.at(p.x,p.y);if(u.valid(h)&&u.describe(h).unit===315)return {x:p.x,y:p.y};}return null;}''')
 check('Existing Banks facade picking is unaffected',bool(pt))
 box=p.locator('#modelCanvas').bounding_box();p.mouse.move(box['x']+pt['x'],box['y']+pt['y']);p.wait_for_function('!UPB_APP.unitMode.hoverFrame&&!document.getElementById("unitHover").hidden')
 check('Hover retains unit number 315','#315' in p.locator('#unitHover').inner_text());p.mouse.click(box['x']+pt['x'],box['y']+pt['y'])
 check('Unit Perspective still opens',p.evaluate('UPB_APP.unitMode.phase==="view"&&UPB_APP.unitMode.spot.unit===315'))
 cam=p.evaluate('structuredClone(UPB_APP.renderer.fp)');p.locator('#unitHUDToggle').click(force=True)
 check('HUD minimises without moving the camera',p.locator('#unitHUDDetails').is_hidden() and p.evaluate('UPB_APP.renderer.fp')==cam)
 p.locator('#unitHUDToggle').click(force=True);p.locator('#unitExit').click();p.locator('#resetButton').click();p.wait_for_timeout(150)
 check('Reset hides all context including H&MC',p.evaluate('!UPB_APP.renderer.state.surroundings') and p.locator('.model-label.context').filter(has_text='H&MC').is_hidden())
 check('All original window fixes are retained',p.evaluate('UPB_APP.stats().fullHeightWindows===5050&&UPB_APP.stats().standardSideWindows===0&&UPB_APP.stats().corridorWindows===0'))
 check('Olive logo and Lato remain',p.locator('.brand-logo').evaluate('(e)=>e.complete&&e.naturalWidth>0') and 'Lato' in p.locator('body').evaluate('(e)=>getComputedStyle(e).fontFamily'))
 check('No pending WebGL errors',p.evaluate('UPB_APP.renderer.gl.getError()')==0)
 check('No uncaught JavaScript errors or missing files',not errors and not missing)
 b.close();print('COMPLETE',len(tests),'browser checks',flush=True)
