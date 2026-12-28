/* Email/password authentication for availability WRITES only.
 * Credentials go directly to Google's HTTPS Auth endpoint. Passwords are never
 * persisted; ID/refresh tokens live only in this tab's memory. No sign-up, user
 * creation, database migration, role record, or production-rule update occurs.
 * IMPORTANT: the client UID check is UX only. RTDB Rules enforce authorization.
 */
'use strict';
(function(U){
 const DEFAULTS={apiKey:'',editorEmail:'',allowedEditorUids:[],idleTimeoutMs:30*60*1000,requestTimeoutMs:12000};
 const error=(code,message)=>Object.assign(new Error(message),{code});
 const authMessage=code=>{
  if(['INVALID_LOGIN_CREDENTIALS','INVALID_PASSWORD','EMAIL_NOT_FOUND','INVALID_EMAIL','USER_DISABLED'].includes(code))return 'Sign-in failed. Check the editor credentials or contact the project owner.';
  if(code==='TOO_MANY_ATTEMPTS_TRY_LATER')return 'Too many sign-in attempts. Wait before trying again.';
  if(['OPERATION_NOT_ALLOWED','PASSWORD_LOGIN_DISABLED'].includes(code))return 'Email/password sign-in is not enabled. Contact the project owner.';
  if(['API_KEY_INVALID','INVALID_API_KEY','PROJECT_NUMBER_MISMATCH','CONFIGURATION_NOT_FOUND'].includes(code))return 'Editor sign-in is not configured correctly. Contact the project owner.';
  if(['TOKEN_EXPIRED','USER_NOT_FOUND','INVALID_REFRESH_TOKEN','INVALID_ID_TOKEN'].includes(code))return 'Your editor session has expired. Sign in again.';
  return 'Sign-in could not be completed. Check the connection or contact the project owner.';
 };
 class EditorAuth{
  #session=null; #epoch=0; #refresh=null; #controllers=new Set(); #lastActivity=0;
  constructor(config={}, {fetchImpl,now}={}){
   this.config={...DEFAULTS,...config};
   this.config.apiKey=String(this.config.apiKey||'').trim();
   this.config.editorEmail=String(this.config.editorEmail||'').trim();
   this.config.allowedEditorUids=Array.isArray(this.config.allowedEditorUids)?this.config.allowedEditorUids.filter(s=>typeof s==='string'&&s.trim()&&!s.includes('REPLACE_')).map(s=>s.trim()):[];
   this.config.idleTimeoutMs=Math.max(60000,Number(this.config.idleTimeoutMs)||DEFAULTS.idleTimeoutMs);
   this.fetchImpl=fetchImpl||((...args)=>fetch(...args));this.now=now||(()=>Date.now());
   this.listeners=new Set();this.state='locked';this.message='Viewing only · sign in to edit.';this.disposed=false;
   this.timer=setInterval(()=>this.checkIdle(),15000);this.timer?.unref?.();
   this.onVisible=()=>this.checkIdle();
   if(typeof document!=='undefined')document.addEventListener('visibilitychange',this.onVisible);
  }
  get configured(){return !!this.config.apiKey&&!this.config.apiKey.includes('REPLACE_')&&this.config.allowedEditorUids.length>0;}
  get authorised(){return !this.disposed&&!!this.#session&&this.now()-this.#lastActivity<this.config.idleTimeoutMs;}
  get uid(){return this.authorised?this.#session.uid:null;}
  get email(){return this.authorised?this.#session.email:null;}
  subscribe(fn){this.listeners.add(fn);return ()=>this.listeners.delete(fn);}
  notify(){for(const fn of this.listeners)try{fn(this);}catch{console.error('Editor authentication UI could not update.');}}
  checkIdle(){if(this.#session&&this.now()-this.#lastActivity>=this.config.idleTimeoutMs)this.signOut('Editor locked after inactivity. Sign in to edit again.');}
  touch(){this.checkIdle();if(this.#session)this.#lastActivity=this.now();}
  async post(url,body,contentType='application/json'){
   const controller=new AbortController();this.#controllers.add(controller);
   const timer=setTimeout(()=>controller.abort(),this.config.requestTimeoutMs);let data;
   try{
    const response=await this.fetchImpl(url,{method:'POST',headers:{'Content-Type':contentType,'Accept':'application/json'},body,signal:controller.signal,credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer'});
    try{data=await response.json();}catch{throw error('AUTH_RESPONSE','The authentication service returned an unreadable response.');}
    if(!response.ok){const code=String(data?.error?.message||'AUTH_FAILED').split(' : ')[0];throw error(code,authMessage(code));}
    return data;
   }catch(e){
    if(e.code)throw e;
    throw error('AUTH_CONNECTION',e.name==='AbortError'?'Sign-in was cancelled or timed out. Please try again.':'Authentication could not connect. No availability data was changed.');
   }finally{clearTimeout(timer);this.#controllers.delete(controller);}
  }
  async signIn(email,password){
   if(!this.configured)throw error('AUTH_SETUP_REQUIRED','Editor sign-in needs configuration. See AUTH_SETUP.md; viewing remains available.');
   if(typeof location!=='undefined'&&location.protocol==='http:'&&!['localhost','127.0.0.1','[::1]'].includes(location.hostname))throw error('AUTH_HTTPS_REQUIRED','Use HTTPS (or a local development server) before entering editor credentials.');
   email=this.config.editorEmail||String(email||'').trim();
   if(!email||!String(password||''))throw error('AUTH_INPUT','Enter the editor email and password.');
   this.signOut('',false);const epoch=this.#epoch;this.state='signing-in';this.message='Checking editor credentials…';this.notify();
   try{
    const data=await this.post('https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key='+encodeURIComponent(this.config.apiKey),JSON.stringify({email,password,returnSecureToken:true}));
    if(this.disposed||epoch!==this.#epoch)throw error('AUTH_CANCELLED','Sign-in cancelled.');
    if(data.mfaPendingCredential)throw error('AUTH_MFA_REQUIRED','This editor account needs multi-factor sign-in, which this password-only form does not support. Contact the project owner.');
    if(!this.config.allowedEditorUids.includes(data.localId))throw error('AUTH_NOT_EDITOR','This account is not an authorised availability editor.');
    if(typeof data.idToken!=='string'||!data.idToken||typeof data.refreshToken!=='string'||!data.refreshToken)throw error('AUTH_RESPONSE','The authentication service did not return a valid editor session.');
    const expires=Number(data.expiresIn);if(!Number.isFinite(expires)||expires<=0)throw error('AUTH_RESPONSE','The authentication session has no valid expiry.');
    this.#session={uid:data.localId,email:data.email||email,idToken:data.idToken,refreshToken:data.refreshToken,expiresAt:this.now()+expires*1000};
    this.#lastActivity=this.now();this.state='signed-in';this.message='Editor unlocked · this tab only.';this.notify();return true;
   }catch(e){
    if(epoch===this.#epoch){this.#session=null;this.state='locked';this.message=e.message;this.notify();}
    throw e;
   }finally{password='';}
  }
  /** Returns an ID token only for an allowed, active editor; refreshes if needed. */
  async getWriteToken(){
   this.checkIdle();if(!this.authorised)throw error('AUTH_REQUIRED','Sign in to edit availability.');
   this.#lastActivity=this.now();
   if(this.#session.expiresAt-this.now()>60000)return this.#session.idToken;
   if(this.#refresh)return this.#refresh;
   const epoch=this.#epoch,session=this.#session;
   const task=(async()=>{
    try{
     const data=await this.post('https://securetoken.googleapis.com/v1/token?key='+encodeURIComponent(this.config.apiKey),new URLSearchParams({grant_type:'refresh_token',refresh_token:session.refreshToken}).toString(),'application/x-www-form-urlencoded');
     if(this.disposed||epoch!==this.#epoch||!this.authorised)throw error('AUTH_REQUIRED','Editor locked. Sign in again.');
     if(data.user_id!==session.uid||!this.config.allowedEditorUids.includes(data.user_id)||typeof data.id_token!=='string'||!data.id_token)throw error('AUTH_INVALID_SESSION','Editor session could not be verified. Sign in again.');
     const expires=Number(data.expires_in);if(!Number.isFinite(expires)||expires<=0)throw error('AUTH_INVALID_SESSION','Editor session has expired.');
     this.#session={...session,idToken:data.id_token,refreshToken:data.refresh_token||session.refreshToken,expiresAt:this.now()+expires*1000};
     this.state='signed-in';return this.#session.idToken;
    }catch(e){if(epoch===this.#epoch)this.signOut('Editor session could not be renewed. Sign in again.');throw e;}
   })();
   this.#refresh=task;try{return await task;}finally{if(this.#refresh===task)this.#refresh=null;}
  }
  isCurrent(token){return this.authorised&&this.#session.idToken===token&&this.#session.expiresAt>this.now();}
  signOut(message='Viewing only · sign in to edit.',notify=true){
   this.#epoch++;this.#session=null;this.#refresh=null;this.#lastActivity=0;
   for(const c of this.#controllers)c.abort();this.#controllers.clear();
   this.state='locked';this.message=message;if(notify)this.notify();
  }
  cancelSignIn(){if(this.state==='signing-in')this.signOut();}
  dispose(){this.signOut('',false);this.disposed=true;clearInterval(this.timer);this.listeners.clear();if(typeof document!=='undefined')document.removeEventListener('visibilitychange',this.onVisible);}
 }
 U.EditorAuth=EditorAuth;
})(window.UPB=window.UPB||{});
