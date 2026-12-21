"""UI regression tests. Requires Python + Playwright and a Chromium installation.

Uses the packaged HTML/CSS and real UnitPerspective class with a minimal renderer
stub, so native dialogs and device detection can be tested without a WebGL GPU.
This is NOT a full 3D-rendering certification. Model geometry is tested separately
with the Node.js tests in this directory.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import argparse
import base64
import json
import re
import shutil

ROOT = Path(__file__).resolve().parents[1]
MESSAGE = 'The perspective view is best viewed from a laptop/desktop computer. Thanks!'
parser = argparse.ArgumentParser()
parser.add_argument('--output', type=Path, default=ROOT / 'source/mobile-lato-ui-tests.json')
parser.add_argument('--screenshot', type=Path)
args = parser.parse_args()
checks = []
errors = []
font_requests = []

def check(name, ok, **detail):
    record = {'test': name, 'pass': bool(ok), **detail}
    checks.append(record)
    print(('PASS ' if ok else 'FAIL ') + name, flush=True)
    if not ok:
        raise AssertionError(name)

def mount(context):
    page = context.new_page()
    page.on('pageerror', lambda err: errors.append(str(err)))
    page.on('requestfailed', lambda req: font_requests.append({'url': req.url, 'failure': req.failure}) if 'fonts.' in req.url else None)
    html = (ROOT / 'index.html').read_text()
    # The renderer is not started in this UI-only harness.
    html = re.sub(r'<script[^>]+src="[^"]+"[^>]*></script>', '', html)
    html = html.replace('<link rel="stylesheet" href="css/style.css">', '')
    logo = 'data:image/svg+xml;base64,' + base64.b64encode((ROOT / 'assets/branding/logo-olive.svg').read_bytes()).decode()
    html = html.replace('assets/branding/logo-olive.svg', logo)
    page.set_content(html, wait_until='domcontentloaded')
    page.add_style_tag(content=(ROOT / 'css/style.css').read_text())
    for name in ['data.js', 'engine.js', 'picking.js', 'unit-perspective.js']:
        page.add_script_tag(content=(ROOT / 'js' / name).read_text())
    page.evaluate('''() => {
      const $=id=>document.getElementById(id);
      const canvas=$('modelCanvas');canvas.tabIndex=0;
      const renderer={canvas,cam:{},state:{},fp:null,request(){}};
      const model={scene:new UPB.Scene()};
      window.uiTestMode=new UPB.UnitPerspective({renderer,model,toast(){},cancelAnimation(){}});
      $('unitModeButton').disabled=false;
      $('loading').hidden=true;
      $('menuToggle').onclick=()=>$('sidebar').classList.toggle('open');
      $('sidebar').classList.add('open');
    }''')
    return page

def click_mode(page):
    page.evaluate("document.getElementById('sidebar').classList.add('open')")
    page.locator('#unitModeButton').click()

with sync_playwright() as pw:
    executable = shutil.which('chromium') or shutil.which('chromium-browser')
    browser = pw.chromium.launch(executable_path=executable, headless=True, args=['--no-sandbox', '--disable-dev-shm-usage'])
    desktop_context = browser.new_context(viewport={'width':1440, 'height':1000})
    desktop = mount(desktop_context)
    check('Mobile advisory is initially closed', not desktop.locator('#unitMobileNotice').evaluate('(el)=>el.open'))
    check('No NEW badge remains beside Unit perspective', desktop.locator('.unit-new').count()==0 and desktop.locator('#unitSectionTitle').inner_text()=='Unit perspective')
    font_mismatches = desktop.evaluate('''() => [...document.querySelectorAll('body,h1,h2,h3,button,input,label,output,p,small,strong,dialog,#unitHover')].filter(e=>!getComputedStyle(e).fontFamily.startsWith('Lato')&&!getComputedStyle(e).fontFamily.startsWith('"Lato"')).map(e=>({tag:e.tagName,id:e.id,font:getComputedStyle(e).fontFamily}))''')
    check('All interface typography uses the Lato font stack', not font_mismatches, mismatches=font_mismatches)
    check('Lato web-font stylesheet is present and requests swap loading', desktop.locator('#latoStylesheet').get_attribute('href')=='https://fonts.googleapis.com/css2?family=Lato:wght@300;400;700&display=swap')
    click_mode(desktop)
    check('Desktop enters picking mode without the mobile notice', desktop.evaluate("uiTestMode.phase==='pick'&&!document.getElementById('unitMobileNotice').open"))
    desktop.evaluate('uiTestMode.exit()')
    desktop.set_viewport_size({'width':390,'height':844})
    click_mode(desktop)
    check('A narrow desktop window does not trigger the mobile notice', desktop.evaluate("uiTestMode.phase==='pick'&&!document.getElementById('unitMobileNotice').open"))
    desktop.evaluate('uiTestMode.exit()')

    mobile_context = browser.new_context(**pw.devices['iPhone 13'])
    mobile = mount(mobile_context)
    click_mode(mobile)
    check('An iPhone receives the mobile notice on mode entry', mobile.locator('#unitMobileNotice').evaluate('(el)=>el.open'))
    check('The popup contains the exact requested message', mobile.locator('#unitMobileNoticeText').inner_text()==MESSAGE)
    check('Dialog has an accessible name and description', mobile.locator('#unitMobileNotice').get_attribute('aria-labelledby')=='unitMobileNoticeTitle' and mobile.locator('#unitMobileNotice').get_attribute('aria-describedby')=='unitMobileNoticeText')
    check('Keyboard focus starts on OK inside the modal', mobile.evaluate("document.activeElement.id==='unitMobileNoticeOkay'"))
    box=mobile.locator('#unitMobileNotice').bounding_box()
    check('Popup fits the portrait mobile viewport', box['x']>=0 and box['y']>=0 and box['x']+box['width']<=mobile.viewport_size['width'] and box['y']+box['height']<=mobile.viewport_size['height'])
    if args.screenshot:
        args.screenshot.parent.mkdir(parents=True,exist_ok=True)
        mobile.locator('#unitMobileNotice').screenshot(path=str(args.screenshot))
    mobile.locator('#unitMobileNoticeOkay').tap()
    mobile.wait_for_function("!document.getElementById('unitMobileNotice').open && document.activeElement.id==='modelCanvas'")
    check('OK dismisses the notice without leaving picking mode', mobile.evaluate("uiTestMode.phase==='pick'&&!document.getElementById('unitMobileNotice').open"))
    check('Closing the notice returns focus to the model canvas', mobile.evaluate("document.activeElement.id==='modelCanvas'"))
    mobile.evaluate('uiTestMode.repick()')
    check('Choosing another spot does not show the notice again', not mobile.locator('#unitMobileNotice').evaluate('(el)=>el.open'))
    mobile.evaluate('uiTestMode.exit()')
    click_mode(mobile)
    check('A fresh entry into the mode shows the notice again', mobile.locator('#unitMobileNotice').evaluate('(el)=>el.open'))
    mobile.keyboard.press('Escape')
    mobile.wait_for_function("!document.getElementById('unitMobileNotice').open")
    check('Escape dismisses the advisory and leaves picking active', mobile.evaluate("uiTestMode.phase==='pick'"))
    mobile.evaluate('uiTestMode.exit();uiTestMode.arm();uiTestMode.exit()')
    check('Exiting mode also closes an open advisory', mobile.evaluate("uiTestMode.phase==='off'&&!document.getElementById('unitMobileNotice').open"))
    mobile.set_viewport_size({'width':844,'height':390})
    click_mode(mobile)
    box=mobile.locator('#unitMobileNotice').bounding_box()
    check('Landscape phone still receives a fitting popup', mobile.locator('#unitMobileNotice').evaluate('(el)=>el.open') and box['x']>=0 and box['y']>=0 and box['x']+box['width']<=844 and box['y']+box['height']<=390)
    mobile.locator('#unitMobileNoticeOkay').tap()

    # Device cases use the same real detector, independent of CSS breakpoints.
    scenarios = [
        ('Android phone', 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile Safari/537.36', 'Linux armv8l',5,True),
        ('Android tablet', 'Mozilla/5.0 (Linux; Android 14; Tablet) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36', 'Linux armv8l',5,True),
        ('iPad mobile user agent', 'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1', 'iPad',5,True),
        ('iPad desktop-style user agent', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) AppleWebKit/605.1.15 Version/17.0 Safari/605.1.15', 'MacIntel',5,True),
        ('Mac laptop', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) AppleWebKit/605.1.15 Version/17.0 Safari/605.1.15', 'MacIntel',0,False),
        ('Windows touchscreen laptop', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36', 'Win32',10,False),
        ('Linux desktop', 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36', 'Linux x86_64',0,False),
    ]
    for name,ua,platform,touch,expected in scenarios:
        value=desktop.evaluate('''args=>{
          for(const [key,value] of Object.entries({userAgent:args.ua,platform:args.platform,maxTouchPoints:args.touch,userAgentData:undefined}))Object.defineProperty(navigator,key,{value,configurable:true});
          return uiTestMode.isMobileDevice();
        }''',{'ua':ua,'platform':platform,'touch':touch})
        check(name+' device detection',value==expected)
    value=desktop.evaluate('''()=>{Object.defineProperty(navigator,'userAgentData',{value:{mobile:true},configurable:true});return uiTestMode.isMobileDevice()}''')
    check('Mobile client hint is supported',value is True)
    # Font availability is diagnostic: offline fallback is intentional and is not
    # counted as a successful download of Lato.
    fonts=mobile.evaluate('''()=>({stylesheetActive:document.getElementById('latoStylesheet').media==='all',faces:[...document.fonts].filter(f=>f.family.replaceAll('"','')==='Lato').map(f=>({family:f.family,weight:f.weight,status:f.status}))})''')
    check('No uncaught JavaScript exceptions in the native-dialog UI checks',not errors,errors=errors)
    browser.close()

report={'method':'Chromium UI harness: actual packaged HTML/CSS/UnitPerspective, native dialogs, emulated devices and a renderer stub. No full WebGL rendering was performed.',
        'passed':sum(x['pass'] for x in checks),'total':len(checks),'tests':checks,
        'fontLoadDiagnostic':fonts,'optionalFontRequestFailures':font_requests,
        'limitations':['Device checks use emulation/user-agent simulation, not physical phones.','Typography configuration is tested separately from actual remote font availability.','WebGL was unavailable in the build environment.']}
args.output.parent.mkdir(parents=True,exist_ok=True)
args.output.write_text(json.dumps(report,indent=2))
print(json.dumps({'passed':report['passed'],'fontLoadDiagnostic':fonts}),flush=True)
