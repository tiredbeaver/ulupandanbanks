"""Independent plan-geometry diagnostics; requires shapely (authoring only)."""
from pathlib import Path
import json,math
from shapely.geometry import Polygon,LineString,Point
r=Path(__file__).resolve().parents[1]
d=json.loads((r/'source/model-data.json').read_text());g=json.loads((r/'source/dropoff57-world.json').read_text());checks=[]
def check(name,ok,**details):
 checks.append(dict(test=name,pass_=bool(ok),**details));print(('PASS ' if ok else 'FAIL ')+name);assert ok,name
s=d['map']['metresPerPixel'];o=d['map']['origin'];W=lambda p:[(p[0]-o[0])*s,(p[1]-o[1])*s]
road=LineString(g['approach']).buffer(g['width']/2,cap_style=2);pad=Polygon(g['polygon']);spine=LineString(g['spine']).buffer(3.6,cap_style=2)
check('Reduced pad and approach are valid plan polygons',pad.is_valid and road.is_valid)
check('Two-way approach connects physically to the main spine',road.intersection(spine).area>15)
check('Two-way approach connects physically to the roundabout',road.intersection(pad).area>1)
check('Roundabout and approach form one connected pavement shape',road.union(pad).union(spine).geom_type=='Polygon')
clearance=[]
for p in d['pairs']:
 poly=Polygon([W(v) for v in p['outline']]);clearance.append({'block':p['block'],'units':p['units'],'distance':road.distance(poly),'overlap':road.intersection(poly).area})
check('The new approach does not intersect any residential footprint',all(v['overlap']<1e-8 for v in clearance))
check('The approach has at least 2.0 m clearance to the nearest wing',min(v['distance'] for v in clearance)>=2.0,closest=sorted(clearance,key=lambda x:x['distance'])[:4])
check('The smaller roundabout does not intersect any residential footprint',all(pad.intersection(Polygon([W(v) for v in p['outline']])).area<1e-8 for p in d['pairs']))
c=d['dropoff57'];roof=Polygon([[g['center'][0]+math.cos(i*math.tau/7)*6.4*c['planScale'],g['center'][1]+math.sin(i*math.tau/7)*6.4*c['planScale']*.75] for i in range(7)])
check('The scaled porch footprint fits wholly inside the reduced pad',pad.contains(roof))
check('The approach ends before the central drop-off porch',road.distance(roof)>2)
check('No canal water or paired-bank path polygon is touched',not road.intersects(Polygon(d['canalNetwork']['waterPolygon'])) and all(not road.intersects(Polygon(p)) for p in d['canalNetwork']['pavedPolygons']))
check('Edited geometry stays inside the Banks site parcel',Polygon([W(p) for p in d['boundary']]).contains(road.union(pad)))
check('The existing road spine is continuous through the junction',LineString(g['spine']).distance(Point(g['approach'][0]))<1e-9)
(r/'source/dropoff57-geometry-tests.json').write_text(json.dumps({'tests':checks,'passed':len(checks)},indent=2))
print('COMPLETE',len(checks),'independent geometry checks')
