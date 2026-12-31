import { firebaseConfig } from "./firebase-config.js";
let cached;
async function connect(){
 if(cached)return cached;
 if(!firebaseConfig.apiKey||String(firebaseConfig.apiKey).startsWith("PASTE_")||!firebaseConfig.projectId||firebaseConfig.projectId==="YOUR_PROJECT_ID")throw new Error("Firebase is not configured. Complete the Firebase setup first.");
 const [appSdk,authSdk,fnSdk]=await Promise.all([
  import("https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js"),
  import("https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js"),
  import("https://www.gstatic.com/firebasejs/10.14.1/firebase-functions.js")
 ]);
 const app=appSdk.getApps()[0]||appSdk.initializeApp(firebaseConfig);
 const auth=authSdk.getAuth(app);
 if(!auth.currentUser)await authSdk.signInAnonymously(auth);
 const functions=fnSdk.getFunctions(app);
 cached={auth,call:fnSdk.httpsCallable(functions,"developerAdmin")};
 return cached;
}
export async function adminCall(password,action,targetUid="",pageToken=null){
 const {call}=await connect();
 const response=await call({password,action,targetUid,pageToken});
 return response.data;
}