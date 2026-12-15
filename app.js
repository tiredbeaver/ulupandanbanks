/* Ulu Pandan Banks unit explorer — footprint and circulation traced from HDB site plan. */
'use strict';
const base='https://upb-v1-default-rtdb.firebaseio.com/units';
const $=id=>document.getElementById(id);
const ns='http://www.w3.org/2000/svg';
const el=(tag,attrs={})=>{const e=document.createElementNS(ns,tag);for(const[k,v]of Object.entries(attrs))e.setAttribute(k,String(v));return e};
const modes={HOME:['Site overview','Flat types and preferences'],EDIT:['Edit preferences','Select a unit stack to update its attributes'],SUNLIGHT:['Sunlight ratings','Colour by sunlight rating'],NOISE:['Noise ratings','Colour by noise rating'],FLOOR:['Minimum acceptable floor','Show the minimum floor selected for each stack']};
const palette={four:'#f5e675',three:'#a7d48c',reject:'#bbc2bc',Excellent:'#72bb83',Quiet:'#72bb83',Normal:'#f5df72',Poor:'#efa35f',Noisy:'#efa35f'};
const pad=n=>String(n).padStart(2,'0');
const val=v=>v===undefined||v===null||v===''?'TBC':String(v);
const range=u=>`${pad(u.floors[0])} to ${pad(u.floors.at(-1))}`;
let mode='HOME',room=4,records={},selected=null;
const record=u=>records[u.n]||{};
let hoverUnit=null;
function tooltip(u,e){
 const d=record(u);hoverUnit=u;
 const tip=$('tip');
 const heading=document.createElement('div');heading.className='tip-heading';
 function identity(label,value){
  const item=document.createElement('span');item.className='tip-identity';
  const key=document.createElement('span');key.className='tip-identity-label';key.textContent=label;
  const text=document.createElement('span');text.textContent=value;
  item.append(key,document.createTextNode(' '),text);
  return item;
 }
 heading.append(identity('Block',u.b),document.createTextNode(' '),identity('Unit',`#${u.n}`));
 const table=document.createElement('table');table.className='tip-table';
 const body=document.createElement('tbody');
 const fields=[
  ['Flat type',`${u.room}-room`],
  ['Storeys available',`${range(u)} (${u.floors.length} floors)`],
  ['Sunlight Rating',val(d.sunlight)],
  ['Noise Rating',val(d.noise)],
  ['Minimum Floor to Accept',val(d.minimumFloor)],
  ['Hard Reject',val(d.hardReject)],
  ['Comments',val(d.comments)]
 ];
 for(const [label,value] of fields){
  const row=document.createElement('tr');
  const key=document.createElement('th');key.scope='row';key.textContent=label;
  const valueCell=document.createElement('td');valueCell.textContent=value;
  row.append(key,valueCell);body.append(row);
 }
 table.append(body);tip.replaceChildren(heading,table);
 tip.hidden=false;moveTooltip(e);
}
function moveTooltip(e){const t=$('tip');if(t.hidden)return;t.style.left=Math.max(6,Math.min(e.clientX+15,innerWidth-t.offsetWidth-8))+'px';t.style.top=Math.max(6,Math.min(e.clientY+15,innerHeight-t.offsetHeight-8))+'px'}
function hideTooltip(){hoverUnit=null;$('tip').hidden=true}
function roomVisible(u){return !(mode==='HOME'||mode==='SUNLIGHT'||mode==='NOISE'||mode==='FLOOR')||room===0||room===u.room}
function colorOf(u,d){if(d.hardReject==='Reject')return palette.reject;if(mode==='SUNLIGHT')return palette[d.sunlight]||'none';if(mode==='NOISE')return palette[d.noise]||'none';if(mode==='FLOOR')return 'none';return u.room===3?palette.three:palette.four}
function render(){
 $('heading').textContent=modes[mode][0];$('subtitle').textContent=modes[mode][1];
 $('filters').hidden=!['HOME','SUNLIGHT','NOISE','FLOOR'].includes(mode);
 document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.dataset.mode===mode));
 document.querySelectorAll('[data-room]').forEach(b=>b.classList.toggle('active',+b.dataset.room===room));
 const legend=mode==='SUNLIGHT'?[['Excellent',palette.Excellent],['Normal',palette.Normal],['Poor',palette.Poor],['TBC / no fill','white']]:mode==='NOISE'?[['Quiet',palette.Quiet],['Normal',palette.Normal],['Noisy',palette.Noisy],['TBC / no fill','white']]:mode==='FLOOR'?[['Number = minimum floor','white'],['TBC / no value','white']]:[['4-room',palette.four],['3-room',palette.three],['Hard reject',palette.reject]];
 if(['SUNLIGHT','NOISE','FLOOR'].includes(mode))legend.push(['Hard reject',palette.reject]);
 $('legend').innerHTML=legend.map(([name,color])=>`<span><i class="swatch" style="background:${color}"></i>${name}</span>`).join('');
 const layer=$('unitsLayer');layer.replaceChildren();
 for(const u of units){if(!roomVisible(u))continue;const d=record(u);const g=el('g',{class:'unit',tabindex:0,role:'button','aria-label':`Block ${u.b}, unit ${u.n}, ${u.room}-room`});
  g.append(el('polygon',{points:u.pts.map(p=>p.join(',')).join(' '),fill:colorOf(u,d)}));
  const tx=el('text',{x:u.x,y:u.y,class:mode==='FLOOR'?'floor-text':''});tx.textContent=mode==='FLOOR'?(d.hardReject==='Reject'?'':val(d.minimumFloor)):u.n;g.append(tx);
  g.onpointerenter=e=>tooltip(u,e);g.onpointermove=moveTooltip;g.onpointerleave=hideTooltip;
  g.onfocus=()=>{const r=g.getBoundingClientRect();tooltip(u,{clientX:r.right,clientY:r.top})};g.onblur=hideTooltip;
  g.onclick=()=>{if(mode==='EDIT')edit(u)};g.onkeydown=e=>{if((e.key==='Enter'||e.key===' ')&&mode==='EDIT'){e.preventDefault();edit(u)}};
  layer.append(g)
 }
 const blocks=$('blockLabels');blocks.replaceChildren();
 const locs=[['58A',136,200],['58B',262,244],['58C',194,239],['57B',395,299],['57C',498,360],['57A',338,413],['57D',496,471]];
 for(const [name,x,y] of locs){const g=el('g',{class:'block-name'});g.append(el('rect',{x:x-14,y:y-7.4,width:28,height:14.8,rx:3}));const t=el('text',{x,y:y+.1});t.textContent=name;g.append(t);blocks.append(g)}
}
for(const name of Object.keys(modes)){const b=document.createElement('button');b.type='button';b.textContent=name;b.dataset.mode=name;b.onclick=()=>{mode=name;room=4;closeEditor();hideTooltip();render()};$('nav').append(b)}
for(const b of document.querySelectorAll('[data-room]'))b.onclick=()=>{room=+b.dataset.room;hideTooltip();render()};
function edit(u){selected=u;hideTooltip();$('editor').hidden=false;$('scrim').hidden=false;$('unitTitle').textContent=`Block ${u.b} · #${u.n}`;$('unitNumber').value=u.n;
 $('floorInfo').textContent=`${u.room}-room · Residential storeys ${range(u)} · ${u.floors.length} available floors`;
 const d=record(u);for(const key of ['sunlight','noise','minimumFloor','hardReject','comments'])$('form').elements[key].value=d[key]??'';
 $('saveStatus').textContent='';const f=$('form').elements.minimumFloor;f.min=u.floors[0];f.max=u.floors.at(-1);
}
function closeEditor(){$('editor').hidden=true;$('scrim').hidden=true;selected=null}
$('close').onclick=closeEditor;$('scrim').onclick=closeEditor;
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeEditor()});
$('form').onsubmit=async e=>{e.preventDefault();if(!selected)return;const u=selected;
 const d=Object.fromEntries(new FormData(e.target));d.minimumFloor=d.minimumFloor===''?null:Number(d.minimumFloor);
 if(d.minimumFloor!==null&&!u.floors.includes(d.minimumFloor)){$('saveStatus').textContent='Select an available residential floor. Sky terraces and non-residential floors are excluded.';return}
 const btn=e.target.querySelector('.save');btn.disabled=true;$('saveStatus').textContent='Saving…';
 try{const response=await fetch(`${base}/${u.n}.json`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({...d,unitNumber:u.n})});if(!response.ok)throw new Error(`HTTP ${response.status}`);
  records[u.n]={...record(u),...d};$('saveStatus').textContent='Saved to Firebase.';render()}
 catch(err){$('saveStatus').textContent=`Save failed: ${err.message}`}
 finally{btn.disabled=false}
};
async function refresh(){try{const response=await fetch(base+'.json',{cache:'no-store'});if(!response.ok)throw new Error(`HTTP ${response.status}`);
 records=await response.json()||{};$('status').textContent='Firebase connected';$('statusDot').className='status-dot online';render()}
 catch(err){$('status').textContent='Firebase unavailable';$('status').title=err.message;$('statusDot').className='status-dot offline'}}
// Coordinate-preserving zoom & pan. Default units use the same coordinate system as the brochure.
const baseView={x:76,y:120,w:510,h:362};let view={...baseView};const map=$('map');
function setView(){map.setAttribute('viewBox',`${view.x} ${view.y} ${view.w} ${view.h}`)}
function clampView(){if(view.w>=baseView.w){view={...baseView};return}view.x=Math.max(baseView.x,Math.min(baseView.x+baseView.w-view.w,view.x));view.y=Math.max(baseView.y,Math.min(baseView.y+baseView.h-view.h,view.y))}
function zoom(factor,pX=0.5,pY=0.5){const w=Math.max(120,Math.min(baseView.w,view.w*factor)),h=w*baseView.h/baseView.w;view.x+=(view.w-w)*pX;view.y+=(view.h-h)*pY;view.w=w;view.h=h;clampView();setView()}
$('zoomIn').onclick=()=>zoom(.78);$('zoomOut').onclick=()=>zoom(1.28);$('resetView').onclick=()=>{view={...baseView};setView()};
map.addEventListener('wheel',e=>{e.preventDefault();const rect=map.getBoundingClientRect();const x=(e.clientX-rect.left)/rect.width;const y=(e.clientY-rect.top)/rect.height;zoom(e.deltaY<0?.84:1.18,x,y)},{passive:false});
let drag=null;
map.addEventListener('pointerdown',e=>{if(e.button!==0||e.target.closest('.unit'))return;drag={x:e.clientX,y:e.clientY,view:{...view}};map.setPointerCapture(e.pointerId);map.classList.add('panning')});
map.addEventListener('pointermove',e=>{if(!drag)return;const r=map.getBoundingClientRect();view.x=drag.view.x-(e.clientX-drag.x)/r.width*view.w;view.y=drag.view.y-(e.clientY-drag.y)/r.height*view.h;clampView();setView()});
function endDrag(){drag=null;map.classList.remove('panning')}
map.addEventListener('pointerup',endDrag);map.addEventListener('pointercancel',endDrag);
render();refresh();setInterval(refresh,15000);
