"""UI-only regression checks; run with xvfb-run -a python source/test-interface-update.py."""
from pathlib import Path
from urllib.parse import urlparse, unquote
from playwright.sync_api import sync_playwright
import json, mimetypes

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'source/interface-screenshots';OUT.mkdir(exist_ok=True)
checks=[];errors=[];missing=[]
NOTICE='Interactive models are best viewed on larger screens (e.g. iPad, laptop, desktop)'

def check(name,ok,**detail):
    checks.append({'test':name,'pass':bool(ok),**detail})
    print(('PASS ' if ok else 'FAIL ')+name,flush=True)
    (ROOT/'source/interface-browser-tests.json').write_text(json.dumps({'method':'Actual Chromium / WebGL2 via SwiftShader under Xvfb. Font requests blocked. Desktop, tablet-size and emulated touch checks.','tests':checks,'errors':errors,'missingFiles':missing},indent=2))
    if not ok: raise AssertionError(name)

def serve(route):
    u=urlparse(route.request.url)
    if u.netloc!='upb.local':
        route.fulfill(status=200,content_type='text/css',body='');return
    p=(ROOT/unquote(u.path).lstrip('/')).resolve()
    if not p.is_relative_to(ROOT) or not p.is_file():
        missing.append(str(p));route.fulfill(status=404,body='Missing');return
    route.fulfill(status=200,body=p.read_bytes(),content_type=mimetypes.guess_type(str(p))[0] or 'application/octet-stream')

def init(page):
    page.set_default_timeout(30000);page.route('**/*',serve)
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.emulate_media(reduced_motion='reduce')
    page.set_content((ROOT/'index.html').read_text().replace('<head>','<head><base href="http://upb.local/">'),wait_until='domcontentloaded')
    page.wait_for_function('window.UPB_READY||window.UPB_ERROR',timeout=90000)
    check('Viewer starts with actual WebGL2',page.evaluate('!!window.UPB_READY&&!window.UPB_ERROR&&UPB_APP.renderer.gl instanceof WebGL2RenderingContext'),error=page.evaluate('window.UPB_ERROR||null'))
    # Reduced test pixel density speeds up rendering, not a renderer stub.
    page.evaluate('UPB_APP.renderer.dpr=.7;UPB_APP.renderer.resize();UPB_APP.renderer.render();')

def render(page):page.evaluate('UPB_APP.renderer.render()')

def state(page,visible):
    return page.evaluate('''v=>UPB_APP.renderer.state.plan===v&&document.getElementById('planOverlay').checked===v&&document.getElementById('hidePlanButton').hidden===!v&&(!document.getElementById('showPlanButton')||(document.getElementById('showPlanButton').getAttribute('aria-pressed')===String(v)&&document.getElementById('showPlanButton').textContent===(v?'Hide registered plan from the model':'Show registered plan in the model')))''',visible)

def enter_real_unit(page):
    return page.evaluate('''()=>{const a=UPB_APP,m=a.model,r=a.renderer,p=m.data.pairs.find(p=>p.block==='58A'&&p.units.includes(281)),c=m.W(p.center),n=p.outward;
      r.cam={target:[c[0],12,c[1]],distance:49,az:Math.atan2(n[0],n[1]),polar:1.47,ortho:false};r.render();
      for(const w of p.windows){const q=m.W(w.position),nn=w.normal,u=w.tangent,v=r.project([q[0]+u[0]*w.width*.23+nn[0]*.076,m.F(3)+2.1,q[1]+u[1]*w.width*.23+nn[1]*.076]),h=a.unitMode.at(v.x,v.y);if(a.unitMode.valid(h)){a.unitMode.enter(h);r.render();return true;}}return false;}''')

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=False,args=['--no-sandbox','--disable-gpu-sandbox','--ignore-gpu-blocklist','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
    p=b.new_page(viewport={'width':1536,'height':1030},device_scale_factor=1)
    init(p)
    check('Header contains exactly the requested notice',p.locator('.header-middle').inner_text()==NOTICE)
    check('Removed Fidelity tab and dangling notes link are absent',p.locator('[data-source="notes"],#fidelityButton').count()==0)
    check('Source tabs are Photos, Plan, Heights, Windows and Context',p.locator('.source-tabs button').all_text_contents()==['Photos','Plan','Heights','Windows','Context'])
    check('Initial plan state is hidden everywhere',state(p,False))
    check('Four viewpoints and sidebar order retained',p.locator('.preset-grid .preset').count()==4 and p.locator('.sidebar').evaluate('(e)=>e.innerHTML.indexOf("surroundingsTitle")<e.innerHTML.indexOf("<h2>Viewpoints</h2>")'))
    check('Low-rise corrections retained in live model',p.evaluate('UPB_APP.stats().halfHeightWindows===704&&UPB_APP.stats().fullHeightWindows===4346&&UPB_APP.stats().standardSideWindows===0'))
    p.locator('#sourcesButton').click();p.locator('[data-source="plan"]').click()
    p.locator('#showPlanButton').scroll_into_view_if_needed()
    style=p.locator('.plan-actions').evaluate('''e=>{const [a,b]=e.children,A=a.getBoundingClientRect(),B=b.getBoundingClientRect(),x=getComputedStyle(a),y=getComputedStyle(b);return {below:B.top>=A.bottom,left:Math.abs(A.left-B.left)<1,sameColor:x.color===y.color,sameFont:x.fontSize===y.fontSize&&x.fontFamily===y.fontFamily,sameUnderline:x.borderBottomStyle===y.borderBottomStyle&&x.borderBottomColor===y.borderBottomColor,tag:b.tagName};}''')
    check('Plan action is below PDF link with matching link styling',all(style[k] for k in ['below','left','sameColor','sameFont','sameUnderline']) and style['tag']=='BUTTON',sample=style)
    check('Original PDF link remains intact',p.locator('.plan-actions a').get_attribute('href')=='assets/plans/Ulu-Pandan-Banks-source.pdf' and p.locator('.plan-actions a').get_attribute('target')=='_blank')
    p.screenshot(path=str(OUT/'source-plan-actions.png'))
    p.locator('#showPlanButton').click();render(p)
    check('Source action shows plan and all controls synchronise',state(p,True))
    check('Showing plan selects the existing north-up viewpoint',p.locator('#viewName').inner_text()=='Plan · north up' and p.evaluate('UPB_APP.renderer.cam.ortho'))
    p.screenshot(path=str(OUT/'registered-plan-visible.png'))
    camera=p.evaluate('structuredClone(UPB_APP.renderer.cam)')
    p.locator('#showPlanButton').click();render(p)
    check('Source action hides plan without moving camera',state(p,False) and p.evaluate('UPB_APP.renderer.cam')==camera)
    p.locator('#showPlanButton').focus();p.keyboard.press('Enter');render(p)
    check('Keyboard can activate registered plan action',state(p,True))
    p.locator('[data-source="windows"]').click();p.locator('[data-source="plan"]').click();render(p)
    check('Plan state remains accurate after source tab changes',state(p,True))
    p.locator('#closeSources').click();p.wait_for_timeout(100);render(p)
    check('Viewport hide button remains available with sources closed',p.locator('#hidePlanButton').is_visible() and p.locator('#sourcePanel').is_hidden())
    camera=p.evaluate('structuredClone(UPB_APP.renderer.cam)')
    p.locator('#hidePlanButton').click();render(p)
    check('Viewport hide button removes overlay without moving camera',state(p,False) and p.evaluate('UPB_APP.renderer.cam')==camera)
    p.locator('label:has(#planOverlay)').click();render(p)
    check('Existing sidebar toggle also shows the hide button',state(p,True))
    p.locator('label:has(#planOverlay)').click();render(p)
    check('Existing sidebar toggle can hide the plan',state(p,False))
    # Unit Perspective disables the plan temporarily; its restoration must update all UI.
    p.locator('label:has(#planOverlay)').click();render(p)
    check('A real facade hit opens unit perspective',enter_real_unit(p))
    check('Unit perspective temporarily hides plan and remove control',state(p,False) and p.evaluate('UPB_APP.unitMode.phase==="view"'))
    p.locator('#unitExit').click();render(p)
    check('Leaving unit perspective restores the plan and controls',state(p,True))
    p.locator('#hidePlanButton').click();render(p)
    check('A second real facade hit opens unit perspective',enter_real_unit(p))
    p.locator('#sourcesButton').click();p.locator('[data-source="plan"]').click();p.locator('#showPlanButton').click();render(p)
    check('Showing plan from a unit view exits cleanly and keeps plan visible',state(p,True) and p.evaluate('UPB_APP.unitMode.phase==="off"&&UPB_APP.renderer.fp===null'))
    p.locator('#closeSources').click();render(p)
    p.locator('#sunModeButton').click();p.evaluate('UPB_APP.sunMode.flush();UPB_APP.renderer.render()')
    check('Sun mode coexists with registered plan controls',state(p,True) and p.evaluate('UPB_APP.sunMode.active'))
    p.locator('#hidePlanButton').click();render(p)
    check('Hiding plan does not turn off sun mode',state(p,False) and p.evaluate('UPB_APP.sunMode.active'))
    p.locator('#sunExit').click();render(p)
    p.locator('label:has(#surroundings)').click();render(p)
    check('Surroundings and translucent H&MC remain available',p.evaluate('UPB_APP.renderer.state.surroundings&&UPB_APP.renderer.meshes.filter(m=>m.transparent).length===12'))
    p.locator('label:has(#surroundings)').click();p.evaluate('UPB_APP.setView("canal",true)')
    for w,h in [(1280,900),(1024,850),(800,900),(430,932),(360,800)]:
        p.set_viewport_size({'width':w,'height':h});p.wait_for_timeout(100);render(p)
        info=p.evaluate('''()=>{const n=document.querySelector('.header-middle'),h=document.querySelector('.header').getBoundingClientRect(),r=n.getBoundingClientRect(),v=document.querySelector('.workspace').getBoundingClientRect();return {notice:getComputedStyle(n).display!=='none'&&r.width>0&&r.top>=h.top&&r.bottom<=h.bottom+1,overflow:document.documentElement.scrollWidth>innerWidth,workspace:Math.abs(v.top-h.bottom)<1&&Math.abs(v.bottom-innerHeight)<2};}''')
        check(f'{w}px responsive notice and viewport fit',info['notice'] and not info['overflow'] and info['workspace'],sample=info)
    p.close()
    m=b.new_page(viewport={'width':430,'height':932},device_scale_factor=1,is_mobile=True,has_touch=True)
    init(m)
    m.locator('#sourcesButton').tap();m.locator('[data-source="plan"]').tap();m.locator('#showPlanButton').tap();render(m)
    check('Touch plan action shows registered plan',state(m,True))
    m.screenshot(path=str(OUT/'mobile-source-plan.png'))
    m.locator('#closeSources').tap();m.wait_for_timeout(100);render(m)
    m.screenshot(path=str(OUT/'mobile-plan-visible.png'))
    m.locator('#hidePlanButton').tap();render(m)
    check('Touch viewport button hides registered plan',state(m,False))
    check('No uncaught script, missing-local-file or WebGL errors',not errors and not missing and m.evaluate('UPB_APP.renderer.gl.getError()')==0,errors=errors,missing=missing)
    b.close()
print('COMPLETE',len(checks),'checks',flush=True)
