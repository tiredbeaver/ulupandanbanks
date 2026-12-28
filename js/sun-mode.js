/* Non-modal sun-study controls. The scene remains orbitable while the panel is
 * open; the lighting state lives independently of the Unit Perspective camera.
 */
'use strict';
(function (U) {
 const $=id=>document.getElementById(id),S=U.Solar,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 class SunDirection {
  constructor({renderer,unitMode,toast}) {
   this.renderer=renderer;this.unitMode=unitMode;this.toast=toast;
   this.active=false;this.minimised=false;this.month=S.config.defaultMonth;this.minutes=S.config.defaultMinute;
   this.pending=0;this.lastApply=0;this.eventsCache=new Map();this.pathCache=new Map();this.lastPhase='off';
   $('sunModeButton').onclick=()=>this.active?this.exit():this.enter();
   $('sunHUDToggle').onclick=()=>this.setMinimised(!this.minimised);
   $('sunExit').onclick=()=>this.exit();$('sunDefaults').onclick=()=>this.setSelection(4,960,true);
   $('sunMonth').oninput=()=>this.setSelection(+$('sunMonth').value,this.minutes);
   $('sunTime').oninput=()=>this.setSelection(this.month,+$('sunTime').value);
   // Commit the final drag/key value immediately, not a stale throttled value.
   for(const id of ['sunMonth','sunTime'])$(id).addEventListener('change',()=>this.flush());
   $('sunModeButton').disabled=false;this.readout();this.updatePanel();
  }
  enter(){
   this.beforeEnter?.();
   if(this.active){this.setMinimised(false);return;}
   this.active=true;this.minimised=false;
   $('sidebar').classList.remove('open');
   // Do not rotate, reposition, isolate or clip the estate. A selected unit view
   // remains at precisely the same eye while the sunlight changes around it.
   if(this.unitMode?.phase==='view'&&matchMedia('(max-width:800px)').matches)this.unitMode.setHUDMinimised(true);
   this.lastPhase=this.unitMode?.phase||'off';this.readout();this.updatePanel();this.flush();
   $('sunMonth').focus({preventScroll:true});
  }
  exit({focus=true}={}){
   if(!this.active)return;
   if(this.pending)clearTimeout(this.pending);this.pending=0;this.active=false;this.minimised=false;
   this.renderer.setSolarLight(null);this.updatePanel();
   if(focus)$('sunModeButton').focus({preventScroll:true});
  }
  setSelection(month,minutes,immediate=false){
   if(!Number.isFinite(month)||!Number.isFinite(minutes))return;
   this.month=clamp(Math.round(month),1,12);
   this.minutes=clamp(Math.round(minutes/S.config.stepMinutes)*S.config.stepMinutes,S.config.minMinute,S.config.maxMinute);
   this.readout();if(this.active){if(immediate)this.flush();else this.schedule();}
  }
  schedule(){
   if(this.pending)return;
   // UI values update on every input. Shadow-map updates are coalesced while
   // dragging so slow devices do not accumulate obsolete month/time frames.
   const delay=Math.max(0,100-(performance.now()-this.lastApply));
   this.pending=setTimeout(()=>{this.pending=0;this.apply();},delay);
  }
  flush(){if(this.pending)clearTimeout(this.pending);this.pending=0;if(this.active)this.apply();}
  apply(){
   if(!this.active)return;this.lastApply=performance.now();
   this.renderer.setSolarLight(this.sample.lighting);
   this.updateContext();
  }
  readout(){
   const p=this.sample=S.sample(this.month,this.minutes);
   let events=this.eventsCache.get(this.month);
   if(!events){events=S.dayEvents({month:this.month});this.eventsCache.set(this.month,events);}
   this.events=events;
   $('sunMonth').value=this.month;$('sunTime').value=this.minutes;
   $('sunMonthValue').textContent=S.monthNames[this.month-1];$('sunTimeValue').textContent=S.clock(this.minutes);
   $('sunMonth').setAttribute('aria-valuetext',S.monthNames[this.month-1]);$('sunTime').setAttribute('aria-valuetext',`${S.clock(this.minutes)} Singapore time`);
   $('sunDate').textContent=`15 ${S.months[this.month-1]} ${S.config.year} · Singapore time (UTC+8)`;
   $('sunBearing').textContent=`${p.azimuth.toFixed(1)}° ${S.cardinal(p.azimuth)}`;
   $('sunAltitude').textContent=`${p.apparentElevation.toFixed(1)}°`;
   $('sunPhase').textContent=p.lighting.phase;
   $('sunRise').textContent=S.clock(events.sunrise);$('sunSet').textContent=S.clock(events.sunset);
   $('sunCompactValue').textContent=`${S.months[this.month-1]} · ${S.clock(this.minutes)}`;
   const h=p.apparentElevation;
   $('sunHorizonNote').textContent=h<=0?'The sun’s centre is below the horizon. Diffuse twilight only; no direct beam.':h<8?'Low-angle sun: warmer, weaker light and longer shadows.':'Sun direction and shadow length update with both sliders.';
   const illuminated=p.lighting.windowLightsActive;
   $('sunWindowNote').textContent=illuminated?'Window lights on · fixed 20% of residential glazing.':'Window lights off · active 7–8 am and 6–7 pm, inclusive.';
   $('sunWindowNote').dataset.active=String(illuminated);
   $('sunHUD').dataset.phase=h<=0?'twilight':h<18?'low-sun':'day';
   // A north-up compass shows the source direction, never the shadow direction.
   const a=p.azimuth*Math.PI/180,x=38+23*Math.sin(a),y=38-23*Math.cos(a);
   $('sunCompassLine').setAttribute('x2',x.toFixed(2));$('sunCompassLine').setAttribute('y2',y.toFixed(2));
   $('sunCompassDot').setAttribute('cx',x.toFixed(2));$('sunCompassDot').setAttribute('cy',y.toFixed(2));
   $('sunCompass').setAttribute('aria-label',`Sun from ${S.cardinal(p.azimuth)}, ${p.azimuth.toFixed(1)} degrees clockwise from model north`);
   this.updateProfile();this.updateStatus();
  }
  updateProfile(){
   const map=(minute,elevation)=>[8+(minute-420)/720*284,53-clamp(elevation,0,90)/90*44];
   let d=this.pathCache.get(this.month);
   if(!d){d=[];for(let minute=420;minute<=1140;minute+=10){const p=S.position({month:this.month,minutes:minute});d.push(map(minute,p.apparentElevation).map(v=>v.toFixed(2)).join(','));}d='M'+d.join(' L');this.pathCache.set(this.month,d);}
   $('sunDayCurve').setAttribute('d',d);
   const [x,y]=map(this.minutes,this.sample.apparentElevation);
   $('sunDayDot').setAttribute('cx',x);$('sunDayDot').setAttribute('cy',y);
   $('sunDayCursor').setAttribute('x1',x);$('sunDayCursor').setAttribute('x2',x);$('sunDayCursor').setAttribute('y1',y);
  }
  updateStatus(){
   $('sunModeStatus').textContent=this.active?`${S.months[this.month-1]} · ${S.clock(this.minutes)} SGT · ${this.sample.lighting.phase.toLowerCase()}`:'Study seasonal light and façade shadows.';
  }
  updateContext(){
   if(!this.active)return;const r=this.renderer,s=r.state,warnings=[];
   if(!s.surroundings)warnings.push('Neighbouring projects are hidden; their shadows are omitted.');
   if(s.isolate)warnings.push('Block isolation removes other Banks shadow casters.');
   if(s.clip<180)warnings.push('The height cut also cuts the shadow-casting geometry.');
   if(!s.trees)warnings.push('Planting shadows are disabled.');
   if(s.plan)warnings.push('The source-plan overlay does not show sunlight shading.');
   if(!r.shadowAvailable)warnings.push('Shadow maps are unavailable on this device; directional light only.');
   const text=warnings.join(' ')||'All modelled neighbouring blocks are included. Unmodelled surroundings are excluded.';
   if($('sunContextNote').textContent!==text)$('sunContextNote').textContent=text;
  }
  setMinimised(value){
   if(!this.active)return;this.minimised=Boolean(value);
   if(!this.minimised&&this.unitMode?.phase==='view'&&matchMedia('(max-width:800px)').matches)this.unitMode.setHUDMinimised(true);
   const inside=$('sunHUDDetails').contains(document.activeElement);
   this.updatePanel();if(this.minimised&&inside)$('sunHUDToggle').focus({preventScroll:true});
  }
  updatePanel(){
   const h=$('sunHUD'),toggle=$('sunHUDToggle');h.hidden=!this.active;h.classList.toggle('is-minimised',this.minimised);
   $('sunHUDDetails').hidden=this.minimised;$('sunCompactValue').hidden=!this.minimised;
   toggle.setAttribute('aria-expanded',String(!this.minimised));toggle.setAttribute('aria-label',this.minimised?'Expand sun direction controls':'Minimise sun direction controls');toggle.title=this.minimised?'Expand sun controls':'Minimise sun controls';
   $('sunHUDToggleIcon').setAttribute('d',this.minimised?'M4 8V4h4M12 4h4v4M16 12v4h-4M8 16H4v-4':'M4 10h12');
   $('sunModeButton').setAttribute('aria-pressed',String(this.active));$('sunModeButton').classList.toggle('active',this.active);
   $('sunButtonText').textContent=this.active?'Exit sun direction':'Explore sun direction';
   $('viewport').classList.toggle('sun-studying',this.active);h.scrollTop=0;this.updateStatus();this.updateContext();
  }
  onRender(){
   if(!this.active)return;this.updateContext();
   const phase=this.unitMode?.phase||'off';
   if(phase!==this.lastPhase){
    if(phase==='pick'||phase==='view'&&matchMedia('(max-width:800px)').matches)this.setMinimised(true);
    this.lastPhase=phase;
   }
  }
  exportCaption(){
   if(!this.active)return null;const p=this.sample;
   return `15 ${S.months[this.month-1]} ${S.config.year} / ${S.clock(this.minutes)} SGT / ${p.azimuth.toFixed(1)}° ${S.cardinal(p.azimuth)} / elevation ${p.apparentElevation.toFixed(1)}°${p.lighting.windowLightsActive?' / window lights on':''}`;
  }
 }
 U.SunDirection=SunDirection;
})(window.UPB);
