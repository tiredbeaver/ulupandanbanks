#!/usr/bin/env python3
"""Rebuild the user-marked Glades corner routes. Requires numpy + shapely for editing only.
The delivered viewer uses plain JavaScript and pre-triangulated local geometry.
All dimensions are illustrative, not a surveyed highway/bridge design.
"""
import json, math
from pathlib import Path
import numpy as np
from shapely.geometry import Polygon, LineString, Point, box
from shapely.ops import unary_union, triangulate
from shapely import constrained_delaunay_triangles

ROOT=Path(__file__).resolve().parents[1]
d=json.loads((ROOT/'source/model-data.json').read_text())
c=json.loads((ROOT/'source/surroundings-data.json').read_text())
f=d['frontage']; g=next(p for p in c['projects'] if p['key']=='glades')
u=np.array(f['axis']); n=np.array(f['outward']); basis=np.array([u,n])
near=f['medianOffset']-f['centralReserveWidth']/2-f['carriagewayWidth']
cy1=near-f['buffer']['roadsideGrass']; cy0=cy1-f['buffer']['cycleWidth']; wc=cy0-f['buffer']['pedestrianWidth']
ct=(cy0+cy1)/2
S0=262.0

# A C1-continuous rounded corner, then a softly curved route following the east boundary.
# Coordinates are in the existing corridor's (station, outward offset) metre system.
R=36.; endt=ct-R; k=.5522847498307936
beziers=[
 [[S0,ct],[S0+k*R,ct],[S0+R,endt+k*R],[S0+R,endt]],
 [[298,endt],[298,41],[294.3,3],[295,-25]],
 [[295,-25],[295.7,-53],[300,-78],[310,-104]],
 [[310,-104],[320,-130],[324,-155],[329,-181]],
 [[329,-181],[330.5,-188.8],[331.5,-198],[333,-207]],
]
pts=[]; tans=[]
for ci,controls in enumerate(beziers):
 a,b,cc,e=np.array(controls,dtype=float)
 steps=max(24,int(sum(np.linalg.norm(y-x) for x,y in zip([a,b,cc],[b,cc,e]))/1.1))
 for t in np.linspace(0,1,steps+1):
  if ci and t==0: continue
  q=(1-t)**3*a+3*(1-t)**2*t*b+3*(1-t)*t*t*cc+t**3*e
  dv=3*(1-t)**2*(b-a)+6*(1-t)*t*(cc-b)+3*t*t*(e-cc)
  dv=dv/np.linalg.norm(dv)
  pts.append(q);tans.append(dv)
pts=np.array(pts);tans=np.array(tans);normals=np.column_stack([-tans[:,1],tans[:,0]])
arc=np.r_[0,np.cumsum(np.linalg.norm(np.diff(pts,axis=0),axis=1))]
curve_len=float(arc[-1]); corner_q=float(arc[np.argmin(np.linalg.norm(pts-[298,endt],axis=1))])
world=lambda a: np.array(a)@basis
st=lambda a: np.array(a)@basis.T
T=lambda a: np.array(a)*g['transform']['metresPerPixel']+g['transform']['offset']

def at(q,off=0):
 q=float(np.clip(q,0,arc[-1]));i=min(len(arc)-2,max(0,np.searchsorted(arc,q)-1));tt=(q-arc[i])/(arc[i+1]-arc[i])
 p=pts[i]*(1-tt)+pts[i+1]*tt; v=tans[i]*(1-tt)+tans[i+1]*tt;v/=np.linalg.norm(v)
 return p+np.array([-v[1],v[0]])*off,v

def offset(dist):
 if np.isscalar(dist): return pts+normals*dist
 return pts+normals*np.array(dist)[:,None]

def ribbon(lo,hi,start=0,end=None):
 end=curve_len if end is None else end
 ids=np.where((arc>start)&(arc<end))[0]
 if np.isscalar(lo) and np.isscalar(hi):
  a=np.array([at(start,lo)[0],*[offset(lo)[i] for i in ids],at(end,lo)[0]])
  b=np.array([at(start,hi)[0],*[offset(hi)[i] for i in ids],at(end,hi)[0]])
 else:
  a=offset(lo);b=offset(hi)
 return Polygon(np.concatenate([a,b[::-1]])).buffer(0)

walk=ribbon(-3.7,-1.5); cycle=ribbon(-1.5,1.5)
nb_width=8.0-np.minimum(1,arc/45.0)
nb_full=ribbon(3.9,3.9+nb_width)
# The opposite carriageway is parallel on the long boundary run; at the corner it
# terminates at Commonwealth, rather than incorrectly bending into oncoming traffic.
sb_start=corner_q
sb_route=np.array([[314.2,near+8],[314.2,85],[314.2,endt],*[p for p in offset(16.2)[arc>corner_q]]])
sb_full=LineString(sb_route).buffer(3.5,cap_style='flat',join_style='round',quad_segs=16)
median=ribbon(10.9,12.7,corner_q)
# Raised splitter where the curved northbound slip diverges from the southbound approach.
outer=offset(3.9+nb_width)
sel=outer[(arc<=corner_q)&(outer[:,1]<near-1.1)]
corner_island=Polygon(np.concatenate([[[310.7,near-1.1]],sel,[[310.7,endt]]])).buffer(0) if len(sel)>2 else Polygon()
median=unary_union([median,corner_island]).buffer(0)
# Keep all main-road intersections in its existing surface: no duplicate patches,
# active-mobility stripes, or raised median pieces are drawn across its carriageway.
landhalf=box(-1000,-1000,1000,near+.008)
nb=nb_full.intersection(landhalf);sb=sb_full.intersection(landhalf)

# Preserve the existing internal road endpoint and use a left-in/left-out mouth.
internal_start=st(T([844,864])); jt=float(internal_start[1]); jq=float(arc[np.argmin(abs(pts[:,1]-jt))]); jp,_=at(jq)
jend=at(jq,10.8)[0]
connector=LineString([internal_start,jend]).buffer(3.6,cap_style='flat',join_style='round')
# A small kerb flare is confined to the near carriageway, never across the median.
connector=unary_union([connector,Point(at(jq,7.3)[0]).buffer(4.1,quad_segs=16)]).difference(median)
roads=unary_union([nb,sb,connector]).buffer(0)

# The bridge actually spans the water; extend the existing context canal so that it
# does not stop before the revised road alignment. This changes no Banks canal mesh.
old_east_bank=[T([833,107]),T([1280,271]),T([1570,377.4])]
water_st=Polygon(st(np.array(old_east_bank+[[p[0],p[1]-28] for p in old_east_bank[::-1]])))
fullwidth=ribbon(-4.0,20.0)
wet=fullwidth.intersection(water_st)
qwet=[]
for geom in ([wet] if wet.geom_type=='Polygon' else list(wet.geoms)):
 for p in geom.exterior.coords:qwet.append(arc[np.argmin(np.linalg.norm(pts-np.array(p),axis=1))])
bridge_q=[max(corner_q,min(qwet)-3.5),min(curve_len,max(qwet)+3.5)]
bridge=ribbon(-4.1,20.1,*bridge_q)

# Grass and infill use the same paved footprints as the road/path surfaces, avoiding
# the old lawns, shrubs and duplicate road meshes covering the turn.
basegrass=box(139,wc-2.5,S0,near)
front=next(x for x in f['frontages'] if x['key']=='glades')
pp,qq=st(front['frontEdge']);infill=Polygon([pp,qq,[qq[0],near],[pp[0],near]])
branchgrass=ribbon(-5.2,20.8)
grass=unary_union([basegrass,infill,branchgrass]).difference(unary_union([roads,walk,cycle,median])).intersection(box(-1000,-1000,1000,near-.02)).buffer(0)

out={'version':'2.0-boundary-aligned-routes','basis':'User annotated screenshot: pedestrian spurs stop at the cycling lane; a red cycle lane and adjoining grey walkway turn around Glades, with Ghim Moh Link parallel outside. Alignments, dimensions and bridge engineering are schematic.',
 'branchStation':S0,'walkTerminateOffset':cy0,'cycleWidth':3.,'walkWidth':2.2,'vergeWidth':2.4,'lanesPerDirection':2,'laneWidth':3.5,
 'branchRadius':36.,'bridgeStations':[float(x) for x in bridge_q],'length':curve_len,'meshes':[], 'rails':[], 'posts':[], 'shrubs':[],
 'boundaryCurve':np.round(world(pts),5).tolist(),'curveStations':np.round(arc,5).tolist(),
 'northboundLaneWidth':np.round(nb_width,5).tolist(),
 'roadAxis':np.round(world(offset(11.8)),5).tolist(), 'cycleCenterline':np.round(world(pts),5).tolist(),
 'walkCenterline':np.round(world(offset(-2.6)),5).tolist(),
 'internalRoad':{'start':world(internal_start).tolist(),'end':world(jend).tolist(),'leftInLeftOut':True,'medianContinuous':True,'junctionStation':jq},
 'extendedCanalBankLocal':[[833,107],[1280,271],[1570,377.4]],
}

def polys(shape):
 if shape.is_empty:return []
 if shape.geom_type=='Polygon':return [shape]
 if hasattr(shape,'geoms'):return [p for h in shape.geoms for p in polys(h)]
 return []

def mesh(name,geom,color,cat=9,mat=0,height=.22):
 tris=[]
 for pol in polys(geom):
  for tri in constrained_delaunay_triangles(pol).geoms:
   coords=list(tri.exterior.coords)[:3]
   tris.append([[round(float(x),5),round(float(height(s,t) if callable(height) else height),5),round(float(z),5)] for (s,t),(x,z) in zip(coords,world(coords))])
 if tris:out['meshes'].append({'name':name,'color':color,'category':cat,'material':mat,'triangles':tris})
 return geom

hroad=lambda s,t:.055+min(.165,max(0,near-t)*.02)
mesh('frontageGrass',grass,'#8a9c64',0,4,.16)
mesh('northboundRoad',nb,'#969b96',9,6,hroad)
mesh('southboundRoad',sb,'#969b96',9,6,hroad)
mesh('internalEntry',connector,'#c3c4bd',9,6,.221)
mesh('median',median,'#9ba882',0,4,.33)
mesh('walk',walk,'#bfc1bb',9,3,.235)
mesh('cycle',cycle,'#b34e48',9,3,.235)
# Paths join without a kerb between them.
mesh('sharedPathEdge',ribbon(-1.525,-1.475),'#e5d7c6',9,0,.246)
# Curbs follow exact shared offsets, not per-segment boxes which left visible gaps.
for name,lo,hi in [('walkBackKerb',-3.80,-3.70),('cycleVergeKerb',1.5,1.6),('roadInnerKerb',3.72,3.9),('roadFarKerb',19.7,19.9)]:
 shp=ribbon(lo,hi,corner_q if name=='roadFarKerb' else 0)
 if name in ['roadInnerKerb','walkBackKerb','cycleVergeKerb']:shp=shp.difference(connector.buffer(.18))
 mesh(name,shp,'#d2d1c4',9,0,.265)
mesh('southboundOuterKerb',box(317.7, endt, 317.9, near),'#d2d1c4',9,0,.265)
# Low median edge kerbs, with absolutely no right-turn opening at the estate junction.
mesh('medianKerbs',median.boundary.buffer(.10),'#dddace',9,0,.36)

# Road paint is arc-length phased, not restarted at every tessellation segment.
def thin_line(points,width=.12):return LineString(points).buffer(width/2,cap_style='flat',join_style='round')
def curve_piece(q0,q1,off):
 qs=np.linspace(q0,q1,max(2,int((q1-q0)/.6)+1));return [at(q,off)[0] for q in qs]
for q in np.arange(3,curve_len-3,6):
 # Centre dash on the cycle path, clear of the entry crossing.
 if abs(q-jq)>7:mesh('cycleDash',thin_line(curve_piece(q,min(q+1.7,curve_len),0),.065),'#eddcca',9,0,.251)
for q in np.arange(0,curve_len-4,8):
 off=3.9+(8-min(1,q/45))/2
 shape=thin_line(curve_piece(q,min(q+3.4,curve_len),off),.12)
 if abs(q-jq)>8:mesh('northboundLaneDivider',shape,'#eeeadd',9,0,lambda s,t:hroad(s,t)+.017)
for q in np.arange(corner_q,curve_len-4,8):
 mesh('southboundLaneDivider',thin_line(curve_piece(q,min(q+3.4,curve_len),16.2),.12),'#eeeadd',9,0,.237)
for t in np.arange(endt+3,near-2,8):mesh('southboundApproachDivider',thin_line([[314.2,t],[314.2,min(t+3.4,near-2)]],.12),'#eeeadd',9,0,.237)
# Bicycle markings: two-way symbols on the new branch, using actual curve axes.
def bike(q,off,sign):
 p,v=at(q,off);v*=sign;right=np.array([-v[1],v[0]])
 def tr(x,z):return p+v*x+right*z
 pieces=[]
 for x in [-.62,.62]:pieces.append(Point(tr(x,0)).buffer(.26,quad_segs=12).boundary.buffer(.025))
 for a,b in [((-.62,0),(-.18,.38)),((-.18,.38),(.15,0)),((.15,0),(-.62,0)),((.15,0),(.36,.4)),((.36,.4),(.62,0)),((-.18,.38),(.36,.4)),((-.18,.38),(-.24,.57)),((.36,.4),(.29,.6))]:pieces.append(thin_line([tr(*a),tr(*b)],.05))
 mesh('cycleSymbol',unary_union(pieces),'#f1dfca',9,0,.252)
for q in np.arange(18,curve_len-8,36):
 if abs(q-jq)<10:continue
 bike(q,-.76,1);bike(q+3,.76,-1)
# Road direction arrows, correctly respecting left-hand flow.
def arrow(pos,direction,length=3.1,width=.70,name='directionArrow'):
 v=np.array(direction,dtype=float);v/=np.linalg.norm(v);nr=np.array([-v[1],v[0]]);p=np.array(pos)
 outline=[[-length/2,-.10],[length*.12,-.10],[length*.12,-width/2],[length/2,0],[length*.12,width/2],[length*.12,.10],[-length/2,.10]]
 shape=Polygon([p+v*x+nr*z for x,z in outline]);mesh(name,shape,'#f0ead9',9,0,.247)
for q in [30,90,160,230,curve_len-15]:
 for off in [5.65,9.15]:
  p,v=at(q,off);arrow(p,v)
 if q>=corner_q:
  for off in [14.45,17.95]:p,v=at(q,off);arrow(p,-v)
# Estate entry splitter and explicit arrows; it joins ONLY the near carriageway.
spoly=Polygon([[internal_start[0]+2,jt-.17],[jp[0]+4,jt-.17],[jp[0]+4.8,jt],[jp[0]+4,jt+.17],[internal_start[0]+2,jt+.17]])
mesh('entrySplitter',spoly,'#d9d5bd',9,0,.32)
arrow([internal_start[0]+3.5,jt-1.8],[1,0],2.3,.62,'entryExitArrow')
arrow([internal_start[0]+3.5,jt+1.8],[-1,0],2.3,.62,'entryArrivalArrow')
# Left-turn bent arrow on the exiting lane.
p=np.array([jp[0]+3.5,jt-1.8]);turn=[p+[-1.7,0],p+[.2,0],p+[.9,-.7],p+[.9,-2.0]]
mesh('leftOnlyArrow',thin_line(turn,.19),'#f0ead9',9,0,.248);arrow(turn[-1],[0,-1],1.1,.65,'leftOnlyArrowHead')
# Tactile and give-way bars on the estate side; the cycle surface stays red.
for sign in [-1,1]:
 tt=jt+sign*3.65;mesh('cycleCrossingEdge',thin_line([[jp[0]-4.4,tt],[jp[0]+2.1,tt]],.10),'#f0e6d4',9,0,.257)
for z in [-2.8,-1.8,-.8]:mesh('entryYieldMark',box(jp[0]+2.4,jt+z-.18,jp[0]+3.0,jt+z+.18),'#eeeadd',9,0,.247)

# True canal crossing: slab underside, two abutments and continuous protective rails.
mesh('bridgeUnderside',bridge,'#a9ada7',15,0,-.46)
for side in [-4.05,20.05]:
 line=np.array(curve_piece(*bridge_q,side));w=world(line)
 out['rails'].append({'points':np.round(w,5).tolist(),'baseY':.23,'height':1.13,'color':'#b9bdb6'})
for q in bridge_q:
 p,v=at(q,8.0);out['posts'].append({'position':world(p).tolist(),'axis':world(v).tolist(),'width':24.0,'depth':1.6,'bottom':-2.9,'top':-.43})
# Deep edge fascia makes the bridge a visible span, not a road painted over water.
for side in [-4.1,20.1]:
 line=world(curve_piece(*bridge_q,side));out['rails'].append({'points':np.round(line,5).tolist(),'baseY':-.46,'height':.66,'color':'#b9bdb6','solid':True})
# Small shrubs stay in the new verge, outside entry/exit and bridge clearance.
for q in np.arange(8,curve_len-8,16):
 if abs(q-jq)<10 or bridge_q[0]-5<q<bridge_q[1]+5:continue
 p,_=at(q,2.75);out['shrubs'].append(world(p).tolist())

# Picking remains contextual, and planting exclusions derive from the same footprints.
def contours(shape):return [np.round(world(list(p.exterior.coords)[:-1]),5).tolist() for p in polys(shape)]
out['pavedPolygons']=contours(unary_union([roads,walk,cycle]));out['roadPolygons']=contours(roads);out['cyclePolygons']=contours(cycle);out['walkPolygons']=contours(walk)
out['medianPolygons']=contours(median);out['bridgePolygon']=contours(bridge)[0]
out['footprint']=contours(fullwidth);out['extentPoints']=np.round(world(np.vstack([offset(-5.2),offset(21.0)])),5).tolist()
# Hide the old carriageway-edge stripe only at the new connection to the existing road.
cut=unary_union([nb_full,sb_full]).intersection(LineString([[-900,near],[900,near]]))
if cut.is_empty: raise ValueError('New road does not meet Commonwealth Avenue West')
out['mainRoadOpening']=[float(cut.bounds[0]-.2),float(cut.bounds[2]+.2)]
out['audit']={'northboundLanes':2,'southboundLanes':2,'entry':'left-in / left-out','sideWindowCountChanged':False,'oldLinkRemoved':True,'oldTurnRemoved':True,'pedestrianSurfaceLimit':cy0,
 'bridgeCrossesWater':bridge.intersection(water_st).area>100,'bridgeWaterArea':round(bridge.intersection(water_st).area,3),
 'pathAdjacencyArea':round(walk.intersection(cycle).area,8),'cycleRoadOverlapAwayFromEntry':round(cycle.intersection(unary_union([nb,sb])).area,8),
 'triangles':sum(len(m['triangles']) for m in out['meshes']),'meshGroups':len(out['meshes'])}
# Remove previous guesses rather than adding yet another road on top of them.
for key in ['ghimMohLink','commonwealthTurnLane','internalRoadExtension','eastRoad']:
 g.pop(key,None)
g['boundaryRoutes']={'generatedBy':'source/build-boundary-routes.py','layerId':g['layerId'],'roadAlignment':'Parallel to the boundary cycle-and-walking route','roadLanesEachDirection':2}
f['boundaryRoutes']=out;f['version']='2.0-boundary-corner';f['accesses']=[]
f['basis']='Shared Commonwealth frontage retained. User-marked pedestrian spurs terminate at the cycling-lane edge. Glades active-mobility route rounds the boundary with parallel two-way Ghim Moh Link, a near-side left-in/left-out estate junction, and a canal bridge. Dimensions and alignments are illustrative.'
# Clip original pedestrian centrelines with a width-aware end cap, also shortening
# any roof/support paths generated from those same centrelines.
def clip_line(line,width):
 result=[]
 for a,b in zip(line,line[1:]):
  a=np.array(a,float);b=np.array(b,float);dv=b-a;ln=np.linalg.norm(dv)
  if ln<1e-7:continue
  sideways=np.array([-dv[1],dv[0]])/ln
  limit=cy0-abs(float(sideways@n))*width/2-.025
  ta=float(a@n);tb=float(b@n)
  if ta>limit and tb>limit:continue
  aa=a.copy();bb=b.copy()
  if ta>limit:aa=a+(b-a)*(limit-ta)/(tb-ta)
  if tb>limit:bb=a+(b-a)*(limit-ta)/(tb-ta)
  if not result or np.linalg.norm(result[-1]-aa)>1e-6:result.append(aa)
  result.append(bb)
 return np.array(result)
trim_audit=[]
# Idempotent rebuilds read the ORIGINAL source paths saved on the first run.
originals_path=ROOT/'source/boundary-original-paths.json'
if originals_path.exists(): originals=json.loads(originals_path.read_text())
else:
 originals={'banks':d['paths'],'context':{p['key']:p['paths'] for p in c['projects']}}
 originals_path.write_text(json.dumps(originals,indent=2))
for i,old in enumerate(originals['banks']):
 arr=(np.array(old)-d['map']['origin'])*d['map']['metresPerPixel'];new=clip_line(arr,2.65)
 d['paths'][i]=np.round(new/d['map']['metresPerPixel']+d['map']['origin'],6).tolist()
 if len(new)!=len(arr) or not np.allclose(new,arr):trim_audit.append({'project':'banks','pathIndex':i,'oldMaxOffset':float(max(arr@n)),'newMaxOffset':float(max(new@n)),'pathWidth':2.65,'clippedAtCycleEdge':cy0})
for p in c['projects']:
 scale=p['transform']['metresPerPixel'];off=np.array(p['transform']['offset'])
 for i,old in enumerate(originals['context'][p['key']]):
  arr=np.array(old)*scale+off;new=clip_line(arr,2.65);p['paths'][i]=np.round((new-off)/scale,6).tolist()
  if len(new)!=len(arr) or not np.allclose(new,arr):trim_audit.append({'project':p['key'],'pathIndex':i,'oldMaxOffset':float(max(arr@n)),'newMaxOffset':float(max(new@n)),'pathWidth':2.65,'clippedAtCycleEdge':cy0})
out['trimAudit']=trim_audit
(ROOT/'source/boundary-routes-data.json').write_text(json.dumps(out,indent=2))
(ROOT/'source/model-data.json').write_text(json.dumps(d,indent=2))
(ROOT/'source/frontage-data.json').write_text(json.dumps(f,indent=2))
(ROOT/'source/surroundings-data.json').write_text(json.dumps(c,indent=2))
(ROOT/'js/data.js').write_text('window.UPB_DATA='+json.dumps(d,separators=(',',':'))+';\n')
(ROOT/'js/surroundings-data.js').write_text('window.UPB_SURROUNDINGS='+json.dumps(c,separators=(',',':'))+';\n')
print(json.dumps({'trimmed':trim_audit,'audit':out['audit'],'bridge':bridge_q,'opening':out['mainRoadOpening'],'length':curve_len},indent=2))
