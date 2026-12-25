"""Real Chromium/WebGL checks. On headless Linux: DISPLAY=:99 python source/test-dover-alignment-browser.py"""
from pathlib import Path
from playwright.sync_api import sync_playwright
from urllib.parse import urlparse, unquote
import json, mimetypes, base64, os
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'source/dover-alignment-screenshots';OUT.mkdir(exist_ok=True)
tests=[];errors=[];missing=[]
def check(name,ok):
    tests.append({'test':name,'pass':bool(ok)});print(('PASS ' if ok else 'FAIL ')+name,flush=True)
    (ROOT/'source/dover-alignment-browser-tests.json').write_text(json.dumps({'method':'Real Chromium WebGL 2 via SwiftShader under Xvfb. Test pixel density reduced; external font downloads blocked. Not a renderer stub.','tests':tests,'errors':errors,'missingFiles':missing},indent=2))
    assert ok,name
def serve(route):
    u=urlparse(route.request.url)
    if u.netloc!='upb.local':route.fulfill(status=200,content_type='text/css',body='');return
    p=(ROOT/unquote(u.path).lstrip('/')).resolve()
    if not p.is_relative_to(ROOT) or not p.is_file():missing.append(str(p));route.fulfill(status=404,body='missing');return
    data=p.read_bytes()
    if p.name=='engine.js':data=data.decode().replace('this.dpr=Math.min(devicePixelRatio||1,1.5)','this.dpr=.45').replace('mode:0,shadows:true','mode:0,shadows:false').encode()
    route.fulfill(status=200,body=data,content_type=mimetypes.guess_type(str(p))[0] or 'application/octet-stream')
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=False,args=['--no-sandbox','--disable-gpu-sandbox','--ignore-gpu-blocklist','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
    p=b.new_page(viewport={'width':1600,'height':1000});p.route('**/*',serve);p.on('pageerror',lambda e:errors.append(str(e)));p.set_default_timeout(120000);p.emulate_media(reduced_motion='reduce')
    p.set_content((ROOT/'index.html').read_text().replace('<head>','<head><base href="http://upb.local/">'),wait_until='domcontentloaded');p.wait_for_function('window.UPB_READY||window.UPB_ERROR',timeout=120000)
    check('Actual WebGL2 viewer starts without an application error',p.evaluate('!!window.UPB_READY&&!window.UPB_ERROR&&!!UPB_APP.renderer.gl'))
    check('Surroundings still start hidden',not p.locator('#surroundings').is_checked() and p.evaluate('!UPB_APP.renderer.state.surroundings'))
    check('Removed labels do not exist in the scene or DOM',p.evaluate('''()=>{const bad=/VIADUCT|COMMONWEALTH AVENUE WEST|GHIM MOH/i;return UPB_APP.model.scene.labels.every(l=>!bad.test(l.text))&&[...document.querySelectorAll('.model-label')].every(e=>!bad.test(e.textContent));}'''))
    check('Only the seven Banks blocks are selectable',p.locator('.block-button').count()==7)
    check('Original corrected window totals remain',p.evaluate('UPB_APP.stats().fullHeightWindows===5050&&UPB_APP.stats().standardSideWindows===0'))
    p.locator('.surroundings-section .toggle-row').click();p.locator('#fitSurroundings').click()
    check('Surrounding projects remain switchable',p.evaluate('UPB_APP.renderer.state.surroundings'))
    check('No road labels reappear with context enabled',p.locator('.model-label').evaluate_all('(els)=>els.every(e=>!/VIADUCT|COMMONWEALTH AVENUE WEST|GHIM MOH/i.test(e.textContent))'))
    check('Dover station retains its non-interactive label',p.locator('.model-label.context').filter(has_text='DOVER MRT').count()==1)
    check('Runtime station midpoint matches the plaza rail coordinate',p.evaluate('''()=>{const a=UPB_APP.model.context.audit.stations[0];return Math.abs(a.midpointStation-a.plazaStation)<1e-8;}'''))
    check('Station surfaces cannot be selected as apartments',p.evaluate('!UPB_APP.unitMode.valid({block:110,category:17,normal:[1,0,0]})'))
    # Exercise Banks picking and the unchanged HUD using an actual projected ray.
    p.locator('#unitModeButton').click()
    pt=p.evaluate('''()=>{const a=UPB_APP,m=a.model,r=a.renderer,u=a.unitMode,p=m.data.pairs.find(p=>p.block==='58C'&&p.units.includes(315)),c=m.W(p.center),n=p.outward;r.cam={target:[c[0],m.F(23)+1.5,c[1]],distance:45,az:Math.atan2(n[0],n[1]),polar:1.55,ortho:false};r.render();for(const w of m.scene.windowAudit.filter(w=>w.block==='58C'&&w.unit===315&&w.level===23)){const q=r.project([w.position[0]+w.normal[0]*.08,w.position[1],w.position[2]+w.normal[1]*.08]);if(!q.visible)continue;const h=u.at(q.x,q.y);if(u.valid(h)&&u.describe(h).unit===315)return {x:q.x,y:q.y};}return null;}''')
    check('A real Banks façade ray still resolves #315',pt is not None)
    rc=p.locator('#modelCanvas').bounding_box();x,y=rc['x']+pt['x'],rc['y']+pt['y'];p.mouse.move(x,y);p.wait_for_function('!document.getElementById("unitHover").hidden')
    check('Hover tooltip still shows the unit number','#315' in p.locator('#unitHover').inner_text());p.mouse.click(x,y)
    check('Unit Perspective still opens',p.evaluate('UPB_APP.unitMode.phase==="view"&&!!UPB_APP.renderer.fp'))
    check('HUD retains the merged approximate level','Approx. level 23' in p.locator('#unitLocation').inner_text())
    camera=p.evaluate('JSON.stringify(UPB_APP.renderer.fp)');p.locator('#unitHUDToggle').click(force=True)
    check('HUD minimises without moving the viewpoint',p.locator('#unitHUDDetails').is_hidden() and p.evaluate('JSON.stringify(UPB_APP.renderer.fp)')==camera)
    p.locator('#unitHUDToggle').click(force=True)
    check('HUD restores without moving the viewpoint',p.locator('#unitHUDDetails').is_visible() and p.evaluate('JSON.stringify(UPB_APP.renderer.fp)')==camera)
    p.locator('#unitExit').click();check('Return to estate works',p.evaluate('UPB_APP.unitMode.phase==="off"&&!UPB_APP.renderer.fp'))
    # Actual delivered viewer export: station moved west, opposite the green plaza.
    p.evaluate('''()=>{const a=UPB_APP,r=a.renderer,st=a.model.context.audit.stations[0],c=st.midpoint,q=st.plazaMidpoint;r.dpr=.9;r.state.shadows=true;r.shadowDirty=true;r.resize();r.cam={target:[(c[0]+q[0])/2,8,(c[1]+q[1])/2],az:-.563,polar:.56,distance:255,ortho:false};document.getElementById('viewName').textContent='Dover MRT · aligned with plaza';r.render();}''')
    with p.expect_download(timeout=180000) as dl:p.locator('#exportButton').click()
    dl.value.save_as(str(OUT/'dover-plaza-alignment.png'))
    check('Save image exports the rendered relocation',(OUT/'dover-plaza-alignment.png').stat().st_size>30000)
    p.evaluate('''()=>{const a=UPB_APP,r=a.renderer,st=a.model.context.audit.stations[0],c=st.midpoint,q=st.plazaMidpoint;r.cam={target:[(c[0]+q[0])/2,0,(c[1]+q[1])/2],az:-.563,polar:.001,distance:180,ortho:true};r.render();document.getElementById('viewName').textContent='Dover MRT · plan alignment';document.getElementById('viewSub').textContent='ORTHOGRAPHIC';}''')
    with p.expect_download(timeout=180000) as dl:p.locator('#exportButton').click()
    dl.value.save_as(str(OUT/'dover-plaza-plan.png'))
    check('Plan inspection exports the aligned station and bridge',(OUT/'dover-plaza-plan.png').stat().st_size>30000)
    check('Removed labels remain absent after exports and camera changes',p.locator('.model-label').evaluate_all('(els)=>els.every(e=>!/VIADUCT|COMMONWEALTH AVENUE WEST|GHIM MOH/i.test(e.textContent))'))
    check('No pending WebGL errors',p.evaluate('UPB_APP.renderer.gl.getError()')==0)
    p.locator('#resetButton').click();check('Reset restores hidden surroundings',p.evaluate('!UPB_APP.renderer.state.surroundings'))
    check('No missing packaged resources or JavaScript exceptions',not errors and not missing)
    b.close();print('COMPLETE',len(tests),'browser checks',flush=True)
