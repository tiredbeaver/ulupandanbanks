/* Shared road / active-mobility frontage.
 * Dimensions and offsets are illustrative. This is NOT a surveyed road design.
 * The three optional render sections use identical station/offset coordinates:
 * no duplicate highway meshes, gaps, mismatched medians or stepped paths.
 */
'use strict';
(function(U,D){
 const c=D.frontage;if(!c)throw new Error('Missing frontage configuration');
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
  const [s,t]=st(p);if(!worldRanges.some(r=>inRange(s,[r[0]-clearance,r[1]+clearance])))return false;
  if(t>=walk[0]-clearance&&t<=cycle[1]+clearance)return true;
  if(t>=near-clearance&&t<=c.medianOffset+c.centralReserveWidth/2+c.carriagewayWidth+clearance)return true;
  return c.accesses.some(a=>Math.abs(s-a.s)<a.width/2+clearance&&t>a.t0-clearance&&t<near+clearance);
 }
 function add(sc,key){
  sc.frontageAudit=sc.frontageAudit||{segments:[],frontages:[],train:[],dimensions:c.buffer,medianOffset:c.medianOffset};
  if(sc.frontageAudit.segments.some(x=>x.key===key))return;
  const seg=c.segments.find(x=>x.key===key);if(!seg)throw Error('Unknown frontage section '+key);
  const id=seg.layerId,s0=seg.s0,s1=seg.s1;
  function band(a,b,t0,t1,y0,y1,col,cat=9,mat=0){
   if(b-a<1e-6||t1-t0<1e-6)return;
   sc.polygon([point(a,t0),point(b,t0),point(b,t1),point(a,t1)],y0,y1,col,cat,id,mat);
  }
  function box(s,t,y,length,height,width,col,cat=9){const p=point(s,t);sc.orientedBox([p[0],y,p[1]],length,height,width,u,n,col,cat,id);}
  function line(a,b,y,width,col){const p=point(a[0],a[1]),q=point(b[0],b[1]);sc.strip([p,q],width,y,.014,col,9,id);}
  function dashed(t,y,width,col,pitch=8,dash=3){
   // One global station phase: stripes remain continuous across layer boundaries.
   for(let s=Math.floor(s0/pitch)*pitch;s<s1;s+=pitch)band(Math.max(s,s0),Math.min(s+dash,s1),t-width/2,t+width/2,y,y+.012,col);
  }
  const paint='#eeeadd',median=c.medianOffset,reserve=c.centralReserveWidth;
  // A grass strip plus generous grass infill directly in front of each carpark.
  band(s0,s1,green[0],green[1],.02,.16,c.buffer.grassColor,0,4);
  const f=c.frontages.find(f=>f.key===key);
  if(f){
   const [p,q]=f.frontEdge,[sa]=st(p),[sb]=st(q);
   sc.polygon([p,q,point(sb,near),point(sa,near)],.015,.145,c.buffer.grassColor,0,id,4);
   sc.frontageAudit.frontages.push({key,block:f.block,frontEdge:f.frontEdge,range:[sa,sb],minGrassToPath:Math.min(...f.frontEdge.map(p=>walk[0]-st(p)[1]))});
  }
  // Eight-lane frontage, two carriageways flanking the same central reserve.
  for(const side of [-1,1]){
   const a=median+side*reserve/2,b=median+side*(reserve/2+c.carriagewayWidth);
   band(s0,s1,Math.min(a,b),Math.max(a,b),-.045,.055,'#969b96',9,6);
   for(const edge of [a,b])band(s0,s1,edge-.10,edge+.10,.058,.078,paint);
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
  band(s0,s1,walk[0],walk[1],.17,.23,c.buffer.pedestrianColor,9,3);
  band(s0,s1,cycle[0],cycle[1],.17,.23,c.buffer.cycleColor,9,3);
  band(s0,s1,walk[0]-.07,walk[0],.18,.25,'#d0d1c8');
  band(s0,s1,cycle[1],cycle[1]+.07,.18,.25,'#d0d1c8');
  // A narrow painted separator shares the exact path boundary, not a kerb or gap.
  band(s0,s1,cycle[0]-.025,cycle[0]+.025,.231,.241,'#e5d7c6');
  dashed((cycle[0]+cycle[1])/2,.235,.07,'#eadbca',5,1.6);
  const crossing=s=>access&&Math.abs(s-access.s)<access.width/2+3;
  // Small bicycle stencils orient the red surface without relying on a texture.
  function bike(s,t,reverse=false){
   const sign=reverse?-1:1,to=(x,z)=>[s+sign*x,t+sign*z],col='#eddcca',y=.247;
   for(const x of [-.65,.65]){let pts=[];for(let k=0;k<=16;k++){let a=k/16*Math.PI*2;const q=to(x+Math.cos(a)*.28,Math.sin(a)*.28);pts.push(point(...q));}sc.strip(pts,.045,y,.012,col,9,id);}
   const A=to(-.65,0),B=to(-.20,.43),C=to(.15,0),E=to(.4,.45),F=to(.65,0);
   for(const [a,b] of [[A,B],[B,C],[C,A],[C,E],[E,F],[B,E],[B,to(-.25,.57)],[E,to(.32,.64)],[to(.32,.64),to(.6,.64)]])line(a,b,y,.045,col);
  }
  for(let s=Math.ceil(s0/40)*40;s<s1;s+=40){if(crossing(s))continue;bike(s,cycle[0]+.78);bike(s+4,cycle[1]-.78,true);}
  // Paving joints / pedestrian symbols remain separate from the red cycle surface.
  for(let s=Math.ceil(s0/4)*4;s<s1;s+=4)band(s-.012,s+.012,walk[0]+.02,walk[1]-.02,.231,.236,'#aeb1aa');
  for(let s=Math.ceil(s0/45)*45;s<s1;s+=45){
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
  for(let s=Math.ceil(s0/18)*18;s<s1;s+=18){if(crossing(s))continue;
   const t=near-1.1,p=point(s,t);sc.sphere([p[0],.47,p[1]],[1.4,.7,.85],'#788d51',8,id);
  }
  for(let s=Math.ceil(s0/72)*72+8;s<s1;s+=72){if(s<s0||crossing(s))continue;const t=walk[0]-1.25;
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
 U.Frontage={config:c,point,st,isPaved,add,nearEdge:near,cycle,walk,green};
})(window.UPB,window.UPB_DATA);
