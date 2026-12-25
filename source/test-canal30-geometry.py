"""Independent metric checks for the current 30m, two-bank canal release."""
import json
from pathlib import Path
import numpy as np
from shapely.geometry import Polygon,LineString,Point
from shapely.ops import unary_union
ROOT=Path(__file__).resolve().parents[1]
d=json.loads((ROOT/'source/model-data.json').read_text());sur=json.loads((ROOT/'source/surroundings-data.json').read_text());c=d['canalNetwork'];inp=json.loads((ROOT/'source/canal30-input.json').read_text());results=[]
def check(test,ok,**info):
 results.append({'test':test,'pass':bool(ok),**info});print(('PASS ' if ok else 'FAIL ')+test,flush=True)
 (ROOT/'source/canal30-geometry-tests.json').write_text(json.dumps({'tests':results,'passed':sum(x['pass'] for x in results)},indent=2));assert ok,test
p=np.array(c['nearBank']);q=np.array(c['northBank']);m=np.array(c['offsetVectors']);s=np.array(c['stations']);v=np.diff(p,axis=0);v/=np.linalg.norm(v,axis=1)[:,None];norm=np.c_[v[:,1],-v[:,0]]
curve=lambda t:p+t*m
poly=lambda lo,hi,a=0,b=None:Polygon(np.r_[curve(lo)[a:b],curve(hi)[a:b][::-1]])
water=poly(0,30);paths={k:poly(*c['bands'][k]) for k in ['southWalk','southCycle','northWalk','northCycle']}
check('Water width is specified as 30 metres, separate from bank paths',c['waterWidth']==30 and c['bands']['water']==[0,30])
widths=np.r_[np.einsum('ij,ij->i',q[:-1]-p[:-1],norm),np.einsum('ij,ij->i',q[1:]-p[1:],norm)]
check('Every water edge is exactly 30m away in the perpendicular direction',np.max(np.abs(widths-30))<1e-8,minMetres=float(min(widths)),maxMetres=float(max(widths)),measurements=len(widths))
check('Northern-bank segments are parallel to their corresponding southern segments',np.max(np.abs(np.cross(np.diff(q,axis=0),v)))<1e-8)
check('All accepted source-bank vertices remain fixed',np.max(np.abs(p[c['acceptedVertexIndices']]-c['acceptedNearBankVertices']))<1e-10)
check('The entire previous western bank remains on the current alignment',max(LineString(p).distance(Point(t)) for t in inp['west']['nearBank'])<1e-9)
check('Banks accepted bank remains fixed too',max(LineString(p).distance(Point(t)) for t in inp['banksCanalEdge']['nearBankWorld'])<1e-9)
check('Water geometry is one valid non-self-intersecting polygon',water.is_valid and water.area>20000 and LineString(q).is_simple)
check('Current width excludes north and south green banks',water.intersection(poly(-9,0)).area<1e-7 and water.intersection(poly(30,39)).area<1e-7)
check('Both walking paths are 2.2m wide',all(abs(c['bands'][k][1]-c['bands'][k][0]-2.2)<1e-9 for k in ['southWalk','northWalk']))
check('Both cycling lanes are 3.0m wide',all(abs(c['bands'][k][1]-c['bands'][k][0]-3)<1e-9 for k in ['southCycle','northCycle']))
check('Walking and cycling surfaces directly adjoin on both banks',paths['southWalk'].distance(paths['southCycle'])<1e-7 and paths['northWalk'].distance(paths['northCycle'])<1e-7)
check('All paths are valid and wholly outside the water',all(a.is_valid and a.intersection(water).area<1e-7 for a in paths.values()))
check('Paths are separated from the water by a one-metre verge',all(abs(LineString(curve(t)).distance(LineString(curve(bank)))-1)<.002 for t,bank in [(-1,0),(31,30)]))
sections=c['sections'];parts=[poly(0,30,a['startIndex'],a['endIndex']+1) for a in sections]
check('All three project sections exist', [a['key'] for a in sections]==['west','banks','east'])
check('Water meshes share exact endpoints with no overlaps or holes',unary_union(parts).symmetric_difference(water).area<1e-6 and sum(parts[i].intersection(parts[i+1]).area for i in range(2))<1e-6)
for name in paths:
 chunks=[poly(*c['bands'][name],a['startIndex'],a['endIndex']+1) for a in sections]
 check(name+' joins continuously across both project boundaries',unary_union(chunks).symmetric_difference(paths[name]).area<1e-6 and all(chunks[i].distance(chunks[i+1])<1e-7 for i in range(2)))
check('Walking and cycling cover the full modelled canal length',all(len(curve(t))==len(p) for t in [-1,-3.2,-6.2,31,33.2,36.2]) and c['length']>820)
check('Banks section is always visible, extensions are optional',sections[1]['layerId']==0 and sections[0]['layerId']>=100 and sections[2]['layerId']>=100 and sur['defaultVisible']==False)
check('Vista connecting promenade reaches the grey path',paths['southWalk'].buffer(1e-7).covers(Point(c['promenadeEndpoint'])))
check('The old west grass infill remains land, not water',unary_union([Polygon(t) for t in sur['westCanal']['land']['triangles']]).intersection(water).area<1e-4)
check('Bridge crossing treatments are explicit and nonempty',c['roadCrossings']['area']>100 and c['bridgeTreatment']['clippedRaisedTriangles']>0)
bridge=Polygon(c['bridgePolygon']);trans=unary_union([Polygon(a) for key in ['roadPolygons','walkPolygons','cyclePolygons','medianPolygons'] for a in d['frontage']['boundaryRoutes'][key]])
check('Updated bridge underside covers transport across the complete water width',trans.intersection(water).difference(bridge).area<.005)
check('No bridge rail cuts across either bank path',all(LineString(a['points']).intersection(unary_union(list(paths.values())).buffer(.02)).length<.001 for a in d['frontage']['boundaryRoutes']['rails']))
check('Bank coordinates and settings are finite',all(np.isfinite(v).all() for v in [p,q,m,s]))
check('Source snapshot and active model data are identical',json.loads((ROOT/'source/canal-network.json').read_text())==c)
check('Legacy water render calls have been replaced',"scene.polygon(D.canal.map(W)" not in (ROOT/'js/model.js').read_text() and "horizontalMesh(west.water" not in (ROOT/'js/surroundings.js').read_text() and "const eastUpper=" not in (ROOT/'js/surroundings.js').read_text())
print('COMPLETE',len(results),'metric geometry checks')
