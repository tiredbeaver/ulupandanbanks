/* Geometry / ray / data regression for level-34 sky-garden links. */
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm'),crypto=require('crypto');
const root=path.join(__dirname,'..'),ctx={window:{},console,performance};vm.createContext(ctx);
for(const file of ['data.js','engine.js','frontage.js','model.js','picking.js','unit-perspective.js'])vm.runInContext(fs.readFileSync(path.join(root,'js',file),'utf8'),ctx);
const U=ctx.window.UPB,m=U.buildModel(),s=m.scene,D=m.data,G=D.skyGarden,tests=[];
function check(name,pass,detail={}){tests.push({test:name,pass:!!pass,...detail});console.log((pass?'PASS ':'FAIL ')+name);if(!pass)throw Error(name);}
check('Sky garden is at level 34, not 35 or the tower roof',G.level===34&&Math.abs(G.deckTop-(m.F(34)+.25))<1e-8);
check('The two bridges form 58C–57A–57D in that order',JSON.stringify(G.bridges.map(b=>b.blocks))===JSON.stringify([['58C','57A'],['57A','57D']]));
check('All three blocks have explicit level-34 circulation',JSON.stringify(G.circulation.map(b=>b.block))===JSON.stringify(['58C','57A','57D']));
check('All 15 high-rise wings have clear-path planting data',Object.keys(G.planting).length===15);
check('Bridge endpoints fall inside their named garden wings',G.bridges.every(b=>b.centerline.every((p,i)=>{let pair=D.pairs.find(q=>q.block+'-'+q.units.join('-')===b.landings[i]);return pair&&m.inside(p,pair._world.poly);} )));
check('All new bridge dimensions are finite and positive',G.bridges.every(b=>b.width>0&&b.clearSpanLength>0&&b.clearSpanLength<b.centerlineLength));
check('Bridge decks include real top / bottom / edge geometry',G.bridges.every(b=>b.deck.triangles.length>0&&b.deck.edges.length>0));
check('Rendered geometry has no nonfinite values',Object.values(s.instances).every(a=>a.every(Number.isFinite))&&s.static.every(Number.isFinite));
check('Counts / openings remain unchanged',s.bounds.length===31&&s.windowAudit.length===5050&&s.stats.standardSideWindows===0&&s.stats.corridorWindows===0);
check('No extra selectable building labels were added',s.labels.filter(l=>l.kind==='block').length===7);
check('Bridges have shared-space metadata, not residential ownership',(()=>{for(let i=0;i<s.static.length;i+=15)if(s.static[i+12]===14&&(s.static[i+13]!==0||s.static[i+14]!==G.deckTop))return false;for(const a of Object.values(s.instances))for(let i=0;i<a.length;i+=19)if(a[i+16]===14&&(a[i+17]!==0||a[i+18]!==G.deckTop))return false;return true;})());
const picker=new U.GeometryPicker(s),state={isolate:0,clip:180,trees:false,amenities:true,roof:true,plan:false,surroundings:false};
for(const b of G.bridges){
 const a=b.centerline[0],z=b.centerline[1],mid=[(a[0]+z[0])/2,(a[1]+z[1])/2],ray={origin:[mid[0],G.deckTop+1,mid[1]],direction:[0,-1,0]},hit=picker.cast(ray,state,{maxDistance:2});
 check(b.id+': downward ray reaches the level-34 deck',hit?.category===14&&Math.abs(hit.point[1]-(G.deckTop+.012))<1e-5);
 check(b.id+': bridge is not a residential viewpoint target',!U.UnitPerspective.prototype.valid.call({},hit));
 check(b.id+': no invisible bridge remains in single-block isolation',picker.cast(ray,{...state,isolate:7},{maxDistance:2})?.category!==14);
 check(b.id+': cut below level 34 hides the entire inter-block span',picker.cast(ray,{...state,clip:m.F(34)},{maxDistance:2})?.category!==14);
 const dx=z[0]-a[0],dz=z[1]-a[1],len=Math.hypot(dx,dz),walk={origin:[a[0],G.deckTop+.65,a[1]],direction:[dx/len,0,dz/len]};
 const blocked=picker.cast(walk,{...state,trees:true},{maxDistance:len-.03,minDistance:.03});
 check(b.id+': centreline and landings are not blocked by old railings / planters',!blocked,{blockingHit:blocked||null});
 const below=picker.cast({origin:[mid[0],G.deckTop-1,mid[1]],direction:[0,1,0]},state,{maxDistance:2});
 check(b.id+': underside is real geometry, not just a painted path',below?.category===14&&Math.abs(below.point[1]-(G.deckTop-G.slabThickness))<1e-5);
}
check('No shared bridge geometry extends as invented columns to the ground',(()=>{for(const a of Object.values(s.instances))for(let i=0;i<a.length;i+=19)if(a[i+16]===14&&a[i+1]-Math.abs(a[i+7])/2<G.deckTop-.8)return false;return true;})());
const report={version:D.version,passed:tests.length,tests,skyGardenAudit:s.skyGardenAudit,assumptions:[G.basis]};
fs.writeFileSync(path.join(root,'source/sky-garden-geometry-tests.json'),JSON.stringify(report,null,2));
console.log('COMPLETE',tests.length,'geometry / ray checks');
