/* Façade-point viewpoint mode. This is an exterior model camera, not a surveyed
 * unit interior or a reconstruction of the unmodelled surrounding city.
 */
'use strict';
(function(U,D){
 const $=id=>document.getElementById(id),V=U.V,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const names={1:'Wall / structural face',2:'Window / glazing',3:'Façade frame / fin',4:'Common corridor / core face',5:'Service-yard face',6:'Terrace edge'};
 class UnitPerspective{
  constructor({renderer,model,toast,cancelAnimation}){
   this.renderer=renderer;this.model=model;this.toast=toast;this.cancelAnimation=cancelAnimation;
   this.phase='off';this.picker=null;this.spot=null;this.saved=null;this.lastHover=0;this.hoverFrame=0;this.hudMinimised=false;
   this.navigationHTML=document.querySelector('.navigation-hint').innerHTML;
   $('unitModeButton').onclick=()=>this.phase==='off'?this.arm():this.exit();
   $('unitCancelPick').onclick=()=>this.exit();$('unitExit').onclick=()=>this.exit();
   $('unitHUDToggle').onclick=()=>this.setHUDMinimised(!this.hudMinimised);
   $('unitRepick').onclick=()=>this.repick();$('unitOutward').onclick=()=>this.faceOutward();
   $('unitFov').oninput=()=>this.setFov(+$('unitFov').value);
   $('unitLensReset').onclick=()=>this.setFov(60);$('unitLevelHorizon').onclick=()=>{if(this.renderer.fp){this.renderer.fp.pitch=0;this.renderer.request();}};
   const notice=$('unitMobileNotice');
   if(notice){
    $('unitMobileNoticeOkay').onclick=()=>notice.close();
    notice.addEventListener('close',()=>{
     if(this.phase==='pick')this.renderer.canvas.focus({preventScroll:true});
    });
   }
   this.updateUI();
  }
  isMobileDevice(){
   const nav=window.navigator||{},ua=nav.userAgent||'';
   // Detect phones and tablets in both orientations. A narrow desktop window
   // or a touchscreen Windows laptop should not be mistaken for a phone.
   if(nav.userAgentData?.mobile===true||/Android|iPhone|iPad|iPod|Mobile/i.test(ua))return true;
   // iPadOS can request a desktop-style Macintosh user agent.
   return (nav.platform==='MacIntel'||/Macintosh/i.test(ua))&&(nav.maxTouchPoints||0)>1;
  }
  showMobileNotice(){
   const notice=$('unitMobileNotice');
   if(!notice||notice.open||!this.isMobileDevice())return false;
   if(typeof notice.showModal==='function')notice.showModal();
   else window.alert($('unitMobileNoticeText').textContent);
   return true;
  }
  ensurePicker(){if(!this.picker)this.picker=new U.GeometryPicker(this.model.scene);return this.picker;}
  arm(){
   const entering=this.phase==='off';
   this.cancelAnimation();if(this.phase==='view')this.restore();
   this.ensurePicker();this.phase='pick';this.hoverHit=null;this.updateUI();this.renderer.request();
   $('sidebar').classList.remove('open');this.renderer.canvas.focus({preventScroll:true});
   this.toast('Click a vertical façade. Drag to orbit before choosing a spot.');
   if(entering)this.showMobileNotice();
  }
  hideHover(){this.hoverHit=null;$('unitHover').hidden=true;$('unitMarker').hidden=true;}
  valid(hit){return !!hit&&hit.block>0&&hit.block<100&&hit.category>=1&&hit.category<=6&&Math.abs(hit.normal[1])<.65;}
  at(x,y){
   this.renderer.cameraMatrix();
   return this.ensurePicker().cast(this.renderer.ray(x,y),this.renderer.state,{minDistance:this.renderer.fp?.06:.5});
  }
  unitAt(hit,pair){
   // The 62 individual plan outlines retain the correct stack numbering on
   // rotated / mirrored wings. Do not guess from the paired label's order.
   // Projecting to the closest outline also covers solid walls and yard faces;
   // both are selectable even though there is no window at the hovered point.
   // Windows and their projecting frames carry the explicit schedule's unit
   // through the ray picker, including trim extending beyond a flat outline.
   if([2,3].includes(hit.category)&&pair.units.includes(hit.unit))return hit.unit;
   const point=[hit.point[0],hit.point[2]];
   this.unitRegions=this.unitRegions||new Map();
   const ranked=[];
   for(const unit of pair.units){
    if(!this.unitRegions.has(unit)){
     const outline=D.unitOutlines?.[unit];
     this.unitRegions.set(unit,Array.isArray(outline)&&outline.length>=3?outline.map(p=>this.model.W(p)):null);
    }
    const poly=this.unitRegions.get(unit);if(!poly)return null;
    let distance=this.model.inside(point,poly)?0:Infinity;
    for(let i=0;i<poly.length;i++){
     const a=poly[i],b=poly[(i+1)%poly.length],dx=b[0]-a[0],dz=b[1]-a[1];
     const t=clamp(((point[0]-a[0])*dx+(point[1]-a[1])*dz)/(dx*dx+dz*dz||1),0,1);
     distance=Math.min(distance,Math.hypot(point[0]-a[0]-t*dx,point[1]-a[1]-t*dz));
    }
    ranked.push({unit,distance});
   }
   ranked.sort((a,b)=>a.distance-b.distance);
   // Avoid assigning a flat to an ambiguous shared edge or a remote surface.
   if(!ranked.length||ranked[0].distance>3.2||
      (ranked[1]&&ranked[1].distance-ranked[0].distance<.075))return null;
   return ranked[0].unit;
  }
  describe(hit){
   const name=Object.entries(D.blocks).find(([,b])=>b.id===hit.block)?.[0];if(!name)return null;
   const level=hit.point[1]<D.assumptions.groundFloorHeight?1:Math.floor((hit.point[1]-D.assumptions.groundFloorHeight)/D.assumptions.typicalFloorHeight)+2;
   const actualLevel=clamp(level,1,Math.max(...D.blocks[name].levels));
   let nearest=null,distance=Infinity;
   for(const p of D.pairs.filter(p=>p.block===name)){
    if(hit.point[1]>this.model.top(p.storeys)+1.5)continue;
    const point=[hit.point[0],hit.point[2]],poly=p._world.poly;
    let d=this.model.inside(point,poly)?0:Infinity;
    for(let i=0;i<poly.length;i++){
     const a=poly[i],b=poly[(i+1)%poly.length],dx=b[0]-a[0],dz=b[1]-a[1];
     const t=clamp(((point[0]-a[0])*dx+(point[1]-a[1])*dz)/(dx*dx+dz*dz||1),0,1);
     d=Math.min(d,Math.hypot(point[0]-a[0]-t*dx,point[1]-a[1]-t*dz));
    }
    if(d<distance){distance=d;nearest=p;}
   }
   const pair=distance<3.2&&hit.category!==4?nearest:null;
   let unit=null,location=pair?`Near paired stacks ${pair.units.join(' / ')} · no flat assigned`:'Common / core face · no flat assigned';
   if(pair&&pair.storeys>20&&[17,34].includes(actualLevel))location='Sky-terrace band · no flat assigned';
   else if(pair&&actualLevel<pair.firstResidential)location='Below residential floors · no flat assigned';
   else if(pair&&hit.point[1]>=this.model.top(pair.storeys))location='Roof / parapet band · no flat assigned';
   else if(hit.category===6)location='Terrace edge · no flat assigned';
   else if(pair&&[1,2,3,5].includes(hit.category)){
    unit=this.unitAt(hit,pair);
    if(unit!==null)location=`Unit #${unit} · stack mapped from plan`;
   }
   return {block:name,unit,level:actualLevel,height:hit.point[1],pair:pair?pair.units:null,location,surface:names[hit.category]||'Exterior face'};
  }
  hover(x,y){
   if(this.phase!=='pick')return;this.hoverPosition=[x,y];if(this.hoverFrame)return;
   this.hoverFrame=requestAnimationFrame(()=>{
    this.hoverFrame=0;if(this.phase!=='pick')return;
    const [px,py]=this.hoverPosition,hit=this.at(px,py);this.hoverHit=hit;
    const el=$('unitHover'),marker=$('unitMarker'),ok=this.valid(hit);
    const desc=ok?this.describe(hit):null;
    el.textContent=ok?`BLK ${desc.block} · ${desc.unit!==null?'#'+desc.unit:'no unit assigned'} · approx. L${desc.level} · click to look out`:hit?.block>=100?'Surrounding project · context only. Choose a Banks façade':hit?.block?'Choose a vertical façade, not a roof or ledge':'Point at a residential façade';
    el.dataset.unit=desc?.unit!==null&&desc?.unit!==undefined?String(desc.unit):'';
    el.hidden=false;el.classList.toggle('valid',ok);
    const w=this.renderer.canvas.clientWidth,h=this.renderer.canvas.clientHeight;
    el.style.maxWidth=Math.max(0,Math.min(320,w-16))+'px';
    el.style.left=clamp(px+18,8,Math.max(8,w-el.offsetWidth-8))+'px';
    el.style.top=clamp(py+20,8,Math.max(8,h-el.offsetHeight-8))+'px';
    marker.hidden=!ok;marker.style.left=px+'px';marker.style.top=py+'px';
   });
  }
  tryPick(x,y){
   if(this.phase!=='pick')return false;const hit=this.at(x,y);
   if(!this.valid(hit)){
    this.toast(hit?.block>=100?'Surrounding projects are context only. Choose an Ulu Pandan Banks façade.':hit?.block?'Choose a vertical façade, not a roof or horizontal ledge.':'No residential façade at that point. Orbit or zoom to an unobstructed face.');return false;
   }
   this.enter(hit);return true;
  }
  enter(hit){
   if(!this.valid(hit))return false;if(this.phase==='view')this.restore();
   this.cancelAnimation();const r=this.renderer;
   const controls=[...document.querySelectorAll('[data-mode],#isolate,#labels,#stacks,#trees,#amenities,#planOverlay,#slice,#clearSelection')];
   this.saved={cam:JSON.parse(JSON.stringify(r.cam)),state:{...r.state},name:$('viewName').textContent,sub:$('viewSub').textContent,
    presets:[...document.querySelectorAll('[data-view].active')].map(b=>b.dataset.view),
    controls:controls.map(el=>({el,disabled:el.disabled,checked:el.checked,value:el.value})),
    sliceLabel:$('sliceValue').textContent,legend:$('anatomyLegend').hidden,
    modes:[...document.querySelectorAll('[data-mode].active')].map(b=>b.dataset.mode)};
   this.spot={...this.describe(hit),point:[...hit.point],normal:[...hit.normal],category:hit.category};
   // The click height is retained; no hidden floor snapping. Stand just outside
   // the visible surface, not inside the model's opaque exterior shell.
   const outward=V.norm([hit.normal[0],0,hit.normal[2]]),eye=V.add(hit.point,V.mul(outward,.6));
   this.spot.outwardYaw=Math.atan2(outward[0],-outward[2]);
   r.fp={eye,yaw:this.spot.outwardYaw,pitch:-Math.PI/12,fov:60};
   Object.assign(r.state,{clip:180,isolate:0,selected:0,trees:true,amenities:true,roof:true,plan:false,mode:0});
   for(const c of this.saved.controls)c.el.disabled=true;
   $('isolate').checked=false;$('planOverlay').checked=false;$('trees').checked=true;$('amenities').checked=true;
   $('labels').checked=false;$('stacks').checked=false;$('slice').value=45;$('sliceValue').textContent='Full model';$('anatomyLegend').hidden=true;
   document.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('active',b.dataset.mode==='0'));
   document.querySelectorAll('[data-view]').forEach(b=>b.classList.remove('active'));
   this.phase='view';this.hideHover();$('toast').classList.remove('show');this.updateUI();r.request(true);
   r.canvas.focus({preventScroll:true});return true;
  }
  restore(){
   if(!this.saved)return;
   const r=this.renderer,s=this.saved;r.fp=null;r.cam=JSON.parse(JSON.stringify(s.cam));Object.assign(r.state,s.state);
   for(const c of s.controls){c.el.disabled=c.disabled;if(c.checked!==undefined)c.el.checked=c.checked;if(c.value!==undefined)c.el.value=c.value;}
   $('sliceValue').textContent=s.sliceLabel;$('anatomyLegend').hidden=s.legend;
   $('viewName').textContent=s.name;$('viewSub').textContent=s.sub;
   document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('active',s.presets.includes(b.dataset.view)));
   document.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('active',s.modes.includes(b.dataset.mode)));
   this.saved=null;r.request(true);
  }
  exit(){
   if(this.phase==='off')return;
   this.cancelAnimation();this.restore();this.phase='off';this.hideHover();this.updateUI();this.renderer.request(true);
   const notice=$('unitMobileNotice');if(notice?.open)notice.close();
  }
  repick(){this.cancelAnimation();this.restore();this.phase='pick';this.hideHover();this.updateUI();this.renderer.request(true);this.renderer.canvas.focus({preventScroll:true});}
  look(dx,dy){
   if(this.phase!=='view')return;
   const f=this.renderer.fp;f.yaw-=dx*.004;f.pitch=clamp(f.pitch+dy*.004,-Math.PI*.47,Math.PI*.47);this.renderer.request();
  }
  setFov(value){if(this.phase!=='view')return;this.renderer.fp.fov=clamp(value,35,90);this.updateReadout();this.renderer.request();}
  zoom(factor){if(this.phase==='view')this.setFov(this.renderer.fp.fov*factor);}
  faceOutward(){if(this.phase!=='view')return;this.renderer.fp.yaw=this.spot.outwardYaw;this.renderer.fp.pitch=-Math.PI/12;this.renderer.request();}
  key(key){
   if(key==='Escape'&&this.phase!=='off'){this.exit();return true;}
   if(this.phase==='pick'&&(key==='Enter'||key===' ')&&document.activeElement===this.renderer.canvas){this.tryPick(this.renderer.canvas.clientWidth/2,this.renderer.canvas.clientHeight/2);return true;}
   if(this.phase!=='view')return false;
   const f=this.renderer.fp;
   if(key==='ArrowLeft')f.yaw-=.065;else if(key==='ArrowRight')f.yaw+=.065;
   else if(key==='ArrowUp')f.pitch=clamp(f.pitch+.045,-Math.PI*.47,Math.PI*.47);
   else if(key==='ArrowDown')f.pitch=clamp(f.pitch-.045,-Math.PI*.47,Math.PI*.47);
   else if(key==='+'||key==='=')this.zoom(.91);else if(key==='-')this.zoom(1.1);
   else if(key.toLowerCase()==='o')this.faceOutward();else return false;
   this.renderer.request();return true;
  }
  setHUDMinimised(minimised){
   if(this.phase!=='view')return;
   this.hudMinimised=Boolean(minimised);
   this.updateHUD();
   // Only DOM visibility changes: the fixed eye, direction, lens, selection and
   // saved estate state remain untouched. Keep the same toggle in both layouts.
  }
  updateHUD(){
   const hud=$('unitHUD'),toggle=$('unitHUDToggle'),minimised=this.hudMinimised;
   const focusedDetail=$('unitHUDDetails').contains(document.activeElement);
   hud.classList.toggle('is-minimised',minimised);
   $('unitHUDDetails').hidden=minimised;$('unitHUDNote').hidden=minimised;
   toggle.setAttribute('aria-expanded',String(!minimised));
   toggle.setAttribute('aria-label',minimised?'Restore unit viewpoint details':'Minimise unit viewpoint details');
   toggle.title=minimised?'Restore details':'Minimise details';
   $('unitHUDToggleIcon').setAttribute('d',minimised?'M4 8V4h4M12 4h4v4M16 12v4h-4M8 16H4v-4':'M4 10h12');
   // A collapsed card must not inherit the scroll position of the full card.
   hud.scrollTop=0;
   if(minimised&&focusedDetail&&!hud.hidden)toggle.focus({preventScroll:true});
  }
  updateReadout(){
   const f=this.renderer.fp;if(!f)return;
   const bearing=((f.yaw*180/Math.PI)%360+360)%360;
   const cardinal=['N','NE','E','SE','S','SW','W','NW'][Math.round(bearing/45)%8];
   $('unitBearing').textContent=`${Math.round(bearing)%360}° ${cardinal}`;
   $('unitPitch').textContent=`${Math.round(f.pitch*180/Math.PI)}° tilt`;
   $('unitFovValue').textContent=`${Math.round(f.fov)}°`;$('unitFov').value=f.fov;
   $('compassNeedle').style.transform=`rotate(${-bearing}deg)`;
  }
  updateUI(){
   const active=this.phase!=='off',view=this.phase==='view',pick=this.phase==='pick',vp=$('viewport');
   vp.classList.toggle('unit-picking',pick);vp.classList.toggle('unit-viewing',view);
   $('unitModeButton').classList.toggle('active',active);$('unitModeButton').setAttribute('aria-pressed',String(active));
   $('unitButtonText').textContent=active?'Exit unit perspective':'Choose a façade point';
   $('unitModeStatus').textContent=pick?'Click a vertical façade in the model.':view?'Drag to look around from this fixed point.':'See the model from any visible façade point.';
   $('unitPickBanner').hidden=!pick;$('unitHUD').hidden=!view;
   if(!view)this.hudMinimised=false;this.updateHUD();
   $('unitCentreAim').hidden=!pick;$('unitCentreAim').classList.toggle('keyboard',document.activeElement===this.renderer.canvas);
   $('zoomIn').title=view?'Narrow field of view':'Zoom in';$('zoomOut').title=view?'Widen field of view':'Zoom out';
   this.renderer.canvas.setAttribute('aria-label',view?'Unit perspective. Drag or use arrow keys to look around. Scroll changes the lens, not the camera position. Escape returns to the estate.':pick?'Choose a façade point. Drag to orbit, then click a vertical residential façade. Keyboard: arrows to orbit, Enter selects the centre, Escape cancels.':'Ulu Pandan Banks 3D model. Drag to orbit, right-drag to pan, scroll to zoom.');
   document.querySelector('.navigation-hint').innerHTML=view?'<span>Drag <b>look around</b></span><i></i><span>Scroll <b>lens</b></span><i></i><span>Esc <b>return</b></span>':this.navigationHTML;
   if(view){
    $('unitHUDNote').textContent=this.renderer.state.surroundings?'*Approximate heights; camera 0.6 m outside the clicked face. Vista, Glades and the retained park are visible as approximate context. The wider city is not reconstructed.':'*Approximate heights; camera 0.6 m outside the clicked face. Full Banks estate shown. Vista, Glades and the retained park are hidden; enable Show surrounding projects to include them.';
    $('viewName').textContent='Unit perspective';$('viewSub').textContent='FIXED EXTERIOR CAMERA';
    $('unitBlock').textContent=`Block ${this.spot.block}`;
    $('unitLocation').textContent=`${this.spot.location} · Approx. level ${this.spot.level}`;
    $('unitHeight').textContent=`${this.spot.height.toFixed(1)} m`;
    this.updateReadout();
   }
  }
  exportCaption(){
   if(this.phase!=='view')return null;
   const f=this.renderer.fp,bearing=((f.yaw*180/Math.PI)%360+360)%360;
   return `BLK ${this.spot.block}${this.spot.unit!==null?' / #'+this.spot.unit:''} / approx. L${this.spot.level} / ${this.spot.height.toFixed(1)} m / bearing ${Math.round(bearing)%360}° / vertical FOV ${Math.round(f.fov)}°`;
  }
 }
 U.UnitPerspective=UnitPerspective;
})(window.UPB,window.UPB_DATA);
