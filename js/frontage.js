/* Shared topographic offsets for the schematic site model.
 * Blocks / residential grounds remain the base datum (0 m).
 * The canal and bank routes sit about 2 m below that datum, while
 * Commonwealth Avenue West, its reserve, viaduct and station sit about
 * 2 m above it. These are illustrative terrain relationships only.
 */
(function(U){
 U.Topography=Object.assign({
  blockY:0,
  canalDelta:-2,
  roadDelta:2,
  canalSouthOuter:-14,
  canalNorthOuter:44
 },U.Topography||{});
})(window.UPB=window.UPB||{});

/* Shared road / active-mobility frontage.
 * Dimensions and offsets are illustrative. This is NOT a surveyed road design.
 * The three optional render sections use identical station/offset coordinates:
 * no duplicate highway meshes, gaps, mismatched medians or stepped paths.
 */
'use strict';
(function(U,D){
 const c=D.frontage;if(!c)throw new Error('Missing frontage configuration');
 const topo=U.Topography||{blockY:0,roadDelta:0},roadLift=topo.roadDelta||0,blockY=topo.blockY||0;
 const u=c.axis,n=c.outward,dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
 const point=(s,t)=>[u[0]*s+n[0]*t,u[1]*s+n[1]*t];
 const st=p=>[dot(p,u),dot(p,n)];
 const near=c.medianOffset-c.centralReserveWidth/2-c.carriagewayWidth;
 const cycle=[near-c.buffer.roadsideGrass-c.buffer.cycleWidth,near-c.buffer.roadsideGrass];
 const walk=[cycle[0]-c.buffer.pedestrianWidth,cycle[0]];
 const green=[walk[0]-c.buffer.landsideGrass,near];
 const inRange=(v,range)=>v>=range[0]&&v<=range[1];
 const worldRanges=c.segments.map(s=>[s.s0,s.s1]);
 function isPaved(p,clearance=.55){
  if(U.BoundaryRoutes?.isPaved(p,clearance))return true;
  const [s,t]=st(p);if(!worldRanges.some(r=>inRange(s,[r[0]-clearance,r[1]+clearance])))return false;
  const section=c.segments.find(a=>s>=a.s0-clearance&&s<=a.s1+clearance);
  if(t>=walk[0]-clearance&&t<=cycle[1]+clearance&&(!c.boundaryRoutes||section?.key!=='glades'||s<=c.boundaryRoutes.branchStation+clearance))return true;
  if(t>=near-clearance&&t<=c.medianOffset+c.centralReserveWidth/2+c.carriagewayWidth+clearance)return true;
  return c.accesses.some(a=>Math.abs(s-a.s)<a.width/2+clearance&&t>a.t0-clearance&&t<near+clearance);
 }
 function add(sc,key){
  sc.frontageAudit=sc.frontageAudit||{segments:[],frontages:[],train:[],dimensions:c.buffer,medianOffset:c.medianOffset};
  if(sc.frontageAudit.segments.some(x=>x.key===key))return;
  const seg=c.segments.find(x=>x.key===key);if(!seg)throw Error('Unknown frontage section '+key);
  const id=seg.layerId,s0=seg.s0,s1=seg.s1,route=key==='glades'?c.boundaryRoutes:null,pathEnd=route?route.branchStation:s1;
  function band(a,b,t0,t1,y0,y1,col,cat=9,mat=0){
   if(b-a<1e-6||t1-t0<1e-6)return;
   sc.polygon([point(a,t0),point(b,t0),point(b,t1),point(a,t1)],y0+roadLift,y1+roadLift,col,cat,id,mat);
  }
  function box(s,t,y,length,height,width,col,cat=9){const p=point(s,t);sc.orientedBox([p[0],y+roadLift,p[1]],length,height,width,u,n,col,cat,id);}
  function line(a,b,y,width,col){const p=point(a[0],a[1]),q=point(b[0],b[1]);sc.strip([p,q],width,y+roadLift,.014,col,9,id);}
  function slopeBand(a,b,t0,t1,yOuter,yInner,col,cat=0,mat=4){
   if(b-a<1e-6||t1-t0<1e-6)return;
   const A=point(a,t0),B=point(b,t0),Q=point(b,t1),R=point(a,t1);
   sc.triangle([A[0],yOuter,A[1]],[B[0],yOuter,B[1]],[Q[0],yInner,Q[1]],[0,1,0],col,cat,id,mat);
   sc.triangle([A[0],yOuter,A[1]],[Q[0],yInner,Q[1]],[R[0],yInner,R[1]],[0,1,0],col,cat,id,mat);
  }
  function dashed(t,y,width,col,pitch=8,dash=3,end=s1){
   // One global station phase: stripes remain continuous across layer boundaries.
   for(let s=Math.floor(s0/pitch)*pitch;s<end;s+=pitch)band(Math.max(s,s0),Math.min(s+dash,end),t-width/2,t+width/2,y,y+.012,col);
  }
  const paint='#eeeadd',median=c.medianOffset,reserve=c.centralReserveWidth;
  // A grass strip plus generous grass infill directly in front of each carpark.
  if(!route)band(s0,s1,green[0],green[1],.02,.16,c.buffer.grassColor,0,4);
  const f=c.frontages.find(f=>f.key===key);
  if(f){
   const [p,q]=f.frontEdge,[sa]=st(p),[sb]=st(q),pn=point(sb,near),pm=point(sa,near);
   if(!route){
    sc.triangle([p[0],blockY+.015,p[1]],[q[0],blockY+.015,q[1]],[pn[0],roadLift+.145,pn[1]],[0,1,0],c.buffer.grassColor,0,id,4);
    sc.triangle([p[0],blockY+.015,p[1]],[pn[0],roadLift+.145,pn[1]],[pm[0],roadLift+.145,pm[1]],[0,1,0],c.buffer.grassColor,0,id,4);
   }
   sc.frontageAudit.frontages.push({key,block:f.block,frontEdge:f.frontEdge,range:[sa,sb],minGrassToPath:Math.min(...f.frontEdge.map(p=>walk[0]-st(p)[1]))});
  }
  // Eight-lane frontage, two carriageways flanking the same central reserve.
  for(const side of [-1,1]){
   const a=median+side*reserve/2,b=median+side*(reserve/2+c.carriagewayWidth);
   band(s0,s1,Math.min(a,b),Math.max(a,b),-.045,.055,'#969b96',9,6);
   for(const edge of [a,b]){
    if(route&&Math.abs(edge-near)<.001){const [lo,hi]=route.mainRoadOpening;band(s0,lo,edge-.10,edge+.10,.058,.078,paint);band(hi,s1,edge-.10,edge+.10,.058,.078,paint);}
    else band(s0,s1,edge-.10,edge+.10,.058,.078,paint);
   }
   // Exactly three separators make four lanes in each carriageway.
   for(let lane=1;lane<4;lane++)dashed(a+side*lane*c.carriagewayWidth/4,.073,.13,paint,8,3.4);
  }
  band(s0,s1,median-reserve/2,median+reserve/2,.01,.16,'#94a276',0,4);
  for(const side of [-1,1])band(s0,s1,median+side*reserve/2-.16,median+side*reserve/2+.16,.08,.24,'#d0d0c5');
  // Access approaches cross the green verge; the two paths continue as raised
  // continuous surface treatments. No grass, trees or benches block the crossings.
  const access=c.accesses.find(a=>a.key===key);
  if(access){
   band(access.s-access.width/2-.25,access.s+access.width/2+.25,access.t0,near,.035,.15,'#d0cec0');
   band(access.s-access.width/2,access.s+access.width/2,access.t0,near,.045,.175,'#a2a69e',9,6);
   for(let t=access.t0+2;t<walk[0]-2;t+=5)band(access.s-.065,access.s+.065,t,Math.min(t+2,walk[0]-1),.178,.19,paint);
  }
  // Paths abut with no intervening grass: building → grey → red → grass → road.
  band(s0,pathEnd,walk[0],walk[1],.17,.23,c.buffer.pedestrianColor,9,3);
  band(s0,pathEnd,cycle[0],cycle[1],.17,.23,c.buffer.cycleColor,9,3);
  band(s0,pathEnd,walk[0]-.07,walk[0],.18,.25,'#d0d1c8');
  band(s0,pathEnd,cycle[1],cycle[1]+.07,.18,.25,'#d0d1c8');
  // A narrow painted separator shares the exact path boundary, not a kerb or gap.
  band(s0,pathEnd,cycle[0]-.025,cycle[0]+.025,.231,.241,'#e5d7c6');
  dashed((cycle[0]+cycle[1])/2,.235,.07,'#eadbca',5,1.6,pathEnd);
  // Landside verge rises from the residential datum to the elevated road reserve.
  slopeBand(s0,pathEnd,green[0],walk[0],blockY+.02,roadLift+.17,c.buffer.grassColor,0,4);
  const crossing=s=>access&&Math.abs(s-access.s)<access.width/2+3;
  // Small bicycle stencils orient the red surface without relying on a texture.
  function bike(s,t,reverse=false){
   const sign=reverse?-1:1,to=(x,z)=>[s+sign*x,t+sign*z],col='#eddcca',y=.247;
   for(const x of [-.65,.65]){let pts=[];for(let k=0;k<=16;k++){let a=k/16*Math.PI*2;const q=to(x+Math.cos(a)*.28,Math.sin(a)*.28);pts.push(point(...q));}sc.strip(pts,.045,y,.012,col,9,id);}
   const A=to(-.65,0),B=to(-.20,.43),C=to(.15,0),E=to(.4,.45),F=to(.65,0);
   for(const [a,b] of [[A,B],[B,C],[C,A],[C,E],[E,F],[B,E],[B,to(-.25,.57)],[E,to(.32,.64)],[to(.32,.64),to(.6,.64)]])line(a,b,y,.045,col);
  }
  for(let s=Math.ceil(s0/40)*40;s<pathEnd;s+=40){if(crossing(s))continue;bike(s,cycle[0]+.78);if(s+5<pathEnd)bike(s+4,cycle[1]-.78,true);}
  // Paving joints / pedestrian symbols remain separate from the red cycle surface.
  for(let s=Math.ceil(s0/4)*4;s<pathEnd;s+=4)band(s-.012,s+.012,walk[0]+.02,walk[1]-.02,.231,.236,'#aeb1aa');
  for(let s=Math.ceil(s0/45)*45;s<pathEnd;s+=45){
   if(crossing(s))continue;const t=(walk[0]+walk[1])/2,p=point(s+.48,t);
   sc.cylinder([p[0],.251,p[1]],.12,.018,paint,9,id);
   for(const [a,b]of [[[s+.25,t],[s-.18,t]],[[s+.1,t],[s-.12,t+.26]],[[s+.1,t],[s-.10,t-.26]],[[s-.18,t],[s-.55,t-.25]],[[s-.18,t],[s-.55,t+.25]]])line(a,b,.246,.065,paint);
  }
  if(access){
   // Paired crossing edge marks; all approaches remain visually connected.
   for(const side of [-1,1])band(access.s+side*access.width/2-.06,access.s+side*access.width/2+.06,walk[0],cycle[1],.244,.258,paint);
   for(let k=-2;k<=2;k++)band(access.s+k*.9-.25,access.s+k*.9+.25,walk[0]-.9,walk[0]-.6,.181,.193,paint);
  }
  // Low planting and occasional seats occupy grass, never either path.
  for(let s=Math.ceil(s0/18)*18;s<pathEnd;s+=18){if(crossing(s))continue;
   const t=near-1.1,p=point(s,t);sc.sphere([p[0],.47,p[1]],[1.4,.7,.85],'#788d51',8,id);
  }
  for(let s=Math.ceil(s0/72)*72+8;s<pathEnd;s+=72){if(s<s0||crossing(s))continue;const t=walk[0]-1.25;
   box(s,t,.62,1.65,.14,.55,'#a49a80',10);for(const d of [-.57,.57])box(s+d,t,.36,.12,.48,.42,'#666f60',10);
  }
  // The viaduct inherits the identical median coordinates. No offset estimate
  // for the user's unfinished relocation instruction is silently introduced.
  const vd=c.viaduct,y=vd.deckBottom,w=vd.deckWidth;
  band(s0,s1,median-w/2,median+w/2,y,y+vd.deckThickness,'#bfc1b9',15);
  band(s0,s1,median-w/2+.5,median+w/2-.5,y+vd.deckThickness,y+.67,'#d2d3ca',15);
  for(const side of [-1,1])band(s0,s1,median+side*(w/2-.22)-.11,median+side*(w/2-.22)+.11,y+.55,y+1.5,'#b0b4af',15);
  for(const tr of vd.trackCenters){
   for(let s=Math.ceil(s0/.85)*.85;s<s1;s+=.85)box(s,median+tr,y+.78,.18,.17,2.6,'#797f7a',15);
   for(const side of [-1,1])band(s0,s1,median+tr+side*vd.railGauge/2-.045,median+tr+side*vd.railGauge/2+.045,y+.84,y+.96,'#596166',15);
  }
  for(let s=Math.ceil(s0/vd.pierPitch)*vd.pierPitch;s<s1;s+=vd.pierPitch){
   box(s,median,y/2,2.0,y,2.4,'#b7b9b0',15);box(s,median,.65,3.7,1.3,4.3,'#b7b6aa',15);box(s,median,y-.48,2.6,.85,7.1,'#b7b9b0',15);
  }
  if(key==='banks'){
   const tr=c.train;
   for(let k=0;k<tr.cars;k++){
    const s=tr.startStation+k*(tr.carLength+tr.gap)+tr.carLength/2,t=median+tr.trackOffset;
    box(s,t,y+2.90,tr.carLength,tr.bodyHeight,tr.width,'#dedfd9',16);
    box(s,t,y+4.54,tr.carLength-.25,.20,tr.width-.15,'#b9bdb6',16);
    box(s,t,y+1.17,tr.carLength-1,.38,2.35,'#454d4e',16);
    for(const off of [-tr.carLength*.31,tr.carLength*.31])box(s+off,t,y+1.05,1.8,.50,2.7,'#3f4647',16);
    for(const side of [-1,1]){
     box(s,t+side*(tr.width/2+.016),y+2.35,tr.carLength-.5,.28,.045,'#a9403d',16);
     for(let j=0;j<7;j++)box(s+(j-3)*2.36,t+side*(tr.width/2+.025),y+3.24,1.65,1.06,.045,'#364449',16);
    }
    if(k===0||k===tr.cars-1)box(s+(k===0?-1:1)*(tr.carLength/2+.013),t,y+3.15,.045,1.25,tr.width-.4,'#2e3c40',16);
    if(k<tr.cars-1)box(s+tr.carLength/2+tr.gap/2,t,y+2.80,tr.gap+.03,2.5,2.75,'#606964',16);
    sc.frontageAudit.train.push({car:k+1,station:s,trackOffset:tr.trackOffset,position:point(s,t),category:16});
   }
  }
  sc.frontageAudit.segments.push({key,layerId:id,range:[s0,s1],walk:[...walk],cycle:[...cycle],grass:[...green],median,carriagewayWidth:c.carriagewayWidth,lanesEachWay:c.lanesEachWay,joinStart:point(s0,median),joinEnd:point(s1,median),viaductCenterOffset:median});
 }
 // Boundary-following infrastructure is pre-triangulated from one shared smooth
 // alignment. Its geometry is context-only, and uses the same footprint for tree
 // clearances, visual road surfaces and audit checks.
 const rd=c.boundaryRoutes;
 function inPoly(p,poly){let inside=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])inside=!inside;}return inside;}
 function edgeDistance(p,a,b){const v=[b[0]-a[0],b[1]-a[1]],l=v[0]*v[0]+v[1]*v[1],q=Math.max(0,Math.min(1,((p[0]-a[0])*v[0]+(p[1]-a[1])*v[1])/(l||1)));return Math.hypot(p[0]-a[0]-q*v[0],p[1]-a[1]-q*v[1]);}
 const pavedBounds=rd?rd.pavedPolygons.map(poly=>({poly,minX:Math.min(...poly.map(p=>p[0])),maxX:Math.max(...poly.map(p=>p[0])),minZ:Math.min(...poly.map(p=>p[1])),maxZ:Math.max(...poly.map(p=>p[1]))})):[];
 function routePaved(p,clearance=0){const tol=Math.max(.0001,clearance);return pavedBounds.some(b=>p[0]>=b.minX-tol&&p[0]<=b.maxX+tol&&p[1]>=b.minZ-tol&&p[1]<=b.maxZ+tol&&(inPoly(p,b.poly)||b.poly.some((a,i)=>edgeDistance(p,a,b.poly[(i+1)%b.poly.length])<tol)));}
 function addRoutes(sc,id=210){
  if(!rd||sc.boundaryRouteAudit)return;
  for(const m of rd.meshes){const normal=m.name==='bridgeUnderside'?[0,-1,0]:[0,1,0];for(const v of m.triangles)sc.triangle(...v,normal,m.color,m.category,id,m.material);}
  for(const r of rd.rails){
   let run=0,nextPost=0;
   for(let i=1;i<r.points.length;i++){
    const a=r.points[i-1],b=r.points[i],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);if(len<.0001)continue;
    const u=[dx/len,dz/len],v=[-u[1],u[0]],mid=[(a[0]+b[0])/2,(a[1]+b[1])/2];
    if(r.solid)sc.orientedBox([mid[0],r.baseY+r.height/2,mid[1]],len+.015,r.height,.18,u,v,r.color,15,id);
    else{
     for(const h of [.22,r.height])sc.orientedBox([mid[0],r.baseY+h,mid[1]],len+.015,.055,.055,u,v,r.color,15,id);
     while(nextPost<=run+len){let tt=(nextPost-run)/len;sc.box([a[0]+dx*tt,r.baseY+r.height/2,a[1]+dz*tt],[.065,r.height,.065],r.color,15,id);nextPost+=1.5;}
    }
    run+=len;
   }
  }
  for(const a of rd.posts){const v=[-a.axis[1],a.axis[0]];sc.orientedBox([a.position[0],(a.top+a.bottom)/2,a.position[1]],a.depth,a.top-a.bottom,a.width,a.axis,v,'#b5b6ae',15,id);}
  for(const p of rd.shrubs)sc.sphere([p[0],.48,p[1]],[1.25,.72,.8],'#788d51',8,id);
  sc.boundaryRouteAudit={...rd.audit,bridgeStations:rd.bridgeStations,trimmedPaths:rd.trimAudit,defaultVisible:false,layerId:id,nonInteractive:true};
 }
 U.BoundaryRoutes={data:rd,isPaved:routePaved,add:addRoutes};
 U.Frontage={config:c,point,st,isPaved,add,nearEdge:near,cycle,walk,green};
})(window.UPB,window.UPB_DATA);

/* Constant-width canal: one accepted bank, one 30m offset bank, and paired
 * active-mobility routes. All longitudinal seams share the same offset vectors.
 * No independent old water meshes / PCN rectangles are drawn in this edition.
 */
(function(U,D){
 'use strict';
 const c=D.canalNetwork;if(!c)throw Error('Missing 30m canal network');
 const topo=U.Topography||{blockY:0,canalDelta:0,canalSouthOuter:-14,canalNorthOuter:44},
       blockY=topo.blockY||0,canalLift=topo.canalDelta||0,
       landY=c.landY+canalLift,pathY=c.pathY+canalLift,waterY=c.waterY+canalLift,
       southOuter=topo.canalSouthOuter??(c.bands.southGrass[0]-5),northOuter=topo.canalNorthOuter??(c.bands.northGrass[1]+5);
 // Publish the actual rendered cross-section, not the legacy flat-water datum.
 // Supporting model boards must remain below this base even if depth changes.
 const profile=Object.freeze({
  topWidth:30,depth:5.0,baseWidth:10.0,streamWidth:5.0,
  lipY:pathY-.02,baseY:pathY-.02-5.0,streamY:pathY-.02-5.0+.08
 });
 const P=c.nearBank,M=c.offsetVectors,S=c.stations,C=c.colors;
 const point=(i,d)=>[P[i][0]+M[i][0]*d,P[i][1]+M[i][1]*d];
 function inPoly(p,poly){let yes=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){
  const a=poly[i],b=poly[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])yes=!yes;
 }return yes;}
 function dist(p,a,b){let dx=b[0]-a[0],dz=b[1]-a[1],f=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(dx*dx+dz*dz||1)));return Math.hypot(p[0]-a[0]-f*dx,p[1]-a[1]-f*dz);}
 const zones=[c.waterPolygon,...c.pavedPolygons].map(poly=>({poly,x0:Math.min(...poly.map(p=>p[0])),x1:Math.max(...poly.map(p=>p[0])),z0:Math.min(...poly.map(p=>p[1])),z1:Math.max(...poly.map(p=>p[1]))}));
 function plantExcluded(p,clearance=0){return zones.some(b=>p[0]>=b.x0-clearance&&p[0]<=b.x1+clearance&&p[1]>=b.z0-clearance&&p[1]<=b.z1+clearance&&(inPoly(p,b.poly)||(clearance>0&&b.poly.some((a,i)=>dist(p,a,b.poly[(i+1)%b.poly.length])<clearance))));}
 function indexAt(s){let a=0,b=S.length-1;while(b-a>1){let m=(a+b)>>1;if(S[m]<=s)a=m;else b=m;}return a;}
 function at(s,d){s=Math.max(0,Math.min(S[S.length-1],s));const i=indexAt(s),f=(s-S[i])/(S[i+1]-S[i]);const a=point(i,d),b=point(i+1,d);return [a[0]+f*(b[0]-a[0]),a[1]+f*(b[1]-a[1])];}
 const bridge=p=>inPoly(p,c.bridgePolygon);
 function add(sc,key){
  sc.canalAudit=sc.canalAudit||{version:c.version,waterWidth:c.waterWidth,walkingWidth:c.walkingWidth,cyclingWidth:c.cyclingWidth,segments:[],nearBankFixed:true};
  if(sc.canalAudit.segments.some(a=>a.key===key))return;
  const seg=c.sections.find(s=>s.key===key);if(!seg)throw Error('Unknown canal section '+key);
  const id=seg.layerId,a=seg.startIndex,z=seg.endIndex,s0=S[a],s1=S[z];
  const tri=(v,y,col,cat,mat=0)=>sc.triangle(...v.map(p=>[p[0],y,p[1]]),[0,1,0],col,cat,id,mat);
  function quad(A,B,Q,R,y,col,cat,mat=0){tri([A,B,Q],y,col,cat,mat);tri([A,Q,R],y,col,cat,mat);}
  function strip(lo,hi,y,col,cat=9,mat=0,from=s0,to=s1){
   if(to<=from)return;const start=Math.max(a,indexAt(from)),end=Math.min(z-1,indexAt(to));
   for(let i=start;i<=end;i++){
    const f=Math.max(from,S[i]),t=Math.min(to,S[i+1]);if(t-f<1e-7)continue;
    quad(at(f,lo),at(t,lo),at(t,hi),at(f,hi),y,col,cat,mat);
   }
  }
  function slopeStrip(lo,hi,y0,y1,col,cat=0,mat=4,from=s0,to=s1){
   if(to<=from)return;const start=Math.max(a,indexAt(from)),end=Math.min(z-1,indexAt(to));
   for(let i=start;i<=end;i++){
    const f=Math.max(from,S[i]),t=Math.min(to,S[i+1]);if(t-f<1e-7)continue;
    const A=at(f,lo),B=at(t,lo),Q=at(t,hi),R=at(f,hi);
    sc.triangle([A[0],y0,A[1]],[B[0],y0,B[1]],[Q[0],y1,Q[1]],[0,1,0],col,cat,id,mat);
    sc.triangle([A[0],y0,A[1]],[Q[0],y1,Q[1]],[R[0],y1,R[1]],[0,1,0],col,cat,id,mat);
   }
  }
  const canalTopY=profile.lipY,troughDepth=profile.depth,troughBottomY=profile.baseY,
        troughBottomLo=10.0,troughBottomHi=20.0,streamWidth=profile.streamWidth,
        streamLo=15.0-streamWidth/2,streamHi=15.0+streamWidth/2,
        streamY=profile.streamY,concrete='#aba79b',concreteEdge='#b7b2a7';
  // Dry trapezoidal canal trough: retain the 30 m top width, drop about 5 m
  // to a flat base, and keep only a narrow 5 m stream in the middle.
  slopeStrip(0,troughBottomLo,canalTopY,troughBottomY,concrete,0,4);
  slopeStrip(troughBottomHi,30,troughBottomY,canalTopY,concrete,0,4);
  strip(troughBottomLo,streamLo,troughBottomY,concrete,0,4);
  strip(streamHi,troughBottomHi,troughBottomY,concrete,0,4);
  strip(streamLo,streamHi,streamY,C.water,11,5);
  // Slight top edging to read as the concrete canal lip.
  strip(-.14,0,canalTopY+.015,concreteEdge,0,4);
  strip(30,30.14,canalTopY+.015,concreteEdge,0,4);
  // North bank stays as a conventional planted verge. On the south bank,
  // rebuild the whole embankment as a stepped slope so no flat site/park slab
  // can visually cover the lower path corridor.
  strip(...c.bands.northGrass,landY,C.grass,0,4);
  slopeStrip(c.bands.northGrass[1],northOuter,landY,blockY+.02,C.grass,0,4);
  slopeStrip(southOuter,c.bands.southCycle[0],blockY+.03,pathY-.03,C.grass,0,4);
  // Bank-side ground is real infill, never a water polygon covered by a path.
  for(const k of ['southWalk','northWalk'])strip(...c.bands[k],pathY,C.walk,9,3);
  for(const k of ['southCycle','northCycle'])strip(...c.bands[k],pathY,C.cycle,9,3);
  for(const d of [-3.2,33.2])strip(d-.028,d+.028,pathY+.009,'#e9dfcc');
  for(const d of [-6.2,36.2])strip(d-.045,d+.045,pathY+.006,'#d0d1c8');
  // One global marking phase; no restart or gap where optional context meets Banks.
  for(let s=Math.ceil(s0/5)*5;s<s1;s+=5){
   for(const d of [-4.7,34.7])strip(d-.045,d+.045,pathY+.012,C.paint,9,0,Math.max(s,s0),Math.min(s+1.7,s1));
  }
  for(let s=Math.ceil(s0/4)*4;s<s1;s+=4){
   for(const [lo,hi] of [c.bands.southWalk,c.bands.northWalk])strip(lo+.015,hi-.015,pathY+.005,'#aeb1aa',9,0,s,Math.min(s+.022,s1));
  }
  function line(A,B,y,width,col,cat=9){const dx=B[0]-A[0],dz=B[1]-A[1],l=Math.hypot(dx,dz);if(l<1e-6)return;sc.orientedBox([(A[0]+B[0])/2,y,(A[1]+B[1])/2],l,.012,width,[dx/l,dz/l],[-dz/l,dx/l],col,cat,id);}
  function bike(s,d,reverse){const dir=reverse?-1:1,map=(x,z)=>at(s+dir*x,d+dir*z),y=pathY+.018,col=C.paint;
   for(const x of [-.57,.57])for(let k=0;k<12;k++){let t=k*Math.PI/6,q=(k+1)*Math.PI/6;line(map(x+Math.cos(t)*.25,Math.sin(t)*.25),map(x+Math.cos(q)*.25,Math.sin(q)*.25),y,.045,col);}
   for(const [a,b] of [[[-.57,0],[-.16,.37]],[[-.16,.37],[.15,0]],[[.15,0],[-.57,0]],[[.15,0],[.36,.4]],[[.36,.4],[.57,0]],[[-.16,.37],[.36,.4]],[[.36,.4],[.27,.58]],[[.27,.58],[.53,.58]]])line(map(...a),map(...b),y,.045,col);
  }
  for(let s=Math.ceil((s0+3)/52)*52;s<s1-6;s+=52){
   for(const d of [-5.45,-3.95,33.95,35.45])if(!bridge(at(s,d)))bike(s,d,d===-3.95||d===35.45);
  }
  // Railings face the water; leave the road crossing clear at the Glades bridge.
  for(const d of [-.48,30.48]){
   for(let i=a;i<z;i++){
    const A=point(i,d),B=point(i+1,d),mid=[(A[0]+B[0])/2,(A[1]+B[1])/2];if(bridge(mid))continue;
    for(const y of [.40,1.18])line(A,B,y+canalLift,.055,'#c5c6b9');
   }
   for(let s=Math.ceil(s0/2.8)*2.8;s<s1;s+=2.8){const p=at(s,d);if(!bridge(p))sc.box([p[0],.67+canalLift,p[1]],[.06,1.10,.06],'#bfc1b3',9,id);}
  }
  // Marked shared crossings where the bank route intersects the existing bridge approaches.
  for(let s=Math.ceil(s0/1.0)*1.0;s<s1;s+=1.0){
   for(const [lo,hi] of [c.bands.southWalk,c.bands.northWalk])if(bridge(at(s,(lo+hi)/2)))strip(lo+.10,hi-.10,pathY+.02,C.paint,9,0,s,Math.min(s+.35,s1));
  }
  // Low planting on the new northern dry margin; no trees inside either pathway.
  for(let s=Math.ceil(s0/16)*16+7;s<s1;s+=16){
   if(s<s0)continue;const p=at(s,37.8);if(!bridge(p))sc.sphere([p[0],.48+canalLift,p[1]],[1.3,.8,1.1],'#7f9158',8,id);
  }
  sc.canalAudit.segments.push({key,layerId:id,length:seg.length,range:[s0,s1],nearStart:point(a,0),nearEnd:point(z,0),farStart:point(a,30),farEnd:point(z,30),walkingPaths:2,cyclingLanes:2});
 }
 U.Canal={data:c,profile,add,at,point,plantExcluded,isWater:p=>inPoly(p,c.waterPolygon)};
})(window.UPB,window.UPB_DATA);


/* Five-metre setbacks on the upper grass parcels only.
 * Shapes are boolean-clipped in world metres at authoring time. The original
 * water, bank paths, lower embankments, building footprints and terrain datum
 * are not translated. This helper is loaded with the established frontage API
 * so the offline viewer and existing geometry test loaders use identical data.
 */
(function(U,D){
 'use strict';
 const g=D.grassTrim;if(!g)return;
 function inRing(p,ring){let yes=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const a=ring[i],b=ring[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])yes=!yes;
 }return yes;}
 const masks=Object.fromEntries(Object.entries(g.removed).map(([key,m])=>[key,m.parts.map(p=>({...p,
  bounds:[Math.min(...p.outer.map(v=>v[0])),Math.min(...p.outer.map(v=>v[1])),Math.max(...p.outer.map(v=>v[0])),Math.max(...p.outer.map(v=>v[1]))]}))]));
 function removed(p,key='banks'){
  return (masks[key]||[]).some(m=>p[0]>=m.bounds[0]&&p[1]>=m.bounds[1]&&p[0]<=m.bounds[2]&&p[1]<=m.bounds[3]&&inRing(p,m.outer)&&!m.holes.some(h=>inRing(p,h)));
 }
 function render(sc,key,y0,y1,color,block=0,material=0){
  // Use actual boolean-cut geometry. Sample-based whole-triangle rejection
  // created huge white holes in the prior release even far away from the canal.
  const mesh=D.groundFinish?.surfaces[key]||g.surfaces[key];
  if(!mesh)throw Error('Missing trimmed ground surface: '+key);
  for(const t of mesh.triangles)sc.triangle(...t.map(p=>[p[0],y1,p[1]]),[0,1,0],color,0,block,material);
  if(Math.abs(y1-y0)>.0001)for(const part of mesh.parts)for(const ring of [part.outer,...part.holes]){
   for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);if(len<1e-8)continue;
    const n=[dz/len,0,-dx/len],A=[a[0],y0,a[1]],B=[b[0],y0,b[1]],Q=[b[0],y1,b[1]],R=[a[0],y1,a[1]];
    sc.triangle(A,B,Q,n,color,0,block,material);sc.triangle(A,Q,R,n,color,0,block,material);
   }
  }
  sc.grassTrimAudit=sc.grassTrimAudit||{setbackMetres:g.setbackMetres,surfaces:[],removedTrees:[]};
  sc.grassTrimAudit.surfaces.push({key,area:mesh.area,bottom:y0,top:y1,layerId:block,canalClipped:!!D.groundFinish,material,color});
 }
 function recordTree(sc,p,height,layerId,region){
  sc.grassTrimAudit=sc.grassTrimAudit||{setbackMetres:g.setbackMetres,surfaces:[],removedTrees:[]};
  sc.grassTrimAudit.removedTrees.push({position:[...p],height,layerId,region});
 }
 U.GrassTrim={data:g,removed,render,recordTree};
})(window.UPB,window.UPB_DATA);

/* The missing internal road between Vista 64A and Banks 58C. Positions are
 * derived from the accepted model, not a new site registration. The road has
 * one lane in each direction; its Banks section remains visible without context.
 * All ground, canal and building meshes are left intact.
 */
(function(U,D){
 'use strict';
 const r=D.roadSpine;if(!r)return;
 const P=r.centerline,N=r.normals,S=r.stations,H=r.topHeights;
 function distance(p,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],l=dx*dx+dz*dz,t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(l||1)));return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dz);}
 const bounds=[Math.min(...P.map(p=>p[0])),Math.min(...P.map(p=>p[1])),Math.max(...P.map(p=>p[0])),Math.max(...P.map(p=>p[1]))];
 function plantExcluded(p,clearance=0){const width=r.edgeWidth/2+clearance;
  if(p[0]<bounds[0]-width||p[0]>bounds[2]+width||p[1]<bounds[1]-width||p[1]>bounds[3]+width)return false;
  return P.slice(1).some((q,i)=>distance(p,P[i],q)<width);
 }
 const point=(i,d)=>[P[i][0]+N[i][0]*d,P[i][1]+N[i][1]*d];
 function add(sc,key){const part=r.sections.find(p=>p.key===key);if(!part)return;
  sc.roadSpineAudit=sc.roadSpineAudit||{version:r.version,lanesEachWay:r.lanesEachWay,sections:[]};
  if(sc.roadSpineAudit.sections.some(s=>s.key===key))return;
  const id=part.layerId,a=part.startIndex,b=part.endIndex;
  function tri(A,B,C,col,mat=0){let n=U.V.norm(U.V.cross(U.V.sub(B,A),U.V.sub(C,A)));if(n[1]<0)n=U.V.mul(n,-1);sc.triangle(A,B,C,n,col,9,id,mat);}
  function quad(A,B,C,E,col,mat=0){tri(A,B,C,col,mat);tri(A,C,E,col,mat);}
  function band(i,lo,hi,offset,col,mat=0){const A=point(i,lo),B=point(i+1,lo),C=point(i+1,hi),E=point(i,hi);
   quad([A[0],H[i]+offset,A[1]],[B[0],H[i+1]+offset,B[1]],[C[0],H[i+1]+offset,C[1]],[E[0],H[i]+offset,E[1]],col,mat);
  }
  const startTriangles=sc.static.length/45;
  for(let i=a;i<b;i++){
   band(i,-r.edgeWidth/2,r.edgeWidth/2,-.012,r.edgeColor);
   band(i,-r.width/2,r.width/2,0,r.surfaceColor,r.surfaceMaterial);
   // Thin side faces tie the road edge into the existing ground, not a floating ribbon.
   for(const side of [-1,1]){const A=point(i,side*r.edgeWidth/2),B=point(i+1,side*r.edgeWidth/2);
    quad([A[0],-.04,A[1]],[B[0],-.04,B[1]],[B[0],H[i+1]-.012,B[1]],[A[0],H[i]-.012,A[1]],r.edgeColor);
   }
  }
  function at(s,d){let i=a;while(i<b-1&&S[i+1]<s)i++;
   const t=Math.max(0,Math.min(1,(s-S[i])/(S[i+1]-S[i]))),A=point(i,d),B=point(i+1,d);
   return [A[0]+(B[0]-A[0])*t,H[i]+(H[i+1]-H[i])*t+.008,A[1]+(B[1]-A[1])*t];
  }
  // A single station phase avoids an extra stripe at the optional-context seam.
  for(let s=Math.floor(S[a]/5.8)*5.8;s<S[b];s+=5.8){const from=Math.max(s+.6,S[a]),to=Math.min(s+3.2,S[b]);if(to<=from)continue;
   quad(at(from,-.065),at(to,-.065),at(to,.065),at(from,.065),'#eae7d8');
  }
  sc.roadSpineAudit.sections.push({key,layerId:id,start:[...P[a]],end:[...P[b]],startHeight:H[a],endHeight:H[b],length:S[b]-S[a],width:r.width,triangles:sc.static.length/45-startTriangles});
 }
 function canopyRuns(index,points){return r.canopyAdjustments?.[String(index)]||[points];}
 U.RoadSpine={data:r,add,plantExcluded,canopyRuns};
})(window.UPB,window.UPB_DATA);
