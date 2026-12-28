/* Exact residential-cell catalogue + realtime database REST/SSE client.
 * No default writes, database resets, local-storage overrides or queued offline edits.
 * Each edit touches just one flat. Reads are live; missing records mean unavailable.
 */
'use strict';
(function(U){
 const BLOCKS=['57A','57B','57C','57D','58A','58B','58C'];
 const own=(o,k)=>o!==null&&typeof o==='object'&&Object.prototype.hasOwnProperty.call(o,k);
 const safe=k=>!['__proto__','prototype','constructor'].includes(k);
 const key=(block,floor,stack)=>`${block}/${Number(floor)}/${Number(stack)}`;
 const label=(floor,stack)=>`#${String(floor).padStart(2,'0')}-${stack}`;
 function catalogue(data){
  const units=new Map(),blocks=new Map();
  for(const block of BLOCKS){
   const pairs=data.pairs.filter(p=>p.block===block).slice().sort((a,b)=>a.units[0]-b.units[0]);
   const stacks=pairs.flatMap(p=>p.units),maxFloor=Math.max(...pairs.map(p=>p.storeys));
   const b={name:block,pairs,stacks,maxFloor,total:0};blocks.set(block,b);
   for(const pair of pairs)for(let floor=pair.firstResidential;floor<=pair.storeys;floor++){
    if(pair.storeys>20&&(floor===17||floor===34))continue;
    for(const stack of pair.units){const id=key(block,floor,stack);if(units.has(id))throw Error('Duplicate availability cell: '+id);
     units.set(id,{id,block,floor,stack,rooms:pair.rooms,pair:pair.units.join('/')});b.total++;
    }
   }
   if(b.total!==data.blocks[block].total)throw Error(`Availability schedule does not reconcile for ${block}.`);
  }
  return {units,blocks,total:units.size,blockOrder:BLOCKS.slice()};
 }
 function available(value){
  if(typeof value==='boolean')return value;
  if(typeof value==='string')return value.trim().toLowerCase()==='available'||value.trim().toLowerCase()==='true';
  if(value&&typeof value==='object'){
   if(own(value,'available'))return typeof value.available==='boolean'?value.available:available(value.available);
   if(own(value,'status'))return typeof value.status==='string'&&value.status.trim().toLowerCase()==='available';
  }
  return false;
 }
 // Copy only own, safe keys. SSE paths are untrusted input, even on this project DB.
 function clean(value,depth=0){
  if(depth>12)return null;
  if(value===null||typeof value!=='object')return value;
  const out=Object.create(null);for(const k of Object.keys(value))if(safe(k))out[k]=clean(value[k],depth+1);return out;
 }
 function setAt(root,path,value){
  const parts=String(path).split('/').filter(Boolean);if(parts.some(k=>!safe(k)))throw Error('Invalid database path.');
  if(!parts.length)return clean(value)||Object.create(null);
  if(!root||typeof root!=='object')root=Object.create(null);
  let node=root;for(const k of parts.slice(0,-1)){if(!own(node,k)||!node[k]||typeof node[k]!=='object')node[k]=Object.create(null);node=node[k];}
  const k=parts[parts.length-1];if(value===null)delete node[k];else node[k]=clean(value);return root;
 }
 function applyEvent(root,type,payload){
  if(!payload||typeof payload.path!=='string'||!own(payload,'data'))throw Error('Malformed availability event.');
  if(type==='put')return setAt(root,payload.path,payload.data);
  if(type!=='patch'||!payload.data||typeof payload.data!=='object')throw Error('Malformed availability patch.');
  for(const k of Object.keys(payload.data))root=setAt(root,`${payload.path}/${k}`,payload.data[k]);return root;
 }
 function snapshotValue(root,u){
  const b=root?.[u.block];if(!b||typeof b!=='object')return false;
  // Numeric floor keys are canonical; padded keys are read for manual imports.
  const f=own(b,String(u.floor))?b[String(u.floor)]:b[String(u.floor).padStart(2,'0')];
  return available(f?.[String(u.stack)]);
 }
 class AvailabilityStore{
  constructor({catalog,config={},auth=null,fetchImpl,EventSourceImpl}={}){
   this.catalog=catalog;this.auth=auth;this.config={databaseURL:'https://upb-v1-default-rtdb.firebaseio.com',path:'availability',requestTimeoutMs:12000,pollIntervalMs:20000,streamRetryMs:10000,streamWatchdogMs:65000,...config};
   this.fetchImpl=fetchImpl||((...a)=>fetch(...a));this.EventSourceImpl=EventSourceImpl===undefined?globalThis.EventSource:EventSourceImpl;
   this.data=Object.create(null);this.pending=new Map();this.listeners=new Set();this.loaded=false;this.status='idle';this.message='Not connected';this.writeDenied=false;this.lastSync=null;this.lastEvent=0;this.revision=0;this.snapshotVersion=0;this.started=false;this.disposed=false;
   this.stream=null;this.pollTimer=0;this.retryTimer=0;this.watchdog=0;this.refreshing=null;this.eventGeneration=0;this.refreshGeneration=0;this.streamOpening=false;
   const base=new URL(this.config.databaseURL);if(base.protocol!=='https:'&&!(base.protocol==='http:'&&['localhost','127.0.0.1'].includes(base.hostname)))throw Error('Availability endpoint must use HTTPS.');
   this.base=base.href.replace(/\/$/,'');this.path=String(this.config.path).split('/').filter(Boolean).map(k=>{if(!safe(k)||/[.#$\[\]]/.test(k))throw Error('Invalid availability root path.');return encodeURIComponent(k);}).join('/');
   this.handleOnline=()=>{this.retry();};this.handleOffline=()=>{this.closeStream();this.setStatus('offline',this.loaded?'Offline · showing last confirmed data. Editing paused.':'Offline · availability not loaded. Windows remain unlit.');};
   this.handleVisible=()=>{if(typeof document!=='undefined'&&!document.hidden&&this.started){this.refresh();if(!this.stream)this.openStream();}};
  }
  subscribe(fn){this.listeners.add(fn);return ()=>this.listeners.delete(fn);}
  notify(){for(const fn of this.listeners)try{fn(this);}catch(e){console.error('Availability UI listener failed',e);}}
  setStatus(status,message){this.status=status;this.message=message;this.notify();}
  get canEdit(){return !!this.auth?.authorised&&this.loaded&&!this.writeDenied&&['live','polling'].includes(this.status)&&(typeof navigator==='undefined'||navigator.onLine!==false);}
  getValue(id){if(this.pending.has(id))return this.pending.get(id).value;const u=this.catalog.units.get(id);return u?snapshotValue(this.data,u):false;}
  availableKeys(){const out=new Set();for(const id of this.catalog.units.keys())if(this.getValue(id))out.add(id);return out;}
  count(block){let n=0;for(const [id,u]of this.catalog.units)if((!block||u.block===block)&&this.getValue(id))n++;return n;}
  async url(suffix='',write=false){
   let url=`${this.base}/${this.path}${suffix?'/'+suffix:''}.json`;
   // Read snapshots and event streams remain public and never receive credentials.
   // Only a narrow per-flat PATCH is allowed to obtain an editor ID token.
   if(write){
    if(!this.catalog.units.has(suffix))throw Error('Only a single valid residential flat may be written.');
    if(!this.auth?.authorised)throw Object.assign(new Error('Sign in to edit availability.'),{code:'AUTH_REQUIRED'});
    const token=await this.auth.getWriteToken();
    if(!token||!this.auth.isCurrent(token))throw Object.assign(new Error('Editor locked. Sign in again.'),{code:'AUTH_REQUIRED'});
    url+='?auth='+encodeURIComponent(token);
   }
   return url;
  }
  async request(suffix='',options={}){
   const method=String(options.method||'GET').toUpperCase(),write=method==='PATCH';
   if(!['GET','PATCH'].includes(method))throw Error('Only public reads and single-unit updates are supported.');
   const url=await this.url(suffix,write);
   if(write&&!this.auth.isCurrent(new URL(url).searchParams.get('auth')))throw Object.assign(new Error('Editor locked. Sign in again.'),{code:'AUTH_REQUIRED'});
   const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),this.config.requestTimeoutMs);
   try{
    const response=await this.fetchImpl(url,{cache:'no-store',credentials:'omit',...options,method,headers:{'Accept':'application/json',...(options.body?{'Content-Type':'application/json'}:{}),...options.headers},signal:controller.signal,referrerPolicy:'no-referrer'});
    if(!response.ok){const e=new Error(response.status===401||response.status===403?'Database permissions denied this request.':`Database request failed (HTTP ${response.status}).`);e.status=response.status;throw e;}
    if(response.status===204)return null;return await response.json();
   }finally{clearTimeout(timer);}
  }
  accept(data){if(data!==null&&typeof data!=='object')throw Error('Availability root must be an object or null.');this.data=clean(data)||Object.create(null);this.loaded=true;this.lastSync=Date.now();this.snapshotVersion++;this.revision++;}
  async start(){
   if(this.started||this.disposed)return;this.started=true;
   if(typeof window!=='undefined'){window.addEventListener('online',this.handleOnline);window.addEventListener('offline',this.handleOffline);document.addEventListener('visibilitychange',this.handleVisible);}
   this.setStatus('connecting','Loading shared availability…');
   await this.refresh();if(this.disposed)return;if(this.loaded)this.openStream();
   this.pollTimer=setInterval(()=>{if(!this.stream||this.status!=='live')this.refresh();},this.config.pollIntervalMs);
   this.watchdog=setInterval(()=>{if(this.stream&&Date.now()-this.lastEvent>this.config.streamWatchdogMs){this.closeStream();this.setStatus('connecting','Live feed paused · verifying saved data.');this.refresh();this.scheduleStream();}},15000);
  }
  async refresh(){
   if(this.disposed)return false;if(this.refreshing)return this.refreshing;
   const revision=this.revision,gen=++this.refreshGeneration;
   this.refreshing=(async()=>{try{
    const data=await this.request();if(this.disposed||gen!==this.refreshGeneration)return false;
    // Never replace a newer streamed update with an older in-flight GET response.
    if(this.revision===revision)this.accept(data);
    if(this.status!=='live')this.setStatus('polling','Connected · refreshing every 20 seconds until live feed resumes.');else this.notify();
    if(this.started&&!this.stream)this.scheduleStream(0);return true;
   }catch(e){if(this.disposed)return false;
    const denied=e.status===401||e.status===403;
    // A working SSE feed can still be authoritative if a separate GET timed out.
    if(this.status!=='live')this.setStatus(denied?'denied':'offline',denied?'Database read permission denied. Check database rules or sign-in configuration.':(this.loaded?'Connection interrupted · last confirmed data shown. Editing paused.':'Could not load availability. Windows stay unlit; this is not a confirmed sold-out result.'));
    return false;
   }finally{this.refreshing=null;}})();return this.refreshing;
  }
  scheduleStream(delay=this.config.streamRetryMs){if(this.retryTimer||this.disposed||!this.started)return;this.retryTimer=setTimeout(()=>{this.retryTimer=0;this.openStream();},delay);}
  async openStream(){
   if(this.disposed||!this.started||this.stream||this.streamOpening||!this.EventSourceImpl)return;
   this.streamOpening=true;const gen=++this.eventGeneration;
   try{
    const url=await this.url();if(this.disposed||gen!==this.eventGeneration)return;
    const stream=this.stream=new this.EventSourceImpl(url);this.lastEvent=Date.now();
    const alive=()=>!this.disposed&&this.stream===stream&&gen===this.eventGeneration;
    for(const type of ['put','patch'])stream.addEventListener(type,event=>{
     if(!alive())return;try{const p=JSON.parse(event.data);this.data=applyEvent(this.data,type,p);this.loaded=true;this.lastSync=Date.now();this.lastEvent=Date.now();this.snapshotVersion++;this.revision++;this.setStatus('live','Live · changes sync across viewers.');}
     catch(e){this.closeStream();this.setStatus('error','Invalid live update; refreshing the database snapshot.');this.refresh();this.scheduleStream();}
    });
    stream.addEventListener('keep-alive',()=>{if(alive())this.lastEvent=Date.now();});
    for(const type of ['cancel','auth_revoked'])stream.addEventListener(type,()=>{if(!alive())return;this.closeStream();this.setStatus('denied','Live access was revoked. Reconnect after checking database rules or sign-in.');});
    stream.onerror=()=>{if(!alive())return;this.closeStream();this.setStatus(this.loaded?'connecting':'offline',this.loaded?'Live feed interrupted · verifying the last saved data.':'Live database unreachable. Windows remain unlit.');this.refresh();this.scheduleStream();};
   }catch(e){if(!this.disposed){this.setStatus(this.loaded?'polling':'offline','Live feed unavailable · periodic refresh will retry.');this.scheduleStream();}}
   finally{this.streamOpening=false;}
  }
  closeStream(){this.eventGeneration++;if(this.stream){this.stream.close();this.stream=null;}}
  async retry(){if(this.disposed)return;this.writeDenied=false;this.closeStream();this.setStatus('connecting',this.loaded?'Reconnecting · last saved data retained.':'Connecting to availability database…');const ok=await this.refresh();if(ok)this.openStream();}
  async toggle(id){return this.setAvailable(id,!this.getValue(id));}
  async setAvailable(id,value){
   const u=this.catalog.units.get(id);if(!u)throw Error('Only residential units in the distribution can be edited.');
   if(typeof value!=='boolean')throw Error('Availability must be true or false.');
   if(!this.auth?.authorised)throw Object.assign(new Error('Sign in to edit availability.'),{code:'AUTH_REQUIRED'});
   if(this.pending.has(id))return false;if(!this.canEdit)throw Error('Wait for a successful database connection before editing.');
   const revision=this.revision;this.pending.set(id,{value});this.notify();
   try{
    const result=await this.request(id,{method:'PATCH',body:JSON.stringify({available:value,updatedAt:{'.sv':'timestamp'}})});
    if(this.revision===revision){this.data=setAt(this.data,id,result&&typeof result==='object'?result:{available:value});this.revision++;this.lastSync=Date.now();}
    this.pending.delete(id);this.notify();
    // Reconcile simultaneous users / ambiguous stream ordering from the server.
    await this.refresh();return true;
   }catch(e){this.pending.delete(id);
    if(e.status===401||e.status===403){this.writeDenied=true;this.message='Viewing is connected, but saving is not permitted. Ask the project owner to check editor permissions.';this.auth?.signOut('Saving was denied. Sign in again or ask the owner to check editor permissions.');}
    else if(e.code?.startsWith('AUTH_'))this.message='Editing locked. No save was sent; public availability remains visible.';
    else this.message='Save was not confirmed. Rechecking the database; no offline edit is queued.';
    this.notify();if(!this.writeDenied)this.refresh();throw e;
   }
  }
  dispose(){this.disposed=true;this.closeStream();clearInterval(this.pollTimer);clearInterval(this.watchdog);clearTimeout(this.retryTimer);this.listeners.clear();if(typeof window!=='undefined'){window.removeEventListener('online',this.handleOnline);window.removeEventListener('offline',this.handleOffline);document.removeEventListener('visibilitychange',this.handleVisible);}}
 }
 U.Availability={BLOCKS,key,label,catalogue,available,applyEvent,snapshotValue,AvailabilityStore};
})(window.UPB=window.UPB||{});
