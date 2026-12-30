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

import { onCall, HttpsError } from "firebase-functions/v2/https";
import { defineSecret } from "firebase-functions/params";
const openAiApiKey=defineSecret("OPENAI_API_KEY");
export const skyforgeTutor=onCall({secrets:[openAiApiKey],maxInstances:3},async request=>{
 if(!request.auth)throw new HttpsError("unauthenticated","Connect as a guest pilot to use the SKYFORGE AI instructor.");
 const messages=Array.isArray(request.data?.messages)?request.data.messages:[];
 if(messages.length<1||messages.length>10)throw new HttpsError("invalid-argument","Send between 1 and 10 recent chat messages.");
 const safe=messages.map(m=>({role:m?.role==="assistant"?"assistant":"user",content:String(m?.content||"").slice(0,1600)})).filter(m=>m.content.trim());
 if(!safe.length)throw new HttpsError("invalid-argument","Your message is empty.");
 const usageRef=db.collection("aiUsage").doc(request.auth.uid);
 const now=Date.now();
 await db.runTransaction(async tx=>{
  const snap=await tx.get(usageRef),v=snap.data()||{};
  const start=Number(v.windowStart||0),count=start>now-60000?Number(v.count||0):0;
  if(count>=12)throw new HttpsError("resource-exhausted","AI tutor limit reached. Please wait a minute and try again.");
  tx.set(usageRef,{windowStart:start>now-60000?start:now,count:count+1,updatedAt:FieldValue.serverTimestamp()},{merge:true});
 });
 const instructions="You are the SKYFORGE Aviation Science Instructor, a careful and encouraging tutor for a school-age learner. Explain aviation science clearly with correct physics, definitions, equations and simple examples. Ask one short check-for-understanding question when useful. Distinguish simplified simulator behaviour from real aircraft behaviour. Never present SKYFORGE as certified flight training. Do not provide real-world aircraft operating procedures, tactical instructions, weapons guidance or instructions to perform flight operations. If asked about real flying, direct the learner to certified instructors and approved manuals. Do not ask for personal or sensitive information. Keep answers focused and age-appropriate.";
 let response;
 try{
  response=await fetch("https://api.openai.com/v1/responses",{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+openAiApiKey.value()},body:JSON.stringify({model:"gpt-6.3-astra",instructions,input:safe,store:false,max_output_tokens:650}),signal:AbortSignal.timeout(30000)});
 }catch(e){throw new HttpsError("unavailable","The AI instructor could not reach its language service. Please try again shortly.");}
 if(!response.ok){const detail=await response.text();console.error("SKYFORGE tutor upstream error",response.status,detail.slice(0,500));throw new HttpsError("unavailable","The AI instructor service returned an error. Check the server configuration and try again.");}
 const data=await response.json();
 const answer=data.output_text||((data.output||[]).flatMap(item=>item.content||[]).filter(item=>item.type==="output_text").map(item=>item.text).join("\n"));
 if(!answer)throw new HttpsError("internal","The AI instructor returned an empty answer.");
 return {answer:String(answer).slice(0,6000)};
});
