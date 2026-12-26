#!/usr/bin/env python3
"""Build the missing Vista 64A–Banks 58C internal-road link in model metres.
No terrain retriangulation. Uses existing road anchors and carpark edges.
Run this file, then sync-model-data.py. Python dependencies: NumPy and Shapely.
"""
from pathlib import Path
import json
import numpy as np
from shapely.geometry import LineString, Polygon
ROOT=Path(__file__).resolve().parents[1]
D=json.loads((ROOT/'source/model-data.json').read_text())
S=json.loads((ROOT/'source/surroundings-data.json').read_text())
v=next(p for p in S['projects'] if p['key']=='vista')
def world(p):return (np.array(p,dtype=float)-D['map']['origin'])*D['map']['metresPerPixel']
def context(p,project=v):
 t=project['transform'];a=np.deg2rad(t.get('rotation',0));x,z=p
 return np.array(t['offset'])+t['metresPerPixel']*np.array([x*np.cos(a)-z*np.sin(a),x*np.sin(a)+z*np.cos(a)])
def unit(p):return p/np.linalg.norm(p)
def cubic(p,n):
 return [(1-t)**3*p[0]+3*(1-t)**2*t*p[1]+3*(1-t)*t*t*p[2]+t**3*p[3] for t in np.linspace(0,1,n+1)]
# A gentle tangent departure before the current turn towards Vista carpark.
v4=context(v['roads'][0][4]);v5=context(v['roads'][0][5]);start=v4+.25*(v5-v4);u=unit(v5-v4)
end=world([345,600]);endU=unit(world([435,659])-end)
cp=[context(p) for p in v['carpark']['outline']];edgeU=unit(cp[1]-cp[0]);landward=np.array([edgeU[1],-edgeU[0]])
a=cp[0]+landward*7.2;b=cp[1]+landward*7.2
curve1=[start,start+u*14,a-edgeU*14,a];curve2=[b,b+edgeU*6,end-endU*6,end]
pts=cubic(curve1,48);split=len(pts)-1
pts.extend([a+(b-a)*t for t in np.linspace(0,1,90)[1:]])
pts.extend(cubic(curve2,24)[1:]);pts=np.array(pts)
stations=np.r_[0,np.cumsum(np.linalg.norm(np.diff(pts,axis=0),axis=1))]
# Mitered normal offsets: shared side vertices, not independent box strips.
segU=np.diff(pts,axis=0);segU/=np.linalg.norm(segU,axis=1)[:,None]
segN=np.c_[-segU[:,1],segU[:,0]];normals=[]
for i in range(len(pts)):
 if i==0:n=segN[0]
 elif i==len(pts)-1:n=segN[-1]
 else:
  n=unit(segN[i-1]+segN[i]);n=n/np.dot(n,segN[i])
 normals.append(n)
normals=np.array(normals)
roadWidth=7.2;outerWidth=7.8
outer=np.r_[pts+normals*outerWidth/2,(pts-normals*outerWidth/2)[::-1]]
foot=Polygon(outer);assert foot.is_valid
footprints=[Polygon([world(p) for p in pair['outline']]) for pair in D['pairs']]
footprints.extend(Polygon([context(p,proj) for p in w['outline']]) for proj in S['projects'] for w in proj['wings'])
assert all(foot.intersection(fp).area<1e-8 for fp in footprints),'Residential collision'
assert foot.distance(Polygon(cp))>3,'Maintain a landward gap beside the carpark'
assert not foot.intersects(Polygon(D['canalNetwork']['waterPolygon']))
t=stations/stations[-1];tops=.22+(.135-.22)*(t*t*(3-2*t))
record={'version':'1.0-vista-banks-internal-link','basis':'User-requested missing internal link, fitted to existing model roads. Horizontal curve, verge clearances and mild pavement-level transition are schematic, not a surveyed road design. No access to Commonwealth Avenue West is introduced.',
'width':roadWidth,'edgeWidth':outerWidth,'lanesEachWay':1,'surfaceColor':'#c3c4bd','edgeColor':'#d8d0bc','surfaceMaterial':6,
'centerline':pts.round(8).tolist(),'normals':normals.round(10).tolist(),'stations':stations.round(8).tolist(),'topHeights':tops.round(8).tolist(),'footprint':outer.round(8).tolist(),
'sections':[{'key':'vista','layerId':110,'startIndex':0,'endIndex':split},{'key':'banks','layerId':0,'startIndex':split,'endIndex':len(pts)-1}],
'anchors':{'vistaSegment':[4,5],'vistaFraction':.25,'vistaWorld':start.tolist(),'banksDrawingPoint':[345,600],'banksWorld':end.tolist(),'vistaTangent':u.tolist(),'banksTangent':endU.tolist(),'splitWorld':a.tolist()},
'controls':[np.array(curve1).tolist(),np.array(curve2).tolist()],
'audit':{'lengthMetres':float(stations[-1]),'roadArea':float(foot.area),'carparkEdgeClearance':float(foot.distance(Polygon(cp))),'minimumResidentialClearance':float(min(foot.distance(fp) for fp in footprints)),
'groundMeshesUnchanged':True,'existingEasternSpinePreserved':True,'banksSectionVisibleByDefault':True}}
# A short existing covered-walk spur ends in the new roadway. Trim only its
# canopy and supporting columns to the new verge; keep its ground walk connection.
record['canopyAdjustments']={}
for i,line in enumerate(D['paths']):
 if i%3==0:continue
 original=LineString([world(p) for p in line]);safe=original.difference(foot.buffer(1.40,join_style='mitre'))
 if original.length-safe.length>1e-5:
  runs=[safe] if safe.geom_type=='LineString' else list(safe.geoms)
  record['canopyAdjustments'][str(i)]=[list(map(list,g.coords)) for g in runs if g.geom_type=='LineString' and g.length>.2]
record['audit']['trimmedCanopyPaths']=list(record['canopyAdjustments'])
D['roadSpine']=record
(ROOT/'source/model-data.json').write_text(json.dumps(D,ensure_ascii=False,indent=2)+'\n')
(ROOT/'source/road-spine-data.json').write_text(json.dumps(record,indent=2)+'\n')
print(json.dumps(record['audit'],indent=2))
