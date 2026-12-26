"""Restore upper ground from the five-metre setback footprints, clipping exact canal intersections.
Requires Shapely >= 2.1 for constrained triangulation. The shipped viewer needs no Python.
"""
from pathlib import Path
import json
from shapely import constrained_delaunay_triangles, make_valid, set_precision
from shapely.geometry import Polygon
from shapely.geometry.polygon import orient
from shapely.ops import unary_union
ROOT=Path(__file__).resolve().parents[1]
D=json.loads((ROOT/'source/model-data.json').read_text())
c=D['canalNetwork']; g=D['grassTrim']
# Keep the existing 5m setback, adding a narrow visual clearance around the full
# canal and both paths. Never discard a large terrain triangle just because an edge touches a path.
clearance=.25
mask=unary_union([make_valid(Polygon(p)) for p in [c['waterPolygon'],*c['pavedPolygons']]]).buffer(clearance,join_style='mitre')
mask=set_precision(mask,1e-6)
def polys(p):
    if p.is_empty:return []
    if p.geom_type=='Polygon':return [p]
    if hasattr(p,'geoms'):return [q for x in p.geoms for q in polys(x)]
    return []
def geo(m):return unary_union([make_valid(Polygon(p['outer'],p['holes'])) for p in m['parts']])
def mesh(poly):
    parts=[]; tri=[]
    for p in polys(poly):
        if p.area<1e-4:continue
        p=orient(p,sign=1)
        parts.append({'outer':[list(x) for x in list(p.exterior.coords)[:-1]],'holes':[[list(x) for x in list(r.coords)[:-1]] for r in p.interiors]})
        tri.extend([[list(x) for x in list(orient(t,sign=1).exterior.coords)[:3]] for t in constrained_delaunay_triangles(p).geoms])
    area=sum(Polygon(t).area for t in tri)
    return {'parts':parts,'triangles':tri,'area':area}
result={'version':'1.1-matched-green-ground','basis':'Restore the upper terrain remaining after the previous five-metre setback. Subtract the actual canal/path polygons plus a 0.25m clearance before triangulation, instead of discarding entire triangles. Banks matches Vista and Glades grass colour and material; retained park stays green.','clearanceMetres':clearance,'banksColor':'#8c9761','banksMaterial':4,'surfaces':{},'audit':{}}
for k in ['banksSlab','banksInfill','retainedPark']:
    before=geo(g['surfaces'][k]); cut=set_precision(before,1e-6).difference(mask)
    m=mesh(cut); actual=geo(m); tris=unary_union([Polygon(t) for t in m['triangles']])
    assert actual.is_valid
    assert tris.symmetric_difference(actual).area<1e-6,k
    assert actual.intersection(mask).area<1e-6,k
    assert actual.difference(before).area<1e-3,k
    result['surfaces'][k]=m
    result['audit'][k]={'previousSetbackArea':before.area,'restoredSafeArea':m['area'],'removedForPathClearance':before.area-m['area'],'triangles':len(m['triangles'])}
# All footprint areas formerly supported by the 5m-trimmed slab remain supported.
W=lambda p:[(p[i]-D['map']['origin'][i])*D['map']['metresPerPixel'] for i in range(2)]
old=geo(g['surfaces']['banksSlab']); new=geo(result['surfaces']['banksSlab'])
for p in D['pairs']:
    fp=Polygon([W(v) for v in p['outline']])
    assert fp.intersection(old).difference(new).area<1e-3,(p['block'],p['units'])
D['groundFinish']=result
(ROOT/'source/model-data.json').write_text(json.dumps(D,indent=2,ensure_ascii=False)+'\n')
(ROOT/'source/green-ground-finish.json').write_text(json.dumps(result,indent=2)+'\n')
print(json.dumps(result['audit'],indent=2))
