"""Real Chromium/WebGL2 checks. Run: xvfb-run -a python source/test-lowrise-browser.py"""
from pathlib import Path
from urllib.parse import urlparse,unquote
from playwright.sync_api import sync_playwright
import json,mimetypes
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'source/lowrise-window-screenshots';OUT.mkdir(exist_ok=True)
checks=[];errors=[];missing=[]
def check(name,ok,**detail):
    checks.append({'test':name,'pass':bool(ok),**detail})
    print(('PASS ' if ok else 'FAIL ')+name,flush=True)
    (ROOT/'source/lowrise-browser-tests.json').write_text(json.dumps({'method':'Actual Chromium WebGL2 / SwiftShader under Xvfb; external font requests blocked. Geometry renderer not stubbed.','tests':checks,'errors':errors,'missing':missing},indent=2))
    if not ok: raise AssertionError(name)
def serve(route):
    u=urlparse(route.request.url)
    if u.netloc!='upb.local': route.fulfill(status=200,content_type='text/css',body='');return
    f=(ROOT/unquote(u.path).lstrip('/')).resolve()
    if not f.is_relative_to(ROOT) or not f.is_file():missing.append(str(f));route.fulfill(status=404,body='missing');return
    route.fulfill(status=200,body=f.read_bytes(),content_type=mimetypes.guess_type(str(f))[0] or 'application/octet-stream')
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=False,args=['--no-sandbox','--disable-gpu-sandbox','--ignore-gpu-blocklist','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
    p=b.new_page(viewport={'width':1536,'height':1030},device_scale_factor=1);p.set_default_timeout(60000)
    p.route('**/*',serve);p.on('pageerror',lambda e:errors.append(str(e)));p.emulate_media(reduced_motion='reduce')
    p.set_content((ROOT/'index.html').read_text().replace('<head>','<head><base href="http://upb.local/">'),wait_until='domcontentloaded')
    p.wait_for_function('window.UPB_READY||window.UPB_ERROR',timeout=90000)
    check('Viewer starts with actual WebGL2',p.evaluate('!!window.UPB_READY&&!window.UPB_ERROR&&UPB_APP.renderer.gl instanceof WebGL2RenderingContext'))
    check('Four viewpoints and reordered sidebar retained',p.locator('.preset-grid .preset').count()==4 and p.locator('.sidebar').evaluate('(e)=>e.innerHTML.indexOf("surroundingsTitle")<e.innerHTML.indexOf("<h2>Viewpoints</h2>")'))
    check('Surroundings remain hidden on initial load',p.evaluate('!UPB_APP.renderer.state.surroundings'))
    check('Updated opening totals are present in the live model',p.evaluate('UPB_APP.stats().fullHeightWindows===4346&&UPB_APP.stats().halfHeightWindows===704&&UPB_APP.stats().standardSideWindows===0&&UPB_APP.stats().corridorWindows===0'))
    check('All low-rise pair schedules have exactly two full-height openings',p.evaluate('UPB_APP.model.data.pairs.filter(p=>["58A","58B","57B","57C"].includes(p.block)).every(p=>p.windows.filter(w=>w.kind==="W1").length===2)'))
    details=[]
    for block in ['58A','58B','57B','57C']:
        result=p.evaluate('''(block)=>{
            const a=UPB_APP,m=a.model,r=a.renderer;
            const pair=m.data.pairs.find(p=>p.block===block),w=pair.windows.find(o=>o.kind==='halfHeight'),full=pair.windows.find(o=>o.kind==='W1'),c=m.W(pair.center),n=pair.outward;
            a.selectBlock(block,false);r.state.isolate=m.data.blocks[block].id;r.state.shadows=false;r.state.trees=false;
            r.cam={target:[c[0],m.F(3)+1.5,c[1]],distance:47,az:Math.atan2(n[0],n[1]),polar:Math.PI/2,ortho:false};r.render();
            const sample=(window,h)=>{const q=m.W(window.position),n=window.normal,u=window.tangent,pt=[q[0]+u[0]*window.width*.23+n[0]*.076,m.F(3)+h,q[1]+u[1]*window.width*.23+n[1]*.076],v=r.project(pt),hit=a.unitMode.at(v.x,v.y),px=new Uint8Array(4),g=r.gl;
                g.readPixels(Math.round(v.x*r.canvas.width/r.canvas.clientWidth),r.canvas.height-1-Math.round(v.y*r.canvas.height/r.canvas.clientHeight),1,1,g.RGBA,g.UNSIGNED_BYTE,px);
                return {x:v.x,y:v.y,visible:v.visible,category:hit?.category,unit:hit?a.unitMode.describe(hit)?.unit:null,rgba:[...px]};};
            return {block,expectedUnit:w.unit,glass:sample(w,2.1),wall:sample(w,.95),central:sample(full,.95),gl:r.gl.getError()};
        }''',block)
        details.append(result)
        check(block+': screen ray hits half-height glass and wall below',result['glass']['category']==2 and result['wall']['category']==1, sample=result)
        check(block+': central window retains its lower glazing',result['central']['category']==2)
        check(block+': half-height opening remains assigned to the correct unit',result['glass']['unit']==result['expectedUnit'])
        check(block+': rendered lower wall is visibly distinct from glazing',sum((a-b)**2 for a,b in zip(result['wall']['rgba'][:3],result['glass']['rgba'][:3]))>144 and result['gl']==0)
    p.evaluate('''()=>{const a=UPB_APP,m=a.model,r=a.renderer,c=m.W(m.data.blocks['58A'].center);a.selectBlock('58A',false);r.state.isolate=5;r.state.trees=false;r.state.shadows=true;r.cam={target:[c[0],11,c[1]],distance:111,az:2.83,polar:1.24,ortho:false};document.getElementById('viewName').textContent='58A · corrected window heights';r.render();}''')
    p.locator('#viewport').screenshot(path=str(OUT/'lowrise-58a-overview.png'),timeout=60000)
    p.evaluate('''()=>{const a=UPB_APP,m=a.model,r=a.renderer,p=m.data.pairs.find(p=>p.block==='58A'&&p.units.includes(281)),c=m.W(p.center),n=p.outward;r.state.shadows=false;r.cam={target:[c[0],12,c[1]],distance:49,az:Math.atan2(n[0],n[1]),polar:1.47,ortho:false};document.getElementById('viewName').textContent='58A · paired stacks 281 / 283';r.render();}''')
    p.locator('#viewport').screenshot(path=str(OUT/'lowrise-58a-pair-detail.png'),timeout=60000)
    p.locator('#unitModeButton').click()
    pt=p.evaluate('''()=>{const a=UPB_APP,m=a.model,r=a.renderer,pair=m.data.pairs.find(p=>p.block==='58A'&&p.units.includes(281)),w=pair.windows.find(w=>w.kind==='halfHeight'),q=m.W(w.position),n=w.normal,u=w.tangent;
        const pt=r.project([q[0]+u[0]*w.width*.23+n[0]*.076,m.F(3)+2.1,q[1]+u[1]*w.width*.23+n[1]*.076]);return {x:pt.x,y:pt.y,unit:w.unit};}''')
    box=p.locator('#modelCanvas').bounding_box();p.mouse.move(box['x']+pt['x'],box['y']+pt['y'])
    p.wait_for_function('!UPB_APP.unitMode.hoverFrame&&!document.getElementById("unitHover").hidden')
    check('Hover tooltip works on a shortened window',f"#{pt['unit']}" in p.locator('#unitHover').inner_text())
    p.mouse.click(box['x']+pt['x'],box['y']+pt['y'])
    check('Clicking shortened glazing opens Unit Perspective',p.evaluate('UPB_APP.unitMode.phase==="view"') and f"#{pt['unit']}" in p.locator('#unitLocation').inner_text())
    fp=p.evaluate('structuredClone(UPB_APP.renderer.fp)');p.locator('#unitHUDToggle').click(force=True)
    check('Minimising the unit HUD leaves the eye unchanged',p.locator('#unitHUDDetails').is_hidden() and p.evaluate('UPB_APP.renderer.fp')==fp)
    p.locator('#unitExit').click(force=True)
    p.locator('#sunModeButton').click();p.evaluate('UPB_APP.sunMode.flush();UPB_APP.renderer.render()')
    check('Sun mode starts at April 4 pm on the corrected model',p.locator('#sunMonth').input_value()=='4' and p.locator('#sunTime').input_value()=='960' and p.evaluate('!!UPB_APP.renderer.solarLight'))
    p.locator('#sunTime').fill('540');p.locator('#sunTime').dispatch_event('input');p.evaluate('UPB_APP.sunMode.flush();UPB_APP.renderer.render()')
    check('Sun direction still changes and renders without GPU errors',p.evaluate('UPB_APP.sunMode.minutes===540&&UPB_APP.renderer.gl.getError()===0'))
    p.locator('#sunHUDToggle').click();check('Sun popup still minimises',p.locator('#sunHUDDetails').is_hidden());p.locator('#sunExit').click()
    p.locator('#surroundings').check();p.evaluate('UPB_APP.renderer.render()')
    check('Neighbouring context and transparent H&MC still render',p.evaluate('UPB_APP.renderer.state.surroundings&&UPB_APP.renderer.meshes.filter(m=>m.transparent).length===12&&UPB_APP.renderer.gl.getError()===0'))
    check('Removed infrastructure labels remain absent',p.locator('.model-label').evaluate_all('(es)=>es.every(e=>!/VIADUCT|COMMONWEALTH AVENUE WEST|GHIM MOH|ULU PANDAN CANAL|Roof garden \\/ MSCP/i.test(e.textContent))'))
    p.locator('#sourcesButton').click();p.locator('[data-source="windows"]').click()
    check('Window source notes disclose the low-rise correction', '704' in p.locator('#sourceContent').inner_text() and 'half-height' in p.locator('#sourceContent').inner_text())
    p.locator('#closeSources').click();p.evaluate('UPB_APP.renderer.render()')
    with p.expect_download(timeout=60000) as dl:p.locator('#exportButton').click()
    dl.value.save_as(str(OUT/'lowrise-export.png'));check('PNG export still succeeds',(OUT/'lowrise-export.png').stat().st_size>10000)
    check('No JavaScript, WebGL or missing-local-file errors',not errors and not missing and p.evaluate('UPB_APP.renderer.gl.getError()')==0,errors=errors,missing=missing)
    b.close()
print('COMPLETE',len(checks),'browser checks',flush=True)
