#!/usr/bin/env python3
"""Independent planar checks against the preceding accepted Boardwalk package."""
import json,sys,math
from pathlib import Path
import numpy as np
from shapely.geometry import Polygon,LineString,Point
from shapely.ops import unary_union
R=Path(__file__).resolve().parents[1];OLD=Path(sys.argv[1]);D=json.loads((R/'source/model-data.json').read_text());B=json.loads((OLD/'source/model-data.json').read_text());S=json.loads((R/'source/surroundings-data.json').read_text());r=D['roadSpine'];checks=[]
def check(name,ok,**extra):
 checks.append({'test':name,'pass':bool(ok),**extra});print(('PASS ' if ok else 'FAIL ')+name);assert ok,name
W=lambda p:(np.asarray(p)-D['map']['origin'])*D['map']['metresPerPixel']
def T(proj,p):return np.asarray(p)*proj['transform']['metresPerPixel']+proj['transform']['offset']
check('Banks matches Vista/Glades grass colour and material',D['groundFinish']['banksColor']=='#8c9761' and D['groundFinish']['banksMaterial']==4)
check('Accepted boolean-clipped ground meshes are exactly unchanged',D['groundFinish']['surfaces']==B['groundFinish']['surfaces'])
check('All five-metre setback data and removed areas are unchanged',D['grassTrim']==B['grassTrim'])
check('Entire 30m canal and both-bank paths unchanged',D['canalNetwork']==B['canalNetwork'] and D['canalEdge']==B['canalEdge'])
check('Existing building and unit metadata unchanged',all(D[k]==B[k] for k in ['blocks','pairs','unitOutlines','skyGarden']))
check('Neighbouring buildings, station, routes and landscaping data unchanged',(R/'source/surroundings-data.json').read_bytes()==(OLD/'source/surroundings-data.json').read_bytes())
check('Frontage roads, MRT and Ghim Moh Link data unchanged',D['frontage']==B['frontage'])
foot=Polygon(r['footprint']);line=LineString(r['centerline'])
check('New road has a valid non-self-intersecting surface',foot.is_valid and line.is_simple)
check('Two total traffic lanes at 3.6m each',r['lanesEachWay']==1 and r['width']==7.2)
vp=S['projects'][0];cp=Polygon([T(vp,p) for p in vp['carpark']['outline']])
check('Road avoids Vista carpark and keeps more than 3m clearance',foot.distance(cp)>3,clearanceMetres=foot.distance(cp))
buildings=[Polygon([W(p) for p in pair['outline']]) for pair in D['pairs']]+[Polygon([T(proj,p) for p in w['outline']]) for proj in S['projects'] for w in proj['wings']]
check('Road does not touch residential footprints',all(not foot.intersects(p) for p in buildings))
check('Road never enters the canal or its paths',all(not foot.intersects(Polygon(p)) for p in [D['canalNetwork']['waterPolygon'],*D['canalNetwork']['pavedPolygons']]))
check('Vista anchor lies exactly on its existing road centreline',LineString([T(vp,p) for p in vp['roads'][0]]).distance(Point(r['centerline'][0]))<1e-7)
check('Banks anchor equals the first point of the existing 58C main road',np.linalg.norm(np.asarray(r['centerline'][-1])-W([345,600]))<1e-7)
check('Asphalt ends match existing road heights',abs(r['topHeights'][0]-.22)<1e-8 and abs(r['topHeights'][-1]-.135)<1e-8)
check('Visibility sections share exactly one seam',r['sections'][0]['endIndex']==r['sections'][1]['startIndex'])
check('Banks continuation is permanent and Vista tie-in is optional',r['sections'][0]['layerId']==110 and r['sections'][1]['layerId']==0)
# Independent Catmull-Rom recreation of the existing Banks internalMain.
def smooth(P,n=18):
 P=np.asarray(P);out=[]
 for i in range(len(P)-1):
  p0,p1,p2,p3=P[max(0,i-1)],P[i],P[i+1],P[min(len(P)-1,i+2)]
  for j in range(n+(i==len(P)-2)):
   t=j/n;out.append(.5*(2*p1+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t*t+(-p0+3*p1-3*p2+p3)*t*t*t))
 return out
banks=smooth([W(p) for p in [[345,600],[435,659],[641,764],[891,910],[944,934]]]);gp=S['projects'][1]
spines=[LineString([T(vp,p) for p in vp['roads'][0]]).buffer(3.7),line.buffer(3.6),LineString(banks).buffer(3.6),LineString([T(gp,p) for p in gp['roads'][0]]).buffer(3.7)]
union=unary_union(spines)
check('Vista, new link, Banks and Glades form ONE connected drivable spine',union.geom_type=='Polygon',components=1 if union.geom_type=='Polygon' else len(union.geoms))
for k,runs in r['canopyAdjustments'].items():
 check('Covered-walkway '+k+' and its supports end outside the road',all(LineString(run).buffer(1.15,cap_style='flat').distance(foot)>.2 for run in runs))
check('No change to original ground-walk alignments',D['paths']==B['paths'])
check('Sidebar keeps Neighbouring projects before Viewpoints',(R/'index.html').read_text().index('id="surroundingsTitle"')<(R/'index.html').read_text().index('<h2>Viewpoints</h2>'))
report={'tests':checks,'passed':len(checks),'lengthMetres':r['audit']['lengthMetres']};(R/'source/green-spine-geometry-tests.json').write_text(json.dumps(report,indent=2)+'\n')
print('COMPLETE',len(checks),'geometry/data checks')
