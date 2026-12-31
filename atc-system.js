/* SKYFORGE deterministic training ATC. This is a fictional educational simulation,
   not a real ATC service or operational aviation communication system. */
const RUNWAY_BY_AIRPORT={tezu:"09",highland:"04",coast:"18",desert:"13",carrier:"09"};
const RADIO_CODES={tezu:{word:"ORBIT",squawk:"4271"},highland:{word:"SUMMIT",squawk:"3146"},coast:{word:"HORIZON",squawk:"5823"},desert:{word:"NOMAD",squawk:"6412"},carrier:{word:"ANCHOR",squawk:"7354"}};
export function createATCState(mode="routine",airportId="tezu"){
 const runway=RUNWAY_BY_AIRPORT[airportId]||"09",radio=RADIO_CODES[airportId]||RADIO_CODES.tezu;
 return {mode,airportId,callSign:"SKYFORGE 01",trainingCodeword:radio.word,squawkCode:radio.squawk,runway,controller:"GROUND",stage:"startup-request",taxiClearance:false,takeoffClearance:false,landingClearance:false,airborne:false,mayday:false,emergencyAcknowledged:false,transcript:[]};
}
const spokenRunway=runway=>({"04":"zero four","09":"zero niner","13":"one three","18":"one eight"}[runway]||runway);
const spokenSquawk=code=>String(code).split("").join(" ");
export function getATCExample(state){
 const callsign="SKYFORGE 01",runway=spokenRunway(state?.runway||"09"),squawk=spokenSquawk(state?.squawkCode||"4271");
 const examples={
  "startup-request":callsign+", request start-up clearance, codeword "+(state?.trainingCodeword||"ORBIT")+".",
  "startup-readback":callsign+", start-up approved, squawk "+squawk+".",
  "taxi-request":callsign+", request taxi to runway "+runway+".",
  "taxi-readback":callsign+", taxi via Alpha, hold short runway "+runway+".",
  "takeoff-request":callsign+", taxi complete, holding short runway "+runway+", ready for departure.",
  "takeoff-readback":callsign+", roger, cleared for take-off runway "+runway+".",
  "departure":callsign+", airborne, passing [altitude] feet.",
  "landing-readback":callsign+", roger, cleared to land runway "+runway+".",
  "landing-approved":callsign+", established on final runway "+runway+".",
  "emergency":callsign+", MAYDAY, engine failure, request immediate landing.",
  "emergency-landing-readback":callsign+", cleared to land runway "+runway+"."
 };
 return examples[state?.stage]||callsign+", say again.";
}
const norm=s=>String(s||"").toLowerCase().replace(/[’']/g,"'").replace(/[^a-z0-9 ]/g," ").replace(/\s+/g," ").trim();
const hasCallsign=(s,state)=>s.includes("skyforge 01")||s.includes("skyforge one")||s.includes("sky forge 01")||s.includes("skyforge zero one")||s.includes("sky forge zero one")||s.includes("skyforge oh one");
const squawkReadback=(s,code)=>{const words={"4271":"four two seven one","3146":"three one four six","5823":"five eight two three","6412":"six four one two","7354":"seven three five four"}[code]||"";return s.includes(code)||(words&&s.includes(words))};
const runwayReadback=(s,runway="09")=>{
 const words={"04":"zero four|oh four","09":"zero niner|zero nine|oh nine","13":"one three","18":"one eight"}[runway]||runway;
 return new RegExp("runway\\s*"+runway+"|runway (?:"+words+")","i").test(s);
};
export function processATCMessage(state,message){
 const text=norm(message);
 if(!text)return {reply:"Say again. No readable transmission was received.",launch:false,accepted:false};
 const say=(reply,extra={})=>({reply,launch:false,accepted:true,...extra});
 if(text.includes("mayday")&&hasCallsign(text,state)){
  state.mayday=true;state.emergencyAcknowledged=true;state.stage="emergency";state.controller="EMERGENCY";
  return say("SKYFORGE 01, MAYDAY acknowledged. Emergency priority granted. State the nature of the emergency, your position and intentions.",{emergency:true});
 }
 if(state.stage==="emergency"){
  if(hasCallsign(text,state)&&(text.includes("landing")||text.includes("runway"))&&(text.includes("request")||text.includes("intend")||text.includes("emergency"))){
   state.stage="emergency-landing-readback";state.controller="TOWER";
   return say("SKYFORGE 01, emergency traffic. Runway "+state.runway+", cleared to land. Read back the emergency landing clearance.");
  }
  return say("SKYFORGE 01, emergency priority maintained. Advise fuel remaining, aircraft status and landing intentions.");
 }
 if(state.stage==="emergency-landing-readback"){
  if(hasCallsign(text,state)&&text.includes("cleared")&&text.includes("land")&&runwayReadback(text,state.runway)){
   state.landingClearance=true;state.stage="emergency-landing-approved";
   return say("Readback correct. Emergency landing clearance confirmed runway "+state.runway+". Continue the approach.");
  }
  return say("Repeat the emergency landing readback: cleared to land runway "+state.runway+".");
 }
 if(state.stage==="emergency-landing-approved")return say("SKYFORGE 01, emergency priority remains active. Continue to the runway and advise when stopped.");

 if(state.stage==="startup-request"){
  if(hasCallsign(text,state)&&text.includes("request")&&/(start up|startup|engine start)/.test(text)&&text.includes(state.trainingCodeword.toLowerCase())){state.stage="startup-readback";return say("SKYFORGE 01, start-up approved. Squawk "+state.squawkCode+". Read back start-up approval and the four-digit squawk code.");}
  return say("SKYFORGE 01, identify with your call sign, request start-up clearance and include verification codeword "+state.trainingCodeword+".");
 }
 if(state.stage==="startup-readback"){
  if(hasCallsign(text,state)&&/start ?up/.test(text)&&/(approved|roger|wilco|affirm|affirmative)/.test(text)&&squawkReadback(text,state.squawkCode)){state.stage="taxi-request";state.controller="GROUND";return say("Readback correct. Squawk "+state.squawkCode+" set. Contact Ground and request taxi to runway "+state.runway+".");}
  return say("Readback incorrect. Include SKYFORGE 01, start-up approved and squawk "+state.squawkCode+".");
 }
 if(state.stage==="taxi-request"){
  if(hasCallsign(text,state)&&text.includes("taxi")&&(text.includes("request")||text.includes("ready"))&&runwayReadback(text,state.runway)){state.stage="taxi-readback";return say("SKYFORGE 01, taxi to runway "+state.runway+" via Alpha. Hold short of runway "+state.runway+". Read back the taxi route and hold-short instruction.");}
  return say("SKYFORGE 01, request taxi to runway "+state.runway+". Include your call sign and intended runway.");
 }
 if(state.stage==="taxi-readback"){
  if(hasCallsign(text,state)&&text.includes("taxi")&&text.includes("via alpha")&&text.includes("hold short")&&runwayReadback(text,state.runway)){state.taxiClearance=true;state.stage="takeoff-request";state.controller="TOWER";return say("Roger, readback correct. Taxi clearance confirmed. Taxi via Alpha, hold short runway "+state.runway+". Contact Tower when ready for departure.",{launch:true});}
  return say("Negative readback. Repeat the taxi route via Alpha, the runway "+state.runway+" and the hold-short instruction.");
 }
 if(state.stage==="takeoff-request"){
  if(hasCallsign(text,state)&&text.includes("taxi")&&(text.includes("complete")||text.includes("done"))&&text.includes("hold")&&runwayReadback(text,state.runway)){
   state.taxiComplete=true;return say("Roger, SKYFORGE 01. Taxi complete acknowledged. Hold short runway "+state.runway+". Contact Tower when ready and request take-off clearance.");
  }
  if(hasCallsign(text,state)&&(/take ?off/.test(text)||text.includes("ready for departure")||text.includes("request departure"))&&(text.includes("request")||text.includes("ready")||text.includes("departure"))&&state.taxiClearance){state.stage="takeoff-readback";return say("SKYFORGE 01, runway "+state.runway+", cleared for take-off. Read back the runway and clearance.");}
  return say("SKYFORGE 01, hold short runway "+state.runway+". When ready, request take-off clearance.");
 }
 if(state.stage==="takeoff-readback"){
  if(hasCallsign(text,state)&&text.includes("cleared")&&/take ?off/.test(text)&&runwayReadback(text,state.runway)){state.takeoffClearance=true;state.stage="departure";state.controller="APPROACH";return say("Roger, readback correct. Take-off clearance acknowledged. SKYFORGE 01, wind calm in this training scenario. Report airborne.");}
  return say("Incorrect readback. State 'cleared for take-off runway "+state.runway+"'.");
 }
 if(state.stage==="departure"){
  if(hasCallsign(text,state)&&text.includes("airborne")){state.airborne=true;return say("SKYFORGE 01, roger. Continue as cleared. Contact Approach when ready to return.");}
  if(hasCallsign(text,state)&&(text.includes("landing")||text.includes("approach")||text.includes("to land"))&&(text.includes("request")||text.includes("inbound"))){
   if(!state.airborne)return say("SKYFORGE 01, unable landing clearance. Report airborne first.");
   state.stage="landing-readback";state.controller="TOWER";return say("SKYFORGE 01, runway "+state.runway+", cleared to land. Read back the landing clearance.");
  }
  return say("SKYFORGE 01, roger. Report airborne after departure, then request landing clearance when ready to return.");
 }
 if(state.stage==="landing-readback"){
  if(hasCallsign(text,state)&&text.includes("cleared")&&text.includes("land")&&runwayReadback(text,state.runway)){state.landingClearance=true;state.stage="landing-approved";return say("Roger, readback correct. Landing clearance confirmed for runway "+state.runway+". Maintain runway alignment.");}
  return say("Incorrect readback. State 'cleared to land runway "+state.runway+"'.");
 }
 if(state.stage==="landing-approved")return say("SKYFORGE 01, landing clearance remains valid in this training scenario. Continue to monitor your approach.");
 return say("SKYFORGE 01, say again.");
}
const escapeHTML=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let state=createATCState(),launchCallback=null,sortieMode="routine",modal=null,radioPanel=null,recognition=null;
function speak(text){
 if(!("speechSynthesis" in window)||!("SpeechSynthesisUtterance" in window))return;
 window.speechSynthesis.cancel();const utterance=new SpeechSynthesisUtterance(text);utterance.lang="en-IN";utterance.rate=.94;
 const voices=window.speechSynthesis.getVoices();const voice=voices.find(v=>v.lang==="en-IN")||voices.find(v=>v.lang?.startsWith("en-"));if(voice)utterance.voice=voice;
 window.speechSynthesis.speak(utterance);
}
function addTranscript(role,text,root){
 const list=root?.querySelector(".sf-atc-messages");if(!list)return;
 const item=document.createElement("div");item.className="sf-atc-message "+role;item.innerHTML="<b>"+(role==="atc"?"ATC":"PILOT")+"</b><span>"+escapeHTML(text)+"</span>";list.appendChild(item);list.scrollTop=list.scrollHeight;
}
function initialMessage(root,text){
 state.transcript.push({role:"atc",text});addTranscript("atc",text,root);speak(text);
}
function sendMessage(input,root){
 const value=input.value.trim();if(!value)return;
 addTranscript("pilot",value,root);state.transcript.push({role:"pilot",text:value});input.value="";
 const result=processATCMessage(state,value);
 addTranscript("atc",result.reply,root);state.transcript.push({role:"atc",text:result.reply});speak(result.reply);
 if(result.launch){
  if(modal){modal.remove();modal=null}
  launchCallback?.(sortieMode);
  setTimeout(ensureRadioPanel,80);
 }
 refreshStatus();
}
function startRecognition(input,button){
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!SR){button.textContent="MIC UNAVAILABLE";button.disabled=true;return}
 try{
  recognition=new SR();recognition.lang="en-IN";recognition.interimResults=false;recognition.maxAlternatives=1;
  button.textContent="LISTENING…";button.disabled=true;
  recognition.onresult=e=>{input.value=e.results?.[0]?.[0]?.transcript||"";button.textContent="MICROPHONE";button.disabled=false;input.focus()};
  recognition.onerror=()=>{button.textContent="MICROPHONE";button.disabled=false};
  recognition.onend=()=>{button.textContent="MICROPHONE";button.disabled=false};
  recognition.start();
 }catch{button.textContent="MICROPHONE";button.disabled=false}
}
function makeComposer(root){
 const form=root.querySelector(".sf-atc-form"),input=root.querySelector(".sf-atc-input"),mic=root.querySelector(".sf-atc-mic");
 form?.addEventListener("submit",e=>{e.preventDefault();sendMessage(input,root)});
 mic?.addEventListener("click",()=>startRecognition(input,mic));
}
function refreshStatus(){
 document.querySelectorAll(".sf-atc-status").forEach(el=>{
  el.textContent=(state.controller||"ATC")+" · TAXI "+(state.taxiClearance?"CLEARED":"PENDING")+" · TAKE-OFF "+(state.takeoffClearance?"CLEARED":"PENDING")+" · LANDING "+(state.landingClearance?"CLEARED":"PENDING");
 });
 document.querySelectorAll(".sf-atc-coach").forEach(el=>{el.textContent="SUGGESTED TRANSMISSION  ·  "+getATCExample(state)});
}
function createRadioMarkup(compact=false){
 return '<section class="sf-atc-panel"><div class="sf-atc-head"><div><small>SKYFORGE / TRAINING RADIO</small><b>ATC COMMUNICATION</b></div><span class="sf-atc-live">● RADIO</span></div><div class="sf-atc-status" aria-live="polite"></div><div class="sf-atc-messages" role="log" aria-live="polite"></div><p class="sf-atc-hint">Transmit using your microphone or type your own radio message. The suggested transmission is a learning aid, not a button.</p><div class="sf-atc-coach" aria-live="polite"></div><form class="sf-atc-form"><input class="sf-atc-input" maxlength="240" autocomplete="off" placeholder="Type your radio transmission…" aria-label="Radio transmission"><button type="submit">TRANSMIT</button><button type="button" class="sf-atc-mic">MICROPHONE</button></form></section>';
}
function ensureRadioPanel(){
 const sidebar=document.querySelector(".flight-sidebar");if(!sidebar||sidebar.querySelector(".sf-atc-panel"))return;
 const holder=document.createElement("div");holder.innerHTML=createRadioMarkup();const panel=holder.firstElementChild;sidebar.prepend(panel);radioPanel=panel;makeComposer(panel);refreshStatus();
 if(state.transcript.length===0)initialMessage(panel,"SKYFORGE 01, Tower. Squawk "+state.squawkCode+" is assigned. Request take-off clearance when ready and read back the runway.");
 else for(const m of state.transcript)addTranscript(m.role,m.text,panel);
}
function showPreflight(){
 modal=document.createElement("div");modal.className="sf-atc-modal";modal.id="sfATCPreflight";
 modal.innerHTML='<div class="sf-atc-dialog"><div class="sf-atc-kicker">PRE-FLIGHT / MANDATORY RADIO CHECK</div><h2>CONTACT <em>ATC.</em></h2><p>Before the simulator opens, request engine start-up, acknowledge the approval, request taxi and correctly read back the hold-short instruction. Clearances are mandatory.</p><div class="sf-atc-messages" role="log" aria-live="polite"></div><p class="sf-atc-hint">First transmission: identify your call sign and request start-up clearance. You may type or use the microphone.</p><div class="sf-atc-coach" aria-live="polite"></div><form class="sf-atc-form"><input class="sf-atc-input" maxlength="240" autocomplete="off" placeholder="Type your radio transmission…" aria-label="Radio transmission"><button type="submit">TRANSMIT</button><button type="button" class="sf-atc-mic">MICROPHONE</button></form><div class="sf-atc-foot">FICTIONAL TRAINING ATC · TEXT + SPOKEN AUDIO</div></div>';
 document.body.appendChild(modal);makeComposer(modal);initialMessage(modal,"SKYFORGE 01, "+(state.airportId||"Tezpur")+" Training Tower. Verification codeword "+state.trainingCodeword+". State your call sign and request start-up clearance with that codeword.");
 refreshStatus();modal.querySelector(".sf-atc-input")?.focus();
}
function beginSortie(mode,launch){
 state=createATCState(mode,localStorage.getItem("skyforge-selected-airport")||"tezu");window.__skyforgeATCState=state;sortieMode=mode;launchCallback=launch;radioPanel=null;
 showPreflight();
}
if(typeof window!=="undefined"){
 window.__skyforgeATCState=state;
 window.__skyforgeATCStartSortie=beginSortie;
 const observer=new MutationObserver(()=>{if(document.querySelector(".flight-sidebar"))ensureRadioPanel()});
 observer.observe(document.body,{childList:true,subtree:true});
}
