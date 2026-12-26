'use strict';
// Offline stack-assignment regression tests. Run: node source/test-unit-tooltip.cjs
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert');
const root=path.join(__dirname,'..'),context={window:{},console,performance};
vm.createContext(context);
for(const file of ['data.js','engine.js','frontage.js','model.js','picking.js','unit-perspective.js'])
 vm.runInContext(fs.readFileSync(path.join(root,'js',file),'utf8'),context,{filename:file});
const U=context.window.UPB,D=context.window.UPB_DATA,model=U.buildModel();
const mode=Object.create(U.UnitPerspective.prototype);mode.model=model;
const checks=[],test=(name,f)=>{f();checks.push({test:name,pass:true});console.log('PASS '+name);};
const hitFor=(pair,window,level,category=2)=>{
 const p=model.W(window.position),n=window.normal;
 return {block:D.blocks[pair.block].id,category,normal:[n[0],0,n[1]],
  point:[p[0]+n[0]*.072,model.F(level)+(category===1?.16:window.sill+window.height/2),p[1]+n[1]*.072]};
};
test('Individual footprints are present for all 62 stacks',()=>{
 assert.equal(Object.keys(D.unitOutlines).length,62);
 for(const pair of D.pairs)for(const unit of pair.units)assert.ok(D.unitOutlines[unit]?.length>=3);
});
test('All 5,050 modelled window openings resolve to their scheduled individual stack',()=>{
 let count=0;
 for(const pair of D.pairs)for(let level=pair.firstResidential;level<=pair.storeys;level++){
  if(pair.storeys>20&&[17,34].includes(level))continue;
  for(const w of pair.windows){const d=mode.describe(hitFor(pair,w,level));assert.equal(d.unit,w.unit,`${w.id}, L${level}`);assert.equal(d.block,pair.block);assert.equal(d.level,level);count++;}
 }
 assert.equal(count,5050);
});
test('Solid wall below each of the 234 window groups retains its stack number',()=>{
 let count=0;
 for(const pair of D.pairs)for(const w of pair.windows){
  const d=mode.describe(hitFor(pair,w,Math.max(pair.firstResidential,4),1));assert.equal(d.unit,w.unit,w.id);count++;
 }
 assert.equal(count,234);
});
test('Rotated and mirrored pairs retain individual assignments, including 313 and 315',()=>{
 const pair=D.pairs.find(p=>p.block==='58C'&&p.units.includes(315));
 for(const n of [313,315])for(const w of pair.windows.filter(w=>w.unit===n))
  assert.equal(mode.describe(hitFor(pair,w,23)).unit,n);
 for(const pair of D.pairs){const found=new Set(pair.windows.map(w=>mode.describe(hitFor(pair,w,Math.max(pair.firstResidential,4))).unit));assert.equal(found.size,2);}
});
test('Frame and fin points at scheduled window edges retain the unit label',()=>{
 for(const pair of D.pairs)for(const w of pair.windows){
  const h=hitFor(pair,w,Math.max(pair.firstResidential,4),3);h.unit=w.unit;
  h.point[0]+=w.tangent[0]*(w.width/2+.12);h.point[2]+=w.tangent[1]*(w.width/2+.12);
  assert.equal(mode.describe(h).unit,w.unit,w.id);
 }
});
test('Every glazing instance carries its individual unit without changing draw buffers',()=>{
 const boxes=model.scene.instances.box;let count=0;
 for(let i=0;i<boxes.length;i+=19)if(boxes[i+16]===2){
  const unit=model.scene.unitByInstance.box[i/19];assert.ok(Number.isInteger(unit));assert.ok(D.unitOutlines[unit]);count++;
 }
 assert.equal(count,5050);
});
test('Actual geometry ray hits preserve tagged window / frame unit identity',()=>{
 for(const category of [2,3]){
  const scene=new U.Scene();scene.box([0,20,0],[3,2.4,.1],'#ffffff',category,D.blocks['58C'].id);
  scene.unitByInstance={box:[315]};
  const picker=new U.GeometryPicker(scene),hit=picker.cast({origin:[0,20,10],direction:[0,0,-1]},
   {clip:180,isolate:0,trees:true,amenities:true,roof:true,plan:false});
  assert.equal(hit.unit,315);assert.equal(hit.category,category);
 }
});
test('Common cores / corridors never receive a residential unit label',()=>{
 for(const pair of D.pairs){const h=hitFor(pair,pair.windows[0],Math.max(pair.firstResidential,4),4);assert.equal(mode.describe(h).unit,null);}
});
test('Sky terraces at levels 17 and 34 remain unassigned',()=>{
 for(const pair of D.pairs.filter(p=>p.storeys>20))for(const level of [17,34]){
  if(level>pair.storeys)continue;
  assert.equal(mode.describe(hitFor(pair,pair.windows[0],level,3)).unit,null);
 }
});
test('Terrace edges remain unassigned even outside standard terrace levels',()=>{
 for(const pair of D.pairs)assert.equal(mode.describe(hitFor(pair,pair.windows[0],Math.max(pair.firstResidential,4),6)).unit,null);
});
test('Ground floors and delayed residential starts receive no false unit number',()=>{
 for(const pair of D.pairs)for(let level=1;level<pair.firstResidential;level++)
  assert.equal(mode.describe(hitFor(pair,pair.windows[0],level,1)).unit,null);
});
test('Roof / parapet bands do not inherit the highest residential unit number',()=>{
 for(const pair of D.pairs){const h=hitFor(pair,pair.windows[0],pair.storeys,3);h.point[1]=model.top(pair.storeys)+.1;assert.equal(mode.describe(h).unit,null);}
});
test('Shared unit boundaries do not arbitrarily select one stack',()=>{
 // Two adjoining outlines with a known party line, independent of raster gaps.
 const pair=D.pairs[0],m=Object.create(U.UnitPerspective.prototype);m.model=model;
 m.unitRegions=new Map([[pair.units[0],[[-4,-4],[0,-4],[0,4],[-4,4]]],
  [pair.units[1],[[0,-4],[4,-4],[4,4],[0,4]]]]);
 for(const z of [-3,0,3])assert.equal(m.unitAt({point:[0,20,z],category:1},pair),null);
 assert.equal(m.unitAt({point:[-1,20,0],category:1},pair),pair.units[0]);
 assert.equal(m.unitAt({point:[1,20,0],category:1},pair),pair.units[1]);
});
test('Missing individual outlines produce no guessed unit number',()=>{
 const pair=D.pairs[0],unit=pair.units[0],saved=D.unitOutlines[unit],m=Object.create(U.UnitPerspective.prototype);m.model=model;
 delete D.unitOutlines[unit];try{assert.equal(m.unitAt(hitFor(pair,pair.windows[0],4,1),pair),null);}finally{D.unitOutlines[unit]=saved;}
});
test('PNG annotation includes the same assigned unit number',()=>{
 mode.phase='view';mode.spot={block:'58C',unit:315,level:23,height:68.7};mode.renderer={fp:{yaw:0,fov:60}};
 assert.ok(mode.exportCaption().includes('BLK 58C / #315 / approx. L23'));
 mode.spot.unit=null;assert.ok(!mode.exportCaption().includes('#'));
});
test('Window-removal and corridor-glazing corrections are retained',()=>{
 assert.equal(model.scene.stats.fullHeightWindows,4346);assert.equal(model.scene.stats.halfHeightWindows,704);assert.equal(model.scene.stats.standardSideWindows,0);assert.equal(model.scene.stats.corridorWindows,0);
});
// Exercise the actual hover callback and its text / position updates without
// requiring a GPU or fabricating a successful WebGL browser render.
const element=()=>({textContent:'',hidden:true,style:{},dataset:{},classList:{toggle(){}},offsetWidth:300,offsetHeight:50});
const elements={unitHover:element(),unitMarker:element()},frames=[];
context.document={getElementById:id=>elements[id]};
context.requestAnimationFrame=callback=>{frames.push(callback);return frames.length;};
const hoverMode=Object.create(U.UnitPerspective.prototype);hoverMode.model=model;
hoverMode.renderer={canvas:{clientWidth:430,clientHeight:700}};hoverMode.phase='pick';
const pair315=D.pairs.find(p=>p.block==='58C'&&p.units.includes(315));
let current=hitFor(pair315,pair315.windows.find(w=>w.unit===315),23);
current.unit=315;hoverMode.at=()=>current;
const flush=()=>{while(frames.length)frames.shift()();};
test('Actual hover callback shows BLK 58C / #315 / approximate L23',()=>{
 hoverMode.hover(200,300);flush();
 assert.ok(elements.unitHover.textContent.includes('BLK 58C · #315 · approx. L23'));
 assert.equal(elements.unitHover.dataset.unit,'315');assert.equal(elements.unitHover.hidden,false);
});
test('Moving hover to the adjacent stack changes the number to #313',()=>{
 current=hitFor(pair315,pair315.windows.find(w=>w.unit===313),23);current.unit=313;
 hoverMode.hover(100,300);flush();assert.ok(elements.unitHover.textContent.includes('#313'));
 assert.ok(!elements.unitHover.textContent.includes('#315'));assert.equal(elements.unitHover.dataset.unit,'313');
});
test('Hover over a common core clears the previously displayed unit number',()=>{
 current={...current,category:4,unit:null};hoverMode.hover(100,300);flush();
 assert.ok(elements.unitHover.textContent.includes('no unit assigned'));
 assert.equal(elements.unitHover.dataset.unit,'');assert.ok(!/#\d/.test(elements.unitHover.textContent));
});
test('Tooltip placement is clamped inside the viewport using its measured size',()=>{
 hoverMode.hover(428,698);flush();
 assert.ok(parseFloat(elements.unitHover.style.left)+elements.unitHover.offsetWidth<=430-8);
 assert.ok(parseFloat(elements.unitHover.style.top)+elements.unitHover.offsetHeight<=700-8);
});
test('Moving off a residential facade does not retain a stale unit number',()=>{
 current=null;hoverMode.hover(200,600);flush();assert.equal(elements.unitHover.textContent,'Point at a residential façade');
 assert.equal(elements.unitHover.dataset.unit,'');assert.equal(elements.unitMarker.hidden,true);
});
test('Hover updates are inactive outside picking mode',()=>{
 hoverMode.phase='view';const text=elements.unitHover.textContent;hoverMode.hover(200,300);flush();assert.equal(elements.unitHover.textContent,text);
});
const report={revision:'unit-number-hover',passed:checks.length,checks,openingAssignmentsChecked:5050,wallPointsChecked:234};
if(process.argv.includes('--write'))fs.writeFileSync(path.join(__dirname,'unit-tooltip-geometry-tests.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({passed:checks.length,openingAssignmentsChecked:5050,wallPointsChecked:234}));
