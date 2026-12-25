const fs=require('fs'),path=require('path'),vm=require('vm'),crypto=require('crypto'),assert=require('assert');
const root=path.resolve(__dirname,'..'),previous=process.argv[2];
if(!previous)throw Error('Usage: node source/test-boundary-preservation.cjs <previous-extracted-website-folder>');
function build(root){const ctx={window:{},console};vm.createContext(ctx);for(const f of ['data','engine','frontage','model','surroundings-data','surroundings'])vm.runInContext(fs.readFileSync(path.join(root,'js',f+'.js'),'utf8'),ctx);const U=ctx.window.UPB,m=U.buildModel();U.addSurroundings(m,ctx.window.UPB_SURROUNDINGS);return {m,U};}
const old=build(previous),now=build(root),tests=[];
function check(name,ok){tests.push({test:name,pass:!!ok});console.log((ok?'PASS ':'FAIL ')+name);assert(ok,name);}
function digest(scene,accept){const h=crypto.createHash('sha256');for(const [kind,arr]of Object.entries(scene.instances)){h.update(kind);for(let i=0;i<arr.length;i+=19)if(accept(arr[i+16],arr[i+17]))h.update(JSON.stringify(arr.slice(i,i+19)));}for(let i=0;i<scene.static.length;i+=45)if(accept(scene.static[i+12],scene.static[i+13]))h.update(JSON.stringify(scene.static.slice(i,i+45)));return h.digest('hex');}
check('Banks residential geometry and level-34 sky bridges unchanged',digest(old.m.scene,(cat,bl)=>bl<100&&((cat>=1&&cat<=7)||cat===14))===digest(now.m.scene,(cat,bl)=>bl<100&&((cat>=1&&cat<=7)||cat===14)));
check('Vista and Glades residential buildings unchanged',digest(old.m.scene,(cat,bl)=>bl>=100&&cat>=1&&cat<=7)===digest(now.m.scene,(cat,bl)=>bl>=100&&cat>=1&&cat<=7));
check('All three multi-storey carpark structures unchanged',digest(old.m.scene,(cat)=>cat===13)===digest(now.m.scene,(cat)=>cat===13));
check('Dover station and its bridge unchanged',digest(old.m.scene,(cat)=>cat===17)===digest(now.m.scene,(cat)=>cat===17));
check('Stationary train unchanged',digest(old.m.scene,(cat)=>cat===16)===digest(now.m.scene,(cat)=>cat===16));
check('Original 62 Banks stack schedules unchanged',JSON.stringify(old.m.data.pairs.map(p=>({...p,_world:undefined})))===JSON.stringify(now.m.data.pairs.map(p=>({...p,_world:undefined}))));
check('No added selectable bounds',old.m.scene.bounds.length===now.m.scene.bounds.length);
check('Context still starts hidden',now.m.context.data.defaultVisible===false);
check('Exactly two existing pedestrian paths clipped',now.U.BoundaryRoutes.data.trimAudit.length===2);
const rd=now.U.BoundaryRoutes.data;
check('Branch paths are registered as paved for planting exclusion',rd.cycleCenterline.every(p=>now.U.Frontage.isPaved(p,0))&&rd.walkCenterline.every(p=>now.U.Frontage.isPaved(p,0)));
check('Road trees kept clear of new cycling and walking footprints',now.m.context.audit.trees.filter(t=>t.project==='glades').every(t=>!now.U.BoundaryRoutes.isPaved(t.position,3.4)));
check('All geometry values remain finite',Object.values(now.m.scene.instances).every(a=>a.every(Number.isFinite))&&now.m.scene.static.every(Number.isFinite));
for(const f of ['js/unit-perspective.js','js/picking.js','css/style.css','assets/branding/logo-olive.svg'])check(f+' unchanged',fs.readFileSync(path.join(root,f)).equals(fs.readFileSync(path.join(previous,f))));
fs.writeFileSync(path.join(root,'source/boundary-route-preservation.json'),JSON.stringify({passed:tests.length,tests,comparison:'Prior Ghim Moh Link ZIP vs this edition'},null,2));
