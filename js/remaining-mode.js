/* Availability-driven lighting and a non-modal unit-distribution editor.
 * Sun and Remaining units share one lighting controller, but neither moves the
 * camera. Exiting restores the earlier sun selection, if it was active.
 */
'use strict';
(function(U){
 const $=id=>document.getElementById(id),A=U.Availability;
 class RemainingUnits{
  constructor({renderer,model,unitMode,sunMode,toast,config=window.UPB_AVAILABILITY_CONFIG}){
   this.renderer=renderer;this.model=model;this.unitMode=unitMode;this.sunMode=sunMode;this.toast=toast;
   this.catalog=A.catalogue(model.data);this.auth=new U.EditorAuth(config?.auth||{});this.store=new A.AvailabilityStore({catalog:this.catalog,config,auth:this.auth});
   this.active=false;this.minimised=false;this.editing=false;this.block='';this.cells=new Map();this.savedSun=null;this.lastPhase='off';this.lastLightingSignature=null;this.lastEditMessage='';
   this.fixedSample=U.Solar.sample(4,1110);
   $('remainingModeButton').onclick=()=>this.active?this.exit():this.enter();
   $('remainingHUDToggle').onclick=()=>this.setMinimised(!this.minimised);
   $('remainingExit').onclick=()=>this.exit();
   $('editAvailability').onclick=()=>this.setEditing(!this.editing);
   $('availabilityBlock').onchange=()=>this.setBlock($('availabilityBlock').value);
   $('availabilityRetry').onclick=()=>{this.lastEditMessage='';this.store.retry();};
   $('availabilityGrid').addEventListener('keydown',e=>this.gridKey(e));
   this.unsubscribe=this.store.subscribe(()=>{if(this.active)this.applyWindows();this.updateReadout();});
   this.bindAuthUI();this.unsubscribeAuth=this.auth.subscribe(()=>{
    if(!this.auth.authorised)this.editing=false;
    else this.store.writeDenied=false;
    this.updatePanel();this.updateReadout();
   });
   // One light owner at a time. This hook preserves independent sun controls.
   this.sunMode.beforeEnter=()=>{if(this.active)this.exit({focus:false,restoreSun:false});};
   $('remainingModeButton').disabled=false;this.updatePanel();this.updateReadout();
   this.store.start();window.addEventListener('pagehide',()=>{this.auth.dispose();this.store.dispose();},{once:true});
  }
  enter(){
   if(this.active){this.setMinimised(false);return;}
   this.savedSun=this.sunMode.active?{month:this.sunMode.month,minutes:this.sunMode.minutes,minimised:this.sunMode.minimised}:null;
   this.sunMode.exit({focus:false});this.active=true;this.minimised=false;
   this.lastPhase=this.unitMode?.phase||'off';this.lastLightingSignature=null;
   $('sidebar').classList.remove('open');
   if(this.unitMode?.phase==='view'&&matchMedia('(max-width:800px)').matches)this.unitMode.setHUDMinimised(true);
   this.applyWindows();this.renderer.setSolarLight({...this.fixedSample.lighting,windowLightsActive:true});
   this.updatePanel();this.updateReadout();this.store.refresh();
   $('editAvailability').focus({preventScroll:true});
  }
  exit({focus=true,restoreSun=true}={}){
   if(!this.active)return;this.closeAuthDialog();const previous=this.savedSun;this.savedSun=null;this.active=false;this.minimised=false;
   this.renderer.setAvailabilityWindows(null);this.renderer.setSolarLight(null);this.lastLightingSignature=null;
   this.updatePanel();this.updateReadout();
   if(restoreSun&&previous){this.sunMode.setSelection(previous.month,previous.minutes);this.sunMode.enter();this.sunMode.setMinimised(previous.minimised);}
   if(focus)$('remainingModeButton').focus({preventScroll:true});
  }
  applyWindows(){
   if(!this.active)return;
   const keys=this.store.availableKeys(),signature=[...keys].sort().join('|');
   if(signature!==this.lastLightingSignature){this.renderer.setAvailabilityWindows(keys);this.lastLightingSignature=signature;}
  }
  setMinimised(value){
   if(!this.active)return;this.minimised=!!value;
   if(!this.minimised&&this.unitMode?.phase==='view'&&matchMedia('(max-width:800px)').matches)this.unitMode.setHUDMinimised(true);
   const inside=$('remainingHUDDetails').contains(document.activeElement);this.updatePanel();
   if(this.minimised&&inside)$('remainingHUDToggle').focus({preventScroll:true});
  }
  setEditing(value){
   if(value&&!this.auth.authorised){this.openAuthDialog();return;}
   this.editing=!!value;this.updatePanel();
   if(this.editing)$('availabilityBlock').focus({preventScroll:true});
  }
  bindAuthUI(){
   $('availabilityLock').onclick=()=>{this.lastEditMessage='';this.auth.signOut();$('editAvailability').focus({preventScroll:true});};
   $('editorAuthClose').onclick=$('editorAuthCancel').onclick=()=>this.closeAuthDialog();
   $('availabilityAuthDialog').addEventListener('cancel',e=>{e.preventDefault();this.closeAuthDialog();});
   $('availabilityAuthDialog').addEventListener('close',()=>{this.auth.cancelSignIn();$('editorAuthPassword').value='';});
   $('editorAuthShowPassword').onclick=()=>{const field=$('editorAuthPassword'),show=field.type==='password';field.type=show?'text':'password';$('editorAuthShowPassword').textContent=show?'Hide':'Show';$('editorAuthShowPassword').setAttribute('aria-label',show?'Hide password':'Show password');$('editorAuthShowPassword').setAttribute('aria-pressed',String(show));};
   $('editorAuthForm').onsubmit=e=>{e.preventDefault();this.submitAuth();};
   for(const type of ['pointerdown','keydown'])$('availabilityEditor').addEventListener(type,e=>{if(e.isTrusted)this.auth.touch();});
  }
  openAuthDialog(){
   if(!this.active)return;
   const ready=this.auth.configured,preset=this.auth.config.editorEmail;
   $('editorAuthEmailRow').hidden=!!preset;$('editorAuthEmail').required=!preset;
   $('editorAuthEmail').value=preset||'';$('editorAuthPassword').value='';$('editorAuthPassword').type='password';
   $('editorAuthShowPassword').textContent='Show';$('editorAuthShowPassword').setAttribute('aria-label','Show password');$('editorAuthShowPassword').setAttribute('aria-pressed','false');
   $('editorAuthError').textContent='';$('editorAuthSetup').hidden=ready;this.authFormBusy(false);
   if(!$('availabilityAuthDialog').open)$('availabilityAuthDialog').showModal();
   (ready?(preset?$('editorAuthPassword'):$('editorAuthEmail')):$('editorAuthCancel')).focus({preventScroll:true});
  }
  closeAuthDialog(){
   this.auth.cancelSignIn();$('editorAuthPassword').value='';
   if($('availabilityAuthDialog').open)$('availabilityAuthDialog').close();
   this.authFormBusy(false);
  }
  authFormBusy(busy){
   const disabled=busy||!this.auth.configured;
   for(const id of ['editorAuthSubmit','editorAuthEmail','editorAuthPassword','editorAuthShowPassword'])$(id).disabled=disabled;
   $('editorAuthForm').setAttribute('aria-busy',String(busy));$('editorAuthSubmit').textContent=busy?'Checking…':'Unlock editing';
  }
  async submitAuth(){
   if(this.auth.state==='signing-in')return;
   this.authFormBusy(true);$('editorAuthError').textContent='';
   let password=$('editorAuthPassword').value;$('editorAuthPassword').value='';
   try{
    await this.auth.signIn($('editorAuthEmail').value,password);
    if(!$('availabilityAuthDialog').open||!this.active)return;
    this.closeAuthDialog();this.lastEditMessage='';this.setEditing(true);this.updateReadout();
   }catch(e){if($('availabilityAuthDialog').open){$('editorAuthError').textContent=e.message;}}
   finally{password='';this.authFormBusy(false);if($('availabilityAuthDialog').open&&this.auth.configured)$('editorAuthPassword').focus({preventScroll:true});}
  }
  setBlock(value){
   this.block=this.catalog.blocks.has(value)?value:'';$('availabilityBlock').value=this.block;
   this.buildGrid();this.updatePanel();this.updateReadout();
  }
  cellType(pair,floor){
   if((floor===17||floor===34)&&pair.storeys>20&&floor<=pair.storeys)return 'Sky terrace';
   if(floor===pair.storeys+1)return 'Roof garden';
   if(floor>pair.storeys)return '';
   return floor<pair.firstResidential?'Non-res.':'—';
  }
  buildGrid(){
   const table=$('availabilityGrid');table.replaceChildren();this.cells.clear();if(!this.block)return;
   const b=this.catalog.blocks.get(this.block),cap=document.createElement('caption');
   cap.textContent=`Block ${b.name}, ${b.total} residential flats. Highest floor first; stacks ordered as in the unit distribution.`;table.append(cap);
   table.style.minWidth=`${45+b.stacks.length*59}px`;
   const head=document.createElement('thead'),hr=document.createElement('tr'),level=document.createElement('th');level.scope='col';level.className='floor-head';level.textContent='Floor';hr.append(level);
   b.pairs.forEach((pair,pi)=>pair.units.forEach((stack,si)=>{
    const th=document.createElement('th');th.scope='col';th.textContent=String(stack);if(si===1&&pi<b.pairs.length-1)th.className='pair-end';
    const room=document.createElement('small');room.textContent=`${pair.rooms}-room`;th.append(room);hr.append(th);
   }));head.append(hr);table.append(head);
   const body=document.createElement('tbody');
   for(let floor=b.maxFloor;floor>=1;floor--){
    const row=document.createElement('tr');row.dataset.floor=String(floor);if(floor===17||floor===34)row.classList.add('terrace-row');
    const th=document.createElement('th');th.scope='row';th.className='floor-cell';th.textContent=String(floor).padStart(2,'0');row.append(th);
    b.pairs.forEach((pair,pi)=>pair.units.forEach((stack,si)=>{
     const td=document.createElement('td');if(si===1&&pi<b.pairs.length-1)td.classList.add('pair-end');
     const id=A.key(b.name,floor,stack),u=this.catalog.units.get(id);
     if(u){const button=document.createElement('button');button.type='button';button.className='availability-cell';button.dataset.unitKey=id;button.dataset.floor=String(floor);button.dataset.stack=String(stack);button.onclick=()=>this.toggleUnit(id);td.append(button);this.cells.set(id,button);}
     else{const text=this.cellType(pair,floor);td.classList.add('nonunit');if(!text)td.classList.add('above-roof');td.textContent=text||'—';td.setAttribute('aria-label',`Floor ${floor}, stack ${stack}: ${text||'above this wing’s roof'}. Not a residential flat.`);}
     row.append(td);
    }));body.append(row);
   }
   table.append(body);$('availabilityGridScroll').scrollTop=0;$('availabilityGridScroll').scrollLeft=0;
   $('availabilityGridTitle').textContent=`Block ${b.name} · unit distribution`;
  }
  async toggleUnit(id){
   this.lastEditMessage='';
   try{const value=!this.store.getValue(id),u=this.catalog.units.get(id),ok=await this.store.setAvailable(id,value);
    if(ok){this.lastEditMessage=`Saved ${u.block} ${A.label(u.floor,u.stack)} as ${this.store.getValue(id)?'available':'unavailable'}.`;this.updateReadout();}
   }catch(e){this.lastEditMessage=e.code?.startsWith('AUTH_')?'Editing is locked. Sign in again; no availability change was saved.':e.status===401||e.status===403?'Save denied. The cell was not confirmed; check database write permissions.':'Save not confirmed. The cell uses the last database value; reconnect to verify.';this.updateReadout();this.toast(this.lastEditMessage);}
  }
  gridKey(e){
   const cell=e.target.closest('.availability-cell');if(!cell||!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
   e.preventDefault();e.stopPropagation();const b=this.catalog.blocks.get(this.block),stack=Number(cell.dataset.stack),floor=Number(cell.dataset.floor),index=b.stacks.indexOf(stack);let target;
   if(e.key==='ArrowUp'||e.key==='ArrowDown'){
    const step=e.key==='ArrowUp'?1:-1;for(let f=floor+step;f>=1&&f<=b.maxFloor;f+=step){const c=this.cells.get(A.key(b.name,f,stack));if(c&&!c.disabled){target=c;break;}}
   }else{
    const cells=b.stacks.map(s=>this.cells.get(A.key(b.name,floor,s))).filter(c=>c&&!c.disabled);
    if(e.key==='Home')target=cells[0];else if(e.key==='End')target=cells.at(-1);
    else{const step=e.key==='ArrowLeft'?-1:1;for(let j=index+step;j>=0&&j<b.stacks.length;j+=step){const c=this.cells.get(A.key(b.name,floor,b.stacks[j]));if(c&&!c.disabled){target=c;break;}}}
   }
   target?.focus({preventScroll:true});target?.scrollIntoView({block:'nearest',inline:'nearest'});
  }
  updateReadout(){
   const s=this.store,n=s.count(),known=s.loaded,good=['live','polling'].includes(s.status);
   $('availabilityAuthStatus').textContent=this.auth.authorised?'Editor unlocked · this tab only.':(this.auth.configured?this.auth.message:'Viewing only · editor sign-in needs setup.');
   $('availabilityLock').hidden=!this.auth.authorised;
   $('remainingCount').textContent=known?String(n):'—';$('remainingTotal').textContent=`of ${this.catalog.total.toLocaleString('en-SG')} available`;
   $('remainingCompactValue').textContent=known?`${n} available · ${good?'Apr · 6:30 pm':'connection interrupted'}`:'Availability not loaded';
   $('remainingConnection').textContent=s.writeDenied?'Connected for reading · saving denied. Check editor authentication / database rules.':s.message;
   $('remainingConnection').dataset.state=s.writeDenied?'denied':s.status;
   $('remainingSaveStatus').textContent=s.pending.size?`Saving ${s.pending.size} ${s.pending.size===1?'change':'changes'}…`:this.lastEditMessage;
   $('remainingModeStatus').textContent=this.active?(known?`${n} available · April 6:30 pm${good?'':' · connection interrupted'}`:'April 6:30 pm · awaiting availability'):'Available units glow at April · 6:30 pm.';
   for(const [id,button]of this.cells){
    const u=this.catalog.units.get(id),on=s.getValue(id),pending=s.pending.has(id),state=on?'available':'unavailable';
    button.textContent=pending?'…':on?'✓':'–';button.classList.toggle('is-available',on);button.classList.toggle('is-pending',pending);button.disabled=!s.canEdit||pending;
    button.setAttribute('aria-pressed',String(on));button.setAttribute('aria-busy',String(pending));
    button.setAttribute('aria-label',`Block ${u.block}, unit ${A.label(u.floor,u.stack)}, ${u.rooms}-room, ${known?state:'not loaded'}. ${pending?'Saving.':`Mark ${on?'unavailable':'available'}.`}`);
    button.title=`${u.block} ${A.label(u.floor,u.stack)} · ${u.rooms}-room · ${known?state:'not loaded'}`;
   }
   if(this.block){const b=this.catalog.blocks.get(this.block);$('availabilityBlockCount').textContent=known?`${s.count(this.block)} / ${b.total} available`:`${b.total} flats · not loaded`;}
   this.updateContext();
  }
  updateContext(){
   if(!this.active)return;const s=this.renderer.state,notes=[];
   if(s.isolate)notes.push('Other Banks blocks are hidden by isolation.');if(s.clip<180)notes.push('The height cut hides upper units.');if(s.plan)notes.push('Hide the registered plan for a clearer lighting view.');if(!this.renderer.shadowAvailable)notes.push('Shadow maps are unavailable on this device.');
   if(!notes.length)notes.push('All available Banks flats illuminate, including half-height glazing. Other windows remain dark.');
   const text=notes.join(' ');if($('remainingContextNote').textContent!==text)$('remainingContextNote').textContent=text;
  }
  updatePanel(){
   const h=$('remainingHUD'),t=$('remainingHUDToggle');h.hidden=!this.active;h.classList.toggle('is-minimised',this.minimised);h.classList.toggle('is-editing',this.editing&&!!this.block&&!this.minimised);
   $('remainingHUDDetails').hidden=this.minimised;$('remainingCompactValue').hidden=!this.minimised;$('availabilityEditor').hidden=!this.editing;$('availabilityGridPanel').hidden=!this.block;
   t.setAttribute('aria-expanded',String(!this.minimised));t.setAttribute('aria-label',this.minimised?'Expand remaining unit controls':'Minimise remaining unit controls');t.title=this.minimised?'Expand availability':'Minimise availability';
   $('remainingHUDToggleIcon').setAttribute('d',this.minimised?'M4 8V4h4M12 4h4v4M16 12v4h-4M8 16H4v-4':'M4 10h12');
   $('editAvailability').setAttribute('aria-expanded',String(this.editing));$('editAvailability').textContent=this.editing?'Close editor':'Edit availability';
   $('remainingModeButton').setAttribute('aria-pressed',String(this.active));$('remainingModeButton').classList.toggle('active',this.active);$('remainingButtonText').textContent=this.active?'Exit remaining units':'View remaining units';
   $('viewport').classList.toggle('remaining-viewing',this.active);
  }
  onRender(){
   if(!this.active)return;this.updateContext();const phase=this.unitMode?.phase||'off';
   if(phase!==this.lastPhase){if(phase==='pick'||phase==='view'&&matchMedia('(max-width:800px)').matches)this.setMinimised(true);this.lastPhase=phase;}
  }
  exportCaption(){return this.active?`REMAINING UNITS / ${this.store.loaded?this.store.count()+' available':'data not loaded'} / 15 Apr ${U.Solar.config.year} · 6:30 pm SGT / ${this.store.status==='live'?'live data':this.store.status==='polling'?'periodic refresh':'not live'}`:null;}
 }
 U.RemainingUnits=RemainingUnits;
})(window.UPB);
