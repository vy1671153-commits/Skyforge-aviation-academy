import { firebaseConfig } from "./firebase-config.js";
const $=s=>document.querySelector(s);
let sdk={},functionsSdk=null,app,auth,db,user=null,globalUnsub=null,boardUnsub=null,authReady=Promise.resolve(null),heartbeat=null,joined=false,lastPosePublish=0;
let cloudProfile={name:"Pilot",rank:"CADET PILOT"};
const esc=s=>String(s??"").replace(/[&<>\"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const ready=()=>firebaseConfig.apiKey&&!firebaseConfig.apiKey.startsWith("PASTE_")&&firebaseConfig.projectId!=="YOUR_PROJECT_ID"&&firebaseConfig.appId!=="YOUR_FIREBASE_WEB_APP_ID";
async function init(){
 if(!ready())throw new Error("Firebase is not configured yet. Add your Firebase Web App settings to firebase-config.js.");
 if(!app){
  const [a,b,d]=await Promise.all([import("https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js"),import("https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js"),import("https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js")]);
  sdk={...a,...b,...d};app=sdk.getApps()[0]||sdk.initializeApp(firebaseConfig);auth=sdk.getAuth(app);db=sdk.getFirestore(app);
  authReady=new Promise(resolve=>sdk.onAuthStateChanged(auth,u=>{user=u;renderAuthState();if(user)watchLeaderboard();else{boardUnsub?.();boardUnsub=null}resolve(u)}));
 }
 return {auth,db};
}
async function ensureGuest(){await init();await authReady;if(!user){const credential=await sdk.signInAnonymously(auth);user=credential.user;renderAuthState()}return user}
function renderAuthState(){const el=$("#sfCloudAuthState");if(el)el.textContent=user?"Guest pilot connected · "+(user.uid||"anonymous").slice(0,8):"Not connected"}
function setStatus(s){const el=$("#sfCloudStatus");if(el)el.textContent=s}
function watchLeaderboard(){
 if(!user||!db)return;
 const q=sdk.query(sdk.collection(db,"leaderboard"),sdk.orderBy("totalXp","desc"),sdk.limit(20));
 boardUnsub?.();boardUnsub=sdk.onSnapshot(q,snap=>{const el=$("#sfCloudBoard");if(!el)return;el.innerHTML=snap.docs.map((d,i)=>{const x=d.data();return '<div class="sf-cloud-rank"><b>#'+(i+1)+' '+esc(x.displayName||"Pilot")+'</b><span>'+esc(x.rank||"CADET PILOT")+'</span><strong>'+Number(x.totalXp||0).toLocaleString()+' XP</strong></div>'}).join("")||"<p>No verified scores yet.</p>"},e=>{const el=$("#sfCloudBoard");if(el)el.textContent="Leaderboard error: "+e.message});
}
function watchGlobal(){
 globalUnsub?.();
 globalUnsub=sdk.onSnapshot(sdk.collection(db,"globalPilots"),snap=>{
  const now=Date.now(),peers=snap.docs.map(d=>({id:d.id,...d.data()})).filter(p=>p.online&&p.updatedAt&&now-p.updatedAt.toMillis()<90000);
  const count=$("#sfGlobalCount");if(count)count.textContent=String(peers.length);window.__skyforgeGlobalOnlineCount=peers.length;window.__skyforgeRemotePilots=peers.filter(p=>p.id!==user?.uid&&p.pose).map(p=>({id:p.id,displayName:p.displayName||"Pilot",pose:p.pose}));
  const roster=$("#sfGlobalRoster");if(roster)roster.innerHTML=peers.map(p=>'<div class="sf-cloud-peer"><b>'+esc(p.displayName||"Pilot")+'</b><span>'+esc(p.rank||"CADET PILOT")+'</span><small>ONLINE'+(p.telemetry?" · "+esc(p.telemetry.speed||"")+" km/h · "+esc(p.telemetry.altitude||"")+" m":"")+'</small></div>').join("")||"<p>No pilots online yet. Be the first to join.</p>";
 },e=>setStatus("Global lobby error: "+e.message));
}
async function publishPresence(extra={}){
 if(!user||!joined)return;
 await sdk.setDoc(sdk.doc(db,"globalPilots",user.uid),{displayName:cloudProfile.name,rank:cloudProfile.rank,online:true,updatedAt:sdk.serverTimestamp(),...extra},{merge:true});
}
export async function showCloudHub(openScreen,toast,profile,rank){
 cloudProfile={name:profile?.name||"Pilot",rank:rank?.[0]||"CADET PILOT"};
 const html='<section class="sf-panel"><h3>GLOBAL MULTIPLAYER</h3><p id="sfCloudAuthState">Connecting as guest…</p><p id="sfCloudStatus">One shared lobby. No Google account or room codes.</p><div class="sf-cloud-actions"><button class="sf-primary" id="sfJoinGlobal">JOIN GLOBAL &amp; START FLYING</button><button class="sf-secondary" id="sfLeaveGlobal">LEAVE LOBBY</button></div><h3 style="margin-top:16px">PILOTS ONLINE: <b id="sfGlobalCount">0</b></h3><div id="sfGlobalRoster" class="sf-cloud-roster"><p>Connect to load the live player list.</p></div></section><section class="sf-panel"><h3>GLOBAL PILOT LEADERBOARD</h3><p>Scores are calculated by the Firebase Cloud Function from submitted flight telemetry.</p><div id="sfCloudBoard">Leaderboard loads after guest connection.</div></section><p class="sf-disclaimer">Guest sign-in uses Firebase Anonymous Authentication. The lobby and leaderboard require Firebase setup. This build synchronises player presence and telemetry only; remote aircraft are not yet drawn together in the same 3D flight scene.</p>';
 openScreen("GLOBAL SQUADRON","ONE LOBBY / GUEST ACCESS / LIVE PLAYER COUNT",html);
 try{await ensureGuest();renderAuthState();watchLeaderboard();watchGlobal();setStatus("Connected. Join the global lobby when ready.")}catch(e){setStatus(e.message);$("#sfJoinGlobal")?.setAttribute("disabled","disabled")}
 $("#sfJoinGlobal")?.addEventListener("click",async()=>{try{await ensureGuest();joined=true;await publishPresence();watchGlobal();if(heartbeat)clearInterval(heartbeat);heartbeat=setInterval(()=>publishPresence().catch(e=>setStatus(e.message)),25000);setStatus("You joined the one global lobby. Starting a routine sortie.");toast?.("Joined global lobby. Launching flight.");if(window.__skyforgeATCStartSortie)window.__skyforgeATCStartSortie("routine",window.__skyforgeStartFlight);else window.__skyforgeStartFlight?.("routine")}catch(e){setStatus(e.message)}});
 $("#sfLeaveGlobal")?.addEventListener("click",async()=>{try{if(user)await sdk.deleteDoc(sdk.doc(db,"globalPilots",user.uid));joined=false;if(heartbeat)clearInterval(heartbeat);heartbeat=null;setStatus("You left the global lobby.")}catch(e){setStatus(e.message)}});
}
window.__skyforgeDeleteAccount=async()=>{
 if(!ready())return {localOnly:true};
 try{
  await ensureGuest();
  if(joined&&user)await sdk.deleteDoc(sdk.doc(db,"globalPilots",user.uid)).catch(()=>{});
  globalUnsub?.();boardUnsub?.();if(heartbeat)clearInterval(heartbeat);
  const account=user;joined=false;user=null;
  if(account)await sdk.deleteUser(account);
  return {deleted:true};
 }catch(error){console.warn("SKYFORGE guest account deletion:",error);return {deleted:false,error:error.message}}
};
window.__skyforgeCloudProfile=async p=>{cloudProfile={...cloudProfile,...p}};
window.__skyforgeCloudPublishTelemetry=async telemetry=>{if(!ready()||!joined)return;try{await ensureGuest();await publishPresence({telemetry})}catch(e){setStatus("Telemetry sync error: "+e.message)}};
window.__skyforgeCloudPublishPose=async pose=>{if(!ready()||!joined)return;const now=Date.now();if(now-lastPosePublish<900)return;lastPosePublish=now;try{await ensureGuest();const clean={x:Number(pose.x)||0,y:Number(pose.y)||0,z:Number(pose.z)||0,heading:Number(pose.heading)||0,speed:Number(pose.speed)||0,altitude:Number(pose.altitude)||0,updatedAt:Date.now()};await publishPresence({pose:clean})}catch(e){setStatus("3D position sync error: "+e.message)}};
window.__skyforgeCloudSubmitFlight=async payload=>{if(!ready())return;try{await ensureGuest();const id=Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,10);await sdk.setDoc(sdk.doc(db,"flightSubmissions",user.uid,"records",id),{...payload,submittedAt:sdk.serverTimestamp()})}catch(e){setStatus("Cloud score upload failed: "+e.message)}};
window.addEventListener("beforeunload",()=>{if(user&&joined&&db)sdk.deleteDoc(sdk.doc(db,"globalPilots",user.uid)).catch(()=>{})});
export async function askSkyforgeTutor(messages){
 await ensureGuest();
 if(!functionsSdk)functionsSdk=await import("https://www.gstatic.com/firebasejs/10.14.1/firebase-functions.js");
 const call=functionsSdk.httpsCallable(functionsSdk.getFunctions(app),"skyforgeTutor");
 const result=await call({messages});
 return String(result.data?.answer||"The AI instructor returned no answer.");
}
