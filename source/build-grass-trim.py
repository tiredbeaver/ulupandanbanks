"""Trim only canal-facing upper grass parcels by a five-metre inward offset.
Runtime meshes and exclusion masks are stored in model-data.json; no runtime dependency.
"""
import json, math
from pathlib import Path
import numpy as np
from shapely.geometry import Polygon, LineString
from shapely.ops import unary_union
from shapely import set_precision, constrained_delaunay_triangles
from shapely.geometry.polygon import orient
ROOT=Path(__file__).resolve().parents[1]
d=json.loads((ROOT/'source/model-data.json').read_text())
inputs=json.loads((ROOT/'source/grass-trim-input.json').read_text())
ctx={'park':inputs['park'],'projects':[{'key':inputs['park']['coordinateProject'],'transform':inputs['parkTransform']}]}
STEP=float(inputs['setbackMetres'])
if not 0 < STEP < 15: raise ValueError('Setback must be between 0 and 15 model metres.')
W=lambda p:(np.array(p,dtype=float)-inputs['map']['origin'])*inputs['map']['metresPerPixel']
gp=next(p for p in ctx['projects'] if p['key']==ctx['park']['coordinateProject'])
a=math.radians(gp['transform'].get('rotation',0));R=np.array([[math.cos(a),-math.sin(a)],[math.sin(a),math.cos(a)]])
T=lambda p:np.array(gp['transform']['offset'])+gp['transform']['metresPerPixel']*R.dot(np.array(p))
site=Polygon([W(p) for p in inputs['banksBoundary']]); infill=unary_union([Polygon(t) for t in inputs['banksInfill']['triangles']]); park=Polygon([T(p) for p in ctx['park']['boundary']])
# Resolve sub-micrometre discrepancies on the shared original infill/site seam.
combined=set_precision(site,1e-6).union(set_precision(infill,1e-6))
assert combined.geom_type=='Polygon' and combined.is_valid
ring=list(combined.exterior.coords)[:-1]; iw=min(range(len(ring)),key=lambda i:ring[i][0]); east=W(inputs['banksBoundary'][4]);ie=min(range(len(ring)),key=lambda i:np.linalg.norm(np.array(ring[i])-east))
def arc(i,j,step):
 out=[ring[i]]
 while i!=j:
  i=(i+step)%len(ring);out.append(ring[i])
 return out
# The canal front is the shorter west-to-east arc, not the rear/road frontage.
alts=[arc(iw,ie,1),arc(iw,ie,-1)]; front=min(alts,key=lambda ar:LineString(ar).length)
assert all(b[0]>=a[0]-1e-5 for a,b in zip(front,front[1:])), 'Expected canal-facing west-to-east edge'
parkFront=[list(T(p)) for p in ctx['park']['boundary'][:2]]
def extend(points,n=15):
 pts=[np.array(p,dtype=float) for p in points];u=(pts[1]-pts[0]);u/=np.linalg.norm(u);v=(pts[-1]-pts[-2]);v/=np.linalg.norm(v)
 return [list(pts[0]-u*n),*[list(p) for p in pts],list(pts[-1]+v*n)]
def mask(front):
 return LineString(extend(front)).buffer(STEP,single_sided=True,join_style='mitre',cap_style='flat')
bmask=mask(front);pmask=mask(parkFront)
keepSite=site.difference(bmask);keepInfill=infill.difference(bmask);keepPark=park.difference(pmask)
removedB=site.union(infill).intersection(bmask); removedP=park.intersection(pmask)
def polys(g):
 if g.is_empty:return []
 if g.geom_type=='Polygon':return [g]
 return [part for x in g.geoms for part in polys(x)]
def rounded(p):return [round(float(v),8) for v in p]
def mesh(g):
 parts=[];tri=[]
 for part in polys(g):
  if part.area<1e-10:continue
  part=orient(part,sign=1)
  parts.append({'outer':[rounded(p) for p in list(part.exterior.coords)[:-1]],'holes':[[rounded(p) for p in list(h.coords)[:-1]] for h in part.interiors]})
  for t in constrained_delaunay_triangles(part).geoms:
   tri.append([rounded(p) for p in list(orient(t,sign=1).exterior.coords)[:3]])
 return {'parts':parts,'triangles':tri,'area':round(g.area,8)}
trim={'version':'1.0-grass-setback-5m','setbackMetres':STEP,
 'basis':'User-requested five-metre removal from the existing canal-facing upper grass edge. Measured perpendicular in world metres; not a translation of the canal, its paths, or the buildings. Side/rear parcel edges are retained outside the end intersections.',
 'scope':['retained park between Banks and Glades','Banks canal-facing grass from 57C through 57B and 58B to 58A'],
 'fronts':{'banks':[[float(v) for v in p] for p in front],'retainedPark':parkFront},
 'extendedFronts':{'banks':extend(front),'retainedPark':extend(parkFront)},
 'removed':{'banks':mesh(removedB),'retainedPark':mesh(removedP)},
 'surfaces':{'banksSlab':mesh(keepSite),'banksInfill':mesh(keepInfill),'retainedPark':mesh(keepPark)},
 'audit':{'originalBanksGrassArea':site.union(infill).area,'retainedBanksGrassArea':keepSite.union(keepInfill).area,'removedBanksGrassArea':removedB.area,
 'originalParkGrassArea':park.area,'retainedParkGrassArea':keepPark.area,'removedParkGrassArea':removedP.area,
 'banksFrontLength':LineString(front).length,'parkFrontLength':LineString(parkFront).length,'metresPerPixelBanks':d['map']['metresPerPixel'], 'metresPerPixelPark':gp['transform']['metresPerPixel'],
 'canalWaterAndPathsUnchanged':True,'residentialGeometryUnchanged':True,'noReplacementGrassInRemovedUpperSlab':True}}
# Check buildings are not touched by the strip.
for p in d['pairs']:
 assert Polygon([W(v) for v in p['outline']]).intersection(removedB).area<1e-8, p['block']
for g in [keepSite,keepInfill,keepPark,removedB,removedP]:assert g.is_valid
assert abs((keepSite.union(keepInfill)).area+removedB.area-site.union(infill).area)<1e-5
assert abs(keepPark.area+removedP.area-park.area)<1e-5
d['grassTrim']=trim
(ROOT/'source/model-data.json').write_text(json.dumps(d,indent=2,ensure_ascii=False)+'\n')
(ROOT/'source/grass-trim-5m.json').write_text(json.dumps(trim,indent=2)+'\n')
(ROOT/'js/data.js').write_text('window.UPB_DATA='+json.dumps(d,separators=(',',':'),ensure_ascii=False,allow_nan=False)+';\n')
print(json.dumps(trim['audit'],indent=2))
