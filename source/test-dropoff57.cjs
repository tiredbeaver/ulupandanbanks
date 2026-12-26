/* Run: node source/test-dropoff57.cjs /path/to/previous/website */
'use strict';
const fs=require('fs'),vm=require('vm'),path=require('path'),crypto=require('crypto');
const root=path.resolve(__dirname,'..'),old=process.argv[2];if(!old)throw Error('Supply the preceding Green Road Spine edition');
function load(r){const c={window:{},console,performance};vm.createContext(c);for(const f of ['data','engine','frontage','model','surroundings-data','surroundings','picking','unit-perspective'])vm.runInContext(fs.readFileSync(path.join(r,'js',f+'.js'),'utf8'),c);const U=c.window.UPB,m=U.buildModel();U.addSurroundings(m,c.window.UPB_SURROUNDINGS);return {U,m,D:c.window.UPB_DATA};}
const a=load(old),b=load(root),d=b.U.Dropoff57,tests=[];
function check(test,pass,details={}){tests.push({test,pass:!!pass,...details});console.log((pass?'PASS ':'FAIL ')+test);if(!pass)throw Error(test);}
const hash=x=>crypto.createHash('sha256').update(Buffer.from(new Float64Array(x).buffer)).digest('hex');
function inst(s,fn){let out=[];for(const [type,arr] of Object.entries(s.instances))for(let i=0;i<arr.length;i+=19){const x=arr.slice(i,i+19);if(fn(x,type))out.push(...x);}return hash(out);}
function stat(s,fn){const out=[];for(let i=0;i<s.static.length;i+=45){const x=s.static.slice(i,i+45);if(fn(x))out.push(...x);}return hash(out);}
const same=(x,y)=>JSON.stringify(x)===JSON.stringify(y),close=(x,y,t=1e-9)=>Math.abs(x-y)<t;
check('The drop-off centre has not moved',close(d.center[0],a.m.W([788,608])[0])&&close(d.center[1],a.m.W([788,608])[1]));
check('Both radii are scaled to 80% of their previous values',close(d.radii[0],19.8*.8)&&close(d.radii[1],14.8*.8));
check('New pad dimensions are 31.68 m by 23.68 m',close(2*d.radii[0],31.68)&&close(2*d.radii[1],23.68));
function area(p){return Math.abs(p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-b[0]*a[1];},0)/2);}
const oldRing=Array.from({length:36},(_,i)=>{const t=i/36*Math.PI*2;return [d.center[0]+19.8*Math.cos(t),d.center[1]+14.8*Math.sin(t)];});
check('20% smaller linear dimensions produce 64% of previous pad area',close(area(d.polygon)/area(oldRing),.64));
check('The approach has exactly two points and is straight',d.approach.length===2);
check('The approach is exactly perpendicular to the rendered spine segment',close(d.tangent[0]*d.direction[0]+d.tangent[1]*d.direction[1],0)&&close(b.m.scene.dropoff57Audit.junctionAngleDegrees,90));
const A=d.spine[d.config.junction.segmentIndex],B=d.spine[d.config.junction.segmentIndex+1],u=d.config.junction.fraction;
check('The junction starts on the unmodified rendered spine',d.junction.every((x,i)=>close(x,A[i]+u*(B[i]-A[i]))));
check('The approach retains a 7.0 m two-way pavement width',d.config.approachWidth===7);
const eq=p=>p.reduce((s,v,k)=>s+((v-d.center[k])/d.radii[k])**2,0);
check('The road end overlaps the reduced pad rather than stopping short',eq(d.end)<1&&d.entryDistance>0);
const P=d.polygon,runs=P.flatMap((a,i)=>d.rimRuns(a,P[(i+1)%P.length]));
check('The perimeter stripe has an open entrance mouth',runs.reduce((s,r)=>s+Math.hypot(r[1][0]-r[0][0],r[1][1]-r[0][1]),0)<P.reduce((s,a,i)=>s+Math.hypot(a[0]-P[(i+1)%P.length][0],a[1]-P[(i+1)%P.length][1]),0)-5);
const protectedCats=[1,2,3,4,5,6,7,13,14,15,16,17];
check('All buildings, facades, sky bridges, carparks and MRT instances are unchanged',inst(a.m.scene,x=>protectedCats.includes(x[16]))===inst(b.m.scene,x=>protectedCats.includes(x[16])));
check('All protected static building and infrastructure geometry is unchanged',stat(a.m.scene,x=>protectedCats.includes(x[12]))===stat(b.m.scene,x=>protectedCats.includes(x[12])));
check('All accepted ground-plate meshes and materials are unchanged',stat(a.m.scene,x=>x[12]===0)===stat(b.m.scene,x=>x[12]===0)&&inst(a.m.scene,x=>x[16]===0)===inst(b.m.scene,x=>x[16]===0));
check('The 30 m waterbody is unchanged',stat(a.m.scene,x=>x[12]===11)===stat(b.m.scene,x=>x[12]===11));
check('Every Vista, Glades and retained-park instance is unchanged',inst(a.m.scene,x=>x[17]>=100)===inst(b.m.scene,x=>x[17]>=100));
check('Every optional-context triangle is unchanged',stat(a.m.scene,x=>x[13]>=100)===stat(b.m.scene,x=>x[13]>=100));
check('The continuous three-development road link data is unchanged',same(a.D.roadSpine,b.D.roadSpine));
check('Every window and unit assignment is unchanged',same(a.m.scene.windowAudit,b.m.scene.windowAudit));
check('Selectable building bounds and labels are unchanged',same(a.m.scene.bounds,b.m.scene.bounds)&&same(a.m.scene.labels,b.m.scene.labels));
// Name-scoped shelter scaling: all other amenities must retain identical records.
const target=(x,z)=>Math.hypot(x-d.center[0],z-d.center[1])<8;
check('All other amenities, including the Vista and 58 drop-offs, are unchanged',inst(a.m.scene,x=>x[16]===10&&!target(x[0],x[2]))===inst(b.m.scene,x=>x[16]===10&&!target(x[0],x[2]))&&stat(a.m.scene,x=>x[12]===10&&!target(x[0],x[2]))===stat(b.m.scene,x=>x[12]===10&&!target(x[0],x[2])));
const roofs=s=>{const v=[];for(let i=0;i<s.static.length;i+=15){const x=s.static.slice(i,i+15);if(x[12]===10&&close(x[1],3.95)&&target(x[0],x[2]))v.push(x);}return v;};
const or=roofs(a.m.scene),nr=roofs(b.m.scene);
check('The named drop-off canopy is 20% smaller horizontally with unchanged roof height',or.length===nr.length&&or.every((v,i)=>close(nr[i][0],d.center[0]+.8*(v[0]-d.center[0]))&&close(nr[i][2],d.center[1]+.8*(v[2]-d.center[1])))&&nr.every(x=>close(x[1],3.95)));
const getTrees=s=>{const out=[];for(let i=0;i<s.instances.cylinder.length;i+=19){const v=s.instances.cylinder.slice(i,i+19);if(v[16]===8&&v[1]-v[7]/2<.5)out.push(v);}return out;};
const ot=getTrees(a.m.scene),nt=getTrees(b.m.scene),ns=new Set(nt.map(JSON.stringify)),os=new Set(ot.map(JSON.stringify)),removed=ot.filter(x=>!ns.has(JSON.stringify(x)));
check('No trees elsewhere in the model have been resampled',nt.every(x=>os.has(JSON.stringify(x))));
check('Any removed trees were within the new approach clearance',removed.every(x=>d.plantExcluded([x[0],x[2]],5)),{removedTreeCount:removed.length});
check('No tree trunks occupy the new approach',nt.every(x=>!d.plantExcluded([x[0],x[2]],0)));
const picker=new b.U.GeometryPicker(b.m.scene),state={surroundings:true,clip:180,isolate:0,trees:false,amenities:true,roof:true,plan:false};
const hits=[];
for(let s=4;s<d.approachLength-.5;s+=1.5)for(const side of [-2.9,0,2.9]){
 const p=[d.junction[0]+d.direction[0]*s-d.direction[1]*side,d.junction[1]+d.direction[1]*s+d.direction[0]*side];
 const h=picker.cast({origin:[p[0],1,p[1]],direction:[0,-1,0]},state,{maxDistance:2});hits.push(h?.category===9&&Math.abs(h.point[1]-.135)<.05);
}
check('Down-rays hit continuous new pavement across both lanes',hits.every(Boolean),{sampleCount:hits.length});
check('The spur cannot be selected as a flat',!b.U.UnitPerspective.prototype.valid.call({},{block:0,category:9,normal:[1,0,0]}));
check('All generated geometry is finite',b.m.scene.static.every(Number.isFinite)&&Object.values(b.m.scene.instances).every(a=>a.every(Number.isFinite)));
for(const f of ['index.html','css/style.css','js/engine.js','js/frontage.js','js/surroundings.js','js/unit-perspective.js','js/picking.js','js/app.js'])check(f+' remains byte-for-byte unchanged',fs.readFileSync(path.join(old,f)).equals(fs.readFileSync(path.join(root,f))));
fs.writeFileSync(path.join(root,'source/dropoff57-runtime-tests.json'),JSON.stringify({tests,passed:tests.length,audit:b.m.scene.dropoff57Audit},null,2));
fs.writeFileSync(path.join(root,'source/dropoff57-world.json'),JSON.stringify({center:d.center,radii:d.radii,polygon:d.polygon,approach:d.approach,spine:d.spine,tangent:d.tangent,direction:d.direction,width:d.config.approachWidth,entryDistance:d.entryDistance,approachLength:d.approachLength},null,2));
console.log('COMPLETE '+tests.length+' checks');
