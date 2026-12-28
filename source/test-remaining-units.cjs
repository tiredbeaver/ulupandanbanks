/* node source/test-remaining-units.cjs /path/to/previous/website */
'use strict';
const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert'),crypto=require('crypto');
const ROOT=path.resolve(__dirname,'..'),previous=process.argv[2],checks=[];
function check(name,ok,info){checks.push({test:name,pass:!!ok,...info});console.log((ok?'PASS ':'FAIL ')+name);if(!ok)throw Error(name);}
function load(root){const c={console,addEventListener:()=>{},removeEventListener:()=>{},document:{addEventListener:()=>{},removeEventListener:()=>{},hidden:false},performance:{now:()=>0},setTimeout,clearTimeout,setInterval,clearInterval,AbortController,URL,Map,Set,Uint8Array,Float32Array};c.window=c;vm.createContext(c);for(const f of ['data','engine','frontage','model','surroundings-data','surroundings','solar'])vm.runInContext(fs.readFileSync(path.join(root,'js',f+'.js'),'utf8'),c);return c;}
const c=load(ROOT);for(const f of ['availability-config','availability'])vm.runInContext(fs.readFileSync(path.join(ROOT,'js',f+'.js'),'utf8'),c);
const U=c.UPB,A=U.Availability,catalog=A.catalogue(c.UPB_DATA),m=U.buildModel();U.addSurroundings(m,c.UPB_SURROUNDINGS);
const hash=v=>crypto.createHash('sha256').update(JSON.stringify(v)).digest('hex');
check('Catalogue contains exactly 1,330 unique residential flats',catalog.total===1330);
check('Requested seven blocks appear in exact order',JSON.stringify(catalog.blockOrder)===JSON.stringify(['57A','57B','57C','57D','58A','58B','58C']));
for(const [block,b]of catalog.blocks){check(block+' total reconciles to source schedule',b.total===c.UPB_DATA.blocks[block].total);check(block+' stack columns are sorted ascending',b.stacks.every((x,i)=>i===0||x>b.stacks[i-1]));}
for(const block of ['57A','57D','58C']){check(block+' excludes sky terraces at 17 and 34',[...catalog.units.values()].filter(u=>u.block===block).every(u=>u.floor!==17&&u.floor!==34));}
check('Upper floors above the lower wings are not selectable',!catalog.units.has('58C/35/315')&&!catalog.units.has('58A/7/277'));
check('Delayed-start stacks begin at level 8, not level 2',!catalog.units.has('57A/7/201')&&catalog.units.has('57A/8/201')&&!catalog.units.has('58C/7/321')&&catalog.units.has('58C/8/321'));
const coverage=new Map();let allMappings=true;
for(const w of m.scene.windowAudit){const id=A.key(w.block,w.level,w.unit),u=catalog.units.get(id),i=w.instanceIndex*19,a=m.scene.instances.box;allMappings=allMappings&&!!u&&Number.isInteger(w.instanceIndex)&&a[i+15]===1&&a[i+16]===2&&a[i+17]===c.UPB_DATA.blocks[w.block].id&&m.scene.unitByInstance.box[w.instanceIndex]===w.unit;if(u)coverage.set(id,(coverage.get(id)||0)+1);}
check('Every Banks glazing instance has an explicit block/floor/stack owner',allMappings);
check('All 5,050 Banks glazing groups are mapped',m.scene.windowAudit.length===5050&&coverage.size===1330);
check('Each flat illuminates all and only its three or four scheduled windows',[...coverage].every(([id,n])=>n===catalog.units.get(id).rooms));
check('Half-height windows are also mapped',m.scene.windowAudit.filter(w=>w.kind==='halfHeight').length===704&&m.scene.windowAudit.filter(w=>w.kind==='halfHeight').every(w=>coverage.has(A.key(w.block,w.level,w.unit))));
check('Default empty records are unavailable',[...catalog.units.values()].every(u=>!A.snapshotValue({},u)));
for(const [v,w]of [[true,true],[false,false],['Available',true],['Unavailable',false],[{available:true},true],[{available:false},false],[{status:'Available'},true],[{status:'Unavailable'},false],[null,false],[{},false],[1,false],['unknown',false]])check('Record parsing '+JSON.stringify(v),A.available(v)===w);
let tree=A.applyEvent({},'put',{path:'/',data:{'58C':{'23':{'315':{available:true}}}}});check('Root SSE put loads a snapshot',A.snapshotValue(tree,catalog.units.get('58C/23/315')));
tree=A.applyEvent(tree,'patch',{path:'/58C/23/315',data:{available:false}});check('Nested SSE patch honours false',!A.snapshotValue(tree,catalog.units.get('58C/23/315')));
tree=A.applyEvent(tree,'patch',{path:'/',data:{'58A/3/281':{available:true},'58C/23/315':{available:true}}});check('Multipath SSE patch applies all affected cells',A.snapshotValue(tree,catalog.units.get('58A/3/281'))&&A.snapshotValue(tree,catalog.units.get('58C/23/315')));
tree=A.applyEvent(tree,'put',{path:'/58A/3/281',data:null});check('Deleted record becomes unavailable',!A.snapshotValue(tree,catalog.units.get('58A/3/281')));
let refused=false;try{A.applyEvent(tree,'put',{path:'/__proto__/polluted',data:true});}catch(e){refused=true;}check('Unsafe SSE paths cannot mutate object prototypes',refused&&{}.polluted===undefined);
const html=fs.readFileSync(path.join(ROOT,'index.html'),'utf8');check('Sidebar order is Sun, Remaining units, Explore a block, Representation',html.indexOf('id="sunSectionTitle"')<html.indexOf('id="remainingSectionTitle"')&&html.indexOf('id="remainingSectionTitle"')<html.indexOf('<h2>Explore a block</h2>')&&html.indexOf('<h2>Explore a block</h2>')<html.indexOf('<h2>Representation</h2>'));
check('Only four Viewpoint presets remain',(html.match(/class="preset(?: active)?"/g)||[]).length===4);
check('April 18:30 uses the existing solar calculation',U.Solar.sample(4,1110).lighting.minutes===1110&&U.Solar.sample(4,1110).lighting.windowLightsActive===true);
if(previous){const p=load(previous),old=p.UPB.buildModel();p.UPB.addSurroundings(old,p.UPB_SURROUNDINGS);
 for(const type of Object.keys(m.scene.instances))check(type+' scene geometry byte-for-byte preserved',hash(m.scene.instances[type])===hash(old.scene.instances[type]));
 check('All static triangles preserved',hash(m.scene.static)===hash(old.scene.static));check('All scene labels preserved',hash(m.scene.labels)===hash(old.scene.labels));check('All selectable bounds preserved',hash(m.scene.bounds)===hash(old.scene.bounds));check('Unit hover ownership unchanged',hash(m.scene.unitByInstance)===hash(old.scene.unitByInstance));
 check('Original Sun 20% lighting selection unchanged',hash(U.windowLightingSelection(m.scene))===hash(p.UPB.windowLightingSelection(old.scene)));
}
(async()=>{
 let database={},calls=[],failWrite=false,hold;const fetchImpl=async(url,o)=>{calls.push({url,method:o.method||'GET',body:o.body});if(o.method==='PATCH'){if(failWrite)return {ok:false,status:403};const parts=new URL(url).pathname.replace(/^\/availability\//,'').replace(/\.json$/,'');const v=JSON.parse(o.body);v.updatedAt=1234;database=A.applyEvent(database,'patch',{path:'/'+parts,data:v});return {ok:true,status:200,json:async()=>v};}return {ok:true,status:200,json:async()=>JSON.parse(JSON.stringify(database))};};
 const st=new A.AvailabilityStore({catalog,config:{databaseURL:'https://example.firebaseio.com',path:'availability',pollIntervalMs:999999},fetchImpl,EventSourceImpl:null});
 await st.start();check('Initial load performs no write or seed operation',calls.every(c=>c.method==='GET'));check('Null/empty snapshot permits editing after successful read',st.canEdit&&st.count()===0);
 await st.setAvailable('58C/23/315',true);check('Single-cell PATCH persists available',st.getValue('58C/23/315')&&st.count()===1&&calls.some(c=>c.method==='PATCH'&&c.url.endsWith('/availability/58C/23/315.json')));
 await st.setAvailable('58C/23/315',false);check('Second click persists explicit unavailable',!st.getValue('58C/23/315')&&database['58C']['23']['315'].available===false);
 let blocked=false;try{await st.setAvailable('58C/34/315',true);}catch(e){blocked=true;}check('Invalid/terrace units cannot be written',blocked);
 failWrite=true;let denied=false;try{await st.setAvailable('58A/3/281',true);}catch(e){denied=true;}check('Rejected write reverts optimistic illumination and disables further editing',denied&&!st.getValue('58A/3/281')&&st.pending.size===0&&st.writeDenied&&!st.canEdit);
 st.dispose();check('Disposing store closes listeners and timers',st.disposed&&st.listeners.size===0);
 fs.writeFileSync(path.join(ROOT,'source','remaining-geometry-tests.json'),JSON.stringify({checks,allPassed:checks.every(c=>c.pass)},null,2));console.log('COMPLETE',checks.length);
})().catch(e=>{console.error(e);process.exitCode=1;});
