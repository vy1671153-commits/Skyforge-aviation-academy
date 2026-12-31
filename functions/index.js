import { onDocumentCreated } from "firebase-functions/v2/firestore";
import { onCall, HttpsError } from "firebase-functions/v2/https";
import { defineSecret } from "firebase-functions/params";
import { initializeApp } from "firebase-admin/app";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { getAuth } from "firebase-admin/auth";
import { timingSafeEqual } from "node:crypto";
initializeApp();
const db=getFirestore();
const developerPassword=defineSecret("SKYFORGE_DEV_PASSWORD");
export const verifyFlightAndUpdateLeaderboard=onDocumentCreated("flightSubmissions/{uid}/records/{recordId}",async event=>{
 const data=event.data?.data();if(!data)return;
 const points=Array.isArray(data.points)?data.points:[];
 if(points.length<10||points.length>500)return;
 const parsed=points.map(p=>({t:Number(p.t),alt:Number(p.alt),speed:Number(p.speed)}));
 if(parsed.some(p=>!Number.isFinite(p.t)||!Number.isFinite(p.alt)||!Number.isFinite(p.speed)||p.alt<0||p.alt>20000||p.speed<0||p.speed>1200))return;
 for(let i=1;i<parsed.length;i++)if(parsed[i].t<=parsed[i-1].t)return;
 const duration=Math.min(3600,Math.max(0,Number(data.durationSeconds)||0));
 if(duration<10)return;
 const peak=Math.max(...parsed.map(p=>p.alt));
 const avg=parsed.reduce((n,p)=>n+p.speed,0)/parsed.length;
 const safeLanding=data.safeLanding===true;
 const score=Math.round(Math.min(1000,duration*.6)+Math.min(700,peak*.35)+Math.min(500,avg*1.2)+(safeLanding?500:0));
 const xp=Math.min(500,Math.max(25,Math.round(score/5)));
 const uid=event.params.uid;
 const userRef=db.collection("leaderboard").doc(uid);
 await db.runTransaction(async tx=>{
  const old=await tx.get(userRef),v=old.data()||{};
  const totalXp=(v.totalXp||0)+xp;const ranks=[["CADET PILOT",0],["AVIATION STUDENT",100],["FLIGHT TRAINEE",350],["JUNIOR PILOT",800],["SENIOR PILOT",1600],["FLIGHT LEADER",3000],["SQUADRON ACE",5000],["MASTER AVIATOR",8000],["FLIGHT INSTRUCTOR",12000]];const rank=ranks.filter(r=>totalXp>=r[1]).at(-1)[0];tx.set(userRef,{displayName:String(data.displayName||"Pilot").slice(0,24),rank,totalXp,flights:(v.flights||0)+1,bestScore:Math.max(v.bestScore||0,score),updatedAt:FieldValue.serverTimestamp()},{merge:true});
 });
});
export const developerAdmin=onCall({secrets:[developerPassword]},async request=>{
 if(!request.auth?.uid)throw new HttpsError("unauthenticated","Sign in to use developer administration.");
 const data=request.data||{},provided=typeof data.password==="string"?data.password:"",expected=developerPassword.value();
 let valid=false;
 try{const a=Buffer.from(provided,"utf8"),b=Buffer.from(expected,"utf8");valid=!!expected&&a.length===b.length&&timingSafeEqual(a,b)}catch{}
 const rateRef=db.collection("developerAdminAttempts").doc(request.auth.uid);
 if(!valid){
  let blocked=false;
  await db.runTransaction(async tx=>{const snap=await tx.get(rateRef),old=snap.data()||{},now=Date.now();if(Number(old.blockedUntil)>now){blocked=true;return}const attempts=Number(old.windowStart)>now-15*60*1000?(Number(old.attempts)||0)+1:1;const blockedUntil=attempts>=5?now+15*60*1000:0;tx.set(rateRef,{attempts,windowStart:attempts===1?now:Number(old.windowStart)||now,blockedUntil,updatedAt:FieldValue.serverTimestamp()})});
  if(blocked)throw new HttpsError("resource-exhausted","Too many attempts. Try again later.");
  throw new HttpsError("permission-denied","Developer access denied.");
 }
 await rateRef.delete().catch(()=>{});
 const auth=getAuth();
 if(data.action==="listAccounts"){
  const page=await auth.listUsers(1000,typeof data.pageToken==="string"?data.pageToken:undefined);
  return {callerUid:request.auth.uid,nextPageToken:page.pageToken||null,users:page.users.map(u=>({uid:u.uid,displayName:u.displayName||"",createdAt:u.metadata.creationTime||"",lastSignInTime:u.metadata.lastSignInTime||"",disabled:!!u.disabled,providers:(u.providerData||[]).map(p=>p.providerId)}))};
 }
 if(data.action==="deleteAccount"){
  const uid=typeof data.targetUid==="string"?data.targetUid:"";
  if(!uid||uid===request.auth.uid)throw new HttpsError("invalid-argument","Choose a different account to delete.");
  try{await auth.deleteUser(uid)}catch(error){if(error.code==="auth/user-not-found")throw new HttpsError("not-found","Account not found.");throw new HttpsError("internal","Firebase could not delete this account.");}
  await db.doc("globalPilots/"+uid).delete().catch(()=>{});
  await db.doc("leaderboard/"+uid).delete().catch(()=>{});
  const records=db.collection("flightSubmissions").doc(uid).collection("records");
  while(true){const snap=await records.limit(400).get();if(snap.empty)break;const batch=db.batch();snap.docs.forEach(d=>batch.delete(d.ref));await batch.commit()}
  return {deleted:true,uid};
 }
 throw new HttpsError("invalid-argument","Unknown developer action.");
});