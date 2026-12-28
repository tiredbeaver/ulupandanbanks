/* Public configuration only. NEVER place a password, database secret, service
 * account, or ID/refresh token here. Configure the authentication service separately.
 * See AUTH_SETUP.md. Missing setup leaves the editor locked; public reads continue.
 */
(function(){
 const prior=window.UPB_AVAILABILITY_CONFIG||{};
 window.UPB_AVAILABILITY_CONFIG={
  databaseURL:'https://upb-v1-default-rtdb.firebaseio.com',
  path:'availability',
  requestTimeoutMs:12000,pollIntervalMs:20000,streamRetryMs:10000,streamWatchdogMs:65000,
  ...prior,
  auth:{
   apiKey:'AIzaSyAz1sTA-ELrFv3KZqPtQg7oBXNU42IGRSk',                  // authentication project Web API Key (public identifier).
   editorEmail:'',             // Optional: set to show only a password field.
   allowedEditorUids:['vJ3QbzfhnRR8slDXwiCif0v18uh2'],       // the authentication service editor UID(s); mirror in Rules.
   idleTimeoutMs:30*60*1000,    // Locks after 30 minutes without editor activity.
   requestTimeoutMs:12000,
   ...(prior.auth||{})
  }
 };
})();
