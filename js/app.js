'use strict';
(function(){
 const $=id=>document.getElementById(id),D=window.UPB_DATA,U=window.UPB;
 let renderer,model,unitMode=null,sunMode=null,remainingMode=null,selected=null,labelElements=[],animToken=0,sourceTab='photos',photoIndex=0,sourceDistance=null;
 const photoNames=['Canal-facing elevations','Frontage, right-hand view','Central frontage overview','Wide frontage overview','Oblique rooftop and core view','Opposite oblique rooftop view'];
 const sourceTabs=new Set(['photos','plan','heights','windows','surroundings']);
 function toast(s){$('toast').textContent=s;$('toast').classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>$('toast').classList.remove('show'),2800)}
 function enlarge(src,caption){$('largeImage').src=src;$('imageCaption').textContent=caption;$('largeImage').alt=caption;$('imageDialog').showModal()}
 function sourceContent(){if(!sourceTabs.has(sourceTab))sourceTab='photos';document.querySelectorAll('[data-source]').forEach(b=>b.classList.toggle('active',b.dataset.source===sourceTab));let content=$('sourceContent');
  if(sourceTab==='photos')content.innerHTML=`<p class="caption">The six supplied photographs. Click an image to enlarge it; all originals are included in the ZIP.</p>`+photoNames.map((name,i)=>`<figure class="photo-card"><img src="assets/photos/photo-${i+1}.jpg" alt="Reference ${i+1}: ${name}" loading="lazy" data-enlarge="assets/photos/photo-${i+1}.jpg" data-caption="Photo ${i+1} · ${name}"><figcaption><strong>0${i+1} · ${name}</strong><span>Original</span></figcaption></figure>`).join('');
  else if(sourceTab==='plan')content.innerHTML=`<h3>Site layout · PDF page 1</h3><p>The paired-wing arrangement, block positions, circulation and amenities are registered to this drawing. Use the plan underlay to compare them in the 3D view.</p><img class="source-page" src="assets/plans/page-1.jpg" alt="Original site plan and block schedule" data-enlarge="assets/plans/page-1.jpg" data-caption="Supplied PDF · page 1 · Site plan"><div class="plan-actions"><a class="download-link" href="assets/plans/Ulu-Pandan-Banks-source.pdf" target="_blank" rel="noopener">Open original PDF ↗</a><button class="download-link source-plan-action" id="showPlanButton" type="button" aria-controls="modelCanvas" aria-pressed="false">Show registered plan in the model</button></div><div class="source-card"><h4>Registration, not a cadastral survey</h4><p>Raster outlines were regularised to remove pixel stair-steps. Dimensions remain subject to raster resolution and the source brochure’s own indicative-plan caveat.</p></div>`;
  else if(sourceTab==='heights')content.innerHTML=`<h3>Unit-distribution diagrams</h3><p>These diagrams determine wing heights, sky terraces and the first residential floor. Select a block for its paired-stack schedule.</p><table><thead><tr><th>Block</th><th>Storeys</th><th>Flats</th></tr></thead><tbody>${Object.entries(D.blocks).map(([name,b])=>`<tr><td>${name}</td><td>${b.levels.join(' / ')}</td><td>${b.total}</td></tr>`).join('')}</tbody></table><p><strong>Total: 1,330 flats · 270 three-room · 1,060 four-room.</strong></p><img class="source-page" src="assets/plans/page-2.jpg" data-enlarge="assets/plans/page-2.jpg" data-caption="Supplied PDF · page 2 · Blocks 57A, 57B, 57C and 57D" alt="Unit distribution: blocks 57A to 57D"><p class="caption">PDF page 2 · Blocks 57A–57D</p><img class="source-page" src="assets/plans/page-3.jpg" data-enlarge="assets/plans/page-3.jpg" data-caption="Supplied PDF · page 3 · Blocks 58A, 58B and 58C" alt="Unit distribution: blocks 58A to 58C"><p class="caption">PDF page 3 · Blocks 58A–58C</p>`;
  else if(sourceTab==='surroundings')content.innerHTML=`<h3>Vista & Glades · contextual massing</h3><p>Derived from the supplied five-page PDF. These neighbours are non-interactive and hidden by default. The colour scheme follows the brief: Vista has red core accents, Glades green.</p><table class="source-context-table"><thead><tr><th>Project / block</th><th>Storeys</th><th>Flats</th></tr></thead><tbody>${window.UPB_SURROUNDINGS.projects.flatMap(p=>p.blocks.map(b=>`<tr><td>${p.key==='vista'?'Vista':'Glades'} ${b.name}</td><td>${b.levels.join(' / ')}</td><td>${b.total}</td></tr>`)).join('')}</tbody></table><p>Vista: five-storey carpark 61. Glades: four-storey carpark 55. Both have landscaped roof decks along Commonwealth Avenue West.</p><div class="source-card inferred"><h4>What is approximate</h4><p>Neighbouring footprints and floor schedules are traced from the source. Positioning between the independently drawn brochures is approximate, not a survey. Window patterns, core placement details, road transitions, forest trees and stream alignment are simplified. The same assumed 3.0 m typical storey and 4.2 m ground floor are used as in Banks.</p><p>Only Banks remains selectable. Context stays full-height when the Banks model is isolated or height-cut. Landscape and amenity switches also apply to context planting and carparks.</p></div>${[1,2,3,4,5].map((i)=>`<h4>PDF page ${i} · ${i<=3?'Ulu Pandan Vista':'Ulu Pandan Glades'}</h4><img class="source-page" src="assets/plans/surroundings/page-${i}.jpg" loading="lazy" data-enlarge="assets/plans/surroundings/page-${i}.jpg" data-caption="Supplied surrounding-projects PDF · page ${i}" alt="${i<=3?'Vista':'Glades'} ${[1,4].includes(i)?'site plan':'unit distribution'} · supplied page ${i}">`).join('')}<a class="download-link" href="assets/plans/surrounding-projects-massing.pdf" target="_blank" rel="noopener">Open supplied context PDF ↗</a><br><a class="download-link" href="source/surroundings-data.json" download>Download editable context data ↗</a>`;
  else if(sourceTab==='windows')content.innerHTML=`<h3>Window positions · Block 58C</h3><p>Supplied floor plan · printed page 80. The drawing identifies the 10th, 14th, 19th, 23rd, 27th and 31st storeys.</p><div class="window-reference-note"><strong>W1 means full-height window.</strong> The legend specifies an approximately 300 mm parapet for W1. The reference W1 topology is retained, but the user-corrected low-rise blocks (58A, 58B, 57B, 57C) keep only each pair’s two central recessed windows full-height. Other outward windows in those blocks are half-height. Former side openings remain solid wall.</div><img class="source-page" src="assets/plans/window-reference.png" data-enlarge="assets/plans/window-reference.png" data-caption="Window reference · Block 58C · floors 10, 14, 19, 23, 27 and 31 · supplied PDF page 1 (printed page 80)" alt="Block 58C typical-floor plan showing W1 windows on the outward living-room and bedroom façades, with solid kitchen walls facing the common corridors"><p class="caption">Click the drawing to enlarge. The original PDF is included below.</p><table><thead><tr><th>Paired stacks</th><th>W1 groups / floor</th></tr></thead><tbody><tr><td>305 / 307</td><td>8</td></tr><tr><td>309 / 311</td><td>8</td></tr><tr><td>313 / 315</td><td>8</td></tr><tr><td>317 / 319</td><td>6</td></tr><tr><td>321 / 323</td><td>8</td></tr><tr><td><strong>Total on shown floor</strong></td><td><strong>38</strong></td></tr></tbody></table><h4>What changed</h4><p>No automatic windows on corridor-facing walls, no invented lift-core aperture rows, and no side-window pattern. Only the scheduled outward window groups are residential glazing. Across the 16 paired wings in 58A, 58B, 57B and 57C, the 704 non-central window instances are now 1.20 m high, with their original 2.70 m window heads preserved; the 256 central window instances remain 2.40 m high and recessed. The former squarish side openings are now solid wall. Service yards, their grilles, and stair louvres remain.</p><p>The raised 1.50 m sill for half-height windows is an illustrative head-aligned placement, not a measured elevation. Widths, frame positions in plan and recessed central windows are unchanged.</p><a class="download-link" href="source/lowrise-window-rule.json" download>Download the low-rise window correction schedule ↗</a><h4>Scope of the reference</h4><p>Shown 58C floors are the direct reference. Other floors and blocks use inferred repeated flat-type layouts. Window groups are fitted to the existing schematic footprint: exact jamb locations, pane counts, heights, bathroom ventilation details and alternative-floor variations are not surveyed.</p><a class="download-link" href="assets/plans/Ulu-Pandan-Banks-window-reference.pdf" target="_blank" rel="noopener">Open supplied window-reference PDF ↗</a><br><a class="download-link" href="source/window-reference-trace.json" download>Download W1 reference trace ↗</a><br><a class="download-link" href="source/model-data.json" download>Download editable opening schedules ↗</a>`;
  content.querySelectorAll('[data-enlarge]').forEach(el=>el.addEventListener('click',()=>enlarge(el.dataset.enlarge,el.dataset.caption)));
  if($('showPlanButton'))$('showPlanButton').onclick=()=>{const show=!renderer?.state.plan;setRegisteredPlan(show,show);};
  syncPlanControls();
 }
 function syncPlanControls(){
  const visible=!!renderer?.state.plan,action=$('showPlanButton'),hide=$('hidePlanButton');
  $('planOverlay').checked=visible;
  if(action){
   const label=visible?'Hide registered plan from the model':'Show registered plan in the model';
   if(action.textContent!==label)action.textContent=label;
   action.setAttribute('aria-pressed',String(visible));action.disabled=!renderer;
  }
  hide.hidden=!visible;
 }
 function setRegisteredPlan(visible,focusPlan=false){
  if(!renderer)return;
  // Unit Perspective restores its saved scene on exit; do that BEFORE setting
  // the overlay, so a source-panel action also works from a unit viewpoint.
  if(visible&&unitMode?.phase!=='off')unitMode?.exit();
  if(visible&&focusPlan)setView('plan');
  const hideHadFocus=document.activeElement===$('hidePlanButton');
  renderer.state.plan=!!visible;syncPlanControls();renderer.request();
  if(!visible&&hideHadFocus){
   const action=$('showPlanButton'),sidebarControl=$('planOverlay');
   if(action&&!$('sourcePanel').hidden)action.focus();
   else if(sidebarControl.getClientRects().length&&innerWidth>800)sidebarControl.focus();
   else renderer.canvas.focus({preventScroll:true});
  }
  toast(visible?'Source plan is registered beneath the buildings.':'Registered plan hidden.');
 }
 function openSources(tab='photos'){
  sourceTab=tab;sourceContent();let wasHidden=$('sourcePanel').hidden;$('sourcePanel').hidden=false;if(renderer&&wasHidden&&!renderer.fp){sourceDistance=renderer.cam.distance;let oldWidth=$('modelCanvas').clientWidth;requestAnimationFrame(()=>{renderer.resize();let newWidth=$('modelCanvas').clientWidth;if(newWidth<oldWidth)renderer.cam.distance*=Math.min(1.5,oldWidth/newWidth);renderer.request()});}
 }
 function closeSources(){$('sourcePanel').hidden=true;if(renderer){if(sourceDistance){renderer.cam.distance=sourceDistance;sourceDistance=null}requestAnimationFrame(()=>renderer.resize())}}
 $('sourcesButton').onclick=()=>{$('sourcePanel').hidden?openSources(sourceTab):closeSources()};$('closeSources').onclick=closeSources;document.querySelectorAll('[data-source]').forEach(b=>b.onclick=()=>{sourceTab=b.dataset.source;sourceContent()});$('closeImage').onclick=()=>$('imageDialog').close();$('helpButton').onclick=()=>$('helpDialog').showModal();$('closeHelp').onclick=()=>$('helpDialog').close();$('menuToggle').onclick=()=>$('sidebar').classList.toggle('open');
 for(let d of [$('imageDialog'),$('helpDialog')])d.addEventListener('click',e=>{if(e.target===d){let r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}});
 function animateCamera(next,ms=620){let token=++animToken,old={...renderer.cam,target:[...renderer.cam.target]},start=performance.now();if(matchMedia('(prefers-reduced-motion: reduce)').matches){Object.assign(renderer.cam,next,{target:[...next.target]});renderer.render();return;}while(next.az-old.az>Math.PI)next.az-=Math.PI*2;while(next.az-old.az< -Math.PI)next.az+=Math.PI*2;renderer.cam.ortho=next.ortho;
  function step(now){if(token!==animToken)return;let t=Math.min(1,(now-start)/ms),e=t*t*(3-2*t);for(let k of ['az','polar','distance'])renderer.cam[k]=old[k]+(next[k]-old[k])*e;renderer.cam.target=old.target.map((x,i)=>x+(next.target[i]-x)*e);renderer.render();if(t<1)requestAnimationFrame(step);}requestAnimationFrame(step);
 }
 const presets={roadSpine:{az:.3,polar:.45,distance:280,target:[-140,8,-26],ortho:false,name:'Vista–Banks road link'},canalNetwork:{az:2.78,polar:.31,distance:760,target:[24,6,-73],ortho:false,name:'30 m canal · both banks'},westCanal:{az:2.78,polar:.24,distance:365,target:[-234,5,-164],ortho:false,name:'Corrected western canal'},boundary:{az:-.563,polar:.55,distance:390,target:[242,8,145],ortho:false,name:'Glades corner & Ghim Moh Link'},frontage:{az:-.563,polar:.72,distance:320,target:[-31,7,111],ortho:false,name:'Roadside buffer'},skyGarden:{az:2.63,polar:.88,distance:330,target:[-10,96,-2],ortho:false,name:'L34 connected gardens'},canal:{az:2.82,polar:1.19,distance:437,target:[-17,39,-15],ortho:false,name:'Canal frontage'},aerial:{az:2.63,polar:.90,distance:460,target:[-15,29,-15],ortho:false,name:'Aerial oblique'},street:{az:.18,polar:1.15,distance:435,target:[0,36,0],ortho:false,name:'Street / rear'},plan:{az:0,polar:.001,distance:354,target:[0,0,0],ortho:true,name:'Plan · north up'}};
 function orbitZoomLimit(){const aspect=Math.max(.15,renderer.canvas.clientWidth/renderer.canvas.clientHeight);return renderer.state.surroundings?Math.max(2400,2200/aspect):Math.max(1600,renderer.cam.distance);}
 function setView(name,instant=false){if(!renderer)return;if(name==='skyGarden'||name==='frontage'||name==='boundary'||name==='westCanal'||name==='canalNetwork'||name==='roadSpine'){clearSelection();$('slice').value=45;setSlice(45);}if((name==='neighbourhood'||name==='boundary'||name==='westCanal'||name==='canalNetwork'||name==='roadSpine')&&!renderer.state.surroundings)setSurroundings(true);if(unitMode?.phase!=='off')unitMode?.exit();let preset=presets[name],p={...preset,target:[...preset.target]};p.distance*=Math.max(1,1.1/(renderer.canvas.clientWidth/renderer.canvas.clientHeight));document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===name));$('viewName').textContent=p.name;$('viewSub').textContent=p.ortho?'ORTHOGRAPHIC':'PERSPECTIVE';if(instant){animToken++;Object.assign(renderer.cam,p);renderer.render()}else animateCamera(p);}
 function clearSelection(){if(unitMode?.phase!=='off')unitMode?.exit();selected=null;renderer.state.selected=0;renderer.state.isolate=0;$('isolate').checked=false;$('isolate').disabled=true;$('blockDetail').hidden=true;$('selectedBadge').hidden=true;document.querySelectorAll('.block-button').forEach(b=>b.classList.remove('active'));renderer.request(true)}
 function selectBlock(name,focus=true){if(!renderer||!D.blocks[name])return;if(unitMode?.phase!=='off')unitMode?.exit();selected=name;let b=D.blocks[name],c=model.W(b.center),H=model.top(Math.max(...b.levels));renderer.state.selected=b.id;if($('isolate').checked)renderer.state.isolate=b.id;$('isolate').disabled=false;$('selectedName').textContent=`Block ${name} · ${b.levels.join(' / ')} storeys`;$('selectedBadge').hidden=false;document.querySelectorAll('.block-button').forEach(el=>el.classList.toggle('active',el.dataset.name===name));
  let ps=D.pairs.filter(p=>p.block===name).sort((a,b)=>a.units[0]-b.units[0]);$('blockDetail').hidden=false;$('blockDetail').innerHTML=`<div class="detail-title"><h3>Block ${name}</h3><span>${b.total} flats</span></div><div class="room-breakdown"><span>${b.room3} × 3-room</span><span>${b.room4} × 4-room</span></div><table><thead><tr><th>Paired stacks</th><th>Top level</th><th>Type</th></tr></thead><tbody>${ps.map(p=>`<tr><td>${p.units.join(' / ')}${p.firstResidential===8?'<br><span>Residential from L8</span>':''}</td><td>${p.storeys}</td><td>${p.rooms}-room</td></tr>`).join('')}</tbody></table><p>${H>80?'Sky terraces at L17 and L34. The L34 roof gardens are linked across 58C–57A–57D by two sky bridges.':'Accessible roof gardens above the lower wings.'} Internal layouts are not modelled.</p>`;
  if(focus){document.querySelectorAll('[data-view]').forEach(el=>el.classList.remove('active'));$('viewName').textContent=`Block ${name}`;$('viewSub').textContent='INSPECTION';let bounds=ps.flatMap(p=>p._world.poly),wid=Math.max(...bounds.map(p=>p[0]))-Math.min(...bounds.map(p=>p[0])),dep=Math.max(...bounds.map(p=>p[1]))-Math.min(...bounds.map(p=>p[1]));let distance=Math.max(H*1.95,Math.max(wid,dep)*2.1,105)*Math.max(1,.9/(renderer.canvas.clientWidth/renderer.canvas.clientHeight));animateCamera({az:renderer.cam.ortho?2.82:renderer.cam.az,polar:1.12,distance,target:[c[0],H*.44,c[1]],ortho:false});}
  renderer.request(true);if(innerWidth<=800)$('sidebar').classList.remove('open');
 }
 function setupLabels(){let el=$('modelLabels');el.innerHTML='';labelElements=model.scene.labels.map(label=>{let button=document.createElement(['place','context'].includes(label.kind)?'div':'button');button.className=`model-label ${label.kind}`;button.textContent=label.kind==='block'?`BLK ${label.text}`:label.text;if(!['place','context'].includes(label.kind)){button.setAttribute('aria-label',label.kind==='block'?`Inspect block ${label.text}`:`Inspect paired stacks ${label.text}`);button.onclick=e=>{e.stopPropagation();let name=Object.entries(D.blocks).find(([n,b])=>b.id===label.block)?.[0];if(name)selectBlock(name)}}el.appendChild(button);return {label,el:button}})}
 function updateLabels(){let s=renderer.state;for(let item of labelElements){let {label,el}=item,show=label.kind==='stack'?$('stacks').checked:$('labels').checked;if(label.kind==='context'&&!s.surroundings)show=false;if(s.isolate&&label.block>0&&label.block<100&&label.block!==s.isolate)show=false;if(label.kind==='stack'&&label.position[1]>s.clip+4)show=false;let p=[...label.position];if(label.kind==='block')p[1]=Math.min(p[1],s.clip+6);let screen=renderer.project(p);show=show&&screen.visible&&unitMode?.phase!=='view';el.hidden=!show;if(show){el.style.left=screen.x+'px';el.style.top=screen.y+'px';el.classList.toggle('selected',label.block>0&&label.block===s.selected)}}if(unitMode?.phase==='view')unitMode.updateReadout();else $('compassNeedle').style.transform=`rotate(${(-renderer.cam.az)*180/Math.PI}deg)`;}
 function rayBox(ray,box){let near=-Infinity,far=Infinity;for(let k=0;k<3;k++){let d=ray.direction[k],o=ray.origin[k];if(Math.abs(d)<1e-8){if(o<box.min[k]||o>box.max[k])return Infinity;continue;}let a=(box.min[k]-o)/d,b=(box.max[k]-o)/d;if(a>b)[a,b]=[b,a];near=Math.max(near,a);far=Math.min(far,b);if(far<near)return Infinity;}return far>=Math.max(0,near)?Math.max(0,near):Infinity;}
 function pick(x,y){let ray=renderer.ray(x,y),best=Infinity,block=0;if(renderer.state.surroundings){const visibleHit=unitMode.ensurePicker().cast(ray,renderer.state);if(visibleHit?.block>=100)return null;}for(let box of model.scene.bounds){if(renderer.state.isolate&&box.block!==renderer.state.isolate)continue;let t=rayBox(ray,box);if(t<best){best=t;block=box.block}}return block?Object.entries(D.blocks).find(([n,b])=>b.id===block)[0]:null;}
 function interactions(){
  const canvas=renderer.canvas,pointers=new Map();let gesture=null,moved=false,start={x:0,y:0};canvas.tabIndex=0;
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  canvas.addEventListener('pointerdown',e=>{
   if(e.button>2)return;canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);
   pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});animToken++;moved=false;start={x:e.clientX,y:e.clientY};
   gesture={x:e.clientX,y:e.clientY,pan:e.button===2||e.shiftKey};unitMode.hideHover();
   if(pointers.size===2){const p=[...pointers.values()];moved=true;gesture={x:(p[0].x+p[1].x)/2,y:(p[0].y+p[1].y)/2,distance:Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y),pan:true};}
  });
  function pan(dx,dy){
   const forward=U.V.norm(U.V.sub(renderer.cam.target,renderer.eye)),right=U.V.norm(U.V.cross(forward,[0,1,0])),up=U.V.cross(right,forward),factor=renderer.cam.distance/(canvas.clientHeight||1)*(renderer.cam.ortho?1:.7);
   renderer.cam.target=U.V.add(renderer.cam.target,U.V.add(U.V.mul(right,-dx*factor),U.V.mul(up,dy*factor)));
  }
  canvas.addEventListener('pointermove',e=>{
   if(!pointers.has(e.pointerId)){const r=canvas.getBoundingClientRect();unitMode.hover(e.clientX-r.left,e.clientY-r.top);return;}
   pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(!gesture)return;
   if(Math.hypot(e.clientX-start.x,e.clientY-start.y)>4)moved=true;
   let px=e.clientX,py=e.clientY;
   if(pointers.size===2){
    const p=[...pointers.values()],d=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);px=(p[0].x+p[1].x)/2;py=(p[0].y+p[1].y)/2;
    if(gesture.distance){const factor=gesture.distance/Math.max(1,d);if(unitMode.phase==='view')unitMode.zoom(factor);else renderer.cam.distance=Math.max(30,Math.min(orbitZoomLimit(),renderer.cam.distance*factor));}
    gesture.distance=d;if(unitMode.phase!=='view')pan(px-gesture.x,py-gesture.y);
   }else if(unitMode.phase==='view')unitMode.look(px-gesture.x,py-gesture.y);
   else if(gesture.pan)pan(px-gesture.x,py-gesture.y);
   else{
    renderer.cam.az-=(px-gesture.x)*.005;renderer.cam.polar=Math.max(.001,Math.min(1.52,renderer.cam.polar+(py-gesture.y)*.005));
    if(renderer.cam.ortho&&Math.abs(py-gesture.y)>1)renderer.cam.ortho=false;
   }
   gesture.x=px;gesture.y=py;renderer.request();
  });
  canvas.addEventListener('pointerup',e=>{
   if(!moved&&pointers.size===1&&e.button===0){
    const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
    if(unitMode.phase==='pick')unitMode.tryPick(x,y);
    else if(unitMode.phase==='off'){const name=pick(x,y);if(name)selectBlock(name,false);}
   }
   pointers.delete(e.pointerId);if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
   if(pointers.size){const p=[...pointers.values()][0];gesture={x:p.x,y:p.y,pan:false};moved=true;}else gesture=null;
  });
  canvas.addEventListener('pointercancel',e=>{pointers.delete(e.pointerId);gesture=null;moved=true;unitMode.hideHover();});
  canvas.addEventListener('pointerleave',()=>unitMode.hideHover());
  canvas.addEventListener('wheel',e=>{
   e.preventDefault();animToken++;unitMode.hideHover();
   const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?canvas.clientHeight:1);
   if(unitMode.phase==='view')unitMode.zoom(Math.exp(delta*.0008));
   else renderer.cam.distance=Math.max(25,Math.min(orbitZoomLimit(),renderer.cam.distance*Math.exp(delta*.001)));
   renderer.request();
  },{passive:false});
  document.addEventListener('keydown',e=>{
   if(document.querySelector('dialog[open]'))return;
   if(e.key==='Escape'&&remainingMode?.active&&$('remainingHUD').contains(e.target)){e.preventDefault();remainingMode.exit();return;}
   if($('remainingHUD').contains(e.target))return;
   if(e.key==='Escape'&&sunMode?.active&&$('sunHUD').contains(e.target)){e.preventDefault();sunMode.exit();return;}
   if(e.key==='Escape'&&unitMode.phase!=='off'){e.preventDefault();unitMode.exit();return;}
   if(e.key==='Escape'&&remainingMode?.active){e.preventDefault();remainingMode.exit();return;}
   if(e.key==='Escape'&&sunMode?.active){e.preventDefault();sunMode.exit();return;}
   if($('sunHUD').contains(e.target))return;
   if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)||e.target.isContentEditable||e.ctrlKey||e.metaKey||e.altKey)return;
   if(unitMode.key(e.key)){e.preventDefault();return;}
   let ok=true;animToken++;
   if(e.key==='ArrowLeft')renderer.cam.az+=.08;else if(e.key==='ArrowRight')renderer.cam.az-=.08;
   else if(e.key==='ArrowUp')renderer.cam.polar=Math.max(.001,renderer.cam.polar-.06);
   else if(e.key==='ArrowDown')renderer.cam.polar=Math.min(1.52,renderer.cam.polar+.06);
   else if(e.key==='+'||e.key==='=')renderer.cam.distance=Math.max(25,renderer.cam.distance*.88);
   else if(e.key==='-')renderer.cam.distance=Math.min(orbitZoomLimit(),renderer.cam.distance*1.12);
   else if(e.key.toLowerCase()==='r')reset();else ok=false;
   if(ok){e.preventDefault();unitMode.hideHover();renderer.request();}
  });
 }
 function setSurroundings(visible){
  if(!renderer)return;const enabled=!!visible;renderer.state.surroundings=enabled;$('surroundings').checked=enabled;$('fitSurroundings').disabled=!enabled;
  $('surroundingsStatus').textContent=enabled?'Shown · Vista, Glades & retained park':'Hidden · Banks only';
  // Explicit changes during a unit view persist on exit; entry itself never enables context.
  if(unitMode?.saved)unitMode.saved.state.surroundings=enabled;
  unitMode?.hideHover();if(unitMode?.phase==='view')unitMode.updateUI();renderer.request(true);
 }
 function reset(){remainingMode?.exit({focus:false,restoreSun:false});sunMode?.exit({focus:false});clearSelection();setSurroundings(false);$('slice').value=45;setSlice(45);setView('canal');}
 function setSlice(v){renderer.state.clip=v===45?180:model.F(v);$('sliceValue').textContent=v===45?'Full model':`Cut below level ${v}`;renderer.request(true)}
 function saveImage(){if(!renderer)return;try{sunMode?.flush();renderer.render();let out=document.createElement('canvas'),scale=1;out.width=renderer.canvas.width;out.height=renderer.canvas.height;let ctx=out.getContext('2d');ctx.drawImage(renderer.canvas,0,0);let ratio=out.width/renderer.canvas.clientWidth;
  if($('labels').checked){ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=`${11*ratio}px "Lato", Arial, sans-serif`;for(let {label,el}of labelElements){if(!['block','context'].includes(label.kind)||el.hidden)continue;let p=renderer.project(label.position),text=label.kind==='context'?label.text:'BLK '+label.text,w=ctx.measureText(text).width+14*ratio,x=p.x*ratio,y=p.y*ratio-9*ratio;ctx.fillStyle='#faf7eb';ctx.fillRect(x-w/2,y-9*ratio,w,18*ratio);ctx.fillStyle='#685e49';ctx.fillText(text,x,y);}}
  ctx.textAlign='left';ctx.font=`${11*ratio}px "Lato", Arial, sans-serif`;
  const unitCaption=unitMode.exportCaption();
  if(unitCaption){
   const width=Math.min(out.width-28*ratio,660*ratio);ctx.fillStyle='rgba(241,244,232,.96)';ctx.fillRect(14*ratio,out.height-76*ratio,width,60*ratio);ctx.fillStyle='#385c45';
   ctx.fillText('ULU PANDAN BANKS / UNIT PERSPECTIVE',24*ratio,out.height-59*ratio,width-20*ratio);ctx.fillText(unitCaption,24*ratio,out.height-42*ratio,width-20*ratio);
   ctx.font=`${9*ratio}px "Lato", Arial, sans-serif`;ctx.fillText(renderer.state.surroundings?'Exterior model camera; Vista / Glades shown as approximate context. Wider city not reconstructed.':'Exterior model camera; neighbouring projects hidden. Approximate height.',24*ratio,out.height-26*ratio,width-20*ratio);
  }else{ctx.fillStyle='rgba(241,244,232,.92)';ctx.fillRect(18*ratio,out.height-50*ratio,370*ratio,30*ratio);ctx.fillStyle='#65765b';ctx.fillText('ULU PANDAN BANKS  /  Source-based reconstruction',29*ratio,out.height-34*ratio);}
  const sunCaption=sunMode?.exportCaption();
  if(sunCaption){
   const width=Math.min(out.width-28*ratio,650*ratio);ctx.fillStyle='rgba(250,247,234,.96)';ctx.fillRect(14*ratio,14*ratio,width,57*ratio);
   ctx.fillStyle='#6d582e';ctx.textAlign='left';ctx.font=`${11*ratio}px "Lato", Arial, sans-serif`;
   ctx.fillText('SUN DIRECTION / CLEAR-SKY STUDY',24*ratio,32*ratio,width-20*ratio);ctx.fillText(sunCaption,24*ratio,48*ratio,width-20*ratio);
   ctx.font=`${9*ratio}px "Lato", Arial, sans-serif`;ctx.fillText(renderer.state.surroundings?'Approximate model; neighbouring projects included. Not a heat-gain prediction.':'Approximate model; neighbouring projects hidden. Not a heat-gain prediction.',24*ratio,62*ratio,width-20*ratio);
  }
  const remainingCaption=remainingMode?.exportCaption();
  if(remainingCaption){const width=Math.min(out.width-28*ratio,740*ratio);ctx.fillStyle='rgba(246,249,234,.96)';ctx.fillRect(14*ratio,14*ratio,width,44*ratio);ctx.fillStyle='#3e6146';ctx.textAlign='left';ctx.font=`${11*ratio}px "Lato", Arial, sans-serif`;ctx.fillText(remainingCaption,24*ratio,32*ratio,width-20*ratio);ctx.font=`${9*ratio}px "Lato", Arial, sans-serif`;ctx.fillText('Shared user-maintained availability. Glazing is a visual marker, not occupancy or an official listing.',24*ratio,48*ratio,width-20*ratio);}
  out.toBlob(blob=>{if(!blob){toast('Image export was not available.');return}let a=document.createElement('a'),url=URL.createObjectURL(blob);a.href=url;a.download=unitMode.phase==='view'?`ulu-pandan-banks-unit-view-${unitMode.spot.block}-L${unitMode.spot.level}.png`:`ulu-pandan-banks-${selected||'precinct'}.png`;if(sunMode?.active)a.download=a.download.replace('.png',`-sun-${U.Solar.months[sunMode.month-1]}-${Math.floor(sunMode.minutes/60)}${String(sunMode.minutes%60).padStart(2,'0')}.png`);if(remainingMode?.active)a.download=a.download.replace('.png','-remaining-units.png');a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Model image saved.');},'image/png');}catch(e){toast('Image export failed: '+e.message)}}
 function boot(){try{
  let t=performance.now();model=U.buildModel();U.addSurroundings(model,window.UPB_SURROUNDINGS);renderer=new U.Renderer($('modelCanvas'),model.scene);unitMode=new U.UnitPerspective({renderer,model,toast,cancelAnimation:()=>{animToken++}});sunMode=new U.SunDirection({renderer,unitMode,toast});remainingMode=new U.RemainingUnits({renderer,model,unitMode,sunMode,toast});$('unitModeButton').disabled=false;const ce=model.context.extent;presets.neighbourhood={az:2.92,polar:.91,distance:Math.max(ce.maxX-ce.minX,ce.maxZ-ce.minZ)*1.45,target:[(ce.minX+ce.maxX)/2,32,(ce.minZ+ce.maxZ)/2],ortho:false,name:'Banks + surroundings'};renderer.onRender=()=>{updateLabels();syncPlanControls();sunMode.onRender();remainingMode.onRender();if(!window.UPB_READY){window.UPB_READY=true;$('loading').hidden=true;}};
  $('blockList').innerHTML=Object.entries(D.blocks).map(([name,b])=>`<button class="block-button" data-name="${name}" aria-label="Inspect block ${name}, ${b.levels.join(' and ')} storeys"><span class="block-swatch"></span><span class="name">${name}</span><span class="floors">${b.levels.join(' / ')} storeys</span><span class="arrow">↗</span></button>`).join('');document.querySelectorAll('.block-button').forEach(b=>b.onclick=()=>selectBlock(b.dataset.name));setupLabels();interactions();
  document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>setView(b.dataset.view));document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{renderer.state.mode=+b.dataset.mode;document.querySelectorAll('[data-mode]').forEach(x=>x.classList.toggle('active',x===b));$('anatomyLegend').hidden=+b.dataset.mode!==2;renderer.request()});
  for(let id of ['labels','stacks'])$(id).onchange=()=>renderer.request();for(let id of ['trees','amenities'])$(id).onchange=()=>{renderer.state[id]=$(id).checked;renderer.request(true)};$('planOverlay').onchange=()=>setRegisteredPlan($('planOverlay').checked);$('hidePlanButton').onclick=()=>setRegisteredPlan(false);$('isolate').onchange=()=>{renderer.state.isolate=$('isolate').checked&&selected?D.blocks[selected].id:0;renderer.request(true)};
  $('surroundings').checked=false;$('surroundings').onchange=()=>setSurroundings($('surroundings').checked);$('surroundingsSource').onclick=()=>openSources('surroundings');
  $('slice').oninput=()=>setSlice(+$('slice').value);$('clearSelection').onclick=clearSelection;$('resetButton').onclick=reset;$('zoomIn').onclick=()=>{animToken++;unitMode.hideHover();if(unitMode.phase==='view')unitMode.zoom(.88);else renderer.cam.distance=Math.max(25,renderer.cam.distance*.82);renderer.request()};$('zoomOut').onclick=()=>{animToken++;unitMode.hideHover();if(unitMode.phase==='view')unitMode.zoom(1.14);else renderer.cam.distance=Math.min(orbitZoomLimit(),renderer.cam.distance*1.22);renderer.request()};$('fullscreen').onclick=()=>{if(!document.fullscreenElement)$('viewport').requestFullscreen?.();else document.exitFullscreen?.()};$('exportButton').onclick=saveImage;
  new ResizeObserver(()=>renderer.resize()).observe($('viewport'));window.addEventListener('resize',()=>renderer.resize());renderer.canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();$('errorPanel').hidden=false;$('errorText').textContent='The graphics context was lost. Reload the page to rebuild the model.';});
  window.UPB_APP={renderer,model,unitMode,sunMode,remainingMode,setView,setSurroundings,selectBlock,clearSelection,openSources,saveImage,stats:()=>({...model.scene.stats,instances:Object.values(model.scene.instances).reduce((n,a)=>n+a.length/19,0),staticTriangles:model.scene.static.length/45,buildMs:performance.now()-t})};
  setView('canal',true);console.info('UPB model ready',window.UPB_APP.stats());
 }catch(e){console.error(e);$('loading').hidden=true;$('errorPanel').hidden=false;$('errorText').textContent=e.message;window.UPB_ERROR=e.message;}}
 setTimeout(boot,35);
})();
