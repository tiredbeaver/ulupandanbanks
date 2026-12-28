"""Real WebGL2 + real fetch/PATCH/EventSource, against a local test double only.
Run: xvfb-run -a python source/test-remaining-browser.py
No production availability records are written or seeded by these tests.
"""
from pathlib import Path
from urllib.parse import urlparse,unquote
from playwright.sync_api import sync_playwright
from availability_test_server import MockDatabase
import json,mimetypes,time
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'source/remaining-screenshots';OUT.mkdir(exist_ok=True)
checks=[];errors=[];missing=[];db=MockDatabase()
def check(name,ok,**info):
 checks.append({'test':name,'pass':bool(ok),**info});print(('PASS ' if ok else 'FAIL ')+name,flush=True)
 (ROOT/'source/remaining-browser-tests.json').write_text(json.dumps({'method':'Real Chromium WebGL2 / SwiftShader under Xvfb; real native fetch, PATCH and EventSource against local REST/SSE test double. Production endpoint not mutated. Test DPR 0.45 and shadow map 512; external fonts blocked.','checks':checks,'errors':errors,'missingFiles':missing},indent=2))
 if not ok:raise AssertionError(name)
def serve(route):
 u=urlparse(route.request.url)
 if u.hostname=='127.0.0.1':route.continue_();return
 if u.netloc!='upb.local':route.fulfill(status=200,content_type='text/css',body='');return
 p=(ROOT/unquote(u.path).lstrip('/')).resolve()
 if not p.is_relative_to(ROOT) or not p.is_file():missing.append(str(p));route.fulfill(status=404,body='Missing');return
 data=p.read_bytes()
 if p.name=='engine.js':data=data.decode().replace('this.dpr=Math.min(devicePixelRatio||1,1.5)','this.dpr=.45').replace('this.shadowSize=2048','this.shadowSize=512').encode()
 route.fulfill(status=200,body=data,content_type=mimetypes.guess_type(str(p))[0] or 'application/octet-stream')
def load(p):
 p.route('**/*',serve);p.on('pageerror',lambda e:errors.append(str(e)));p.set_default_timeout(60000);p.emulate_media(reduced_motion='reduce')
 conf={'databaseURL':db.url,'path':'availability','pollIntervalMs':8000,'streamRetryMs':1200,'requestTimeoutMs':2500}
 html=(ROOT/'index.html').read_text().replace('<head>','<head><base href="http://upb.local/"><script>window.UPB_AVAILABILITY_CONFIG='+json.dumps(conf)+'</script>')
 p.set_content(html,wait_until='domcontentloaded');p.wait_for_function('window.UPB_READY||window.UPB_ERROR',timeout=120000)
 check('Full model starts with actual WebGL2',p.evaluate('!!window.UPB_READY&&!window.UPB_ERROR&&UPB_APP.renderer.gl instanceof WebGL2RenderingContext'),error=p.evaluate('window.UPB_ERROR||null'))
def settle(p):p.wait_for_function('UPB_APP.remainingMode.store.pending.size===0');p.evaluate('UPB_APP.renderer.render()')
def wait_live(p):p.wait_for_function('UPB_APP.remainingMode.store.status==="live"')
def lighting(p):return p.evaluate('UPB_APP.renderer.availabilityLighting')
def count(p):return p.evaluate('UPB_APP.remainingMode.store.count()')
def glow_ids(p):return p.evaluate('UPB_APP.renderer.availabilityLighting.availableKeys')
def cell(p,id):return p.locator(f'.availability-cell[data-unit-key="{id}"]')
def select_block(p,block):p.locator('#availabilityBlock').select_option(block)
def masks(p):return p.evaluate('''()=>{const r=UPB_APP.renderer,g=r.gl;let bad=0,lit=0,mapped=0,contextLit=0,units={};for(const m of r.meshes){if(!m.glazingRefs?.length)continue;const bytes=new Float32Array(m.instanceData.length);g.bindBuffer(g.ARRAY_BUFFER,m.instanceBuffer);g.getBufferSubData(g.ARRAY_BUFFER,0,bytes);for(const a of m.glazingRefs){if(bytes[a.offset]!==m.instanceData[a.offset])bad++;if(a.unitKey)mapped++;if(bytes[a.offset]>.5){lit++;if(m.block>=100)contextLit++;if(a.unitKey)units[a.unitKey]=(units[a.unitKey]||0)+1;}}}return {bad,lit,mapped,contextLit,units,error:g.getError()};}''')
def enter_unit(p):return p.evaluate('''()=>{const a=UPB_APP,m=a.model,r=a.renderer,p=m.data.pairs.find(p=>p.block==='58A'&&p.units.includes(281)),c=m.W(p.center),n=p.outward;r.cam={target:[c[0],12,c[1]],distance:49,az:Math.atan2(n[0],n[1]),polar:1.47,ortho:false};r.render();for(const w of p.windows){const q=m.W(w.position),nn=w.normal,u=w.tangent,v=r.project([q[0]+u[0]*w.width*.23+nn[0]*.076,m.F(3)+2.1,q[1]+u[1]*w.width*.23+nn[1]*.076]),h=a.unitMode.at(v.x,v.y);if(a.unitMode.valid(h)){a.unitMode.enter(h);r.render();return true;}}return false;}''')
def preview_note(p):p.evaluate('''()=>{let d=document.createElement('div');d.id='qaFixture';d.textContent='PREVIEW · LOCAL TEST AVAILABILITY · NOT LIVE DATABASE DATA';d.style.cssText='position:fixed;left:330px;bottom:15px;z-index:100;background:#fff8e6;padding:7px 11px;color:#786331;font:10px Lato,Arial;border:1px solid #c9b990;border-radius:3px;pointer-events:none';document.body.append(d)}''')
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=False,args=['--no-sandbox','--disable-gpu-sandbox','--ignore-gpu-blocklist','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
  p=b.new_page(viewport={'width':1600,'height':1050},device_scale_factor=1);load(p);wait_live(p)
  check('Page load reads a live snapshot without writing defaults',count(p)==0 and not any(x['method']=='PATCH' for x in db.requests))
  check('Native EventSource delivers a live connection',p.evaluate('UPB_APP.remainingMode.store.stream instanceof EventSource') and len(db.clients)>=1)
  check('Sidebar order is Sun → Remaining → Explore → Representation',p.locator('#sidebar .control-section h2').all_inner_texts().index('Sun direction')+1==p.locator('#sidebar .control-section h2').all_inner_texts().index('Remaining units') and p.locator('#sidebar .control-section h2').all_inner_texts().index('Remaining units')+1==p.locator('#sidebar .control-section h2').all_inner_texts().index('Explore a block'))
  camera=p.evaluate('structuredClone(UPB_APP.renderer.cam)');p.locator('#remainingModeButton').click();p.evaluate('UPB_APP.renderer.render()')
  check('Entry fixes lighting to April 6:30 pm without moving camera',p.evaluate('UPB_APP.remainingMode.active&&UPB_APP.remainingMode.fixedSample.month===4&&UPB_APP.renderer.solarLight.minutes===1110') and p.evaluate('UPB_APP.renderer.cam')==camera)
  check('Empty database lights no windows, replacing the decorative 20% pattern',lighting(p)['illuminatedGlazing']==0)
  check('All 5,050 Banks glazings have editable ownership',lighting(p)['mappedGlazing']==5050)
  p.locator('#editAvailability').click();check('Edit button reveals block dropdown',p.locator('#availabilityBlock').is_visible() and not p.locator('#availabilityGridPanel').is_visible())
  check('Dropdown includes only the seven requested Banks blocks',p.locator('#availabilityBlock option').all_text_contents()[1:]==['57A','57B','57C','57D','58A','58B','58C'])
  for block,total in [('57A',358),('57B',80),('57C',80),('57D',358),('58A',48),('58B',48),('58C',358)]:
   select_block(p,block);check(block+' grid contains exactly its residential flats',p.locator('.availability-cell').count()==total)
  check('Grid descends from floor 44 and uses ascending stacks',p.locator('#availabilityGrid tbody tr').first.get_attribute('data-floor')=='44' and [x.split('\n')[0] for x in p.locator('#availabilityGrid thead th').all_text_contents()][1:]==['3054-room','3074-room','3094-room','3114-room','3134-room','3154-room','3173-room','3193-room','3214-room','3234-room'])
  check('Terraces and non-residential floor cells are not editable',p.locator('tr[data-floor="17"] button, tr[data-floor="34"] button, tr[data-floor="1"] button').count()==0)
  check('Short wings have no phantom upper-floor flats',cell(p,'58C/35/315').count()==0 and cell(p,'58C/7/321').count()==0)
  cell(p,'58C/23/315').click();settle(p)
  check('Click writes exactly one unit and lights its four glazings',db.snapshot()['58C']['23']['315']['available'] is True and glow_ids(p)==['58C/23/315'] and lighting(p)['illuminatedGlazing']==4)
  check('Cell is filled and has an accessible pressed state',cell(p,'58C/23/315').get_attribute('aria-pressed')=='true' and 'is-available' in cell(p,'58C/23/315').get_attribute('class'))
  gpu=masks(p);check('Actual GPU mask illuminates only the selected flat',gpu['units']=={'58C/23/315':4} and gpu['bad']==0 and gpu['contextLit']==0 and gpu['error']==0,sample=gpu)
  check('Adjacent levels and stacks stay unlit','58C/22/315' not in gpu['units'] and '58C/23/313' not in gpu['units'])
  cell(p,'58C/23/315').click();settle(p);check('Second click writes false and extinguishes the unit',db.snapshot()['58C']['23']['315']['available'] is False and lighting(p)['illuminatedGlazing']==0)
  db.put('58A/3/281',{'available':True});p.wait_for_function('UPB_APP.remainingMode.store.getValue("58A/3/281")');p.wait_for_function('UPB_APP.renderer.availabilityLighting.illuminatedGlazing===4')
  check('External native SSE update changes lights without reloading',lighting(p)['illuminatedGlazing']==4)
  select_block(p,'58A');check('Half-height windows and central windows illuminate together for one flat',cell(p,'58A/3/281').get_attribute('aria-pressed')=='true' and masks(p)['units']=={'58A/3/281':4})
  db.put('58C/23/315',{'status':'Available'});p.wait_for_function('UPB_APP.remainingMode.store.count()===2');check('Existing Available string/status records are honoured',lighting(p)['illuminatedGlazing']==8)
  db.put('58C/23/315',None);p.wait_for_function('UPB_APP.remainingMode.store.count()===1');check('Deleting a remote record makes the flat unavailable',lighting(p)['illuminatedGlazing']==4)
  select_block(p,'58A');cell(p,'58A/8/273').focus();cell(p,'58A/8/273').press('ArrowRight');check('Grid arrow keys move to the next valid stack without orbiting',p.evaluate('document.activeElement.dataset.unitKey')=='58A/8/275' and p.evaluate('UPB_APP.renderer.cam')==camera)
  fp=p.evaluate('structuredClone(UPB_APP.renderer.cam)');p.locator('#remainingHUDToggle').click();check('Minimise keeps lights, data and camera unchanged',p.locator('#remainingHUDDetails').is_hidden() and p.locator('#remainingExit').is_visible() and lighting(p)['illuminatedGlazing']==4 and p.evaluate('UPB_APP.renderer.cam')==fp)
  p.locator('#remainingHUDToggle').click();check('Expand restores the same block grid',p.locator('#availabilityBlock').input_value()=='58A' and cell(p,'58A/3/281').is_visible())
  p.locator('#surroundings').check(force=True);p.evaluate('UPB_APP.renderer.render()');check('Shown neighbours remain unlit in availability mode',masks(p)['contextLit']==0 and p.evaluate('UPB_APP.renderer.state.surroundings'))
  db.delay_write=.7;cell(p,'58A/4/281').click();check('Pending cell shows saving and blocks duplicate clicks',cell(p,'58A/4/281').is_disabled() and cell(p,'58A/4/281').get_attribute('aria-busy')=='true');settle(p);db.delay_write=0
  db.deny_write=True;cell(p,'58A/5/281').click();settle(p);check('Rejected save reverts cell and glow; error is visible',cell(p,'58A/5/281').get_attribute('aria-pressed')=='false' and '58A/5/281' not in glow_ids(p) and p.evaluate('UPB_APP.remainingMode.store.writeDenied') and 'denied' in p.locator('#remainingConnection').inner_text().lower())
  db.deny_write=False;p.locator('#availabilityRetry').click();wait_live(p);check('Reconnect restores editing after permissions recover',not cell(p,'58A/5/281').is_disabled())
  # A second actual viewer confirms independent initial fetch + live propagation.
  m=b.new_page(viewport={'width':430,'height':932},device_scale_factor=1,is_mobile=True,has_touch=True);load(m);wait_live(m)
  check('A fresh viewer loads existing records',count(m)==count(p)==2)
  m.locator('#menuToggle').tap();m.locator('#remainingModeButton').tap();m.locator('#editAvailability').tap();select_block(m,'58A')
  cell(p,'58A/6/281').click();settle(p);m.wait_for_function('UPB_APP.remainingMode.store.getValue("58A/6/281")');check('Two viewers synchronise one edit via native SSE',cell(m,'58A/6/281').get_attribute('aria-pressed')=='true' and lighting(m)['illuminatedGlazing']==12)
  check('Mobile popup fits and document does not overflow',m.locator('#remainingHUD').evaluate('(e)=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight;}') and m.evaluate('document.documentElement.scrollWidth<=innerWidth'))
  check('Mobile grid scrolls horizontally inside its panel',m.locator('#availabilityGridScroll').evaluate('(e)=>e.scrollWidth>e.clientWidth'))
  m.screenshot(path=str(OUT/'remaining-mobile.png'),timeout=90000)
  m.locator('#remainingHUDToggle').tap();check('Mobile minimise retains live lighting and visible exit',m.locator('#remainingHUDDetails').is_hidden() and m.locator('#remainingExit').is_visible() and lighting(m)['illuminatedGlazing']==12)
  m.locator('#remainingHUDToggle').tap();check('Mobile restore retains edited state',cell(m,'58A/6/281').get_attribute('aria-pressed')=='true')
  m.close()
  # Pixel fixture for the self-lit mask uses the actual model, selected low-rise.
  p.evaluate('''()=>{const a=UPB_APP,m=a.model,p=m.data.pairs.find(p=>p.block==='58A'&&p.units.includes(281)),q=m.W(p.center),n=p.outward,r=a.renderer;r.cam={target:[q[0],13,q[1]],distance:84,az:Math.atan2(n[0],n[1]),polar:1.22,ortho:false};r.render();}''')
  baselinehash=p.evaluate('UPB_APP.renderer.canvas.toDataURL().length');p.evaluate('UPB_APP.renderer.setAvailabilityWindows(new Set());UPB_APP.renderer.render()');offhash=p.evaluate('UPB_APP.renderer.canvas.toDataURL().length');p.evaluate('UPB_APP.remainingMode.lastLightingSignature=null;UPB_APP.remainingMode.applyWindows();UPB_APP.renderer.render()')
  check('Available-flat illumination changes actual rendered pixels',baselinehash!=offhash)
  p.locator('#remainingHUDToggle').click();p.locator('#unitModeButton').click();check('Unit Perspective still picks real glazed facades',enter_unit(p));fp=p.evaluate('structuredClone(UPB_APP.renderer.fp)')
  db.put('58A/2/281',{'available':True});p.wait_for_function('UPB_APP.remainingMode.store.count()===4');check('Database updates do not move a unit-view camera',p.evaluate('UPB_APP.renderer.fp')==fp and lighting(p)['illuminatedGlazing']==16)
  p.locator('#unitExit').click(force=True);check('Unit exit keeps availability lighting active',p.evaluate('UPB_APP.remainingMode.active&&UPB_APP.unitMode.phase==="off"') and lighting(p)['illuminatedGlazing']==16)
  p.locator('#remainingExit').click(force=True);check('Exit restores studio light and the original Sun window mask',p.evaluate('UPB_APP.renderer.solarLight===null&&UPB_APP.renderer.availabilityLighting===null') and masks(p)['lit']==2196)
  p.locator('#sunModeButton').click();p.evaluate('UPB_APP.sunMode.setSelection(7,1080,true);UPB_APP.sunMode.setMinimised(true)');p.locator('#remainingModeButton').click();check('Remaining temporarily suspends Sun direction',p.evaluate('UPB_APP.remainingMode.active&&!UPB_APP.sunMode.active&&UPB_APP.renderer.solarLight.minutes===1110'))
  p.locator('#remainingExit').click();check('Exit restores the previous month/time and minimised Sun popup',p.evaluate('UPB_APP.sunMode.active&&UPB_APP.sunMode.month===7&&UPB_APP.sunMode.minutes===1080&&UPB_APP.sunMode.minimised&&UPB_APP.renderer.availabilityLighting===null'))
  p.locator('#remainingModeButton').click();p.locator('#sunModeButton').click();check('Explicit Sun entry releases availability lighting without a mode conflict',p.evaluate('UPB_APP.sunMode.active&&!UPB_APP.remainingMode.active&&UPB_APP.renderer.availabilityLighting===null'))
  p.locator('#sunExit').click(force=True);p.locator('#remainingModeButton').click();
  p.locator('#sourcesButton').click();p.locator('[data-source="plan"]').click();p.locator('#showPlanButton').click();check('Registered plan controls still work with availability mode',p.locator('#hidePlanButton').is_visible() and p.evaluate('UPB_APP.remainingMode.active'))
  p.locator('#hidePlanButton').click();p.locator('#closeSources').click();check('Hide plan preserves the selected availability masks',lighting(p)['illuminatedGlazing']==16)
  # Preview uses an explicitly labelled test snapshot, not real availability.
  for floor,stack in [(3,273),(5,275),(4,279),(2,283),(7,285),(5,287)]:db.put(f'58A/{floor}/{stack}',{'available':True})
  p.wait_for_function('UPB_APP.remainingMode.store.count()===10');p.evaluate('UPB_APP.remainingMode.setMinimised(false);UPB_APP.remainingMode.setEditing(true);UPB_APP.remainingMode.setBlock("58A")')
  p.evaluate('''()=>{const r=UPB_APP.renderer;r.cam={target:[-100,13,-105],distance:155,az:2.82,polar:1.15,ortho:false};r.render()}''')
  p.locator('#remainingModeButton').scroll_into_view_if_needed();preview_note(p);p.screenshot(path=str(OUT/'remaining-editor.png'),timeout=90000)
  p.locator('#remainingHUDToggle').click();p.evaluate('UPB_APP.setView("canal",true)');p.screenshot(path=str(OUT/'remaining-overview.png'),timeout=90000)
  with p.expect_download(timeout=90000) as download:p.locator('#exportButton').click()
  download.value.save_as(str(OUT/'remaining-test-export.png'))
  check('Image export includes availability caption and filename',download.value.suggested_filename.endswith('-remaining-units.png') and '10 available' in p.evaluate('UPB_APP.remainingMode.exportCaption()'))
  p.evaluate('document.getElementById("qaFixture")?.remove()');p.locator('#remainingHUDToggle').click();p.locator('#remainingHUDToggle').focus();p.keyboard.press('Escape');check('Escape from availability panel exits only that mode',p.evaluate('!UPB_APP.remainingMode.active'))
  p.locator('#remainingModeButton').click();p.locator('#resetButton').click();check('Reset clears lighting modes, retaining shared records',p.evaluate('!UPB_APP.remainingMode.active&&!UPB_APP.sunMode.active&&UPB_APP.renderer.solarLight===null') and count(p)==10)
  check('Default surroundings visibility remains off after reset',not p.evaluate('UPB_APP.renderer.state.surroundings'))
  check('No missing source assets, uncaught JavaScript or WebGL errors',not errors and not missing and p.evaluate('UPB_APP.renderer.gl.getError()')==0)
  p.close()
  # Read-denied UI must not confuse no data with a genuine zero-availability snapshot.
  db.deny_read=True;failure=b.new_page(viewport={'width':1280,'height':900});load(failure);failure.wait_for_function('UPB_APP.remainingMode.store.status==="denied"')
  failure.locator('#remainingModeButton').click();failure.locator('#editAvailability').click();select_block(failure,'57B')
  check('Read permission error is explicit, not silently a sold-out result',failure.locator('#remainingCount').inner_text()=='—' and 'permission' in failure.locator('#remainingConnection').inner_text().lower())
  check('Read failure keeps every window unlit and disables editing',lighting(failure)['illuminatedGlazing']==0 and failure.locator('.availability-cell:not(:disabled)').count()==0)
  db.deny_read=False;failure.locator('#availabilityRetry').click();wait_live(failure);check('Recovery loads existing database state without seeding defaults',count(failure)==10 and failure.locator('#remainingCount').inner_text()=='10')
  check('All writes are narrow per-unit PATCH requests',all(x['path'].count('/')==4 and x['method']=='PATCH' for x in db.requests if x['method']=='PATCH'))
  b.close()
 print('COMPLETE',len(checks),'browser checks',flush=True)
finally:db.close()
