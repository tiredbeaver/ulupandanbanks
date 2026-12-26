#!/usr/bin/env python3
"""Rebuild the illustrative H&MC parcel without changing existing model geometry.
Uses the accepted Glades boundary, canal slope boundary and Ghim Moh Link footprint.
Authoring requirements: numpy and shapely. The website itself has no dependencies.
"""
from pathlib import Path
import json, math, random
import numpy as np
from shapely.geometry import Polygon, Point
from shapely.ops import unary_union, triangulate
ROOT = Path(__file__).resolve().parents[1]
D = json.loads((ROOT/'source/model-data.json').read_text())
C = json.loads((ROOT/'source/surroundings-data.json').read_text())
g = next(p for p in C['projects'] if p['key']=='glades')
T = lambda p: np.asarray(p, dtype=float)*g['transform']['metresPerPixel'] + g['transform']['offset']
c = D['canalNetwork']; p=np.asarray(c['nearBank']); m=np.asarray(c['offsetVectors'])
routes = unary_union([Polygon(a).buffer(0) for a in D['frontage']['boundaryRoutes']['footprint']])
# This envelope covers only the reserved parcel north of the existing Glades edge.
envelope = Polygon(T([[729,235],[946,335],[1206,444],[1450,230],[835,80]]))
inland = Polygon(np.vstack([p-14*m,(p-180*m)[::-1]])).buffer(0)
park = next(pr for pr in C['projects'] if pr['key']==C['park']['coordinateProject'])
PT=lambda x:np.asarray(x)*park['transform']['metresPerPixel']+park['transform']['offset']
parcel = envelope.intersection(inland).difference(Polygon(T(g['boundary']))).difference(Polygon(PT(C['park']['boundary']))).difference(routes.buffer(.1)).buffer(0)
if parcel.geom_type=='MultiPolygon': parcel=max(parcel.geoms,key=lambda a:a.area)
assert parcel.is_valid and parcel.area>3000
angle=math.radians(22);u=np.array([math.cos(angle),math.sin(angle)]);v=np.array([-u[1],u[0]])
length,depth=62.,17.
def rect(center):
 return Polygon([center+u*a+v*b for a,b in [(-length/2,-depth/2),(length/2,-depth/2),(length/2,depth/2),(-length/2,depth/2)]])
# Centre the rectangular placeholder in the available land, maintaining clear margins.
centroid=np.array(parcel.centroid.coords[0]); candidates=[]
for x in np.arange(255.,292.,.5):
 for z in np.arange(24.,47.,.5):
  q=np.array([x,z]);foot=rect(q)
  if parcel.contains(foot.buffer(3.5)):
   candidates.append((np.linalg.norm(q-centroid),q,foot))
_,center,foot=min(candidates,key=lambda a:a[0])
ring=foot.buffer(3.25,join_style=2).difference(foot.buffer(1.35,join_style=2)).intersection(parcel.buffer(-.3))
walk_clear=ring.buffer(1.8);tree_clear=foot.buffer(4.5)
rng=random.Random(5305);plants=[]
# Deterministic perimeter planting followed by sparse interior planting.
inner=parcel.buffer(-3.4)
for dist in np.arange(3.,inner.exterior.length,8.6):
 q=inner.exterior.interpolate(float(dist));a=np.array(q.coords[0])
 if not walk_clear.contains(q) and not tree_clear.contains(q):plants.append({'position':a.tolist(),'height':round(rng.uniform(4.8,6.3),3)})
x0,z0,x1,z1=parcel.bounds
for _ in range(1500):
 if len(plants)>=42:break
 q=Point(rng.uniform(x0,x1),rng.uniform(z0,z1));a=np.array(q.coords[0])
 if not inner.contains(q) or walk_clear.contains(q) or tree_clear.contains(q):continue
 if any(np.linalg.norm(a-np.array(b['position']))<7 for b in plants):continue
 plants.append({'position':a.tolist(),'height':round(rng.uniform(4.8,6.3),3)})

def packed(shape):
 parts=list(shape.geoms) if hasattr(shape,'geoms') else [shape]
 triangles=[];boundaries=[]
 for q in parts:
  if q.area<1e-7:continue
  boundaries.append({'outer':list(q.exterior.coords)[:-1],'holes':[list(r.coords)[:-1] for r in q.interiors]})
  triangles.extend([list(t.exterior.coords)[:3] for t in triangulate(q) if q.covers(t)])
 area=sum(Polygon(t).area for t in triangles)
 assert abs(area-shape.area)<1e-5,(area,shape.area)
 return {'parts':boundaries,'triangles':triangles,'area':shape.area}

height=D['assumptions']['groundFloorHeight']+4*D['assumptions']['typicalFloorHeight']
H={'version':'1.0-conceptual-hmc','label':'H&MC','layerId':410,'category':18,'defaultVisible':False,
 'basis':'User-requested five-storey, translucent white placeholder on the parcel between Glades 53A and the canal. Parcel is clipped against the accepted canal-slope and road footprints. Block footprint, landscape and height conventions are illustrative, not an approved design.',
 'coordinateSystem':'World metres; x east, y up, z south','groundY':.02,'groundColor':'#8c9761','groundMaterial':4,
 'ground':packed(parcel),'walk':packed(ring),'walkY':.13,'walkColor':'#b7ad95','plants':plants,
 'block':{'center':center.tolist(),'axis':u.tolist(),'normal':v.tolist(),'length':length,'depth':depth,'storeys':5,'height':height,'baseY':.02,
 'footprint':list(foot.exterior.coords)[:-1],'color':'#ffffff','opacity':.28,'material':10,
 'floorHeights':[D['assumptions']['groundFloorHeight']+i*D['assumptions']['typicalFloorHeight'] for i in range(5)]},
 'audit':{'parcelArea':parcel.area,'footprintArea':foot.area,'minimumBlockToParcelEdge':parcel.boundary.distance(foot),'canalWaterClearance':foot.distance(Polygon(c['waterPolygon'])),
 'pavedCanalOverlapArea':sum(parcel.intersection(Polygon(q)).area for q in c['pavedPolygons']),'roadOverlapArea':parcel.intersection(routes).area,'existingGladesOverlapArea':parcel.intersection(Polygon(T(g['boundary']))).area}}
C['hmc']=H
(ROOT/'source/hmc-layout.json').write_text(json.dumps(H,indent=2)+'\n')
(ROOT/'source/surroundings-data.json').write_text(json.dumps(C,indent=2)+'\n')
(ROOT/'js/surroundings-data.js').write_text('window.UPB_SURROUNDINGS='+json.dumps(C,separators=(',',':'),allow_nan=False)+';\n')
print(json.dumps({'center':center.tolist(),'height':height,'trees':len(plants),'audit':H['audit']},indent=2))
