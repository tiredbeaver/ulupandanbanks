/* Run with Node; optional first argument is the extracted previous edition. */
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm'),crypto=require('crypto');
const root=path.resolve(__dirname,'..'),previous=process.argv[2],tests=[];
function check(test,pass,detail={}){tests.push({test,pass:!!pass,...detail});console.log((pass?'PASS ':'FAIL ')+test);if(!pass)throw Error(test);}
function build(r){const c={window:{},console,performance,Date};vm.createContext(c);for(const f of ['data','engine','frontage','model','surroundings-data','surroundings','solar'])vm.runInContext(fs.readFileSync(path.join(r,'js',f+'.js'),'utf8'),c);const U=c.window.UPB,m=U.buildModel();U.addSurroundings(m,c.window.UPB_SURROUNDINGS);return {U,m};}
const {U,m}=build(root),S=U.Solar;
const hash=x=>crypto.createHash('sha256').update(Buffer.from(new Float64Array(x).buffer)).digest('hex');
const before=Object.fromEntries(Object.entries(m.scene.instances).map(([k,a])=>[k,hash(a)]));
const lights=U.windowLightingSelection(m.scene),again=U.windowLightingSelection(m.scene);
check('Lighting selection never modifies the source geometry',Object.entries(m.scene.instances).every(([k,a])=>hash(a)===before[k]));
check('Repeated construction selects identical window indices',JSON.stringify(lights.selected)===JSON.stringify(again.selected));
check('All 12 residential blocks receive a fixed selection',lights.byBlock.length===12);
for(const b of lights.byBlock)check('Block '+b.block+' illuminates rounded 20% of its glazing',b.illuminated===Math.round(b.total*.2),b);
check('Whole-neighbourhood illuminated fraction is within 0.1 percentage points of 20%',Math.abs(lights.fraction-.2)<.001,{total:lights.total,illuminated:lights.illuminated,fraction:lights.fraction});
check('Banks has exactly 1010 selected out of 5050 existing glazings',lights.byBlock.filter(b=>b.block<100).reduce((a,b)=>a+b.illuminated,0)===1010&&lights.byBlock.filter(b=>b.block<100).reduce((a,b)=>a+b.total,0)===5050);
check('Every selected instance is residential glazing, not train/HMC/glazed core',lights.selected.every(e=>{const a=m.scene.instances[e.type],i=e.index*19;return e.type==='box'&&a[i+15]===1&&a[i+16]===2&&a[i+17]>0;}));
check('There are no duplicate selected indices',new Set(lights.selected.map(e=>e.type+':'+e.index)).size===lights.selected.length);
check('All window flags are binary and masks match instance lengths',Object.entries(m.scene.instances).every(([k,a])=>lights.masks[k].length===a.length/19&&Array.from(lights.masks[k]).every(v=>v===0||v===1)));
const windows=m.scene.windowAudit;
check('Half-height and unchanged central full-height low-rise windows remain eligible',lights.selected.some(e=>e.block===5&&m.scene.instances.box[e.index*19+7]===1.2)&&lights.selected.some(e=>e.block===5&&m.scene.instances.box[e.index*19+7]===2.4));
check('All 704 half-height low-rise openings are preserved',windows.filter(w=>w.height===1.2).length===704);
for(const [minute,want] of [[419,false],[420,true],[450,true],[480,true],[481,false],[485,false],[960,false],[1079,false],[1080,true],[1110,true],[1140,true],[1141,false]])check('Time gate at '+minute+' minutes is '+want,S.windowLightsAt(minute)===want);
check('Non-finite / nonnumeric time values cannot switch lights on',[NaN,Infinity,-Infinity,undefined,null,'420'].every(m=>S.windowLightsAt(m)===false));
check('All 1740 month/slider combinations use the same inclusive time rule',Array.from({length:12},(_,i)=>i+1).every(month=>Array.from({length:145},(_,i)=>420+i*5).every(minutes=>S.sample(month,minutes).lighting.windowLightsActive===((minutes>=420&&minutes<=480)||(minutes>=1080&&minutes<=1140)))));
check('Default April 4pm has no apartment lights',!S.sample().lighting.windowLightsActive);
check('Window schedule is independent of daylight/horizon',S.sample(1,420).lighting.windowLightsActive&&S.sample(4,1140).lighting.windowLightsActive);
const box=new U.Scene();for(let i=0;i<5;i++)box.box([i*5,1,0],[2,2,.06],'#344246',2,1,1);
check('Five-window fixture chooses exactly one glazing',U.windowLightingSelection(box).illuminated===1);
if(previous){
 const a=build(previous);
 for(const k of Object.keys(m.scene.instances))check('Previous '+k+' geometry is byte-identical',hash(m.scene.instances[k])===hash(a.m.scene.instances[k]));
 check('All previous static vertices remain byte-identical',hash(m.scene.static)===hash(a.m.scene.static));
 for(const k of ['labels','bounds','unitByInstance','windowAudit','skyGardenAudit','dropoff57cAudit'])check('Preserved '+k,JSON.stringify(m.scene[k])===JSON.stringify(a.m.scene[k]));
 check('Context geometry audits, HMC, roads and station unchanged',JSON.stringify(m.context.audit)===JSON.stringify(a.m.context.audit));
 const newSample=S.sample(4,450).lighting,oldSample=a.U.Solar.sample(4,450).lighting;
 check('Sun position, colours, intensity and ambient light unchanged',Object.keys(oldSample).every(k=>JSON.stringify(oldSample[k])===JSON.stringify(newSample[k])));
 for(const f of ['js/data.js','js/model.js','js/frontage.js','js/surroundings-data.js','js/surroundings.js','js/app.js','js/picking.js','js/unit-perspective.js'])check(f+' is byte-identical',fs.readFileSync(path.join(root,f)).equals(fs.readFileSync(path.join(previous,f))));
}
fs.writeFileSync(path.join(root,'source/window-lighting-geometry-tests.json'),JSON.stringify({tests,passed:tests.length,selection:{total:lights.total,illuminated:lights.illuminated,fraction:lights.fraction,byBlock:lights.byBlock},limitations:'Shader pixel and interaction checks are separate.'},null,2));
console.log('COMPLETE',tests.length,'checks',JSON.stringify(lights.byBlock));
