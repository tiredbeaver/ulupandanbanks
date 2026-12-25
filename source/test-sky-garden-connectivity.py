"""Verify the generated deck mesh rather than trusting stored connectivity metadata.
Development-time dependencies: Shapely. The website itself has no such dependency.
"""
from pathlib import Path
from shapely.geometry import Polygon,Point,LineString
from shapely.ops import unary_union
import json,math
ROOT=Path(__file__).resolve().parents[1]
D=json.loads((ROOT/'source/model-data.json').read_text());G=D['skyGarden'];tests=[]
S=D['map']['metresPerPixel'];O=D['map']['origin']
def W(p):return ((p[0]-O[0])*S,(p[1]-O[1])*S)
def check(test,ok,**detail):
 tests.append({'test':test,'pass':bool(ok),**detail});print(('PASS ' if ok else 'FAIL ')+test)
 if not ok:raise AssertionError(test)
wings={p['block']+'-'+ '-'.join(map(str,p['units'])):Polygon([W(q) for q in p['outline']]) for p in D['pairs'] if p['block'] in G['blocks']}
core=unary_union([Polygon(c['coreFootprint']) for c in G['circulation']])
triangles=[Polygon(t) for c in G['circulation']+G['bridges'] for t in c['deck']['triangles']]
newdeck=unary_union(triangles)
joined=unary_union(list(wings.values())+[newdeck]).difference(core).buffer(0)
check('Rendered garden slabs and added deck triangles form one connected surface',joined.geom_type=='Polygon',geometryType=joined.geom_type)
check('All 15 residential wings are part of the joined surface',len(wings)==15 and all(joined.buffer(.001).covers(p.difference(core)) for p in wings.values()))
check('New circulation does not occupy the solid lift-shaft footprints',newdeck.intersection(core).area<.0001,overlapSquareMetres=newdeck.intersection(core).area)
walk=unary_union([Polygon(t) for c in G['circulation']+G['bridges'] for t in c['pathSurface']['triangles']])
check('The clear walkway alone forms one continuous network around the cores',walk.buffer(.00001).geom_type=='Polygon')
check('All bridge centreline points are supported by the continuous garden',all(joined.buffer(.001).covers(LineString(b['centerline'])) for b in G['bridges']))
check('Every bridge remains open at its two landings',all(not LineString([r['a'],r['b']]).crosses(LineString(b['centerline'])) for r in G['rails'] for b in G['bridges']))
rectangles=[]
for key,pl in G['planting'].items():
 p=next(p for p in D['pairs'] if p['block']+'-'+ '-'.join(map(str,p['units']))==key)
 a=math.radians(p['angle']);u=[math.cos(a),math.sin(a)];v=p['outward']
 for plant in pl.get('roofPlanters',[])+([pl['terracePlanter']] if 'terracePlanter' in pl else []):
  c=plant['center'];w,d=plant['size'];poly=Polygon([(c[0]+u[0]*s*w/2+v[0]*t*d/2,c[1]+u[1]*s*w/2+v[1]*t*d/2) for s,t in [(-1,-1),(1,-1),(1,1),(-1,1)]])
  rectangles.append((key,poly))
check('Planter boxes remain within their own garden footprint',all(wings[k].buffer(.001).covers(p) for k,p in rectangles))
check('Planter boxes leave the walkway clear',all(p.intersection(walk).area<.0001 for _,p in rectangles))
check('Deck levels match every original 33-storey roof / L34 terrace',abs(G['deckTop']-(D['assumptions']['groundFloorHeight']+32*D['assumptions']['typicalFloorHeight']+.25))<.000001)
(ROOT/'source/sky-garden-connectivity-tests.json').write_text(json.dumps({'version':D['version'],'passed':len(tests),'tests':tests},indent=2))
print('COMPLETE',len(tests),'connectivity checks')
