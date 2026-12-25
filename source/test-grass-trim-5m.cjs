/* Run: node source/test-grass-trim-5m.cjs /path/to/previous/extracted/site */
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm'),crypto=require('crypto');
const root=path.resolve(__dirname,'..'),prev=process.argv[2];
if(!prev)throw Error('Supply the previous extracted Canal Overlay Fix website.');
const tests=[];function check(name,pass,details={}){tests.push({test:name,pass:!!pass,...details});console.log((pass?'PASS ':'FAIL ')+name);if(!pass)throw Error(name);}
function boot(dir){const ctx={window:{},console,performance};vm.createContext(ctx);for(const f of ['data','engine','frontage','model','surroundings-data','surroundings','picking','unit-perspective'])vm.runInContext(fs.readFileSync(path.join(dir,'js',f+'.js'),'utf8'),ctx);const U=ctx.window.UPB,m=U.buildModel();U.addSurroundings(m,ctx.window.UPB_SURROUNDINGS);return {U,m,D:ctx.window.UPB_DATA,S:ctx.window.UPB_SURROUNDINGS};}
const hash=a=>crypto.createHash('sha256').update(Buffer.from(new Float64Array(a).buffer)).digest('hex');
function filtered(a,stride,catAt,blockAt,pred){let out=[];for(let i=0;i<a.length;i+=stride)if(pred(a[i+catAt],a[i+blockAt]))out.push(...a.slice(i,i+stride));return out;}
function summary(q){const s=q.m.scene;return {
 inst:Object.fromEntries(Object.entries(s.instances).map(([k,v])=>[k,hash(filtered(v,19,16,17,c=>c!==8))])),
 static:hash(filtered(s.static,45,12,13,c=>c!==0)),otherGround:hash(filtered(s.static,45,12,13,(c,b)=>c===0&&b!==0&&b!==300)),
 labels:JSON.stringify(s.labels),bounds:JSON.stringify(s.bounds),windows:JSON.stringify(s.windowAudit),units:JSON.stringify(s.unitByInstance),
 frontage:JSON.stringify(q.D.frontage),canal:JSON.stringify(q.D.canalNetwork),context:JSON.stringify(q.S),sky:JSON.stringify(q.D.skyGarden)
};}
const old=summary(boot(prev)),q=boot(root),now=summary(q),s=q.m.scene,t=q.U.GrassTrim;
check('Five-metre world-space setback is the configured distance',t.data.setbackMetres===5);
check('Exactly two grass areas are targeted',Object.keys(t.data.removed).sort().join(',')==='banks,retainedPark');
check('Banks plateau, Banks infill and park use clipped meshes',Object.keys(t.data.surfaces).sort().join(',')==='banksInfill,banksSlab,retainedPark');
check('The Banks grass volume and top both use the clipped footprint',s.grassTrimAudit.surfaces.filter(x=>x.key==='banksSlab').length===2);
check('The separate Banks infill also uses the clipped footprint',s.grassTrimAudit.surfaces.some(x=>x.key==='banksInfill'));
check('The retained park is clipped on its existing optional layer',q.m.context.audit.grassTrim.surfaces.some(x=>x.key==='retainedPark'&&x.layerId===300));
check('All non-vegetation instances are byte-for-byte preserved',JSON.stringify(old.inst)===JSON.stringify(now.inst));
check('All non-ground triangles are byte-for-byte preserved',old.static===now.static);
check('Non-target ground meshes are byte-for-byte preserved',old.otherGround===now.otherGround);
check('The canal water mesh, alignment, 30m width and both-bank paths are unchanged',old.canal===now.canal);
check('Roads, rail corridor, boundary routes and frontage source data are unchanged',old.frontage===now.frontage);
check('Context source data including Dover alignment are unchanged',old.context===now.context);
check('The level-34 sky-garden source geometry is unchanged',old.sky===now.sky);
check('Scene labels are unchanged',old.labels===now.labels);
check('All selectable residential bounds are unchanged',old.bounds===now.bounds);
check('All 5050 window openings and instance-to-unit mappings are unchanged',old.windows===now.windows&&old.units===now.units&&s.stats.fullHeightWindows===5050);
check('There are still no side-window or corridor-window instances',s.stats.standardSideWindows===0&&s.stats.corridorWindows===0);
check('All generated instance and triangle values are finite',Object.values(s.instances).every(a=>a.every(Number.isFinite))&&s.static.every(Number.isFinite));
let violations=0;for(let i=0;i<s.instances.cylinder.length;i+=19){let a=s.instances.cylinder;if(a[i+16]!==8)continue;let b=a[i+17],root=a[i+1]-a[i+7]/2;if(root>.2||![0,300].includes(b))continue;if(t.removed([a[i],a[i+2]],b===300?'retainedPark':'banks'))violations++;}
check('No tree remains rooted in either removed grass strip',violations===0,{violations,removedTrees:[...(s.grassTrimAudit.removedTrees||[]),...(q.m.context.audit.grassTrim.removedTrees||[])].length});
check('Surroundings still start hidden',q.S.defaultVisible===false);
const pick=new q.U.GeometryPicker(s),state={surroundings:true,isolate:0,clip:180,trees:false,amenities:true,roof:true,plan:false};
const openings=s.windowAudit.filter(w=>w.block==='58C'&&w.unit===315&&w.level===23);
let hit=false;for(const w of openings){const r={origin:[w.position[0]+w.normal[0]*1.5,w.position[1],w.position[2]+w.normal[1]*1.5],direction:[-w.normal[0],0,-w.normal[1]]};const h=pick.cast(r,state,{maxDistance:2});if(h?.block===7&&q.U.UnitPerspective.prototype.valid.call({},h))hit=true;}
check('A real façade ray still reaches Banks unit #315',hit);
check('Trimmed context cannot be selected as an apartment',!q.U.UnitPerspective.prototype.valid.call({},{category:0,block:300,normal:[0,1,0]}));
const report={method:'Actual model generation in Node, previous-build geometry hashes and ray picking; not a browser render.',passed:tests.length,tests,areas:t.data.audit};
fs.writeFileSync(path.join(root,'source/grass-trim-runtime-tests.json'),JSON.stringify(report,null,2));console.log('COMPLETE '+tests.length+' runtime/preservation checks');
