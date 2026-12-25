from pathlib import Path
from playwright.sync_api import sync_playwright
from urllib.parse import urlparse,unquote
import json,mimetypes,os,re,shutil
# Honour the caller's DISPLAY (for example an active Xvfb on headless Linux).
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'source/sky-garden-screenshots';OUT.mkdir(exist_ok=True)
results=[];errors=[];missing=[]
def check(name,ok,**info):
 results.append({'test':name,'pass':bool(ok),**info});print(('PASS ' if ok else 'FAIL ')+name,flush=True)
 (ROOT/'source/sky-garden-browser-tests.json').write_text(json.dumps({'method':'Real Chromium WebGL2 via SwiftShader / Xvfb; software-render test uses DPR 0.65, shadows disabled; local resources served in-memory and external fonts blocked. No renderer stub.','tests':results,'errors':errors,'missingFiles':missing},indent=2))
 if not ok:raise AssertionError(name)
def serve(route):
 u=urlparse(route.request.url)
 if u.netloc!='upb.local':route.fulfill(status=200,content_type='text/css',body='');return
 p=(ROOT/unquote(u.path).lstrip('/')).resolve()
 if not p.is_relative_to(ROOT) or not p.is_file():missing.append(str(p));route.fulfill(status=404,body='Missing');return
 data=p.read_bytes()
 if p.name=='engine.js':data=data.decode().replace('this.dpr=Math.min(devicePixelRatio||1,1.5)','this.dpr=.65').replace('mode:0,shadows:true','mode:0,shadows:false').encode()
 route.fulfill(status=200,body=data,content_type=mimetypes.guess_type(str(p))[0] or 'application/octet-stream')
def init(page):
 page.route('**/*',serve);page.on('pageerror',lambda e:errors.append(str(e)));page.emulate_media(reduced_motion='reduce')
 page.set_default_timeout(30000)
 page.set_content((ROOT/'index.html').read_text().replace('<head>','<head><base href="http://upb.local/">'),wait_until='domcontentloaded')
 page.wait_for_function('window.UPB_READY||window.UPB_ERROR',timeout=90000)
 check('Full viewer starts with real WebGL',page.evaluate('!!window.UPB_READY&&!window.UPB_ERROR'))
def model_point(page,kind):
 if kind=='context':
  return page.evaluate('''()=>{const a=UPB_APP,m=a.model,r=a.renderer,u=a.unitMode,w=m.context.data.projects[0].wings.find(w=>w.block==='64A'&&w.units.includes(409)),project=m.context.data.projects[0],c=m.context.T(project,w.center),n=w.outward;
   r.cam={target:[c[0],65,c[1]],distance:45,az:Math.atan2(n[0],n[1]),polar:Math.PI/2,ortho:false};r.render();
   for(let x=-15;x<=15;x+=2){const h=u.at(r.canvas.clientWidth/2+x,r.canvas.clientHeight/2);if(h?.block>=100)return {x:r.canvas.clientWidth/2+x,y:r.canvas.clientHeight/2,block:h.block};}return null;}''')
 return page.evaluate('''()=>{const a=UPB_APP,m=a.model,r=a.renderer,u=a.unitMode,p=m.data.pairs.find(p=>p.block==='58C'&&p.units.includes(315)),c=m.W(p.center),n=p.outward;
   r.cam={target:[c[0],m.F(23)+1.5,c[1]],distance:45,az:Math.atan2(n[0],n[1]),polar:1.55,ortho:false};r.render();
   for(const w of m.scene.windowAudit.filter(w=>w.block==='58C'&&w.unit===315&&w.level===23)){
    const p=r.project([w.position[0]+w.normal[0]*.08,w.position[1],w.position[2]+w.normal[1]*.08]);if(!p.visible)continue;
    const h=u.at(p.x,p.y);if(u.valid(h)&&u.describe(h).unit===315)return {x:p.x,y:p.y};
   }return null;}''')
def hover(page,pt):
 b=page.locator('#modelCanvas').bounding_box();page.mouse.move(b['x']+pt['x'],b['y']+pt['y']);page.wait_for_function('!UPB_APP.unitMode.hoverFrame&&!document.getElementById("unitHover").hidden')
def click_point(page,pt):
 b=page.locator('#modelCanvas').bounding_box();page.mouse.click(b['x']+pt['x'],b['y']+pt['y'])
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or shutil.which('chromium') or shutil.which('google-chrome') or pw.chromium.executable_path,headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 page=browser.new_page(viewport={'width':1440,'height':960},device_scale_factor=1)
 init(page)
 check('Context checkbox and renderer both start off',not page.locator('#surroundings').is_checked() and page.evaluate('UPB_APP.renderer.state.surroundings===false'))
 check('Context labels are initially hidden',page.locator('.model-label.context:visible').count()==0)
 check('Only seven Banks blocks are offered for inspection',page.locator('.block-button').count()==7)
 check('Fit all projects is disabled while hidden',page.locator('#fitSurroundings').is_disabled())
 check('Original window corrections remain',page.evaluate('UPB_APP.stats().fullHeightWindows===5050&&UPB_APP.stats().standardSideWindows===0&&UPB_APP.stats().corridorWindows===0'))
 check('Olive logo and Lato styling are retained',page.locator('.brand-logo').evaluate('(e)=>e.complete&&e.naturalWidth>0') and 'Lato' in page.locator('body').evaluate('(e)=>getComputedStyle(e).fontFamily'))
 if not os.getenv('SKIP_SHOTS'):page.screenshot(path=str(OUT/'final-banks-only.png'),timeout=60000)
 check('Two bridges link all three level-34 gardens',page.evaluate('UPB_APP.stats().skyBridges===2&&UPB_APP.stats().connectedSkyGardenBlocks===3'))
 page.locator('[data-view="skyGarden"]').click();page.wait_for_function('UPB_APP.renderer.cam.target[1]===96',timeout=90000)
 check('The new L34 preset frames the connected garden',page.locator('#viewName').inner_text()=='L34 connected gardens' and page.evaluate('UPB_APP.renderer.cam.target[1]===96'))
 if not os.getenv('SKIP_SHOTS'):page.screenshot(path=str(OUT/'sky-garden-overview.png'),timeout=60000)
 for i,target in enumerate([[-50.8,100.45,-20.5],[28.3,100.45,15.1]]):
  page.evaluate("""([target,i])=>{const r=UPB_APP.renderer;r.cam={target,distance:85,az:i?2.25:2.9,polar:.70,ortho:false};document.getElementById('viewName').textContent=i?'L34 · 57A ↔ 57D':'L34 · 58C ↔ 57A';document.getElementById('viewSub').textContent='SKY BRIDGE';r.render();}""",[target,i])
  if not os.getenv('SKIP_SHOTS'):page.screenshot(path=str(OUT/f'sky-bridge-detail-{i+1}.png'),timeout=60000)
 hits=page.evaluate("""()=>{const a=UPB_APP,u=a.unitMode,r=a.renderer,y=a.model.data.skyGarden.deckTop;return a.model.data.skyGarden.bridges.map(b=>{let p=b.centerline[0],q=b.centerline[1],ray={origin:[(p[0]+q[0])/2,y+1,(p[1]+q[1])/2],direction:[0,-1,0]},h=u.ensurePicker().cast(ray,r.state,{maxDistance:2});return {hit:h,valid:u.valid(h)};});}""")
 check('Both bridge decks participate in exact geometry picking',all(h['hit'] and h['hit']['category']==14 for h in hits),hits=hits)
 check('Shared bridges are not falsely assigned an apartment',all(not h['valid'] and h['hit']['unit'] is None for h in hits))
 check('Bridge visibility respects isolation and height cuts',page.evaluate("""()=>{const a=UPB_APP,u=a.unitMode,y=a.model.data.skyGarden.deckTop,b=a.model.data.skyGarden.bridges[0],p=b.centerline[0],q=b.centerline[1],ray={origin:[(p[0]+q[0])/2,y+1,(p[1]+q[1])/2],direction:[0,-1,0]};return [{isolate:7},{clip:a.model.F(34)}].every(s=>u.ensurePicker().cast(ray,{...a.renderer.state,...s},{maxDistance:2})?.category!==14);}"""))
 page.evaluate('UPB_APP.openSources("notes")')
 check('Fidelity notes distinguish connectivity from schematic dimensions','58C–57A–57D connected roof gardens' in page.locator('#sourceContent').inner_text() and 'no dimensioned bridge drawing' in page.locator('#sourceContent').inner_text())
 page.locator('#closeSources').click()
 # Use the actual label, not a direct model-state mutation.
 page.locator('.surroundings-section .toggle-row').click();page.wait_for_timeout(120)
 check('Sidebar toggle enables context',page.evaluate('UPB_APP.renderer.state.surroundings') and page.locator('#surroundings').is_checked())
 check('Fit all becomes available',not page.locator('#fitSurroundings').is_disabled())
 page.locator('#fitSurroundings').click();page.wait_for_function('UPB_APP.renderer.cam.distance>700',timeout=90000)
 check('Neighbourhood preset frames context',page.locator('#viewName').inner_text()=='Banks + surroundings' and page.evaluate('UPB_APP.renderer.cam.distance>700'))
 check('Neighbouring labels are non-interactive DIVs',page.locator('.model-label.context').evaluate_all('(els)=>els.length===6&&els.every(e=>e.tagName==="DIV"&&e.tabIndex===-1&&getComputedStyle(e).pointerEvents==="none")'))
 check('All five context-block labels fit in the overview',page.locator('.model-label.context:visible').count()>=5)
 # North-up context preview using the real camera and renderer, with an accurate badge.
 page.evaluate('''()=>{const a=UPB_APP,r=a.renderer,e=a.model.context.extent;r.cam={target:[(e.minX+e.maxX)/2,0,(e.minZ+e.maxZ)/2],az:0,polar:.001,distance:600,ortho:true};document.getElementById('viewName').textContent='Neighbourhood · north up';document.getElementById('viewSub').textContent='ORTHOGRAPHIC';r.render();}''')
 # Source panel contains the exact five uploaded pages.
 page.locator('#surroundingsSource').click()
 check('Context source tab exposes all five supplied PDF pages',page.locator('#sourceContent img').count()==5 and page.locator('#sourceContent').inner_text().count('PDF page')>=5)
 check('Context source tab discloses approximate registration','approximate, not a survey' in page.locator('#sourceContent').inner_text())
 page.locator('#closeSources').click()
 page.evaluate('UPB_APP.renderer.dpr=.65;UPB_APP.renderer.state.shadows=false;UPB_APP.renderer.resize();')
 # Context rays exist, but they are not selectable.
 page.locator('#unitModeButton').click();pt=model_point(page,'context')
 check('Real screen ray reaches a context façade',bool(pt),sample=pt)
 hover(page,pt)
 check('Hover over context says context only and no unit number','context only' in page.locator('#unitHover').inner_text() and not re.search(r'#\d',page.locator('#unitHover').inner_text()))
 click_point(page,pt)
 check('Clicking context cannot enter a unit view',page.evaluate('UPB_APP.unitMode.phase==="pick"&&UPB_APP.renderer.fp===null'))
 # Banks unit number, minimisable HUD and state management still work.
 pt=model_point(page,'banks');check('A real Banks #315 window remains pickable with context',bool(pt))
 hover(page,pt);check('Banks hover tooltip still identifies #315','#315' in page.locator('#unitHover').inner_text())
 click_point(page,pt)
 check('Banks click enters the fixed-eye unit view',page.evaluate('UPB_APP.unitMode.phase==="view"&&UPB_APP.unitMode.spot.unit===315'))
 check('Enabled context stays visible in the unit view',page.evaluate('UPB_APP.renderer.state.surroundings') and 'visible as approximate context' in page.locator('#unitHUDNote').inner_text())
 check('Streamlined HUD still merges approximate level into unitLocation','Approx. level 23' in page.locator('#unitLocation').inner_text() and page.locator('#unitSurface').count()==0)
 camera=page.evaluate('structuredClone(UPB_APP.renderer.fp)')
 page.locator('#unitHUDToggle').click(force=True)
 check('HUD minimises without changing the camera',page.locator('#unitHUDDetails').is_hidden() and page.locator('#unitExit').is_visible() and page.evaluate('UPB_APP.renderer.fp')==camera)
 page.locator('#unitHUDToggle').click(force=True)
 check('HUD restores without changing the camera',page.locator('#unitHUDDetails').is_visible() and page.evaluate('UPB_APP.renderer.fp')==camera)
 page.locator('.surroundings-section .toggle-row').click()
 check('Context can be hidden in a unit view without moving the eye',page.evaluate('!UPB_APP.renderer.state.surroundings') and page.evaluate('UPB_APP.renderer.fp')==camera)
 check('Unit note warns that context is hidden','are hidden' in page.locator('#unitHUDNote').inner_text())
 page.locator('.surroundings-section .toggle-row').click()
 check('Context can be re-enabled without moving the eye',page.evaluate('UPB_APP.renderer.state.surroundings') and page.evaluate('UPB_APP.renderer.fp')==camera)
 with page.expect_download(timeout=60000) as download:page.locator('#exportButton').click()
 download.value.save_as(str(OUT/'context-unit-export.png'))
 check('PNG export works with context included',(OUT/'context-unit-export.png').stat().st_size>10000)
 page.locator('#unitExit').click()
 check('Exit preserves the chosen context visibility',page.evaluate('UPB_APP.renderer.state.surroundings&&UPB_APP.unitMode.phase==="off"'))
 # Direct normal clicks on neighbours do not select a Banks block through them.
 pt=model_point(page,'context');click_point(page,pt)
 check('Context is also non-selectable in normal estate mode',page.evaluate('UPB_APP.renderer.state.selected===0'))
 page.evaluate('UPB_APP.selectBlock("58C",false)');page.locator('#isolate').check(force=True)
 check('Banks isolation does not turn off context',page.evaluate('UPB_APP.renderer.state.isolate===7&&UPB_APP.renderer.state.surroundings'))
 page.locator('#slice').fill('12');page.locator('#slice').dispatch_event('input')
 check('Banks height cut leaves context enabled',page.evaluate('UPB_APP.renderer.state.clip<40&&UPB_APP.renderer.state.surroundings'))
 page.locator('#resetButton').click();page.wait_for_timeout(120)
 check('Reset returns to Banks-only default',page.evaluate('UPB_APP.renderer.state.isolate===0&&!UPB_APP.renderer.state.surroundings&&UPB_APP.renderer.state.clip===180') and not page.locator('#surroundings').is_checked())
 check('No pending WebGL errors',page.evaluate('UPB_APP.renderer.gl.getError()')==0)
 # Phone: real renderer + emulated touch layout; not a claim about physical hardware.
 mobile=browser.new_page(viewport={'width':430,'height':932},is_mobile=True,has_touch=True,device_scale_factor=1,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1')
 init(mobile);mobile.locator('#menuToggle').click();mobile.locator('.surroundings-section .toggle-row').click();mobile.locator('#fitSurroundings').click();mobile.wait_for_function('UPB_APP.renderer.cam.distance>1500',timeout=90000)
 check('Mobile can enable and frame the contextual projects',mobile.evaluate('UPB_APP.renderer.state.surroundings') and mobile.locator('#viewName').inner_text()=='Banks + surroundings')
 check('Mobile page has no horizontal overflow',mobile.evaluate('document.documentElement.scrollWidth<=innerWidth'))
 check('Mobile fit-all keeps every context wing inside the depth range',mobile.evaluate('''()=>{const a=UPB_APP,r=a.renderer;r.render();return a.model.context.audit.wings.every(w=>w.footprint.every(p=>[2,60,w.storeys*3].every(y=>{const q=r.project([p[0],y,p[1]]);return q.z>=-1&&q.z<=1;})));}'''))
 check('Mobile far plane extends beyond the full neighbourhood',mobile.evaluate('UPB_APP.renderer.farPlane>UPB_APP.renderer.cam.distance+1000'))
 mobile_pixels=mobile.evaluate('''()=>{const r=UPB_APP.renderer,g=r.gl,c=r.canvas;r.render();const pixels=new Uint8Array(c.width*c.height*4);g.readPixels(0,0,c.width,c.height,g.RGBA,g.UNSIGNED_BYTE,pixels);let dark=0;for(let i=0;i<pixels.length;i+=4)if(pixels[i]+pixels[i+1]+pixels[i+2]<540)dark++;return {darkPixels:dark,fogOffset:r.fogOffset,distance:r.cam.distance,farPlane:r.farPlane,canvas:[c.width,c.height],gl:g.getError()};}''')
 check('Mobile canvas contains visible model detail, not a fogged-out board',mobile_pixels['darkPixels']>1000 and mobile_pixels['fogOffset']+1500>mobile_pixels['distance'],sample=mobile_pixels)
 if mobile.locator('#sidebar').evaluate('(e)=>e.classList.contains("open")'):mobile.locator('#menuToggle').click()

 mobile_distance=mobile.evaluate('UPB_APP.renderer.cam.distance')
 mobile.locator('#zoomOut').click();mobile.wait_for_timeout(100)
 check('Mobile zoom-out increases distance instead of clamping inward',mobile.evaluate('UPB_APP.renderer.cam.distance')>mobile_distance)
 mobile.evaluate('UPB_APP.setView("neighbourhood",true)')
 if not mobile.locator('#sidebar').evaluate('(e)=>e.classList.contains("open")'):mobile.locator('#menuToggle').click()
 mobile.locator('#unitModeButton').click()
 check('Existing mobile unit-perspective notice still appears',mobile.locator('#unitMobileNotice').is_visible() and mobile.locator('#unitMobileNoticeText').inner_text()=='The perspective view is best viewed from a laptop/desktop computer. Thanks!')
 mobile.locator('#unitMobileNoticeOkay').click()
 check('Mobile notice dismissal retains picking mode and context',mobile.evaluate('UPB_APP.unitMode.phase==="pick"&&UPB_APP.renderer.state.surroundings'))
 check('Mobile WebGL has no pending errors',mobile.evaluate('UPB_APP.renderer.gl.getError()')==0)
 check('No uncaught JavaScript errors or missing local files',not errors and not missing,errors=errors,missing=missing)
 browser.close()
print('COMPLETE',len(results),'browser checks',flush=True)
