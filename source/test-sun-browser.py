"""Real WebGL integration and pixel tests; no renderer stub.
Run: xvfb-run -a python source/test-sun-browser.py
External fonts are blocked for repeatable offline testing. Test DPR is .70.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
from urllib.parse import urlparse, unquote
import json, mimetypes
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'source/sun-screenshots';OUT.mkdir(exist_ok=True)
results=[];errors=[];missing=[]
def check(name,ok,**detail):
 results.append({'test':name,'pass':bool(ok),**detail});print(('PASS ' if ok else 'FAIL ')+name,flush=True)
 (ROOT/'source/sun-browser-tests.json').write_text(json.dumps({'method':'Actual Chromium WebGL2 / SwiftShader under Xvfb. Test DPR .70. External fonts blocked. No renderer stub.','tests':results,'errors':errors,'missingFiles':missing},indent=2))
 if not ok:raise AssertionError(name)
def serve(route):
 u=urlparse(route.request.url)
 if u.netloc!='upb.local':route.fulfill(status=200,content_type='text/css',body='');return
 f=(ROOT/unquote(u.path).lstrip('/')).resolve()
 if not f.is_relative_to(ROOT) or not f.is_file():missing.append(str(f));route.fulfill(status=404,body='missing');return
 data=f.read_bytes()
 if f.name=='engine.js':data=data.decode().replace('this.dpr=Math.min(devicePixelRatio||1,1.5)','this.dpr=.70').encode()
 route.fulfill(status=200,body=data,content_type=mimetypes.guess_type(str(f))[0] or 'application/octet-stream')
def load(p):
 p.route('**/*',serve);p.on('pageerror',lambda e:errors.append(str(e)));p.set_default_timeout(90000);p.emulate_media(reduced_motion='reduce')
 p.set_content((ROOT/'index.html').read_text().replace('<head>','<head><base href="http://upb.local/">'),wait_until='domcontentloaded');p.wait_for_function('window.UPB_READY||window.UPB_ERROR',timeout=180000)
 check('Real WebGL2 viewer starts',p.evaluate('!!window.UPB_READY&&!window.UPB_ERROR&&UPB_APP.renderer.gl instanceof WebGL2RenderingContext'))
def settle(p):
 p.evaluate('()=>{UPB_APP.sunMode.flush();UPB_APP.renderer.render();}')
def selection(p,month,minutes):
 p.locator('#sunMonth').fill(str(month));p.locator('#sunMonth').dispatch_event('input');p.locator('#sunTime').fill(str(minutes));p.locator('#sunTime').dispatch_event('input');settle(p)
def canvas_hash(p):
 return p.evaluate('''()=>{const r=UPB_APP.renderer,g=r.gl,c=r.canvas;r.render();const a=new Uint8Array(c.width*c.height*4);g.readPixels(0,0,c.width,c.height,g.RGBA,g.UNSIGNED_BYTE,a);let h=2166136261;for(let i=0;i<a.length;i+=13)h=Math.imul(h^a[i],16777619);return h>>>0;}''')
def bank_point(p):
 return p.evaluate('''()=>{const a=UPB_APP,m=a.model,r=a.renderer,u=a.unitMode,w=m.data.pairs.find(p=>p.block==='58C'&&p.units.includes(315)),c=m.W(w.center),n=w.outward;r.cam={target:[c[0],m.F(23)+1.5,c[1]],distance:45,az:Math.atan2(n[0],n[1]),polar:1.55,ortho:false};r.render();for(const w of m.scene.windowAudit.filter(w=>w.block==='58C'&&w.unit===315&&w.level===23)){const p=r.project([w.position[0]+w.normal[0]*.08,w.position[1],w.position[2]+w.normal[1]*.08]);if(!p.visible)continue;const h=u.at(p.x,p.y);if(u.valid(h)&&u.describe(h).unit===315)return {x:p.x,y:p.y};}return null;}''')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=False,args=['--no-sandbox','--disable-gpu-sandbox','--ignore-gpu-blocklist','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':1640,'height':1100});load(p)
 check('Sun section is between block inspection and Representation',p.locator('.sidebar').evaluate('(e)=>{const h=[...e.querySelectorAll("h2")].map(x=>x.textContent);return h.indexOf("Sun direction")===h.indexOf("Explore a block")+1&&h.indexOf("Representation")===h.indexOf("Sun direction")+1;}'))
 check('Only four Viewpoint presets remain',p.locator('.preset-grid .preset').count()==4)
 check('Neighbouring projects stays above Viewpoints',p.locator('.sidebar').evaluate('(e)=>e.innerHTML.indexOf("surroundingsTitle")<e.innerHTML.indexOf("<h2>Viewpoints</h2>")'))
 check('Initial state uses original lighting and hidden surroundings',p.evaluate('!UPB_APP.sunMode.active&&UPB_APP.renderer.solarLight===null&&!UPB_APP.renderer.state.surroundings') and p.locator('#sunHUD').is_hidden())
 studio_sun=p.evaluate('[...UPB_APP.renderer.sun]');original_camera=p.evaluate('structuredClone(UPB_APP.renderer.cam)');studio_hash=canvas_hash(p)
 p.locator('#sunModeButton').click();settle(p)
 check('Entering the mode opens a non-modal popup',p.locator('#sunHUD').is_visible() and p.locator('#sunHUD').get_attribute('role')=='dialog' and p.locator('#sunHUD').get_attribute('aria-modal')=='false')
 check('April and 4 pm are the defaults',p.locator('#sunMonth').input_value()=='4' and p.locator('#sunTime').input_value()=='960')
 check('Slider labels and Singapore date are visible','April' in p.locator('#sunMonthValue').inner_text() and p.locator('#sunTimeValue').inner_text()=='4:00 pm' and 'UTC+8' in p.locator('#sunDate').inner_text())
 check('Focus lands on the month slider',p.locator('#sunMonth').evaluate('(e)=>document.activeElement===e'))
 check('Entering sun mode does not change the camera or enable neighbours',p.evaluate('UPB_APP.renderer.cam')==original_camera and p.evaluate('!UPB_APP.renderer.state.surroundings'))
 check('Live directional light and fitted shadow matrix are active',p.evaluate('!!UPB_APP.renderer.solarLight&&!!UPB_APP.renderer.solarShadowAudit&&!UPB_APP.renderer.lightDirty&&!UPB_APP.renderer.shadowDirty&&UPB_APP.renderer.shadowAvailable'))
 check('Default sun is west/north of the model, not camera-relative',p.evaluate('UPB_APP.renderer.sun[0]<0&&UPB_APP.renderer.sun[2]<0'))
 default_hash=canvas_hash(p);check('Solar lighting changes actual framebuffer pixels',default_hash!=studio_hash)
 check('Hidden-neighbour shadow limitation is shown','hidden' in p.locator('#sunContextNote').inner_text())
 sun_before=p.evaluate('JSON.stringify({sun:UPB_APP.renderer.sun,matrix:[...UPB_APP.renderer.light],fp:UPB_APP.renderer.fp})')
 p.locator('#sunHUDToggle').click();settle(p)
 check('Minimising hides sliders but leaves exit and restore available',p.locator('#sunHUDDetails').is_hidden() and p.locator('#sunExit').is_visible() and p.locator('#sunHUDToggle').get_attribute('aria-expanded')=='false')
 check('Minimising keeps sun, shadows and camera unchanged',p.evaluate('JSON.stringify({sun:UPB_APP.renderer.sun,matrix:[...UPB_APP.renderer.light],fp:UPB_APP.renderer.fp})')==sun_before and p.evaluate('UPB_APP.sunMode.active'))
 p.locator('#sunHUDToggle').click();settle(p)
 check('Restoring preserves selected sliders',p.locator('#sunHUDDetails').is_visible() and p.locator('#sunMonth').input_value()=='4' and p.locator('#sunTime').input_value()=='960')
 p.locator('#sunTime').focus();p.keyboard.press('ArrowRight');settle(p)
 check('Keyboard changes time by five minutes without orbiting',p.locator('#sunTime').input_value()=='965' and p.evaluate('UPB_APP.renderer.cam')==original_camera)
 selection(p,6,960);june=p.evaluate('[...UPB_APP.renderer.sun]');june_matrix=p.evaluate('[...UPB_APP.renderer.light]')
 selection(p,12,960);december=p.evaluate('[...UPB_APP.renderer.sun]')
 check('Seasonal inputs reverse the north/south sun component',june[2]<0 and december[2]>0)
 check('Changing month recomputes the shadow projection',p.evaluate('[...UPB_APP.renderer.light]')!=june_matrix)
 selection(p,4,540);morning=p.evaluate('[...UPB_APP.renderer.sun]')
 selection(p,4,960);afternoon=p.evaluate('[...UPB_APP.renderer.sun]')
 check('Morning and afternoon illuminate opposite east/west facades',morning[0]>0 and afternoon[0]<0)
 selection(p,1,420)
 check('Before sunrise has no direct beam','Before sunrise' in p.locator('#sunPhase').inner_text() and p.evaluate('UPB_APP.renderer.solarLight.direct===0'))
 early_hash=canvas_hash(p);selection(p,4,780);midday_hash=canvas_hash(p)
 check('Sunrise and midday produce different real pixels',early_hash!=midday_hash)
 selection(p,4,1110)
 check('Evening light is warm and attenuated',p.evaluate('UPB_APP.renderer.solarLight.sunColor[2]<.5&&UPB_APP.renderer.solarLight.direct<.7'))
 p.locator('#sunDefaults').click();settle(p)
 check('Reset within popup restores April at 4 pm',p.locator('#sunMonth').input_value()=='4' and p.locator('#sunTime').input_value()=='960')
 p.locator('#sunExit').click();settle(p)
 check('Exit restores the exact original light and camera',p.evaluate('[...UPB_APP.renderer.sun]')==studio_sun and p.evaluate('UPB_APP.renderer.cam')==original_camera and p.evaluate('UPB_APP.renderer.solarLight===null'))
 check('Exit restores the same studio framebuffer',canvas_hash(p)==studio_hash)
 # Controlled real-GPU fixture: the ground point behind a cube must get darker
 # when shadows are enabled, then become lit when the sun moves to the other side.
 fixture=p.evaluate('''()=>{
  const U=UPB,c=document.createElement('canvas');c.style.cssText='position:fixed;left:-2000px;top:0;width:300px;height:300px';document.body.append(c);
  const scene=new U.Scene();scene.polygon([[-45,-45],[45,-45],[45,45],[-45,45]],-.2,0,'#b8b8b8',0,0);scene.box([0,6,0],[6,12,6],'#dddddd',1,1);
  const r=new U.Renderer(c,scene);r.cam={target:[0,0,0],distance:70,az:0,polar:.001,ortho:true};
  const solar=U.Solar.sample(4,600),d=solar.direction,pt=[-8*d[0]/d[1],.01,-8*d[2]/d[1]];
  const pixel=()=>{r.render();const p=r.project(pt),v=new Uint8Array(4);r.gl.readPixels(Math.round(p.x*c.width/c.clientWidth),c.height-1-Math.round(p.y*c.height/c.clientHeight),1,1,r.gl.RGBA,r.gl.UNSIGNED_BYTE,v);return [...v];};
  r.setSolarLight(solar.lighting);const shaded=pixel();r.shadowAvailable=false;const unshaded=pixel();r.shadowAvailable=true;r.setSolarLight(U.Solar.sample(4,960).lighting);const opposite=pixel();
  const out={shaded,unshaded,opposite,point:pt,error:r.gl.getError()};c.remove();return out;
 }''')
 check('Actual GPU shadow darkens the correct side of a test building',sum(fixture['shaded'][:3])<sum(fixture['unshaded'][:3])*.7,pixels=fixture)
 check('Moving the sun releases that point from shadow',sum(fixture['opposite'][:3])>sum(fixture['shaded'][:3])*1.4)
 check('Shadow fixture has no WebGL error',fixture['error']==0)
 # Context, transparency, exports and photographic model preservation.
 p.locator('#sunModeButton').click();settle(p);p.locator('#surroundings').check();settle(p)
 check('Neighbouring-project shadows follow the existing toggle',p.evaluate('UPB_APP.renderer.state.surroundings&&UPB_APP.renderer.solarShadowAudit.bounds===UPB_APP.renderer.solarBounds.all') and 'included' in p.locator('#sunContextNote').inner_text())
 check('H&MC retains its genuinely translucent draw pass',p.evaluate('UPB_APP.renderer.meshes.filter(m=>m.transparent).length===12'))
 check('Removed infrastructure labels remain absent',p.locator('.model-label').evaluate_all('(es)=>es.every(e=>!/VIADUCT|COMMONWEALTH AVENUE WEST|GHIM MOH|ULU PANDAN CANAL|Roof garden \\/ MSCP/i.test(e.textContent))'))
 # Reframe from the west to make the afternoon sunlit facades easy to inspect.
 p.evaluate('''()=>{UPB_APP.setSurroundings(false);const r=UPB_APP.renderer;r.cam={target:[-15,39,-20],distance:450,az:-1.9,polar:.91,ortho:false};document.getElementById('viewName').textContent='Sun study · western facades';document.getElementById('viewSub').textContent='PERSPECTIVE';r.render();}''')
 p.locator('#sunModeButton').scroll_into_view_if_needed();settle(p)
 p.screenshot(path=str(OUT/'sun-april-4pm.png'),timeout=90000)
 selection(p,4,1110);p.screenshot(path=str(OUT/'sun-april-evening.png'),timeout=90000)
 with p.expect_download(timeout=90000) as dl:p.locator('#exportButton').click()
 check('PNG export filename includes the selected sun date/time','sun-Apr-1830' in dl.value.suggested_filename)
 dl.value.save_as(str(OUT/'sun-export.png'));check('Solar PNG export creates a nonempty image',(OUT/'sun-export.png').stat().st_size>10000)
 selection(p,4,960)
 # Unit mode stays independent of the sun settings, in either exit order.
 p.locator('#unitModeButton').click();point=bank_point(p);check('Original facade picking still finds unit #315',bool(point))
 box=p.locator('#modelCanvas').bounding_box();p.mouse.move(box['x']+point['x'],box['y']+point['y']);p.wait_for_function('!UPB_APP.unitMode.hoverFrame&&!document.getElementById("unitHover").hidden')
 check('Unit hover tooltip is retained during the sun study','#315' in p.locator('#unitHover').inner_text())
 p.mouse.click(box['x']+point['x'],box['y']+point['y']);settle(p)
 check('Unit Perspective opens under solar lighting',p.evaluate('UPB_APP.unitMode.phase==="view"&&UPB_APP.sunMode.active&&!!UPB_APP.renderer.solarLight'))
 fp=p.evaluate('structuredClone(UPB_APP.renderer.fp)')
 if p.locator('#sunHUDToggle').get_attribute('aria-expanded')=='false':p.locator('#sunHUDToggle').click()
 selection(p,6,630)
 check('Changing sunlight keeps the unit eye, bearing and lens fixed',p.evaluate('UPB_APP.renderer.fp')==fp)
 p.locator('#unitHUDToggle').click(force=True);settle(p)
 check('Unit HUD minimises independently of sun controls',p.locator('#unitHUDDetails').is_hidden() and p.locator('#sunHUDDetails').is_visible() and p.evaluate('UPB_APP.renderer.fp')==fp)
 p.locator('#unitExit').click(force=True);settle(p)
 check('Exiting Unit Perspective retains the new sun selection',p.evaluate('UPB_APP.unitMode.phase==="off"&&UPB_APP.sunMode.active&&UPB_APP.sunMode.month===6&&UPB_APP.sunMode.minutes===630&&UPB_APP.renderer.solarLight.azimuth===UPB_APP.sunMode.sample.azimuth'))
 p.locator('#unitModeButton').click();point=bank_point(p);box=p.locator('#modelCanvas').bounding_box();p.mouse.click(box['x']+point['x'],box['y']+point['y']);settle(p);fp=p.evaluate('structuredClone(UPB_APP.renderer.fp)')
 p.locator('#sunExit').click(force=True);settle(p)
 check('Exiting sun mode retains the current unit camera',p.evaluate('UPB_APP.unitMode.phase==="view"&&UPB_APP.renderer.solarLight===null') and p.evaluate('UPB_APP.renderer.fp')==fp)
 p.locator('#unitExit').click(force=True);settle(p)
 check('Exiting a unit after sun exit does not resurrect solar lighting',p.evaluate('UPB_APP.renderer.solarLight===null&&!UPB_APP.sunMode.active'))
 p.locator('#sunModeButton').click();p.locator('#sunTime').focus();p.keyboard.press('Escape');settle(p)
 check('Escape from the popup exits sun mode and restores focus',p.locator('#sunHUD').is_hidden() and p.locator('#sunModeButton').evaluate('(e)=>e===document.activeElement'))
 p.locator('#sunModeButton').click();p.locator('#resetButton').click();settle(p)
 check('Global Reset exits solar mode and returns to hidden-context default',p.evaluate('!UPB_APP.sunMode.active&&UPB_APP.renderer.solarLight===null&&!UPB_APP.renderer.state.surroundings'))
 check('Window fixes, logo and Lato remain',p.evaluate('UPB_APP.stats().fullHeightWindows===5050&&UPB_APP.stats().standardSideWindows===0') and p.locator('.brand-logo').evaluate('(e)=>e.complete&&e.naturalWidth>0') and 'Lato' in p.locator('body').evaluate('(e)=>getComputedStyle(e).fontFamily'))
 check('Desktop WebGL reports no pending errors',p.evaluate('UPB_APP.renderer.gl.getError()')==0)
 # Touch layout. Physical-device/browser-engine claims are intentionally excluded.
 mobile=b.new_page(viewport={'width':430,'height':932},is_mobile=True,has_touch=True,device_scale_factor=1,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1');load(mobile)
 mobile.locator('#menuToggle').click();mobile.locator('#sunModeButton').click();settle(mobile)
 check('Mobile entry closes sidebar and opens the sun popup',mobile.locator('#sunHUD').is_visible() and not mobile.locator('#sidebar').evaluate('(e)=>e.classList.contains("open")'))
 check('Popup fits the mobile viewport without page overflow',mobile.locator('#sunHUD').evaluate('(e)=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight;}') and mobile.evaluate('document.documentElement.scrollWidth<=innerWidth'))
 mb=mobile.locator('#sunTime').bounding_box();mobile.touchscreen.tap(mb['x']+mb['width']*.34,mb['y']+mb['height']/2);settle(mobile)
 check('Touch changes the time slider',mobile.locator('#sunTime').input_value()!='960')
 mobile.locator('#sunHUDToggle').tap();settle(mobile)
 check('Mobile minimisation keeps the study active',mobile.locator('#sunHUDDetails').is_hidden() and mobile.evaluate('UPB_APP.sunMode.active&&!!UPB_APP.renderer.solarLight'))
 mobile.screenshot(path=str(OUT/'sun-mobile-minimised.png'),timeout=90000)
 mobile.locator('#sunHUDToggle').tap();mobile.screenshot(path=str(OUT/'sun-mobile-expanded.png'),timeout=90000)
 mobile.locator('#menuToggle').click();mobile.locator('#unitModeButton').click()
 check('Existing mobile Unit Perspective advisory is retained',mobile.locator('#unitMobileNotice').is_visible())
 mobile.locator('#unitMobileNoticeOkay').click();settle(mobile)
 check('Sun lighting remains active during mobile unit picking',mobile.evaluate('UPB_APP.sunMode.active&&UPB_APP.unitMode.phase==="pick"') and mobile.locator('#sunHUDDetails').is_hidden())
 check('Mobile WebGL reports no pending errors',mobile.evaluate('UPB_APP.renderer.gl.getError()')==0)
 check('No JavaScript errors or missing local files',not errors and not missing,errors=errors,missing=missing)
 b.close();print('COMPLETE',len(results),'real-browser checks',flush=True)
