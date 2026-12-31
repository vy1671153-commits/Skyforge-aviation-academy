/* SKYFORGE deterministic training ATC. This is a fictional educational simulation,
   not a real ATC service or operational aviation communication system. */
export function createATCState(mode="routine"){
 return {mode,callSign:"SKYFORGE 01",runway:"09",stage:"startup-request",taxiClearance:false,takeoffClearance:false,landingClearance:false,airborne:false,mayday:false,emergencyAcknowledged:false,transcript:[]};
}
const norm=s=>String(s||"").toLowerCase().replace(/[’']/g,"'").replace(/[^a-z0-9 ]/g," ").replace(/\s+/g," ").trim();
const runwayReadback=s=>/runway\s*0?9|runway zero niner|runway niner/.test(s);
export function processATCMessage(state,message){
 const text=norm(message);
 if(!text)return {reply:"Say again. No readable transmission was received.",launch:false,accepted:false};
 const say=(reply,extra={})=>({reply,launch:false,accepted:true,...extra});
 if(text.includes("mayday")){
  state.mayday=true;state.emergencyAcknowledged=true;state.stage="emergency";
  return say("SKYFORGE 01, MAYDAY acknowledged. Emergency priority granted. State the nature of the emergency, your position and intentions. Emergency services are standing by in this training scenario.",{emergency:true});
 }
 if(state.stage==="emergency"){
  if((text.includes("landing")||text.includes("runway"))&&(text.includes("request")||text.includes("intend")||text.includes("emergency"))){
   state.stage="emergency-landing-readback";
   return say("SKYFORGE 01, emergency traffic. Runway 09, cleared to land. Read back the emergency landing clearance.");
  }
  return say("SKYFORGE 01, emergency priority maintained. Advise fuel remaining, aircraft status and landing intentions.");
 }
 if(state.stage==="emergency-landing-readback"){
  if(text.includes("cleared")&&text.includes("land")&&runwayReadback(text)){
   state.landingClearance=true;state.stage="emergency-landing-approved";
   return say("Readback correct. Emergency landing clearance confirmed runway 09. Continue the approach and report runway vacated.");
  }
  return say("Repeat the emergency landing readback: cleared to land runway 09.");
 }
 if(state.stage==="emergency-landing-approved")return say("SKYFORGE 01, emergency priority remains active. Continue to the runway and advise when stopped.");

 if(state.stage==="startup-request"){
  if(text.includes("request")&&/(start up|startup|engine start)/.test(text)){state.stage="startup-readback";return say("SKYFORGE 01, start-up approved. Report ready for taxi. Read back start-up approval.");}
  return say("SKYFORGE 01, say again. Request start-up clearance using your call sign.");
 }
 if(state.stage==="startup-readback"){
  if(/start ?up/.test(text)&&/(approved|roger|wilco)/.test(text)){state.stage="taxi-request";return say("Readback correct. Contact ground. State your request to taxi to runway 09.");}
  return say("Readback incorrect. Confirm that start-up is approved, SKYFORGE 01.");
 }
 if(state.stage==="taxi-request"){
  if(text.includes("taxi")&&(text.includes("request")||text.includes("ready"))&&runwayReadback(text)){state.stage="taxi-readback";return say("SKYFORGE 01, taxi to runway 09 via Alpha. Hold short of runway 09. Read back the taxi route and hold-short instruction.");}
  return say("SKYFORGE 01, request taxi to runway 09. Include your call sign and intended runway.");
 }
 if(state.stage==="taxi-readback"){
  if(text.includes("taxi")&&text.includes("hold short")&&runwayReadback(text)){state.taxiClearance=true;state.stage="takeoff-request";return say("Readback correct. Taxi clearance confirmed. Hold short runway 09 and contact Tower when ready for departure.",{launch:true});}
  return say("Negative readback. Repeat the taxi route to runway 09 and the hold-short instruction.");
 }
 if(state.stage==="takeoff-request"){
  if(/take ?off/.test(text)&&(text.includes("request")||text.includes("ready")||text.includes("departure"))&&state.taxiClearance){state.stage="takeoff-readback";return say("SKYFORGE 01, runway 09, cleared for take-off. Read back the runway and clearance.");}
  return say("SKYFORGE 01, hold short runway 09. When ready, request take-off clearance.");
 }
 if(state.stage==="takeoff-readback"){
  if(text.includes("cleared")&&/take ?off/.test(text)&&runwayReadback(text)){state.takeoffClearance=true;state.stage="departure";return say("Readback correct. Take-off clearance acknowledged. SKYFORGE 01, wind calm in this training scenario. Report airborne.");}
  return say("Incorrect readback. State 'cleared for take-off runway 09'.");
 }
 if(state.stage==="departure"){
  if(text.includes("airborne")){state.airborne=true;return say("SKYFORGE 01, roger. Continue as cleared. Contact Approach when ready to return.");}
  if((text.includes("landing")||text.includes("approach"))&&text.includes("request")){
   if(!state.airborne)return say("SKYFORGE 01, unable landing clearance. Report airborne first.");
   state.stage="landing-readback";return say("SKYFORGE 01, runway 09, cleared to land. Read back the landing clearance.");
  }
  return say("SKYFORGE 01, roger. Report airborne after departure, then request landing clearance when ready to return.");
 }
 if(state.stage==="landing-readback"){
  if(text.includes("cleared")&&text.includes("land")&&runwayReadback(text)){state.landingClearance=true;state.stage="landing-approved";return say("Readback correct. Landing clearance confirmed for runway 09. Maintain runway alignment.");}
  return say("Incorrect readback. State 'cleared to land runway 09'.");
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
 addTranscript("atc",text,root);speak(text);
}
function sendMessage(input,root){
 const value=input.value.trim();if(!value)return;
 addTranscript("pilot",value,root);input.value="";
 const result=processATCMessage(state,value);
 addTranscript("atc",result.reply,root);speak(result.reply);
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
  el.textContent="TAXI "+(state.taxiClearance?"CLEARED":"PENDING")+" · TAKE-OFF "+(state.takeoffClearance?"CLEARED":"PENDING")+" · LANDING "+(state.landingClearance?"CLEARED":"PENDING");
 });
}
function createRadioMarkup(compact=false){
 return '<section class="sf-atc-panel"><div class="sf-atc-head"><div><small>SKYFORGE / TRAINING RADIO</small><b>ATC COMMUNICATION</b></div><span class="sf-atc-live">● RADIO</span></div><div class="sf-atc-status" aria-live="polite"></div><div class="sf-atc-messages" role="log" aria-live="polite"></div><p class="sf-atc-hint">Transmit using your microphone or type your own radio message. No phrase-selection shortcuts.</p><form class="sf-atc-form"><input class="sf-atc-input" maxlength="240" autocomplete="off" placeholder="Type your radio transmission…" aria-label="Radio transmission"><button type="submit">TRANSMIT</button><button type="button" class="sf-atc-mic">MICROPHONE</button></form></section>';
}
function ensureRadioPanel(){
 const sidebar=document.querySelector(".flight-sidebar");if(!sidebar||sidebar.querySelector(".sf-atc-panel"))return;
 const holder=document.createElement("div");holder.innerHTML=createRadioMarkup();const panel=holder.firstElementChild;sidebar.prepend(panel);radioPanel=panel;makeComposer(panel);refreshStatus();
 if(state.transcript.length===0)initialMessage(panel,"SKYFORGE 01, Tower. Continue with departure communication. Request take-off clearance when ready.");
 for(const m of state.transcript)addTranscript(m.role,m.text,panel);
}
function showPreflight(){
 modal=document.createElement("div");modal.className="sf-atc-modal";modal.id="sfATCPreflight";
 modal.innerHTML='<div class="sf-atc-dialog"><div class="sf-atc-kicker">PRE-FLIGHT / MANDATORY RADIO CHECK</div><h2>CONTACT <em>ATC.</em></h2><p>Before the simulator opens, request engine start-up, acknowledge the approval, request taxi and correctly read back the hold-short instruction. Clearances are mandatory.</p><div class="sf-atc-messages" role="log" aria-live="polite"></div><p class="sf-atc-hint">First transmission: identify your call sign and request start-up clearance. You may type or use the microphone.</p><form class="sf-atc-form"><input class="sf-atc-input" maxlength="240" autocomplete="off" placeholder="Type your radio transmission…" aria-label="Radio transmission"><button type="submit">TRANSMIT</button><button type="button" class="sf-atc-mic">MICROPHONE</button></form><div class="sf-atc-foot">FICTIONAL TRAINING ATC · TEXT + SPOKEN AUDIO</div></div>';
 document.body.appendChild(modal);makeComposer(modal);initialMessage(modal,"SKYFORGE 01, Tezpur Training Tower. State your request.");
 modal.querySelector(".sf-atc-input")?.focus();
}
function beginSortie(mode,launch){
 state=createATCState(mode);window.__skyforgeATCState=state;sortieMode=mode;launchCallback=launch;radioPanel=null;
 showPreflight();
}
if(typeof window!=="undefined"){
 window.__skyforgeATCState=state;
 window.__skyforgeATCStartSortie=beginSortie;
 const observer=new MutationObserver(()=>{if(document.querySelector(".flight-sidebar"))ensureRadioPanel()});
 observer.observe(document.body,{childList:true,subtree:true});
}
