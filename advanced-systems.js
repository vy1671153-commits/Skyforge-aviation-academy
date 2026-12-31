/* SKYFORGE integrated flight-systems layer.
   Educational game systems only; not operational flight software. */
export const AIRPORTS = Object.freeze([
 {id:"tezu",name:"Tezpur Training Field",code:"VETZ",elevationM:73,worldX:0,worldZ:0,runways:[{id:"09/27",heading:90,lengthM:2745,widthM:45,surface:"asphalt"}],terrain:"Brahmaputra valley",ils:false},
 {id:"highland",name:"Highland Ridge Airfield",code:"SFHR",elevationM:1280,worldX:220,worldZ:260,runways:[{id:"04/22",heading:40,lengthM:1900,widthM:30,surface:"asphalt"}],terrain:"mountain basin",ils:false},
 {id:"coast",name:"Coastal Point Airport",code:"SFCP",elevationM:12,worldX:700,worldZ:50,runways:[{id:"18/36",heading:180,lengthM:3100,widthM:45,surface:"asphalt"}],terrain:"coastal plain",ils:true},
 {id:"desert",name:"Desert Range Base",code:"SFDR",elevationM:410,worldX:-500,worldZ:100,runways:[{id:"13/31",heading:130,lengthM:3600,widthM:60,surface:"concrete"}],terrain:"arid plateau",ils:true},
 {id:"carrier",name:"Aster Naval Training Deck",code:"SFNV",elevationM:0,worldX:150,worldZ:-650,runways:[{id:"09",heading:90,lengthM:290,widthM:28,surface:"carrier deck"}],terrain:"open water",ils:false}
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
 {id:"aerobatics",title:"Aerobatics Training",airport:"coast",brief:"Practise a coordinated 360° turn, manage altitude and bank angle, and recover to level flight before returning to the coastal field. This is a fictional game exercise.",objectives:["Complete a 360° coordinated turn","Keep bank within the training limit","Recover to level flight","Return to the coastal field"],difficulty:"Intermediate"},
 {id:"carrier",title:"Carrier Landing Challenge",airport:"carrier",brief:"Line up with a short fictional carrier deck, manage speed and sink rate, and make a centred touchdown.",objectives:["Establish the approach heading","Deploy landing gear","Keep descent rate controlled","Touch down within the deck zone"],difficulty:"Expert"}
]);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function navigationSolution(f={},airport=AIRPORTS[0]){
 const runway=airport.runways[0],heading=((Number(f.heading)||0)%360+360)%360;
 const delta=((runway.heading-heading+540)%360)-180;
 const offset=Number(f.lateralOffset)||0,x=Number(f.worldX)||0,z=Number(f.worldZ)||0;
 const dx=Number(airport.worldX||0)-x,dz=Number(airport.worldZ||0)-z;
 const rangeKm=Math.hypot(dx,dz)*.02;
 const bearingToRunway=rangeKm<.01?runway.heading:((Math.atan2(dx,dz)*180/Math.PI)+360)%360;
 const relativeBearing=((bearingToRunway-heading+540)%360)-180;
 const waypoint=f.missionWaypoint,wpdx=waypoint?Number(waypoint.x)-x:0,wpdz=waypoint?Number(waypoint.z)-z:0;
 const waypointRangeKm=waypoint?Math.hypot(wpdx,wpdz)*.02:null;
 const waypointBearing=waypoint?((Math.atan2(wpdx,wpdz)*180/Math.PI)+360)%360:null;
 const waypointRelativeBearing=waypoint?((waypointBearing-heading+540)%360)-180:null;
 return {airport:airport.name,runway:runway.id,runwayHeading:runway.heading,heading,headingError:delta,crossTrackM:offset,aglM:Math.max(0,Number(f.alt)||0),speedKmh:Math.max(0,Number(f.speed)||0),bearingToRunway,relativeBearing,rangeKm,waypointRangeKm,waypointRelativeBearing,localizer:Math.abs(delta)<3&&Math.abs(offset)<45?"CAPTURED":Math.abs(delta)<10?"ALIVE":"OFF COURSE"};
}
export function createReplayBuffer(limit=1800){return {limit,samples:[]};}
export function recordFlightSample(buffer,f={},timestamp=0){
 const n=v=>Number.isFinite(Number(v))?Number(v):0;
 const s={t:n(timestamp),speed:n(f.speed),altitude:n(f.alt),heading:n(f.heading),verticalSpeed:n(f.vertical),pitch:n(f.pitch),roll:n(f.roll),throttle:n(f.throttle),fuel:n(f.fuel),gear:!!f.gear,flaps:n(f.flaps),gForce:n(f.gForce??1),worldX:n(f.worldX),worldZ:n(f.worldZ),phase:String(f.phase||"GROUND")};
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
 const atc=f.atc||{},touch=f.touchdown||{};
 const headingError=Math.abs(((Number(touch.heading??f.heading)-90+540)%360)-180);
 const touchdown=!!f.landed&&touch.validRunway===true;
 const checks={
  emergency:[
   !!f.emergencyTriggered&&Number(touch.speed??f.speed)>0&&Number(touch.speed??f.speed)<=420,
   !!atc.mayday,
   !!touch.gear&&touch.validRunway!==false&&!!atc.landingClearance,
   touchdown
  ],
  mountain:[
   !!f.navigationReached,
   Number(f.maxAltitude??f.alt)>=250&&Number(f.maxAltitude??f.alt)<=3500&&!!f.terrainClearanceEstablished&&!f.terrainClearanceLost,
   Number(f.maxBank??Math.abs(f.roll||0))<=45,
   touchdown
  ],
  aerobatics:[
   !!f.turnCompleted,
   Number(f.maxBank??Math.abs(f.roll||0))<=65,
   !!f.pitchRecovered,
   touchdown
  ],
  carrier:[
   headingError<=8,
   !!touch.gear,
   Math.abs(Number(touch.vertical??f.vertical)||0)<=5,
   touchdown&&Number(touch.lateralOffset||0)<=14&&!!atc.landingClearance&&Number(touch.speed??f.speed)<=320
  ]
 }[missionId]||[];
 return {complete:checks.length>0&&checks.every(Boolean),completedObjectives:checks.filter(Boolean).length,totalObjectives:checks.length,objectives:checks.map((complete,index)=>({index,complete}))};
}

const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let buffer=createReplayBuffer(),recorder=null,perf={last:0,frames:0,fps:0,quality:"medium",samples:[]},selectedAirport=AIRPORTS.find(a=>a.id===(typeof localStorage!=="undefined"?localStorage.getItem("skyforge-selected-airport"):"tezu"))||AIRPORTS[0];
function getState(){return window.__skyforgeGetFlightState?.()||{}}
function canvasRadar(canvas,f,nav){
 const ctx=canvas.getContext("2d");if(!ctx)return;const w=canvas.width,h=canvas.height,cx=w/2,cy=h/2,r=Math.min(w,h)*.43;
 ctx.clearRect(0,0,w,h);ctx.fillStyle="#061522";ctx.fillRect(0,0,w,h);ctx.strokeStyle="#28516a";ctx.lineWidth=1;
 for(let n=1;n<=3;n++){ctx.beginPath();ctx.arc(cx,cy,r*n/3,0,Math.PI*2);ctx.stroke()}
 ctx.beginPath();ctx.moveTo(cx,cy-r);ctx.lineTo(cx,cy+r);ctx.moveTo(cx-r,cy);ctx.lineTo(cx+r,cy);ctx.stroke();
 ctx.save();ctx.translate(cx,cy);
 ctx.fillStyle="#5bdeeb";ctx.beginPath();ctx.moveTo(0,-11);ctx.lineTo(-7,8);ctx.lineTo(0,4);ctx.lineTo(7,8);ctx.closePath();ctx.fill();
 const bearing=(Number(nav.relativeBearing)||0)*Math.PI/180,range=clamp((Number(nav.rangeKm)||0)/8,0,1)*r;
 const tx=Math.sin(bearing)*range,ty=-Math.cos(bearing)*range;
 ctx.strokeStyle="#ffc16e";ctx.setLineDash([4,4]);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(tx,ty);ctx.stroke();ctx.setLineDash([]);
 ctx.fillStyle="#ffc16e";ctx.beginPath();ctx.arc(tx,ty,5,0,Math.PI*2);ctx.fill();ctx.restore();
 if(nav.waypointRangeKm!==null){const wb=(Number(nav.waypointRelativeBearing)||0)*Math.PI/180,wr=clamp((Number(nav.waypointRangeKm)||0)/8,0,1)*r;ctx.fillStyle="#79e2a2";ctx.beginPath();ctx.arc(Math.sin(wb)*wr,-Math.cos(wb)*wr,4,0,Math.PI*2);ctx.fill()}
 ctx.fillStyle="#9dc6d8";ctx.font="10px sans-serif";ctx.fillText("N",cx-3,13);ctx.fillText(nav.localizer+" · "+nav.rangeKm.toFixed(1)+" KM",cx-r,h-9);
}
function panelMarkup(){return '<section class="sf-systems-panel"><header><small>FLIGHT SYSTEMS / LIVE NAVIGATION</small><b>TACTICAL RADAR & NAV</b></header><canvas class="sf-radar" width="300" height="220" aria-label="Simplified training navigation radar"></canvas><div class="sf-nav-readouts"><span>DESTINATION <b data-sys="airport">TEZPUR</b></span><span>RUNWAY <b data-sys="runway">09/27</b></span><span>ALIGNMENT <b data-sys="alignment">OFF COURSE</b></span><span>HEADING ERROR <b data-sys="error">0°</b></span><span>RANGE <b data-sys="range">0.0 KM</b></span><span>WAYPOINT <b data-sys="waypoint">—</b></span></div><label class="sf-airport-select">DESTINATION AIRPORT <select data-sys-airport disabled aria-label="Selected sortie airport">'+AIRPORTS.map(a=>'<option value="'+a.id+'">'+esc(a.name)+' · '+a.code+'</option>').join("")+'</select></label><div class="sf-performance-strip"><span>FPS <b data-perf="fps">--</b></span><span>QUALITY <b data-perf="quality">AUTO</b></span><span>RECORDER <b data-perf="rec">READY</b></span></div><button type="button" class="sf-systems-export">EXPORT FLIGHT REPLAY</button></section>'}
function addMissionHub(){
 const root=$("#screenRoot");if(!root||!root.querySelector(".home-head")||root.querySelector("#sfAdvancedMissionHub")||$("#sim3d"))return;
 const host=document.createElement("section");host.id="sfAdvancedMissionHub";host.className="sf-advanced-hub";
 host.innerHTML='<header><small>SKYFORGE / EXPANDED TRAINING WING</small><h2>ADVANCED <em>FLIGHT PROGRAMMES</em></h2><p>Four additional scenario briefings, navigation tools, and flight-data review.</p></header><label class="sf-airport-select sf-home-airport">SELECT SORTIE AIRPORT <select data-sf-home-airport>'+AIRPORTS.map(a=>'<option value="'+a.id+'">'+esc(a.name)+' · '+a.code+'</option>').join("")+'</select></label><div class="sf-mission-system-grid">'+MISSIONS.map(m=>'<article><small>'+m.difficulty.toUpperCase()+'</small><h3>'+esc(m.title)+'</h3><p>'+esc(m.brief)+'</p><button type="button" data-sf-mission="'+m.id+'">OPEN BRIEFING</button></article>').join("")+'</div><div class="sf-airport-directory"><h3>TRAINING AIRPORT NETWORK</h3>'+AIRPORTS.map(a=>'<div><b>'+esc(a.name)+' · '+a.code+'</b><span>'+a.elevationM+' m · '+esc(a.terrain)+' · RWY '+a.runways.map(r=>r.id).join(", ")+'</span></div>').join("")+'</div><button type="button" data-sf-replay-archive class="sf-systems-export">OPEN FLIGHT REPLAY ARCHIVE</button><button type="button" data-sf-performance-centre class="sf-systems-export">OPEN FLIGHT PERFORMANCE CENTRE</button>';
 root.appendChild(host);const homeAirport=host.querySelector("[data-sf-home-airport]");homeAirport.value=selectedAirport.id;homeAirport.addEventListener("change",e=>{selectedAirport=AIRPORTS.find(a=>a.id===e.target.value)||AIRPORTS[0];localStorage.setItem("skyforge-selected-airport",selectedAirport.id)});
 host.addEventListener("click",e=>{if(e.target.closest("[data-sf-replay-archive]")){showReplayArchive();return}if(e.target.closest("[data-sf-performance-centre]")){showPerformanceCentre();return}const b=e.target.closest("[data-sf-mission]");if(!b)return;const m=MISSIONS.find(x=>x.id===b.dataset.sfMission);if(!m)return;const modal=document.createElement("div");modal.className="sf-mission-brief-modal";modal.innerHTML='<section><small>MISSION BRIEFING / '+m.difficulty.toUpperCase()+'</small><h2>'+esc(m.title)+'</h2><p>'+esc(m.brief)+'</p><h3>OBJECTIVES</h3><ol>'+m.objectives.map(x=>'<li>'+esc(x)+'</li>').join("")+'</ol><p class="sf-brief-note">This fictional scenario is evaluated using the simulator telemetry and training ATC state.</p><button data-close-brief>RETURN</button><button data-launch-brief>START TRAINING SORTIE</button></section>';document.body.appendChild(modal);modal.querySelector("[data-close-brief]").onclick=()=>modal.remove();modal.querySelector("[data-launch-brief]").onclick=()=>{localStorage.setItem("skyforge-active-mission",m.id);localStorage.setItem("skyforge-selected-airport",m.airport);selectedAirport=AIRPORTS.find(a=>a.id===m.airport)||AIRPORTS[0];modal.remove();if(window.__skyforgeATCStartSortie)window.__skyforgeATCStartSortie("routine",window.__skyforgeStartFlight);else window.__skyforgeStartFlight?.("routine")};});
}
function mountFlightPanel(){
 const side=$(".flight-sidebar");if(!side||side.querySelector(".sf-systems-panel"))return;
 const holder=document.createElement("div");holder.innerHTML=panelMarkup();const panel=holder.firstElementChild;side.append(panel);panel.querySelector("[data-sys-airport]").value=selectedAirport.id;
 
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
 put("airport",selectedAirport.name.toUpperCase());put("runway",nav.runway);put("alignment",nav.localizer);put("error",Math.round(nav.headingError)+"°");put("range",nav.rangeKm.toFixed(1)+" KM");put("waypoint",nav.waypointRangeKm===null?"—":nav.waypointRangeKm.toFixed(1)+" KM");
 canvasRadar(p.querySelector("canvas"),f,nav);
 if($("#sim3d")&&!recorder)startRecorder();
 if(!$("#sim3d")&&recorder)stopRecorder();
}
function showPerformanceCentre(){
 const history=JSON.parse(localStorage.getItem("skyforge-replay-archive-v1")||"[]");
 const summaries=history.map(x=>x.summary||summarizeReplay(x.samples||[]));
 const totalSeconds=summaries.reduce((n,x)=>n+(x.durationS||0),0);
 const maxSpeed=Math.max(0,...summaries.map(x=>x.maxSpeed||0)),maxAltitude=Math.max(0,...summaries.map(x=>x.maxAltitude||0));
 const averageG=summaries.length?summaries.reduce((n,x)=>n+(x.averageG||0),0)/summaries.length:0;
 const modal=document.createElement("div");modal.className="sf-mission-brief-modal";
 modal.innerHTML='<section><small>FLIGHT DATA / PERFORMANCE ANALYSIS</small><h2>FLIGHT PERFORMANCE CENTRE</h2><div class="sf-performance-centre-grid"><article><small>RECORDED SORTIES</small><b>'+history.length+'</b></article><article><small>TOTAL RECORDED TIME</small><b>'+Math.floor(totalSeconds/60)+' min</b></article><article><small>MAX RECORDED SPEED</small><b>'+Math.round(maxSpeed)+' km/h</b></article><article><small>MAX RECORDED ALTITUDE</small><b>'+Math.round(maxAltitude)+' m</b></article><article><small>MEAN RECORDED G</small><b>'+averageG.toFixed(2)+' G</b></article></div><p>These are summaries of SKYFORGE game telemetry, not certified aircraft performance measurements.</p><h3>RECENT SORTIES</h3><div class="sf-replay-list">'+(history.length?history.slice(0,8).map((x,i)=>'<div><b>'+new Date(x.createdAt).toLocaleString()+'</b><span>'+Math.round(x.summary?.maxSpeed||0)+' km/h · '+Math.round(x.summary?.maxAltitude||0)+' m · '+(x.summary?.sampleCount||0)+' samples</span></div>').join(""):'<p>No completed sorties have been recorded yet.</p>')+'</div><button id="sfPerformanceClose">CLOSE CENTRE</button></section>';
 document.body.appendChild(modal);modal.querySelector("#sfPerformanceClose").onclick=()=>modal.remove();
}
function showReplayArchive(){
 const list=JSON.parse(localStorage.getItem("skyforge-replay-archive-v1")||"[]");
 const modal=document.createElement("div");modal.className="sf-mission-brief-modal";
 modal.innerHTML='<section><small>FLIGHT DATA / BLACK BOX</small><h2>REPLAY ARCHIVE</h2><div class="sf-replay-list">'+(list.length?list.map((r,i)=>'<button data-replay="'+i+'">SORTIE '+(i+1)+' · '+new Date(r.createdAt).toLocaleString()+' · '+(r.summary?.sampleCount||0)+' samples</button>').join(""):'<p>No saved replays yet. Complete a sortie to create one.</p>')+'</div><canvas id="sfReplayChart" width="900" height="260" style="width:100%;height:auto;background:#061522;border:1px solid #28475c"></canvas><h3>FLIGHT TRACK / TOP-DOWN REPLAY</h3><canvas id="sfReplayTrack" width="640" height="300" style="width:100%;height:auto;background:#061522;border:1px solid #28475c"></canvas><div class="sf-replay-controls"><button id="sfReplayPlay">PLAY</button><input id="sfReplayTimeline" type="range" min="0" max="0" value="0"><button id="sfReplayExport">EXPORT SELECTED</button></div><p id="sfReplayReadout">Select a sortie to inspect its recorded telemetry.</p><button id="sfReplayClose">CLOSE ARCHIVE</button></section>';
 document.body.appendChild(modal);let selected=list[0]||null,index=0,timer=null;
 const stop=()=>{if(timer)clearInterval(timer);timer=null;modal.querySelector("#sfReplayPlay").textContent="PLAY"};
 const readout=()=>{if(!selected)return;const x=selected.samples[index]||{};modal.querySelector("#sfReplayReadout").textContent='T+'+((Number(x.t)-Number(selected.samples[0]?.t||0))/1000).toFixed(1)+' s · '+Math.round(x.speed||0)+' km/h · '+Math.round(x.altitude||0)+' m AGL · HDG '+Math.round(x.heading||0)+'° · G '+Number(x.gForce||1).toFixed(1)+' · GEAR '+(x.gear?'DOWN':'UP')+' · PITCH '+Number(x.pitch||0).toFixed(1)+'° · ROLL '+Number(x.roll||0).toFixed(1)+'° · THROTTLE '+Math.round((x.throttle||0)*100)+'% · FUEL '+Math.round(x.fuel||0)+'%'};
 const draw=()=>{const c=modal.querySelector("#sfReplayChart"),ctx=c.getContext("2d");ctx.clearRect(0,0,c.width,c.height);if(!selected)return;const p=selected.samples||[];if(!p.length)return;const maxAlt=Math.max(100,...p.map(x=>x.altitude||0)),maxSpeed=Math.max(100,...p.map(x=>x.speed||0));for(let y=35;y<250;y+=45){ctx.strokeStyle="#234258";ctx.beginPath();ctx.moveTo(45,y);ctx.lineTo(880,y);ctx.stroke()}const line=(key,color,max)=>{ctx.strokeStyle=color;ctx.lineWidth=2;ctx.beginPath();p.forEach((v,i)=>{const x=45+i/Math.max(1,p.length-1)*830,y=235-(Number(v[key])||0)/max*190;i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.stroke()};line("altitude","#5bdeeb",maxAlt);line("speed","#ffc16e",maxSpeed);const marker=45+index/Math.max(1,p.length-1)*830;ctx.strokeStyle="#fff";ctx.setLineDash([5,4]);ctx.beginPath();ctx.moveTo(marker,25);ctx.lineTo(marker,238);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle="#d8e9f5";ctx.font="13px Arial";ctx.fillText("ALTITUDE (CYAN) · AIRSPEED (AMBER)",48,18);drawTrack();modal.querySelector("#sfReplayTimeline").max=String(Math.max(0,p.length-1));modal.querySelector("#sfReplayTimeline").value=String(index);readout()};
 const drawTrack=()=>{
  const c=modal.querySelector("#sfReplayTrack"),ctx=c.getContext("2d");ctx.clearRect(0,0,c.width,c.height);if(!selected)return;
  const p=selected.samples||[],valid=p.filter(v=>Number.isFinite(Number(v.worldX))&&Number.isFinite(Number(v.worldZ)));
  if(valid.length<2){ctx.fillStyle="#a9c0d2";ctx.font="15px Arial";ctx.fillText("TRACK DATA NOT AVAILABLE FOR THIS OLDER REPLAY",24,42);return}
  const minX=Math.min(...valid.map(v=>v.worldX)),maxX=Math.max(...valid.map(v=>v.worldX)),minZ=Math.min(...valid.map(v=>v.worldZ)),maxZ=Math.max(...valid.map(v=>v.worldZ)),spanX=Math.max(10,maxX-minX),spanZ=Math.max(10,maxZ-minZ),scale=Math.min(560/spanX,235/spanZ),ox=(640-spanX*scale)/2-minX*scale,oy=(300-spanZ*scale)/2+maxZ*scale;
  const point=v=>({x:ox+v.worldX*scale,y:oy-v.worldZ*scale});
  ctx.strokeStyle="#27475d";ctx.lineWidth=1;for(let n=1;n<6;n++){ctx.beginPath();ctx.moveTo(25,n*45);ctx.lineTo(615,n*45);ctx.stroke()}
  ctx.strokeStyle="#5bdeeb";ctx.lineWidth=3;ctx.beginPath();valid.forEach((v,i)=>{const q=point(v);i?ctx.lineTo(q.x,q.y):ctx.moveTo(q.x,q.y)});ctx.stroke();
  const current=point(valid[Math.min(index,valid.length-1)]);ctx.fillStyle="#ffc16e";ctx.beginPath();ctx.arc(current.x,current.y,7,0,Math.PI*2);ctx.fill();
  ctx.fillStyle="#d8e9f5";ctx.font="12px Arial";ctx.fillText("START",18,18);ctx.fillText("AIRCRAFT POSITION",430,18);
 };
 const select=i=>{stop();selected=list[i];index=0;draw()};
 modal.querySelectorAll("[data-replay]").forEach(b=>b.onclick=()=>select(Number(b.dataset.replay)));
 modal.querySelector("#sfReplayTimeline").oninput=e=>{stop();index=Number(e.target.value);draw()};
 modal.querySelector("#sfReplayPlay").onclick=()=>{if(!selected)return;if(timer){stop();return}if(index>=selected.samples.length-1)index=0;modal.querySelector("#sfReplayPlay").textContent="PAUSE";timer=setInterval(()=>{index++;if(index>=selected.samples.length-1)stop();draw()},250)};
 modal.querySelector("#sfReplayExport").onclick=()=>{if(!selected)return;const blob=new Blob([JSON.stringify(selected,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="skyforge-replay-archive.json";a.click();URL.revokeObjectURL(url)};
 modal.querySelector("#sfReplayClose").onclick=()=>{stop();modal.remove()};
 if(selected)draw();
}
function boot(){
 if(typeof document==="undefined")return;
 const root=$("#screenRoot");if(!root)return;
 const observer=new MutationObserver(()=>{addMissionHub();mountFlightPanel();refreshFlightPanel()});
 observer.observe(root,{childList:true,subtree:true});addMissionHub();mountFlightPanel();
 setInterval(refreshFlightPanel,250);watchPerformance();
}
if(typeof document!=="undefined"){if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot);else boot()}
