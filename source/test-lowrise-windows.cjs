/* Run: node source/test-lowrise-windows.cjs /path/to/previous/extracted/site */
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm'),crypto=require('crypto');
const root=path.resolve(__dirname,'..'),previous=process.argv[2];
if(!previous)throw Error('Supply the unchanged Canal Trough Fixed website for comparison.');
const tests=[];
function check(test,pass,detail){tests.push({test,pass:!!pass,...(detail===undefined?{}:{detail})});console.log((pass?'PASS ':'FAIL ')+test);if(!pass)throw Error(test);}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),eq=(a,b)=>Math.abs(a-b)<1e-8;
function load(dir){let ctx={window:{},console,performance};vm.createContext(ctx);for(const file of ['data','engine','frontage','model','surroundings-data','surroundings','picking','unit-perspective'])vm.runInContext(fs.readFileSync(path.join(dir,'js',file+'.js'),'utf8'),ctx);const U=ctx.window.UPB,m=U.buildModel();U.addSurroundings(m,ctx.window.UPB_SURROUNDINGS);return {U,m};}
const old=load(previous),now=load(root),D=now.m.data,S=now.m.scene,prior=old.m.scene,rule=D.lowRiseWindowRule,low=new Set(rule.blocks);
const hash=a=>crypto.createHash('sha256').update(Buffer.from(new Float64Array(a).buffer)).digest('hex');
const oldOpen=new Map(old.m.data.pairs.flatMap(p=>p.windows).map(o=>[o.id,o]));
check('Rule applies to exactly 58A, 58B, 57B and 57C',same(rule.blocks,['58A','58B','57B','57C']));
check('Four paired wings per short block; sixteen pairs in total',rule.schedule.length===16&&[...low].every(b=>D.pairs.filter(p=>p.block===b).length===4));
const counts={};
for(const b of low){
 const pairs=D.pairs.filter(p=>p.block===b),a=S.windowAudit.filter(w=>w.block===b);
 const central=rule.schedule.filter(p=>p.block===b).flatMap(p=>p.centralUnchangedOpeningIds);
 check(b+': exactly two central full-height windows per pair',pairs.every(p=>p.windows.filter(w=>w.kind==='W1').length===2&&p.windows.filter(w=>w.kind==='W1').every(w=>central.includes(w.id))));
 check(b+': central openings are the actual middle two after projection',pairs.every(p=>{const a=p.angle*Math.PI/180,u=[Math.cos(a),Math.sin(a)],w=[...p.windows].sort((a,b)=>u[0]*(a.position[0]-b.position[0])+u[1]*(a.position[1]-b.position[1]));return w.slice(w.length/2-1,w.length/2+1).every(w=>central.includes(w.id)&&w.room==='living / dining');}));
 check(b+': both recessed central windows remain byte-for-byte unchanged',pairs.every(p=>p.windows.filter(w=>central.includes(w.id)).every(w=>same(w,oldOpen.get(w.id)))));
 check(b+': other windows have half-height glass and original head levels',pairs.every(p=>p.windows.filter(w=>!central.includes(w.id)).every(w=>w.kind==='halfHeight'&&eq(w.height,oldOpen.get(w.id).height/2)&&eq(w.sill+w.height,oldOpen.get(w.id).sill+oldOpen.get(w.id).height))));
 check(b+': every occupied level has the corrected glazing',pairs.every(p=>Array.from({length:p.storeys-p.firstResidential+1},(_,i)=>p.firstResidential+i).every(f=>{let w=a.filter(w=>w.pair===p.units.join('/')&&w.level===f);return w.length===p.windows.length&&w.filter(w=>w.kind==='W1').length===2&&w.filter(w=>w.kind==='halfHeight').length===p.windows.length-2;})));
 counts[b]={full:a.filter(w=>w.kind==='W1').length,half:a.filter(w=>w.kind==='halfHeight').length};
}
check('704 glazing instances shortened, 256 central low-rise instances retained',S.windowAudit.filter(w=>w.kind==='halfHeight').length===704&&S.windowAudit.filter(w=>low.has(w.block)&&w.kind==='W1').length===256,counts);
check('Model still has 5,050 total glazing instances with correct separate counts',S.windowAudit.length===5050&&S.stats.fullHeightWindows===4346&&S.stats.halfHeightWindows===704);
check('No side or corridor windows reintroduced',S.stats.standardSideWindows===0&&S.stats.corridorWindows===0);
check('All original opening widths, positions in plan, directions and unit IDs retained',D.pairs.every(p=>p.windows.every(w=>['id','position','width','normal','tangent','unit','face','edgeIndices'].every(k=>same(w[k],oldOpen.get(w.id)[k])))));
check('High-rise Banks opening schedules unchanged',D.pairs.filter(p=>!low.has(p.block)).every(p=>same(p.windows,old.m.data.pairs.find(q=>q.block===p.block&&same(q.units,p.units)).windows)));
const differences=[];let changedGlass=0;
for(const type of Object.keys(S.instances)){
 const a=prior.instances[type],b=S.instances[type];check(type+' instance count unchanged',a.length===b.length);
 for(let i=0;i<a.length;i+=19){const fields=[];for(let j=0;j<19;j++)if(a[i+j]!==b[i+j])fields.push(j);
  if(fields.length){differences.push({type,row:i/19,category:b[i+16],block:b[i+17],fields});if(b[i+16]===2)changedGlass++;}
 }
}
const lowIds=new Set([...low].map(b=>D.blocks[b].id));
check('Only low-rise glass/frame vertical positions and heights change',differences.length>0&&differences.every(d=>d.type==='box'&&[2,3].includes(d.category)&&lowIds.has(d.block)&&d.fields.every(f=>[1,7].includes(f))),{changedInstances:differences.length});
check('Exactly 704 actual rendered glass boxes change',changedGlass===704);
check('Every static triangle remains unchanged, including solid walls and terrain',hash(prior.static)===hash(S.static));
check('All non-window instance geometry remains unchanged',Object.entries(S.instances).every(([type,b])=>{const a=prior.instances[type];for(let i=0;i<b.length;i+=19)if(!([2,3].includes(b[i+16])&&lowIds.has(b[i+17]))&&!same(a.slice(i,i+19),b.slice(i,i+19)))return false;return true;}));
check('Unit-instance metadata and labels unchanged',same(prior.unitByInstance,S.unitByInstance)&&same(prior.labels,S.labels));
check('Pickable wing bounds unchanged apart from their opening schedules',same(prior.bounds.map(({pair,...bounds})=>bounds),S.bounds.map(({pair,...bounds})=>bounds)));
check('Context models, Dover, H&MC and landscape audits unchanged',same(old.m.context.audit,now.m.context.audit));
check('Canal trough dimensions, profile and clear base unchanged',same(old.U.Canal.profile,now.U.Canal.profile)&&same(old.m.data.canalNetwork,now.m.data.canalNetwork));
check('All generated geometry is finite',S.static.every(Number.isFinite)&&Object.values(S.instances).every(a=>a.every(Number.isFinite)));
for(const f of ['index.html','css/style.css','js/engine.js','js/frontage.js','js/surroundings.js','js/surroundings-data.js','js/picking.js','js/unit-perspective.js','js/solar.js','js/sun-mode.js'])check(f+' is byte-for-byte unchanged',fs.readFileSync(path.join(root,f)).equals(fs.readFileSync(path.join(previous,f))));
// The unchanged underlying wall should replace the bottom half of the old glazing.
const picker=new now.U.GeometryPicker(S),mode=Object.create(now.U.UnitPerspective.prototype);mode.model=now.m;
const state={isolate:0,clip:180,trees:false,amenities:true,roof:true,plan:false,surroundings:false};
const sampleHits=[];
for(const b of low){
 const p=D.pairs.find(p=>p.block===b),short=p.windows.find(w=>w.kind==='halfHeight'),central=p.windows.find(w=>w.kind==='W1'),floor=3;
 function ray(w,h){const q=now.m.W(w.position),n=w.normal,t=w.tangent,x=q[0]+t[0]*w.width*.18,z=q[1]+t[1]*w.width*.18;return picker.cast({origin:[x+n[0]*1.7,now.m.F(floor)+h,z+n[1]*1.7],direction:[-n[0],0,-n[1]]},state);}
 const glass=ray(short,2.1),solid=ray(short,.95),centralLow=ray(central,.95);
 sampleHits.push({block:b,halfGlass:glass?.category,halfBelow:solid?.category,centralLow:centralLow?.category});
 check(b+': ray hits glass in upper half and solid wall beneath',glass?.category===2&&solid?.category===1);
 check(b+': preserved central recess still has lower glazing',centralLow?.category===2);
 check(b+': shortened glass retains correct unit and level in perspective',glass&&mode.valid(glass)&&mode.describe(glass).unit===short.unit&&mode.describe(glass).level===floor);
}
check('Browser data matches canonical editable data',same(JSON.parse(fs.readFileSync(path.join(root,'source/model-data.json'),'utf8')),JSON.parse(fs.readFileSync(path.join(root,'js/data.js'),'utf8').replace(/^window.UPB_DATA=/,'').replace(/;\s*$/,''))));
fs.writeFileSync(path.join(root,'source/lowrise-window-tests.json'),JSON.stringify({tests,counts,changedInstances:differences.length,sampleHits,method:'Actual CPU mesh generation, numeric comparison with previous package, and ray intersection tests.'},null,2));
console.log('COMPLETE',tests.length,'checks');
