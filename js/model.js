/* Parametric reconstruction, not an as-built BIM.
 * Plan polygons and stack schedules: supplied PDF. Elevation motifs: supplied photographs.
 * Window topology: supplied Block 58C floor plan; repeats outside its listed floors are inferred.
 * Level-34 bridges join 58C–57A–57D per user correction; dimensions / landings are schematic.
 * Commonwealth Avenue West, its central MRT viaduct, and the site-internal roads are schematic context infrastructure refined from user markup.
 * Internal shaft layouts, concealed elevations and vertical dimensions are inferred.
 * Edit source/model-data.json and mirror it into js/data.js to refine the model.
 */
'use strict';
(function(U,D){
 const C={wall:'#8d806b',wallDark:'#675f50',bronze:'#9d8c72',charcoal:'#3c3c37',trim:'#d8d0bc',white:'#e8e5da',glass:'#2d3a3d',glass2:'#3e4c4c',blue:'#3c92b3',deck:'#ad9774',grass:'#8c9761',path:'#b7ad95',road:'#c3c4bd',tree:['#6c7c43','#7f8a48','#8b9552','#5e7345','#839552']};
 const scene=new U.Scene(),S=D.map.metresPerPixel;
 const W=p=>[(p[0]-D.map.origin[0])*S,(p[1]-D.map.origin[1])*S];
 const P=(p,y=0)=>{let q=W(p);return [q[0],y,q[1]]};
 const F=n=>n<=1?0:D.assumptions.groundFloorHeight+(n-2)*D.assumptions.typicalFloorHeight;
 const top=n=>F(n+1);
 const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
 function smoothPath(points,segments=14){
  if(points.length<3)return points.slice();
  const out=[];
  for(let i=0;i<points.length-1;i++){
   const p0=points[Math.max(0,i-1)],p1=points[i],p2=points[i+1],p3=points[Math.min(points.length-1,i+2)];
   for(let j=0;j<(i===points.length-2?segments+1:segments);j++){
    const t=j/segments,t2=t*t,t3=t2*t;
    out.push([
     .5*((2*p1[0])+(-p0[0]+p2[0])*t+(2*p0[0]-5*p1[0]+4*p2[0]-p3[0])*t2+(-p0[0]+3*p1[0]-3*p2[0]+p3[0])*t3),
     .5*((2*p1[1])+(-p0[1]+p2[1])*t+(2*p0[1]-5*p1[1]+4*p2[1]-p3[1])*t2+(-p0[1]+3*p1[1]-3*p2[1]+p3[1])*t3)
    ]);
   }
  }
  return out;
 }
 function offsetPath(points,dist){
  const out=[];
  for(let i=0;i<points.length;i++){
   const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)];
   const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)||1,u=[dx/len,dz/len],v=[-u[1],u[0]];
   out.push([points[i][0]+v[0]*dist,points[i][1]+v[1]*dist]);
  }
  return out;
 }
 function dashedPath(points,width,y,depth,color,step=4.4,dash=2.2,cat=9){
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
   if(len<.001)continue;
   const count=Math.max(1,Math.floor(len/step));
   const u=[dx/len,dz/len],v=[-u[1],u[0]];
   for(let k=0;k<count;k++){
    const t0=(k*step+.65)/len,t1=Math.min((k*step+.65+dash)/len,1);
    if(t0>=1)continue;
    const p0=mix(a,b,t0),p1=mix(a,b,t1),m=[(p0[0]+p1[0])/2,(p0[1]+p1[1])/2],l=Math.hypot(p1[0]-p0[0],p1[1]-p0[1]);
    scene.orientedBox([m[0],y,m[1]],l,.03,depth,u,v,color,cat,0);
   }
  }
 }
 // Targeted 57C-facing drop-off. The accepted spine is sampled exactly as
 // before; only this spur, ellipse and named porch receive a plan adjustment.
 function makeDropoff57(){
  const c=D.dropoff57;if(!c)throw Error('Missing dropoff57 configuration');
  const spine=smoothPath(c.spineControlMap.map(W),c.spineSamplesPerSpan),center=W(c.centerMap),radii=c.originalRadiiMetres.map(r=>r*c.planScale);
  const i=c.junction.segmentIndex,A=spine[i],B=spine[i+1],length=Math.hypot(B[0]-A[0],B[1]-A[1]);
  if(!A||!B||length<1e-6)throw Error('Invalid drop-off junction spine segment');
  const tangent=[(B[0]-A[0])/length,(B[1]-A[1])/length],junction=mix(A,B,c.junction.fraction);
  let direction=[tangent[1],-tangent[0]];
  if(dot([center[0]-junction[0],center[1]-junction[1]],direction)<0)direction=direction.map(x=>-x);
  const delta=[junction[0]-center[0],junction[1]-center[1]],aa=direction.reduce((sum,v,k)=>sum+(v/radii[k])**2,0),
        bb=2*direction.reduce((sum,v,k)=>sum+delta[k]*v/radii[k]**2,0),cc=delta.reduce((sum,v,k)=>sum+(v/radii[k])**2,0)-1,disc=bb*bb-4*aa*cc;
  if(!(disc>0))throw Error('The perpendicular approach must intersect the reduced pad');
  const entryDistance=(-bb-Math.sqrt(disc))/(2*aa),approachLength=entryDistance+c.padOverlapMetres;
  if(entryDistance<=0)throw Error('The drop-off junction must be outside the pad');
  const end=[junction[0]+direction[0]*approachLength,junction[1]+direction[1]*approachLength],
        polygon=Array.from({length:c.rimSegments},(_,i)=>{const a=i/c.rimSegments*Math.PI*2;return [center[0]+Math.cos(a)*radii[0],center[1]+Math.sin(a)*radii[1]];});
  const lateral=[-direction[1],direction[0]],toLocal=p=>{const v=[p[0]-junction[0],p[1]-junction[1]];return [dot(v,direction),dot(v,lateral)];};
  function plantExcluded(p,clearance=0){
   const v=toLocal(p);return v[0]>=-clearance&&v[0]<=approachLength+clearance&&Math.abs(v[1])<=c.approachWidth/2+clearance;
  }
  // Cut the ellipse's paint line at the actual entrance instead of painting a
  // closed kerb across the approach. This affects no pavement outside the pad.
  function rimRuns(a,b){
   const p=toLocal(a),q=toLocal(b),min=[0,-c.approachWidth/2-.10],max=[approachLength+2,c.approachWidth/2+.10];let lo=0,hi=1;
   for(let k=0;k<2;k++){
    const dv=q[k]-p[k];if(Math.abs(dv)<1e-10){if(p[k]<min[k]||p[k]>max[k])return [[a,b]];continue;}
    let t0=(min[k]-p[k])/dv,t1=(max[k]-p[k])/dv;if(t0>t1)[t0,t1]=[t1,t0];lo=Math.max(lo,t0);hi=Math.min(hi,t1);if(lo>hi)return [[a,b]];
   }
   const runs=[];if(lo>1e-8)runs.push([a,mix(a,b,lo)]);if(hi<1-1e-8)runs.push([mix(a,b,hi),b]);return runs;
  }
  return {config:c,spine,center,radii,junction,tangent,direction,end,entryDistance,approachLength,approach:[junction,end],polygon,plantExcluded,rimRuns};
 }
 const dropoff57=makeDropoff57();U.Dropoff57=dropoff57;
 function drawDropoff57(){
  const d=dropoff57,c=d.config;
  scene.strip(d.approach,c.approachWidth,.035,.10,C.road,9,0,6);
  dashedPath(d.approach,.16,.12,.018,'#eae7d8',5.0,2.0,9);
  scene.polygon(d.polygon,.035,.135,C.road,9,0,6);
  for(let i=0;i<d.polygon.length;i++)for(const run of d.rimRuns(d.polygon[i],d.polygon[(i+1)%d.polygon.length]))scene.strip(run,.20,.15,.02,'#e9e7d6',9);
  scene.dropoff57Audit={version:c.version,center:[...d.center],radii:[...d.radii],planScale:c.planScale,
   junction:[...d.junction],spineTangent:[...d.tangent],approachDirection:[...d.direction],approach:d.approach.map(p=>[...p]),
   approachWidth:c.approachWidth,approachLength:d.approachLength,entryDistance:d.entryDistance,
   junctionAngleDegrees:Math.acos(Math.max(-1,Math.min(1,dot(d.tangent,d.direction))))*180/Math.PI,
   polygon:d.polygon.map(p=>[...p]),canopyScale:c.planScale,scope:c.basis};
 }
 let seed=63445;function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 function inside(p,poly){let yes=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){let a=poly[i],b=poly[j];if(((a[1]>p[1])!==(b[1]>p[1]))&&(p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0]))yes=!yes}return yes}
 function distanceSegment(p,a,b){let x=b[0]-a[0],z=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*x+(p[1]-a[1])*z)/(x*x+z*z||1)));return Math.hypot(p[0]-a[0]-t*x,p[1]-a[1]-t*z)}
 function edgeDistance(p,poly){return Math.min(...poly.map((a,i)=>distanceSegment(p,a,poly[(i+1)%poly.length])))}
 function tree(x,z,y=0,size=7,block=0){const marks=Object.fromEntries(Object.entries(scene.instances).map(([k,a])=>[k,a.length]));const trimmed=block===0&&y<.2&&U.GrassTrim.removed([x,z],'banks'),blocked=y<.2&&(U.Canal.plantExcluded([x,z],size*.46)||U.RoadSpine.plantExcluded([x,z],size*.46)||dropoff57.plantExcluded([x,z],size*.46)||trimmed);if(trimmed)U.GrassTrim.recordTree(scene,[x,z],size,block,'banks');let r=size*(.28+random()*.10);scene.cylinder([x,y+size*.28,z],.14+size*.018,size*.55,'#70624b',8,block);let col=C.tree[Math.floor(random()*C.tree.length)];for(let i=0;i<5;i++){let t=i*2.4+random(),rad=i?size*.18:0;scene.sphere([x+Math.cos(t)*rad,y+size*(.65+random()*.12),z+Math.sin(t)*rad],[r*2.1,r*(1.55+random()*.3),r*2.05],col,8,block)}if(blocked){for(const [k,n] of Object.entries(marks))scene.instances[k].length=n;}else scene.stats.trees++;}
 function rail(a,b,y,block=0,cat=6,color=C.trim){let dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);if(len<.3)return;let u=[dx/len,dz/len],v=[-u[1],u[0]],m=[(a[0]+b[0])/2,(a[1]+b[1])/2];scene.orientedBox([m[0],y+1.06,m[1]],len,.07,.07,u,v,color,cat,block);scene.orientedBox([m[0],y+.22,m[1]],len,.055,.055,u,v,color,cat,block);for(let j=0;j<=Math.ceil(len/1.5);j++){let t=j/Math.ceil(len/1.5);scene.box([a[0]+dx*t,y+.62,a[1]+dz*t],[.055,.9,.055],color,cat,block)}}
 function outlineRail(poly,y,b,cat=6){for(let i=0;i<poly.length;i++)rail(poly[i],poly[(i+1)%poly.length],y,b,cat)}
 // Level-34 circulation is generated as one joined perimeter so landing railings
 // cannot close off a bridge. Its development-time geometry lives in the model data.
 const gardenBlock=name=>!!D.skyGarden?.blocks.includes(name);
 const gardenKey=pair=>pair.block+'-'+pair.units.join('-');
 const gardenPlanting=pair=>D.skyGarden?.planting[gardenKey(pair)];
 const inGardenPath=p=>D.skyGarden?.routeClearance.some(t=>inside(p,t))||false;
 function floorMarker(p,u,n,level,b){scene.orientedBox(p,1.35,.85,.035,u,n,C.trim,3,b,8,level)}
 function slab(poly,y,b,c=C.trim,thick=.22,cat=1){scene.polygon(poly,y,y+thick,c,cat,b)}
 // Glazing comes ONLY from explicit opening schedules. Low-rise half-height
 // windows preserve the source head, width and recess, exposing solid wall below.
 // Wall length never implies a window. Corridor-facing walls receive joints, not glazing.
 function facade(pair,poly,c,axis,out){
  const b=D.blocks[pair.block].id,H=top(pair.storeys),start=F(pair.firstResidential),tall=pair.storeys>20;
  const valid=f=>!(tall&&(f===17||f===34));
  let area=poly.reduce((s,p,i)=>{let q=poly[(i+1)%poly.length];return s+p[0]*q[1]-q[0]*p[1]},0),sign=area>0?1:-1;
  for(let i=0;i<poly.length;i++){
   let a=poly[i],q=poly[(i+1)%poly.length],dx=q[0]-a[0],dz=q[1]-a[1],len=Math.hypot(dx,dz);if(len<.35)continue;
   let u=[dx/len,dz/len],n=[sign*u[1],-sign*u[0]],facing=dot(n,out),middle=[(a[0]+q[0])/2,(a[1]+q[1])/2];
   const B=(y,w,h,d,col,cat=3,off=.08)=>scene.orientedBox([middle[0]+n[0]*off,y,middle[1]+n[1]*off],w,h,d,u,n,col,cat,b);
   for(let f=pair.firstResidential;f<=pair.storeys;f++){
    if(!valid(f))continue;
    B(F(f)+.13,len,.045,.055,C.wallDark,1,.04);
    if(facing>.62&&pair.facade==='horizontal'){
     B(F(f)+2.84,len+.08,.16,.26,C.trim,3,.14);
     B(F(f)+.30,len,.09,.18,C.trim,3,.10);
    }
    if(Math.abs(facing)<.35&&len>3.8&&(f%5===0||f===33||f===44))floorMarker([middle[0]+n[0]*.12,F(f)+1.55,middle[1]+n[1]*.12],u,n,f,b);
   }
  }
  if(!Array.isArray(pair.windows))throw new Error('Missing explicit window schedule for '+pair.block+' '+pair.units.join('/'));
  scene.windowAudit=scene.windowAudit||[];
  for(let [index,o] of pair.windows.entries()){
   const q=W(o.position),u=o.tangent,n=o.normal,w=o.width,h=o.height,sill=o.sill,front=o.kind==='W1'||o.kind==='halfHeight';
   if(front&&dot(n,out)<.60)throw new Error('Scheduled outward window must face outward: '+o.id);
   if(!front&&Math.abs(dot(n,out))>.20)throw new Error('Standard gable window must not face a corridor: '+o.id);
   const B=(x,y,ww,hh,dd,col,cat=3,mat=0,off=.08)=>{
    // Sidecar metadata for hover labels; no changes to geometry or GPU buffers.
    const index=scene.instances.box.length/19;
    scene.orientedBox([q[0]+u[0]*x+n[0]*off,y,q[1]+u[1]*x+n[1]*off],ww,hh,dd,u,n,col,cat,b,mat);
    scene.unitByInstance=scene.unitByInstance||{box:[]};
    scene.unitByInstance.box[index]=o.unit;
    return index;
   };
   for(let f=pair.firstResidential;f<=pair.storeys;f++){
    if(!valid(f))continue;let y=F(f),bottom=y+sill;
    const glazingInstance=B(0,bottom+h/2,w,h,.06,(f+index)%7===0?C.glass2:C.glass,2,1,.042);
    // A window bank is one opening; the fine internal members are mullions, not extra windows.
    for(let side of [-1,1])B(side*w/2,bottom+h/2,.065,h+.12,.115,C.charcoal,3,0,.095);
    for(let level of [bottom,bottom+h])B(0,level,w+.10,.065,.115,C.charcoal,3,0,.095);
    let panes=w>2.4?3:2;for(let k=1;k<panes;k++)B(-w/2+k*w/panes,bottom+h/2,.032,h,.07,'#8b9489',3,0,.085);
    if(!front)B(0,bottom-.04,w+.20,.10,.20,C.trim,3,0,.13);
    if(front&&pair.facade==='vertical')B(0,y+2.84,w+.30,.105,.16,C.trim,3,0,.16);
    scene.windowAudit.push({instanceIndex:glazingInstance,id:o.id,block:pair.block,pair:pair.units.join('/'),unit:o.unit,level:f,kind:o.kind,face:o.face,normal:n,outwardDot:dot(n,out),position:[q[0],bottom+h/2,q[1]],width:w,height:h,sourceStatus:o.sourceStatus});
   }
   // Align elevation trim to actual openings rather than an independent fake-window grid.
   if(front&&pair.facade==='vertical'){
    for(let side of [-1,1])B(side*(w/2+.14),(start+H)/2,.20,H-start+.20,.38,C.white,3,0,.22);
   }else if(front&&pair.facade==='framed'){
    const ranges=[[pair.firstResidential,Math.min(16,pair.storeys)],[Math.max(18,pair.firstResidential),Math.min(33,pair.storeys)],[Math.max(35,pair.firstResidential),pair.storeys]].filter(r=>r[0]<=r[1]);
    for(let [st,en] of ranges)for(let f=st;f<=en;){
     let group=Math.min(en-f+1,2+((index+f)%3===0?1:0)),lo=F(f)+.22,hi=F(f+group-1)+2.78,ww=w+.22;
     for(let side of [-1,1])B(side*ww/2,(lo+hi)/2,.20,hi-lo,.26,C.trim,3,0,.22);
     for(let yy of [lo,hi])B(0,yy,ww,.19,.26,C.trim,3,0,.22);
     f+=group;
    }
   }else if(front&&pair.facade==='horizontal'){
    for(let side of [-1,1])B(side*(w/2+.10),(start+H)/2,.11,H-start,.17,C.trim,3,0,.13);
   }
  }
 }
 function yards(pair,c,u,v,bounds){
  const b=D.blocks[pair.block].id,H=pair.storeys;let rear=bounds.minV-.05;
  for(let side of [-1,1]){
   let x=side*(bounds.maxU-bounds.minU)*.245,center=[c[0]+u[0]*x+v[0]*rear,c[1]+u[1]*x+v[1]*rear],out=[-v[0],-v[1]],w=2.25;
   const B=(ux,oy,y,ww,hh,dd,col,mat=0)=>scene.orientedBox([center[0]+u[0]*ux+out[0]*oy,y,center[1]+u[1]*ux+out[1]*oy],ww,hh,dd,u,out,col,5,b,mat);
   for(let f=pair.firstResidential;f<=H;f++){
    if(H>20&&(f===17||f===34))continue;let y=F(f);
    B(0,.07,y+1.55,w,2.8,.10,'#303731');
    B(-w/2,.66,y+1.5,.18,2.9,1.40,C.white);B(w/2,.66,y+1.5,.18,2.9,1.40,C.white);
    B(0,.68,y+.12,w+.3,.22,1.55,C.trim);B(0,1.38,y+.56,w,.85,.12,C.trim);
    B(0,1.43,y+1.55,w,1.25,.07,'#697570',2);
    B(w*.24,.45,y+1.15,.68,.55,.52,'#c8c9bb',2);
   }
  }
 }
 function roofGarden(pair,poly,c,u,v,bounds){let b=D.blocks[pair.block].id,y=top(pair.storeys)+.25;
  const connected=pair.storeys===33&&gardenBlock(pair.block),layout=connected?gardenPlanting(pair):null;
  slab(poly,y-.25,b,C.deck,.25,7);if(!connected)outlineRail(poly,y,b,7);
  if([6,10,33].includes(pair.storeys)){
   let width=bounds.maxU-bounds.minU;for(let side of [-1,1]){
    let x=side*width*.28,z=(bounds.minV+bounds.maxV)/2,px=c[0]+u[0]*x+v[0]*z,pz=c[1]+u[1]*x+v[1]*z,w=3.1,d=2.3;
    const placement=layout?.roofPlanters[side<0?0:1];if(placement){[px,pz]=placement.center;[w,d]=placement.size;}
    scene.orientedBox([px,y+.28,pz],w,.56,d,u,v,'#a19475',7,b);
    scene.orientedBox([px,y+.57,pz],w-.2,.08,d-.2,u,v,'#78864d',7,b,4);
    // Same number of random draws as before: unrelated ground planting is preserved.
    tree(px,pz,y+.58,3.1+random(),b);
   }
   let x=c[0]+v[0]*bounds.maxV*.25,z=c[1]+v[1]*bounds.maxV*.25;
   if(layout?.seat)[x,z]=layout.seat;
   if(!layout||layout.seat)scene.orientedBox([x,y+.17,z],3.2,.34,1.1,u,v,C.white,7,b);
  }else{
   let width=bounds.maxU-bounds.minU;for(let side of [-1,1])for(let k=0;k<2;k++){let xx=side*width*.25+u[0]*0,z=side===1?.6:-.3;let px=c[0]+u[0]*(xx+(k-.5)*2.4)+v[0]*z,pz=c[1]+u[1]*(xx+(k-.5)*2.4)+v[1]*z;scene.cylinder([px,y+1.35,pz],1.16,2.7,C.white,7,b);scene.cylinder([px,y+2.72,pz],1.19,.09,C.trim,7,b)}
  }
 }
 function buildWing(pair){let b=D.blocks[pair.block].id,poly=pair.outline.map(W),c=W(pair.center),a=pair.angle*Math.PI/180,u=[Math.cos(a),Math.sin(a)],v=pair.outward;
  let proj=poly.map(p=>[dot([p[0]-c[0],p[1]-c[1]],u),dot([p[0]-c[0],p[1]-c[1]],v)]),bounds={minU:Math.min(...proj.map(x=>x[0])),maxU:Math.max(...proj.map(x=>x[0])),minV:Math.min(...proj.map(x=>x[1])),maxV:Math.max(...proj.map(x=>x[1]))};
  let starts=[pair.firstResidential];let ranges=[];for(let f=pair.firstResidential;f<=pair.storeys;){if(pair.storeys>20&&(f===17||f===34)){f++;continue;}let end=f;while(end+1<=pair.storeys&&!(pair.storeys>20&&(end+1===17||end+1===34)))end++;ranges.push([f,end]);f=end+1}
  for(let [st,en] of ranges)scene.polygon(poly,F(st),top(en),pair.facade==='vertical'?C.wallDark:C.wall,1,b);
  // Ground is open on the photographic model; actual terrain / concealed ground uses remain uncertain.
  let base=F(pair.firstResidential);for(let point of poly.filter((_,i)=>i%3===0))scene.box([point[0],base/2,point[1]],[.55,base,.55],C.trim,1,b);
  slab(poly,base-.26,b,C.trim,.26);
  if(pair.firstResidential===2&&pair.storeys<20){let front=[c[0]-v[0]*1.2,c[1]-v[1]*1.2];scene.orientedBox([front[0],1.8,front[1]],(bounds.maxU-bounds.minU)*.62,3.6,2.0,u,v,'#777d6d',10,b);}
  if(pair.storeys>20){for(let level of [17,34]){
   if(level>pair.storeys)continue;let y=F(level),connected=level===34&&gardenBlock(pair.block);
   slab(poly,y,b,C.charcoal,.25,6);if(!connected)outlineRail(poly,y+.23,b,6);
   for(let j=0;j<poly.length;j+=3){let p=poly[j];if(connected&&inGardenPath(p))continue;scene.box([p[0],y+1.65,p[1]],[.26,3.0,.26],C.trim,6,b);}
   let px=c[0]+u[0]*2,pz=c[1]+u[1]*2,w=4.5,d=1.3,placement=connected?gardenPlanting(pair)?.terracePlanter:null;
   if(placement){[px,pz]=placement.center;[w,d]=placement.size;}
   scene.orientedBox([px,y+.55,pz],w,.6,d,u,v,'#64674e',6,b);scene.orientedBox([px,y+.88,pz],w-.10,.10,d-.05,u,v,'#718348',6,b);
  }}
  facade(pair,poly,c,u,v);yards(pair,c,u,v,bounds);roofGarden(pair,poly,c,u,v,bounds);
  scene.bounds.push({block:b,pair,poly,min:[Math.min(...poly.map(p=>p[0])),0,Math.min(...poly.map(p=>p[1]))],max:[Math.max(...poly.map(p=>p[0])),top(pair.storeys)+3,Math.max(...poly.map(p=>p[1]))]});
  scene.labels.push({kind:'stack',text:pair.units.join(' / '),position:[c[0],top(pair.storeys)+2.5,c[1]],block:b,room:pair.rooms});
  pair._world={c,u,v,poly,bounds};
 }
 function corridorSegment(a,b,h,id,width=2.15){for(let f=2;f<=h;f++){if(f===34&&D.skyGarden?.circulation.some(c=>c.blockId===id))continue;let y=F(f),dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);if(l<.25)continue;let u=[dx/l,dz/l],v=[-u[1],u[0]],m=[(a[0]+b[0])/2,(a[1]+b[1])/2];scene.orientedBox([m[0],y+.10,m[1]],l,.20,width,u,v,C.trim,1,id);for(let side of [-1,1])scene.orientedBox([m[0]+v[0]*side*width/2,y+.68,m[1]+v[1]*side*width/2],l,1.02,.10,u,v,C.white,4,id);}
  for(let j=0;j<=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/4);j++){let t=j/Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/4);if(!isFinite(t))continue;let p=mix(a,b,t);scene.box([p[0],top(h)/2,p[1]],[.22,top(h),.22],C.trim,4,id)}
 }
 function buildCore(name,bd){let id=bd.id,h=Math.max(...bd.levels),H=top(h),a=bd.coreAngle*Math.PI/180,u=[Math.cos(a),Math.sin(a)],v=[Math.sin(a),-Math.cos(a)],c=W(bd.core),w=h>20?7.3:5.8,d=5.8;
  scene.orientedBox([c[0],(H+2.7)/2,c[1]],w,H+2.7,d,u,v,C.charcoal,4,id);
  scene.orientedBox([c[0]-u[0]*(w/2+1.05),H/2,c[1]-u[1]*(w/2+1.05)],2.1,H,4.7,u,v,C.wallDark,4,id);
  for(let k=0;k<3;k++){let x=(k-1)*.56;scene.orientedBox([c[0]+u[0]*x+v[0]*(d/2+.08),(H+2.5)/2,c[1]+u[1]*x+v[1]*(d/2+.08)],.20,H+2.5,.23,u,v,C.blue,4,id);}
  // No invented aperture pattern on the lift core. Stair louvres remain non-glazed service details.
  let stair=[c[0]+u[0]*(w/2+1.25),c[1]+u[1]*(w/2+1.25)];scene.orientedBox([stair[0],H/2,stair[1]],2.6,H,5.2,u,v,C.white,4,id);
  for(let f=2;f<=h;f++){scene.orientedBox([stair[0]+v[0]*2.64,F(f)+1.65,stair[1]+v[1]*2.64],1.65,.95,.07,u,v,'#5c655c',4,id,2);}
  for(let k=0;k<(h>20?4:3);k++){let x=(k-(h>20?1.5:1))*1.8;scene.cylinder([c[0]+u[0]*x,H+3.4,c[1]+u[1]*x],.72,1.5,C.white,7,id);}
  let secondary=W(bd.secondary),hs=h>20?33:h;scene.orientedBox([secondary[0],top(hs)/2,secondary[1]],2.25,top(hs),3.8,u,v,C.trim,4,id);for(let f=2;f<=hs;f++)scene.orientedBox([secondary[0]+v[0]*1.95,F(f)+1.65,secondary[1]+v[1]*1.95],1.3,.85,.09,u,v,'#59645d',4,id,2);
  const heights={ '57A':[33,44,44,44],'57D':[44,44,33],'58C':[44,44,33,33] };
  for(let j=1;j<bd.spine.length;j++)corridorSegment(W(bd.spine[j-1]),W(bd.spine[j]),(heights[name]||[])[j-1]||h,id);
  for(let pair of D.pairs.filter(p=>p.block===name)){let {c,v,bounds}=pair._world,back=[c[0]+v[0]*bounds.minV,c[1]+v[1]*bounds.minV];corridorSegment(W(pair.anchor),back,pair.storeys,id,2.0);}
  scene.labels.push({kind:'block',text:name,position:[c[0],H+6.8,c[1]],block:id});
 }
 function site(){
  let boundary=D.boundary.map(W);U.GrassTrim.render(scene,'banksSlab',-3.0,-.08,'#9b9980',0);U.GrassTrim.render(scene,'banksSlab',-.08,0,D.groundFinish.banksColor,0,D.groundFinish.banksMaterial);
  // Pale context board and canal, with pedestrian / cycle ribbons following the drawing.
  // Reference the trough floor, not the former flat canal water plane.
  // The top face (not merely the box centre) has 0.75 m clear below the bed.
  const baseThickness=.8,baseTop=U.Canal.profile.baseY-.75;
  scene.box([0,baseTop-baseThickness/2,4],[400,baseThickness,350],'#d9d8ca',0,0);
  // Screenshot-driven green infill belongs beneath the rebuilt canal bank.
  U.GrassTrim.render(scene,'banksInfill',.024,.024,D.groundFinish.banksColor,0,D.groundFinish.banksMaterial);
  U.Canal.add(scene,'banks');

  // The former spur from Commonwealth Avenue West to Block 57A is simplified
  // into a pedestrian connection; the carriageway now begins deeper within the site.
  const internalApproach=smoothPath([[61,363],[47,405],[188,522],[345,600]].map(W),16);
  const internalMain=dropoff57.spine;
  scene.strip(internalApproach,2.65,.05,.08,C.path,9);
  scene.strip(internalMain,7.2,.035,.10,C.road,9,0,6);dashedPath(internalMain,.16,.12,.018,'#eae7d8',5.0,2.0,9);
  drawDropoff57();
  // Shared highway, median viaduct and green buffer. Neighbouring sections
  // are generated on the same alignment by the optional context layer.
  U.Frontage.add(scene,'banks');
  U.RoadSpine.add(scene,'banks');
  for(let [idx,path] of D.paths.entries()){
   let pts=path.map(W);scene.strip(pts,2.5,.05,.08,C.path,9);
   if(idx%3!==0)for(const run of U.RoadSpine.canopyRuns(idx,pts)){scene.strip(run,2.3,3.1,.20,'#c4ba9f',9);for(let j=1;j<run.length;j++){let a=run[j-1],b=run[j],l=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let k=0;k<=Math.ceil(l/7);k++){let t=k/Math.ceil(l/7);let p=mix(a,b,t);scene.box([p[0],1.58,p[1]],[.20,3.16,.20],C.white,9)}}}
  }
  // Source plan appears only on request. It occupies the same calibrated x/z coordinate system.
  const mapPoly=[[0,0],[1280,0],[1280,1176],[0,1176]],vv=mapPoly.map(p=>P(p,.23));scene.triangle(vv[0],vv[1],vv[2],[0,1,0],'#ffffff',12,0,7,[[0,1],[1,1],[1,0]]);scene.triangle(vv[0],vv[2],vv[3],[0,1,0],'#ffffff',12,0,7,[[0,1],[1,0],[0,0]]);
  // Block 56 MSCP: five parking decks and an accessible landscaped roof.
  let cp=D.carpark.map(W),ch=15.6;scene.polygon(cp,0,ch,'#646961',13);for(let floor=0;floor<=5;floor++){let yy=.3+floor*3.06;slab(cp,yy,0,C.trim,.22,13);for(let j=0;j<cp.length;j++){let a=cp[j],b=cp[(j+1)%cp.length],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz),u=[dx/l,dz/l],v=[-u[1],u[0]];scene.orientedBox([(a[0]+b[0])/2,yy+.75,(a[1]+b[1])/2],l,.85,.15,u,v,'#a5a595',13);if(floor===0)for(let k=0;k<=Math.ceil(l/4);k++){let t=k/Math.ceil(l/4);scene.box([a[0]+dx*t,ch/2,a[1]+dz*t],[.25,ch,.25],C.trim,13)}}}
  scene.polygon(cp,ch+.23,ch+.28,'#94a369',13,0,4);outlineRail(cp,ch+.28,0,13);
  let longPath=[[455,775],[792,951]].map(W);scene.strip(longPath,3.1,ch+.29,.10,C.path,13);
  for(let i=0;i<16;i++){let t=(i+.5)/16,a=mix(cp[0],cp[1],t),b=mix(cp[3],cp[2],t),point=mix(a,b,.26+(i%2)*.48);tree(point[0],point[1],ch+.3,3.2+random()*1.3)}
  let airwell=[[465,793],[761,947]].map(W);scene.strip(airwell,2.9,ch+.33,.09,'#5f6e5a',13);scene.strip(airwell,2.45,ch+.44,.04,'#454d45',13);
  for(let [pos,dim,label] of [[[333,673],[19,4.1,12],'59 · Bin centre'],[[310,733],[21,4.2,7],'60 · Substation']]){let q=P(pos,dim[1]/2);scene.box(q,dim,'#bab9a7',10,0,0,.54);scene.box([q[0],dim[1]+.12,q[2]],[dim[0]+.4,.25,dim[2]+.4],C.white,10,0,0,.54)}
 }
 function amenities(){for(let amenity of D.amenities){let p=W(amenity.pos),x=p[0],z=p[1];
  if(amenity.kind==='pavilion'||amenity.kind==='dropoff'){
   const planScale=amenity.name===dropoff57.config.canopyName?dropoff57.config.planScale:1;
   let r=(amenity.kind==='dropoff'?6.4:7.0)*planScale,shape=[];for(let i=0;i<7;i++){let a=i*Math.PI*2/7;shape.push([x+Math.cos(a)*r,z+Math.sin(a)*r*.75])}scene.polygon(shape,.02,.16,'#bcbaa5',10);for(let i=0;i<7;i++){let a=i*Math.PI*2/7;scene.box([x+Math.cos(a)*r*.82,1.8,z+Math.sin(a)*r*.6],[.25*planScale,3.6,.25*planScale],C.white,10)}scene.polygon(shape,3.7,3.95,'#a68e68',10);scene.box([x,.45,z],[3*planScale,.8,planScale],C.trim,10);
  }else if(amenity.kind==='court'){
   scene.box([x,.13,z],[10,.16,15],'#babca6',10);for(let s of [-1,1]){scene.box([x+s*4.55,.23,z],[.09,.025,14.1],'#e9e6d6',10);scene.box([x,.23,z+s*7.05],[9.1,.025,.09],'#e9e6d6',10)}let ring=[];for(let i=0;i<=30;i++)ring.push([x+Math.cos(i/30*Math.PI*2)*1.8,z+Math.sin(i/30*Math.PI*2)*1.8]);scene.strip(ring,.08,.23,.02,'#e9e6d6',10);
  }else if(amenity.kind==='play'){
   let pad=[];for(let i=0;i<18;i++){let a=i/18*6.283,r=6.5+1.8*Math.sin(a*3);pad.push([x+Math.cos(a)*r,z+Math.sin(a)*r*.65])}scene.polygon(pad,.06,.14,'#b6aaab',10);for(let k=0;k<3;k++){let px=x+(k-1)*2.4,pz=z+(k%2)*1.5;scene.box([px,1.0,pz],[1.65,.15,1.65],'#b7a77f',10);for(let s of [-1,1])scene.box([px+s*.65,1.2,pz],[.10,2.3,.10],'#586765',10);scene.box([px,2.36,pz],[1.9,.14,1.9],'#a0b5a8',10)}scene.box([x+3,.5,z+1.4],[3,.16,.9],'#a78074',10,0,0,.4);
  }else{
   scene.cylinder([x,.11,z],5.6,.14,'#c3c0aa',10);for(let k=0;k<5;k++){let a=k*1.2,px=x+Math.cos(a)*3,pz=z+Math.sin(a)*3;scene.box([px,1.1,pz],[.09,2.2,.09],'#697368',10);scene.box([px+.65,2.1,pz],[1.4,.09,.09],'#697368',10);scene.box([px+1.3,1.1,pz],[.09,2.2,.09],'#697368',10);}}
 }}
 // Retain the earlier planting sampling mask below to avoid resampling trees
 // throughout Banks. The additional live spur-clearance test is in tree();
 // the previous approach listed here is NOT rendered.
 function landscaping(){let boundary=D.boundary.map(W),polys=D.pairs.map(p=>p._world.poly),paths=D.paths.map(p=>p.map(W)),cp=D.carpark.map(W),placements=[];
  const internalApproach=smoothPath([[61,363],[47,405],[188,522],[345,600]].map(W),16),internalMain=smoothPath([[345,600],[435,659],[641,764],[891,910],[944,934]].map(W),18),roundaboutLink=smoothPath([[435,659],[560,725],[692,673],[734,650],[788,608]].map(W),16),road=[internalMain,roundaboutLink],auxPaths=[internalApproach];
  const roundaboutCenter=W([788,608]),roundaboutRx=19.8,roundaboutRz=14.8;
  function allowed(x,z){let p=[x,z];if(U.Frontage.isPaved(p,3.4)||!inside(p,boundary)||inside(p,cp))return false;if(polys.some(poly=>inside(p,poly)||edgeDistance(p,poly)<3.4))return false;if(paths.some(path=>path.slice(1).some((b,j)=>distanceSegment(p,path[j],b)<2.3))||auxPaths.some(path=>path.slice(1).some((b,j)=>distanceSegment(p,path[j],b)<2.3)))return false;if(road.some(path=>path.slice(1).some((b,j)=>distanceSegment(p,path[j],b)<5.2)))return false;if((((x-roundaboutCenter[0])/roundaboutRx)**2+((z-roundaboutCenter[1])/roundaboutRz)**2)<1.08)return false;if(D.amenities.some(a=>{let q=W(a.pos);return Math.hypot(q[0]-x,q[1]-z)<8.5}))return false;if(placements.some(q=>Math.hypot(q[0]-x,q[1]-z)<4.8))return false;return true;}
  for(let i=0;i<boundary.length;i++){let a=boundary[i],b=boundary[(i+1)%boundary.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let d=2;d<l;d+=5.8){let q=mix(a,b,d/l),cen=[0,0],dir=U.V.norm([cen[0]-q[0],0,cen[1]-q[1]]),x=q[0]+dir[0]*3,z=q[1]+dir[2]*3;if(allowed(x,z)){tree(x,z,0,6.1+random()*3.3);placements.push([x,z]);}}}
  for(let i=0;i<2600&&placements.length<285;i++){let x=-165+random()*327,z=-133+random()*268;if(allowed(x,z)){tree(x,z,0,5.2+random()*3.9);placements.push([x,z]);}}
  // Lower planting masses follow the corrected canal edge near 58A / Vista,
  // preserving a greener strip where the canal frontage steps southward.
  const bankPlanting=smoothPath([[58,73],[148,89],[270,119],[392,154],[520,193],[652,236],[772,278],[890,322],[1010,366],[1140,412],[1233,447]].map(W),10);
  for(let i=1;i<bankPlanting.length;i++){
   let a=bankPlanting[i-1],b=bankPlanting[i],len=Math.hypot(b[0]-a[0],b[1]-a[1]),steps=Math.max(1,Math.ceil(len/7.0));
   for(let k=0;k<steps;k++){
    let t=(k+.5)/steps,q=mix(a,b,t),z=q[1]+1.2+random()*4.4;
    const radius=2.3+random()*2.1,p=[q[0],z],water=D.canal.map(W),pcn=D.parkConnector.map(W);
    if(!U.GrassTrim.removed(p,'banks')&&!U.RoadSpine.plantExcluded(p,radius*.65)&&!U.Canal.plantExcluded(p,radius*.65)&&!polys.some(poly=>inside(p,poly))&&!inside(p,water)&&!pcn.slice(1).some((b,j)=>distanceSegment(p,pcn[j],b)<4.6))scene.sphere([q[0],.85,z],[radius,1.8,2.6],C.tree[(i+k)%5]);
   }
  }
 }
 function skyGardens(){
  const g=D.skyGarden;if(!g)return;
  const deckY=F(g.level)+g.deckOffset,bottom=deckY-g.slabThickness;
  if(Math.abs(deckY-g.deckTop)>.001)throw new Error('Regenerate sky-garden data after changing vertical assumptions.');
  const tri=(pts,normal,color,cat,block,y)=>scene.triangle(...pts.map(p=>[p[0],y,p[1]]),normal,color,cat,block,0,undefined,deckY);
  function deck(mesh,cat,block){
   for(const t of mesh.triangles){tri(t,[0,1,0],C.deck,cat,block,deckY);tri([...t].reverse(),[0,-1,0],C.trim,cat,block,bottom);}
   for(const [a,b] of mesh.edges){let dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);if(len<.001)continue;
    const n=[dz/len,0,-dx/len],p=[a[0],bottom,a[1]],q=[b[0],bottom,b[1]],r=[b[0],deckY,b[1]],v=[a[0],deckY,a[1]];
    scene.triangle(p,q,r,n,C.trim,cat,block,0,undefined,deckY);scene.triangle(p,r,v,n,C.trim,cat,block,0,undefined,deckY);
   }
  }
  function path(mesh,cat,block){for(const t of mesh.triangles)tri(t,[0,1,0],'#d0c3a6',cat,block,deckY+.012);}
  for(const route of g.circulation){deck(route.deck,6,route.blockId);path(route.pathSurface,6,route.blockId);}
  for(const link of g.bridges){
   deck(link.deck,14,0);path(link.pathSurface,14,0);
   // Two slim edge girders below the open walkway: no invented columns to the ground.
   const a=link.centerline[0],b=link.centerline[link.centerline.length-1],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),u=[dx/len,dz/len],v=[-u[1],u[0]];
   for(const side of [-1,1])scene.orientedBox([(a[0]+b[0])/2+v[0]*side*(link.width/2-.12),bottom+.08,(a[1]+b[1])/2+v[1]*side*(link.width/2-.12)],len,.26,.18,u,v,C.charcoal,14,0,0,deckY);
  }
  for(const edge of g.rails){
   const before=scene.instances.box.length;rail(edge.a,edge.b,deckY,edge.block,edge.category,C.trim);
   for(let i=before;i<scene.instances.box.length;i+=19)scene.instances.box[i+18]=deckY;
  }
  scene.skyGardenAudit={...g.audit,level:g.level,deckTop:deckY,bridges:g.bridges.map(b=>({id:b.id,blocks:b.blocks,landings:b.landings,centerline:b.centerline,width:b.width,clearSpanLength:b.clearSpanLength})),scope:g.basis};
  scene.stats.skyBridges=g.bridges.length;scene.stats.connectedSkyGardenBlocks=g.blocks.length;
 }
 function build(){site();for(let pair of D.pairs)buildWing(pair);for(let [name,bd]of Object.entries(D.blocks))buildCore(name,bd);amenities();landscaping();skyGardens();
  scene.stats.fullHeightWindows=scene.windowAudit.filter(w=>w.kind==='W1').length;scene.stats.halfHeightWindows=scene.windowAudit.filter(w=>w.kind==='halfHeight').length;scene.stats.standardSideWindows=scene.windowAudit.filter(w=>w.kind==='standard').length;scene.stats.corridorWindows=scene.windowAudit.filter(w=>w.outwardDot<-.2).length;
  U.model={scene,data:D,W,P,F,top,inside,colors:C};return U.model;}
 U.buildModel=build;
})(window.UPB,window.UPB_DATA);
