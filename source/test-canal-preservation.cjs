'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm'),crypto=require('crypto');
const root=path.resolve(__dirname,'..'),base=process.argv[2];if(!base)throw Error('Provide extracted previous Canal Edge Corrected package as comparison');
function build(r){const c={window:{},console,performance};vm.createContext(c);for(const name of ['data','engine','frontage','model','surroundings-data','surroundings','picking'])vm.runInContext(fs.readFileSync(path.join(r,'js',name+'.js'),'utf8'),c);const m=c.window.UPB.buildModel();c.window.UPB.addSurroundings(m,c.window.UPB_SURROUNDINGS);return {m,s:m.scene,U:c.window.UPB,data:c.window.UPB_SURROUNDINGS};}
const a=build(base),b=build(root),tests=[];const check=(test,pass)=>{tests.push({test,pass:!!pass});console.log((pass?'PASS ':'FAIL ')+test);if(!pass)throw Error(test)};
const digest=x=>crypto.createHash('sha256').update(Buffer.from(new Float64Array(x).buffer)).digest('hex');
function meshHash(scene,cat){const arr=[];for(const k of Object.keys(scene.instances)){const a=scene.instances[k];for(let i=0;i<a.length;i+=19)if(cat(a[i+16],a[i+17]))for(let j=0;j<19;j++)arr.push(a[i+j]);}for(let i=0;i<scene.static.length;i+=45)if(cat(scene.static[i+12],scene.static[i+13]))for(let j=0;j<45;j++)arr.push(scene.static[i+j]);return digest(arr);}
for(const [test,pred] of [
 ['Banks residential facades, cores and roof structures are unchanged',(c,id)=>id>0&&id<100&&c>=1&&c<=7],
 ['Vista and Glades building structures are unchanged',(c,id)=>id>=100&&c>=1&&c<=7],
 ['All three carpark structures are unchanged',c=>c===13],
 ['Level-34 interblock bridges are unchanged',c=>c===14],
 ['MRT viaduct and bridge structures are unchanged',c=>c===15],
 ['Six-car train geometry is unchanged',c=>c===16],
 ['Dover station and footbridge remain unchanged',c=>c===17]])check(test,meshHash(a.s,pred)===meshHash(b.s,pred));
check('Window schedules and count are unchanged',JSON.stringify(a.s.windowAudit)===JSON.stringify(b.s.windowAudit)&&b.s.windowAudit.length===5050);
check('Selectable building bounds are unchanged',JSON.stringify(a.s.bounds)===JSON.stringify(b.s.bounds));
check('Scene labels are unchanged',JSON.stringify(a.s.labels)===JSON.stringify(b.s.labels));
check('Removed transport labels are still absent',b.s.labels.every(l=>!/VIADUCT|COMMONWEALTH AVENUE WEST|GHIM MOH/i.test(l.text)));
check('Original surrounding-project blocks are unchanged',JSON.stringify(a.m.context.audit.blocks)===JSON.stringify(b.m.context.audit.blocks));
check('Dover alignment remains the previous alignment',JSON.stringify(a.m.context.audit.stations)===JSON.stringify(b.m.context.audit.stations));
for(const file of ['engine.js','picking.js','unit-perspective.js','frontage.js'])check(file+' unchanged',fs.readFileSync(path.join(root,'js',file),'utf8')===fs.readFileSync(path.join(base,'js',file),'utf8'));
check('Glades boundary routing data is unchanged',JSON.stringify(a.m.data.frontage)===JSON.stringify(b.m.data.frontage));
check('Renderer geometry is finite',Object.values(b.s.instances).every(x=>x.every(Number.isFinite))&&b.s.static.every(Number.isFinite));
check('Western canal audit confirms replacement',b.m.context.audit.westCanal.oldWaterRemoved===true&&b.m.context.audit.westCanal.treeCount===180);
fs.writeFileSync(path.join(root,'source/canal-preservation-tests.json'),JSON.stringify({passed:tests.length,tests},null,2));console.log('COMPLETE',tests.length,'preservation checks');
