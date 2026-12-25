/* Exact exterior-surface picking for the local procedural model.
 * BVH broad phase; oriented boxes and the renderer's own primitive triangles.
 * Occluders and shader visibility filters are included. No footprint proxy picking.
 */
'use strict';
(function(U){
 const EPS=1e-8, V=U.V;
 function boxEntry(ray,lo,hi,max=Infinity){
  let near=0,far=max;
  for(let k=0;k<3;k++){
   const d=ray.direction[k],o=ray.origin[k];
   if(Math.abs(d)<EPS){if(o<lo[k]||o>hi[k])return Infinity;continue;}
   let a=(lo[k]-o)/d,b=(hi[k]-o)/d;if(a>b)[a,b]=[b,a];
   near=Math.max(near,a);far=Math.min(far,b);if(far<near)return Infinity;
  }return near;
 }
 function triangleT(o,d,a,b,c){
  const e1=V.sub(b,a),e2=V.sub(c,a),p=V.cross(d,e2),det=V.dot(e1,p);
  if(Math.abs(det)<1e-10)return Infinity;
  const inv=1/det,tv=V.sub(o,a),u=V.dot(tv,p)*inv;
  if(u< -1e-7||u>1.0000001)return Infinity;
  const q=V.cross(tv,e1),v=V.dot(d,q)*inv;
  if(v< -1e-7||u+v>1.0000001)return Infinity;
  const t=V.dot(e2,q)*inv;return t>1e-5?t:Infinity;
 }
 function visible(item,s){return !(item.cat===14&&(s.isolate||item.clipFloor>s.clip))&&!(item.block>=100&&!s.surroundings)&&!(s.isolate&&item.block>0&&item.block<100&&item.block!==s.isolate)&&
   !(item.cat===8&&!s.trees)&&!((item.cat===10||item.cat===13)&&!s.amenities)&&
   !(item.cat===7&&!s.roof)&&!(item.cat===12&&!s.plan)&&(item.block>=100||item.lo[1]<=s.clip+1e-6);}
 class GeometryPicker{
  constructor(scene){
   const start=performance.now();this.items=[];this.primitives={};
   for(const [type,all] of Object.entries(scene.instances)){
    if(type!=='box')this.primitives[type]=U.primitive(type);
    for(let i=0;i<all.length;i+=19){
     const p=all.slice(i,i+3),axes=[all.slice(i+3,i+6),all.slice(i+6,i+9),all.slice(i+9,i+12)];
     const sq=axes.map(a=>V.dot(a,a));if(sq.some(x=>x<EPS))continue;
     const half=p.map((_,k)=>.5*axes.reduce((s,a)=>s+Math.abs(a[k]),0));
     this.items.push({type,p,axes,sq,lo:p.map((v,k)=>v-half[k]),hi:p.map((v,k)=>v+half[k]),cat:all[i+16],block:all[i+17],clipFloor:all[i+18],unit:scene.unitByInstance?.[type]?.[i/19]??null});
    }
   }
   const a=scene.static;
   for(let i=0;i<a.length;i+=45){
    const verts=[a.slice(i,i+3),a.slice(i+15,i+18),a.slice(i+30,i+33)];
    this.items.push({type:'triangle',verts,normal:a.slice(i+3,i+6),lo:[0,1,2].map(k=>Math.min(...verts.map(v=>v[k]))),hi:[0,1,2].map(k=>Math.max(...verts.map(v=>v[k]))),cat:a[i+12],block:a[i+13],clipFloor:a[i+14]});
   }
   this.nodeCount=0;this.root=this.build(this.items.slice());this.buildMs=performance.now()-start;
  }
  build(items){
   this.nodeCount++;const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
   for(const p of items)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],p.lo[k]);hi[k]=Math.max(hi[k],p.hi[k]);}
   if(items.length<=12)return {lo,hi,items};
   const ranges=hi.map((v,k)=>v-lo[k]),axis=ranges.indexOf(Math.max(...ranges));
   items.sort((a,b)=>(a.lo[axis]+a.hi[axis])-(b.lo[axis]+b.hi[axis]));
   const mid=items.length>>1;return {lo,hi,left:this.build(items.slice(0,mid)),right:this.build(items.slice(mid))};
  }
  surface(item,ray,state,limit,minDistance){
   let best=null;
   const accept=(t,n)=>{
    if(t<minDistance||t>=limit||!Number.isFinite(t))return;
    const point=V.add(ray.origin,V.mul(ray.direction,t));if(item.block<100&&point[1]>state.clip+1e-6)return;
    if(best&&t>=best.distance)return;
    // Surfaces are double-sided in the renderer. Use the normal facing the viewer.
    let normal=V.norm(n);if(V.dot(normal,ray.direction)>0)normal=V.mul(normal,-1);
    best={point,normal,distance:t,block:item.block,category:item.cat,unit:item.unit??null};
   };
   if(item.type==='triangle'){
    accept(triangleT(ray.origin,ray.direction,...item.verts),item.normal);return best;
   }
   const relative=V.sub(ray.origin,item.p),o=item.axes.map((a,k)=>V.dot(relative,a)/item.sq[k]),d=item.axes.map((a,k)=>V.dot(ray.direction,a)/item.sq[k]);
   if(item.type==='box'){
    let near=-Infinity,far=Infinity,entry=-1,exit=-1,entrySign=0,exitSign=0;
    for(let k=0;k<3;k++){
     if(Math.abs(d[k])<EPS){if(o[k]<-.5||o[k]>.5)return null;continue;}
     let t1=(-.5-o[k])/d[k],t2=(.5-o[k])/d[k],s1=-1,s2=1;
     if(t1>t2){[t1,t2]=[t2,t1];[s1,s2]=[s2,s1];}
     if(t1>near){near=t1;entry=k;entrySign=s1;}if(t2<far){far=t2;exit=k;exitSign=s2;}
     if(far<near)return null;
    }
    if(entry>=0)accept(near,V.mul(item.axes[entry],entrySign));
    if(exit>=0)accept(far,V.mul(item.axes[exit],exitSign));
   }else{
    const mesh=this.primitives[item.type];
    for(let i=0;i<mesh.length;i+=24){
     const a=Array.from(mesh.subarray(i,i+3)),b=Array.from(mesh.subarray(i+8,i+11)),c=Array.from(mesh.subarray(i+16,i+19));
     const t=triangleT(o,d,a,b,c);if(!Number.isFinite(t)||t>=limit)continue;
     const n=Array.from(mesh.subarray(i+3,i+6)),world=[0,1,2].map(k=>item.axes.reduce((s,ax,j)=>s+ax[k]*n[j]/item.sq[j],0));
     accept(t,world);
    }
   }return best;
  }
  cast(ray,state,options={}){
   let hit=null,best=options.maxDistance||Infinity,visits=0;
   const near=options.minDistance===undefined?.02:options.minDistance;
   const walk=node=>{
    if(!node||boxEntry(ray,node.lo,node.hi,best)===Infinity)return;
    if(node.items){for(const item of node.items){if(!visible(item,state)||boxEntry(ray,item.lo,item.hi,best)===Infinity)continue;visits++;const h=this.surface(item,ray,state,best,near);if(h){hit=h;best=h.distance;}}return;}
    const a=boxEntry(ray,node.left.lo,node.left.hi,best),b=boxEntry(ray,node.right.lo,node.right.hi,best);
    if(a<b){if(a<best)walk(node.left);if(b<best)walk(node.right);}else{if(b<best)walk(node.right);if(a<best)walk(node.left);}
   };
   walk(this.root);this.lastVisits=visits;return hit;
  }
 }
 U.GeometryPicker=GeometryPicker;
})(window.UPB);
