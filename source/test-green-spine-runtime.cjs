'use strict';
const fs=require('fs'),vm=require('vm'),path=require('path'),crypto=require('crypto');
const root=path.resolve(__dirname,'..'),old=process.argv[2];if(!old)throw Error('Supply the extracted Boardwalk edition');
function load(r){const c={window:{},console,performance};vm.createContext(c);for(const f of ['data','engine','frontage','model','surroundings-data','surroundings','picking','unit-perspective'])vm.runInContext(fs.readFileSync(path.join(r,'js',f+'.js'),'utf8'),c);const U=c.window.UPB,m=U.buildModel();U.addSurroundings(m,c.window.UPB_SURROUNDINGS);return {U,m,D:c.window.UPB_DATA};}
const a=load(old),b=load(root),checks=[];
function check(test,pass,extra={}){checks.push({test,pass:!!pass,...extra});console.log((pass?'PASS ':'FAIL ')+test);if(!pass)throw Error(test);}
function hash(x){return crypto.createHash('sha256').update(Buffer.from(new Float64Array(x).buffer)).digest('hex');}
function inst(scene,fn){let all=[];for(const [key,arr]of Object.entries(scene.instances))for(let i=0;i<arr.length;i+=19)if(fn(arr.slice(i,i+19),key))all.push(...arr.slice(i,i+19));return hash(all);}
function stat(scene,fn,stripMaterials=false){let all=[];for(let i=0;i<scene.static.length;i+=15){const x=scene.static.slice(i,i+15);if(fn(x))all.push(...(stripMaterials?x.slice(0,8).concat(x.slice(12)):x));}return hash(all);}
const protectedCats=[1,2,3,4,5,6,7,10,13,14,15,16,17];
check('Residential, sky-garden, carpark, station and train instances unchanged',inst(a.m.scene,x=>protectedCats.includes(x[16]))===inst(b.m.scene,x=>protectedCats.includes(x[16])));
check('Protected static geometry unchanged',stat(a.m.scene,x=>protectedCats.includes(x[12]))===stat(b.m.scene,x=>protectedCats.includes(x[12])));
check('Every ground vertex, normal and UV is unchanged',stat(a.m.scene,x=>x[12]===0,true)===stat(b.m.scene,x=>x[12]===0,true));
check('All water vertices and materials unchanged',stat(a.m.scene,x=>x[12]===11)===stat(b.m.scene,x=>x[12]===11));
check('All opening audit entries unchanged',JSON.stringify(a.m.scene.windowAudit)===JSON.stringify(b.m.scene.windowAudit));
check('All selectable building bounds unchanged',JSON.stringify(a.m.scene.bounds)===JSON.stringify(b.m.scene.bounds));
check('Scene labels unchanged, including earlier removals',JSON.stringify(a.m.scene.labels)===JSON.stringify(b.m.scene.labels));
check('Active Banks upper surface uses grass instead of timber',b.m.scene.grassTrimAudit.surfaces.filter(s=>s.top>=0&&s.key.startsWith('banks')).every(s=>s.color==='#8c9761'&&s.material===4));
check('No active timber material remains on the Banks ground',!b.m.scene.static.some((x,i)=>i%15===11&&x===9&&b.m.scene.static[i+1]===0&&b.m.scene.static[i+2]===0));
const parts=b.m.scene.roadSpineAudit.sections.concat(b.m.context.audit.roadSpine.sections);
check('Both road sections rendered on the intended layers',parts.length===2&&parts.find(s=>s.key==='banks').layerId===0&&parts.find(s=>s.key==='vista').layerId===110);
const R=b.D.roadSpine,picker=new b.U.GeometryPicker(b.m.scene),state={surroundings:true,clip:180,isolate:0,trees:false,amenities:true,roof:true,plan:false};
let roadHits=[];
for(let i=4;i<R.centerline.length-3;i+=5){const p=R.centerline[i],h=picker.cast({origin:[p[0],2,p[1]],direction:[0,-1,0]},state,{maxDistance:4});roadHits.push(h?.category===9&&Math.abs(h.point[1]-R.topHeights[i])<.035);}
check('Actual down-rays hit the road throughout its length',roadHits.every(Boolean),{sampleCount:roadHits.length});
check('New road surfaces cannot be selected as flats',[0,110].every(block=>!b.U.UnitPerspective.prototype.valid.call({},{block,category:9,normal:[0,1,0]})));
let i=12,p=R.centerline[i];
const shown=picker.cast({origin:[p[0],1,p[1]],direction:[0,-1,0]},state,{maxDistance:3});const hidden=picker.cast({origin:[p[0],1,p[1]],direction:[0,-1,0]},{...state,surroundings:false},{maxDistance:3});
check('Vista tie-in hides with surroundings',shown?.block===110&&hidden?.block!==110);
i=R.sections[1].startIndex+30;p=R.centerline[i];
const banksHit=picker.cast({origin:[p[0],1,p[1]],direction:[0,-1,0]},{...state,surroundings:false},{maxDistance:3});
check('Banks continuation remains visible by default',banksHit?.category===9&&banksHit.block===0);
const groundTrunks=sc=>{const out=[];for(let i=0;i<sc.instances.cylinder.length;i+=19){const x=sc.instances.cylinder.slice(i,i+19);if(x[16]===8&&x[1]-x[7]/2<.5)out.push(x);}return out;};
const oldTrunks=groundTrunks(a.m.scene),newTrunks=groundTrunks(b.m.scene),newSet=new Set(newTrunks.map(x=>JSON.stringify(x))),oldSet=new Set(oldTrunks.map(x=>JSON.stringify(x)));const removed=oldTrunks.filter(x=>!newSet.has(JSON.stringify(x)));
check('Only planting in the link clearance corridor is removed',removed.length>0&&removed.every(x=>b.U.RoadSpine.plantExcluded([x[0],x[2]],4.5)),{treesRemoved:removed.length});
check('Existing trees elsewhere are not resampled',newTrunks.every(x=>oldSet.has(JSON.stringify(x))));
check('No remaining tree trunks grow on the road',newTrunks.every(x=>!b.U.RoadSpine.plantExcluded([x[0],x[2]],0)));
check('All rendered coordinates and metadata are finite',b.m.scene.static.every(Number.isFinite)&&Object.values(b.m.scene.instances).every(x=>x.every(Number.isFinite)));
fs.writeFileSync(path.join(root,'source/green-spine-runtime-tests.json'),JSON.stringify({passed:checks.length,tests:checks},null,2));console.log('COMPLETE',checks.length,'runtime/preservation checks');
