/* Run: node source/test-trough-base.cjs /path/to/previous/extracted/website */
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm'),crypto=require('crypto');
const root=path.resolve(__dirname,'..'),previous=process.argv[2];
if(!previous)throw new Error('Supply the previous extracted Canal Trough package.');
const tests=[];
function check(test,pass,detail){tests.push({test,pass:!!pass,...(detail?{detail}:{})});console.log((pass?'PASS ':'FAIL ')+test);if(!pass)throw Error(test);}
function load(dir){const c={window:{},console,performance};vm.createContext(c);for(const f of ['data','engine','frontage','model','surroundings-data','surroundings'])vm.runInContext(fs.readFileSync(path.join(dir,'js',f+'.js'),'utf8'),c,{filename:f+'.js'});const u=c.window.UPB,m=u.buildModel();u.addSurroundings(m,c.window.UPB_SURROUNDINGS);return {u,m};}
function hash(x){return crypto.createHash('sha256').update(Buffer.from(new Float64Array(x).buffer)).digest('hex');}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const a=load(previous),b=load(root),profile=b.u.Canal.profile;
check('Current trough dimensions remain 30 m top / 10 m flat bed / 5 m depth / 5 m stream',profile.topWidth===30&&profile.baseWidth===10&&profile.depth===5&&profile.streamWidth===5);
check('Trough floor remains at -6.785 m',Math.abs(profile.baseY+6.785)<1e-9);
check('Stream remains at -6.705 m',Math.abs(profile.streamY+6.705)<1e-9);
const changed=[];
for(const type of Object.keys(a.m.scene.instances)){
 const before=a.m.scene.instances[type],after=b.m.scene.instances[type];
 check(type+' instance count is unchanged',before.length===after.length);
 for(let i=0;i<before.length;i++)if(before[i]!==after[i])changed.push({type,instance:Math.floor(i/19),field:i%19,old:before[i],new:after[i]});
}
check('Only two instance coordinates changed',changed.length===2,changed);
check('Both changes affect only the vertical centres of base slabs',changed.every(c=>c.type==='box'&&c.field===1));
const rows=changed.map(c=>b.m.scene.instances.box.slice(c.instance*19,c.instance*19+19));
check('Changed slabs are exactly Banks base and shared neighbourhood base',same(rows.map(r=>r[17]).sort((a,b)=>a-b),[0,310])&&rows.every(r=>r[16]===0&&Math.abs(r[12]-217/255)<1e-9&&Math.abs(r[13]-216/255)<1e-9));
const bases=rows.map(r=>({layer:r[17],center:r[1],top:r[1]+Math.abs(r[7])/2,thickness:r[7],width:r[3],depth:r[11],clearance:profile.baseY-(r[1]+Math.abs(r[7])/2)}));
check('Banks base top is 0.75 m below trough bed',Math.abs(bases.find(r=>r.layer===0).clearance-.75)<1e-9,bases.find(r=>r.layer===0));
check('Neighbourhood base top is 0.95 m below trough bed',Math.abs(bases.find(r=>r.layer===310).clearance-.95)<1e-9,bases.find(r=>r.layer===310));
check('Both base tops are safely below stream water',bases.every(r=>r.top<profile.streamY-.7));
check('All static meshes, including trough, stream, bank paths and buildings, unchanged',hash(a.m.scene.static)===hash(b.m.scene.static));
check('Window, unit and selection data are unchanged',same(a.m.scene.windowAudit,b.m.scene.windowAudit)&&same(a.m.scene.unitByInstance,b.m.scene.unitByInstance)&&same(a.m.scene.bounds,b.m.scene.bounds));
check('Labels remain unchanged',same(a.m.scene.labels,b.m.scene.labels));
check('Existing surroundings, station and road audits remain unchanged',same(a.m.context.audit,b.m.context.audit));
for(const f of ['js/data.js','js/surroundings-data.js','js/engine.js','js/solar.js','js/sun-mode.js','js/unit-perspective.js','js/picking.js','js/app.js','index.html','css/style.css'])check(f+' byte-for-byte unchanged',fs.readFileSync(path.join(root,f)).equals(fs.readFileSync(path.join(previous,f))));
check('Sun mode and four Viewpoint presets are retained',(fs.readFileSync(path.join(root,'index.html'),'utf8').match(/class="preset(?: active)?"/g)||[]).length===4&&fs.readFileSync(path.join(root,'index.html'),'utf8').includes('sunModeButton'));
// Downward intersections of actual rendered triangles, including outside draw order.
function hitY(x,z,arr,offset){
 const A=offset,B=offset+15,C=offset+30,ax=arr[A],az=arr[A+2],bx=arr[B],bz=arr[B+2],cx=arr[C],cz=arr[C+2];
 const den=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz);if(Math.abs(den)<1e-12)return null;
 const v=((bz-cz)*(x-cx)+(cx-bx)*(z-cz))/den,w=((cz-az)*(x-cx)+(ax-cx)*(z-cz))/den,t=1-v-w;
 if(v< -1e-7||w< -1e-7||t< -1e-7)return null;return v*arr[A+1]+w*arr[B+1]+t*arr[C+1];
}
let samples=0,bad=[];
const data=b.u.Canal.data,sc=b.m.scene,bridge=data.bridgePolygon;
for(const sec of data.sections)for(let i=sec.startIndex+1;i<sec.endIndex;i+=11){
 const s=(data.stations[i]+data.stations[i+1])/2;
 for(const [d,y] of [[11,profile.baseY],[15,profile.streamY],[19,profile.baseY]]){
  const p=b.u.Canal.at(s,d);if(b.m.inside(p,bridge))continue;
  // The scene has no instantiated objects over these open-bed points except base boards;
  // test all triangles and both boards, including the actual concrete and water.
  let highest=-Infinity;
  for(let k=0;k<sc.static.length;k+=45){if(sc.static[k+12]===12)continue;const yy=hitY(p[0],p[1],sc.static,k);if(yy!==null&&yy>highest)highest=yy;}
  for(const r of rows)if(Math.abs(p[0]-r[0])<=r[3]/2&&Math.abs(p[1]-r[2])<=r[11]/2)highest=Math.max(highest,r[1]+r[7]/2);
  samples++;if(Math.abs(highest-y)>.025)bad.push({point:p,expected:y,actual:highest});
 }
}
check('Actual downward mesh intersections reach the trough bed and stream across all three sections',bad.length===0,{samples,failures:bad.slice(0,10)});
fs.writeFileSync(path.join(root,'source/trough-base-geometry-tests.json'),JSON.stringify({passed:tests.length,profile,bases,tests},null,2));
console.log('COMPLETE',tests.length);
