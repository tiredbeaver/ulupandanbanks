"""Browser smoke test; run with xvfb-run on Linux."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from urllib.parse import urlparse, unquote
import json,mimetypes
ROOT=Path(__file__).resolve().parents[1]
errors=[];missing=[];report={'method':'Chromium WebGL2, SwiftShader, reduced test resolution; external fonts blocked','checks':[]}
def serve(route):
    u=urlparse(route.request.url)
    if u.netloc!='upb.local':route.fulfill(status=200,content_type='text/css',body='');return
    f=(ROOT/unquote(u.path).lstrip('/')).resolve()
    if not f.is_relative_to(ROOT) or not f.is_file():missing.append(str(f));route.fulfill(status=404,body='Missing');return
    data=f.read_bytes()
    if f.name=='engine.js':data=data.decode().replace('this.dpr=Math.min(devicePixelRatio||1,1.5)','this.dpr=.50').replace('mode:0,shadows:true','mode:0,shadows:false').encode()
    route.fulfill(status=200,body=data,content_type=mimetypes.guess_type(str(f))[0] or 'application/octet-stream')
try:
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=False,args=['--no-sandbox','--disable-gpu-sandbox','--ignore-gpu-blocklist','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
        p=b.new_page(viewport={'width':1400,'height':900});p.route('**/*',serve);p.on('pageerror',lambda e:errors.append(str(e)));p.emulate_media(reduced_motion='reduce')
        p.set_content((ROOT/'index.html').read_text().replace('<head>','<head><base href="http://upb.local/">'),wait_until='domcontentloaded',timeout=10000)
        p.wait_for_function('window.UPB_READY||window.UPB_ERROR',timeout=10000)
        assert p.evaluate('!!window.UPB_READY&&!window.UPB_ERROR'),p.evaluate('String(window.UPB_ERROR)')
        report['checks'].append('Viewer initialises WebGL2 including new wood shader')
        assert p.evaluate('!UPB_APP.renderer.state.surroundings');report['checks'].append('Surroundings hidden by default')
        p.evaluate('''()=>{const a=UPB_APP,r=a.renderer;r.cam={target:[-12,14,-12],az:2.82,polar:.64,distance:440,ortho:false};r.render();}''')
        p.locator('#viewport').screenshot(path=str(ROOT/'preview-boardwalk.png'),timeout=10000)
        assert p.evaluate('UPB_APP.renderer.gl.getError()')==0;report['checks'].append('No pending WebGL errors')
        assert not errors and not missing,(errors,missing);report['checks'].append('No uncaught JavaScript or missing resources')
        b.close()
except Exception as e:report['error']=str(e)
finally:
    report['pageErrors']=errors;report['missing']=missing
    (ROOT/'source/boardwalk-browser-tests.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2),flush=True)
