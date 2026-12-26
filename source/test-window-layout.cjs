#!/usr/bin/env node
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm');
const root=path.resolve(__dirname,'..'),data=JSON.parse(fs.readFileSync(path.join(root,'source/model-data.json'),'utf8'));
let results=[];
function check(test,pass,detail={}){results.push({test,pass:!!pass,...detail});console.log((pass?'PASS ':'FAIL ')+test);if(!pass)throw new Error(test)}
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const distanceSegment=(p,a,b)=>{let dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy||1)));return Math.hypot(p[0]-a[0]-dx*t,p[1]-a[1]-dy*t)};
check('Seven blocks, 31 pairs and 62 unique flat stacks',Object.keys(data.blocks).length===7&&data.pairs.length===31&&new Set(data.pairs.flatMap(p=>p.units)).size===62);
check('Every paired wing has explicit opening data',data.pairs.every(p=>Array.isArray(p.windows)&&p.windows.length));
check('Outward opening counts retain the 4-room / 3-room templates',data.pairs.every(p=>p.windows.filter(o=>['W1','halfHeight'].includes(o.kind)).length===p.rooms*2));
check('Block 58C has 38 W1 groups in its complete typical-floor layout',data.pairs.filter(p=>p.block==='58C').reduce((n,p)=>n+p.windows.filter(o=>o.kind==='W1').length,0)===38);
check('All listed reference floors are explicit',JSON.stringify(data.windowReference.floors)===JSON.stringify([10,14,19,23,27,31]));
check('No outward opening faces a common corridor',data.pairs.every(p=>p.windows.filter(o=>['W1','halfHeight'].includes(o.kind)).every(o=>dot(o.normal,p.outward)>.60)));
check('No side openings are rendered',data.pairs.every(p=>p.windows.filter(o=>o.kind==='standard').length===0));
check('W1 openings retain the source approximate 0.30m parapet',data.pairs.every(p=>p.windows.filter(o=>o.kind==='W1').every(o=>o.sill===.3)));
check('Opening IDs are unique',(()=>{let a=data.pairs.flatMap(p=>p.windows.map(o=>o.id));return new Set(a).size===a.length})());
check('Every opening belongs to a unit in its paired wing',data.pairs.every(p=>p.windows.every(o=>p.units.includes(o.unit))));
check('Normals and tangents are orthonormal and all dimensions positive',data.pairs.every(p=>p.windows.every(o=>Math.abs(dot(o.normal,o.tangent))<1e-6&&Math.abs(Math.hypot(...o.normal)-1)<1e-6&&Math.abs(Math.hypot(...o.tangent)-1)<1e-6&&o.width>0&&o.height>0&&o.sill>=0)));
let maxDeviation=0;
for(let p of data.pairs)for(let o of p.windows){let d=Math.min(...p.outline.map((a,i)=>distanceSegment(o.position,a,p.outline[(i+1)%p.outline.length])))*data.map.metresPerPixel;maxDeviation=Math.max(maxDeviation,d)}
check('Opening centres lie on the existing regularised shell within 5cm',maxDeviation<.05,{maximumMetres:maxDeviation});
const context={window:{},console};vm.createContext(context);for(let file of ['data.js','engine.js','frontage.js','model.js'])vm.runInContext(fs.readFileSync(path.join(root,'js',file),'utf8'),context);
let model=context.window.UPB.buildModel(),scene=model.scene,audit=scene.windowAudit;
check('All generated geometry values are finite',Object.values(scene.instances).every(a=>a.every(Number.isFinite))&&scene.static.every(Number.isFinite));
check('Every generated glazing instance is linked to a scheduled opening',(()=>{let n=0;for(let a of Object.values(scene.instances))for(let i=0;i<a.length;i+=19)if(a[i+16]===2)n++;return n===audit.length})());
check('No residential glazing appears on the sky-terrace levels',audit.every(o=>o.level!==17&&o.level!==34));
check('Per-block first-residential and roof schedules are respected',audit.every(o=>{let p=data.pairs.find(p=>p.block===o.block&&p.units.join('/')===o.pair);return o.level>=p.firstResidential&&o.level<=p.storeys}));
check('Every directly referenced 58C floor contains 38 W1 openings',data.windowReference.floors.every(level=>audit.filter(o=>o.block==='58C'&&o.level===level&&o.kind==='W1').length===38));
check('Every directly referenced 58C floor retains 0 standard gable openings',data.windowReference.floors.every(level=>audit.filter(o=>o.block==='58C'&&o.level===level&&o.kind==='standard').length===0));
check('Inferred repeats are not presented as fully surveyed openings',data.pairs.filter(p=>p.block!=='58C').every(p=>p.windows.every(o=>o.sourceStatus.includes('inferred'))));
check('Model audit contains 4,346 full-height and 704 half-height openings; no side windows',scene.stats.fullHeightWindows===4346&&scene.stats.halfHeightWindows===704&&scene.stats.standardSideWindows===0);
check('All corridor-facing glazing has been removed',scene.stats.corridorWindows===0);
const report={tests:results,stats:scene.stats,totalGlazing:audit.length,limitations:['Counts are model audit counts, not verified estate totals.','Other blocks and unlisted floors use inferred repeats.','The pre-existing footprint and assumed heights limit positional precision.']};
if(process.argv.includes('--write'))fs.writeFileSync(path.join(root,'source/window-geometry-tests.json'),JSON.stringify(report,null,2));
console.log(JSON.stringify({passed:results.length,totalGlazing:audit.length},null,2));
