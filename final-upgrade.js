/* SKYFORGE final usability layer — additive; original game systems remain intact. */
(()=>{
"use strict";
const $=s=>document.querySelector(s),prefKey="skyforge-device-mode-v1";
let device=localStorage.getItem(prefKey)||"",gearTimer=null;
function toast(m){const t=$("#toast");if(t){t.textContent=m;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2400)}}
function controlsMarkup(){const rows=[["W / ↑","Pitch up"],["S / ↓","Pitch down"],["A / ←","Roll left"],["D / →","Roll right"],["Q / E","Yaw left / right"],["SHIFT / CTRL","Throttle up / down"],["G","Landing gear"],["F","Flaps"],["B","Airbrake"],["X","Wheel brakes"],["I","Engine"],["C","Camera"],["P","Autopilot"],["ESC","Pause sortie"],["SPACE","Unlimited training rounds"],["R","Unlimited practice missile"]];return "<h3>FLIGHT KEYBOARD</h3>"+rows.map(x=>"<div class=\"sf-keyrow\"><span>"+x[1]+"</span><kbd>"+x[0]+"</kbd></div>").join("")+"<p style=\"font-size:8px;color:#829db1;line-height:1.5;margin:9px 0 0\">Laptop mode uses keys. Mobile/tablet mode uses the on-screen joystick and touch buttons.</p>"}
function installQuickActions(){const top=$(".top-stats");if(!top||$("#sfQuickActions"))return;const w=document.createElement("div");w.id="sfQuickActions";w.innerHTML="<button id=\"sfFeedbackOpen\">SUGGEST / FEEDBACK</button><button id=\"sfDeveloperOpen\">DEVELOPER</button>";top.appendChild(w);$("#sfFeedbackOpen").onclick=feedbackModal;$("#sfDeveloperOpen").onclick=developerGate}
function feedbackModal(){if($("#sfFeedbackModal"))return;const m=document.createElement("div");m.className="modal-backdrop";m.id="sfFeedbackModal";m.innerHTML="<div class=\"modal\"><div class=\"eyebrow\">SKYFORGE / COMMUNITY FEEDBACK</div><h2>YOUR <em>IDEA.</em></h2><p>Send a suggestion, bug report or correction to the SKYFORGE project issue tracker. Do not include passwords or private information.</p><label>TYPE</label><select id=\"sfFeedbackType\"><option>Suggestion</option><option>Bug report</option><option>Correction</option><option>Other feedback</option></select><label style=\"display:block;margin-top:12px\">TITLE</label><input id=\"sfFeedbackTitle\" maxlength=\"100\" placeholder=\"Short summary\" style=\"width:100%;padding:10px;background:#071522;color:white;border:1px solid #34536b\"><label style=\"display:block;margin-top:12px\">DETAILS</label><textarea id=\"sfFeedbackBody\" rows=\"5\" maxlength=\"4000\" placeholder=\"Describe your idea or the problem…\" style=\"width:100%;padding:10px;background:#071522;color:white;border:1px solid #34536b\"></textarea><div class=\"btn-row\"><button class=\"btn\" id=\"sfFeedbackSend\">OPEN SUBMISSION</button><button class=\"btn ghost\" id=\"sfFeedbackClose\">CANCEL</button></div><small>GitHub opens a pre-filled issue. You must press Submit new issue there. This is not an automatic email.</small></div>";document.body.appendChild(m);$("#sfFeedbackClose").onclick=()=>m.remove();$("#sfFeedbackSend").onclick=()=>{const title=$("#sfFeedbackTitle").value.trim(),body=$("#sfFeedbackBody").value.trim(),type=$("#sfFeedbackType").value;if(!title||!body){toast("Please enter a title and details.");return}const url="https://github.com/vy1671153-commits/Skyforge-aviation-academy/issues/new?title="+encodeURIComponent("["+type+"] "+title)+"&body="+encodeURIComponent(body);window.open(url,"_blank","noopener");m.remove()}}
async function developerGate(){
 if($("#sfDeveloperModal"))return;
 const m=document.createElement("div");m.className="modal-backdrop";m.id="sfDeveloperModal";
 m.innerHTML='<div class="modal"><div class="eyebrow">PROJECT MAINTENANCE</div><h2>DEVELOPER <em>ACCESS.</em></h2><p>Enter your private developer password to view registered SKYFORGE accounts. Account administration is verified by a Supabase Edge Function; the password is checked server-side and is not stored in this website.</p><label for="sfDeveloperPassword">DEVELOPER PASSWORD</label><input id="sfDeveloperPassword" type="password" autocomplete="current-password" style="width:100%;margin:8px 0 14px;padding:11px;background:#071522;color:white;border:1px solid #34536b" placeholder="Enter password" aria-label="Developer password"><div class="btn-row"><button class="btn" id="sfDeveloperLogin">UNLOCK PANEL</button><button class="btn ghost" id="sfCloseDev">CLOSE</button></div><p id="sfDeveloperStatus" role="status" aria-live="polite"></p><div id="sfDeveloperAccounts"></div></div>';
 document.body.appendChild(m);
 const status=m.querySelector("#sfDeveloperStatus"),listHost=m.querySelector("#sfDeveloperAccounts");
 let verifiedPassword="",nextPage=1;
 const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const loadPage=async(page=1)=>{
  status.textContent="Loading registered accounts…";
  try{
   const {adminCall}=await import("./developer-admin.js");
   const result=await adminCall(verifiedPassword,"listAccounts","",page);
   nextPage=result.nextPage||null;
   listHost.innerHTML='<h3 style="margin-top:18px">REGISTERED ACCOUNTS · '+result.users.length+' SHOWN</h3>'+(result.users.length?result.users.map(u=>'<article class="sf-panel" style="margin:9px 0"><b>'+esc(u.displayName||"Guest pilot")+'</b><p style="margin:5px 0">UID: <code>'+esc(u.uid)+'</code></p><small>CREATED: '+esc(u.createdAt||"Unknown")+' · LAST SIGN-IN: '+esc(u.lastSignInTime||"Never")+'</small><p><small>PROVIDER: '+esc((u.providers||[]).join(", ")||"Anonymous")+' · '+(u.disabled?"DISABLED":"ACTIVE")+'</small></p>'+(u.uid===result.callerUid?'<small>THIS IS THE CURRENT DEVELOPER SESSION</small>':'<button class="btn danger" data-delete-account="'+esc(u.uid)+'" type="button">DELETE ACCOUNT</button>')+'</article>').join(""):'<p>No registered SKYFORGE accounts found.</p>')+(nextPage?'<button class="btn ghost" id="sfNextAccounts" type="button">LOAD NEXT PAGE</button>':'');
   listHost.querySelectorAll("[data-delete-account]").forEach(b=>b.onclick=async()=>{
    const uid=b.dataset.deleteAccount;
    if(!confirm("Permanently delete this Supabase account and its SKYFORGE cloud records? This cannot be undone."))return;
    b.disabled=true;status.textContent="Deleting account…";
    try{const {adminCall}=await import("./developer-admin.js");await adminCall(verifiedPassword,"deleteAccount",uid);status.textContent="Account deleted.";await loadPage(null)}
    catch(error){status.textContent=error.message||"Account deletion failed.";b.disabled=false}
   });
   listHost.querySelector("#sfNextAccounts")?.addEventListener("click",()=>loadPage(nextPage));
   status.textContent="Developer access verified.";
  }catch(error){status.textContent=error.message||"Could not load accounts."}
 };
 m.querySelector("#sfCloseDev").onclick=()=>{verifiedPassword="";m.remove()};
 const unlock=async()=>{
  const value=m.querySelector("#sfDeveloperPassword").value;
  if(!value){status.textContent="Enter your password.";return}
  verifiedPassword=value;m.querySelector("#sfDeveloperLogin").disabled=true;
  try{await loadPage(null);if(!listHost.children.length)verifiedPassword=""}
  finally{m.querySelector("#sfDeveloperLogin").disabled=false;m.querySelector("#sfDeveloperPassword").value=""}
 };
 m.querySelector("#sfDeveloperLogin").onclick=unlock;
 m.querySelector("#sfDeveloperPassword").addEventListener("keydown",e=>{if(e.key==="Enter")unlock()});
}
function gearAnimation(){toast("Landing gear is moving through the 3D deployment sequence.")}
function addFlightControls(){const sim=$("#sim3d");if(!sim)return;const view=sim.closest(".sim-view");if(!view)return;if(!$("#sfGlobalOnline")){const online=document.createElement("div");online.id="sfGlobalOnline";online.style.cssText="position:absolute;right:10px;bottom:10px;z-index:8;padding:6px 9px;background:#061321eF;border:1px solid #5bdeeb;color:#bdebf1;font-size:9px;border-radius:4px";view.appendChild(online)}const online=$("#sfGlobalOnline");if(online)online.textContent="GLOBAL LOBBY · "+(window.__skyforgeGlobalOnlineCount??0)+" ONLINE";
 if(!$("#sfControlToggle")){const b=document.createElement("button");b.id="sfControlToggle";b.textContent="KEY GUIDE";document.body.appendChild(b);const p=document.createElement("aside");p.id="sfKeyPanel";p.hidden=true;p.innerHTML=controlsMarkup();document.body.appendChild(p);b.onclick=()=>{p.hidden=!p.hidden;b.textContent=p.hidden?"KEY GUIDE":"HIDE GUIDE"}}device=localStorage.getItem(prefKey)||device;if(!device)showDeviceGate(view);else applyDeviceMode()}
function showDeviceGate(view){if($("#sfDeviceGate"))return;const g=document.createElement("div");g.id="sfDeviceGate";g.innerHTML="<div class=\"sf-device-card\"><div class=\"eyebrow\">FIRST FLIGHT / CONTROL SETUP</div><h3>WHAT ARE YOU PLAYING ON?</h3><p>Choose your device so SKYFORGE can show the correct control tutorial before your sortie.</p><div class=\"sf-device-options\"><button data-device=\"laptop\">LAPTOP / COMPUTER<br><small>Keyboard controls</small></button><button data-device=\"touch\">MOBILE / TABLET<br><small>Touchscreen controls</small></button></div><p>Your choice is saved on this device.</p></div>";view.appendChild(g);g.querySelectorAll("[data-device]").forEach(b=>b.onclick=()=>{device=b.dataset.device;localStorage.setItem(prefKey,device);g.remove();applyDeviceMode();toast(device==="laptop"?"Laptop keyboard controls enabled.":"Touch controls enabled.")})}
function applyDeviceMode(){device=localStorage.getItem(prefKey)||device;document.body.classList.toggle("sf-keyboard-mode",device==="laptop");const p=$("#sfKeyPanel"),b=$("#sfControlToggle");if(p)p.hidden=device!=="laptop";if(b)b.hidden=device!=="laptop"}
function shortcuts(e){if(!$("#sim3d"))return;if(e.target&&/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;const k=e.key.toLowerCase(),map={g:"gear",f:"flaps",b:"airbrake",x:"brakes",i:"engine",c:"camera",p:"autopilot"};if(map[k]){e.preventDefault();const b=$("[data-system=\""+map[k]+"\"]");if(b){b.click();if(k==="g")gearAnimation()}}}
function observe(){const root=$("#screenRoot");if(!root)return;const ob=new MutationObserver(()=>{installQuickActions();if($("#sim3d"))addFlightControls();else{const p=$("#sfKeyPanel"),b=$("#sfControlToggle");if(p)p.hidden=true;if(b)b.hidden=true}});ob.observe(root,{childList:true,subtree:true});installQuickActions();document.addEventListener("keydown",shortcuts,true);document.addEventListener("click",e=>{if(e.target.closest("[data-system=\"gear\"]"))gearAnimation()},true)}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",observe);else observe();
setInterval(()=>{const x=$("#sfGlobalOnline");if(x)x.textContent="GLOBAL LOBBY · "+(window.__skyforgeGlobalOnlineCount??0)+" ONLINE"},2500);
})();