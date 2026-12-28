/* Ulu Pandan Banks — dependency-free WebGL 2 architectural viewer.
 * All geometry is local. No CDN, telemetry, API key or build step is used.
 * Coordinate convention: x east, y up, z south; source drawing north is up.
 */
'use strict';
window.UPB = window.UPB || {};
(function (U) {
 const V={add:(a,b)=>a.map((x,i)=>x+b[i]),sub:(a,b)=>a.map((x,i)=>x-b[i]),mul:(a,s)=>a.map(x=>x*s),dot:(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len:a=>Math.hypot(...a),norm:a=>{let l=Math.hypot(...a)||1;return a.map(x=>x/l)}};
 const M={identity:()=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),
  mul:(a,b)=>{let r=new Float32Array(16);for(let c=0;c<4;c++)for(let row=0;row<4;row++)for(let k=0;k<4;k++)r[c*4+row]+=a[k*4+row]*b[c*4+k];return r},
  perspective:(f,a,n,z)=>{let t=1/Math.tan(f/2),r=new Float32Array(16);r[0]=t/a;r[5]=t;r[10]=(z+n)/(n-z);r[11]=-1;r[14]=2*z*n/(n-z);return r},
  ortho:(l,r,b,t,n,f)=>new Float32Array([2/(r-l),0,0,0,0,2/(t-b),0,0,0,0,-2/(f-n),0,-(r+l)/(r-l),-(t+b)/(t-b),-(f+n)/(f-n),1]),
  lookAt:(eye,target,up=[0,1,0])=>{let z=V.norm(V.sub(eye,target)),x=V.norm(V.cross(up,z)),y=V.cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-V.dot(x,eye),-V.dot(y,eye),-V.dot(z,eye),1])},
  transform:(m,p)=>{let [x,y,z]=p;return [m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14],m[3]*x+m[7]*y+m[11]*z+m[15]]}
 };
 const color=h=>{if(Array.isArray(h))return h;h=h.replace('#','');return [0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255)};
 function earclip(poly){
  let ids=poly.map((_,i)=>i),tris=[],guard=0;
  const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  let area=poly.reduce((s,p,i)=>{let q=poly[(i+1)%poly.length];return s+p[0]*q[1]-q[0]*p[1]},0);
  if(area<0)ids.reverse();
  while(ids.length>3&&guard++<3000){let found=false;for(let j=0;j<ids.length;j++){
    let ai=ids[(j+ids.length-1)%ids.length],bi=ids[j],ci=ids[(j+1)%ids.length],a=poly[ai],b=poly[bi],c=poly[ci];
    if(cross(a,b,c)<1e-7)continue;
    if(ids.some(k=>k!==ai&&k!==bi&&k!==ci&&cross(a,b,poly[k])>=-1e-6&&cross(b,c,poly[k])>=-1e-6&&cross(c,a,poly[k])>=-1e-6))continue;
    tris.push(ai,bi,ci);ids.splice(j,1);found=true;break;
   }if(!found){let best=ids.findIndex((id,j)=>Math.abs(cross(poly[ids[(j+ids.length-1)%ids.length]],poly[id],poly[ids[(j+1)%ids.length]]))<.002);if(best>=0)ids.splice(best,1);else break;}
  }
  if(ids.length===3)tris.push(...ids);return tris;
 }
 function primitive(type){let a=[];const tri=(p,q,r,n,uv=[[0,0],[1,0],[1,1]])=>{[p,q,r].forEach((v,i)=>a.push(...v,...(n||V.norm(v)),...uv[i]))};
  if(type==='box'){
   const f=[[[.5,-.5,-.5],[.5,-.5,.5],[.5,.5,.5],[.5,.5,-.5],[1,0,0]],[[-.5,-.5,.5],[-.5,-.5,-.5],[-.5,.5,-.5],[-.5,.5,.5],[-1,0,0]],
   [[-.5,.5,-.5],[.5,.5,-.5],[.5,.5,.5],[-.5,.5,.5],[0,1,0]],[[.5,-.5,-.5],[-.5,-.5,-.5],[-.5,-.5,.5],[.5,-.5,.5],[0,-1,0]],
   [[.5,-.5,.5],[-.5,-.5,.5],[-.5,.5,.5],[.5,.5,.5],[0,0,1]],[[-.5,-.5,-.5],[.5,-.5,-.5],[.5,.5,-.5],[-.5,.5,-.5],[0,0,-1]]];
   for(let [p,q,r,s,n] of f){tri(p,q,r,n);tri(p,r,s,n,[[0,0],[1,1],[0,1]])}
  }else if(type==='cylinder'){
   for(let i=0;i<12;i++){let a0=i*Math.PI/6,a1=(i+1)*Math.PI/6,n=[Math.cos((a0+a1)/2),0,Math.sin((a0+a1)/2)],p=[Math.cos(a0)/2,-.5,Math.sin(a0)/2],q=[Math.cos(a1)/2,-.5,Math.sin(a1)/2],r=[q[0],.5,q[2]],s=[p[0],.5,p[2]];tri(p,q,r,n);tri(p,r,s,n);tri([0,.5,0],r,s,[0,1,0]);tri([0,-.5,0],p,q,[0,-1,0])}
  }else{
   const t=(1+Math.sqrt(5))/2;let v=[[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]].map(p=>V.mul(V.norm(p),.5));
   let faces=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];
   for(let [i,j,k] of faces){let p=v[i],q=v[j],r=v[k],pq=V.mul(V.norm(V.add(p,q)),.5),qr=V.mul(V.norm(V.add(q,r)),.5),rp=V.mul(V.norm(V.add(r,p)),.5);for(let f of [[p,pq,rp],[q,qr,pq],[r,rp,qr],[pq,qr,rp]]){let n=V.norm(V.cross(V.sub(f[1],f[0]),V.sub(f[2],f[0])));tri(...f,n)}}
  }return new Float32Array(a);
 }
 class Scene {
  constructor(){this.instances={box:[],cylinder:[],sphere:[]};this.static=[];this.bounds=[];this.labels=[];this.stats={boxes:0,trees:0};}
  instance(type,p,x,y,z,c,cat=1,block=0,mat=0,extra=0){this.instances[type].push(...p,...x,...y,...z,...color(c),mat,cat,block,extra);if(type==='box')this.stats.boxes++;}
  box(p,s,c,cat=1,block=0,mat=0,angle=0,extra=0){let co=Math.cos(angle),si=Math.sin(angle);this.instance('box',p,[co*s[0],0,si*s[0]],[0,s[1],0],[-si*s[2],0,co*s[2]],c,cat,block,mat,extra)}
  orientedBox(p,w,h,d,u,v,c,cat=1,block=0,mat=0,extra=0){this.instance('box',p,[u[0]*w,0,u[1]*w],[0,h,0],[v[0]*d,0,v[1]*d],c,cat,block,mat,extra)}
  cylinder(p,r,h,c,cat=1,block=0,mat=0){this.instance('cylinder',p,[r*2,0,0],[0,h,0],[0,0,r*2],c,cat,block,mat)}
  sphere(p,s,c,cat=8,block=0){this.instance('sphere',p,[s[0],0,0],[0,s[1],0],[0,0,s[2]],c,cat,block,0)}
  triangle(p,q,r,n,c,cat=1,block=0,mat=0,uv=[[0,0],[1,0],[1,1]],extra=0){[p,q,r].forEach((v,i)=>this.static.push(...v,...n,...uv[i],...color(c),mat,cat,block,extra));}
  polygon(poly,y0,y1,c,cat=1,block=0,mat=0){
   if(poly.length<3)return;let ids=earclip(poly),col=color(c);for(let i=0;i<ids.length;i+=3){let pp=ids.slice(i,i+3).map(j=>[poly[j][0],y1,poly[j][1]]);this.triangle(...pp,[0,1,0],col,cat,block,mat)}
   if(Math.abs(y1-y0)<.001)return;
   let sign=poly.reduce((s,p,i)=>{let q=poly[(i+1)%poly.length];return s+p[0]*q[1]-q[0]*p[1]},0)>0?1:-1;
   for(let i=0;i<poly.length;i++){let p=poly[i],q=poly[(i+1)%poly.length],dx=q[0]-p[0],dz=q[1]-p[1],l=Math.hypot(dx,dz);if(l<.01)continue;let n=[sign*dz/l,0,-sign*dx/l],a=[p[0],y0,p[1]],b=[q[0],y0,q[1]],cc=[q[0],y1,q[1]],d=[p[0],y1,p[1]];this.triangle(a,b,cc,n,col,cat,block,mat);this.triangle(a,cc,d,n,col,cat,block,mat)}
  }
  strip(points,width,y,h,c,cat=9,block=0,mat=0){for(let i=1;i<points.length;i++){let a=points[i-1],b=points[i],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);this.box([(a[0]+b[0])/2,y+h/2,(a[1]+b[1])/2],[l,h,width],c,cat,block,mat,Math.atan2(dz,dx));}}
 }
 // Fixed apartment-window lighting selection. No geometry, material IDs or
 // picking metadata are changed in the source scene. Only the GPU upload copy
 // receives a 0/1 flag in the otherwise unused glazing extra component.
 function windowLightingSelection(scene){
  const masks={},groups=new Map();
  const rank=key=>{let h=2166136261;for(let i=0;i<key.length;i++)h=Math.imul(h^key.charCodeAt(i),16777619);return h>>>0;};
  for(const [type,all] of Object.entries(scene.instances)){
   masks[type]=new Uint8Array(all.length/19);
   for(let i=0;i<all.length;i+=19){
    const material=Math.round(all[i+15]),category=Math.round(all[i+16]),block=Math.round(all[i+17]);
    if(type!=='box'||material!==1||category!==2||block<=0)continue;
    const position=all.slice(i,i+3),key=[block,...position.map(x=>x.toFixed(5))].join('|');
    if(!groups.has(block))groups.set(block,[]);
    groups.get(block).push({type,index:i/19,block,position,key,rank:rank(key)});
   }
  }
  const byBlock=[],selected=[];let total=0;
  for(const [block,entries] of [...groups].sort((a,b)=>a[0]-b[0])){
   // Fixed coordinate-based ordering is independent of visibility, time, month,
   // array insertion order and machine clock. Round 20% separately per block.
   entries.sort((a,b)=>a.rank-b.rank||(a.key<b.key?-1:a.key>b.key?1:0));
   const count=Math.round(entries.length*.20);total+=entries.length;
   for(const entry of entries.slice(0,count)){masks[entry.type][entry.index]=1;selected.push({type:entry.type,index:entry.index,block,position:entry.position});}
   byBlock.push({block,total:entries.length,illuminated:count});
  }
  return {masks,selected,total,illuminated:selected.length,fraction:total?selected.length/total:0,byBlock,method:'Fixed coordinate-ranked 20% of residential glazing per block; no per-frame randomisation.'};
 }
 const VS=`#version 300 es
 precision highp float;
 layout(location=0) in vec3 aPos;layout(location=1) in vec3 aNorm;layout(location=2) in vec2 aUV;
 layout(location=3) in vec3 iP;layout(location=4) in vec3 iX;layout(location=5) in vec3 iY;layout(location=6) in vec3 iZ;layout(location=7) in vec3 iCol;layout(location=8) in vec4 iMeta;
 layout(location=9) in vec3 aCol;layout(location=10) in vec4 aMeta;
 uniform mat4 uVP,uLight;uniform bool uInstanced;
 out vec3 vWorld,vNorm,vCol;out vec2 vUV;flat out vec4 vMeta;out vec4 vShadow;
 void main(){vec3 p=aPos;vNorm=aNorm;vCol=aCol;vMeta=aMeta;if(uInstanced){p=iP+iX*aPos.x+iY*aPos.y+iZ*aPos.z;vNorm=normalize(iX*aNorm.x/max(dot(iX,iX),.000001)+iY*aNorm.y/max(dot(iY,iY),.000001)+iZ*aNorm.z/max(dot(iZ,iZ),.000001));vCol=iCol;vMeta=iMeta;}vWorld=p;vUV=aUV;vShadow=uLight*vec4(p,1.);gl_Position=uVP*vec4(p,1.);}`;
 const filters=`uniform float uClip;uniform int uIsolate;uniform bool uTrees,uAmenities,uRoof,uPlan,uSurroundings;bool hidden(){int cat=int(vMeta.y+.5),bl=int(vMeta.z+.5);bool context=bl>=100;return (cat==14&&(uIsolate>0||vMeta.w>uClip))||(context&&!uSurroundings)||(!context&&vWorld.y>uClip)||(!context&&uIsolate>0&&bl>0&&bl!=uIsolate)||(!uTrees&&cat==8)||(!uAmenities&&(cat==10||cat==13))||(!uRoof&&cat==7)||(cat==12&&!uPlan);}`;
 const FS=`#version 300 es
 precision highp float;in vec3 vWorld,vNorm,vCol;in vec2 vUV;flat in vec4 vMeta;in vec4 vShadow;out vec4 outColor;
 uniform sampler2D uShadow,uPlanTex,uLabels;uniform vec3 uEye,uSun;uniform int uMode,uSelected;uniform bool uShadows;uniform float uExposure,uFogOffset;
 uniform bool uSolar,uWindowLights;uniform vec3 uSunColor,uSkyColor,uBackground;uniform float uDirect,uAmbient,uShadowBias,uShadowTexel;
 ${filters}
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float shadow(vec3 n){
  if(!uShadows)return 1.;vec3 s=vShadow.xyz/vShadow.w*.5+.5;
  if(any(lessThan(s,vec3(0.)))||any(greaterThan(s,vec3(1.))))return 1.;
  float sum=0.,bias=uSolar?max(uShadowBias*.33,uShadowBias*(1.-max(dot(n,uSun),0.))):max(.00024,.00075*(1.-dot(n,uSun)));
  for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){float d=texture(uShadow,s.xy+vec2(float(x),float(y))*uShadowTexel).r;sum+=(s.z-bias<d)?1.:0.;}
  return uSolar?sum/9.:.36+.64*sum/9.;
 }
 void main(){if(hidden())discard;vec3 c=vCol,n=normalize(vNorm);float paneGlow=0.;int material=int(vMeta.x+.5),cat=int(vMeta.y+.5),bl=int(vMeta.z+.5);
 if(material==1){vec2 uv=vUV;float mull=step(.962,fract(uv.x*3.0));float crossbar=step(abs(uv.y-.37),.018);float frame=max(max(step(uv.x,.018),step(.982,uv.x)),max(step(uv.y,.025),step(.975,uv.y)));float lines=max(frame,max(mull,crossbar));paneGlow=(1.-lines)*(.88+.12*smoothstep(0.,1.,uv.y));c=mix(c*mix(.72,1.18,uv.y),vec3(.55,.56,.52),lines*.8);c+=vec3(.03,.04,.05)*pow(max(0.,dot(reflect(-uSun,n),normalize(uEye-vWorld))),12.)*(uSolar?uDirect:1.);}
 else if(material==2){float slat=step(.42,fract(vUV.y*8.));float vert=step(.955,fract(vUV.x*4.));c=mix(c*.38,vec3(.65,.65,.59),max(slat,vert));}
 else if(material==3){c*=.94+.09*hash(floor(vWorld.xz*5.));}
 else if(material==4){float grain=hash(floor(vWorld.xz*3.));c*=.89+.18*grain;c+=.015*sin(vWorld.x*.65)*cos(vWorld.z*.72);}
 else if(material==5){c*=.985+.015*sin(vWorld.x*.72+vWorld.z*.33);}
 else if(material==6){c*=.94+.1*hash(floor(vWorld.xz*9.));}
 else if(material==7){c=texture(uPlanTex,vUV).rgb;outColor=vec4(c,1.);return;}
 else if(material==8){float ix=mod(vMeta.w,8.),iy=floor(vMeta.w/8.);vec2 uv=(vec2(ix,7.-iy)+vUV)/8.;c=texture(uLabels,uv).rgb;}
 // World-space timber planks; soft derivative-filtered joints fade at estate scale.
 else if(material==9&&n.y>.8){
  vec2 timber=vec2(dot(vWorld.xz,vec2(.845847,.533426)),dot(vWorld.xz,vec2(-.533426,.845847)));
  vec2 coord=vec2(timber.x/2.4,timber.y/.32);float row=floor(coord.y);coord.x+=mod(row,2.)*.5;
  vec2 fw=max(fwidth(coord),vec2(.0001)),edge=min(fract(coord),1.-fract(coord));
  float fine=1.-smoothstep(.18,.85,max(fw.x,fw.y));
  float seam=max(1.-smoothstep(.014,.014+fw.y,edge.y),1.-smoothstep(.004,.004+fw.x,edge.x));
  float variation=hash(floor(coord))-.5;float grain=sin(timber.y*83.+sin(timber.x*1.8)*1.5)*.012;
  c*=1.+fine*(variation*.18+grain-seam*.27);
 }
 if(uMode==1&&cat!=11&&cat!=12){c=cat==8?vec3(.66,.68,.61):vec3(.79,.78,.72);if(material==1||material==2)c*=.67;}
 if(uMode==2&&cat==14)c=vec3(.39,.57,.42);
 if(uMode==2&&bl>0&&bl<100){c=vec3(.70,.71,.68);if(cat==4)c=vec3(.40,.38,.65);if(cat==5)c=vec3(.84,.52,.27);if(cat==6)c=vec3(.39,.57,.42);if(cat==2)c=vec3(.27,.44,.55);}
 if(uMode==3&&bl>0&&bl<100){float h=clamp(vWorld.y/136.,0.,1.);c=mix(vec3(.64,.72,.56),vec3(.32,.43,.56),h);if(material==1)c*=.69;}
 float sh=shadow(n);float diffuse=max(dot(n,uSun),0.);float sky=.5+.5*n.y;float fill=max(dot(n,normalize(vec3(-.6,.4,.8))),0.);
 vec3 lit;
 if(uSolar){
  // Direct sun is extinguished in geometric shadow; diffuse sky still lights
  // shaded faces. This is a visual clear-sky study, not a heat-gain calculation.
  vec3 skyLight=uSkyColor*uAmbient*(.68+.32*sky);
  vec3 beam=uSunColor*uDirect*diffuse*sh;
  vec3 bounce=vec3(.91,.86,.73)*uAmbient*.075*(1.-sky);
  lit=c*(skyLight+beam+bounce);
 }else lit=c*(.42+.25*sky+.48*diffuse*sh+.10*fill);
 lit*=mix(.89,1.,smoothstep(0.,6.,vWorld.y));
 if(uSelected>0&&bl>0&&bl<100&&bl!=uSelected)lit=uSolar?lit*.9:mix(lit,vec3(.79,.79,.74),.33);
 if(uSelected==bl&&bl>0)lit=mix(lit,lit*vec3(1.035,1.02,.98),.8);
 // Warm self-lit panes are not extinguished by exterior solar shadows. The
 // existing dark frames/mullions remain; no point-light/shadow-map proliferation.
 if(uSolar&&uWindowLights&&material==1&&cat==2&&vMeta.w>.5){
  vec3 interior=vec3(1.,.72,.38)*(.86+.10*smoothstep(0.,1.,vUV.y));
  lit=mix(lit,interior+lit*.06,paneGlow);
 }
 float fog=smoothstep(700.+uFogOffset,1500.+uFogOffset,distance(uEye,vWorld));lit=mix(lit,uSolar?uBackground:vec3(.91,.91,.87),fog);
 // Material 10 is reserved for conceptual translucent massing. Its opacity is
 // stored in the unused material extra component, leaving all older materials intact.
 float opacity=material==10?clamp(vMeta.w,0.,1.):1.;
 outColor=vec4(clamp(lit*uExposure,0.,1.),opacity);}`;
 const DFS=`#version 300 es
 precision highp float;in vec3 vWorld;flat in vec4 vMeta;${filters}void main(){if(hidden()||int(vMeta.y+.5)==12||int(vMeta.x+.5)==10)discard;}`;
 function program(gl,vs,fs){let p=gl.createProgram();for(let [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(p,s)}gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p}
 class Renderer{
  constructor(canvas,scene){this.canvas=canvas;this.scene=scene;const gl=this.gl=canvas.getContext('webgl2',{antialias:true,alpha:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});if(!gl)throw Error('This viewer requires WebGL 2. Enable hardware acceleration or use a current browser.');
   this.main=program(gl,VS,FS);this.depth=program(gl,VS,DFS);this.uniforms=new Map();this.meshes=[];this.dpr=Math.min(devicePixelRatio||1,1.5);this.state={clip:180,isolate:0,selected:0,trees:true,amenities:true,roof:true,plan:false,surroundings:false,mode:0,shadows:true,exposure:1.12};this.shadowDirty=true;
   this.fp=null;this.viewTarget=[0,0,0];this.cam={target:[0,35,0],az:2.92,polar:1.02,distance:450,ortho:false};this.eye=[0,0,0];this.vp=M.identity();this.sun=V.norm([-.5,1,-.55]);this.light=M.mul(M.ortho(-245,245,-245,245,1,950),M.lookAt(V.mul(this.sun,430),[0,10,0]));
   this.studioSun=[...this.sun];this.solarLight=null;this.lightDirty=false;this.shadowSize=2048;this.solarBounds=this.measureSolarBounds(scene);
   this.upload(scene);this.setupTextures();gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);this.resize();
  }
  upload(scene){
   const gl=this.gl;this.windowLighting=windowLightingSelection(scene);this.availabilityLighting=null;
   const owners=new Map((scene.windowAudit||[]).filter(w=>Number.isInteger(w.instanceIndex)).map(w=>[w.instanceIndex,`${w.block}/${w.level}/${w.unit}`]));
   for(const [name,all] of Object.entries(scene.instances)){
    if(!all.length)continue;const groups=new Map(),references=new Map();
    for(let i=0;i<all.length;i+=19){const key=all[i+17];if(!groups.has(key))groups.set(key,[]);const row=all.slice(i,i+19);
     if(Math.round(row[15])===1&&Math.round(row[16])===2&&row[17]>0){
      row[18]=this.windowLighting.masks[name][i/19];
      if(!references.has(key))references.set(key,[]);
      references.get(key).push({offset:groups.get(key).length+18,defaultLit:row[18],unitKey:name==='box'?(owners.get(i/19)||null):null});
     }
     groups.get(key).push(...row);
    }
    for(const [block,arr] of groups){
     const vao=gl.createVertexArray();gl.bindVertexArray(vao);
     const verts=primitive(name),b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,verts,gl.STATIC_DRAW);
     for(const [i,n,off] of [[0,3,0],[1,3,3],[2,2,6]]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,32,off*4);}
     const inst=gl.createBuffer(),instanceData=new Float32Array(arr);gl.bindBuffer(gl.ARRAY_BUFFER,inst);gl.bufferData(gl.ARRAY_BUFFER,instanceData,gl.DYNAMIC_DRAW);
     for(const [i,n,off] of [[3,3,0],[4,3,3],[5,3,6],[6,3,9],[7,3,12],[8,4,15]]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,76,off*4);gl.vertexAttribDivisor(i,1);}
     this.meshes.push({vao,vertices:verts.length/8,count:arr.length/19,instanced:true,block,instanceBuffer:inst,instanceData,glazingRefs:references.get(block)||[]});
    }
   }
   const groups=new Map(),transparent=[];
   for(let i=0;i<scene.static.length;i+=45){
    const block=scene.static[i+13],arr=scene.static.slice(i,i+45);
    if(Math.round(arr[11])===10){
     // Individual transparent triangles are sorted after opaque geometry every
     // frame. Depth testing remains on, but they never overwrite the depth buffer.
     const center=[0,1,2].map(k=>(arr[k]+arr[15+k]+arr[30+k])/3);
     transparent.push({block,arr,center});
    }else{if(!groups.has(block))groups.set(block,[]);groups.get(block).push(...arr);}
   }
   const uploadStatic=(arr,block,extra={})=>{
    const vao=gl.createVertexArray();gl.bindVertexArray(vao);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(arr),gl.STATIC_DRAW);
    for(const [i,n,off] of [[0,3,0],[1,3,3],[2,2,6],[9,3,8],[10,4,11]]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,60,off*4);}
    this.meshes.push({vao,vertices:arr.length/15,instanced:false,block,...extra});
   };
   for(const [block,arr] of groups)uploadStatic(arr,block);
   for(const {block,arr,center} of transparent)uploadStatic(arr,block,{transparent:true,center});
   gl.bindVertexArray(null);
  }
  setupTextures(){let gl=this.gl;this.depthTex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,this.depthTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,this.shadowSize,this.shadowSize,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);for(let p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.NEAREST);for(let p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);this.shadowFBO=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,this.shadowFBO);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,this.depthTex,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);this.shadowAvailable=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;if(!this.shadowAvailable)this.state.shadows=false;gl.bindFramebuffer(gl.FRAMEBUFFER,null);
   this.planTex=this.makeTexture();let image=new Image();image.onload=()=>{gl.bindTexture(gl.TEXTURE_2D,this.planTex);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);this.request()};image.src=window.UPB_PLAN_TEXTURE;
   let lab=document.createElement('canvas');lab.width=lab.height=1024;let ctx=lab.getContext('2d');ctx.fillStyle='#eeeadf';ctx.fillRect(0,0,1024,1024);ctx.fillStyle='#5f594a';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='500 64px Arial';for(let i=0;i<64;i++)ctx.fillText(String(i),i%8*128+64,Math.floor(i/8)*128+66);this.labelTex=this.makeTexture();gl.bindTexture(gl.TEXTURE_2D,this.labelTex);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,lab);
  }
  makeTexture(){let gl=this.gl,t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([240,238,224,255]));for(let p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.LINEAR);for(let p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);return t}
  u(p,name){let key=(p===this.main?'m':'d')+name;if(!this.uniforms.has(key))this.uniforms.set(key,this.gl.getUniformLocation(p,name));return this.uniforms.get(key)}
  uniformsFor(p,vp){let gl=this.gl,s=this.state;gl.useProgram(p);gl.uniformMatrix4fv(this.u(p,'uVP'),false,vp);gl.uniformMatrix4fv(this.u(p,'uLight'),false,this.light);gl.uniform1f(this.u(p,'uClip'),s.clip);gl.uniform1i(this.u(p,'uIsolate'),s.isolate);for(let [name,key] of [['uTrees','trees'],['uAmenities','amenities'],['uRoof','roof'],['uPlan','plan'],['uSurroundings','surroundings']])gl.uniform1i(this.u(p,name),s[key]);}
  drawMeshes(p){
   const gl=this.gl,visible=m=>!(m.block>=100&&!this.state.surroundings)&&!(this.state.isolate&&m.block>0&&m.block<100&&m.block!==this.state.isolate);
   const draw=m=>{gl.bindVertexArray(m.vao);gl.uniform1i(this.u(p,'uInstanced'),m.instanced);if(m.instanced)gl.drawArraysInstanced(gl.TRIANGLES,0,m.vertices,m.count);else gl.drawArrays(gl.TRIANGLES,0,m.vertices);};
   for(const m of this.meshes)if(!m.transparent&&visible(m))draw(m);
   if(p===this.main){
    const forward=V.norm(V.sub(this.viewTarget,this.eye));
    const translucent=this.meshes.filter(m=>m.transparent&&visible(m));
    // Back-to-front view-depth sorting is also correct for orthographic views.
    translucent.sort((a,b)=>V.dot(V.sub(b.center,this.eye),forward)-V.dot(V.sub(a.center,this.eye),forward));
    if(translucent.length){
     gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
     for(const m of translucent)draw(m);
     gl.depthMask(true);gl.disable(gl.BLEND);
    }
   }
   gl.bindVertexArray(null);
  }
  resize(){const r=this.canvas.getBoundingClientRect(),w=Math.max(1,Math.round(r.width*this.dpr)),h=Math.max(1,Math.round(r.height*this.dpr));if(this.canvas.width!==w||this.canvas.height!==h){this.canvas.width=w;this.canvas.height=h;}this.request()}
  cameraMatrix(){
   const c=this.cam,aspect=this.canvas.width/this.canvas.height;let proj;
   // Narrow-screen fit-all views can place the eye beyond the old 2 km far plane.
   // Keep the complete neighbourhood inside the depth range without moving its geometry.
   this.farPlane=this.fp?2000:Math.max(2000,c.distance+1100);
   // Fog follows the fit-all camera on narrow screens, instead of whitening the entire estate.
   this.fogOffset=(!this.fp&&this.state.surroundings)?Math.max(0,c.distance-650):0;
   if(this.fp){
    const f=this.fp,co=Math.cos(f.pitch),forward=[co*Math.sin(f.yaw),Math.sin(f.pitch),-co*Math.cos(f.yaw)];
    this.eye=[...f.eye];this.viewTarget=V.add(this.eye,forward);
    proj=M.perspective(f.fov*Math.PI/180,aspect,.06,2000);
   }else{
    const sp=Math.sin(c.polar),off=[c.distance*sp*Math.sin(c.az),c.distance*Math.cos(c.polar),c.distance*sp*Math.cos(c.az)];
    this.eye=V.add(c.target,off);this.viewTarget=c.target;
    proj=c.ortho?M.ortho(-c.distance*aspect/2,c.distance*aspect/2,-c.distance/2,c.distance/2,.5,this.farPlane):M.perspective(42*Math.PI/180,aspect,.5,this.farPlane);
   }
   this.vp=M.mul(proj,M.lookAt(this.eye,this.viewTarget));return this.vp;
  }
  // Solar bounds ignore the oversized display boards and source-plan overlay,
  // but include all real receivers/casters. The fitted volume is independent of
  // the camera, so orbiting or entering a unit does not rotate the sunlight.
  measureSolarBounds(scene){
   const make=()=>({min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]});
   const banks=make(),context=make();
   const put=(b,p)=>{for(let k=0;k<3;k++){b.min[k]=Math.min(b.min[k],p[k]);b.max[k]=Math.max(b.max[k],p[k]);}};
   for(const arr of Object.values(scene.instances))for(let i=0;i<arr.length;i+=19){
    const category=Math.round(arr[i+16]),block=Math.round(arr[i+17]);
    if(category===12||category===0)continue;
    const b=block>=100?context:banks;
    const r=[0,1,2].map(k=>(Math.abs(arr[i+3+k])+Math.abs(arr[i+6+k])+Math.abs(arr[i+9+k]))/2);
    put(b,[0,1,2].map(k=>arr[i+k]-r[k]));put(b,[0,1,2].map(k=>arr[i+k]+r[k]));
   }
   for(let i=0;i<scene.static.length;i+=15){
    if(Math.round(scene.static[i+12])===12)continue;
    put(scene.static[i+13]>=100?context:banks,scene.static.slice(i,i+3));
   }
   const all=make();for(const b of [banks,context])if(b.min.every(Number.isFinite)){put(all,b.min);put(all,b.max);}if(!banks.min.every(Number.isFinite)){banks.min=[-200,-8,-200];banks.max=[200,145,200];}if(!all.min.every(Number.isFinite)){all.min=[...banks.min];all.max=[...banks.max];}
   return {banks,all};
  }
  setAvailabilityWindows(keys){
   // null restores the original deterministic 20% selection. An empty Set means
   // availability mode with every flat unlit, including all uneditable context.
   const active=keys!==null,selected=active?new Set(keys):null,gl=this.gl;let lit=0,mapped=0,changed=0;
   for(const mesh of this.meshes){
    if(!mesh.instanced||!mesh.glazingRefs?.length)continue;let dirty=false;
    for(const ref of mesh.glazingRefs){
     if(ref.unitKey)mapped++;
     const value=active?(ref.unitKey&&selected.has(ref.unitKey)?1:0):ref.defaultLit;
     if(value)lit++;
     if(mesh.instanceData[ref.offset]!==value){mesh.instanceData[ref.offset]=value;dirty=true;changed++;}
    }
    if(dirty){gl.bindBuffer(gl.ARRAY_BUFFER,mesh.instanceBuffer);gl.bufferSubData(gl.ARRAY_BUFFER,0,mesh.instanceData);}
   }
   gl.bindBuffer(gl.ARRAY_BUFFER,null);
   this.availabilityLighting=active?{availableKeys:[...selected],mappedGlazing:mapped,illuminatedGlazing:lit,changedFlags:changed}:null;
   this.request();return this.availabilityLighting;
  }
  setSolarLight(light){
   // Kept outside renderer.state: unit-view state restoration must not revert
   // a newly selected month/time or silently re-enable an exited sun mode.
   this.solarLight=light?{...light,direction:[...light.direction]}:null;
   this.sun=light?V.norm(light.direction):[...this.studioSun];
   this.lightDirty=true;this.request(true);
  }
  updateLight(){
   const context=!!this.state.surroundings;
   if(!this.lightDirty&&this.contextLightEnabled===context)return;
   this.contextLightEnabled=context;this.lightDirty=false;
   if(this.solarLight){
    const b=context?this.solarBounds.all:this.solarBounds.banks;
    const centre=b.min.map((v,i)=>(v+b.max[i])/2),up=Math.abs(this.sun[1])>.98?[0,0,1]:[0,1,0];
    const view=M.lookAt(V.add(centre,V.mul(this.sun,2000)),centre,up);
    const points=[];for(const x of [b.min[0],b.max[0]])for(const y of [b.min[1],b.max[1]])for(const z of [b.min[2],b.max[2]])points.push(M.transform(view,[x,y,z]));
    const min=[0,1,2].map(k=>Math.min(...points.map(p=>p[k]))),max=[0,1,2].map(k=>Math.max(...points.map(p=>p[k])));
    const near=Math.max(1,-max[2]-30),far=-min[2]+30;
    this.light=M.mul(M.ortho(min[0]-14,max[0]+14,min[1]-14,max[1]+14,near,far),view);
    this.solarShadowBias=.17/(far-near);
    this.solarShadowAudit={near,far,worldTexel:Math.max(max[0]-min[0]+28,max[1]-min[1]+28)/this.shadowSize,bounds:b,sun:[...this.sun]};
   }else{
    this.light=context?M.mul(M.ortho(-520,520,-520,520,1,1900),M.lookAt(V.add(V.mul(this.sun,850),[-40,0,10]),[-40,10,10])):M.mul(M.ortho(-245,245,-245,245,1,950),M.lookAt(V.mul(this.sun,430),[0,10,0]));
   }
   this.shadowDirty=true;
  }
  render(){
   this.pending=false;const gl=this.gl,s=this.state,solar=this.solarLight;
   this.updateLight();this.cameraMatrix();
   const useShadows=this.shadowAvailable&&(solar?solar.direct>.0001:s.shadows);
   if(this.shadowDirty&&useShadows){
    gl.bindFramebuffer(gl.FRAMEBUFFER,this.shadowFBO);gl.viewport(0,0,this.shadowSize,this.shadowSize);gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.3,2.);this.uniformsFor(this.depth,this.light);this.drawMeshes(this.depth);
    gl.disable(gl.POLYGON_OFFSET_FILL);gl.bindFramebuffer(gl.FRAMEBUFFER,null);this.shadowDirty=false;
   }
   gl.viewport(0,0,this.canvas.width,this.canvas.height);
   const bg=solar?solar.background:this.fp?[.83,.88,.89]:[.918,.923,.896];gl.clearColor(...bg,1);
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);this.uniformsFor(this.main,this.vp);
   gl.uniform3fv(this.u(this.main,'uEye'),this.eye);gl.uniform3fv(this.u(this.main,'uSun'),this.sun);
   gl.uniform1i(this.u(this.main,'uMode'),s.mode);gl.uniform1i(this.u(this.main,'uSelected'),s.selected);gl.uniform1i(this.u(this.main,'uShadows'),useShadows);
   gl.uniform1f(this.u(this.main,'uExposure'),s.exposure);gl.uniform1f(this.u(this.main,'uFogOffset'),this.fogOffset);
   gl.uniform1i(this.u(this.main,'uSolar'),!!solar);
   gl.uniform1i(this.u(this.main,'uWindowLights'),!!solar&&solar.windowLightsActive===true);
   gl.uniform3fv(this.u(this.main,'uSunColor'),solar?.sunColor||[1,1,1]);gl.uniform3fv(this.u(this.main,'uSkyColor'),solar?.skyColor||[1,1,1]);gl.uniform3fv(this.u(this.main,'uBackground'),bg);
   gl.uniform1f(this.u(this.main,'uDirect'),solar?.direct??.48);gl.uniform1f(this.u(this.main,'uAmbient'),solar?.ambient??.42);
   gl.uniform1f(this.u(this.main,'uShadowBias'),this.solarShadowBias||.0005);gl.uniform1f(this.u(this.main,'uShadowTexel'),1/this.shadowSize);
   for(const [i,tex,name] of [[0,this.depthTex,'uShadow'],[1,this.planTex,'uPlanTex'],[2,this.labelTex,'uLabels']]){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tex);gl.uniform1i(this.u(this.main,name),i);}
   this.drawMeshes(this.main);if(this.onRender)this.onRender();
  }
  request(shadows=false){if(shadows)this.shadowDirty=true;if(!this.pending){this.pending=true;requestAnimationFrame(()=>this.render())}}
  project(p){let v=M.transform(this.vp,p),w=v[3];return {x:(v[0]/w*.5+.5)*this.canvas.clientWidth,y:(-.5*v[1]/w+.5)*this.canvas.clientHeight,z:v[2]/w,visible:w>0&&Math.abs(v[0]/w)<1.1&&Math.abs(v[1]/w)<1.1&&Math.abs(v[2]/w)<1.01}}
  ray(px,py){let c=this.cam,forward=V.norm(V.sub(this.viewTarget,this.eye)),right=V.norm(V.cross(forward,[0,1,0])),up=V.cross(right,forward),aspect=this.canvas.clientWidth/this.canvas.clientHeight,nx=2*px/this.canvas.clientWidth-1,ny=1-2*py/this.canvas.clientHeight;if(c.ortho&&!this.fp)return {origin:V.add(this.eye,V.add(V.mul(right,nx*c.distance*aspect/2),V.mul(up,ny*c.distance/2))),direction:forward};let t=Math.tan((this.fp?this.fp.fov:42)*Math.PI/360);return {origin:this.eye,direction:V.norm(V.add(forward,V.add(V.mul(right,nx*t*aspect),V.mul(up,ny*t))))}}
 }
 Object.assign(U,{V,M,color,Scene,Renderer,earclip,primitive,windowLightingSelection});
})(window.UPB);
