import { onDocumentCreated } from "firebase-functions/v2/firestore";
import { initializeApp } from "firebase-admin/app";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
initializeApp();
const db=getFirestore();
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

