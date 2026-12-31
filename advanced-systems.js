/* SKYFORGE integrated flight-systems layer.
   Educational game systems only; not operational flight software. */
export const AIRPORTS = Object.freeze([
 {id:"tezu",name:"Tezpur Training Field",code:"VETZ",elevationM:73,runways:[{id:"09/27",heading:90,lengthM:2745,widthM:45,surface:"asphalt"}],terrain:"Brahmaputra valley",ils:false},
 {id:"highland",name:"Highland Ridge Airfield",code:"SFHR",elevationM:1280,runways:[{id:"04/22",heading:40,lengthM:1900,widthM:30,surface:"asphalt"}],terrain:"mountain basin",ils:false},
 {id:"coast",name:"Coastal Point Airport",code:"SFCP",elevationM:12,runways:[{id:"18/36",heading:180,lengthM:3100,widthM:45,surface:"asphalt"}],terrain:"coastal plain",ils:true},
 {id:"desert",name:"Desert Range Base",code:"SFDR",elevationM:410,runways:[{id:"13/31",heading:130,lengthM:3600,widthM:60,surface:"concrete"}],terrain:"arid plateau",ils:true},
 {id:"carrier",name:"Aster Naval Training Deck",code:"SFNV",elevationM:0,runways:[{id:"09",heading:90,lengthM:290,widthM:28,surface:"carrier deck"}],terrain:"open water",ils:false}
]);
export const AIRCRAFT_PROFILES = Object.freeze([
 {id:"sky-01",name:"SKY-01 Trainer",role:"trainer",massKg:5200,wingAreaM2:22,thrustN:42000,stallKmh:150,cruiseKmh:480,turnRate:1.0},
 {id:"sky-02",name:"SKY-02 Falcon",role:"light fighter",massKg:7200,wingAreaM2:25,thrustN:59000,stallKmh:175,cruiseKmh:650,turnRate:1.12},
 {id:"sky-03",name:"SKY-03 Viper",role:"multirole",massKg:8500,wingAreaM2:27,thrustN:71000,stallKmh:185,cruiseKmh:760,turnRate:1.16},
 {id:"sky-04",name:"SKY-04 Raptor",role:"air superiority",massKg:10400,wingAreaM2:31,thrustN:94000,stallKmh:195,cruiseKmh:900,turnRate:1.2},
 {id:"sky-05",name:"SKY-05 Phantom",role:"interceptor",massKg:11800,wingAreaM2:34,thrustN:102000,stallKmh:205,cruiseKmh:980,turnRate:.96},
 {id:"sky-06",name:"SKY-06 Thunder",role:"strike fighter",massKg:13200,wingAreaM2:38,thrustN:110000,stallKmh:210,cruiseKmh:850,turnRate:.9},
 {id:"sky-07",name:"SKY-07 Storm",role:"carrier fighter",massKg:9600,wingAreaM2:29,thrustN:88000,stallKmh:190,cruiseKmh:820,turnRate:1.08},
 {id:"sky-08",name:"SKY-08 Dominator",role:"heavy multirole",massKg:14800,wingAreaM2:42,thrustN:128000,stallKmh:220,cruiseKmh:920,turnRate:.88}
]);
export const MISSIONS = Object.freeze([
 {id:"emergency",title:"Emergency Landing",airport:"tezu",brief:"Manage a simulated engine-power loss, preserve airspeed, select a reachable runway and complete a controlled landing.",objectives:["Maintain controllable airspeed","Declare MAYDAY to training ATC","Reach the runway with gear down","Stop within the runway"],difficulty:"Advanced"},
 {id:"mountain",title:"Mountain Flying",airport:"highland",brief:"Navigate a mountain basin while maintaining terrain clearance and controlled turns.",objectives:["Follow the valley waypoint","Maintain terrain separation","Avoid steep-bank manoeuvres","Reach the highland airfield"],difficulty:"Advanced"},
 {id:"aerobatics",title:"Aerobatics Training",airport:"coast",brief:"Practise coordinated turns, a loop-shaped energy profile and recovery to level flight. This is a fictional game exercise.",objectives:["Complete a 360° coordinated turn","Keep bank within the training limit","Recover to level flight","Return to the coastal field"],difficulty:"Intermediate"},
 {id:"carrier",title:"Carrier Landing Challenge",airport:"carrier",brief:"Line up with a short fictional carrier deck, manage speed and sink rate, and make a centred touchdown.",objectives:["Establish the approach heading","Deploy landing gear","Keep descent rate controlled","Touch down within the deck zone"],difficulty:"Expert"}
]);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function navigationSolution(f={},airport=AIRPORTS[0]){
 const runway=airport.runways[0],heading=((Number(f.heading)||0)%360+360)%360;
 const delta=((runway.heading-heading+540)%360)-180;
 const offset=Number(f.lateralOffset)||0;
 return {airport:airport.name,runway:runway.id,runwayHeading:runway.heading,heading,headingError:delta,crossTrackM:offset,aglM:Math.max(0,Number(f.alt)||0),speedKmh:Math.max(0,Number(f.speed)||0),bearingToRunway:runway.heading,rangeKm:Math.abs(offset)/1000,localizer:Math.abs(delta)<3&&Math.abs(offset)<45?"CAPTURED":Math.abs(delta)<10?"ALIVE":"OFF COURSE"};
}
export function createReplayBuffer(limit=1800){return {limit,samples:[]};}
export function recordFlightSample(buffer,f={},timestamp=0){
 const n=v=>Number.isFinite(Number(v))?Number(v):0;
 const s={t:n(timestamp),speed:n(f.speed),altitude:n(f.alt),heading:n(f.heading),verticalSpeed:n(f.vertical),pitch:n(f.pitch),roll:n(f.roll),throttle:n(f.throttle),fuel:n(f.fuel),gear:!!f.gear,flaps:n(f.flaps),gForce:n(f.gForce??1),phase:String(f.phase||"GROUND")};
 buffer.samples.push(s);if(buffer.samples.length>buffer.limit)buffer.samples.splice(0,buffer.samples.length-buffer.limit);return s;
}
export function summarizeReplay(samples=[]){
 if(!samples.length)return {durationS:0,maxSpeed:0,maxAltitude:0,minFuel:100,averageG:0,sampleCount:0};
 const first=samples[0],last=samples.at(-1);
 return {durationS:Math.max(0,(last.t-first.t)/1000),maxSpeed:Math.max(...samples.map(x=>x.speed)),maxAltitude:Math.max(...samples.map(x=>x.altitude)),minFuel:Math.min(...samples.map(x=>x.fuel)),averageG:samples.reduce((a,x)=>a+x.gForce,0)/samples.length,sampleCount:samples.length};
}
export function nextAdaptiveQuality(current,fps){
 const levels=["low","medium","high","ultra"],i=Math.max(0,levels.indexOf(current));
 if(fps<24)return levels[Math.max(0,i-1)];
 if(fps>54)return levels[Math.min(levels.length-1,i+1)];
 return levels[i];
}
export function assessMission(missionId,f={}){
 const m=MISSIONS.find(x=>x.id===missionId);if(!m)return {complete:false,reason:"Unknown mission"};
 const speed=Number(f.speed)||0,alt=Number(f.alt)||0,gear=!!f.gear,heading=Number(f.heading)||0;
 const checks={
  emergency:[!!f.atc?.mayday,speed>0&&speed<=420,gear&&alt<3,!!f.landed],
  mountain:[(Number(f.maxAltitude)||alt)>=250&&(Number(f.maxAltitude)||alt)<=3500,Math.abs(Number(f.roll)||0)<=45,!!f.navigationReached,!!f.landed],
  aerobatics:[!!f.turnCompleted,Math.abs(Number(f.roll)||0)<=65,Math.abs(Number(f.pitch)||0)<=15,!!f.landed],
  carrier:[gear,Math.abs(((heading-90+540)%360)-180)<=8,Math.abs(Number(f.vertical)||0)<=5,!!f.landed]
 }[missionId]||[];
 return {complete:checks.length>0&&checks.every(Boolean),completedObjectives:checks.filter(Boolean).length,totalObjectives:checks.length};
}
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let buffer=createReplayBuffer(),recorder=null,perf={last:0,frames:0,fps:0,quality:"medium",samples:[]},selectedAirport=AIRPORTS[0];
function getState(){return window.__skyforgeGetFlightState?.()||{}}
function canvasRadar(canvas,f,nav){
 const ctx=canvas.getContext("2d");if(!ctx)return;const w=canvas.width,h=canvas.height,cx=w/2,cy=h/2,r=Math.min(w,h)*.43;
 ctx.clearRect(0,0,w,h);ctx.fillStyle="#061522";ctx.fillRect(0,0,w,h);ctx.strokeStyle="#28516a";ctx.lineWidth=1;
 for(let n=1;n<=3;n++){ctx.beginPath();ctx.arc(cx,cy,r*n/3,0,Math.PI*2);ctx.stroke()}
 ctx.beginPath();ctx.moveTo(cx,cy-r);ctx.lineTo(cx,cy+r);ctx.moveTo(cx-r,cy);ctx.lineTo(cx+r,cy);ctx.stroke();
 ctx.save();ctx.translate(cx,cy);ctx.rotate(-Number(f.heading||0)*Math.PI/180);
 ctx.fillStyle="#5bdeeb";ctx.beginPath();ctx.moveTo(0,-11);ctx.lineTo(-7,8);ctx.lineTo(0,4);ctx.lineTo(7,8);ctx.closePath();ctx.fill();
 const off=clamp(Number(f.lateralOffset)||0,-r*2,r*2);ctx.fillStyle="#ffc16e";ctx.beginPath();ctx.arc(clamp(off/100*2,-r,r),-r*.65,4,0,Math.PI*2);ctx.fill();ctx.restore();
 ctx.fillStyle="#9dc6d8";ctx.font="10px sans-serif";ctx.fillText("N",cx-3,13);ctx.fillText(nav.localizer,cx-r, h-9);
}
function panelMarkup(){return '<section class="sf-systems-panel"><header><small>FLIGHT SYSTEMS / LIVE NAVIGATION</small><b>TACTICAL RADAR & NAV</b></header><canvas class="sf-radar" width="300" height="220" aria-label="Simplified training navigation radar"></canvas><div class="sf-nav-readouts"><span>DESTINATION <b data-sys="airport">TEZPUR</b></span><span>RUNWAY <b data-sys="runway">09/27</b></span><span>ALIGNMENT <b data-sys="alignment">OFF COURSE</b></span><span>HEADING ERROR <b data-sys="error">0°</b></span></div><label class="sf-airport-select">DESTINATION AIRPORT <select data-sys-airport>'+AIRPORTS.map(a=>'<option value="'+a.id+'">'+esc(a.name)+' · '+a.code+'</option>').join("")+'</select></label><div class="sf-performance-strip"><span>FPS <b data-perf="fps">--</b></span><span>QUALITY <b data-perf="quality">AUTO</b></span><span>RECORDER <b data-perf="rec">READY</b></span></div><button type="button" class="sf-systems-export">EXPORT FLIGHT REPLAY</button></section>'}
function addMissionHub(){
 const root=$("#screenRoot");if(!root||!root.querySelector(".home-head")||root.querySelector("#sfAdvancedMissionHub")||$("#sim3d"))return;
 const host=document.createElement("section");host.id="sfAdvancedMissionHub";host.className="sf-advanced-hub";
 host.innerHTML='<header><small>SKYFORGE / EXPANDED TRAINING WING</small><h2>ADVANCED <em>FLIGHT PROGRAMMES</em></h2><p>Four additional scenario briefings, navigation tools, and flight-data review.</p></header><div class="sf-mission-system-grid">'+MISSIONS.map(m=>'<article><small>'+m.difficulty.toUpperCase()+'</small><h3>'+esc(m.title)+'</h3><p>'+esc(m.brief)+'</p><button type="button" data-sf-mission="'+m.id+'">OPEN BRIEFING</button></article>').join("")+'</div><div class="sf-airport-directory"><h3>TRAINING AIRPORT NETWORK</h3>'+AIRPORTS.map(a=>'<div><b>'+esc(a.name)+' · '+a.code+'</b><span>'+a.elevationM+' m · '+esc(a.terrain)+' · RWY '+a.runways.map(r=>r.id).join(", ")+'</span></div>').join("")+'</div>';
 root.appendChild(host);
 host.addEventListener("click",e=>{const b=e.target.closest("[data-sf-mission]");if(!b)return;const m=MISSIONS.find(x=>x.id===b.dataset.sfMission);if(!m)return;const modal=document.createElement("div");modal.className="sf-mission-brief-modal";modal.innerHTML='<section><small>MISSION BRIEFING / '+m.difficulty.toUpperCase()+'</small><h2>'+esc(m.title)+'</h2><p>'+esc(m.brief)+'</p><h3>OBJECTIVES</h3><ol>'+m.objectives.map(x=>'<li>'+esc(x)+'</li>').join("")+'</ol><p class="sf-brief-note">This scenario is a fictional game challenge. Some objectives require further mission-specific physics and scoring integration.</p><button data-close-brief>RETURN</button><button data-launch-brief>START TRAINING SORTIE</button></section>';document.body.appendChild(modal);modal.querySelector("[data-close-brief]").onclick=()=>modal.remove();modal.querySelector("[data-launch-brief]").onclick=()=>{localStorage.setItem("skyforge-active-mission",m.id);localStorage.setItem("skyforge-selected-airport",m.airport);selectedAirport=AIRPORTS.find(a=>a.id===m.airport)||AIRPORTS[0];modal.remove();window.__skyforgeStartFlight?.("routine")};});
}
function mountFlightPanel(){
 const side=$(".flight-sidebar");if(!side||side.querySelector(".sf-systems-panel"))return;
 const holder=document.createElement("div");holder.innerHTML=panelMarkup();const panel=holder.firstElementChild;side.append(panel);
 panel.querySelector("[data-sys-airport]").addEventListener("change",e=>{selectedAirport=AIRPORTS.find(a=>a.id===e.target.value)||AIRPORTS[0];localStorage.setItem("skyforge-selected-airport",selectedAirport.id)});
 panel.querySelector(".sf-systems-export").onclick=()=>exportReplay();
}
function startRecorder(){
 if(recorder)return;buffer=createReplayBuffer();
 recorder=setInterval(()=>{if(!$("#sim3d")){stopRecorder();return}recordFlightSample(buffer,getState(),performance.now());},500);
 const p=$(".sf-systems-panel");if(p)p.querySelector('[data-perf="rec"]').textContent="RECORDING";
}
function stopRecorder(){
 if(recorder){clearInterval(recorder);recorder=null}
 if(buffer.samples.length>2){
  const history=JSON.parse(localStorage.getItem("skyforge-replay-archive-v1")||"[]");
  history.unshift({createdAt:new Date().toISOString(),airport:selectedAirport.id,summary:summarizeReplay(buffer.samples),samples:buffer.samples});
  localStorage.setItem("skyforge-replay-archive-v1",JSON.stringify(history.slice(0,15)));
 }
}
function exportReplay(){
 const payload={format:"SKYFORGE-REPLAY-1",createdAt:new Date().toISOString(),airport:selectedAirport,summary:summarizeReplay(buffer.samples),samples:buffer.samples};
 const blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="skyforge-flight-replay.json";a.click();URL.revokeObjectURL(url);
}
function watchPerformance(){
 const now=performance.now();perf.frames++;
 if(now-perf.last>=2000){
  perf.fps=Math.round(perf.frames*1000/(now-perf.last));perf.frames=0;perf.last=now;
  const save=JSON.parse(localStorage.getItem("skyforge-save-v2")||"{}"),cap=save.settings?.graphics||"medium";
  const levels=["low","medium","high","ultra"],capIndex=Math.max(0,levels.indexOf(cap));
  if(perf.fps<25)perf.quality=levels[Math.max(0,levels.indexOf(perf.quality)-1)];
  else if(perf.fps>55)perf.quality=levels[Math.min(capIndex,levels.indexOf(perf.quality)+1)];
  if(levels.indexOf(perf.quality)>capIndex)perf.quality=cap;
  window.__skyforgeApplyGraphicsQuality?.(perf.quality);
  const p=$(".sf-systems-panel");if(p){p.querySelector('[data-perf="fps"]').textContent=String(perf.fps);p.querySelector('[data-perf="quality"]').textContent=perf.quality.toUpperCase()}
 }
 requestAnimationFrame(watchPerformance);
}
function refreshFlightPanel(){
 const p=$(".sf-systems-panel");if(!p)return;const f=getState(),nav=navigationSolution(f,selectedAirport);
 const put=(k,v)=>{const e=p.querySelector('[data-sys="'+k+'"]');if(e)e.textContent=v};
 put("airport",selectedAirport.name.toUpperCase());put("runway",nav.runway);put("alignment",nav.localizer);put("error",Math.round(nav.headingError)+"°");
 canvasRadar(p.querySelector("canvas"),f,nav);
 if($("#sim3d")&&!recorder)startRecorder();
 if(!$("#sim3d")&&recorder)stopRecorder();
}
function boot(){
 if(typeof document==="undefined")return;
 const root=$("#screenRoot");if(!root)return;
 const observer=new MutationObserver(()=>{addMissionHub();mountFlightPanel();refreshFlightPanel()});
 observer.observe(root,{childList:true,subtree:true});addMissionHub();mountFlightPanel();
 setInterval(refreshFlightPanel,250);watchPerformance();
}
if(typeof document!=="undefined"){if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot);else boot()}
