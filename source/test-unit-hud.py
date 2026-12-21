"""Unit HUD regression checks using packaged HTML/CSS and UnitPerspective.

Requires Python, Playwright and Chromium. Uses the real model and controller with
an inert renderer: this validates UI, state and event behaviour, not 3D rendering.
Run from anywhere: python source/test-unit-hud.py [--screenshots /path/to/output]
"""
from pathlib import Path
import argparse
import base64
import json
import re
import shutil
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('--output',type=Path,default=ROOT/'source/unit-hud-ui-tests.json')
parser.add_argument('--screenshots',type=Path)
args = parser.parse_args()
checks,errors = [],[]

def check(name,ok,**detail):
    checks.append({'test':name,'pass':bool(ok),**detail})
    print(('PASS ' if ok else 'FAIL ')+name,flush=True)
    if not ok: raise AssertionError(name)

def mount(context):
    # No network is needed for these UI tests. Font loading is unchanged.
    context.route('https://fonts.googleapis.com/**',lambda route:route.abort())
    context.route('https://fonts.gstatic.com/**',lambda route:route.abort())
    page=context.new_page()
    page.set_default_timeout(10000)
    page.on('pageerror',lambda error:errors.append(str(error)))
    html=(ROOT/'index.html').read_text()
    html=re.sub(r'<script[^>]+src="[^"]+"[^>]*></script>','',html)
    html=html.replace('<link rel="stylesheet" href="css/style.css">','')
    logo='data:image/svg+xml;base64,'+base64.b64encode((ROOT/'assets/branding/logo-olive.svg').read_bytes()).decode()
    html=html.replace('assets/branding/logo-olive.svg',logo)
    page.set_content(html,wait_until='domcontentloaded')
    page.add_style_tag(content=(ROOT/'css/style.css').read_text())
    for file in ['data.js','engine.js','model.js','picking.js','unit-perspective.js']:
        page.add_script_tag(content=(ROOT/'js'/file).read_text())
    page.evaluate('''() => {
      const $=id=>document.getElementById(id),model=UPB.buildModel();
      const renderer={canvas:$('modelCanvas'),
        cam:{target:[0,32,0],distance:400,az:-2,polar:1.02,ortho:false},
        state:{clip:180,isolate:7,selected:7,trees:false,amenities:true,roof:true,plan:false,mode:0},
        fp:null,requests:0,request(){this.requests++;}};
      renderer.canvas.tabIndex=0;
      window.hudTest={model,renderer};
      hudTest.mode=new UPB.UnitPerspective({renderer,model,toast(){},cancelAnimation(){}});
      hudTest.sampleHit=()=>{
        const pair=model.data.pairs.find(p=>p.block==='58C'&&p.units.includes(315));
        const w=pair.windows.find(w=>w.unit===315),q=model.W(w.position),n=w.normal;
        return {block:7,unit:315,category:2,normal:[n[0],0,n[1]],
          point:[q[0]+n[0]*.072,model.F(23)+w.sill+w.height/2,q[1]+n[1]*.072]};
      };
      hudTest.enter=()=>hudTest.mode.enter(hudTest.sampleHit());
      hudTest.snapshot=()=>JSON.stringify({fp:renderer.fp,cam:renderer.cam,state:renderer.state,
        spot:hudTest.mode.spot,caption:hudTest.mode.exportCaption(),saved:{cam:hudTest.mode.saved?.cam,state:hudTest.mode.saved?.state}});
      $('unitModeButton').disabled=false;$('loading').hidden=true;
      $('menuToggle').onclick=()=>$('sidebar').classList.toggle('open');
    }''')
    return page

def visible_actions(page):
    return page.locator('#unitHUD button:visible').evaluate_all('(els)=>els.map(el=>el.id).sort()')

def fits(page):
    return page.locator('#unitHUD').evaluate('''el=>{const b=el.getBoundingClientRect();
      return b.left>=0&&b.top>=0&&b.right<=innerWidth+.5&&b.bottom<=innerHeight+.5&&el.scrollWidth<=el.clientWidth+1;}''')

def capture(page,name):
    if args.screenshots:
        args.screenshots.mkdir(parents=True,exist_ok=True)
        page.locator('#unitHUD').screenshot(path=str(args.screenshots/name))

try:
    with sync_playwright() as pw:
        executable=shutil.which('chromium') or shutil.which('chromium-browser')
        browser=pw.chromium.launch(executable_path=executable,headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
        desktop=mount(browser.new_context(viewport={'width':1440,'height':1000}))
        check('HUD starts hidden and its toggle is expanded',not desktop.locator('#unitHUD').is_visible() and desktop.locator('#unitHUDToggle').get_attribute('aria-expanded')=='true')
        desktop.evaluate('hudTest.enter()')
        check('A fresh unit viewpoint shows the full HUD with stack #315',desktop.locator('#unitHUDDetails').is_visible() and '#315' in desktop.locator('#unitLocation').inner_text() and desktop.locator('#unitHUDNote').is_visible())
        check('Unit location includes the assigned stack and approximate level',desktop.locator('#unitLocation').inner_text()=='Unit #315 · stack mapped from plan · Approx. level 23')
        check('Separate level badge is removed from the DOM',desktop.locator('#unitLevel, .unit-level').count()==0)
        check('Surface information is removed from the HUD DOM',desktop.locator('#unitSurface, .unit-surface').count()==0 and 'Window / glazing' not in desktop.locator('#unitHUD').inner_text())
        check('Approximate level appears only once in the HUD',desktop.locator('#unitHUD').inner_text().count('Approx. level 23')==1)
        check('One original exit button is preserved; no duplicate controls',desktop.locator('#unitExit').count()==1 and desktop.locator('#unitHUDToggle').count()==1)
        check('Minimise button is at the HUD top right',desktop.evaluate('''()=>{const a=document.getElementById('unitHUD').getBoundingClientRect(),b=document.getElementById('unitHUDToggle').getBoundingClientRect();return b.top>=a.top&&b.top-a.top<15&&a.right-b.right<15&&a.right-b.right>=0;}'''))
        check('Toggle exposes accessible name, controlled content and expanded state',desktop.locator('#unitHUDToggle').get_attribute('aria-label')=='Minimise unit viewpoint details' and desktop.locator('#unitHUDToggle').get_attribute('aria-controls')=='unitHUDDetails unitHUDNote' and desktop.locator('#unitHUDToggle').get_attribute('aria-expanded')=='true')
        check('Full card fits the desktop viewport',fits(desktop))
        desktop.evaluate('hudTest.mode.look(73,-20);hudTest.mode.setFov(47);hudTest.mode.updateReadout()')
        before=desktop.evaluate('hudTest.snapshot()')
        height=desktop.locator('#unitHUD').bounding_box()['height']
        capture(desktop,'hud-expanded-desktop.png')
        desktop.locator('#unitHUDToggle').click()
        check('Minimised HUD contains only exit and the restore toggle',visible_actions(desktop)==['unitExit','unitHUDToggle'] and not desktop.locator('#unitHUDDetails').is_visible() and not desktop.locator('#unitHUDNote').is_visible())
        check('Minimisation leaves camera, lens, unit, export caption and saved estate state unchanged',desktop.evaluate('hudTest.snapshot()')==before)
        check('Compact card reduces occupied height to at most 70 pixels',desktop.locator('#unitHUD').bounding_box()['height']<=70 and desktop.locator('#unitHUD').bounding_box()['height']<height/3)
        check('Collapsed toggle has restore label, title and aria-expanded=false',desktop.locator('#unitHUDToggle').get_attribute('aria-label')=='Restore unit viewpoint details' and desktop.locator('#unitHUDToggle').get_attribute('title')=='Restore details' and desktop.locator('#unitHUDToggle').get_attribute('aria-expanded')=='false')
        check('Focus stays on the toggle after collapse',desktop.evaluate("document.activeElement.id==='unitHUDToggle'"))
        check('Hidden controls are absent from the keyboard sequence',desktop.locator('#unitHUDDetails input:visible, #unitHUDDetails button:visible').count()==0)
        desktop.keyboard.press('Tab')
        check('Tab from restore reaches the existing exit button',desktop.evaluate("document.activeElement.id==='unitExit'"))
        capture(desktop,'hud-minimised-desktop.png')
        desktop.locator('#unitHUDToggle').focus();desktop.keyboard.press('Enter')
        check('Enter restores all HUD controls',desktop.locator('#unitHUDDetails').is_visible() and desktop.locator('#unitHUDNote').is_visible() and len(visible_actions(desktop))==6)
        check('Restoration retains the exact original viewpoint and lens',desktop.evaluate('hudTest.snapshot()')==before and desktop.locator('#unitFovValue').inner_text()=='47°')
        check('Restored HUD preserves the merged location and level',desktop.locator('#unitLocation').inner_text()=='Unit #315 · stack mapped from plan · Approx. level 23' and desktop.locator('#unitSurface').count()==0)
        desktop.keyboard.press('Space')
        check('Space minimises the card using native button behaviour',not desktop.locator('#unitHUDDetails').is_visible())
        desktop.evaluate('hudTest.mode.look(20,15);hudTest.mode.setFov(52)')
        caption=desktop.evaluate('hudTest.mode.exportCaption()')
        desktop.locator('#unitHUDToggle').click()
        check('Look-around and lens changes remain live while minimised',desktop.locator('#unitFovValue').inner_text()=='52°' and desktop.evaluate('hudTest.mode.exportCaption()')==caption)
        desktop.locator('#unitHUDToggle').click()
        estate=desktop.evaluate('({cam:hudTest.mode.saved.cam,state:hudTest.mode.saved.state})')
        desktop.locator('#unitExit').click()
        check('Exit still restores estate camera and display settings from compact state',desktop.evaluate("hudTest.mode.phase==='off'&&hudTest.renderer.fp===null") and desktop.evaluate('({cam:hudTest.renderer.cam,state:hudTest.renderer.state})')==estate and not desktop.locator('#unitHUD').is_visible())
        desktop.evaluate('hudTest.enter()')
        check('Re-entering a viewpoint resets to the full layout',desktop.locator('#unitHUDDetails').is_visible() and desktop.locator('#unitHUDToggle').get_attribute('aria-expanded')=='true')
        desktop.locator('#unitRepick').click()
        check('Choose another spot hides HUD during picking',desktop.evaluate("hudTest.mode.phase==='pick'") and not desktop.locator('#unitHUD').is_visible())
        desktop.evaluate('hudTest.enter()')
        desktop.locator('#unitHUDToggle').click()
        desktop.evaluate("hudTest.mode.key('Escape')")
        check('Existing Escape handler still leaves perspective when HUD is compact',desktop.evaluate("hudTest.mode.phase==='off'") and not desktop.locator('#unitHUD').is_visible())
        desktop.evaluate('hudTest.enter()');desktop.locator('#unitFov').focus();desktop.evaluate('hudTest.mode.setHUDMinimised(true)')
        check('Programmatic collapse moves focus out of hidden controls',desktop.evaluate("document.activeElement.id==='unitHUDToggle'"))
        desktop.evaluate('hudTest.mode.exit();hudTest.mode.setHUDMinimised(true)')
        check('HUD cannot enter a collapsed state outside a unit viewpoint',desktop.evaluate('!hudTest.mode.hudMinimised'))
        desktop.evaluate('''()=>{const hit=hudTest.sampleHit();hit.point[1]=hudTest.model.F(10)+1.5;hudTest.mode.enter(hit);}''')
        check('The merged approximate level refreshes for a different storey',desktop.locator('#unitLocation').inner_text()=='Unit #315 · stack mapped from plan · Approx. level 10' and 'Approx. level 23' not in desktop.locator('#unitHUD').inner_text())
        desktop.evaluate('''()=>{hudTest.mode.exit();const hit=hudTest.sampleHit();hit.category=4;hit.point[1]=hudTest.model.F(19)+1.5;hudTest.mode.enter(hit);}''')
        check('Unassigned common-core viewpoints also include their approximate level',desktop.locator('#unitLocation').inner_text()=='Common / core face · no flat assigned · Approx. level 19' and desktop.locator('#unitSurface').count()==0)
        desktop.evaluate('hudTest.mode.exit()')
        check('Lato stack and olive logo are retained',desktop.locator('#unitHUDToggle').evaluate("e=>getComputedStyle(e).fontFamily.includes('Lato')") and desktop.locator('.brand-logo').evaluate('e=>e.complete&&e.naturalWidth>0'))
        check('The removed NEW label remains absent',desktop.locator('.unit-new').count()==0)

        mobile=mount(browser.new_context(**pw.devices['iPhone 13']))
        mobile.evaluate('hudTest.mode.arm()')
        check('Mobile advisory is preserved on entering perspective mode',mobile.locator('#unitMobileNotice').evaluate('el=>el.open') and mobile.locator('#unitMobileNoticeText').inner_text()=='The perspective view is best viewed from a laptop/desktop computer. Thanks!')
        mobile.locator('#unitMobileNoticeOkay').tap();mobile.evaluate('hudTest.enter()')
        check('Full HUD fits phone portrait',fits(mobile))
        check('Mobile HUD uses the same merged location without a separate level or surface row',mobile.locator('#unitLocation').inner_text()=='Unit #315 · stack mapped from plan · Approx. level 23' and mobile.locator('#unitLevel, #unitSurface').count()==0)
        check('Touch toggle is at least 44 by 44 pixels',mobile.locator('#unitHUDToggle').evaluate('e=>{const r=e.getBoundingClientRect();return r.width>=44&&r.height>=44}'))
        capture(mobile,'hud-expanded-mobile.png')
        before=mobile.evaluate('hudTest.snapshot()')
        mobile.locator('#unitHUDToggle').tap()
        check('Touch minimises without altering the viewpoint',visible_actions(mobile)==['unitExit','unitHUDToggle'] and mobile.evaluate('hudTest.snapshot()')==before)
        check('Compact phone HUD fits and both targets remain touch-sized',fits(mobile) and mobile.locator('#unitExit').bounding_box()['height']>=44)
        capture(mobile,'hud-minimised-mobile.png')
        mobile.locator('#unitHUDToggle').tap()
        check('Touch restores the full card',mobile.locator('#unitHUDDetails').is_visible())
        mobile.set_viewport_size({'width':844,'height':390})
        check('Full HUD stays within a short landscape viewport',fits(mobile))
        mobile.locator('#unitHUDToggle').tap()
        check('Compact HUD fits landscape and resets scroll position',fits(mobile) and mobile.locator('#unitHUD').evaluate('e=>e.scrollTop===0') and visible_actions(mobile)==['unitExit','unitHUDToggle'])
        mobile.locator('#unitHUDToggle').tap()
        mobile.set_viewport_size({'width':320,'height':568})
        check('Full card fits a 320px phone viewport without horizontal overflow',fits(mobile))
        check('Merged location text wraps within the narrow HUD',mobile.locator('#unitLocation').evaluate('e=>e.scrollWidth<=e.clientWidth+1') and 'Approx. level 23' in mobile.locator('#unitLocation').inner_text())
        # Repeated taps should not duplicate handlers, hide the exit, or drift camera.
        before=mobile.evaluate('hudTest.snapshot()')
        for _ in range(10):mobile.locator('#unitHUDToggle').tap()
        check('Repeated toggles do not drift camera or duplicate controls',mobile.evaluate('hudTest.snapshot()')==before and mobile.locator('#unitHUDDetails').is_visible() and mobile.locator('#unitExit').count()==1)
        mobile.locator('#unitHUDToggle').tap()
        mobile.locator('#unitExit').tap()
        check('Touch exit works directly from the minimised HUD',mobile.evaluate("hudTest.mode.phase==='off'") and not mobile.locator('#unitHUD').is_visible())
        check('No uncaught JavaScript exceptions',not errors,errors=errors)
        browser.close()
finally:
    report={'method':'Chromium: actual packaged HTML/CSS, model and UnitPerspective, with an inert renderer. No WebGL rendering is certified by this UI test.',
            'passed':sum(c['pass'] for c in checks),'total':len(checks),'tests':checks,'errors':errors,
            'limitations':['Renderer is stubbed; these checks do not validate the 3D drawing pipeline.','Touch tests use emulation, not physical hardware.','Remote fonts are blocked deliberately; Lato configuration, not network download, is checked.']}
    args.output.parent.mkdir(parents=True,exist_ok=True)
    args.output.write_text(json.dumps(report,indent=2)+'\n')
    print(json.dumps({'passed':report['passed'],'total':report['total']}),flush=True)
