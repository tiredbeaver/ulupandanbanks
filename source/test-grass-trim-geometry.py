"""Independent geometric validation of the 5m cuts. Requires shapely and numpy."""
from pathlib import Path
import json,math
import numpy as np
from shapely.geometry import Polygon,LineString,Point
from shapely.ops import unary_union
ROOT=Path(__file__).resolve().parents[1]
d=json.loads((ROOT/'source/model-data.json').read_text());s=json.loads((ROOT/'source/surroundings-data.json').read_text());t=d['grassTrim'];checks=[]
def check(name,ok,**detail):
 checks.append({'test':name,'pass':bool(ok),**detail});print(('PASS ' if ok else 'FAIL ')+name);assert ok,name

def geom(m):return unary_union([Polygon(p['outer'],p['holes']) for p in m['parts']])
W=lambda p:(np.array(p)-d['map']['origin'])*d['map']['metresPerPixel']
gp=next(p for p in s['projects'] if p['key']==s['park']['coordinateProject'])
a=math.radians(gp['transform'].get('rotation',0));rot=np.array([[math.cos(a),-math.sin(a)],[math.sin(a),math.cos(a)]])
T=lambda p:np.array(gp['transform']['offset'])+gp['transform']['metresPerPixel']*rot.dot(p)
oldSite=Polygon([W(p) for p in d['boundary']]);oldInfill=unary_union([Polygon(p) for p in d['canalEdge']['grassInfill']['triangles']]);oldPark=Polygon([T(p) for p in s['park']['boundary']])
newSite=geom(t['surfaces']['banksSlab']);newInfill=geom(t['surfaces']['banksInfill']);newPark=geom(t['surfaces']['retainedPark'])
check('All kept and removed polygons are valid',all(geom(m).is_valid for m in [*t['surfaces'].values(),*t['removed'].values()]))
for key,old,new in [('banks',oldSite.union(oldInfill),newSite.union(newInfill)),('retainedPark',oldPark,newPark)]:
 gone=geom(t['removed'][key]);line=LineString(t['extendedFronts'][key])
 expected=old.intersection(line.buffer(5,single_sided=True,join_style='mitre',cap_style='flat'))
 check(f'{key}: removed footprint equals a 5m inward strip',gone.symmetric_difference(expected).area<2e-5,differenceSqM=gone.symmetric_difference(expected).area)
 check(f'{key}: no retained upper-grass face covers the removed strip',new.intersection(gone).area<2e-5)
 check(f'{key}: no grass is added outside the previous parcel',new.difference(old).area<2e-5)
 check(f'{key}: area is conserved as retained plus removed',abs(old.area-new.area-gone.area)<2e-5,removedSqM=gone.area)
 distances=[]
 for part in ([new] if new.geom_type=='Polygon' else new.geoms):
  ring=list(part.exterior.coords)
  for a,b in zip(ring,ring[1:]):
   mid=Point((np.array(a)+b)/2)
   if old.boundary.distance(mid)>.001:distances.append(line.distance(mid))
 check(f'{key}: new cut edges are 5m from the former canal-facing edge',len(distances)>0 and max(abs(x-5) for x in distances)<1e-5,minDistance=min(distances),maxDistance=max(distances))
for key,m in t['surfaces'].items():
 tris=unary_union([Polygon(tr) for tr in m['triangles']]);foot=geom(m)
 check(f'{key}: render triangles exactly cover the retained footprint',tris.symmetric_difference(foot).area<2e-5)
check('No Banks residential footprint intersects the removed strip',all(Polygon([W(v) for v in p['outline']]).intersection(geom(t['removed']['banks'])).area<1e-7 for p in d['pairs']))
check('Banks rear and side edges are unchanged outside the canal cut',newSite.boundary.difference(oldSite.boundary.buffer(.00002)).distance(LineString(t['extendedFronts']['banks']))>=4.9999)
report={'method':'Shapely polygon set differences, independent 5m buffers, perpendicular-distance and area checks in world metres.','passed':len(checks),'tests':checks}
(ROOT/'source/grass-trim-geometry-tests.json').write_text(json.dumps(report,indent=2));print('COMPLETE',len(checks),'geometry checks')
