/* SKYFORGE live cockpit instruments. Values are read from the local game flight state. */
export function getCockpitMetrics(f={}){
 const speed=Math.max(0,Number(f.speed)||0),alt=Math.max(0,Number(f.alt)||0),heading=((Math.round(Number(f.heading)||0)%360)+360)%360;
 const vertical=Number(f.vertical)||0,fuel=Math.max(0,Math.min(100,Number(f.fuel??100))),rpm=Math.max(0,Math.min(10000,Number(f.throttle)||0)*10000);
 const atc=f.atc||{},warnings=[];
 if(fuel<20)warnings.push("FUEL LOW");
 if(f.stallWarning)warnings.push("STALL WARNING");
 if(f.hasTakenOff&&alt<100&&!f.gear)warnings.push("LANDING GEAR UP");
 if(f.hasTakenOff&&alt<60&&vertical< -7)warnings.push("HIGH DESCENT RATE");
 if(speed>850)warnings.push("OVERSPEED");
 if(!f.engine)warnings.push("ENGINE OFF");
 if(!f.hasTakenOff&&speed>150&&!atc.takeoffClearance)warnings.push("ATC TAKE-OFF CLEARANCE REQUIRED");
 if(f.hasTakenOff&&alt<80&&!atc.landingClearance)warnings.push("LANDING CLEARANCE PENDING");
 return {speed:Math.round(speed),altitude:Math.round(alt+(Number(f.airportElevationM)||0)),agl:Math.round(alt),heading,vertical:vertical.toFixed(1),fuel:Math.round(fuel),rpm:Math.round(rpm),mach:Number(f.mach??(speed/1225)).toFixed(2),gear:f.gear?"DOWN":"UP",flaps:Number(f.flaps)||0,engine:f.engine?"RUNNING":"OFF",warnings};
}
function horizon(canvas,pitch,roll){
 const ctx=canvas.getContext("2d");if(!ctx)return;
 const dpr=Math.min(window.devicePixelRatio||1,2),size=180;if(canvas.width!==size*dpr||canvas.height!==size*dpr){canvas.width=size*dpr;canvas.height=size*dpr}ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,size,size);
 const cx=90,cy=90,r=82;ctx.save();ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.clip();ctx.translate(cx,cy);ctx.rotate(-roll*Math.PI/180);ctx.translate(0,pitch*2.15);
 ctx.fillStyle="#287ba2";ctx.fillRect(-180,-180,360,180);ctx.fillStyle="#8b5d37";ctx.fillRect(-180,0,360,180);ctx.strokeStyle="#eaf7ff";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-180,0);ctx.lineTo(180,0);ctx.stroke();
 for(let deg=-30;deg<=30;deg+=10){if(!deg)continue;const y=deg*2.15;ctx.beginPath();ctx.moveTo(-18,y);ctx.lineTo(18,y);ctx.stroke();ctx.fillStyle="#fff";ctx.font="8px sans-serif";ctx.fillText(String(Math.abs(deg)),22,y+3);ctx.fillText(String(Math.abs(deg)),-32,y+3)}
 ctx.restore();ctx.strokeStyle="#e9f7ff";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(48,90);ctx.lineTo(75,90);ctx.lineTo(82,98);ctx.lineTo(98,98);ctx.lineTo(105,90);ctx.lineTo(132,90);ctx.stroke();ctx.beginPath();ctx.arc(90,90,3,0,Math.PI*2);ctx.fillStyle="#ffc16e";ctx.fill();
 ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.strokeStyle="#7de8f0";ctx.lineWidth=2;ctx.stroke();
}
function makePanel(){
 const panel=document.createElement("section");panel.className="sf-cockpit-panel";
 panel.innerHTML='<div class="sf-cockpit-head"><div><small>FLIGHT DECK / LIVE DATA</small><b>INTEGRATED COCKPIT</b></div><span>● ACTIVE</span></div><div class="sf-cockpit-main"><div class="sf-horizon-wrap"><canvas class="sf-horizon-canvas" aria-label="Artificial horizon instrument"></canvas><small>ATTITUDE INDICATOR</small></div><div class="sf-cockpit-readouts"><div><small>AIRSPEED</small><b data-cockpit="speed">0</b><i>KM/H</i></div><div><small>ALTITUDE MSL</small><b data-cockpit="altitude">350</b><i>M</i></div><div><small>HEADING</small><b data-cockpit="heading">090</b><i>DEG</i></div><div><small>VERTICAL SPEED</small><b data-cockpit="vertical">0.0</b><i>M/S</i></div><div><small>MACH</small><b data-cockpit="mach">0.00</b><i>RATIO</i></div><div><small>ENGINE RPM · SIM</small><b data-cockpit="rpm">0</b><i>RPM</i></div></div></div><div class="sf-cockpit-bars"><div><label>FUEL <b data-cockpit="fuel-label">100%</b></label><span><i data-cockpit-bar="fuel"></i></span></div><div><label>ENGINE <b data-cockpit="engine">RUNNING</b></label><span><i data-cockpit-bar="engine"></i></span></div></div><div class="sf-cockpit-status"><span>GEAR <b data-cockpit="gear">DOWN</b></span><span>FLAPS <b data-cockpit="flaps">1</b></span><span>ATC <b data-cockpit="atc">TAXI CLEARED</b></span></div><div class="sf-cockpit-warnings" data-cockpit="warnings" aria-live="polite">NO ACTIVE WARNINGS</div><div class="sf-cockpit-switches"><small>COCKPIT SYSTEMS</small><div><button data-cockpit-command="gear">GEAR</button><button data-cockpit-command="flaps">FLAPS</button><button data-cockpit-command="airbrake">AIRBRAKE</button><button data-cockpit-command="brakes">WHEEL BRAKES</button><button data-cockpit-command="engine">ENGINE</button><button data-cockpit-command="autopilot">AUTOPILOT</button></div></div>';
 panel.addEventListener("click",e=>{const b=e.target.closest("[data-cockpit-command]");if(!b)return;const target=document.querySelector('[data-system="'+b.dataset.cockpitCommand+'"]');if(target)target.click()});
 return panel;
}
function updatePanel(panel,now=performance.now()){
 if(!panel.isConnected)return;
 const last=Number(panel.dataset.lastPaint||0);if(now-last<33){requestAnimationFrame(t=>updatePanel(panel,t));return}panel.dataset.lastPaint=String(now);
 const f=window.__skyforgeGetFlightState?.();if(!f)return;
 const m=getCockpitMetrics(f),put=(name,value)=>{const el=panel.querySelector('[data-cockpit="'+name+'"]');if(el)el.textContent=value};
 for(const [key,value] of Object.entries(m))if(!["warnings"].includes(key))put(key,value);
 put("heading",String(m.heading).padStart(3,"0"));put("fuel-label",m.fuel+"%");
 const atc=f.atc||{};put("atc",atc.landingClearance?"LANDING CLEARED":atc.takeoffClearance?"TAKE-OFF CLEARED":atc.taxiClearance?"TAXI CLEARED":"PENDING");
 const warning=panel.querySelector('[data-cockpit="warnings"]');if(warning){warning.textContent=m.warnings.length?m.warnings.join(" · "):"NO ACTIVE WARNINGS";warning.classList.toggle("active",m.warnings.length>0)}
 const fuelBar=panel.querySelector('[data-cockpit-bar="fuel"]');if(fuelBar)fuelBar.style.width=m.fuel+"%";
 const engineBar=panel.querySelector('[data-cockpit-bar="engine"]');if(engineBar)engineBar.style.width=Math.min(100,m.rpm/100)+"%";
 const canvas=panel.querySelector("canvas");if(canvas)horizon(canvas,Number(f.pitch)||0,Number(f.roll)||0);
 const buttons=panel.querySelectorAll("[data-cockpit-command]");buttons.forEach(b=>{const key=b.dataset.cockpitCommand;b.classList.toggle("active",key==="gear"?!!f.gear:key==="engine"?!!f.engine:key==="autopilot"?!!f.autopilot:key==="airbrake"?!!f.airbrake:key==="brakes"?!!f.brake:false)});
 requestAnimationFrame(t=>updatePanel(panel,t));
}
function mount(){
 const sidebar=document.querySelector(".flight-sidebar");if(!sidebar||sidebar.querySelector(".sf-cockpit-panel"))return;
 const panel=makePanel(),atc=sidebar.querySelector(".sf-atc-panel");
 if(atc)atc.after(panel);else sidebar.prepend(panel);
 updatePanel(panel);
}
if(typeof document!=="undefined"){
 const observer=new MutationObserver(mount);observer.observe(document.documentElement,{childList:true,subtree:true});mount();
}
