/* Realtime Database, not Cloud Firestore. No secret or administrator key belongs here.
 * Default storage: /availability/{block}/{floor}/{stack}/{available,updatedAt}
 * Optional getIdToken: async () => a signed-in Firebase user's fresh ID token.
 * Supply your authentication integration here when database rules require it.
 */
window.UPB_AVAILABILITY_CONFIG = Object.assign({
 databaseURL: 'https://upb-v1-default-rtdb.firebaseio.com',
 path: 'availability',
 requestTimeoutMs: 12000,
 pollIntervalMs: 20000,
 streamRetryMs: 10000,
 streamWatchdogMs: 65000,
 getIdToken: null
}, window.UPB_AVAILABILITY_CONFIG || {});
