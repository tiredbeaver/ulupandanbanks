#!/usr/bin/env node
'use strict';
const fs=require('fs'),vm=require('vm'),path=require('path'),crypto=require('crypto');
const root=path.resolve(__dirname,'..'),ctx={window:{},console,performance};vm.createContext(ctx);
for(const file of ['data','engine','frontage','model','surroundings-data','surroundings','picking'])vm.runInContext(fs.readFileSync(path.join(root,'js',file+'.js'),'utf8'),ctx);
const U=ctx.window.UPB,m=U.buildModel(),data=ctx.window.UPB_SURROUNDINGS,results=[];
function check(test,pass,details){results.push({test,pass:!!pass,...details});console.log((pass?'PASS ':'FAIL ')+test);if(!pass)throw Error(test);}
const hash=a=>crypto.createHash('sha256').update(Buffer.from(new Float64Array(a).buffer)).digest('hex');
const initial={instances:Object.fromEntries(Object.entries(m.scene.instances).map(([k,a])=>[k,{length:a.length,hash:hash(a)}])),static:{length:m.scene.static.length,hash:hash(m.scene.static)},bounds:m.scene.bounds.length,windows:JSON.stringify(m.scene.windowAudit)};
const c=U.addSurroundings(m,data),s=m.scene;
check('Surroundings default to hidden in data and renderer',data.defaultVisible===false&&fs.readFileSync(path.join(root,'js/engine.js'),'utf8').includes('surroundings:false'));
check('Banks instances remain byte-for-byte unchanged',Object.entries(initial.instances).every(([k,old])=>hash(s.instances[k].slice(0,old.length))===old.hash));
check('Banks static geometry remains byte-for-byte unchanged',hash(s.static.slice(0,initial.static.length))===initial.static.hash);
check('Banks window and unit schedules remain unchanged',initial.windows===JSON.stringify(s.windowAudit)&&s.stats.fullHeightWindows===4346&&s.stats.halfHeightWindows===704&&s.stats.standardSideWindows===0&&s.stats.corridorWindows===0);
check('No new selectable bounds were introduced',s.bounds.length===initial.bounds&&s.bounds.every(b=>b.block>0&&b.block<100));
check('Five context blocks in two projects',c.audit.blocks.length===5&&data.projects.length===2);
check('23 traced context wings cover 44 flat stacks',c.audit.wings.length===23&&c.audit.wings.reduce((n,w)=>n+w.units.length,0)===44);
check('Vista storeys: 64A 45, 65A 34, 65B 45',JSON.stringify(c.audit.blocks.filter(b=>b.project==='vista').map(b=>b.levels))===JSON.stringify([[45],[34],[45]]));
check('Glades contains 34/43-storey stepped wings in both blocks',c.audit.blocks.filter(b=>b.project==='glades').every(b=>JSON.stringify(b.levels)==='[34,43]'));
check('Context sky terraces follow levels 18 / 35, not Banks 17 / 34',c.audit.wings.every(w=>JSON.stringify(w.terraces)===JSON.stringify(w.storeys===34?[18]:[18,35])));
check('Source unit schedules reconcile to 890 Vista flats and 732 Glades flats',data.projects.every(p=>p.wings.reduce((n,w)=>n+Object.values(w.residentialLevels).reduce((a,levels)=>a+levels.length,0),0)===(p.key==='vista'?890:732)));
check('Vista carpark 61 has five levels; Glades carpark 55 has four',JSON.stringify(c.audit.carparks.map(p=>[p.block,p.storeys]))===JSON.stringify([['61',5],['55',4]]));
check('Core accents use red for Vista and green for Glades',c.audit.blocks.every(b=>b.accent===(b.project==='vista'?'#a35442':'#42745b')));
check('Vista is west of Banks; Glades is east',c.audit.blocks.filter(b=>b.project==='vista').every(b=>b.core[0]<-100)&&c.audit.blocks.filter(b=>b.project==='glades').every(b=>b.core[0]>100));
check('Retained park is a separate planted context feature',c.audit.park.footprint.length>=8&&c.audit.park.treeCount>50);
check('Every appended instance is tagged as context',Object.entries(initial.instances).every(([k,old])=>{let a=s.instances[k];for(let i=old.length;i<a.length;i+=19)if(a[i+17]<100)return false;return true;}));
check('Every appended triangle is tagged as context',(()=>{for(let i=initial.static.length;i<s.static.length;i+=45)if(s.static[i+13]<100)return false;return true;})());
check('All geometry values are finite',Object.values(s.instances).every(a=>a.every(Number.isFinite))&&s.static.every(Number.isFinite));
check('Context labels are non-interactive, not block / stack controls',s.labels.filter(l=>l.block>=100).every(l=>l.kind==='context'));
check('Re-adding context is idempotent',U.addSurroundings(m,data)===c&&s.stats.contextInstances===c.audit.instanceCount);
const picker=new U.GeometryPicker(s),state={surroundings:true,isolate:0,clip:180,trees:false,amenities:true,roof:true,plan:false};
// Test genuine context surfaces with rays from their exterior edge midpoints.
let hits=[];
for(const wing of c.audit.wings){const p=wing.footprint,y=60;const area=p.reduce((n,a,i)=>{let b=p[(i+1)%p.length];return n+a[0]*b[1]-b[0]*a[1];},0),sign=area>0?1:-1;
 for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);if(len<1)continue;
  const n=[sign*dz/len,-sign*dx/len],ray={origin:[(a[0]+b[0])/2+n[0]*2,y,(a[1]+b[1])/2+n[1]*2],direction:[-n[0],0,-n[1]]};
  const hit=picker.cast(ray,state,{maxDistance:3});if(hit?.block===wing.id){hits.push({ray,hit});break;}
 }
}
check('All 23 context wings can obstruct rays when shown',hits.length===23,{sampledWings:hits.length});
check('Hidden context never obstructs a ray',hits.every(({ray})=>{const h=picker.cast(ray,{...state,surroundings:false},{maxDistance:3});return !h||h.block<100;}));
check('Context remains uncut and visible during Banks isolation',hits.every(({ray,hit})=>picker.cast(ray,{...state,clip:8,isolate:7},{maxDistance:3})?.block===hit.block));
// The actual mode must reject context, even though the picker sees its occlusion.
vm.runInContext(fs.readFileSync(path.join(root,'js/unit-perspective.js'),'utf8'),ctx);
check('UnitPerspective.valid rejects every context surface',hits.every(({hit})=>!U.UnitPerspective.prototype.valid.call({},hit)));
check('Banks vertical faces remain valid',U.UnitPerspective.prototype.valid.call({},{block:7,category:1,normal:[0,0,1]}));
const report={version:data.version,passed:results.length,tests:results,stats:{contextInstances:c.audit.instanceCount,contextTriangles:c.audit.triangleCount,contextTrees:c.audit.treeCount},limitations:[data.note,data.registration.warning]};
fs.writeFileSync(path.join(root,'source/surroundings-geometry-tests.json'),JSON.stringify(report,null,2));
fs.writeFileSync(path.join(root,'source/context-geometry-audit.json'),JSON.stringify(c.audit,null,2));
console.log('COMPLETE',results.length);
