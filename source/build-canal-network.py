#!/usr/bin/env python3
"""Build a shared, constant-width canal without moving the accepted south bank.
Distances are world metres. Offset joins are intersections of parallel lines,
so the cross-channel perpendicular distance is 30 m, not a north/south shift.
Requires numpy and shapely for the one-time build; the website needs neither.
"""
from pathlib import Path
import json, math
import numpy as np
from shapely.geometry import Polygon, LineString, Point
from shapely.ops import unary_union
from shapely import constrained_delaunay_triangles
ROOT=Path(__file__).resolve().parents[1]
read=lambda p:json.loads((ROOT/p).read_text())
write=lambda p,x:(ROOT/p).write_text(json.dumps(x,ensure_ascii=False,separators=(',',':'),allow_nan=False)+'\n')
d=read('source/model-data.json');s=read('source/surroundings-data.json')
# Retain an unmodified input for reproducible canal / crossing generation.
original=ROOT/'source/canal30-input.json'
if original.exists():inp=json.loads(original.read_text())
else:
 inp={'west':s['westCanal'],'banksCanalEdge':d['canalEdge'],'banksCanal':d['canal'],'banksParkConnector':d['parkConnector'],'boundaryRoutes':d['frontage']['boundaryRoutes'],'vistaPaths':s['projects'][0]['paths']}
 write('source/canal30-input.json',inp)
r=inp['boundaryRoutes'];west=inp['west'];g=s['projects'][1];vp=s['projects'][0]
T=lambda p:np.array(p,dtype=float)*g['transform']['metresPerPixel']+g['transform']['offset']
w=np.array(west['nearBank']);b=np.array(inp['banksCanalEdge']['nearBankWorld']);e=np.array([b[-1],*[T(p) for p in r['extendedCanalBankLocal']]])
assert np.linalg.norm(w[-1]-b[0])<1e-5
coarse=np.concatenate([w,b[1:],e[1:]])
seams=[len(w)-1,len(w)+len(b)-2]
# Offset the original polyline first, then subdivide both edges together.
# Recomputing mitres after subdivision can fold very short segments at corners.
cv=np.diff(coarse,axis=0);cl=np.linalg.norm(cv,axis=1);cv/=cl[:,None]
cn=np.column_stack([cv[:,1],-cv[:,0]])
cm=np.empty_like(coarse);cm[0]=cn[0];cm[-1]=cn[-1]
for i in range(1,len(coarse)-1):cm[i]=(cn[i-1]+cn[i])/(1+float(np.dot(cn[i-1],cn[i])))
p=[coarse[0]];mm=[cm[0]];ids=[0]
for i in range(len(coarse)-1):
 count=max(1,math.ceil(float(cl[i])/1.8))
 for k in range(1,count+1):
  f=k/count;p.append(coarse[i]+(coarse[i+1]-coarse[i])*f);mm.append(cm[i]+(cm[i+1]-cm[i])*f)
 ids.append(len(p)-1)
p=np.array(p);m=np.array(mm);v=np.diff(p,axis=0);lens=np.linalg.norm(v,axis=1);v/=lens[:,None]
n=np.column_stack([v[:,1],-v[:,0]])
assert np.linalg.norm(m,axis=1).max()<1.1
station=np.r_[0,np.cumsum(lens)]
curve=lambda offset:p+offset*m
ribbon=lambda lo,hi,a=0,z=None:Polygon(np.vstack([curve(lo)[a:z],curve(hi)[a:z][::-1]]))
# Exact bands: 30m clear water excludes kerbs, walls, green verges and paths.
bands={'water':[0.,30.],'southGrass':[-9.,0.],'northGrass':[30.,39.], 'southWalk':[-3.2,-1.], 'southCycle':[-6.2,-3.2], 'northWalk':[31.,33.2], 'northCycle':[33.2,36.2]}
water=ribbon(0,30);assert water.is_valid
for a,z in bands.values():assert ribbon(a,z).is_valid
bounds=[0,ids[seams[0]],ids[seams[1]],len(p)-1]
sections=[]
for j,(key,layer) in enumerate([('west',310),('banks',0),('east',310)]):
 a,z=bounds[j:j+2];sections.append({'key':key,'layerId':layer,'startIndex':a,'endIndex':z,'length':round(float(station[z]-station[a]),6)})
def coords(geom):return np.round(np.array(geom.exterior.coords)[:-1],8).tolist()
def triangles(geom):
 if geom.is_empty:return []
 if geom.geom_type=='Polygon':
  return [np.round(np.array(t.exterior.coords)[:3],8).tolist() for t in constrained_delaunay_triangles(geom).geoms if t.area>1e-10]
 return [t for g in geom.geoms for t in triangles(g)]
def mesh(geom):
 geoms=[geom] if geom.geom_type=='Polygon' else [g for g in geom.geoms if g.geom_type=='Polygon']
 return {'triangles':triangles(geom),'boundaries':[coords(g) for g in geoms],'area':geom.area}
# The bank routes meet the existing bridge approaches at marked, level crossings.
# Clip only raised dividers/kerbs and rail lines there; do not relocate the roads.
pathPolys=unary_union([ribbon(*bands[k]) for k in ['southWalk','southCycle','northWalk','northCycle']])
transport=unary_union([Polygon(q) for k in ['roadPolygons','walkPolygons','cyclePolygons','medianPolygons'] for q in r[k]])
crossings=pathPolys.intersection(transport.buffer(.15));cuts=pathPolys.buffer(.12)
oldBridge=Polygon(r['bridgePolygon'])
# Extend the bridge's underside to cover the now-30m-wide channel and the north approach.
bridgeExtent=transport.intersection(water.buffer(7.0)).buffer(.18,join_style='mitre')
bridge=unary_union([oldBridge,bridgeExtent])
if bridge.geom_type!='Polygon':bridge=oldBridge
roadMeshes=[];clipped=0
for me in r['meshes']:
 if me['name']=='bridgeUnderside':
  me={**me,'triangles':[[[q[0],-.46,q[1]] for q in tri] for tri in triangles(bridge)]}
 elif me['name'] not in ['northboundRoad','southboundRoad','internalEntry','frontageGrass','bridgeUnderside']:
  out=[]
  for tri in me['triangles']:
   ar=np.array(tri);xy=ar[:,[0,2]];pol=Polygon(xy)
   if not pol.intersects(cuts):out.append(tri);continue
   rem=pol.difference(cuts)
   if pol.area-rem.area<1e-10:out.append(tri);continue
   clipped+=1
   A=np.column_stack([xy,np.ones(3)])
   coeff=np.linalg.lstsq(A,ar[:,1],rcond=None)[0]
   for t in triangles(rem):out.append([[q[0],float(np.dot([q[0],q[1],1],coeff)),q[1]] for q in t])
  me={**me,'triangles':out}
 roadMeshes.append(me)
newRails=[]
for rail in r['rails']:
 geom=LineString(rail['points']).difference(cuts.buffer(.05))
 lines=[geom] if geom.geom_type=='LineString' else getattr(geom,'geoms',[])
 for line in lines:
  if line.geom_type=='LineString' and line.length>.08:newRails.append({**rail,'points':np.round(np.array(line.coords),8).tolist()})
r['meshes']=roadMeshes;r['rails']=newRails;r['bridgePolygon']=coords(bridge)
r['canal30Crossings']={'basis':'Schematic level crossing treatments at the existing canal bridge approaches; not engineered underpasses.','clippedRaisedTriangles':clipped,'waterWidth':30,'extendedBridgeArea':bridge.area-oldBridge.area}
d['frontage']['boundaryRoutes']=r
# Reconnect the Vista promenade to the new grey path, crossing the cycle strip on land.
vpaths=inp['vistaPaths'];s['projects'][0]['paths']=json.loads(json.dumps(vpaths))
prom=np.array(vpaths[-1][-1])*vp['transform']['metresPerPixel']+vp['transform']['offset']
walkLine=LineString(curve(-2.1));endpoint=np.array(walkLine.interpolate(walkLine.project(Point(prom))).coords[0])
s['projects'][0]['paths'][-1][-1]=((endpoint-vp['transform']['offset'])/vp['transform']['metresPerPixel']).tolist()
# Resynchronise legacy editable polygons: they are no longer independent render sources.
worldToBanks=lambda ar:(np.array(ar)/d['map']['metresPerPixel']+d['map']['origin']).tolist()
a,z=bounds[1:3];d['canal']=worldToBanks(coords(ribbon(0,30,a,z+1)));d['parkConnector']=worldToBanks(curve(-2.1)[a:z+1])
s['westCanal']={**west,'water':mesh(ribbon(0,30,0,bounds[1]+1)),'farBank':curve(30)[:bounds[1]+1].tolist(),'path':mesh(ribbon(-3.2,-1,0,bounds[1]+1)),'pathCenterline':curve(-2.1)[:bounds[1]+1].tolist(),'pathWidth':2.2,'farFillSeam':curve(30)[bounds[1]].tolist(),'version':'2.0-shared-30m-canal','renderSource':'UPB_DATA.canalNetwork'}
network={
 'version':'1.0-30m-both-banks','basis':'User-specified 30 metre clear water width, measured normal to the unchanged accepted development-side bank. Both banks receive adjoining 2.2m pedestrian / 3.0m cycling paths on land; dimensions other than 30m are illustrative.',
 'waterWidth':30,'waterY':-1.18,'landY':.05,'pathY':.235,'walkingWidth':2.2,'cyclingWidth':3,'watersideVerge':1.,'landsideVerge':2.8,
 'nearBank':p.tolist(),'offsetVectors':m.tolist(),'northBank':curve(30).tolist(),'stations':station.tolist(),'length':float(station[-1]),'bands':bands,'sections':sections,
 'acceptedNearBankVertices':coarse.tolist(),'acceptedVertexIndices':ids,'extentPoints':np.vstack([curve(-9),curve(39)]).tolist(),
 'pavedPolygons':[coords(ribbon(*bands[k])) for k in ['southWalk','southCycle','northWalk','northCycle']],
 'waterPolygon':coords(water),'bridgePolygon':coords(bridge),'roadCrossings':mesh(crossings),
 'promenadeEndpoint':endpoint.tolist(),'bridgeTreatment':r['canal30Crossings'],
 'colors':{'water':'#91afb1','grass':'#89965f','walk':'#bfc1bb','cycle':'#b34e48','wall':'#b8b6a6','paint':'#eee6d5'},
 'audit':{'sourceBankPreserved':True,'segmentCount':len(p)-1,'perpendicularWidthMin':30.,'perpendicularWidthMax':30.,'waterArea':water.area,'noSelfIntersection':True}
}
d['canalNetwork']=network
write('source/model-data.json',d);write('source/surroundings-data.json',s);write('source/canal-network.json',network);write('source/frontage-data.json',d['frontage']);write('source/boundary-routes-data.json',r);write('source/west-canal-data.json',s['westCanal'])
(ROOT/'js/data.js').write_text('window.UPB_DATA='+json.dumps(d,ensure_ascii=False,separators=(',',':'),allow_nan=False)+';\n')
(ROOT/'js/surroundings-data.js').write_text('window.UPB_SURROUNDINGS='+json.dumps(s,ensure_ascii=False,separators=(',',':'),allow_nan=False)+';\n')
print(json.dumps({'length':network['length'],'sections':sections,'waterArea':water.area,'rows':len(p),'crossingsArea':crossings.area,'raisedFacesTrimmed':clipped,'bridgeExtension':bridge.area-oldBridge.area},indent=2))
