/* Run: node source/test-dover-alignment.cjs /path/to/previous/website */
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm'),crypto=require('crypto'),assert=require('assert');
const root=path.resolve(__dirname,'..'),previous=process.argv[2];
if(!previous)throw Error('Supply the extracted previous Boundary Routes edition.');
function build(dir){const c={window:{},console};vm.createContext(c);for(const f of ['data','engine','frontage','model','surroundings-data','surroundings','picking','unit-perspective'])vm.runInContext(fs.readFileSync(path.join(dir,'js',f+'.js'),'utf8'),c);const U=c.window.UPB,m=U.buildModel();U.addSurroundings(m,c.window.UPB_SURROUNDINGS);return {m,U};}
const old=build(previous),now=build(root),tests=[];
function check(name,ok,detail){tests.push({test:name,pass:!!ok,...(detail===undefined?{}:{detail})});console.log((ok?'PASS ':'FAIL ')+name);assert(ok,name);}
const close=(a,b,eps=1e-6)=>Math.abs(a-b)<eps;
function digest(scene,accept){const h=crypto.createHash('sha256');for(const [kind,arr]of Object.entries(scene.instances)){h.update(kind);for(let i=0;i<arr.length;i+=19)if(accept(arr[i+16],arr[i+17]))h.update(JSON.stringify(arr.slice(i,i+19)));}for(let i=0;i<scene.static.length;i+=45)if(accept(scene.static[i+12],scene.static[i+13]))h.update(JSON.stringify(scene.static.slice(i,i+45)));return h.digest('hex');}
const before=old.m.context.data.projects.find(p=>p.key==='vista'),after=now.m.context.data.projects.find(p=>p.key==='vista'),st=after.station,audit=now.m.context.audit.stations[0],F=now.U.Frontage;
const removed=['EAST-WEST LINE VIADUCT','COMMONWEALTH AVENUE WEST','GHIM MOH LINK · 2 + 2 LANES'];
check('All three requested labels are absent from generated scene',removed.every(t=>!now.m.scene.labels.some(l=>l.text===t)));
check('Exactly three labels were removed',old.m.scene.labels.length-now.m.scene.labels.length===3);
check('Other labels and their positions are preserved except relocated Dover label',JSON.stringify(old.m.scene.labels.filter(l=>!removed.includes(l.text)&&l.text!=='DOVER MRT'))===JSON.stringify(now.m.scene.labels.filter(l=>l.text!=='DOVER MRT')));
check('All geometry outside station/connector is byte-for-byte unchanged',digest(old.m.scene,cat=>cat!==17)===digest(now.m.scene,cat=>cat!==17));
check('All road, boundary paths and rail-viaduct geometry are unchanged',digest(old.m.scene,cat=>[9,15].includes(cat))===digest(now.m.scene,cat=>[9,15].includes(cat)));
check('Train and carpark geometry are unchanged',digest(old.m.scene,cat=>[13,16].includes(cat))===digest(now.m.scene,cat=>[13,16].includes(cat)));
check('Banks and context residential shells and sky gardens are unchanged',digest(old.m.scene,cat=>(cat>=1&&cat<=7)||cat===14)===digest(now.m.scene,cat=>(cat>=1&&cat<=7)||cat===14));
// Compute polygon centroid independently from station metadata, in world coordinates.
const plaza=st.alignment.podiumVertexIndices.map(i=>after.podium[i]);
check('Alignment reference uses the existing central plaza, excluding the eastern podium arm',plaza.length===11&&st.alignment.podiumVertexIndices.join(',')==='0,1,2,3,4,13,14,15,16,17,18');
const points=plaza.map(p=>now.m.context.T(after,p));let area2=0,cx=0,cz=0;
for(let i=0;i<points.length;i++){const p=points[i],q=points[(i+1)%points.length],cr=p[0]*q[1]-q[0]*p[1];area2+=cr;cx+=(p[0]+q[0])*cr;cz+=(p[1]+q[1])*cr;}
const centroid=[cx/(3*area2),cz/(3*area2)],plazaS=F.st(centroid)[0],mid=(st.range[0]+st.range[1])/2,oldMid=(before.station.range[0]+before.station.range[1])/2;
check('Station centre aligns with the independently computed plaza midpoint',close(mid,plazaS),{railCoordinate:mid,plazaRailCoordinate:plazaS});
check('Station moves west along the existing rail axis',mid<oldMid&&audit.midpoint[0]<F.point(oldMid,F.config.medianOffset)[0],{shiftAlongRail:mid-oldMid});
check('Station length remains 106m',close(st.range[1]-st.range[0],before.station.range[1]-before.station.range[0])&&close(audit.stationLength,106));
check('Station stays on the same viaduct and orientation',close(F.st(audit.midpoint)[1],F.config.medianOffset));
check('Station remains fully within the Vista rail section',st.range[0]>F.config.segments[0].s0&&st.range[1]<F.config.segments[0].s1);
check('Side-platform widths, offsets and roof width are preserved',['platformWidth','platformOffset','roofWidth'].every(k=>st[k]===before.station[k])&&audit.platformConfiguration==='side platforms');
check('Bridge endpoint is the plaza centroid, not the previous diagonal endpoint',audit.bridgeEnd.every((v,i)=>close(v,centroid[i])));
check('Bridge is perpendicular to the unchanged rail alignment',close(F.st(audit.bridgeStart)[0],F.st(audit.bridgeEnd)[0]));
check('Bridge landing lies inside the existing plaza polygon',now.m.inside(audit.bridgeEnd,points));
check('Bridge walking surface meets the existing plaza roof at 7.55m',close(audit.bridgeDeckTop,7.55));
const concourseHalfWidth=st.platformOffset+st.platformWidth+1.2;
check('Bridge starts within the station concourse footprint',F.st(audit.bridgeStart)[1]>=F.config.medianOffset-concourseHalfWidth&&Math.abs(F.st(audit.bridgeStart)[0]-mid)<106*.34/2);
const label=now.m.scene.labels.find(l=>l.text==='DOVER MRT');
check('Dover label follows the actual relocated station centre',close(label.position[0],audit.midpoint[0])&&close(label.position[2],audit.midpoint[1]));
check('The plaza itself and the project transform are unchanged',JSON.stringify(after.podium)===JSON.stringify(before.podium)&&JSON.stringify(after.transform)===JSON.stringify(before.transform));
check('Canonical source data and offline JS data match',JSON.stringify(JSON.parse(fs.readFileSync(path.join(root,'source/surroundings-data.json'),'utf8')))===JSON.stringify(now.m.context.data));
check('No new apartment-selection bounds',now.m.scene.bounds.length===old.m.scene.bounds.length);
check('Station remains non-interactive optional context',audit.layerId===110&&!now.U.UnitPerspective.prototype.valid.call({},{block:110,category:17,normal:[1,0,0]})&&now.m.context.data.defaultVisible===false);
check('All geometry coordinates are finite',Object.values(now.m.scene.instances).every(a=>a.every(Number.isFinite))&&now.m.scene.static.every(Number.isFinite));
for(const f of ['js/unit-perspective.js','js/picking.js','js/engine.js','css/style.css','index.html'])check(f+' is unchanged',fs.readFileSync(path.join(root,f)).equals(fs.readFileSync(path.join(previous,f))));
const result={passed:tests.length,tests,comparison:'Boundary Routes edition vs Dover Aligned edition',station:audit};
fs.writeFileSync(path.join(root,'source/dover-alignment-geometry-tests.json'),JSON.stringify(result,null,2));console.log('COMPLETE',tests.length,'checks');
