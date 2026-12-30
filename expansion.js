import { showCloudHub, askSkyforgeTutor } from "./cloud-multiplayer.js";
/* SKYFORGE additive expansion pack. Existing game.js and save data remain intact. */
(()=>{
"use strict";
const PROFILE_KEY="skyforge-identity-v1", REC_KEY="skyforge-flight-recorder-v1";
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)], esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const profile=read(PROFILE_KEY,{name:""});
const base=()=>({...{xp:0,completedFlights:0,completedLessons:[],qualified:false,owned:[0],selected:0,bestScore:0,credits:0},...read("skyforge-save-v2",{})});
const ranks=[
 ["CADET PILOT",0,"Entry rank · pilot identity created"],
 ["AVIATION STUDENT",100,"First learning milestones completed"],
 ["FLIGHT TRAINEE",350,"Academy progress and knowledge checks"],
 ["JUNIOR PILOT",800,"Consistent simulator participation"],
 ["SENIOR PILOT",1600,"Strong flight and academy record"],
 ["FLIGHT LEADER",3000,"Advanced learning and flight experience"],
 ["SQUADRON ACE",5000,"High achievement across SKYFORGE"],
 ["MASTER AVIATOR",8000,"Exceptional overall progress"],
 ["FLIGHT INSTRUCTOR",12000,"Top educational and assessment achievement"]
];
const rankNow=()=>{const s=base();let r=ranks[0];for(const x of ranks)if((Number(s.xp)||0)>=x[1])r=x;return r};
const records=()=>read(REC_KEY,[]);
const saveProfile=()=>{localStorage.setItem(PROFILE_KEY,JSON.stringify(profile));window.__skyforgeCloudProfile?.({name:profile.name||"Pilot",rank:rankNow()[0]})};
const toast=m=>{const t=$("#toast");if(t){t.textContent=m;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2300)}};
function identity(){
 const top=$(".top-stats");if(!top)return;
 let n=$("#pilotName");if(!n){n=document.createElement("span");n.id="pilotName";n.className="pilot-name";const rank=$("#pilotRank");if(rank)rank.insertAdjacentElement("afterend",n);else top.prepend(n)}
 const r=rankNow();const rank=$("#pilotRank");if(rank)rank.textContent=r[0];
 n.textContent=profile.name?"· "+profile.name.toUpperCase():"· PILOT";
 n.title="SKYFORGE fictional game rank";
}
function nameGate(){
 if(profile.name)return;
 const modal=document.createElement("div");modal.className="sf-modal";modal.id="sfNameGate";
 modal.innerHTML='<div class="sf-dialog"><div class="sf-kicker">PERSONNEL IDENTIFICATION / FIRST LAUNCH</div><h2>WELCOME, <em>CADET.</em></h2><p>Before entering SKYFORGE, create your pilot identity. Your earned rank will always appear before your chosen name.</p><label for="sfNameInput">PLAYER NAME</label><input id="sfNameInput" maxlength="24" autocomplete="nickname" placeholder="Enter your pilot name"><div class="sf-preview">CADET PILOT <span id="sfNamePreview">YOUR NAME</span></div><button class="sf-primary" id="sfSaveName">CREATE PILOT PROFILE</button><small>Your name and progress are stored locally in this browser. Do not enter private or sensitive information.</small></div>';
 document.body.appendChild(modal);const input=$("#sfNameInput"),preview=$("#sfNamePreview");input.focus();input.addEventListener("input",()=>preview.textContent=(input.value.trim()||"YOUR NAME").toUpperCase());
 $("#sfSaveName").onclick=()=>{const name=input.value.trim().replace(/\s+/g," ");if(name.length<2){toast("Enter a name with at least 2 characters.");return}profile.name=name;saveProfile();modal.remove();identity();toast("Pilot profile created. Welcome to SKYFORGE.");};
}
function openScreen(title,kicker,content){
 const root=$("#screenRoot");if(!root)return;
 root.className="screen sf-screen";root.innerHTML='<div class="sf-head"><div><div class="sf-kicker">'+kicker+'</div><h2>'+title+'</h2></div><div class="sf-rankplate"><b>'+esc(rankNow()[0])+'</b><span>'+esc(profile.name||"PILOT")+'</span></div></div>'+content+'<div class="sf-actions"><button class="sf-secondary" data-sf="hangar">← RETURN TO HANGAR</button></div>';
 root.querySelector('[data-sf="hangar"]').onclick=()=>{const b=$('[data-action="home"]');if(b)b.click();else location.reload()};
}
function addDashboardCards(){
 const grid=$(".dashboard-grid");if(!grid||$("#sfExpansionCards"))return;
 const wrap=document.createElement("div");wrap.id="sfExpansionCards";wrap.className="sf-card-grid";
 const cards=[["◉","AERODYNAMICS LAB","Experiment with airflow, lift and drag.","lab"],["⌖","MISSION CENTRE","Explore additional flight challenge briefings.","missions"],["✦","SMART INSTRUCTOR","Ask questions and review learning concepts.","instructor"],["▤","FLIGHT RECORDER","Review recorded telemetry and flight history.","recorder"],["★","CAREER & AWARDS","Promotions, achievements and pilot statistics.","career"],["◎","ENVIRONMENT CENTRE","Study weather, visibility and flight conditions.","environment"],["⌘","SQUADRON NETWORK","Guest access, one global multiplayer lobby and leaderboard.","cloud"],["✧","AIRCRAFT CUSTOMISER","Choose your aircraft paint and wing markings.","customizer"]];
 wrap.innerHTML=cards.map(c=>'<button class="sf-card" data-sf="'+c[3]+'"><span>'+c[0]+'</span><b>'+c[1]+'</b><small>'+c[2]+'</small></button>').join("");
 grid.insertAdjacentElement("afterend",wrap);
 wrap.addEventListener("click",e=>{const b=e.target.closest("[data-sf]");if(b)route(b.dataset.sf)});
}
function route(name){({lab,missions:missionCentre,instructor,recorder,career,environment:environmentCentre,cloud:cloudHub,customizer,editName}[name]||(()=>{}))()}
function customizer(){
 const saved=(()=>{try{return {...{paint:"default",marking:"none"},...JSON.parse(localStorage.getItem("skyforge-livery-v1")||"{}")}}catch{return {paint:"default",marking:"none"}}})();
 openScreen("AIRCRAFT CUSTOMISER","HANGAR / PERSONAL AIRCRAFT APPEARANCE",'<section class="sf-panel"><h3>PERSONALISE YOUR AIRCRAFT</h3><p>Choose a paint finish and optional wing markings. These settings are saved separately and do not affect aircraft performance or ownership.</p><label>PAINT FINISH</label><select id="sfLiveryPaint"><option value="default">Original aircraft paint</option><option value="arctic">Arctic white</option><option value="midnight">Midnight blue</option><option value="crimson">Crimson</option><option value="emerald">Emerald</option></select><label>WING MARKINGS</label><select id="sfLiveryMark"><option value="none">No markings</option><option value="cyan">Cyan stripe</option><option value="orange">Orange stripe</option><option value="white">White stripe</option></select><button class="sf-primary" id="sfSaveLivery">SAVE AIRCRAFT APPEARANCE</button></section>');
 $("#sfLiveryPaint").value=saved.paint;$("#sfLiveryMark").value=saved.marking;
 $("#sfSaveLivery").onclick=()=>{localStorage.setItem("skyforge-livery-v1",JSON.stringify({paint:$("#sfLiveryPaint").value,marking:$("#sfLiveryMark").value}));toast("Aircraft appearance saved. It will appear in the hangar and next sortie.");$("#brandHome")?.click()};
}
function cloudHub(){showCloudHub(openScreen,toast,profile,rankNow())}
function editName(){
 const current=esc(profile.name||"");openScreen("PILOT IDENTITY","PERSONNEL / PROFILE MANAGEMENT",'<section class="sf-panel"><label>PLAYER NAME</label><input id="sfEditName" maxlength="24" value="'+current+'"><p>Your rank is calculated from your SKYFORGE XP and appears before your name.</p><button class="sf-primary" id="sfUpdateName">SAVE IDENTITY</button></section>');
 $("#sfUpdateName").onclick=()=>{const v=$("#sfEditName").value.trim().replace(/\s+/g," ");if(v.length<2){toast("Enter at least 2 characters.");return}profile.name=v;saveProfile();identity();toast("Pilot identity updated.");career()};
}
const labState={aoa:5,speed:180,density:1.225,area:28};
function lab(){
 openScreen("AERODYNAMICS LAB","INTERACTIVE SCIENCE / VIRTUAL WIND TUNNEL",'<div class="sf-lab-grid"><section class="sf-panel"><h3>WING TEST BENCH</h3><p>Change the conditions and observe a simplified educational model. This is not validated aircraft performance data.</p><div class="sf-range"><label>ANGLE OF ATTACK <b id="sfAoaVal">5°</b></label><input id="sfAoa" type="range" min="-5" max="25" value="5"></div><div class="sf-range"><label>AIR SPEED <b id="sfSpeedVal">180 km/h</b></label><input id="sfSpeed" type="range" min="40" max="500" value="180"></div><div class="sf-range"><label>AIR DENSITY <b id="sfDensityVal">1.225 kg/m³</b></label><input id="sfDensity" type="range" min="0.4" max="1.3" step="0.005" value="1.225"></div><div class="sf-range"><label>WING AREA <b id="sfAreaVal">28 m²</b></label><input id="sfArea" type="range" min="10" max="70" value="28"></div><div class="sf-wing-wrap"><svg viewBox="0 0 520 180" role="img" aria-label="Simplified aerofoil and airflow"><g id="sfFlow" stroke="#5bdeeb" stroke-width="2" fill="none"><path d="M10 25 Q150 18 260 25 T510 25"/><path d="M10 55 Q150 48 260 55 T510 55"/><path d="M10 125 Q150 132 260 125 T510 125"/><path d="M10 155 Q150 162 260 155 T510 155"/></g><path id="sfWing" d="M105 94 Q235 40 420 88 Q260 91 105 94Z" fill="#c1d5e5" stroke="#ffffff" stroke-width="2"/><path d="M105 94 L420 88" stroke="#ffc16e" stroke-dasharray="5 5"/></svg><div class="sf-caption">AIRFLOW / WING SECTION / CONCEPTUAL MODEL</div></div></section><section class="sf-panel"><h3>LIVE RESULTS</h3><div class="sf-metrics"><div><small>DYNAMIC PRESSURE</small><b id="sfQ">—</b></div><div><small>ESTIMATED LIFT</small><b id="sfLift">—</b></div><div><small>ESTIMATED DRAG</small><b id="sfDrag">—</b></div><div><small>FLOW CONDITION</small><b id="sfFlowState">—</b></div></div><div id="sfLabExplain" class="sf-note"></div><p class="sf-caption">Model assumptions: simplified lift coefficient with a capped linear pre-stall trend, illustrative drag polar and no compressibility, viscosity or aircraft-specific data.</p></section></div>');
 const update=()=>{labState.aoa=+$("#sfAoa").value;labState.speed=+$("#sfSpeed").value;labState.density=+$("#sfDensity").value;labState.area=+$("#sfArea").value;const v=labState.speed/3.6,rad=labState.aoa*Math.PI/180,q=.5*labState.density*v*v,cl=Math.max(-.35,Math.min(1.25,.22+5.2*rad)),cd=.028+.055*cl*cl+(labState.aoa>15?.018*(labState.aoa-15):0),lift=q*labState.area*cl,drag=q*labState.area*cd,stall=labState.aoa>=15;$("#sfAoaVal").textContent=labState.aoa+"°";$("#sfSpeedVal").textContent=labState.speed+" km/h";$("#sfDensityVal").textContent=labState.density.toFixed(3)+" kg/m³";$("#sfAreaVal").textContent=labState.area+" m²";$("#sfQ").textContent=q.toFixed(0)+" Pa";$("#sfLift").textContent=lift.toFixed(0)+" N";$("#sfDrag").textContent=drag.toFixed(0)+" N";$("#sfFlowState").textContent=stall?"SEPARATION RISK":labState.aoa<0?"NEGATIVE LIFT":"ATTACHED-FLOW MODEL";$("#sfLabExplain").textContent=stall?"At this illustrative high angle of attack, the model flags increased separation risk. A real stall depends on the aircraft, configuration and flow conditions.":"Dynamic pressure rises with the square of airspeed. Lift depends on density, speed, wing area and lift coefficient.";$("#sfWing").setAttribute("transform","rotate("+(-labState.aoa*.65)+" 260 90)");$("#sfFlow").style.opacity=stall?".38":"1"};
 ["sfAoa","sfSpeed","sfDensity","sfArea"].forEach(id=>$("#"+id).addEventListener("input",update));update();
}
function missionCentre(){
 const missions=[["FIRST SOLO BRIEFING","Complete a calm-weather familiarisation sortie.","routine"],["PRECISION APPROACH","Focus on a stable simulated approach and runway alignment.","routine"],["NIGHT OPERATIONS","Use the existing night-flight environment and study instrument awareness.","night"],["WEATHER AWARENESS","Study wind, visibility and performance before a routine sortie.","routine"],["NAVIGATION THEORY","Review heading, track and route-planning concepts before flying.","routine"],["ARCADE TRAINING","Try the existing fictional training-drone challenge.","airstrike"]];
 openScreen("MISSION CENTRE","OPERATIONS / CHALLENGE BRIEFINGS",'<div class="sf-mission-grid">'+missions.map((m,i)=>'<article class="sf-panel"><div class="sf-kicker">BRIEFING / '+String(i+1).padStart(2,"0")+'</div><h3>'+m[0]+'</h3><p>'+m[1]+'</p><button class="sf-primary" data-launch="'+m[2]+'">OPEN EXISTING SIMULATOR</button></article>').join("")+'</div><p class="sf-disclaimer">These are additional briefings using the existing three flight modes. They do not claim new flight physics or mission-specific scoring.</p>');
 $$("[data-launch]").forEach(b=>b.onclick=()=>{const original=$('[data-action="fly:'+b.dataset.launch+'"]');if(original)original.click();else{const mode=b.dataset.launch;$("#brandHome")?.click();setTimeout(()=>{$('[data-action="missions"]')?.click();setTimeout(()=>$('[data-action="fly:'+mode+'"]')?.click(),180)},180)}});
}
const knowledge=[
 [/bernoulli|pressure|continuity/,"Bernoulli's equation relates pressure, velocity and height along a streamline under ideal-flow assumptions. Continuity expresses conservation of mass flow. These principles help explain airflow and pressure distribution."],
 [/lift|aerofoil|airfoil|wing/,"Lift is the aerodynamic force perpendicular to relative airflow. A useful model is L = ½ρV²SCₗ. Lift depends on air density, speed, wing area and lift coefficient."],
 [/drag/,"Drag opposes relative airflow. Parasite drag generally rises with speed, while induced drag is associated with producing lift and is more significant at higher lift demand."],
 [/stall|angle of attack|aoa/,"An aerodynamic stall occurs when a wing exceeds its critical angle of attack and lift behaviour deteriorates. It is not simply engine failure or a single low airspeed."],
 [/mach|shock|compress/,"Mach number is true airspeed divided by the local speed of sound. The local speed of sound varies with atmospheric temperature."],
 [/reynolds/,"Reynolds number compares inertial and viscous effects in a flow: Re = ρVL/μ. It helps characterise boundary-layer behaviour and aerodynamic similarity."],
 [/newton|momentum/,"Newton's second law relates net force to rate of change of momentum; for constant mass, F = ma. Wings also change airflow momentum."],
 [/weather|wind|density altitude/,"Atmospheric density, wind, temperature and pressure affect performance. High density altitude generally reduces aircraft performance. Real decisions require approved aircraft data and instruction."],
 [/instrument|altimeter|heading|airspeed/,"Airspeed is measured relative to the air mass; groundspeed is relative to the ground. An altimeter uses pressure, a heading indicator shows direction, and a vertical-speed indicator shows climb or descent rate."],
 [/g-force|load factor|turn/,"Load factor is lift divided by weight. In an ideal coordinated level turn, load factor rises as bank angle increases. The game's G indication is only an approximation."]
];
function instructor(){
 let chat=[];
 openScreen("AI AVIATION INSTRUCTOR","LIVE CONVERSATIONAL TUTOR / POWERED BY SKYFORGE CLOUD",'<section class="sf-panel"><p>Ask follow-up questions about aerodynamics, flight science, aircraft instruments and the physics behind SKYFORGE. Connect as a guest pilot in Global Squadron to use the live AI tutor.</p><div id="sfTutorChat" class="sf-tutor-chat"><div class="sf-chat-line assistant"><b>SKYFORGE AI INSTRUCTOR</b><p>Welcome, '+esc(profile.name||"Pilot")+'. What aviation science topic would you like to explore?</p></div></div><div class="sf-ask"><input id="sfQuestion" maxlength="1000" placeholder="Ask a question or a follow-up…"><button class="sf-primary" id="sfAsk">SEND</button></div><div id="sfTutorStatus" class="sf-kicker">LIVE AI CONNECTION REQUIRES GOOGLE SIGN-IN AND SERVER CONFIGURATION.</div><div class="sf-topic-row">'+["Explain lift in simple terms","How does angle of attack work?","What is Mach number?","Why does a wing stall?"].map(x=>'<button class="sf-chip" data-question="'+x+'">'+x+'</button>').join("")+'</div></section><p class="sf-disclaimer">Educational support only. SKYFORGE is not certified flight training.</p>');
 const chatBox=$("#sfTutorChat"),status=$("#sfTutorStatus"),input=$("#sfQuestion"),send=$("#sfAsk");
 const render=()=>{chatBox.innerHTML=chat.map(m=>'<div class="sf-chat-line '+(m.role==="assistant"?"assistant":"user")+'"><b>'+(m.role==="assistant"?"SKYFORGE AI INSTRUCTOR":"YOU")+'</b><p>'+esc(m.content).replaceAll("\n","<br>")+'</p></div>').join("");chatBox.scrollTop=chatBox.scrollHeight};
 const ask=async(qOverride)=>{const q=String(qOverride??input.value).trim();if(!q||send.disabled)return;chat.push({role:"user",content:q});chat=chat.slice(-10);input.value="";render();send.disabled=true;status.textContent="AI INSTRUCTOR IS THINKING…";try{const answer=await askSkyforgeTutor(chat);chat.push({role:"assistant",content:answer});status.textContent="LIVE AI CONNECTED · CONVERSATION READY"}catch(e){const found=knowledge.find(k=>k[0].test(q));const offline=found?"Offline study note: "+found[1]:"The live AI instructor is not connected yet. Sign in with Google and configure the server-side AI key to enable conversational answers.";chat.push({role:"assistant",content:"AI connection unavailable: "+e.message+"\n\n"+offline});status.textContent="OFFLINE / CONFIGURATION REQUIRED"}finally{chat=chat.slice(-10);render();send.disabled=false}};
 send.onclick=()=>ask();input.addEventListener("keydown",e=>{if(e.key==="Enter")ask()});$$("[data-question]").forEach(b=>b.onclick=()=>ask(b.dataset.question));
}

function career(){
 const s=base(),r=rankNow(),next=ranks.find(x=>x[1]>s.xp);
 const earned=[["FIRST LESSON",s.completedLessons?.length>=1],["ACADEMY GRADUATE",!!s.qualified],["FIRST SORTIE",(s.completedFlights||0)>=1],["TEN SORTIES",(s.completedFlights||0)>=10],["FLEET COLLECTOR",(s.owned||[]).length>=4],["HIGH SCORER",(s.bestScore||0)>=1800],["FIVE MODULES",s.completedLessons?.length>=5],["MASTER STUDENT",s.xp>=3000]];
 openScreen("CAREER & AWARDS","PERSONNEL / PROMOTIONS & ACHIEVEMENTS",'<section class="sf-panel sf-career"><div><div class="sf-kicker">CURRENT APPOINTMENT</div><h3>'+esc(r[0])+' · '+esc(profile.name||"PILOT")+'</h3><p>'+esc(r[2])+'</p><div class="sf-progress"><i style="width:'+Math.min(100,next?((s.xp-r[1])/(next[1]-r[1])*100):100)+'%"></i></div><small>'+s.xp+' XP '+(next?"· "+(next[1]-s.xp)+" XP to "+next[0]:"· Highest SKYFORGE rank reached")+'</small></div><div class="sf-statbox"><b>'+s.completedFlights+'</b><small>SORTIES</small></div><div class="sf-statbox"><b>'+s.completedLessons.length+'</b><small>LESSONS</small></div><div class="sf-statbox"><b>'+((s.owned||[]).length)+'</b><small>AIRCRAFT</small></div></section><section class="sf-panel"><h3>RANK PROGRESSION</h3><div class="sf-rank-list">'+ranks.map(x=>'<div class="sf-rank-row '+(s.xp>=x[1]?"earned":"")+'"><b>'+x[0]+'</b><span>'+x[1].toLocaleString("en-IN")+' XP</span></div>').join("")+'</div></section><section class="sf-panel"><h3>ACHIEVEMENTS</h3><div class="sf-achievements">'+earned.map(x=>'<div class="sf-achievement '+(x[1]?"earned":"")+'"><b>'+(x[1]?"✦":"◇")+' '+x[0]+'</b><small>'+(x[1]?"UNLOCKED":"NOT YET EARNED")+'</small></div>').join("")+'</div></section><button class="sf-secondary" id="sfEditIdentity">EDIT PILOT NAME</button>');
 $("#sfEditIdentity").onclick=editName;
}
function environmentCentre(){
 const items=[["CLEAR","Good visibility; baseline educational conditions."],["CROSSWIND","Crosswind changes runway-relative alignment and requires aircraft-specific technique."],["FOG","Reduced visibility affects visual references."],["RAIN","Wet surfaces and precipitation can affect visibility and runway performance."],["TURBULENCE","Irregular air motion causes changing aircraft loads and attitude."],["HIGH DENSITY ALTITUDE","Lower air density generally reduces lift and engine performance."]];
 openScreen("ENVIRONMENT CENTRE","FLIGHT SCIENCE / WEATHER AWARENESS",'<div class="sf-mission-grid">'+items.map((x,i)=>'<article class="sf-panel"><div class="sf-kicker">CONDITION / '+String(i+1).padStart(2,"0")+'</div><h3>'+x[0]+'</h3><p>'+x[1]+'</p></article>').join("")+'</div><p class="sf-disclaimer">This is a learning and briefing centre. It does not alter the existing simulator weather or flight model.</p>');
}
let recorderTimer=null,flightSamples=[],wasFlying=false;
function startRecorder(){
 if(recorderTimer)return;flightSamples=[];wasFlying=true;
 recorderTimer=setInterval(()=>{if(!$("#sim3d"))return;const get=id=>$("#"+id)?.textContent||"";flightSamples.push({t:Date.now(),alt:get("hudAlt"),agl:get("hudAgl"),speed:get("hudSpeed"),heading:get("hudHeading"),mach:get("hudMach"),vs:get("hudVS"),g:get("gForce"),aoa:get("aoa"),pitch:get("pitchVal"),roll:get("rollVal")});if(flightSamples.length>500)flightSamples.shift();if(flightSamples.length%6===0)window.__skyforgeCloudPublishTelemetry?.({altitude:get("hudAlt"),speed:get("hudSpeed"),heading:get("hudHeading"),mach:get("hudMach"),agl:get("hudAgl")})},500);
}
function stopRecorder(){
 if(recorderTimer){clearInterval(recorderTimer);recorderTimer=null}
 if(wasFlying&&flightSamples.length){const list=records();list.unshift({date:new Date().toISOString(),pilot:profile.name,points:flightSamples.slice(),samples:flightSamples.length});localStorage.setItem(REC_KEY,JSON.stringify(list.slice(0,20)));const parse=v=>Number(String(v??"0").replace(/,/g,""))||0;const points=flightSamples.map(p=>({t:p.t,alt:parse(p.agl),speed:parse(p.speed)}));const durationSeconds=points.length>1?(points.at(-1).t-points[0].t)/1000:0;const last=points.at(-1)||{};window.__skyforgeCloudSubmitFlight?.({displayName:profile.name||"Pilot",rank:rankNow()[0],durationSeconds,safeLanding:last.alt<25&&last.speed<170,points}).catch?.(e=>toast("Cloud score upload failed: "+e.message));wasFlying=false}
 flightSamples=[];
}
function recorder(){
 const list=records();openScreen("FLIGHT RECORDER","FLIGHT DATA / LOCAL BLACK BOX",'<section class="sf-panel"><div class="sf-rec-summary"><div><small>RECORDED SORTIES</small><b>'+list.length+'</b></div><div><small>STORAGE</small><b>THIS DEVICE</b></div></div><p>SKYFORGE records the displayed telemetry while a sortie is active, then stores a local history snapshot when the sortie report appears.</p></section><section class="sf-panel"><h3>FLIGHT HISTORY</h3>'+(list.length?list.map((x,i)=>'<button class="sf-record" data-record="'+i+'"><b>'+new Date(x.date).toLocaleString()+'</b><span>'+x.samples+' telemetry samples · '+esc(x.pilot||"Pilot")+'</span></button>').join(""):'<p>No recorded sorties yet. Complete a flight to create your first recorder entry.</p>')+'</section><section class="sf-panel" id="sfRecordDetail"><h3>TELEMETRY REPLAY</h3><p>Select a sortie to view its recorded altitude and airspeed profile.</p><canvas id="sfChart" width="900" height="250"></canvas></section><button class="sf-secondary" id="sfExportRecords">EXPORT FLIGHT LOG (JSON)</button>');
 $$("[data-record]").forEach(b=>b.onclick=()=>drawRecord(list[+b.dataset.record]));
 $("#sfExportRecords").onclick=()=>{const blob=new Blob([JSON.stringify(list,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="skyforge-flight-log.json";a.click();URL.revokeObjectURL(url)};
 if(list.length)drawRecord(list[0]);
}
function drawRecord(rec){
 const c=$("#sfChart");if(!c)return;const ctx=c.getContext("2d"),p=rec.points||[];ctx.clearRect(0,0,c.width,c.height);ctx.strokeStyle="#34536b";ctx.lineWidth=1;for(let y=25;y<240;y+=40){ctx.beginPath();ctx.moveTo(40,y);ctx.lineTo(880,y);ctx.stroke()}const line=(key,color,scale)=>{ctx.strokeStyle=color;ctx.lineWidth=2;ctx.beginPath();p.forEach((v,i)=>{const n=parseFloat(v[key])||0,x=40+(i/Math.max(1,p.length-1))*830,y=225-Math.min(200,n/scale*200);i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.stroke()};line("alt","#5bdeeb",Math.max(100,...p.map(x=>parseFloat(x.alt)||0)));line("speed","#ffc16e",Math.max(100,...p.map(x=>parseFloat(x.speed)||0)));ctx.fillStyle="#b6c9d9";ctx.font="12px Arial";ctx.fillText("ALTITUDE (cyan)  /  AIRSPEED (amber)",42,16);
}

function addHorizon(){
 const host=$("#sim3d")?.parentElement;if(!host||host.querySelector(".sf-horizon"))return;
 const wrap=document.createElement("div");wrap.className="sf-horizon";wrap.innerHTML='<canvas width="190" height="120" aria-label="Artificial horizon indicator"></canvas><span>ATTITUDE</span>';host.appendChild(wrap);
 const canvas=wrap.querySelector("canvas"),ctx=canvas.getContext("2d");
 window.__sfHorizonTimer=setInterval(()=>{if(!canvas.isConnected){clearInterval(window.__sfHorizonTimer);return}const pitch=parseFloat($("#pitchVal")?.textContent)||0,roll=parseFloat($("#rollVal")?.textContent)||0,w=canvas.width,h=canvas.height;ctx.clearRect(0,0,w,h);ctx.save();ctx.beginPath();ctx.arc(w/2,h/2,48,0,Math.PI*2);ctx.clip();ctx.translate(w/2,h/2);ctx.rotate(-roll*Math.PI/180);ctx.translate(0,pitch*1.7);ctx.fillStyle="#397fa0";ctx.fillRect(-120,-120,240,120);ctx.fillStyle="#9b744e";ctx.fillRect(-120,0,240,120);ctx.strokeStyle="#fff";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-120,0);ctx.lineTo(120,0);ctx.stroke();ctx.restore();ctx.strokeStyle="#eaf3fb";ctx.lineWidth=2;ctx.beginPath();ctx.arc(w/2,h/2,49,0,Math.PI*2);ctx.stroke();ctx.strokeStyle="#ffc16e";ctx.beginPath();ctx.moveTo(w/2-30,h/2);ctx.lineTo(w/2-10,h/2);ctx.moveTo(w/2+10,h/2);ctx.lineTo(w/2+30,h/2);ctx.stroke();ctx.fillStyle="#fff";ctx.font="10px Arial";ctx.fillText("P "+pitch+"°  R "+roll+"°",w/2-35,h-5)},100);
}
function watch(){
 const root=$("#screenRoot");if(!root)return;let simWasActive=false;
 const observer=new MutationObserver(()=>{if(!$("#sfExpansionCards"))addDashboardCards();const active=!!$("#sim3d");if(active&&!simWasActive){simWasActive=true;startRecorder();addHorizon()}else if(!active&&simWasActive){simWasActive=false;if(wasFlying)stopRecorder();if(window.__sfHorizonTimer){clearInterval(window.__sfHorizonTimer);window.__sfHorizonTimer=null}}});
 observer.observe(root,{childList:true,subtree:true});
 addDashboardCards();identity();
}
function boot(){
 identity();nameGate();watch();
 const originalCards=$("#screenRoot");if(originalCards)addDashboardCards();
 setInterval(identity,1500);
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot);else boot();
window.addEventListener("beforeunload",stopRecorder);
})();