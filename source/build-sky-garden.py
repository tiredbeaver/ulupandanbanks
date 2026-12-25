#!/usr/bin/env python3
"""Build the editable level-34 circulation geometry (development-time Shapely only).
Connectivity and level: user correction. Plan alignment, widths and details: schematic.
No Python / Shapely is needed to open the finished website.
"""
import json, math
from pathlib import Path
from shapely.geometry import Polygon, LineString, Point
from shapely.ops import unary_union, nearest_points
from shapely import constrained_delaunay_triangles
ROOT=Path(__file__).resolve().parents[1]
D=json.loads((ROOT/'source/model-data.json').read_text())
S=D['map']['metresPerPixel']; O=D['map']['origin']; LEVEL=34
Y=D['assumptions']['groundFloorHeight']+(LEVEL-2)*D['assumptions']['typicalFloorHeight']+.25
names=['58C','57A','57D']; WIDTH=2.8; BRIDGE_WIDTH=3.2
W=lambda p: ((p[0]-O[0])*S,(p[1]-O[1])*S)
mapPt=lambda p: [round(p[0]/S+O[0],5),round(p[1]/S+O[1],5)]
xy=lambda p: [round(float(v),6) for v in p[:2]]
pts=lambda seq: [xy(p) for p in seq]
def polys(g):
 if g.is_empty:return []
 if g.geom_type=='Polygon':return [g]
 return [q for p in g.geoms for q in polys(p)]
def lineparts(g):
 if g.is_empty:return []
 if g.geom_type=='LineString':return [g]
 return [q for p in g.geoms for q in lineparts(p)]
def mesh(g):
 tri=[];edges=[]
 for p in polys(g):
  for t in constrained_delaunay_triangles(p).geoms:
   tri.append(pts(list(t.exterior.coords)[:3]))
  for ring in [p.exterior,*p.interiors]:
   c=list(ring.coords)
   for a,b in zip(c,c[1:]):
    if Point(a).distance(Point(b))>.005:edges.append([xy(a),xy(b)])
 return {'triangles':tri,'edges':edges}
def rect(c,u,v,w,d):
 return Polygon([(c[0]+u[0]*a*w/2+v[0]*b*d/2,c[1]+u[1]*a*w/2+v[1]*b*d/2) for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)]])
def unitkey(p):return p['block']+'-'+ '-'.join(map(str,p['units']))
wingdata={unitkey(p):p for p in D['pairs'] if p['block'] in names}
wings={k:Polygon([W(p) for p in d['outline']]).buffer(0) for k,d in wingdata.items()}
bridges=[
 {'id':'L34-58C-57A','blocks':['58C','57A'],'landings':['58C-317-319','57A-205-207'],'pathMap':[[434,516],[484,516]],'width':BRIDGE_WIDTH},
 {'id':'L34-57A-57D','blocks':['57A','57D'],'landings':['57A-213-215','57D-257-259'],'pathMap':[[716,621],[767,670]],'width':BRIDGE_WIDTH}
]
bridge_shapes={}
for b in bridges:
 line=LineString([W(p) for p in b['pathMap']]); shape=line.buffer(BRIDGE_WIDTH/2,cap_style='flat',join_style='mitre')
 bridge_shapes[b['id']]=shape
 b['centerline']=pts(line.coords);b['centerlineLength']=round(line.length,4)
 b['clearSpanLength']=round(line.difference(unary_union([wings[k] for k in b['landings']])).length,4)
 b['footprint']=pts(shape.exterior.coords[:-1])
 for k,point in zip(b['landings'],b['pathMap']):assert wings[k].contains(Point(W(point))),(k,point)
blocks={};all_walk_lines=[];core_shapes=[]
for name in names:
 b=D['blocks'][name];id=b['id']; spine=[W(p) for p in b['spine']];paths=[spine]
 # Extend the spine to branch junctions rather than leaving the original small map gaps.
 for key,p in wingdata.items():
  if p['block']!=name:continue
  anchor=W(p['anchor']);sn=nearest_points(Point(anchor),LineString(spine))[1]
  paths.append([tuple(sn.coords[0]),anchor,W(p['center'])])
 for link in bridges:
  for k,landing in zip(link['landings'],link['pathMap']):
   if wingdata[k]['block']==name:paths.append([W(wingdata[k]['center']),W(landing)])
 lines=[LineString(p) for p in paths if LineString(p).length>.01]
 # Route around the opaque shaft volumes. The short secondary cores end beneath L34.
 a=math.radians(b['coreAngle']);u=(math.cos(a),math.sin(a));v=(math.sin(a),-math.cos(a));c=W(b['core'])
 core=unary_union([
  rect(c,u,v,7.3,5.8),
  rect((c[0]-u[0]*4.7,c[1]-u[1]*4.7),u,v,2.1,4.7),
  rect((c[0]+u[0]*4.9,c[1]+u[1]*4.9),u,v,2.6,5.2)
 ]).buffer(.15,join_style='mitre')
 core_shapes.append(core)
 walking=unary_union([l.buffer(WIDTH/2,cap_style='square',join_style='mitre') for l in lines])
 bypass=core.buffer(WIDTH,join_style='mitre').difference(core)
 walking=unary_union([walking,bypass]).difference(core).buffer(0)
 footprint=unary_union([w for k,w in wings.items() if wingdata[k]['block']==name])
 area=unary_union([footprint,walking]).difference(core).buffer(0)
 assert area.geom_type=='Polygon',f'{name} garden disconnected: {area.geom_type}'
 blocks[name]={'id':id,'lines':lines,'walk':walking,'footprints':footprint,'area':area,'core':core,'bypass':bypass}
 all_walk_lines+=lines
all_wings=unary_union(list(wings.values()))
all_cores=unary_union(core_shapes)
combined=unary_union([b['area'] for b in blocks.values()]+list(bridge_shapes.values())).difference(all_cores).buffer(0)
assert combined.geom_type=='Polygon','All three blocks must be a single connected garden'
# Global boundary is used for railing: no balustrade crosses a landing or junction.
rails=[]
for ring in [combined.exterior,*combined.interiors]:
 coords=list(ring.coords)
 for a,b in zip(coords,coords[1:]):
  if Point(a).distance(Point(b))<.03:continue
  mid=Point((a[0]+b[0])/2,(a[1]+b[1])/2)
  if all_cores.distance(mid)<.03:continue # shaft wall itself guards this edge
  owner=next((n for n,v in blocks.items() if v['area'].distance(mid)<.002),None)
  rails.append({'a':xy(a),'b':xy(b),'block':blocks[owner]['id'] if owner else 0,'category':6 if owner else 14})
# Relocate only L34 planters / benches that would obstruct the continuous path.
clearance=unary_union([l.buffer(WIDTH/2+.23,cap_style='square',join_style='mitre') for l in all_walk_lines]+[s.buffer(.18) for s in bridge_shapes.values()])
plantings={}
for key,p in wingdata.items():
 poly=wings[key];c=W(p['center']);a=math.radians(p['angle']);u=(math.cos(a),math.sin(a));v=tuple(p['outward']);polycoords=list(poly.exterior.coords)
 ds=[((q[0]-c[0])*u[0]+(q[1]-c[1])*u[1],(q[0]-c[0])*v[0]+(q[1]-c[1])*v[1]) for q in polycoords]
 minU,maxU=min(a for a,b in ds),max(a for a,b in ds);minV,maxV=min(b for a,b in ds),max(b for a,b in ds)
 blocked=clearance.union(blocks[p['block']]['core'].buffer(.25));occupied=[]
 def choose(preferred,w,d):
  options=[]
  for du in [minU+w/2+.25+i*.35 for i in range(max(1,int((maxU-minU-w-.5)/.35)+1))]:
   for dv in [minV+d/2+.25+i*.35 for i in range(max(1,int((maxV-minV-d-.5)/.35)+1))]:
    center=(c[0]+u[0]*du+v[0]*dv,c[1]+u[1]*du+v[1]*dv)
    shape=rect(center,u,v,w,d)
    if not poly.buffer(-.10).covers(shape) or shape.intersects(blocked):continue
    if any(shape.distance(other)<.4 for other in occupied):continue
    options.append((Point(center).distance(Point(preferred)),center,shape))
  if not options:return None
  _,center,shape=min(options,key=lambda x:x[0]);occupied.append(shape);return xy(center)
 if p['storeys']==33:
  plants=[]
  for side in [-1,1]:
   du=side*(maxU-minU)*.28;dv=(minV+maxV)/2
   pref=(c[0]+u[0]*du+v[0]*dv,c[1]+u[1]*du+v[1]*dv)
   dest=choose(pref,3.1,2.3)
   # Very narrow garden shoulders use a smaller planter; no path is obstructed.
   size=[3.1,2.3]
   if dest is None:dest=choose(pref,2.0,1.25);size=[2.0,1.25]
   assert dest is not None,(key,'No safe planting position')
   plants.append({'center':dest,'size':size})
  seat=choose((c[0]+v[0]*maxV*.25,c[1]+v[1]*maxV*.25),3.2,1.1)
  plantings[key]={'roofPlanters':plants,'seat':seat}
 else:
  dest=choose((c[0]+u[0]*2,c[1]+u[1]*2),4.5,1.3)
  size=[4.5,1.3]
  if dest is None:dest=choose(c,2.6,1.15);size=[2.6,1.15]
  assert dest is not None,key
  plantings[key]={'terracePlanter':{'center':dest,'size':size}}
config={
 'version':'1.0-level34-connected-gardens','level':LEVEL,'blocks':names,'deckOffset':.25,'deckTop':round(Y,4),'slabThickness':.37,'internalPathWidth':WIDTH,'bridgeWidth':BRIDGE_WIDTH,
 'basis':'Inter-block connection at level 34 supplied by the user. Landing alignment follows the existing plan-based wings; exact spans, widths, planting and structural detail are schematic.',
 'bridges':bridges,'circulation':[],'rails':rails,'planting':plantings,
 'routeClearance':mesh(clearance)['triangles'],
 'audit':{'connectedComponents':len(polys(combined)),'connectedBlocks':names,'connectedWings':len(wings),'bridgeCount':len(bridges),'deckTop':round(Y,4),'newDeckArea':0,'railingSegmentCount':len(rails)}
}
for name,b in blocks.items():
 newdeck=b['walk'].difference(b['footprints'].buffer(-.015)).buffer(0)
 # Exposed deck extension only. Garden wings retain their original roof / terrace slabs.
 config['circulation'].append({'block':name,'blockId':b['id'],'paths':[pts(l.coords) for l in b['lines']], 'deck':mesh(newdeck),'pathSurface':mesh(b['walk']),'coreFootprint':pts(b['core'].exterior.coords[:-1]),'accessibleArea':round(b['area'].area,4)})
 config['audit']['newDeckArea']+=newdeck.area
for bridge in config['bridges']:
 shape=bridge_shapes[bridge['id']];newdeck=shape.difference(all_wings.buffer(-.015))
 bridge['deck']=mesh(newdeck);bridge['pathSurface']=mesh(shape)
 config['audit']['newDeckArea']+=newdeck.area
config['audit']['newDeckArea']=round(config['audit']['newDeckArea'],4)
D['skyGarden']=config
D['version']='5.1-level34-sky-garden-links'
(ROOT/'source/model-data.json').write_text(json.dumps(D,indent=2,ensure_ascii=False)+'\n')
(ROOT/'source/sky-garden-layout.json').write_text(json.dumps(config,indent=2,ensure_ascii=False)+'\n')
print(json.dumps(config['audit'],indent=2))
print('Bridges:',[(b['id'],b['clearSpanLength']) for b in bridges])
# Internal verification image: only a diagram over the existing plan, not a design rendering.
from PIL import Image,ImageDraw
im=Image.open(ROOT/'assets/plans/plan-map.png').convert('RGBA');lay=Image.new('RGBA',im.size);dr=ImageDraw.Draw(lay)
for b in blocks.values():
 for poly in polys(b['walk']):dr.polygon([tuple(mapPt(q)) for q in poly.exterior.coords],fill=(255,248,218,190),outline=(130,80,20,255),width=2)
for b in bridges:
 shape=bridge_shapes[b['id']];dr.polygon([tuple(mapPt(q)) for q in shape.exterior.coords],fill=(226,107,49,220),outline=(121,51,30,255),width=2)
for k,p in plantings.items():
 for q in p.get('roofPlanters',[])+([p['terracePlanter']] if 'terracePlanter'in p else[]):
  x,y=mapPt(q['center']);dr.ellipse((x-4,y-4,x+4,y+4),fill=(38,98,50,255))
Image.alpha_composite(im,lay).convert('RGB').crop((175,345,1030,815)).resize((1710,940)).save(ROOT/'source/sky-garden-routing-check.png')
