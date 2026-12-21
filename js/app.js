'use strict';
(function(){
 const $=id=>document.getElementById(id),D=window.UPB_DATA,U=window.UPB;
 let renderer,model,unitMode=null,selected=null,labelElements=[],animToken=0,sourceTab='photos',photoIndex=0,sourceDistance=null;
 const photoNames=['Canal-facing elevations','Frontage, right-hand view','Central frontage overview','Wide frontage overview','Oblique rooftop and core view','Opposite oblique rooftop view'];
 const sourceNotes=`<h3>A source-based model, not an exact replica</h3><p>The supplied photographs and three-page sales-plan extract constrain the site layout and visible appearance, but they are not a measured architectural drawing set. Exact reproduction of concealed geometry is not possible from these references alone.</p>
 <div class="source-card"><span class="tag">PLAN-DERIVED</span><h4>Placement & storey schedules</h4><p>All 62 flat-stack outlines were extracted from the source plan, grouped into 31 paired wings across seven blocks. Heights, first residential levels and sky-terrace interruptions follow the unit-distribution diagrams. The resulting schedules reconcile to 1,330 flats.</p></div>
 <div class="source-card"><span class="tag">PHOTO-RECONSTRUCTED</span><h4>Visible architectural vocabulary</h4><p>Charcoal cores, blue vertical accents, light-coloured fins, staggered rectangular façade frames, dark glazing, horizontal low-rise bands, service-yard recesses, terrace rails, white roof tanks and roof planting are modelled as three-dimensional geometry.</p></div>
 <div class="source-card inferred"><span class="tag">INFERRED / APPROXIMATE</span><h4>What the sources do not establish</h4><p>Exact window dimensions and mullion counts; complete rear elevations; service-yard bay sizes; precise lift / stair shaft allocation; internal rooms; rooftop plant schedules; materials and colours under neutral lighting; foundation and terrain levels; exact landscaping and street-furniture geometry.</p></div>
 <h3>Scale & vertical assumptions</h3><p>Horizontal scale is calibrated to the 100-metre bar on PDF page 1 (approximately 0.27735 m per pixel of the embedded plan). Typical storeys are assumed to be 3.0 m, with a 4.2 m ground storey. Consequently, vertical dimensions in metres are illustrative, even though the storey counts are source-derived.</p>
 <h3>Ground-level exceptions</h3><p>The diagrams show stacks 201/203, 269/271 and 321/323 beginning residential accommodation at level 8. Those allocations are retained. The treatment beneath them and a common site datum are assumptions, not surveyed terrain or verified ground-floor layouts.</p>
 <h3>Unit-perspective views</h3><p>Façade picking intersects the rendered geometry, including windows, walls, service-yard faces and external cores. The eye is placed 0.6 m outside the chosen surface at the clicked model height, facing outward with a 15-degree downward tilt to bring the local estate into view. Click the tilt reading to level the horizon. Level readouts use the assumed vertical dimensions above; paired-stack labels indicate proximity, not a verified unit or room. Apartment interiors and the surrounding city are not reconstructed. All estate blocks, roofs, planting and amenities are restored while viewing to retain modelled obstructions; earlier display settings return on exit.</p>
 <h3>Plan registration</h3><p>Turn on Registered source plan and use Plan · north up to check the footprint registration. Exact architectural footprint coordinates would require the original CAD / BIM or a dimensioned plan.</p>
 <a class="download-link" href="source/model-data.json" download>Download editable model data ↗</a><br><a class="download-link" href="assets/plans/Ulu-Pandan-Banks-source.pdf" target="_blank" rel="noopener">Open the original supplied PDF ↗</a>`;
 function toast(s){$('toast').textContent=s;$('toast').classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>$('toast').classList.remove('show'),2800)}
 function enlarge(src,caption){$('largeImage').src=src;$('imageCaption').textContent=caption;$('largeImage').alt=caption;$('imageDialog').showModal()}
 function sourceContent(){document.querySelectorAll('[data-source]').forEach(b=>b.classList.toggle('active',b.dataset.source===sourceTab));let content=$('sourceContent');
  if(sourceTab==='photos')content.innerHTML=`<p class="caption">The six supplied photographs. Click an image to enlarge it; all originals are included in the ZIP.</p>`+photoNames.map((name,i)=>`<figure class="photo-card"><img src="assets/photos/photo-${i+1}.jpg" alt="Reference ${i+1}: ${name}" loading="lazy" data-enlarge="assets/photos/photo-${i+1}.jpg" data-caption="Photo ${i+1} · ${name}"><figcaption><strong>0${i+1} · ${name}</strong><span>Original</span></figcaption></figure>`).join('');
  else if(sourceTab==='plan')content.innerHTML=`<h3>Site layout · PDF page 1</h3><p>The paired-wing arrangement, block positions, circulation and amenities are registered to this drawing. Use the plan underlay to compare them in the 3D view.</p><img class="source-page" src="assets/plans/page-1.jpg" alt="Original site plan and block schedule" data-enlarge="assets/plans/page-1.jpg" data-caption="Supplied PDF · page 1 · Site plan"><a class="download-link" href="assets/plans/Ulu-Pandan-Banks-source.pdf" target="_blank" rel="noopener">Open original PDF ↗</a><button class="button quiet" id="showPlanButton">Show registered plan in the model</button><div class="source-card"><h4>Registration, not a cadastral survey</h4><p>Raster outlines were regularised to remove pixel stair-steps. Dimensions remain subject to raster resolution and the source brochure’s own indicative-plan caveat.</p></div>`;
  else if(sourceTab==='heights')content.innerHTML=`<h3>Unit-distribution diagrams</h3><p>These diagrams determine wing heights, sky terraces and the first residential floor. Select a block for its paired-stack schedule.</p><table><thead><tr><th>Block</th><th>Storeys</th><th>Flats</th></tr></thead><tbody>${Object.entries(D.blocks).map(([name,b])=>`<tr><td>${name}</td><td>${b.levels.join(' / ')}</td><td>${b.total}</td></tr>`).join('')}</tbody></table><p><strong>Total: 1,330 flats · 270 three-room · 1,060 four-room.</strong></p><img class="source-page" src="assets/plans/page-2.jpg" data-enlarge="assets/plans/page-2.jpg" data-caption="Supplied PDF · page 2 · Blocks 57A, 57B, 57C and 57D" alt="Unit distribution: blocks 57A to 57D"><p class="caption">PDF page 2 · Blocks 57A–57D</p><img class="source-page" src="assets/plans/page-3.jpg" data-enlarge="assets/plans/page-3.jpg" data-caption="Supplied PDF · page 3 · Blocks 58A, 58B and 58C" alt="Unit distribution: blocks 58A to 58C"><p class="caption">PDF page 3 · Blocks 58A–58C</p>`;
  else content.innerHTML=sourceNotes;
  content.querySelectorAll('[data-enlarge]').forEach(el=>el.addEventListener('click',()=>enlarge(el.dataset.enlarge,el.dataset.caption)));if($('showPlanButton'))$('showPlanButton').onclick=()=>{$('planOverlay').checked=true;if(renderer){renderer.state.plan=true;setView('plan')}toast('Source plan is registered beneath the buildings.');};
 }
 function openSources(tab='photos'){
  sourceTab=tab;sourceContent();let wasHidden=$('sourcePanel').hidden;$('sourcePanel').hidden=false;if(renderer&&wasHidden&&!renderer.fp){sourceDistance=renderer.cam.distance;let oldWidth=$('modelCanvas').clientWidth;requestAnimationFrame(()=>{renderer.resize();let newWidth=$('modelCanvas').clientWidth;if(newWidth<oldWidth)renderer.cam.distance*=Math.min(1.5,oldWidth/newWidth);renderer.request()});}
 }
 function closeSources(){$('sourcePanel').hidden=true;if(renderer){if(sourceDistance){renderer.cam.distance=sourceDistance;sourceDistance=null}requestAnimationFrame(()=>renderer.resize())}}
 $('sourcesButton').onclick=()=>{$('sourcePanel').hidden?openSources(sourceTab):closeSources()};$('closeSources').onclick=closeSources;$('fidelityButton').onclick=()=>openSources('notes');document.querySelectorAll('[data-source]').forEach(b=>b.onclick=()=>{sourceTab=b.dataset.source;sourceContent()});$('closeImage').onclick=()=>$('imageDialog').close();$('helpButton').onclick=()=>$('helpDialog').showModal();$('closeHelp').onclick=()=>$('helpDialog').close();$('menuToggle').onclick=()=>$('sidebar').classList.toggle('open');
 for(let d of [$('imageDialog'),$('helpDialog')])d.addEventListener('click',e=>{if(e.target===d){let r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}});
 function animateCamera(next,ms=620){let token=++animToken,old={...renderer.cam,target:[...renderer.cam.target]},start=performance.now();if(matchMedia('(prefers-reduced-motion: reduce)').matches)ms=1;while(next.az-old.az>Math.PI)next.az-=Math.PI*2;while(next.az-old.az< -Math.PI)next.az+=Math.PI*2;renderer.cam.ortho=next.ortho;
  function step(now){if(token!==animToken)return;let t=Math.min(1,(now-start)/ms),e=t*t*(3-2*t);for(let k of ['az','polar','distance'])renderer.cam[k]=old[k]+(next[k]-old[k])*e;renderer.cam.target=old.target.map((x,i)=>x+(next.target[i]-x)*e);renderer.render();if(t<1)requestAnimationFrame(step);}requestAnimationFrame(step);
 }
 const presets={canal:{az:2.82,polar:1.19,distance:437,target:[-17,39,-15],ortho:false,name:'Canal frontage'},aerial:{az:2.63,polar:.90,distance:460,target:[-15,29,-15],ortho:false,name:'Aerial oblique'},street:{az:.18,polar:1.15,distance:435,target:[0,36,0],ortho:false,name:'Street / rear'},plan:{az:0,polar:.001,distance:354,target:[0,0,0],ortho:true,name:'Plan · north up'}};
 function setView(name,instant=false){if(!renderer)return;if(unitMode?.phase!=='off')unitMode?.exit();let preset=presets[name],p={...preset,target:[...preset.target]};p.distance*=Math.max(1,1.1/(renderer.canvas.clientWidth/renderer.canvas.clientHeight));document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===name));$('viewName').textContent=p.name;$('viewSub').textContent=p.ortho?'ORTHOGRAPHIC':'PERSPECTIVE';if(instant){animToken++;Object.assign(renderer.cam,p);renderer.render()}else animateCamera(p);}
 function clearSelection(){if(unitMode?.phase!=='off')unitMode?.exit();selected=null;renderer.state.selected=0;renderer.state.isolate=0;$('isolate').checked=false;$('isolate').disabled=true;$('blockDetail').hidden=true;$('selectedBadge').hidden=true;document.querySelectorAll('.block-button').forEach(b=>b.classList.remove('active'));renderer.request(true)}
 function selectBlock(name,focus=true){if(!renderer||!D.blocks[name])return;if(unitMode?.phase!=='off')unitMode?.exit();selected=name;let b=D.blocks[name],c=model.W(b.center),H=model.top(Math.max(...b.levels));renderer.state.selected=b.id;if($('isolate').checked)renderer.state.isolate=b.id;$('isolate').disabled=false;$('selectedName').textContent=`Block ${name} · ${b.levels.join(' / ')} storeys`;$('selectedBadge').hidden=false;document.querySelectorAll('.block-button').forEach(el=>el.classList.toggle('active',el.dataset.name===name));
  let ps=D.pairs.filter(p=>p.block===name).sort((a,b)=>a.units[0]-b.units[0]);$('blockDetail').hidden=false;$('blockDetail').innerHTML=`<div class="detail-title"><h3>Block ${name}</h3><span>${b.total} flats</span></div><div class="room-breakdown"><span>${b.room3} × 3-room</span><span>${b.room4} × 4-room</span></div><table><thead><tr><th>Paired stacks</th><th>Top level</th><th>Type</th></tr></thead><tbody>${ps.map(p=>`<tr><td>${p.units.join(' / ')}${p.firstResidential===8?'<br><span>Residential from L8</span>':''}</td><td>${p.storeys}</td><td>${p.rooms}-room</td></tr>`).join('')}</tbody></table><p>${H>80?'Sky terraces at L17 and L34; L34 also forms the gardens over 33-storey wings.':'Accessible roof gardens above the lower wings.'} Internal layouts are not modelled.</p>`;
  if(focus){document.querySelectorAll('[data-view]').forEach(el=>el.classList.remove('active'));$('viewName').textContent=`Block ${name}`;$('viewSub').textContent='INSPECTION';let bounds=ps.flatMap(p=>p._world.poly),wid=Math.max(...bounds.map(p=>p[0]))-Math.min(...bounds.map(p=>p[0])),dep=Math.max(...bounds.map(p=>p[1]))-Math.min(...bounds.map(p=>p[1]));let distance=Math.max(H*1.95,Math.max(wid,dep)*2.1,105)*Math.max(1,.9/(renderer.canvas.clientWidth/renderer.canvas.clientHeight));animateCamera({az:renderer.cam.ortho?2.82:renderer.cam.az,polar:1.12,distance,target:[c[0],H*.44,c[1]],ortho:false});}
  renderer.request(true);if(innerWidth<=800)$('sidebar').classList.remove('open');
 }
 function setupLabels(){let el=$('modelLabels');el.innerHTML='';labelElements=model.scene.labels.map(label=>{let button=document.createElement(label.kind==='place'?'div':'button');button.className=`model-label ${label.kind}`;button.textContent=label.kind==='block'?`BLK ${label.text}`:label.text;if(label.kind!=='place'){button.setAttribute('aria-label',label.kind==='block'?`Inspect block ${label.text}`:`Inspect paired stacks ${label.text}`);button.onclick=e=>{e.stopPropagation();let name=Object.entries(D.blocks).find(([n,b])=>b.id===label.block)?.[0];if(name)selectBlock(name)}}el.appendChild(button);return {label,el:button}})}
 function updateLabels(){let s=renderer.state;for(let item of labelElements){let {label,el}=item,show=label.kind==='stack'?$('stacks').checked:$('labels').checked;if(s.isolate&&label.block&&label.block!==s.isolate)show=false;if(label.kind==='stack'&&label.position[1]>s.clip+4)show=false;let p=[...label.position];if(label.kind==='block')p[1]=Math.min(p[1],s.clip+6);let screen=renderer.project(p);show=show&&screen.visible&&unitMode?.phase!=='view';el.hidden=!show;if(show){el.style.left=screen.x+'px';el.style.top=screen.y+'px';el.classList.toggle('selected',label.block>0&&label.block===s.selected)}}if(unitMode?.phase==='view')unitMode.updateReadout();else $('compassNeedle').style.transform=`rotate(${(-renderer.cam.az)*180/Math.PI}deg)`;}
 function rayBox(ray,box){let near=-Infinity,far=Infinity;for(let k=0;k<3;k++){let d=ray.direction[k],o=ray.origin[k];if(Math.abs(d)<1e-8){if(o<box.min[k]||o>box.max[k])return Infinity;continue;}let a=(box.min[k]-o)/d,b=(box.max[k]-o)/d;if(a>b)[a,b]=[b,a];near=Math.max(near,a);far=Math.min(far,b);if(far<near)return Infinity;}return far>=Math.max(0,near)?Math.max(0,near):Infinity;}
 function pick(x,y){let ray=renderer.ray(x,y),best=Infinity,block=0;for(let box of model.scene.bounds){if(renderer.state.isolate&&box.block!==renderer.state.isolate)continue;let t=rayBox(ray,box);if(t<best){best=t;block=box.block}}return block?Object.entries(D.blocks).find(([n,b])=>b.id===block)[0]:null;}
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
    if(gesture.distance){const factor=gesture.distance/Math.max(1,d);if(unitMode.phase==='view')unitMode.zoom(factor);else renderer.cam.distance=Math.max(30,Math.min(1500,renderer.cam.distance*factor));}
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
   else renderer.cam.distance=Math.max(25,Math.min(1600,renderer.cam.distance*Math.exp(delta*.001)));
   renderer.request();
  },{passive:false});
  document.addEventListener('keydown',e=>{
   if(document.querySelector('dialog[open]'))return;
   if(e.key==='Escape'&&unitMode.phase!=='off'){e.preventDefault();unitMode.exit();return;}
   if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)||e.target.isContentEditable||e.ctrlKey||e.metaKey||e.altKey)return;
   if(unitMode.key(e.key)){e.preventDefault();return;}
   let ok=true;animToken++;
   if(e.key==='ArrowLeft')renderer.cam.az+=.08;else if(e.key==='ArrowRight')renderer.cam.az-=.08;
   else if(e.key==='ArrowUp')renderer.cam.polar=Math.max(.001,renderer.cam.polar-.06);
   else if(e.key==='ArrowDown')renderer.cam.polar=Math.min(1.52,renderer.cam.polar+.06);
   else if(e.key==='+'||e.key==='=')renderer.cam.distance=Math.max(25,renderer.cam.distance*.88);
   else if(e.key==='-')renderer.cam.distance=Math.min(1600,renderer.cam.distance*1.12);
   else if(e.key.toLowerCase()==='r')reset();else ok=false;
   if(ok){e.preventDefault();unitMode.hideHover();renderer.request();}
  });
 }
 function reset(){clearSelection();$('slice').value=45;setSlice(45);setView('canal');}
 function setSlice(v){renderer.state.clip=v===45?180:model.F(v);$('sliceValue').textContent=v===45?'Full model':`Cut below level ${v}`;renderer.request(true)}
 function saveImage(){if(!renderer)return;try{renderer.render();let out=document.createElement('canvas'),scale=1;out.width=renderer.canvas.width;out.height=renderer.canvas.height;let ctx=out.getContext('2d');ctx.drawImage(renderer.canvas,0,0);let ratio=out.width/renderer.canvas.clientWidth;
  if($('labels').checked){ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=`${11*ratio}px Arial`;for(let {label,el}of labelElements){if(label.kind!=='block'||el.hidden)continue;let p=renderer.project(label.position),text='BLK '+label.text,w=ctx.measureText(text).width+14*ratio,x=p.x*ratio,y=p.y*ratio-9*ratio;ctx.fillStyle='#faf7eb';ctx.fillRect(x-w/2,y-9*ratio,w,18*ratio);ctx.fillStyle='#685e49';ctx.fillText(text,x,y);}}
  ctx.textAlign='left';ctx.font=`${11*ratio}px Arial`;
  const unitCaption=unitMode.exportCaption();
  if(unitCaption){
   const width=Math.min(out.width-28*ratio,660*ratio);ctx.fillStyle='rgba(241,244,232,.96)';ctx.fillRect(14*ratio,out.height-76*ratio,width,60*ratio);ctx.fillStyle='#385c45';
   ctx.fillText('ULU PANDAN BANKS / UNIT PERSPECTIVE',24*ratio,out.height-59*ratio,width-20*ratio);ctx.fillText(unitCaption,24*ratio,out.height-42*ratio,width-20*ratio);
   ctx.font=`${9*ratio}px Arial`;ctx.fillText('Exterior model camera; approximate height. Surroundings beyond this model are not reconstructed.',24*ratio,out.height-26*ratio,width-20*ratio);
  }else{ctx.fillStyle='rgba(241,244,232,.92)';ctx.fillRect(18*ratio,out.height-50*ratio,370*ratio,30*ratio);ctx.fillStyle='#65765b';ctx.fillText('ULU PANDAN BANKS  /  Source-based reconstruction',29*ratio,out.height-34*ratio);}
  out.toBlob(blob=>{if(!blob){toast('Image export was not available.');return}let a=document.createElement('a'),url=URL.createObjectURL(blob);a.href=url;a.download=unitMode.phase==='view'?`ulu-pandan-banks-unit-view-${unitMode.spot.block}-L${unitMode.spot.level}.png`:`ulu-pandan-banks-${selected||'precinct'}.png`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Model image saved.');},'image/png');}catch(e){toast('Image export failed: '+e.message)}}
 function boot(){try{
  let t=performance.now();model=U.buildModel();renderer=new U.Renderer($('modelCanvas'),model.scene);unitMode=new U.UnitPerspective({renderer,model,toast,cancelAnimation:()=>{animToken++}});$('unitModeButton').disabled=false;renderer.onRender=()=>{updateLabels();if(!window.UPB_READY){window.UPB_READY=true;$('loading').hidden=true;}};
  $('blockList').innerHTML=Object.entries(D.blocks).map(([name,b])=>`<button class="block-button" data-name="${name}" aria-label="Inspect block ${name}, ${b.levels.join(' and ')} storeys"><span class="block-swatch"></span><span class="name">${name}</span><span class="floors">${b.levels.join(' / ')} storeys</span><span class="arrow">↗</span></button>`).join('');document.querySelectorAll('.block-button').forEach(b=>b.onclick=()=>selectBlock(b.dataset.name));setupLabels();interactions();
  document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>setView(b.dataset.view));document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{renderer.state.mode=+b.dataset.mode;document.querySelectorAll('[data-mode]').forEach(x=>x.classList.toggle('active',x===b));$('anatomyLegend').hidden=+b.dataset.mode!==2;renderer.request()});
  for(let id of ['labels','stacks'])$(id).onchange=()=>renderer.request();for(let id of ['trees','amenities'])$(id).onchange=()=>{renderer.state[id]=$(id).checked;renderer.request(true)};$('planOverlay').onchange=()=>{renderer.state.plan=$('planOverlay').checked;renderer.request()};$('isolate').onchange=()=>{renderer.state.isolate=$('isolate').checked&&selected?D.blocks[selected].id:0;renderer.request(true)};
  $('slice').oninput=()=>setSlice(+$('slice').value);$('clearSelection').onclick=clearSelection;$('resetButton').onclick=reset;$('zoomIn').onclick=()=>{animToken++;unitMode.hideHover();if(unitMode.phase==='view')unitMode.zoom(.88);else renderer.cam.distance=Math.max(25,renderer.cam.distance*.82);renderer.request()};$('zoomOut').onclick=()=>{animToken++;unitMode.hideHover();if(unitMode.phase==='view')unitMode.zoom(1.14);else renderer.cam.distance=Math.min(1600,renderer.cam.distance*1.22);renderer.request()};$('fullscreen').onclick=()=>{if(!document.fullscreenElement)$('viewport').requestFullscreen?.();else document.exitFullscreen?.()};$('exportButton').onclick=saveImage;
  new ResizeObserver(()=>renderer.resize()).observe($('viewport'));window.addEventListener('resize',()=>renderer.resize());renderer.canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();$('errorPanel').hidden=false;$('errorText').textContent='The graphics context was lost. Reload the page to rebuild the model.';});
  window.UPB_APP={renderer,model,unitMode,setView,selectBlock,clearSelection,openSources,saveImage,stats:()=>({...model.scene.stats,instances:Object.values(model.scene.instances).reduce((n,a)=>n+a.length/19,0),staticTriangles:model.scene.static.length/45,buildMs:performance.now()-t})};
  setView('canal',true);console.info('UPB model ready',window.UPB_APP.stats());
 }catch(e){console.error(e);$('loading').hidden=true;$('errorPanel').hidden=false;$('errorText').textContent=e.message;window.UPB_ERROR=e.message;}}
 setTimeout(boot,35);
})();
