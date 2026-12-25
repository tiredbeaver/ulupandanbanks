#!/usr/bin/env node
'use strict';
const fs=require('fs'),vm=require('vm'),path=require('path');
const root=path.resolve(__dirname,'..'),ctx={window:{},console,performance};vm.createContext(ctx);
for(const f of ['data','engine','frontage','model','surroundings-data','surroundings','picking','unit-perspective'])vm.runInContext(fs.readFileSync(path.join(root,'js',f+'.js'),'utf8'),ctx);
const U=ctx.window.UPB,m=U.buildModel(),context=U.addSurroundings(m,ctx.window.UPB_SURROUNDINGS),F=U.Frontage,c=F.config,scene=m.scene,tests=[];
const check=(test,ok,detail)=>{tests.push({test,pass:!!ok,...detail});console.log((ok?'PASS ':'FAIL ')+test);if(!ok)throw Error(test);};
const close=(a,b)=>Math.abs(a-b)<1e-8;
const segments=scene.frontageAudit.segments.concat(context.audit.frontage.segments).sort((a,b)=>a.range[0]-b.range[0]);
check('Three carparks have independent frontage records',[...scene.frontageAudit.frontages,...context.audit.frontage.frontages].map(x=>x.block).sort().join(',')==='55,56,61');
check('Banks frontage remains on the always-visible base layer',scene.frontageAudit.segments.length===1&&scene.frontageAudit.segments[0].layerId===0);
check('Vista and Glades buffers follow the optional context layer',context.audit.frontage.segments.every(x=>x.layerId>=100));
check('Cycle lane is red and the pedestrian path grey',c.buffer.cycleColor==='#b34e48'&&c.buffer.pedestrianColor==='#bfc1bb');
check('Cycle and pedestrian bands abut exactly',close(F.walk[1],F.cycle[0]));
check('Pedestrian width is consistently 2.2m',segments.every(s=>close(s.walk[1]-s.walk[0],2.2)));
check('Cycle width is consistently 3m',segments.every(s=>close(s.cycle[1]-s.cycle[0],3)));
check('Roadside grass provides a 2.4m strip',close(F.nearEdge-F.cycle[1],2.4));
check('Separate grass verge exists on the carpark side',F.walk[0]-F.green[0]>2.49);
check('No carpark is moved into the path',c.frontages.every(f=>f.footprint.every(p=>F.st(p)[1]<F.walk[0]-1.5)));
check('All frontages cover the complete carpark width',c.frontages.every(f=>{const s=c.segments.find(s=>s.key===f.key);return f.stationRange[0]>=s.s0&&f.stationRange[1]<=s.s1;}));
check('Section station endpoints meet without gaps',segments.slice(1).every((s,i)=>close(s.range[0],segments[i].range[1])));
check('Median and viaduct endpoints match across project boundaries',segments.slice(1).every((s,i)=>Math.hypot(s.joinStart[0]-segments[i].joinEnd[0],s.joinStart[1]-segments[i].joinEnd[1])<1e-8));
check('All road sections have four lanes in each direction',segments.every(s=>s.lanesEachWay===4));
check('All sections use the same central reserve / viaduct offset',segments.every(s=>s.median===c.medianOffset&&s.viaductCenterOffset===c.medianOffset));
check('Train has exactly six carriages on a single track',scene.frontageAudit.train.length===6&&scene.frontageAudit.train.every(x=>x.trackOffset===-2)&&context.audit.frontage.train.length===0);
check('Train remains entirely within the Banks road section',c.train.startStation>-60&&c.train.startStation+c.train.cars*c.train.carLength+(c.train.cars-1)*c.train.gap<139);
check('All new geometry is finite',Object.values(scene.instances).every(a=>a.every(Number.isFinite))&&scene.static.every(Number.isFinite));
const picker=new U.GeometryPicker(scene),state={surroundings:true,clip:180,isolate:0,trees:false,amenities:true,roof:true,plan:false};
const at=(s,t,visible=true)=>{const p=F.point(s,t);return picker.cast({origin:[p[0],.8,p[1]],direction:[0,-1,0]},{...state,surroundings:visible},{maxDistance:1.2});};
for(const seg of segments){
 const f=c.frontages.find(f=>f.key===seg.key),s=(f.stationRange[0]+f.stationRange[1])/2;
 for(const [name,range]of [['pedestrian',F.walk],['cycle',F.cycle]]){
  const h=at(s,range[0]+(range[1]-range[0])*.27);
  check(seg.key+': '+name+' surface is actual continuous geometry',h&&h.category===9&&h.block===seg.layerId&&h.point[1]>=.229&&h.point[1]<.30);
  check(seg.key+': '+name+' route excluded from random planting',F.isPaved(F.point(s,(range[0]+range[1])/2),0));
 }
 if(seg.layerId>=100){const h=at(s,F.cycle[0]+.5,false);check(seg.key+': hidden surroundings cannot leave floating cycle geometry',!h||h.block!==seg.layerId);}
}
for(const seam of [-60,139]){
 check('Both paths remain supported across seam '+seam,[F.walk,F.cycle].every(r=>[-.001,.001].every(d=>{const h=at(seam+d,r[0]+.31);return h&&h.category===9&&h.point[1]>=.229;})));
}
check('Existing context ground-tree positions remain clear of both paths',context.audit.trees.every(x=>!F.isPaved(x.position,1.0)));
check('All residential opening counts remain unchanged',scene.stats.fullHeightWindows===5050&&scene.stats.standardSideWindows===0&&scene.stats.corridorWindows===0);
check('Two level-34 sky bridges remain',scene.stats.skyBridges===2);
check('Frontage cannot be picked as an apartment',[0,110,210].every(block=>!U.UnitPerspective.prototype.valid.call({},{block,category:9,normal:[0,1,0]})));
const report={version:c.version,passed:tests.length,tests,dimensions:c.buffer,alignment:{oldBanksMedian:c.oldBanksMedianOffset,newMedian:c.medianOffset,outwardShift:c.medianOffset-c.oldBanksMedianOffset,warning:c.basis},segments};
fs.writeFileSync(path.join(root,'source/green-buffer-geometry-tests.json'),JSON.stringify(report,null,2));console.log('COMPLETE '+tests.length+' green-frontage checks');
