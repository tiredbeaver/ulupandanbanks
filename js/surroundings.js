/* Non-interactive neighbouring massing, separate from the Banks model.
 * Source: supplied five-page surrounding-projects PDF. Floor counts / coloured
 * footprints are traced; registration, repeated façade vocabulary and planting
 * are illustrative. Block IDs >= 100 are context, never selectable Banks flats.
 */
'use strict';
(function(U){
 const C={wall:'#8d806b',dark:'#675f50',core:'#3c3c37',trim:'#d8d0bc',white:'#e8e5da',glass:'#344246',grass:'#8c9761',path:'#b7ad95',road:'#c3c4bd',roof:'#ad9774'};
 U.addSurroundings=function(model,data){
  if(model.context)return model.context;
  const sc=new U.Scene(),F=model.F,top=model.top,dot=(a,b)=>a[0]*b[0]+a[1]*b[1],
        TOPO=U.Topography||{blockY:0,roadDelta:0},BLOCK_Y=TOPO.blockY||0,ROAD_Y=TOPO.roadDelta||0;
  let seed=428791,treeCount=0;
  const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const T=(project,p)=>{const t=project.transform,a=(t.rotation||0)*Math.PI/180,s=t.metresPerPixel;return [t.offset[0]+s*(p[0]*Math.cos(a)-p[1]*Math.sin(a)),t.offset[1]+s*(p[0]*Math.sin(a)+p[1]*Math.cos(a))];};
  const P=(project,points)=>points.map(p=>T(project,p));
  function dist(p,a,b){let x=b[0]-a[0],z=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*x+(p[1]-a[1])*z)/(x*x+z*z||1)));return Math.hypot(p[0]-a[0]-t*x,p[1]-a[1]-t*z);}
  const edgeDistance=(p,poly)=>Math.min(...poly.map((a,i)=>dist(p,a,poly[(i+1)%poly.length])));
  function tree(x,z,y,h,id,forest=false){
   const marks=Object.fromEntries(Object.entries(sc.instances).map(([k,a])=>[k,a.length]));const trimmed=id===data.park.id&&y<.2&&U.GrassTrim.removed([x,z],'retainedPark'),blocked=y<.2&&(U.Canal.plantExcluded([x,z],h*.46)||U.RoadSpine.plantExcluded([x,z],h*.46)||trimmed);if(trimmed)U.GrassTrim.recordTree(sc,[x,z],h,id,'retainedPark');
   const colors=forest?['#526940','#60774b','#6b8051','#557045']:['#6c7c43','#7f8a48','#839552'];let col=colors[Math.floor(rand()*colors.length)];
   sc.cylinder([x,y+h*.29,z],h*.025,h*.58,'#70624b',8,id);
   for(let k=0;k<3;k++){let a=k*2.094+rand(),d=k?h*.17:0;sc.sphere([x+Math.cos(a)*d,y+h*(.70+rand()*.08),z+Math.sin(a)*d],[h*.64,h*.55,h*.64],col,8,id);}if(blocked){for(const [k,n] of Object.entries(marks))sc.instances[k].length=n;}else treeCount++;
  }
  function rail(poly,y,id){
   for(let i=0;i<poly.length;i++){let a=poly[i],b=poly[(i+1)%poly.length],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);if(l<.4)continue;
    let u=[dx/l,dz/l],v=[-u[1],u[0]],m=[(a[0]+b[0])/2,(a[1]+b[1])/2];
    sc.orientedBox([m[0],y+.78,m[1]],l,.065,.065,u,v,C.trim,6,id);
    for(let k=0;k<=Math.ceil(l/2);k++){let f=k/Math.ceil(l/2);sc.box([a[0]+dx*f,y+.4,a[1]+dz*f],[.055,.8,.055],C.trim,6,id);}
   }
  }
  function deck(poly,y,id){sc.polygon(poly,y,y+.22,C.core,6,id);rail(poly,y+.22,id);for(let i=0;i<poly.length;i+=6){let p=poly[i];sc.box([p[0],y+1.6,p[1]],[.25,3.0,.25],C.trim,6,id);}}
  function path(points,width,id,y=.07,col=C.path,cat=9){sc.strip(points,width,y,.09,col,cat,id);}
  function road(points,width,id,y=.02,edge=C.trim,surface=C.road){path(points,width+.6,id,y,edge,9);path(points,width,id,y+.11,surface,9);}
  function ellipse(project,cx,cz,rx,rz,segments=32){const pts=[];for(let i=0;i<segments;i++){let a=i/segments*Math.PI*2;pts.push(T(project,[cx+Math.cos(a)*rx,cz+Math.sin(a)*rz]));}return pts;}
  function elevatedBridge(a,b,width,deckTop,id){
   const l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.1)return;
   const u=[(b[0]-a[0])/l,(b[1]-a[1])/l],v=[-u[1],u[0]],m=[(a[0]+b[0])/2,(a[1]+b[1])/2];
   sc.orientedBox([m[0],deckTop-.09,m[1]],l,.18,width,u,v,C.trim,17,id);
   for(const side of [-1,1]){
    const x=m[0]+v[0]*side*(width/2-.07),z=m[1]+v[1]*side*(width/2-.07);
    sc.orientedBox([x,deckTop+.62,z],l,1.05,.10,u,v,C.white,17,id);
    sc.orientedBox([x,deckTop-.30,z],l,.44,.18,u,v,C.trim,17,id);
   }
   // The station concourse and podium anchor either end. A schematic verge pier
   // is outside the carriageway and the red/grey active-mobility paths.
   const Fg=U.Frontage,at=Fg.st(a)[1],bt=Fg.st(b)[1],vergeT=Fg.nearEdge-1.1,q=(vergeT-at)/(bt-at);
   if(q>0&&q<1){const p=[a[0]+q*(b[0]-a[0]),a[1]+q*(b[1]-a[1])];sc.orientedBox([p[0],(deckTop-.18)/2,p[1]],.55,deckTop-.18,.55,u,v,C.trim,17,id);}
  }
  function steppedBridge(a,b,width,topDeck,bottomDeck,id,steps=6){
   const l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.1)return;
   const u=[(b[0]-a[0])/l,(b[1]-a[1])/l],v=[-u[1],u[0]],stairLen=Math.min(6.6,l*.45),flatLen=Math.max(0,l-stairLen);
   const topEnd=[a[0]+u[0]*flatLen,a[1]+u[1]*flatLen];
   if(flatLen>.3)elevatedBridge(a,topEnd,width,topDeck,id);
   const run=Math.max(.6,stairLen/steps),rise=(topDeck-bottomDeck)/steps;
   for(let i=0;i<steps;i++){
    const s0=flatLen+i*run,s1=Math.min(flatLen+(i+1)*run,l),mid=(s0+s1)/2,deck=topDeck-(i+.5)*rise;
    const m=[a[0]+u[0]*mid,a[1]+u[1]*mid];
    sc.orientedBox([m[0],deck-.09,m[1]],Math.max(.35,s1-s0),.18,width,u,v,C.trim,17,id);
    for(const side of [-1,1]){
      const x=m[0]+v[0]*side*(width/2-.07),z=m[1]+v[1]*side*(width/2-.07);
      sc.orientedBox([x,deck+.45,z],Math.max(.35,s1-s0),.78,.10,u,v,C.white,17,id);
      sc.orientedBox([x,deck-.28,z],Math.max(.35,s1-s0),.40,.18,u,v,C.trim,17,id);
    }
   }
  }
  function addVistaDropoff(project,id){
   const island=ellipse(project,816,576,18,10,28),ring=ellipse(project,816,576,31,19,40);
   sc.polygon(ring,.02,.12,C.trim,9,id);sc.polygon(ring,.13,.24,C.road,9,id,6);sc.polygon(island,.14,.22,'#bbb79f',10,id);sc.polygon(island,.22,.28,C.grass,0,id,4);
   road(P(project,[[768,590],[782,582],[796,577],[807,575]]),7.0,id);road(P(project,[[828,575],[840,579],[848,587],[850,596]]),7.0,id);
   path(P(project,[[802,571],[829,571]]),1.8,id,.242,'#ece7d5',9);
   const t=T(project,[816,576]);tree(t[0],t[1],.28,4.1,id);
  }
  function addDoverStation(project,id){
   const st=project.station;if(!st)return;const Fg=U.Frontage,conf=Fg.config,median=conf.medianOffset,deckY=conf.viaduct.deckBottom+conf.viaduct.deckThickness+.02+ROAD_Y,len=st.range[1]-st.range[0],mid=(st.range[0]+st.range[1])/2,pu=conf.axis,pn=conf.outward,platformW=st.platformWidth||3.4,platformOffset=st.platformOffset||5.5,roofW=st.roofWidth||21.5;
   function rect(s0,s1,t0,t1,y0,y1,col,cat=17){sc.polygon([Fg.point(s0,t0),Fg.point(s1,t0),Fg.point(s1,t1),Fg.point(s0,t1)],y0,y1,col,cat,id);}
   rect(st.range[0],st.range[1],median-platformOffset-platformW,median-platformOffset,deckY+.02,deckY+.22,'#d7d8d1');
   rect(st.range[0],st.range[1],median+platformOffset,median+platformOffset+platformW,deckY+.02,deckY+.22,'#d7d8d1');
   rect(st.range[0]-2.5,st.range[1]+2.5,median-platformOffset-platformW-.18,median-platformOffset-platformW+.18,deckY+.22,deckY+1.4,'#b7bab2');
   rect(st.range[0]-2.5,st.range[1]+2.5,median+platformOffset+platformW-.18,median+platformOffset+platformW+.18,deckY+.22,deckY+1.4,'#b7bab2');
   const p=Fg.point(mid,median);sc.orientedBox([p[0],deckY-1.95,p[1]],len*.34,4.1,(platformOffset+platformW+1.2)*2,pu,pn,'#e1e0d7',17,id);
   const roofSlices=[[0.0,roofW],[0.55,roofW*.98],[1.1,roofW*.92],[1.65,roofW*.82],[2.2,roofW*.68],[2.75,roofW*.50]];
   for(const [dy,w] of roofSlices)sc.orientedBox([p[0],deckY+4.2+dy,p[1]],len+11,.18,w,pu,pn,'#cbcbc4',17,id);
   for(const end of [st.range[0],st.range[1]]){let ep=Fg.point(end,median);sc.orientedBox([ep[0],deckY+3.8,ep[1]],7.2,.18,roofW*.64,pu,pn,'#cbcbc4',17,id);}
   for(let s=st.range[0]+6;s<st.range[1]-5;s+=9){for(const side of [-1,1]){let col=Fg.point(s,median+side*(platformOffset+platformW+.45));sc.orientedBox([col[0],deckY+2.0,col[1]],.22,4.0,.22,pu,pn,C.white,17,id);let up=Fg.point(s,median+side*(platformOffset+platformW+3.1));sc.orientedBox([(col[0]+up[0])/2,deckY+3.45,(col[1]+up[1])/2],.22,2.0,2.8,pu,pn,C.white,17,id);}}
   // Station midpoint and plaza midpoint share one longitudinal rail coordinate.
   // Begin just inside the concourse face, and land flush with the unchanged plaza.
   const bridgeStart=Fg.point(mid,median-platformOffset-platformW-1.2+.1),bridgeEnd=T(project,st.bridgeTarget),bridgeDeckTop=(st.bridgeDeckTop||7.55)+ROAD_Y,plazaDeckTop=(st.bridgeDeckTop||7.55);
   steppedBridge(bridgeStart,bridgeEnd,st.bridgeWidth||3.6,bridgeDeckTop,plazaDeckTop,id,6);
   sc.orientedBox([bridgeEnd[0],plazaDeckTop-.10,bridgeEnd[1]],4.6,.20,4.0,pu,pn,C.trim,17,id);
   const lbl=Fg.point(mid,median);sc.labels.push({kind:'context',text:st.name,position:[lbl[0],deckY+7.2,lbl[1]],block:id});
   sc.stationAudit=sc.stationAudit||[];
   sc.stationAudit.push({name:st.name,layerId:id,range:[...st.range],midpoint:lbl,plazaMidpoint:bridgeEnd,midpointStation:mid,plazaStation:Fg.st(bridgeEnd)[0],bridgeStart,bridgeEnd,bridgeDeckTop,plazaDeckTop,stationLength:len,platformConfiguration:'side platforms',alignment:st.alignment});
  }
  function addHmc(){
   const h=data.hmc;if(!h)return;
   const id=h.layerId,b=h.block,y0=b.baseY,y1=y0+b.height,u=b.axis,v=b.normal,poly=b.footprint;
   // The parcel is already clipped outside the accepted canal/slope/road meshes.
   for(const t of h.ground.triangles)sc.triangle(...t.map(p=>[p[0],h.groundY,p[1]]),[0,1,0],h.groundColor,0,id,h.groundMaterial);
   for(const part of h.ground.parts)for(const ring of [part.outer,...part.holes])for(let i=0;i<ring.length;i++){
    const a=ring[i],q=ring[(i+1)%ring.length],dx=q[0]-a[0],dz=q[1]-a[1],len=Math.hypot(dx,dz);if(len<1e-6)continue;
    const n=[dz/len,0,-dx/len],A=[a[0],-3.7,a[1]],B=[q[0],-3.7,q[1]],Q=[q[0],h.groundY,q[1]],R=[a[0],h.groundY,a[1]];
    sc.triangle(A,B,Q,n,'#9b9980',0,id);sc.triangle(A,Q,R,n,'#9b9980',0,id);
   }
   for(const t of h.walk.triangles)sc.triangle(...t.map(p=>[p[0],h.walkY,p[1]]),[0,1,0],h.walkColor,9,id,3);
   const treesBefore=treeCount;
   for(const p of h.plants)tree(p.position[0],p.position[1],h.groundY,p.height,id);
   // Six translucent faces: no apartment layout, openings or residential picking bounds.
   const bottom=poly.map(p=>[p[0],y0,p[1]]),topFace=poly.map(p=>[p[0],y1,p[1]]);
   const face=(a,b,c,d,n)=>{
    sc.triangle(a,b,c,n,h.block.color,h.category,id,h.block.material,undefined,h.block.opacity);
    sc.triangle(a,c,d,n,h.block.color,h.category,id,h.block.material,undefined,h.block.opacity);
   };
   face(...topFace,[0,1,0]);face(bottom[3],bottom[2],bottom[1],bottom[0],[0,-1,0]);
   for(let i=0;i<4;i++){
    const j=(i+1)%4,a=poly[i],q=poly[j],dx=q[0]-a[0],dz=q[1]-a[1],len=Math.hypot(dx,dz),t=[dx/len,dz/len],n=[dz/len,-dx/len];
    face(bottom[i],bottom[j],topFace[j],topFace[i],[n[0],0,n[1]]);
    // Light outlines communicate the cuboid and five storeys without adding windows.
    for(const yy of [y0,y1])sc.orientedBox([(a[0]+q[0])/2,yy,(a[1]+q[1])/2],len,.10,.10,t,n,'#f7f7ef',h.category,id);
    for(const yy of b.floorHeights.slice(0,-1))sc.orientedBox([(a[0]+q[0])/2,y0+yy,(a[1]+q[1])/2],len,.045,.045,t,n,'#eeeee7',h.category,id);
    sc.box([a[0],(y0+y1)/2,a[1]],[.10,b.height,.10],'#f7f7ef',h.category,id);
   }
   sc.labels.push({kind:'context',text:h.label,position:[b.center[0],y1+4.5,b.center[1]],block:id});
   sc.hmcAudit={version:h.version,layerId:id,label:h.label,storeys:b.storeys,height:b.height,footprint:poly,groundArea:h.ground.area,opacity:b.opacity,material:b.material,treeCount:treeCount-treesBefore,interactive:false,...h.audit};
  }
  const audit={blocks:[],wings:[],carparks:[],trees:[],projectTransforms:data.projects.map(p=>({name:p.name,...p.transform})),note:data.note};
  const projects=[];
  for(const project of data.projects){
   const id=project.layerId,boundary=P(project,project.boundary),footprints=[];
   sc.polygon(boundary,-3.0,-.055,'#9b9980',0,id);sc.polygon(boundary,-.055,.012,C.grass,0,id,4);
   let roadPaths=project.roads.map(p=>P(project,p)),walks=project.paths.map(p=>P(project,p)),extraRoads=[];
   if(project.key==='vista'){
    if(roadPaths[2])walks.push(roadPaths[2]);
    if(roadPaths[3])walks.push(roadPaths[3]);
    roadPaths=roadPaths.length? [roadPaths[0]]:roadPaths;
   }
   if(project.key==='glades'&&roadPaths.length>3)roadPaths=roadPaths.slice(0,3);
   for(const line of roadPaths)road(line,7.4,id);
   for(const line of walks)path(line,2.5,id,.12,C.path);
   if(project.key==='vista'){addVistaDropoff(project,id);addDoverStation(project,id);}

   // Highway, median and active-mobility paths are one alignment, split only
   // by visibility layer. This replaces the former overlapping road fragments.
   const frontSegment=U.Frontage.config.segments.find(s=>s.key===project.key);
   const mainRoad=[U.Frontage.point(frontSegment.s0,U.Frontage.config.medianOffset),U.Frontage.point(frontSegment.s1,U.Frontage.config.medianOffset)];
   U.Frontage.add(sc,project.key);
   if(project.key==='vista')U.RoadSpine.add(sc,'vista');
   if(project.key==='glades')U.BoundaryRoutes.add(sc,id);
   if(project.eastRoad&&project.key!=='glades'){const er=P(project,project.eastRoad);road(er,13.4,id,-.05,'#bcc0bb','#a9ada7');extraRoads.push(er);}
   for(const block of project.blocks){
    const b=block.id,H=top(Math.max(...block.levels)),c=T(project,block.core),a=block.coreAngle*Math.PI/180,u=[Math.cos(a),Math.sin(a)],v=[Math.sin(a),-Math.cos(a)],width=6.2;
    const wings=project.wings.filter(w=>w.block===block.name);
    for(const w of wings){
     const poly=P(project,w.outline),center=T(project,w.center),height=top(w.storeys),start=F(w.firstResidential),an=w.angle*Math.PI/180,axis=[Math.cos(an),Math.sin(an)],out=w.outward;
     footprints.push(poly);const projection=poly.map(q=>dot([q[0]-center[0],q[1]-center[1]],axis)),minU=Math.min(...projection),maxU=Math.max(...projection);
     const isTerrace=f=>[18,35].includes(f),valid=f=>f>=w.firstResidential&&f<=w.storeys&&!isTerrace(f);
     let ranges=[];for(let f=w.firstResidential;f<=w.storeys;){if(isTerrace(f)){f++;continue;}let end=f;while(end+1<=w.storeys&&!isTerrace(end+1))end++;ranges.push([f,end]);f=end+1;}
     const vertical=(project.wings.indexOf(w)%3===0);
     for(const [lo,hi] of ranges)sc.polygon(poly,F(lo),top(hi),vertical?C.dark:C.wall,1,b);
     for(let j=0;j<poly.length;j+=5)sc.box([poly[j][0],start/2,poly[j][1]],[.5,start,.5],C.trim,1,b);
     sc.polygon(poly,start-.22,start,C.trim,1,b);
     for(const f of [18,35])if(f<=w.storeys)deck(poly,F(f),b);
     const signed=poly.reduce((sum,p,i)=>{let q=poly[(i+1)%poly.length];return sum+p[0]*q[1]-q[0]*p[1];},0)>0?1:-1;
     let edges=[];
     for(let i=0;i<poly.length;i++){
      let p=poly[i],q=poly[(i+1)%poly.length],l=Math.hypot(q[0]-p[0],q[1]-p[1]);if(l<.28)continue;
      let e=[(q[0]-p[0])/l,(q[1]-p[1])/l],n=[signed*e[1],-signed*e[0]],mid=[(p[0]+q[0])/2,(p[1]+q[1])/2];
      for(let f=w.firstResidential;f<=w.storeys;f++)if(valid(f))sc.orientedBox([mid[0]+n[0]*.04,F(f)+.14,mid[1]+n[1]*.04],l,.055,.055,e,n,C.dark,1,b);
      if(dot(n,out)>.75)edges.push({p,q,l,e,n});
     }
     // Simplified outward window banks only. Neither side gables nor corridor faces receive glazing.
     const count=w.rooms.reduce((n,r)=>n+r,0),gap=(maxU-minU)/count;
     for(let k=0;k<count;k++){
      const tx=minU+(k+.5)*gap;let chosen=null;
      for(const e of edges){let ap=dot([e.p[0]-center[0],e.p[1]-center[1]],axis),bp=dot([e.q[0]-center[0],e.q[1]-center[1]],axis),t=(tx-ap)/(bp-ap||1e-7);if(t<0||t>1)continue;
       let q=[e.p[0]+t*(e.q[0]-e.p[0]),e.p[1]+t*(e.q[1]-e.p[1])],depth=dot([q[0]-center[0],q[1]-center[1]],out),width=Math.min(gap*.74,e.l*.85,2.85);if(width<.42)continue;
       if(!chosen||depth>chosen.depth)chosen={...e,q,depth,width};
      }
      if(!chosen)continue;const e=chosen,n=e.n,ww=e.width;
      for(let f=w.firstResidential;f<=w.storeys;f++){
       if(!valid(f))continue;
       // Ground-level omissions in the distribution diagrams remain windowless.
       const partition=Math.min(w.units.length-1,Math.floor(k/count*w.units.length));if(!w.residentialLevels[w.units[partition]].includes(f))continue;
       const y=F(f);sc.orientedBox([e.q[0]+n[0]*.045,y+1.5,e.q[1]+n[1]*.045],ww,2.4,.065,e.e,n,C.glass,2,b,1);
       sc.orientedBox([e.q[0]+n[0]*.12,y+.30,e.q[1]+n[1]*.12],ww+.13,.09,.16,e.e,n,C.trim,3,b);
       sc.orientedBox([e.q[0]+n[0]*.12,y+2.79,e.q[1]+n[1]*.12],ww+.13,.12,.16,e.e,n,C.trim,3,b);
      }
      for(const side of [-1,1])for(const [lo,hi] of ranges){let y0=F(lo),y1=top(hi);sc.orientedBox([e.q[0]+e.e[0]*side*(ww/2+.08)+n[0]*.14,(y0+y1)/2,e.q[1]+e.e[1]*side*(ww/2+.08)+n[1]*.14],vertical?.19:.11,y1-y0,.24,e.e,n,vertical?C.white:C.trim,3,b);}
     }
     sc.polygon(poly,height,height+.25,C.roof,7,b);rail(poly,height+.25,b);
     if(w.storeys===34){for(let k=0;k<2;k++){let x=center[0]+axis[0]*(k?3:-3),z=center[1]+axis[1]*(k?3:-3);sc.box([x,height+.5,z],[2.8,.5,2.3],C.trim,7,b);tree(x,z,height+.76,3.5,b);}}
     else for(let k=0;k<2;k++){let x=center[0]+axis[0]*(k?3:-3),z=center[1]+axis[1]*(k?3:-3);sc.cylinder([x,height+1.55,z],.95,2.6,C.white,7,b);}
     // Connect each rear wing to the common circulation spine with open parapets.
     const backProjection=Math.min(...poly.map(p=>dot([p[0]-center[0],p[1]-center[1]],out))),rear=[center[0]+out[0]*backProjection,center[1]+out[1]*backProjection];
     const spine=P(project,block.spine);let closest=spine.reduce((best,p)=>Math.hypot(p[0]-rear[0],p[1]-rear[1])<Math.hypot(best[0]-rear[0],best[1]-rear[1])?p:best,spine[0]);
     corridor(closest,rear,w.storeys,b);
     audit.wings.push({project:project.key,block:block.name,id:b,units:w.units,storeys:w.storeys,firstResidential:w.firstResidential,topMetres:height,terraces:[18,35].filter(f=>f<=w.storeys),footprint:poly,center});
    }
    sc.orientedBox([c[0],(H+2.5)/2,c[1]],width,H+2.5,5.8,u,v,C.core,4,b);
    sc.orientedBox([c[0]+u[0]*4.25,H/2,c[1]+u[1]*4.25],2.3,H,5.2,u,v,C.white,4,b);
    for(let side of [-1,1])for(let k=0;k<3;k++)sc.orientedBox([c[0]+u[0]*(k-1)*.50+v[0]*side*2.99,(H+2.3)/2,c[1]+u[1]*(k-1)*.50+v[1]*side*2.99],.22,H+2.3,.20,u,v,project.accent,4,b);
    for(let f=2;f<=Math.max(...block.levels);f++)sc.orientedBox([c[0]+u[0]*4.25+v[0]*2.66,F(f)+1.6,c[1]+u[1]*4.25+v[1]*2.66],1.4,.85,.06,u,v,'#5c655c',4,b,2);
    const spine=P(project,block.spine);for(let i=1;i<spine.length;i++)corridor(spine[i-1],spine[i],Math.min(...block.levels),b);
    sc.labels.push({kind:'context',text:`${project.key==='vista'?'VISTA':'GLADES'} · ${block.name} · ${block.levels.join('/')}F`,position:[c[0],H+7,c[1]],block:b});
    audit.blocks.push({project:project.key,name:block.name,id:b,levels:block.levels,total:block.total,core:c,accent:project.accent,interactive:false});
   }
   function corridor(a,b,h,id){let l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.1)return;let u=[(b[0]-a[0])/l,(b[1]-a[1])/l],v=[-u[1],u[0]],m=[(a[0]+b[0])/2,(a[1]+b[1])/2];for(let f=2;f<=h;f++){sc.orientedBox([m[0],F(f)+.09,m[1]],l,.18,2.0,u,v,C.trim,1,id);for(let side of [-1,1])sc.orientedBox([m[0]+v[0]*side,F(f)+.64,m[1]+v[1]*side],l,1.0,.10,u,v,C.white,4,id);}}
   // The Vista commercial plinth is a low mass, not a separate interactive model.
   if(project.podium){let pl=P(project,project.podium);sc.polygon(pl,0,7.3,'#8c8c7e',10,id);sc.polygon(pl,7.3,7.55,'#889270',7,id);}
   const cp=P(project,project.carpark.outline),ch=project.carpark.levels*3.06;
   sc.polygon(cp,0,ch,'#646961',13,id);
   for(let f=0;f<=project.carpark.levels;f++){
    sc.polygon(cp,f*3.06+.12,f*3.06+.34,C.trim,13,id);
    for(let i=0;i<cp.length;i++){let a=cp[i],b=cp[(i+1)%cp.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),u=[(b[0]-a[0])/l,(b[1]-a[1])/l],v=[-u[1],u[0]];sc.orientedBox([(a[0]+b[0])/2,f*3.06+.82,(a[1]+b[1])/2],l,.85,.16,u,v,'#a5a595',13,id);if(!f)for(let k=0;k<=Math.ceil(l/4);k++){let t=k/Math.ceil(l/4);sc.box([a[0]+(b[0]-a[0])*t,ch/2,a[1]+(b[1]-a[1])*t],[.23,ch,.23],C.trim,13,id);}}
   }
   sc.polygon(cp,ch+.34,ch+.4,'#94a369',13,id,4);rail(cp,ch+.4,id);
   const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),roofLine=[mix(cp[0],cp[3],.5),mix(cp[1],cp[2],.5)];path(roofLine,2.7,id,ch+.41,C.path,13);
   for(let k=0;k<14;k++){let t=(k+.5)/14,a=mix(cp[0],cp[1],t),b=mix(cp[3],cp[2],t),p=mix(a,b,k%2?.76:.24);tree(p[0],p[1],ch+.43,3.5+rand(),id);}
   for(const pos of project.utilities){let p=T(project,pos);sc.box([p[0],2.1,p[1]],[8,4.2,4],'#b9b8a5',10,id);}
   for(const pos of project.pavilions){let p=T(project,pos),poly=[];for(let k=0;k<8;k++){let a=k*Math.PI/4;poly.push([p[0]+Math.cos(a)*5.7,p[1]+Math.sin(a)*4.3]);}sc.polygon(poly,3.7,3.94,'#a68e68',10,id);for(let k=0;k<poly.length;k+=2)sc.box([poly[k][0],1.86,poly[k][1]],[.22,3.72,.22],C.white,10,id);}
   const planted=[];
   const bridgeExclusion=project.station?(()=>{
     const st=project.station,Fg=U.Frontage,conf=Fg.config,median=conf.medianOffset,platformW=st.platformWidth||3.4,platformOffset=st.platformOffset||5.5;
     return {a:Fg.point((st.range[0]+st.range[1])/2,median-platformOffset-platformW-1.1),b:T(project,st.bridgeTarget)};
   })():null;
   const allowed=p=>!U.Frontage.isPaved(p,3.4)&&model.inside(p,boundary)&&!model.inside(p,cp)&&edgeDistance(p,cp)>1.8&&
     !footprints.some(poly=>model.inside(p,poly)||edgeDistance(p,poly)<3.3)&&
     !roadPaths.some(line=>line.slice(1).some((q,j)=>dist(p,line[j],q)<6))&&
     !extraRoads.some(line=>line.slice(1).some((q,j)=>dist(p,line[j],q)<7.2))&&
     !walks.some(line=>line.slice(1).some((q,j)=>dist(p,line[j],q)<2.0))&&
     !project.pavilions.some(pos=>{let q=T(project,pos);return Math.hypot(p[0]-q[0],p[1]-q[1])<7;})&&
     !(bridgeExclusion&&(dist(p,bridgeExclusion.a,bridgeExclusion.b)<8.5||Math.hypot(p[0]-bridgeExclusion.b[0],p[1]-bridgeExclusion.b[1])<11))&&
     !(project.podium&&model.inside(p,P(project,project.podium)))&&
     !planted.some(q=>Math.hypot(p[0]-q[0],p[1]-q[1])<4.9);
   const xs=boundary.map(p=>p[0]),zs=boundary.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs);
   for(let j=0;j<boundary.length;j++){let a=boundary[j],b=boundary[(j+1)%boundary.length],len=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let d=3;d<len;d+=6){let p=mix(a,b,d/len),center=[(x0+x1)/2,(z0+z1)/2],dir=U.V.norm([center[0]-p[0],0,center[1]-p[1]]);p=[p[0]+dir[0]*2.8,p[1]+dir[2]*2.8];if(allowed(p)){tree(p[0],p[1],0,5.6+rand()*2.7,id);planted.push(p);}}}
   for(let k=0;k<2400&&planted.length<160;k++){let p=[x0+rand()*(x1-x0),z0+rand()*(z1-z0)];if(allowed(p)){tree(p[0],p[1],0,5.7+rand()*2.9,id);planted.push(p);}}
   audit.trees.push(...planted.filter(p=>!U.Canal.plantExcluded(p,3.0)).map(p=>({project:project.key,position:p})));audit.carparks.push({project:project.key,block:project.carpark.block,storeys:project.carpark.levels,height:ch,footprint:cp});
   projects.push({project,boundary,roadPaths,mainRoad,footprints});
  }
  // Retained park is a distinct forested strip, never part of the residential grounds.
  const gp=data.projects.find(p=>p.key===data.park.coordinateProject),park=P(gp,data.park.boundary),stream=P(gp,data.park.stream),crossing=P(gp,data.park.crossing),parkId=data.park.id;
  U.GrassTrim.render(sc,'retainedPark',-2.99,.04,'#7d8e5d',parkId,4);path(stream,1.7,parkId,.07,'#768c7b',11);path(crossing,8.3,parkId,.12,C.road);
  let plants=[],xs=park.map(p=>p[0]),zs=park.map(p=>p[1]);
  for(let k=0;k<3500&&plants.length<135;k++){let p=[Math.min(...xs)+rand()*(Math.max(...xs)-Math.min(...xs)),Math.min(...zs)+rand()*(Math.max(...zs)-Math.min(...zs))];if(U.Frontage.isPaved(p,4.0)||!model.inside(p,park)||edgeDistance(p,park)<1.9||dist(p,...crossing)<5||stream.slice(1).some((q,i)=>dist(p,stream[i],q)<2)||plants.some(q=>Math.hypot(p[0]-q[0],p[1]-q[1])<4.6))continue;tree(p[0],p[1],0,7.0+rand()*4.5,parkId,true);plants.push(p);}
  const pc=T(gp,[488,431]);sc.labels.push({kind:'context',text:'RETAINED PARK',position:[pc[0],15,pc[1]],block:parkId});
  // Screenshot-controlled west bank. The former inland water tongue is removed,
  // not hidden under plants. Blue-marked water and red-marked near bank share vertices.
  const west=data.westCanal;if(!west)throw Error('Missing corrected western canal data');
  function horizontalMesh(mesh,y,col,cat,mat=0){
   for(const tri of mesh.triangles)sc.triangle(...tri.map(p=>[p[0],y,p[1]]),[0,1,0],col,cat,west.layerId,mat);
  }
  horizontalMesh(west.land,west.landY+(U.Topography?.canalDelta||0),'#89965f',0,4);
  U.Canal.add(sc,'west');U.Canal.add(sc,'east');
  // Keep accepted green infill and deterministic planting, excluding new paved routes.
  for(const p of west.plants)tree(p.position[0],p.position[1],west.landY+(U.Topography?.canalDelta||0),p.height,west.layerId);
  audit.westCanal={version:west.version,nearBank:west.nearBank,waterArea:west.water.area,landArea:west.land.area,treeCount:west.plants.filter(p=>!U.Canal.plantExcluded(p.position,p.height*.46)).length,layerId:west.layerId,oldWaterRemoved:true,bankSeam:west.bankSeam,source:west.reference.file};
  audit.canalTransitions='One 30-metre normal-offset water ribbon; identical shared banks and paired paths through west, Banks and east sections.';
  audit.canal=sc.canalAudit;
  addHmc();
  // Broad context plinth is below the pre-existing Banks base; it vanishes with the layer.
  const roadExtent=U.Frontage.config.segments.flatMap(s=>[s.s0,s.s1].flatMap(x=>[U.Frontage.green[0],U.Frontage.config.medianOffset+U.Frontage.config.centralReserveWidth/2+U.Frontage.config.carriagewayWidth].map(t=>U.Frontage.point(x,t))));
  const all=projects.flatMap(p=>p.boundary).concat(park,roadExtent,U.BoundaryRoutes.data?.extentPoints||[],data.westCanal.extentPoints,U.Canal.data.extentPoints),extent={minX:Math.min(...all.map(p=>p[0]),-200),maxX:Math.max(...all.map(p=>p[0]),200),minZ:Math.min(...all.map(p=>p[1]),-170),maxZ:Math.max(...all.map(p=>p[1]),190)};
  // Keep this board below both the trough floor and the Banks-only board.
  const baseThickness=.8,baseTop=U.Canal.profile.baseY-.95;
  sc.box([(extent.minX+extent.maxX)/2,baseTop-baseThickness/2,(extent.minZ+extent.maxZ)/2],[extent.maxX-extent.minX+80,baseThickness,extent.maxZ-extent.minZ+80],'#d9d8ca',0,310);
  audit.park={footprint:park,trimmedFootprint:U.GrassTrim.data.surfaces.retainedPark.parts,grassSetbackMetres:5,treeCount:plants.filter(p=>!U.GrassTrim.removed(p,'retainedPark')&&!U.Canal.plantExcluded(p,3.0)).length,sourceNote:data.park.note};audit.treeCount=treeCount;
  audit.instanceCount=Object.values(sc.instances).reduce((n,a)=>n+a.length/19,0);audit.triangleCount=sc.static.length/45;
  // Append without changing any Banks vertex, opening, unit map or selection bounds.
  for(const key of Object.keys(sc.instances)){const a=sc.instances[key];for(let i=0;i<a.length;i+=8192)model.scene.instances[key].push(...a.slice(i,i+8192));}
  for(let i=0;i<sc.static.length;i+=8192)model.scene.static.push(...sc.static.slice(i,i+8192));
  model.scene.labels.push(...sc.labels);model.scene.stats.contextBlocks=audit.blocks.length;model.scene.stats.contextTrees=treeCount;model.scene.stats.contextInstances=audit.instanceCount;
  audit.grassTrim=sc.grassTrimAudit;
  audit.frontage=sc.frontageAudit;
  audit.roadSpine=sc.roadSpineAudit;
  audit.stations=sc.stationAudit||[];
  audit.hmc=sc.hmcAudit||null;
  audit.boundaryRoutes=sc.boundaryRouteAudit;
  model.context={data,audit,projects,extent,T,ids:audit.blocks.map(b=>b.id)};return model.context;
 };
})(window.UPB);
