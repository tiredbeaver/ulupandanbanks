'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm'),crypto=require('crypto');
const root=path.resolve(__dirname,'..'),base=process.argv[2];if(!base)throw Error('Provide the extracted previous Canal Realigned edition.');
function build(r){const c={window:{},console,performance};vm.createContext(c);for(const name of ['data','engine','frontage','model','surroundings-data','surroundings','picking'])vm.runInContext(fs.readFileSync(path.join(r,'js',name+'.js'),'utf8'),c);const m=c.window.UPB.buildModel();c.window.UPB.addSurroundings(m,c.window.UPB_SURROUNDINGS);return {m,s:m.scene,U:c.window.UPB,data:c.window.UPB_SURROUNDINGS};}
const a=build(base),b=build(root),tests=[];const check=(test,pass)=>{tests.push({test,pass:!!pass});console.log((pass?'PASS ':'FAIL ')+test);fs.writeFileSync(path.join(root,'source/canal30-preservation-tests.json'),JSON.stringify({passed:tests.filter(x=>x.pass).length,tests},null,2));if(!pass)throw Error(test)};
const digest=x=>crypto.createHash('sha256').update(Buffer.from(new Float64Array(x).buffer)).digest('hex');
function meshHash(scene,pred){const arr=[];for(const k of Object.keys(scene.instances)){const a=scene.instances[k];for(let i=0;i<a.length;i+=19)if(pred(a[i+16],a[i+17]))for(let j=0;j<19;j++)arr.push(a[i+j]);}for(let i=0;i<scene.static.length;i+=45)if(pred(scene.static[i+12],scene.static[i+13]))for(let j=0;j<45;j++)arr.push(scene.static[i+j]);return digest(arr);}
for(const [test,pred] of [
 ['Banks residential facades, cores and roof structures unchanged',(c,id)=>id>0&&id<100&&c>=1&&c<=7],
 ['Vista and Glades residential structures unchanged',(c,id)=>id>=100&&c>=1&&c<=7],
 ['All three carpark structures unchanged',c=>c===13],
 ['Level-34 interblock bridges unchanged',c=>c===14],
 ['MRT viaduct and track geometry unchanged',(c,id)=>c===15&&id!==210],
 ['Six-car train geometry unchanged',c=>c===16],
 ['Dover station and footbridge unchanged',c=>c===17],
 ['Banks rooftop planting unchanged',(c,id)=>c===8&&id>0&&id<100]])check(test,meshHash(a.s,pred)===meshHash(b.s,pred));
check('Window schedules and 5,050 outward opening count unchanged',JSON.stringify(a.s.windowAudit)===JSON.stringify(b.s.windowAudit)&&b.s.windowAudit.length===5050);
check('Selectable building bounds unchanged',JSON.stringify(a.s.bounds)===JSON.stringify(b.s.bounds));
check('Existing labels are unchanged, with no new transport labels',JSON.stringify(a.s.labels)===JSON.stringify(b.s.labels)&&b.s.labels.every(l=>!/VIADUCT|COMMONWEALTH AVENUE WEST|GHIM MOH/i.test(l.text)));
check('Dover station retains the plaza midpoint alignment',JSON.stringify(a.m.context.audit.stations)===JSON.stringify(b.m.context.audit.stations));
for(const file of ['engine.js','picking.js','unit-perspective.js'])check(file+' unchanged',fs.readFileSync(path.join(root,'js',file),'utf8')===fs.readFileSync(path.join(base,'js',file),'utf8'));
const r0=a.m.data.frontage.boundaryRoutes,r1=b.m.data.frontage.boundaryRoutes;
check('Ghim Moh Link carriageway alignments unchanged',JSON.stringify(r0.roadPolygons)===JSON.stringify(r1.roadPolygons)&&JSON.stringify(r0.roadAxis)===JSON.stringify(r1.roadAxis));
check('Frontage paths, cycle widths, road reserve and train settings unchanged',['medianOffset','centralReserveWidth','carriagewayWidth','buffer','train','segments'].every(k=>JSON.stringify(a.m.data.frontage[k])===JSON.stringify(b.m.data.frontage[k])));
check('All generated geometry values are finite',Object.values(b.s.instances).every(x=>x.every(Number.isFinite))&&b.s.static.every(Number.isFinite));
check('All three canal render sections report 30m width',b.s.canalAudit.waterWidth===30&&b.m.context.audit.canal.waterWidth===30&&b.s.canalAudit.segments.length+b.m.context.audit.canal.segments.length===3);
// Test actual generated surfaces, not just source coordinates.
const picker=new b.U.GeometryPicker(b.s),state={surroundings:true,trees:false,amenities:true,roof:true,clip:180,isolate:0,plan:false};
function down(st,off,y=1){const p=b.U.Canal.at(st,off);return picker.cast({origin:[p[0],y,p[1]],direction:[0,-1,0]},state,{maxDistance:10});}
for(const st of [50,280,630]){
 check('Actual water mesh stays clear across the full 30m at chainage '+st,[.03,7.5,15,22.5,29.97].every(o=>{let h=down(st,o);return h&&h.category===11&&Math.abs(h.point[1]+1.18)<1e-5}));
 check('Actual walk and cycle meshes exist on both banks at chainage '+st,[-2.1,-4.7,32.1,34.7].every(o=>{let h=down(st,o);return h&&h.category===9&&h.point[1]>.22}));
}
console.log('COMPLETE',tests.length,'preservation and rendered-mesh checks');
