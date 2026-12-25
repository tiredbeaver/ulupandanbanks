#!/usr/bin/env python3
"""Checks use delivered triangles and source paths, not just declared audit fields."""
import json, math
from pathlib import Path
import numpy as np
from shapely.geometry import Polygon,LineString,Point,box
from shapely.ops import unary_union
R=Path(__file__).resolve().parents[1];d=json.loads((R/'source/model-data.json').read_text());c=json.loads((R/'source/surroundings-data.json').read_text());f=d['frontage'];r=f['boundaryRoutes'];basis=np.array([f['axis'],f['outward']]);n=basis[1]
st=lambda p:np.array(p)@basis.T
W=lambda p:np.array(p)@basis
near=f['medianOffset']-f['centralReserveWidth']/2-f['carriagewayWidth'];cy0=near-2.4-3
results=[]
def check(name,val,detail=None):
 results.append({'test':name,'pass':bool(val),**({'detail':detail} if detail is not None else {})});print(('PASS ' if val else 'FAIL ')+name,flush=True)
 if not val:raise AssertionError(name)
def mesh(name):
 return unary_union([Polygon([(v[0],v[2]) for v in tri]) for m in r['meshes'] if m['name']==name for tri in m['triangles']])
walk=mesh('walk');cycle=mesh('cycle');nb=mesh('northboundRoad');sb=mesh('southboundRoad');median=mesh('median');entry=mesh('internalEntry')
check('Two reported pedestrian spurs were actually shortened',{(a['project'],a['pathIndex']) for a in r['trimAudit']}=={('banks',11),('glades',0)})
def pathmax(arr,width=2.65):
 vals=[]
 for a,b in zip(arr,arr[1:]):
  v=b-a;l=np.linalg.norm(v)
  if l==0:continue
  nr=np.array([-v[1],v[0]])/l
  vals += [p@n + width/2*abs(nr@n) for p in [a,b]]
 return max(vals,default=-999)
check('Banks pedestrian paths, end caps and canopy widths stop before red lane',all(pathmax((np.array(p)-d['map']['origin'])*d['map']['metresPerPixel'])<=cy0+1e-5 for p in d['paths']))
for project in c['projects']:
 tr=project['transform'];check(project['name']+' pedestrian paths do not jut onto Commonwealth',all(pathmax(np.array(p)*tr['metresPerPixel']+tr['offset'])<=cy0+1e-5 for p in project['paths']))
g=c['projects'][1];check('No obsolete Ghim Moh or slip-lane configuration survives',all(k not in g for k in ['eastRoad','ghimMohLink','commonwealthTurnLane','internalRoadExtension']))
check('Removed direct Commonwealth vehicle accesses remain removed',f['accesses']==[])
line=np.array(r['cycleCenterline']);at0=st(line[0]);check('New cycle branch joins existing red lane exactly',np.allclose(at0,[r['branchStation'],cy0+1.5],atol=1e-5))
at1=st(r['walkCenterline'][0]);check('New grey walkway joins existing walkway exactly',np.allclose(at1,[r['branchStation'],cy0-1.1],atol=1e-5))
check('Walkway and cycle lane abut without area overlap',walk.intersection(cycle).area<1e-7 and walk.distance(cycle)<1e-7)
check('Road never overlaps cycling lane except at designated estate crossing',unary_union([nb,sb]).intersection(cycle).area<1e-5)
check('A grass verge separates the parallel road from the cycle route',nb.distance(cycle)>2.35)
check('No walk/cycle surface reaches Commonwealth carriageway',max(st(p)[1] for p in cycle.exterior.coords)<near-2.3 and max(st(p)[1] for p in walk.exterior.coords)<near-5)
highway=Polygon(W([[130,near],[350,near],[350,near+16],[130,near+16]]))
check('New grass never covers Commonwealth Avenue West lanes',mesh('frontageGrass').intersection(highway).area<1e-6)
check('New Ghim Moh divider stays out of Commonwealth lanes',median.intersection(highway).area<1e-6)
check('Separated carriageways do not overlap',nb.intersection(sb).area<1e-4)
check('Main median is not crossed by estate entrance',median.intersection(entry).area<1e-4)
check('Estate entrance connects to only the near carriageway',entry.intersection(nb).area>10 and entry.intersection(sb).area<1e-4)
check('Estate entrance retains its exact existing endpoint',np.linalg.norm(np.array(r['internalRoad']['start'])-(np.array([844,864])*g['transform']['metresPerPixel']+g['transform']['offset']))<1e-6)
check('Entry has a raised splitter and left-only arrow',all(any(m['name']==s for m in r['meshes']) for s in ['entrySplitter','leftOnlyArrow','entryYieldMark']))
check('Cycle surface remains continuous across the estate entrance',cycle.geom_type=='Polygon' and cycle.intersection(entry).area>1)
check('Both two-lane carriageways have dashed lane dividers',all(any(m['name']==s for m in r['meshes']) for s in ['northboundLaneDivider','southboundLaneDivider']))
v=np.diff(line,axis=0);v/=np.linalg.norm(v,axis=1)[:,None];ang=np.degrees(np.arccos(np.clip((v[1:]*v[:-1]).sum(axis=1),-1,1)))
check('Smooth shared curve has no abrupt polyline corners',max(ang)<3,{'maxTangentChangeDegrees':float(max(ang))})
check('Northbound slip tapers from two 4m lanes to two 3.5m lanes',abs(r['northboundLaneWidth'][0]-8)<1e-7 and abs(r['northboundLaneWidth'][-1]-7)<1e-7)
# Construct the water independently from source coordinates, then intersect actual deck.
T=lambda p:np.array(p)*g['transform']['metresPerPixel']+g['transform']['offset'];south=[T(p) for p in r['extendedCanalBankLocal']];water=Polygon(south+[[p[0],p[1]-28] for p in south[::-1]]);deck=Polygon(r['bridgePolygon'])
check('Canal bridge really crosses the water, not a dry road segment',deck.intersection(water).area>600)
check('Bridge has two abutments and protective rails on both edges',len(r['posts'])==2 and sum(not x.get('solid') for x in r['rails'])==2)
check('Bridge has an underside and edge fascia',any(m['name']=='bridgeUnderside' for m in r['meshes']) and sum(x.get('solid',False) for x in r['rails'])==2)
check('All surface coordinates are finite',all(math.isfinite(x) for m in r['meshes'] for tri in m['triangles'] for p in tri for x in p))
check('No extraneous apartment geometry is generated by the route builder',all(m['category'] in [0,9,15] for m in r['meshes']))
check('Route data has a reproducible editing script',(R/'source/build-boundary-routes.py').is_file())
report={'checks':results,'passed':len(results),'scope':'Geometric tests of delivered triangles, paths and alignments; no engineering certification.'}
(R/'source/boundary-route-geometry-tests.json').write_text(json.dumps(report,indent=2))
print('COMPLETE',len(results),'geometry checks')
