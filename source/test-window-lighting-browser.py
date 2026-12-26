"""Real Chromium/WebGL2 tests. Run: xvfb-run -a python source/test-window-lighting-browser.py"""
from pathlib import Path
from urllib.parse import urlparse,unquote
from playwright.sync_api import sync_playwright
import json,mimetypes
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'source/window-lighting-screenshots';OUT.mkdir(exist_ok=True)
checks=[];errors=[];missing=[]
def check(name,ok,**info):
 checks.append({'test':name,'pass':bool(ok),**info});print(('PASS ' if ok else 'FAIL ')+name,flush=True)
 (ROOT/'source/window-lighting-browser-tests.json').write_text(json.dumps({'method':'Real Chromium/WebGL2 SwiftShader under Xvfb. Reduced test rendering density; external fonts blocked.','checks':checks,'errors':errors,'missingFiles':missing},indent=2))
 if not ok:raise AssertionError(name)
def serve(route):
 u=urlparse(route.request.url)
 if u.netloc!='upb.local':route.fulfill(status=200,content_type='text/css',body='');return
 p=(ROOT/unquote(u.path).lstrip('/')).resolve()
 if not p.is_relative_to(ROOT) or not p.is_file():missing.append(str(p));route.fulfill(status=404,body='Missing');return
 data=p.read_bytes()
 if p.name=='engine.js':data=data.decode().replace('this.dpr=Math.min(devicePixelRatio||1,1.5)','this.dpr=.70').encode()
 route.fulfill(status=200,body=data,content_type=mimetypes.guess_type(str(p))[0] or 'application/octet-stream')
def load(p):
 p.route('**/*',serve);p.on('pageerror',lambda e:errors.append(str(e)));p.set_default_timeout(90000);p.emulate_media(reduced_motion='reduce')
 p.set_content((ROOT/'index.html').read_text().replace('<head>','<head><base href="http://upb.local/">'),wait_until='domcontentloaded')
 p.wait_for_function('window.UPB_READY||window.UPB_ERROR',timeout=120000)
 check('Viewer starts with genuine WebGL2',p.evaluate('!!window.UPB_READY&&!window.UPB_ERROR&&UPB_APP.renderer.gl instanceof WebGL2RenderingContext'),error=p.evaluate('window.UPB_ERROR||null'))
def draw(p):p.evaluate('()=>{UPB_APP.sunMode.flush();UPB_APP.renderer.render()}')
def select(p,minute,month=4):p.evaluate('([m,t])=>UPB_APP.sunMode.setSelection(m,t,true)',[month,minute]);draw(p)
def uniform(p):return p.evaluate('()=>{const r=UPB_APP.renderer;return !!r.gl.getUniform(r.main,r.u(r.main,"uWindowLights"));}')
def image_hash(p):return p.evaluate('''()=>{const r=UPB_APP.renderer,g=r.gl,c=r.canvas;r.render();const a=new Uint8Array(c.width*c.height*4);g.readPixels(0,0,c.width,c.height,g.RGBA,g.UNSIGNED_BYTE,a);let h=2166136261;for(let i=0;i<a.length;i+=13)h=Math.imul(h^a[i],16777619);return h>>>0;}''')
def enter_unit(p):return p.evaluate('''()=>{const a=UPB_APP,m=a.model,r=a.renderer,p=m.data.pairs.find(p=>p.block==='58A'&&p.units.includes(281)),c=m.W(p.center),n=p.outward;r.cam={target:[c[0],12,c[1]],distance:49,az:Math.atan2(n[0],n[1]),polar:1.47,ortho:false};r.render();for(const w of p.windows){const q=m.W(w.position),nn=w.normal,u=w.tangent,v=r.project([q[0]+u[0]*w.width*.23+nn[0]*.076,m.F(3)+2.1,q[1]+u[1]*w.width*.23+nn[1]*.076]),h=a.unitMode.at(v.x,v.y);if(a.unitMode.valid(h)){a.unitMode.enter(h);r.render();return true;}}return false;}''')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=False,args=['--no-sandbox','--disable-gpu-sandbox','--ignore-gpu-blocklist','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':1600,'height':1050},device_scale_factor=1);load(p)
 check('Default studio mode has no window emission',not uniform(p) and p.evaluate('UPB_APP.renderer.solarLight===null'))
 check('Residential selection matches the actual geometry audit',p.evaluate('UPB_APP.renderer.windowLighting.total===10978&&UPB_APP.renderer.windowLighting.illuminated===2196'))
 studio=image_hash(p);cam=p.evaluate('structuredClone(UPB_APP.renderer.cam)');p.locator('#sunModeButton').click();draw(p)
 check('April 4pm default remains unlit',not uniform(p) and 'off' in p.locator('#sunWindowNote').inner_text())
 for minute,want in [(420,True),(480,True),(485,False),(1075,False),(1080,True),(1140,True)]:
  select(p,minute);check(f'Live GPU gate at {minute//60:02}:{minute%60:02} is {want}',uniform(p)==want)
 check('Time changes do not move the camera',p.evaluate('UPB_APP.renderer.cam')==cam)
 selection=p.evaluate('JSON.stringify(UPB_APP.renderer.windowLighting.selected)')
 select(p,450,12);check('Morning month change keeps identical window selection',p.evaluate('JSON.stringify(UPB_APP.renderer.windowLighting.selected)')==selection and uniform(p))
 select(p,1110,6);check('Evening month change keeps identical window selection',p.evaluate('JSON.stringify(UPB_APP.renderer.windowLighting.selected)')==selection and uniform(p))
 p.locator('#sunHUDToggle').click();draw(p);check('Minimise keeps lights active',p.locator('#sunHUDDetails').is_hidden() and uniform(p))
 p.locator('#sunHUDToggle').click();draw(p);check('Expand keeps time and lights',p.locator('#sunHUDDetails').is_visible() and uniform(p))
 p.locator('#sunExit').click();draw(p);check('Exit disables emission and restores exact studio pixels',not uniform(p) and image_hash(p)==studio)
 fixture=p.evaluate('''()=>{
  const U=UPB,c=document.createElement('canvas');c.style.cssText='position:fixed;left:-2000px;top:0;width:600px;height:240px';document.body.append(c);
  const sc=new U.Scene();for(let i=0;i<5;i++)sc.box([(i-2)*4,2,0],[2.5,3,.06],'#2d3a3d',2,1,1);
  const r=new U.Renderer(c,sc);r.dpr=1;r.resize();r.cam={target:[0,2,0],distance:12,az:0,polar:Math.PI/2,ortho:true};r.shadowAvailable=false;
  const pixels=()=>{r.render();return Array.from({length:5},(_,i)=>{const q=r.project([(i-2)*4+.22,2.23,.031]),v=new Uint8Array(4);r.gl.readPixels(Math.round(q.x*c.width/c.clientWidth),c.height-1-Math.round(q.y*c.height/c.clientHeight),1,1,r.gl.RGBA,r.gl.UNSIGNED_BYTE,v);return [...v];});};
  const light=U.Solar.sample(1,420).lighting;r.setSolarLight({...light,windowLightsActive:false});const off=pixels();r.setSolarLight({...light,windowLightsActive:true});const on=pixels();
  const selected=r.windowLighting.selected[0].index,glError=r.gl.getError();c.remove();return {selected,off,on,glError};
 }''')
 i=fixture['selected'];on=fixture['on'];off=fixture['off']
 check('Selected glazing emits light without any direct sun',sum(on[i][:3])>sum(off[i][:3])+250,pixels=fixture)
 check('Emissive colour is warm',on[i][0]>on[i][1]>on[i][2])
 check('Unselected glazings are pixel-identical',all(on[j]==off[j] for j in range(5) if j!=i))
 check('GPU fixture has no WebGL errors',fixture['glError']==0)
 p.locator('#sunModeButton').click();select(p,1140,4)
 p.evaluate('''()=>{const r=UPB_APP.renderer;r.cam={target:[-17,39,-15],distance:420,az:2.82,polar:1.11,ortho:false};r.render();}''')
 lights_on=image_hash(p);p.evaluate('()=>{UPB_APP.renderer.solarLight.windowLightsActive=false;UPB_APP.renderer.render()}');lights_off=image_hash(p);draw(p)
 check('Actual estate pixels show the new illumination',lights_on!=lights_off)
 p.locator('#sunModeButton').scroll_into_view_if_needed();p.screenshot(path=str(OUT/'evening-window-lights.png'),timeout=90000)
 p.locator('#surroundings').check(force=True);draw(p)
 check('Neighbour visibility preserves fixed selection',p.evaluate('UPB_APP.renderer.state.surroundings') and p.evaluate('JSON.stringify(UPB_APP.renderer.windowLighting.selected)')==selection)
 check('HMC keeps the translucent draw pass',p.evaluate('UPB_APP.renderer.meshes.filter(x=>x.transparent).length===12'))
 p.evaluate('''()=>{const a=UPB_APP,m=a.model,p=m.data.pairs.find(p=>p.block==='58A'&&p.units.includes(281)),q=m.W(p.center),n=p.outward,r=a.renderer;r.cam={target:[q[0],13,q[1]],distance:78,az:Math.atan2(n[0],n[1]),polar:1.22,ortho:false};r.render();}''')
 p.screenshot(path=str(OUT/'lowrise-window-lights.png'),timeout=90000)
 p.locator('#unitModeButton').click();check('Real facade picking works with glowing windows',enter_unit(p));draw(p);fp=p.evaluate('structuredClone(UPB_APP.renderer.fp)')
 select(p,485);check('Lights switch off without moving unit camera',not uniform(p) and p.evaluate('UPB_APP.renderer.fp')==fp)
 select(p,480);check('Inclusive 8am lights switch on without moving unit camera',uniform(p) and p.evaluate('UPB_APP.renderer.fp')==fp)
 p.locator('#unitHUDToggle').click(force=True);draw(p);check('Unit HUD minimise preserves emission',uniform(p))
 p.locator('#unitExit').click(force=True);draw(p);check('Unit exit retains sunlight and lights',uniform(p) and p.evaluate('UPB_APP.sunMode.active&&UPB_APP.unitMode.phase==="off"'))
 p.locator('#sourcesButton').click();p.locator('[data-source="plan"]').click();p.locator('#showPlanButton').click();draw(p)
 check('Source-plan show/hide button remains available',p.locator('#hidePlanButton').is_visible() and p.evaluate('UPB_APP.renderer.state.plan'))
 p.locator('#hidePlanButton').click();draw(p);p.locator('#closeSources').click();check('Hiding source plan preserves sunlight',not p.evaluate('UPB_APP.renderer.state.plan') and uniform(p))
 check('Latest header and four viewpoints retained','Interactive models are best viewed' in p.locator('.header-middle').inner_text() and p.locator('.preset-grid .preset').count()==4 and p.locator('[data-source="notes"]').count()==0)
 check('Export caption records active window lights','window lights on' in p.evaluate('UPB_APP.sunMode.exportCaption()'))
 p.locator('#sunExit').click(force=True);draw(p);check('Final exit disables all emission',not uniform(p))
 check('Desktop WebGL reports no errors',p.evaluate('UPB_APP.renderer.gl.getError()')==0)
 m=b.new_page(viewport={'width':430,'height':932},device_scale_factor=1,is_mobile=True,has_touch=True);load(m)
 check('Fresh mobile page builds the same fixed selection',m.evaluate('JSON.stringify(UPB_APP.renderer.windowLighting.selected)')==selection)
 m.locator('#menuToggle').tap();m.locator('#sunModeButton').tap();select(m,420,4)
 check('Mobile sunrise lights work and popup fits',uniform(m) and m.locator('#sunHUD').evaluate('(e)=>{const r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth;}'))
 m.locator('#sunHUDToggle').tap();draw(m);check('Touch minimise preserves window lights',uniform(m) and m.locator('#sunHUDDetails').is_hidden())
 m.locator('#sunHUDToggle').tap();draw(m);check('Touch expand preserves window lights',uniform(m) and m.locator('#sunHUDDetails').is_visible())
 m.screenshot(path=str(OUT/'mobile-window-lights.png'),timeout=90000)
 check('Mobile has no horizontal overflow',m.evaluate('document.documentElement.scrollWidth<=innerWidth'))
 check('No JavaScript errors or missing local files',not errors and not missing,errors=errors,missing=missing)
 b.close();print('COMPLETE',len(checks),'real browser checks',flush=True)
