"""Run with Python + NumPy + Shapely + Pillow. Verifies the delivered geometry against the supplied markup."""
from pathlib import Path
import json,math
import numpy as np
from shapely.geometry import Polygon,LineString,Point
from shapely.ops import unary_union
from PIL import Image
ROOT=Path(__file__).resolve().parents[1];d=json.loads((ROOT/'source/model-data.json').read_text());s=json.loads((ROOT/'source/surroundings-data.json').read_text());c=s['westCanal'];f=json.loads((ROOT/'source/canal-registration.json').read_text());results=[]
def check(name,ok,**details):
 results.append({'test':name,'pass':bool(ok),**details});print(('PASS ' if ok else 'FAIL ')+name,flush=True)
 assert ok,name
def mesh(m):return unary_union([Polygon(t) for t in m['triangles']])
water=mesh(c['water']);land=mesh(c['land']);path=mesh(c['path']);banks=Polygon((np.array(d['canal'])-d['map']['origin'])*d['map']['metresPerPixel']);allwater=water.union(banks);bank=LineString(c['nearBank']);banksBank=LineString(d['canalEdge']['nearBankWorld']);allbank=bank.union(banksBank)
check('New west water and land have valid, non-empty geometry',water.is_valid and land.is_valid and water.area>9000 and land.area>6000)
check('Every water triangle is nondegenerate',all(Polygon(t).area>1e-10 for t in c['water']['triangles']))
check('Water area agrees with stored mesh audit',abs(water.area-c['water']['area'])<.002)
check('Greenery is real land without water underneath',land.intersection(allwater).area<.002)
check('Old wrong western polygon generator is removed','const westLower=' not in (ROOT/'js/surroundings.js').read_text())
check('West and Banks water meet without a gap',water.distance(banks)<1e-6 and allwater.geom_type=='Polygon')
check('West near-bank seam exactly equals the Banks seam',np.linalg.norm(np.array(c['nearBank'][-1])-np.array(d['canalEdge']['nearBankWorld'][0]))<1e-6)
check('Combined water retains the existing far-bank kink',allwater.distance(Point(c['farFillSeam']))<1e-6)
check('Water meshes do not overlap at the seam',water.intersection(banks).area<.002)
check('All ten red-bank samples lie on the new shoreline',all(allbank.distance(Point(p))<.02 for p in f['redWorld']))
az,pol,ex,ey,ez,fl,cx,cy=f['parameters'];z=np.array([np.sin(pol)*np.sin(az),np.cos(pol),np.sin(pol)*np.cos(az)]);x=np.cross([0,1,0],z);x/=np.linalg.norm(x);R=np.stack([x,np.cross(z,x),-z]);eye=np.array([ex,ey,ez])
def project(q):
 p=(np.array([q[0],c['waterY'],q[1]])-eye)@R.T;return np.array([cx+fl*p[0]/p[2],cy-fl*p[1]/p[2]])
pxerr=max(np.linalg.norm(project(q)-px) for q,px in zip(f['redWorld'],f['redPixels']));check('Red guide reprojection remains within one screen pixel',pxerr<1,maximumPixels=float(pxerr))
im=np.asarray(Image.open(ROOT/c['reference']['file']).convert('RGB'));blue=(im[:,:,2]>150)&(im[:,:,0]<105)&(im[:,:,1]<180);blue[:480]=False;y,x=np.where(blue);x=x[::3];y=y[::3];rays=np.c_[(x-cx)/fl,-(y-cy)/fl,np.ones(len(x))]@R;pts=eye+((c['waterY']-ey)/rays[:,1])[:,None]*rays;n=sum(allwater.buffer(.05).covers(Point(p[0],p[2])) for p in pts);coverage=n/len(pts);check('New water covers at least 99% of blue annotation pixels',coverage>.99,covered=n,sampled=len(pts),fraction=coverage)
check('Corrected path does not project across the water',path.intersection(allwater).area<.002)
check('Corrected path reaches the Banks connector',LineString(c['pathCenterline']).distance(LineString((np.array(d['parkConnector'])-d['map']['origin'])*d['map']['metresPerPixel']))<1e-5)
check('The transverse promenade now meets the corrected connector',LineString(c['pathCenterline']).distance(Point(c['promenadeTrim']['worldIntersection']))<1e-5)
check('All new trees stand on exposed greenery',all(land.buffer(.01).covers(Point(p['position'])) for p in c['plants']))
check('New tree trunks stay off the water',all(allwater.distance(Point(p['position']))>2.9 for p in c['plants']))
check('New trees are set back from the park connector',all(path.distance(Point(p['position']))>2.9 for p in c['plants']))
check('Context layer remains optional and hidden by default',s['defaultVisible'] is False and c['layerId']>=100)
check('Runtime data has no nonfinite values','NaN' not in (ROOT/'js/data.js').read_text() and 'NaN' not in (ROOT/'js/surroundings-data.js').read_text())
check('Current canonical and runtime data agree',json.loads((ROOT/'js/surroundings-data.js').read_text().strip().removeprefix('window.UPB_SURROUNDINGS=').removesuffix(';'))==s)
report={'passed':len(results),'tests':results,'note':'Reprojection quantifies agreement with the supplied screenshot, not geographic survey accuracy.'};(ROOT/'source/canal-geometry-tests.json').write_text(json.dumps(report,indent=2));print('COMPLETE',len(results),'geometry checks')
