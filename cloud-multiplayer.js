import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore, collection, doc, getDoc, setDoc, onSnapshot, query, orderBy, limit, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";
const $=s=>document.querySelector(s);
let app,auth,db,user=null,room=null,roomUnsub=null,boardUnsub=null,authReady=Promise.resolve(null),cloudProfile={name:"Pilot",rank:"CADET PILOT"};
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const ready=()=>firebaseConfig.apiKey&&!firebaseConfig.apiKey.startsWith("PASTE_")&&firebaseConfig.projectId!=="YOUR_PROJECT_ID"&&firebaseConfig.appId!=="YOUR_FIREBASE_WEB_APP_ID";
function init(){if(!ready())throw new Error("Firebase is not configured yet. Add your Firebase Web App settings to firebase-config.js.");if(!app){app=getApps()[0]||initializeApp(firebaseConfig);auth=getAuth(app);db=getFirestore(app);authReady=new Promise(resolve=>onAuthStateChanged(auth,u=>{user=u;renderAuthState();if(user)watchLeaderboard();else{boardUnsub?.();boardUnsub=null}resolve(u)}))}return {auth,db}}
function renderAuthState(){const el=document.querySelector("#sfCloudAuthState");if(el)el.textContent=user?"Signed in as "+(user.displayName||user.email):"Not signed in"}
function setStatus(s){const el=document.querySelector("#sfCloudStatus");if(el)el.textContent=s}
function watchLeaderboard(){
 if(!user||!db)return;const q=query(collection(db,"leaderboard"),orderBy("totalXp","desc"),limit(20));boardUnsub?.();boardUnsub=onSnapshot(q,snap=>{const el=$("#sfCloudBoard");if(!el)return;el.innerHTML=snap.docs.map((d,i)=>{const x=d.data();return '<div class="sf-cloud-rank"><b>#'+(i+1)+' '+esc(x.displayName||"Pilot")+'</b><span>'+esc(x.rank||"CADET PILOT")+'</span><strong>'+Number(x.totalXp||0).toLocaleString()+' XP</strong></div>'}).join("")||"<p>No verified scores yet. Complete a sortie while signed in.</p>"},e=>{const el=$("#sfCloudBoard");if(el)el.textContent="Leaderboard error: "+e.message});
}
function playerRef(code,uid=user.uid){return doc(db,"rooms",code,"players",uid)}
function watchRoom(code){
 roomUnsub?.();room=code;
 roomUnsub=onSnapshot(collection(db,"rooms",code,"players"),snap=>{
  const el=document.querySelector("#sfRoomRoster");if(!el)return;
  const peers=snap.docs.map(d=>({id:d.id,...d.data()}));
  el.innerHTML=peers.map(p=>'<div class="sf-cloud-peer"><b>'+esc(p.displayName||"Pilot")+'</b><span>'+esc(p.rank||"CADET PILOT")+'</span><small>'+(p.online?"ONLINE":"OFFLINE")+(p.telemetry?" · "+esc(p.telemetry.speed||"")+" km/h · "+esc(p.telemetry.altitude||"")+" m":"")+'</small></div>').join("")||"<p>No pilots in this room yet.</p>";
 });
 window.__skyforgeCloudPublishTelemetry=async telemetry=>{if(!user||!room)return;try{await setDoc(playerRef(room),{displayName:cloudProfile.name,rank:cloudProfile.rank,online:true,updatedAt:serverTimestamp(),telemetry},{merge:true})}catch(e){setStatus("Telemetry sync error: "+e.message)}};
}
export async function showCloudHub(openScreen,toast,profile,rank){
 cloudProfile={name:profile?.name||"Pilot",rank:rank?.[0]||"CADET PILOT"};
 const html='<section class="sf-panel"><h3>SQUADRON NETWORK</h3><p id="sfCloudAuthState">Checking connection…</p><p id="sfCloudStatus">Cloud services require your Firebase project setup.</p><div class="sf-cloud-actions"><button class="sf-primary" id="sfGoogleSignIn">SIGN IN WITH GOOGLE</button><button class="sf-secondary" id="sfGoogleSignOut">SIGN OUT</button></div></section><section class="sf-panel"><h3>LIVE MULTIPLAYER ROOM</h3><p>Create a squadron room or join using a six-character code. Pilots in the same room can see other pilots live flight telemetry.</p><div class="sf-cloud-actions"><button class="sf-primary" id="sfCreateRoom">CREATE ROOM</button><input id="sfRoomCode" maxlength="6" placeholder="ROOM CODE"><button class="sf-secondary" id="sfJoinRoom">JOIN ROOM</button></div><p>Current room: <b id="sfCurrentRoom">None</b></p><div id="sfRoomRoster" class="sf-cloud-roster"></div></section><section class="sf-panel"><h3>GLOBAL PILOT LEADERBOARD</h3><p>Scores are calculated by the Firebase Cloud Function from submitted flight telemetry. Only server-written leaderboard entries are displayed.</p><div id="sfCloudBoard">Loading leaderboard…</div></section><p class="sf-disclaimer">Online services are optional. The original offline SKYFORGE experience remains available if Firebase is not configured or the player is offline.</p>';
 openScreen("SQUADRON NETWORK","GOOGLE ACCOUNT / LIVE MULTIPLAYER / GLOBAL LEADERBOARD",html);
 try{init();renderAuthState();setStatus("Firebase connected. Sign in to use squadron services.");}catch(e){setStatus(e.message);$("#sfGoogleSignIn")?.setAttribute("disabled","disabled")}
 $("#sfGoogleSignIn")?.addEventListener("click",async()=>{try{init();await signInWithPopup(auth,new GoogleAuthProvider());setStatus("Google sign-in successful.")}catch(e){setStatus("Sign-in failed: "+e.message)}});
 $("#sfGoogleSignOut")?.addEventListener("click",async()=>{if(auth)await signOut(auth);roomUnsub?.();room=null;setStatus("Signed out.")});
 $("#sfCreateRoom")?.addEventListener("click",async()=>{try{init();if(!user)throw new Error("Sign in with Google first.");const code=Math.random().toString(36).slice(2,8).toUpperCase();await setDoc(doc(db,"rooms",code),{createdBy:user.uid,createdAt:serverTimestamp(),status:"open"});await setDoc(playerRef(code),{displayName:cloudProfile.name,rank:cloudProfile.rank,online:true,updatedAt:serverTimestamp()});watchRoom(code);$("#sfCurrentRoom").textContent=code;setStatus("Room created. Share this code with your squadron.")}catch(e){setStatus(e.message)}});
 $("#sfJoinRoom")?.addEventListener("click",async()=>{try{init();if(!user)throw new Error("Sign in with Google first.");const code=$("#sfRoomCode").value.trim().toUpperCase();if(!/^[A-Z0-9]{6}$/.test(code))throw new Error("Enter a six-character room code.");const snap=await getDoc(doc(db,"rooms",code));if(!snap.exists())throw new Error("Room not found.");await setDoc(playerRef(code),{displayName:cloudProfile.name,rank:cloudProfile.rank,online:true,updatedAt:serverTimestamp()});watchRoom(code);$("#sfCurrentRoom").textContent=code;setStatus("Joined squadron room "+code)}catch(e){setStatus(e.message)}});
 try{init()}catch(e){const el=$("#sfCloudBoard");if(el)el.textContent="Leaderboard setup pending: "+e.message}
 window.__skyforgeCloudProfile=async p=>{cloudProfile={...cloudProfile,...p}};
 window.__skyforgeCloudSubmitFlight=async payload=>{if(!user||!db)return;const id=Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,10);await setDoc(doc(db,"flightSubmissions",user.uid,"records",id),{...payload,submittedAt:serverTimestamp()})};
}

window.__skyforgeCloudProfile=async p=>{cloudProfile={...cloudProfile,...p}};
window.__skyforgeCloudPublishTelemetry=async telemetry=>{if(!room||!ready())return;try{init();await authReady;if(user)await setDoc(playerRef(room),{displayName:cloudProfile.name,rank:cloudProfile.rank,online:true,updatedAt:serverTimestamp(),telemetry},{merge:true})}catch(e){setStatus("Telemetry sync error: "+e.message)}};
window.__skyforgeCloudSubmitFlight=async payload=>{if(!ready())return;try{init();await authReady;if(!user)return;const id=Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,10);await setDoc(doc(db,"flightSubmissions",user.uid,"records",id),{...payload,submittedAt:serverTimestamp()})}catch(e){setStatus("Cloud score upload failed: "+e.message)}};
