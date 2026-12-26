"""Real Chromium/WebGL verification. Run with xvfb-run -a python source/test-trough-base-browser.py."""
from pathlib import Path
from urllib.parse import urlparse, unquote
from playwright.sync_api import sync_playwright
import json, mimetypes
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'source/trough-base-screenshots';OUT.mkdir(exist_ok=True)
checks=[];errors=[];missing=[]
def check(name,ok,**extra):
 checks.append({'test':name,'pass':bool(ok),**extra});print(('PASS ' if ok else 'FAIL ')+name,flush=True)
 (ROOT/'source/trough-base-browser-tests.json').write_text(json.dumps({'method':'Actual Chromium WebGL2 via SwiftShader under Xvfb. DPR 0.75; external font loading blocked.','tests':checks,'errors':errors,'missing':missing},indent=2))
 if not ok: raise AssertionError(name)
def serve(route):
 u=urlparse(route.request.url)
 if u.netloc!='upb.local':route.fulfill(status=200,content_type='text/css',body='');return
 f=(ROOT/unquote(u.path).lstrip('/')).resolve()
 if not f.is_relative_to(ROOT) or not f.is_file():missing.append(str(f));route.fulfill(status=404,body='missing');return
 data=f.read_bytes()
 if f.name=='engine.js':data=data.decode().replace('this.dpr=Math.min(devicePixelRatio||1,1.5)','this.dpr=.75').encode()
 route.fulfill(status=200,body=data,content_type=mimetypes.guess_type(str(f))[0] or 'application/octet-stream')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=False,args=['--no-sandbox','--disable-gpu-sandbox','--ignore-gpu-blocklist','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':1536,'height':1030});p.set_default_timeout(90000)
 p.route('**/*',serve);p.on('pageerror',lambda e:errors.append(str(e)));p.emulate_media(reduced_motion='reduce')
 p.set_content((ROOT/'index.html').read_text().replace('<head>','<head><base href="http://upb.local/">'),wait_until='domcontentloaded')
 p.wait_for_function('window.UPB_READY||window.UPB_ERROR',timeout=180000)
 check('Full viewer starts using actual WebGL2',p.evaluate('!!window.UPB_READY&&!window.UPB_ERROR&&UPB_APP.renderer.gl instanceof WebGL2RenderingContext'))
 check('Surroundings initially remain hidden',p.evaluate('!UPB_APP.renderer.state.surroundings') and not p.locator('#surroundings').is_checked())
 check('Four Viewpoint buttons and reordered sidebar retained',p.locator('.preset-grid .preset').count()==4 and p.locator('.sidebar').evaluate('(e)=>e.innerHTML.indexOf("surroundingsTitle")<e.innerHTML.indexOf("<h2>Viewpoints</h2>")'))
 check('Prior window and unit geometry retained',p.evaluate('UPB_APP.stats().fullHeightWindows===5050&&UPB_APP.stats().standardSideWindows===0'))
 # True GPU pixel coverage of the canal stream and dry bed, with a top-down camera.
 def pixel_inspect(context,s):
  return p.evaluate('''({context,s})=>{const a=UPB_APP,r=a.renderer,c=UPB.Canal;r.fp=null;a.setSurroundings(context);r.state.mode=0;r.state.shadows=false;
   const target=c.at(s,15);r.cam={target:[target[0],c.profile.baseY,target[1]],distance:65,az:0,polar:.001,ortho:true};r.render();
   const pixels=[];for(const d of [11,15,19]){const pt=c.at(s,d),y=d===15?c.profile.streamY:c.profile.baseY,q=r.project([pt[0],y,pt[1]]),v=new Uint8Array(4),g=r.gl;
    g.readPixels(Math.round(q.x*r.canvas.width/r.canvas.clientWidth),r.canvas.height-1-Math.round(q.y*r.canvas.height/r.canvas.clientHeight),1,1,g.RGBA,g.UNSIGNED_BYTE,v);pixels.push({offset:d,rgba:[...v]});}
   return {pixels,error:r.gl.getError()};}''',{'context':context,'s':s})
 sections=p.evaluate('UPB.Canal.data.sections.map(s=>({key:s.key,start:UPB.Canal.data.stations[s.startIndex],end:UPB.Canal.data.stations[s.endIndex]}))')
 for section in sections:
  s=(section['start']+section['end'])/2
  result=pixel_inspect(section['key']!='banks',s)
  pixel=[z['rgba'] for z in result['pixels']]
  # Concrete is warm grey; central water has more blue than red under studio lighting.
  check(section['key']+' stream visible as water, not cream model base',pixel[1][2]>pixel[1][0]+4 and pixel[1][3]==255,pixels=result)
  check(section['key']+' flat concrete bed visible on both sides',all(v[0]>=v[2]+4 for v in [pixel[0],pixel[2]]) and result['error']==0)
 # Context-on Banks repeats the central test to check the second board too.
 section=next(s for s in sections if s['key']=='banks');middle=(section['start']+section['end'])/2
 result=pixel_inspect(True,middle)
 check('Enabling neighbourhood base does not cover Banks water',result['pixels'][1]['rgba'][2]>result['pixels'][1]['rgba'][0]+4)
 p.evaluate('''()=>{const a=UPB_APP,r=a.renderer,c=UPB.Canal,seg=c.data.sections.find(x=>x.key==='banks'),s=(c.data.stations[seg.startIndex]+c.data.stations[seg.endIndex])/2,pt=c.at(s,15),i=seg.startIndex+Math.floor((seg.endIndex-seg.startIndex)/2),n=c.data.offsetVectors[i];a.setSurroundings(true);r.state.shadows=true;r.cam={target:[pt[0],-3,pt[1]],distance:130,az:Math.atan2(n[0],n[1]),polar:.65,ortho:false};document.getElementById('viewName').textContent='Canal trough · exposed bed';r.render();}''')
 p.locator('#viewport').screenshot(path=str(OUT/'trough-detail.png'),timeout=90000)
 # Sun mode must still render this deeper trough, without changing geometry/camera.
 original=p.evaluate('structuredClone(UPB_APP.renderer.cam)')
 p.locator('#sunModeButton').click();p.evaluate('UPB_APP.sunMode.flush();UPB_APP.renderer.render()')
 check('Sun mode still opens with April / 4 pm defaults',p.locator('#sunMonth').input_value()=='4' and p.locator('#sunTime').input_value()=='960' and p.evaluate('!!UPB_APP.renderer.solarLight'))
 p.locator('#sunHUDToggle').click();p.evaluate('UPB_APP.renderer.render()')
 check('Sun popup can minimise without moving the camera',p.locator('#sunHUDDetails').is_hidden() and p.evaluate('UPB_APP.renderer.cam')==original)
 p.locator('#sunExit').click();p.evaluate('UPB_APP.renderer.render()')
 check('Exiting sun mode restores studio lighting',p.evaluate('UPB_APP.renderer.solarLight===null'))
 p.evaluate('''()=>{const a=UPB_APP,r=a.renderer;a.setSurroundings(true);r.cam={target:[24,2,-73],az:2.78,polar:.34,distance:830,ortho:false};document.getElementById('viewName').textContent='Canal trough · clear base';r.render();}''')
 p.locator('#viewport').screenshot(path=str(OUT/'trough-overview.png'),timeout=90000)
 with p.expect_download(timeout=90000) as dl:p.locator('#exportButton').click()
 dl.value.save_as(str(OUT/'trough-export.png'))
 check('PNG export remains available',(OUT/'trough-export.png').stat().st_size>10000)
 check('No pending WebGL errors',p.evaluate('UPB_APP.renderer.gl.getError()')==0)
 check('No JavaScript errors or missing local assets',not errors and not missing,errors=errors,missing=missing)
 b.close();print('COMPLETE',len(checks),'browser checks',flush=True)
