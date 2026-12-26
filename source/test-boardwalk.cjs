/* Geometry checks in the shipped JS model, plus comparison with the previous edition. */
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert'),crypto=require('crypto');
const root=path.resolve(__dirname,'..'),prev=process.argv[2];
function boot(dir){const ctx={window:{},console,performance};vm.createContext(ctx);for(const f of ['data','engine','frontage','model','surroundings-data','surroundings','picking','unit-perspective'])vm.runInContext(fs.readFileSync(path.join(dir,'js',f+'.js'),'utf8'),ctx);const U=ctx.window.UPB,m=U.buildModel();U.addSurroundings(m,ctx.window.UPB_SURROUNDINGS);return {U,m,D:ctx.window.UPB_DATA};}
const a=boot(prev),b=boot(root),s=b.m.scene,tests=[];
function check(name,p){assert(p,name);tests.push(name);console.log('PASS '+name);}
const hash=x=>crypto.createHash('sha256').update(Buffer.from(new Float64Array(x).buffer)).digest('hex');
const nonTerrain=(x)=>{const arr=[];for(let i=0;i<x.length;i+=45)if(x[i+12]!==0)arr.push(...x.slice(i,i+45));return hash(arr);};
check('All instance buffers are unchanged',Object.keys(s.instances).every(k=>hash(s.instances[k])===hash(a.m.scene.instances[k])));
check('Non-ground static triangles are unchanged',nonTerrain(s.static)===nonTerrain(a.m.scene.static));
check('Source canal, frontage, sky garden and five-metre trim are unchanged',['canalNetwork','frontage','skyGarden','grassTrim'].every(k=>JSON.stringify(a.D[k])===JSON.stringify(b.D[k])));
check('Unit assignments, window schedules, selectable bounds and labels unchanged',['unitByInstance','windowAudit','bounds','labels'].every(k=>JSON.stringify(a.m.scene[k])===JSON.stringify(s[k])));
check('Deleted canal and MSCP labels stay absent',s.labels.every(l=>!/ULU PANDAN CANAL|56 · Roof garden/i.test(l.text)));
check('All generated geometry is finite',s.static.every(Number.isFinite)&&Object.values(s.instances).every(v=>v.every(Number.isFinite)));
const test=(q,k,y0,y1,mat)=>{let sc=new q.U.Scene();q.U.GrassTrim.render(sc,k,y0,y1,'#9a7652',0,mat);let area=0;for(let i=0;i<sc.static.length;i+=45){const x=sc.static.slice(i,i+45);if(x[1]!==y1||x[16]!==y1||x[31]!==y1)continue;area+=Math.abs((x[15]-x[0])*(x[32]-x[2])-(x[30]-x[0])*(x[17]-x[2]))/2;}return area;};
const before=test(a,'banksSlab',0,0,4),after=test(b,'banksSlab',0,0,9),expected=b.D.groundFinish.surfaces.banksSlab.area;
check('Reconstructed Banks top covers full safe polygon',Math.abs(after-expected)<1e-5&&after>before);
check('Timber material appears on the Banks ground',s.grassTrimAudit.surfaces.some(x=>x.key==='banksSlab'&&x.material===9&&x.color==='#9a7652'));
check('Retained park still uses green grass material',b.m.context.audit.grassTrim.surfaces.some(x=>x.key==='retainedPark'&&x.material===4&&x.color==='#7d8e5d'));
check('Five-metre trim preserved and water width is 30 metres',b.D.grassTrim.setbackMetres===5&&b.D.canalNetwork.waterWidth===30);
const report={method:'Actual model generation in Node with previous geometry hashes and rendered top triangle area; authoring-time polygon checks separate.',tests,oldRenderedBanksTopArea:before,newRenderedBanksTopArea:after};fs.writeFileSync(path.join(root,'source/boardwalk-runtime-tests.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
