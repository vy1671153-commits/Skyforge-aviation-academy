// Load the optional 3D engine defensively. If a CDN is unavailable or blocked,
// the core academy still starts and uses its non-WebGL fallback instead of a blank screen.
let THREE = null;
let OrbitControls = null;
let GLTFLoader = null;
const aircraftTemplatePromises = new Map();
try {
  THREE = await import("https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js");
} catch (error) {
  console.warn("SKYFORGE: Three.js CDN unavailable; starting without 3D graphics.", error);
}
if (THREE) {
  try {
    ({ OrbitControls } = await import("https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/controls/OrbitControls.js"));
  } catch (error) {
    console.warn("SKYFORGE: OrbitControls unavailable; 3D preview will use fixed camera.", error);
  }
}
if (THREE) {
  try { const mod=await import("https://esm.sh/three@0.160.0/examples/jsm/loaders/GLTFLoader.js?bundle"); GLTFLoader=mod.GLTFLoader; }
  catch(error){console.warn("SKYFORGE: model loader unavailable; using fallback aircraft.",error)}
}
import { stepAdvancedFlight, MAX_FLIGHT_ALTITUDE_M } from "./advanced-flight.js";
import { createFrameStepper } from "./frame-pacing.js";
import { updateLateralPosition, classifyLandingSafety, classifyImpact, scoreTrainingHit, groundBrakingRate, pitchCommand } from "./flight-systems.js";
import { assessMission, MISSIONS, AIRCRAFT_PROFILES, AIRPORTS, nextAdaptiveQuality } from "./advanced-systems.js";
import { multiplayerSpawn, isMultiplayerHit, applyMultiplayerDamage, multiplayerScoreAfterResult } from "./multiplayer-combat.js";

const $ = (s, root=document) => root.querySelector(s);
const $$ = (s, root=document) => [...root.querySelectorAll(s)];
const STORE = "skyforge-save-v2";
const LIVERY_STORE="skyforge-livery-v1";
const readLivery=()=>{try{return {...{paint:"default",marking:"none"},...JSON.parse(localStorage.getItem(LIVERY_STORE)||"{}")}}catch{return {paint:"default",marking:"none"}}};
const todayKey = () => new Date().toLocaleDateString("en-CA");
const defaultState = () => ({pilot:"CADET",credits:1200,xp:0,rank:"CADET",selected:0,owned:[0],completedLessons:[],qualified:false,completedFlights:0,lastReward:null,streak:0,settings:{graphics:"high",units:"metric"},bestScore:0,redeemedCodes:[]});
let state = loadState();
function loadState(){try{return {...defaultState(),...JSON.parse(localStorage.getItem(STORE)||"{}")}}catch{return defaultState()}}
function save(){localStorage.setItem(STORE,JSON.stringify(state));updateTop()}
function updateTop(){if($("#creditsTop"))$("#creditsTop").textContent=state.credits.toLocaleString("en-IN");if($("#pilotRank"))$("#pilotRank").textContent=state.rank}
function toast(message){const el=$("#toast");el.textContent=message;el.classList.add("show");clearTimeout(toast.t);toast.t=setTimeout(()=>el.classList.remove("show"),2600)}
function rankUp(){const ranks=[["CADET",0],["AVIATION STUDENT",100],["FLIGHT TRAINEE",350],["JUNIOR PILOT",800],["SENIOR PILOT",1600],["ACE CADET",3000]];let next=ranks[0][0];for(const [name,xp] of ranks)if(state.xp>=xp)next=name;state.rank=next}
function addReward(credits,xp=0){state.credits+=credits;state.xp+=xp;rankUp();save()}
function screen(markup, className="screen"){$("#screenRoot").className=className;$("#screenRoot").innerHTML=markup;window.scrollTo(0,0);updateTop()}
function button(label,action,cls="btn"){return '<button class="'+cls+'" data-action="'+action+'">'+label+'</button>'}
let sceneInstances=[];
function disposeScenes(){sceneInstances.forEach(x=>x());sceneInstances=[]}
function addCockpitInterior(jet){
 if(!jet||jet.getObjectByName("sfCockpitInterior"))return;
 const group=new THREE.Group();group.name="sfCockpitInterior";
 const dark=new THREE.MeshStandardMaterial({color:0x111d28,metalness:.42,roughness:.62});
 const edge=new THREE.MeshStandardMaterial({color:0x536575,metalness:.68,roughness:.34});
 const screen=new THREE.MeshStandardMaterial({color:0x102c39,emissive:0x164f63,emissiveIntensity:.85,roughness:.32});
 const glow=new THREE.MeshBasicMaterial({color:0x63e4ee,toneMapped:false});
 const add=(geo,mat,x,y,z,rx=0,ry=0,rz=0)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.castShadow=true;m.receiveShadow=true;group.add(m);return m};
 // Ejection seat, headrest and cockpit side consoles.
 add(new THREE.BoxGeometry(.52,.78,.32),dark,0,-.02,-.72,-.12);
 add(new THREE.BoxGeometry(.3,.18,.25),edge,0,.43,-.78);
 for(const side of [-1,1]){
  add(new THREE.BoxGeometry(.12,.23,1.05),dark,side*.52,.03,.16);
  add(new THREE.BoxGeometry(.14,.08,.78),edge,side*.52,.18,.2);
  for(let n=0;n<4;n++)add(new THREE.CylinderGeometry(.035,.035,.025,12),glow,side*.52,.24,.48-n*.18,Math.PI/2,0,0);
 }
 // Main instrument coaming and three illuminated multifunction displays.
 add(new THREE.BoxGeometry(1.12,.22,.34),dark,0,.04,.78);
 add(new THREE.BoxGeometry(1.02,.06,.3),edge,0,.17,.78);
 for(let n=0;n<3;n++){
  const x=(n-1)*.32;
  add(new THREE.BoxGeometry(.27,.19,.035),screen,x,.29,.88);
  const line=add(new THREE.PlaneGeometry(.18,.012),glow,x,.31,.902);
  line.rotation.y=0;
  add(new THREE.PlaneGeometry(.12,.01),glow,x,.26,.902);
 }
 // HUD combiner glass and support.
 const hudGlass=new THREE.MeshPhysicalMaterial({color:0x75eaff,transparent:true,opacity:.24,metalness:.1,roughness:.12,side:THREE.DoubleSide});
 add(new THREE.BoxGeometry(.035,.3,.035),edge,0,.47,1.13);
 add(new THREE.PlaneGeometry(.52,.36),hudGlass,0,.65,1.15);
 add(new THREE.BoxGeometry(.64,.07,.06),dark,0,.44,1.1);
 // Textured multifunction displays replace the blank blue cockpit blocks.
  for(let n=0;n<3;n++){
   const display=document.createElement("canvas");display.width=256;display.height=160;const dc=display.getContext("2d");
   dc.fillStyle="#03111d";dc.fillRect(0,0,256,160);dc.strokeStyle="#1a5364";dc.lineWidth=1;
   for(let gx=12;gx<256;gx+=24){dc.beginPath();dc.moveTo(gx,8);dc.lineTo(gx,152);dc.stroke()}for(let gy=12;gy<160;gy+=24){dc.beginPath();dc.moveTo(8,gy);dc.lineTo(248,gy);dc.stroke()}
   dc.fillStyle="#6ce9f0";dc.font="bold 15px monospace";dc.fillText(n===0?"TACTICAL RADAR":n===1?"FLIGHT DISPLAY":"ENGINE STATUS",12,20);dc.strokeStyle="#67dce8";dc.lineWidth=2;
   if(n===0){dc.beginPath();dc.arc(128,91,52,0,Math.PI*2);dc.moveTo(76,91);dc.lineTo(180,91);dc.moveTo(128,39);dc.lineTo(128,143);dc.stroke();dc.beginPath();dc.moveTo(128,91);dc.lineTo(161,55);dc.stroke();dc.fillStyle="#ffcb70";dc.fillRect(154,61,5,5);dc.fillRect(94,104,5,5)}
   else if(n===1){dc.strokeRect(42,43,172,78);dc.beginPath();dc.moveTo(128,43);dc.lineTo(128,121);dc.moveTo(42,82);dc.lineTo(214,82);dc.stroke();dc.strokeStyle="#ffc16e";dc.beginPath();dc.moveTo(74,82);dc.lineTo(108,68);dc.lineTo(148,68);dc.lineTo(182,82);dc.stroke();dc.fillStyle="#d9faff";dc.font="12px monospace";dc.fillText("HDG 090  ALT 0350",47,143)}
   else{for(let k=0;k<3;k++){const yy=54+k*30;dc.fillStyle="#9ab6c8";dc.font="12px monospace";dc.fillText(["RPM","TEMP","FUEL"][k],14,yy);dc.fillStyle="#15374b";dc.fillRect(80,yy-10,150,12);dc.fillStyle=k===2?"#ffc16e":"#56dce8";dc.fillRect(80,yy-10,[126,98,145][k],12)}}
   const texture=new THREE.CanvasTexture(display);texture.colorSpace=THREE.SRGBColorSpace;const face=new THREE.Mesh(new THREE.PlaneGeometry(.245,.155),new THREE.MeshBasicMaterial({map:texture,toneMapped:false}));face.position.set((n-1)*.32,.29,.905);group.add(face);
  }
  // Curved canopy bow, side rails and throttle grip frame the pilot's view.
  const bowPath=new THREE.CatmullRomCurve3([new THREE.Vector3(-.48,.12,-.35),new THREE.Vector3(-.52,.34,.08),new THREE.Vector3(-.42,.56,.62),new THREE.Vector3(0,.62,1.02),new THREE.Vector3(.42,.56,.62),new THREE.Vector3(.52,.34,.08),new THREE.Vector3(.48,.12,-.35)]);
  group.add(new THREE.Mesh(new THREE.TubeGeometry(bowPath,36,.026,8,false),edge));
  for(const side of [-1,1]){const railPath=new THREE.CatmullRomCurve3([new THREE.Vector3(side*.5,.08,-.55),new THREE.Vector3(side*.54,.2,.05),new THREE.Vector3(side*.43,.42,.72),new THREE.Vector3(side*.3,.48,1.05)]);group.add(new THREE.Mesh(new THREE.TubeGeometry(railPath,18,.018,7,false),dark))}
  const throttle=new THREE.Mesh(new THREE.BoxGeometry(.075,.24,.12),edge);throttle.position.set(-.48,.3,.42);throttle.rotation.z=-.18;group.add(throttle);
  const grip=new THREE.Mesh(new THREE.SphereGeometry(.07,10,8),glow);grip.position.set(-.49,.43,.42);group.add(grip);
  jet.add(group);jet.userData.cockpitInterior=group;
}

function addEngineEffects(jet){
 if(!jet||jet.getObjectByName("sfEngineEffects"))return;
 const group=new THREE.Group();group.name="sfEngineEffects";const flames=[];
 for(const side of [-1,1]){
  const flame=new THREE.Mesh(new THREE.ConeGeometry(.14,.9,10),new THREE.MeshBasicMaterial({color:0xff8b3d,transparent:true,opacity:0,depthWrite:false,toneMapped:false}));
  flame.rotation.x=-Math.PI/2;flame.position.set(side*.48,-.02,-2.72);flame.visible=false;group.add(flame);flames.push(flame);
  const core=new THREE.Mesh(new THREE.ConeGeometry(.07,.55,8),new THREE.MeshBasicMaterial({color:0xd9f7ff,transparent:true,opacity:0,depthWrite:false,toneMapped:false}));
  core.rotation.x=-Math.PI/2;core.position.set(side*.48,-.02,-2.68);core.visible=false;group.add(core);flames.push(core);
 }
 jet.add(group);jet.userData.engineFlames=flames;
}
function updateEngineEffects(){
 if(!sim?.jet?.userData.engineFlames||!flight)return;const power=flight.engine?flight.throttle:0;
 for(let i=0;i<sim.jet.userData.engineFlames.length;i++){const flame=sim.jet.userData.engineFlames[i],core=i%2===1;flame.visible=power>.3;flame.material.opacity=flame.visible?(core ? 0.45 : 0.28+power*.65):0;flame.scale.setScalar(core ? 0.65+power*.55 : 0.55+power*1.15)}
}
function createAnimatedLandingGear(jet){
 if(!jet||jet.userData.animatedGear)return;
 const metal=new THREE.MeshStandardMaterial({color:0x9eabb5,metalness:.82,roughness:.3});
 const rubber=new THREE.MeshStandardMaterial({color:0x10151b,metalness:.05,roughness:.92});
 const hub=new THREE.MeshStandardMaterial({color:0x687987,metalness:.78,roughness:.34});
 const paint=new THREE.MeshStandardMaterial({color:0x687d8c,metalness:.62,roughness:.4});
 const units=[],gearRoot=new THREE.Group(),parentScale=Math.max(.001,Math.abs(jet.scale?.x||1));gearRoot.name="sfAnimatedGearAssembly";gearRoot.scale.setScalar(1/parentScale);jet.add(gearRoot);
 const addUnit=(name,x,z,side,radius,width)=>{
  const pivot=new THREE.Group();pivot.name="sfAnimatedGear_"+name;pivot.position.set(x,-.13,z);
  const strut=new THREE.Mesh(new THREE.CylinderGeometry(.035,.055,.52,12),metal);strut.position.y=-.25;pivot.add(strut);
  const brace=new THREE.Mesh(new THREE.CylinderGeometry(.018,.024,.31,8),hub);brace.position.set(side*.09,-.22,.015);brace.rotation.z=side*.28;pivot.add(brace);
  const wheel=new THREE.Group();wheel.position.set(side*.04,-.51,0);
  const tyre=new THREE.Mesh(new THREE.TorusGeometry(radius*.72,radius*.28,10,22),rubber);tyre.rotation.y=Math.PI/2;wheel.add(tyre);
  const rim=new THREE.Mesh(new THREE.CylinderGeometry(radius*.47,radius*.47,width,16),hub);rim.rotation.z=Math.PI/2;wheel.add(rim);
  const axle=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,width*1.45,10),metal);axle.rotation.z=Math.PI/2;wheel.add(axle);
  pivot.add(wheel);gearRoot.add(pivot);
  const doorPivot=new THREE.Group();doorPivot.name="sfGearDoor_"+name;doorPivot.position.set(x,-.105,z);
  const door=new THREE.Mesh(new THREE.BoxGeometry(name==="nose"?.34:.48,.035,name==="nose"?.82:.9),paint);door.position.x=side*(name==="nose"?.08:.16);doorPivot.add(door);gearRoot.add(doorPivot);
  units.push({pivot,doorPivot,side});
 };
 addUnit("left-main",-.78,-.55,-1,.19,.12);
 addUnit("right-main",.78,-.55,1,.19,.12);
 addUnit("nose",0,1.3,1,.145,.1);
 jet.userData.animatedGear=units;
}
function updateGearVisuals(j,f){
 if(!j||!f)return;const tr=f.gearTransition;let down=f.gear?1:0,doorPulse=0;
 if(tr){const t=THREE.MathUtils.clamp((performance.now()-tr.start)/3000,0,1),ease=t*t*(3-2*t);down=(tr.from?1:0)+((tr.to?1:0)-(tr.from?1:0))*ease;doorPulse=Math.sin(Math.PI*ease);if(t>=1)f.gearTransition=null}
 if(j.userData.animatedGear){for(const unit of j.userData.animatedGear){unit.pivot.rotation.x=(1-down)*1.42;unit.doorPivot.rotation.z=unit.side*doorPulse*1.05}}
 if(j.userData.gearNodes){for(const part of j.userData.gearNodes)part.visible=false}
}
function makeJet(color=0x9eafbd,variantOverride=state.selected){
 const g=new THREE.Group(),mat=new THREE.MeshStandardMaterial({color,metalness:.58,roughness:.38}),dark=new THREE.MeshStandardMaterial({color:0x172c40,metalness:.62,roughness:.38}),glass=new THREE.MeshPhysicalMaterial({color:0x397f9a,metalness:.35,roughness:.12,transparent:true,opacity:.28,clearcoat:1,clearcoatRoughness:.08});
 const variant=Math.max(0,Math.min(7,Number(variantOverride)||0));
 const add=(geo,m,p,r)=>{const o=new THREE.Mesh(geo,m);if(m===mat)o.userData.paintable=true;o.position.set(...p);if(r)o.rotation.set(...r);o.castShadow=true;o.receiveShadow=true;g.add(o);return o};
 // Aerodynamic F-15-inspired fallback: pointed nose, blended fuselage, swept wings and twin tails.
 const fuselageProfiles=[
  [[0,-3.7],[.07,-3.35],[.16,-2.55],[.28,-1.45],[.38,-.15],[.36,1.15],[.29,2.35],[.24,3.05],[.25,3.4]],
  [[0,-3.5],[.1,-3.2],[.25,-2.55],[.39,-1.5],[.48,-.2],[.42,1.3],[.3,2.4],[.26,3.1],[.29,3.45]],
  [[0,-3.85],[.06,-3.5],[.17,-2.7],[.29,-1.4],[.39,.05],[.33,1.4],[.25,2.55],[.22,3.15],[.24,3.5]],
  [[0,-3.55],[.09,-3.25],[.2,-2.55],[.34,-1.45],[.47,-.2],[.43,1.25],[.34,2.45],[.28,3.15],[.3,3.48]],
  [[0,-4.05],[.08,-3.7],[.19,-2.85],[.31,-1.5],[.4,-.1],[.39,1.25],[.34,2.45],[.3,3.2],[.31,3.55]],
  [[0,-3.75],[.12,-3.45],[.27,-2.7],[.43,-1.45],[.55,-.1],[.5,1.2],[.4,2.4],[.34,3.1],[.35,3.45]],
  [[0,-3.4],[.08,-3.1],[.19,-2.4],[.32,-1.3],[.43,-.05],[.4,1.2],[.31,2.25],[.26,2.95],[.28,3.3]],
  [[0,-4.1],[.12,-3.75],[.29,-2.9],[.48,-1.55],[.61,-.15],[.56,1.2],[.45,2.45],[.38,3.2],[.4,3.6]]
 ];
 const bodyProfile=fuselageProfiles[variant].map(([radius,station])=>new THREE.Vector2(radius,station));
 const body=add(new THREE.LatheGeometry(bodyProfile,28),mat,[0,0,0],[-Math.PI/2,0,0]);
 // Swept wings with a thin airfoil profile.
 for(const side of [-1,1]){
  const wingGeo=new THREE.BufferGeometry();
  const planforms=[
   [.9,3.15,.25,2.45,-1.65,-1.15],
   [1.35,3.2,-.35,2.7,-2.1,-1.05],
   [.8,3.7,-.25,2.95,-2.35,-1.25],
   [.9,4.15,-.45,3.05,-2.45,-1.15],
   [.7,3.85,-.75,3.3,-2.8,-1.35],
   [1.25,4.55,.05,3.55,-2.25,-1.0],
   [.95,3.75,-.8,3.05,-2.55,-1.3],
   [1.05,4.8,-.1,4.05,-2.75,-1.4]
  ][variant];
  const a=[side*.36,.02,planforms[0]],b=[side*planforms[1],.02,planforms[2]],c=[side*planforms[3],.02,planforms[4]],d=[side*.48,.02,planforms[5]];
  const top=[...a,...b,...c,...a,...c,...d],bottom=[a[0],-.11,a[2],b[0],-.11,b[2],c[0],-.11,c[2],a[0],-.11,a[2],c[0],-.11,c[2],d[0],-.11,d[2]];
  wingGeo.setAttribute("position",new THREE.Float32BufferAttribute([...top,...bottom],3));wingGeo.computeVertexNormals();
  const wing=new THREE.Mesh(wingGeo,new THREE.MeshStandardMaterial({color,metalness:.55,roughness:.4,side:THREE.DoubleSide}));wing.userData.paintable=true;wing.castShadow=true;wing.receiveShadow=true;g.add(wing);
  // Horizontal tailplanes and twin canted vertical stabilisers.
  const tailGeo=new THREE.BufferGeometry();tailGeo.setAttribute("position",new THREE.Float32BufferAttribute([side*.3,.02,-2.15,side*1.65,.02,-2.65,side*1.35,.02,-3.12,side*.28,.02,-2.85],3));tailGeo.computeVertexNormals();const tail=new THREE.Mesh(tailGeo,new THREE.MeshStandardMaterial({color,metalness:.5,roughness:.42,side:THREE.DoubleSide}));tail.userData.paintable=true;g.add(tail);
  const singleTail=[0,2,6].includes(variant),finSide=singleTail?0:side;
  if(!singleTail||side===1){
   const finGeo=new THREE.BufferGeometry(),finHeight=[.92,1.18,.95,1.25,1.42,1.08,.92,1.55][variant],finSweep=[1.05,1.22,1.08,1.25,1.42,1.1,.98,1.5][variant];
   finGeo.setAttribute("position",new THREE.Float32BufferAttribute([finSide*.65,.12,-2.15,finSide*finSweep,.18,-2.85,finSide*finSweep*.9,finHeight,-3.05,finSide*.72,finHeight*.88,-2.35],3));finGeo.computeVertexNormals();
   const fin=new THREE.Mesh(finGeo,new THREE.MeshStandardMaterial({color,metalness:.5,roughness:.4,side:THREE.DoubleSide}));fin.userData.paintable=true;fin.castShadow=true;g.add(fin);
  }
  // Trainer and naval variants use one central engine; other airframes use twin nacelles.
  if(![0,6].includes(variant)||side===1){
   const engineX=[0,1,2,3,4,5,6,7].includes(variant)&&[0,6].includes(variant)?0:side*[.43,.46,.52,.49,.58,.55,.44,.62][variant];
   const intakeRadius=variant===7?.29:variant===5?.27:.25;
   const intake=add(new THREE.CylinderGeometry(intakeRadius,intakeRadius+.06,.18,20),dark,[engineX,-.03,.05],[Math.PI/2,0,0]);intake.scale.set(1,1,.8);
   add(new THREE.CylinderGeometry(intakeRadius-.05,intakeRadius,1.05,20),mat,[engineX,-.02,-2.55],[Math.PI/2,0,0]);
   add(new THREE.CylinderGeometry(intakeRadius-.045,intakeRadius-.045,.12,20),dark,[engineX,-.02,-3.12],[Math.PI/2,0,0]);
   add(new THREE.TorusGeometry(intakeRadius-.045,.035,8,24),mat,[engineX,-.02,-3.2],[0,0,0]);
  }
  // Pylons and compact wingtip navigation lights.
  add(new THREE.BoxGeometry(.13,.18,.75),dark,[side*1.75,-.1,-.15]);
  add(new THREE.SphereGeometry(.075,10,8),new THREE.MeshBasicMaterial({color:side<0?0xff4545:0x42e5a4,toneMapped:false}),[side*3.78,.03,-.35]);
 }
 // Raised two-piece canopy and nose sensor.
 const canopy=add(new THREE.SphereGeometry(1,20,14),glass,[0,.32,[1.2,1.05,1.35,1.05,.85,1.12,1.28,.9][variant]]);canopy.scale.set([.31,.37,.3,.34,.33,.42,.34,.48][variant],[.25,.3,.25,.28,.3,.31,.27,.34][variant],[.78,.9,.72,.86,1.05,.94,.82,1.12][variant]);
 add(new THREE.SphereGeometry(.09,12,8),dark,[0,.04,3.35]);
 // Three-point retractable gear with articulated pivots, wheels and doors.
 createAnimatedLandingGear(g);g.userData.fallbackAircraft=true;addCockpitInterior(g);addEngineEffects(g);
 // Distinct procedural silhouettes for the eight fictional SKYFORGE airframes.
 const wingSpan=[1.18,1.02,.94,1.0,1.12,1.28,1.05,1.38][variant];
 g.scale.set(wingSpan,1,[.96,1,1.04,1,.98,1.08,1.02,1.12][variant]);
 const detailMat=new THREE.MeshStandardMaterial({color:0x26394a,metalness:.62,roughness:.42});
 const addDetail=(geo,x,y,z,rx=0,ry=0,rz=0)=>{const m=new THREE.Mesh(geo,detailMat);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.castShadow=true;g.add(m);return m};
 if([1,2,5,6].includes(variant)){
  for(const side of [-1,1]){
   const canardGeo=new THREE.BufferGeometry();
   const span=variant===6?1.05:.82,forward=variant===5?2.05:1.82;
   canardGeo.setAttribute("position",new THREE.Float32BufferAttribute([side*.28,.08,forward,side*span,.04,forward-.22,side*(span*.82),.04,forward-.82,side*.3,.08,forward-.5],3));canardGeo.computeVertexNormals();
   const canard=new THREE.Mesh(canardGeo,new THREE.MeshStandardMaterial({color,metalness:.55,roughness:.4,side:THREE.DoubleSide}));canard.userData.paintable=true;g.add(canard);
  }
 }
 if(variant===1){for(const side of [-1,1])addDetail(new THREE.BoxGeometry(.82,.055,.34),side*.62,.02,1.72,0,side*.12,0)}
 if(variant===2){for(const side of [-1,1])addDetail(new THREE.BoxGeometry(.18,.16,.92),side*1.15,-.02,-.55,0,0,side*.08)}
 if(variant===4){for(const side of [-1,1])addDetail(new THREE.BoxGeometry(.12,.72,.48),side*.82,.38,-2.72,0,0,side*.18)}
 if(variant===5){for(const side of [-1,1]){addDetail(new THREE.CylinderGeometry(.12,.15,.92,12),side*2.25,-.08,-.2,Math.PI/2,0,0);addDetail(new THREE.BoxGeometry(.24,.16,.55),side*2.65,-.08,-.35)}}
 if(variant===6){for(const side of [-1,1])addDetail(new THREE.ConeGeometry(.12,.72,10),side*3.2,.02,-.45,Math.PI/2,0,0)}
 if(variant===7){for(const side of [-1,1]){addDetail(new THREE.BoxGeometry(.18,.38,.65),side*.72,.32,-.15);addDetail(new THREE.CylinderGeometry(.16,.2,.7,12),side*.58,-.02,-2.8,Math.PI/2,0,0)}}
 g.userData.aircraftVariant=variant;
 return g;
}
// CC0 GLB fighter assets: Innerscene F-15 Eagle, Mint Modern Fighter Jet and Mint Stealth Fighter Jet.
const getAircraftModelUrls=(index=state.selected)=>{
 const f15="https://www.innerscene.com/api/library/f-15-eagle-fighter-jet-e1d11142/download";
 const modern="https://mint.gg/free-3d-models/download/modern-fighter-jet.glb";
 const stealth="https://mint.gg/free-3d-models/download/stealth-fighter-jet.glb";
 const recon="https://mint.gg/free-3d-models/download/high-altitude-reconnaissance-jet.glb";
 const tevy="https://tevy.dev/models/stealth-fighter/v1/"+(state.settings.graphics==="low"?"lod2":state.settings.graphics==="ultra"||state.settings.graphics==="high"?"lod0":"lod1")+".glb";
 if(index===3)return [f15,modern,tevy,stealth];
 if(index===5)return [recon,modern,f15,stealth];
 if(index>=6)return [stealth,tevy,modern,f15];
 return [modern,f15,stealth,tevy];
};
function loadRealAircraft(sim,baseColor=0x9eafbd,aircraftIndex=state.selected,onReplace=null){
 if(!sim||!GLTFLoader)return;
 const urls=getAircraftModelUrls(aircraftIndex),cacheKey=urls[0];
 if(!aircraftTemplatePromises.has(cacheKey)){
  const loader=new GLTFLoader();
  aircraftTemplatePromises.set(cacheKey,(async()=>{for(const url of urls){try{const asset=await loader.loadAsync(url);return {scene:asset.scene,url}}catch(error){console.warn("SKYFORGE: external fighter model unavailable; trying next CC0 GLB.",url,error)}}return null})());
 }
 const request=aircraftTemplatePromises.get(cacheKey);
 sim.aircraftLoadToken=(sim.aircraftLoadToken||0)+1;const token=sim.aircraftLoadToken;
 request.then(asset=>{
  if(!asset||token!==sim.aircraftLoadToken||!sim.scene||!sim.jet||!sim.renderer?.domElement?.isConnected)return;
  const template=asset.scene,visual=template.clone(true),bounds=new THREE.Box3().setFromObject(template),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3()),scale=5.8/(Math.max(size.x,size.z)||1);
  visual.scale.setScalar(scale);visual.position.set(-center.x*scale,-bounds.min.y*scale,-center.z*scale);
  const gearNodes=[];visual.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;if(o.material){o.material.metalness=Math.min(.75,o.material.metalness??.35);o.material.roughness=Math.max(.28,o.material.roughness??.5)}}if(/gear|wheel|tyre|tire/i.test(o.name))gearNodes.push(o)});
  const old=sim.jet,root=new THREE.Group();root.name="SKYFORGE imported fighter · "+aircraftIndex;root.position.copy(old.position);root.rotation.copy(old.rotation);root.add(visual);root.userData.gearNodes=gearNodes;root.userData.isRealAircraft=true;root.userData.modelSource=asset.url;
  createAnimatedLandingGear(root);addCockpitInterior(root);addEngineEffects(root);
  sim.scene.remove(old);sim.scene.add(root);sim.jet=root;
  applyLivery(root,readLivery(),baseColor);onReplace?.(old,root);
 });
}
function addAirportEnvironment(scene,night=false,airportId="tezu"){
 const group=new THREE.Group();group.name="sfAirportDetails";
 const mat=(color,roughness=.85)=>new THREE.MeshStandardMaterial({color,roughness});
 const add=(geo,material,x,y,z,rx=0)=>{const m=new THREE.Mesh(geo,material);m.position.set(x,y,z);m.rotation.x=rx;m.castShadow=true;m.receiveShadow=true;group.add(m);return m};
 add(new THREE.PlaneGeometry(23,190),mat(0x4b5052),0,-.49,-24,-Math.PI/2);
 add(new THREE.PlaneGeometry(16,180),mat(0x252d36),0,-.475,-24,-Math.PI/2);
 for(const x of [-6.15,6.15])add(new THREE.PlaneGeometry(.16,170),mat(0xe8e7d8,.55),x,-.455,-24,-Math.PI/2);
 for(let i=0;i<8;i++)for(const side of [-1,1])add(new THREE.PlaneGeometry(.65,5),mat(0xf3f4ed,.55),side*2.1,-.45,52-i*1.1,-Math.PI/2);
 add(new THREE.PlaneGeometry(9,70),mat(0x353e45),-15,-.48,17,-Math.PI/2);
 add(new THREE.PlaneGeometry(34,22),mat(0x3c454a),-19,-.47,-8,-Math.PI/2);
 for(let i=0;i<12;i++)add(new THREE.PlaneGeometry(.18,1.8),mat(0xf2cf72,.5),-15,-.44,48-i*8,-Math.PI/2);
 for(let i=0;i<(airportId==="carrier"?0:3);i++){const x=19+i*12,z=-35-i*13;add(new THREE.BoxGeometry(13,6,10),mat(i===1?0x596b79:0x465766),x,2.5,z);add(new THREE.BoxGeometry(13.4,.35,10.4),mat(0x273746),x,5.7,z);for(let w=-1;w<=1;w++)add(new THREE.PlaneGeometry(2.2,2.1),new THREE.MeshStandardMaterial({color:0x76b9c8,emissive:0x102d3a}),x+w*3.8,2.8,z+5.02)}
 add(new THREE.BoxGeometry(5,17,5),mat(0x657887),-35,8,-38);add(new THREE.BoxGeometry(8,2.3,8),mat(0x9cc3cf),-35,17.7,-38);add(new THREE.BoxGeometry(6,1,6),mat(0x293b4c),-35,19.4,-38);
 for(const x of [-8.2,8.2])for(let i=0;i<32;i++){const z=58-i*5.2;add(new THREE.CylinderGeometry(.035,.055,.5,8),mat(0x667b88),x,-.2,z);add(new THREE.SphereGeometry(.105,8,8),new THREE.MeshBasicMaterial({color:night?0xffc46a:(i%2?0x5de4ef:0xf3f5df),toneMapped:false}),x,.08,z)}
 // Detailed apron stands, taxiway centreline and illuminated hold-short markings.
 const taxiPaint=new THREE.MeshBasicMaterial({color:0xe5c77d,toneMapped:false});
 for(let i=0;i<15;i++){add(new THREE.PlaneGeometry(.14,2.4),taxiPaint,-15,-.435,48-i*5.8,-Math.PI/2)}
 for(let bay=0;bay<3;bay++){const x=18+bay*12,z=-21-bay*13;add(new THREE.PlaneGeometry(8,.16),taxiPaint,x,-.438,z,-Math.PI/2);for(const side of [-1,1])add(new THREE.PlaneGeometry(.14,7),taxiPaint,x+side*4,-.438,z-3.5,-Math.PI/2)}
 // Hangar doors, structural ribs, roof vents and apron floodlights.
 for(let h=0;h<(airportId==="carrier"?0:3);h++){const x=19+h*12,z=-35-h*13;const doorMat=new THREE.MeshStandardMaterial({color:0x182b3b,metalness:.35,roughness:.62});add(new THREE.PlaneGeometry(10,4.5),doorMat,x,2.45,z+5.08);for(let rib=-4;rib<=4;rib+=2)add(new THREE.BoxGeometry(.08,4.2,.12),mat(0x78909d,.55),x+rib,2.45,z+5.16);add(new THREE.BoxGeometry(2.2,.5,1.2),mat(0x70838e,.5),x-3.6,6.15,z-1.2);add(new THREE.BoxGeometry(2.2,.5,1.2),mat(0x70838e,.5),x+3.6,6.15,z-1.2);const flood=new THREE.SpotLight(0xffdba1,2.1,38,Math.PI/5,.5,1.5);flood.position.set(x,6.3,z+4.8);flood.target.position.set(x,0,z-10);group.add(flood,flood.target)}
 // ATC tower glazing and rooftop beacon.
 add(new THREE.BoxGeometry(5.4,3.4,5.4),new THREE.MeshStandardMaterial({color:0x6fa8bb,metalness:.25,roughness:.18,transparent:true,opacity:.78}),-35,17.4,-38);
 const beacon=new THREE.Mesh(new THREE.SphereGeometry(.18,10,8),new THREE.MeshBasicMaterial({color:0xff4242,toneMapped:false}));add(new THREE.SphereGeometry(.18,10,8),new THREE.MeshBasicMaterial({color:0xff4242,toneMapped:false}),-35,20.15,-38);
 const beaconLight=new THREE.PointLight(0xff4242,1.4,16);beaconLight.position.set(-35,20.2,-38);group.add(beaconLight);
 // Windsock and mast make wind direction visible from the flight deck.
 add(new THREE.CylinderGeometry(.045,.07,6,8),mat(0x8796a0,.45),-26,2.5,-14);
 const sock=new THREE.Mesh(new THREE.ConeGeometry(.38,2.4,10,1,true),new THREE.MeshStandardMaterial({color:0xe5e8e6,roughness:.7,side:THREE.DoubleSide}));sock.rotation.z=-Math.PI/2;sock.position.set(-27.1,5,-14);group.add(sock);
 const sockBand=new THREE.Mesh(new THREE.CylinderGeometry(.27,.27,.32,10),mat(0xe45c45,.7));sockBand.rotation.z=-Math.PI/2;sockBand.position.set(-26.2,5,-14);group.add(sockBand);
 // Airport-specific structures distinguish the five training locations.
 if(airportId==="highland"){
  const rock=mat(0x4d5b61),snow=mat(0xd8e3e5,.65);
  for(let n=0;n<7;n++){const x=-72+n*24,height=24+(n*17%28);add(new THREE.ConeGeometry(13,height,7),rock,x,height/2-0.4,-118-(n%3)*18);add(new THREE.ConeGeometry(5,6,7),snow,x,height-2,-118-(n%3)*18)}
  add(new THREE.BoxGeometry(22,7,14),mat(0x68747a),-25,3,-42);add(new THREE.BoxGeometry(22.5,.5,14.5),mat(0x35434c),-25,6.6,-42);
  add(new THREE.CylinderGeometry(.15,.15,12,10),mat(0x9daab0),-48,6,-24);
 }else if(airportId==="coast"){
  add(new THREE.CylinderGeometry(2.2,2.8,18,12),mat(0xe8e1d1),-58,9,-58);
  add(new THREE.CylinderGeometry(2.8,2.8,2.4,12),mat(0xc34e42),-58,17.2,-58);
  add(new THREE.CylinderGeometry(.5,.5,3,10),mat(0xffe6a0),-58,19.8,-58);
  const water=new THREE.Mesh(new THREE.PlaneGeometry(430,430),new THREE.MeshStandardMaterial({color:0x164d70,roughness:.35,metalness:.12}));water.rotation.x=-Math.PI/2;water.position.set(0,-.46,-125);group.add(water);
  const beach=add(new THREE.PlaneGeometry(120,35),mat(0xbca77d),0,-.455,-130,-Math.PI/2);beach.rotation.z=.08;
  add(new THREE.BoxGeometry(18,5,12),mat(0x9caeb5),-28,2,-42);
 }else if(airportId==="desert"){
  const sand=mat(0xb8955d),shade=mat(0x6f5638);
  for(let n=0;n<6;n++){const dune=add(new THREE.SphereGeometry(1,18,10),sand,-95+n*34,-.2,-105+(n%2)*36);dune.scale.set(28,5+(n%3)*2,17)}
  for(let n=0;n<4;n++){add(new THREE.BoxGeometry(16,7,13),shade,26+n*16,3,-40);add(new THREE.BoxGeometry(17,1,14),mat(0xd2b77c),26+n*16,6.8,-40)}
  add(new THREE.CylinderGeometry(4,4,.65,20),mat(0x7c8b8e),-42,13,-28,Math.PI/2);
  for(let n=0;n<12;n++){const panel=add(new THREE.BoxGeometry(1.8,.08,1),mat(0x1b3345,.4),-42+n*1.8,13,-28);panel.rotation.z=.28}
 }else if(airportId==="carrier"){
  const deck=mat(0x263944,.72),safety=mat(0xe8bd4f,.55),island=mat(0x71818a,.62);
  add(new THREE.BoxGeometry(8,16,9),island,20,8,-34);add(new THREE.BoxGeometry(10,2,11),mat(0x243846),20,16.8,-34);
  add(new THREE.BoxGeometry(5,2,4),mat(0x9db3bd,.35),20,18,-34);
  for(let n=0;n<5;n++){const cable=add(new THREE.BoxGeometry(27,.055,.11),safety,0,-.405,-47+n*3);cable.rotation.y=0}
  for(const side of [-1,1]){add(new THREE.BoxGeometry(.35,.9,22),safety,side*15,-.1,-30);for(let n=0;n<16;n++){const light=add(new THREE.SphereGeometry(.16,8,8),new THREE.MeshBasicMaterial({color:side<0?0xff4444:0x54dce8,toneMapped:false}),side*15,.25,-51+n*2.8);}}
  add(new THREE.BoxGeometry(7,1.5,4),deck,-13,.4,-52);
 }else{
  add(new THREE.BoxGeometry(20,5,13),mat(0x687d8b),-20,2,-48);
  const river=new THREE.Mesh(new THREE.PlaneGeometry(420,70),new THREE.MeshStandardMaterial({color:0x285b78,roughness:.35,metalness:.08}));river.rotation.x=-Math.PI/2;river.position.set(0,-.465,115);group.add(river);
  add(new THREE.BoxGeometry(8,2,3),mat(0xb6c1c4),-36,1,-34);
 }
 // Airfield service vehicle and safety barriers add scale to the apron.
 const vehicleMat=mat(0xc6a54d,.55);add(new THREE.BoxGeometry(2.8,1.15,1.4),vehicleMat,-20,.2,7);for(const wx of [-21,-19])for(const wz of [6.5,7.5])add(new THREE.CylinderGeometry(.22,.22,.12,10),mat(0x1a2229),wx,.02,wz,Math.PI/2);
 for(let n=0;n<8;n++){const barrier=add(new THREE.BoxGeometry(.18,.65,.18),mat(0xf1e6d0,.6),-10+n*2,-.1,25);barrier.rotation.z=.04}
 scene.add(group);return group;
}
function addNaturalAirportBackdrop(scene,night=false,quality="medium",airportId="tezu"){
 const group=new THREE.Group();group.name="sfNaturalBackdrop";
 // A continuous, gently rolling terrain mesh replaces the flat empty horizon.
 const verts=[],cols=[],indices=[],low=quality==="low",high=quality==="high"||quality==="ultra",nx=low?52:high?144:96,nz=low?58:high?160:112;
 for(let iz=0;iz<=nz;iz++)for(let ix=0;ix<=nx;ix++){
  const x=-150+ix*(300/nx),z=-220+iz*(360/nz);
  const edge=Math.max(0,Math.min(1,(Math.abs(x)-8)/34)),side=edge*edge*(3-2*edge),broad=Math.sin(x*.027+z*.013)*.5+Math.cos(z*.021-x*.019)*.5,detail=Math.sin(x*.083+z*.057)*.5+Math.cos(z*.071-x*.049)*.5,ridge=Math.pow(Math.max(0,Math.sin(Math.abs(x)*.047+z*.014)),1.35);
   let relief=5+broad*4+detail*2.5+ridge*8;if(airportId==="highland")relief=24+broad*17+detail*8+ridge*42+Math.pow(Math.max(0,Math.sin(z*.035+x*.022)),2)*22;else if(airportId==="desert")relief=5+broad*7+detail*3+ridge*12;else if(airportId==="coast")relief=1.8+broad*2+detail*.8+ridge*2;else if(airportId==="carrier")relief=.25+broad*.18;
   const h=-.49+side*relief;verts.push(x,h,z);const shade=Math.max(0,Math.min(1,(h+.49)/(airportId==="highland"?115:airportId==="desert"?28:airportId==="coast"?8:20))),texture=broad*.035+(detail+1)*.035;
   if(airportId==="highland"){const snow=shade>.72?.13:0;cols.push(.25+shade*.25+texture+snow,.29+shade*.27+texture+snow,.31+shade*.3+texture+snow)}else if(airportId==="desert")cols.push(.43+shade*.2+texture,.32+shade*.15+texture*.7,.19+shade*.08+texture*.4);else if(airportId==="coast")cols.push(.27+shade*.18+texture,.36+shade*.2+texture,.24+shade*.1+texture*.5);else if(airportId==="carrier")cols.push(.035+shade*.02,.13+shade*.04,.22+shade*.06);else cols.push(.19+shade*.13+texture,.25+shade*.14+texture,.16+shade*.08+texture*.35);
   if(ix<nx&&iz<nz){const a=iz*(nx+1)+ix,b=a+1,c=a+(nx+1),d=c+1;indices.push(a,c,b,b,c,d)}
  }
  const terrainGeo=new THREE.BufferGeometry();terrainGeo.setAttribute("position",new THREE.Float32BufferAttribute(verts,3));terrainGeo.setAttribute("color",new THREE.Float32BufferAttribute(cols,3));terrainGeo.setIndex(indices);terrainGeo.computeVertexNormals();
 const terrain=new THREE.Mesh(terrainGeo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,side:THREE.DoubleSide}));terrain.receiveShadow=true;group.add(terrain);
 // Layered foliage and tree trunks soften the airport perimeter.
 const bark=new THREE.MeshStandardMaterial({color:0x493a2b,roughness:1}),leafMats=[0x294a37,0x355c40,0x456b49].map(color=>new THREE.MeshStandardMaterial({color,roughness:1}));
 const treeCount=airportId==="carrier"?0:airportId==="desert"?(low?2:5):airportId==="coast"?(low?5:10):(low?18:high?46:32);
 for(let n=0;n<treeCount;n++){
  const side=n%2?1:-1,x=side*(25+(n*17%58)),z=48-(n*23%220),height=2.4+(n*13%24)/10;
  const tree=new THREE.Group();tree.position.set(x,-.42,z);
  const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.12,.2,height*.48,7),bark);trunk.position.y=height*.24;tree.add(trunk);
  for(let layer=0;layer<3;layer++){const crown=new THREE.Mesh(new THREE.SphereGeometry(1,9,7),leafMats[(n+layer)%3]);crown.position.set((layer-1)*.12,height*(.47+layer*.17),0);crown.scale.set(height*(.34-layer*.055),height*(.32-layer*.035),height*(.34-layer*.055));crown.castShadow=true;tree.add(crown)}
  group.add(tree);
 }
 // Soft volumetric-looking cloud sprites are generated locally; no extra downloads.
 if(typeof document!=="undefined"){
  const c=document.createElement("canvas");c.width=low?128:256;c.height=low?64:128;const ctx=c.getContext("2d");
  if(ctx){for(let n=0;n<(low?9:18);n++){const x=20+(n*47%(c.width-30)),y=12+(n*29%(c.height-18)),r=low?12+(n*7%18):18+(n*11%34),grad=ctx.createRadialGradient(x,y,2,x,y,r);grad.addColorStop(0,night?"rgba(105,130,164,.2)":"rgba(255,255,255,.68)");grad.addColorStop(1,"rgba(255,255,255,0)");ctx.fillStyle=grad;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()}
   const tex=new THREE.CanvasTexture(c);tex.needsUpdate=true;
   for(let n=0;n<(low?5:high?13:9);n++){const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false,opacity:night?.45:.78}));sprite.position.set(-110+(n*37%220),7+(n%3)*8+(n*7%4),-170+(n*31%220));sprite.scale.set((low?38:56)+(n*13%42),(low?15:22)+(n*5%14),1);group.add(sprite)}
  }
 }
 scene.add(group);return group;
}

function addRouteMission(scene){
 const markers=[];
 for(let i=0;i<3;i++){
  const gate=new THREE.Group();gate.name="sfRouteGate"+i;
  const ring=new THREE.Mesh(new THREE.TorusGeometry(6,.2,10,48),new THREE.MeshStandardMaterial({color:0x65e8f2,emissive:0x176c7c,emissiveIntensity:1.25,metalness:.2,roughness:.3}));
  ring.position.y=5;gate.add(ring);
  const beacon=new THREE.PointLight(0x5de4ef,1.8,24);beacon.position.y=5;gate.add(beacon);
  gate.position.z=-62-i*62;scene.add(gate);markers.push(gate);
 }
 const destination=new THREE.Group();destination.name="sfDestinationAirport";
 const asphalt=new THREE.Mesh(new THREE.PlaneGeometry(19,125),new THREE.MeshStandardMaterial({color:0x252e37,roughness:.95}));asphalt.rotation.x=-Math.PI/2;asphalt.position.y=-.48;destination.add(asphalt);
 const edgeMat=new THREE.MeshBasicMaterial({color:0xe9eee8});
 for(const x of [-8.8,8.8]){const edge=new THREE.Mesh(new THREE.PlaneGeometry(.18,120),edgeMat);edge.rotation.x=-Math.PI/2;edge.position.set(x,-.45,0);destination.add(edge)}
 for(let i=0;i<12;i++){const mark=new THREE.Mesh(new THREE.PlaneGeometry(.4,5),edgeMat);mark.rotation.x=-Math.PI/2;mark.position.set(0,-.44,52-i*10);destination.add(mark)}
 for(const x of [-10.5,10.5])for(let i=0;i<22;i++){const light=new THREE.Mesh(new THREE.SphereGeometry(.15,8,8),new THREE.MeshBasicMaterial({color:0x5de4ef,toneMapped:false}));light.position.set(x,.05,58-i*5.3);destination.add(light)}
 const terminal=new THREE.Mesh(new THREE.BoxGeometry(18,6,9),new THREE.MeshStandardMaterial({color:0x657987,roughness:.75}));terminal.position.set(23,2.5,-42);destination.add(terminal);
 const tower=new THREE.Mesh(new THREE.BoxGeometry(4,15,4),new THREE.MeshStandardMaterial({color:0x8199a6,roughness:.65}));tower.position.set(-23,7,-46);destination.add(tower);
 destination.position.set(0,0,-250);scene.add(destination);
 return {markers,destination,passed:0};
}
function applyLivery(jet,livery={},baseColor=0x9eafbd){
 if(!jet)return;const colors={default:baseColor,arctic:0xe5edf1,midnight:0x233a63,crimson:0x9b3546,emerald:0x367b68};
 jet.traverse(o=>{if(o.userData?.paintable&&o.material?.color)o.material.color.setHex(colors[livery.paint]??baseColor)});
 const old=jet.getObjectByName("sfWingMarks");if(old)jet.remove(old);
 if(livery.marking&&livery.marking!=="none"){const accents={cyan:0x5bdeeb,orange:0xffa64d,white:0xeaf3fb};const group=new THREE.Group();group.name="sfWingMarks";const material=new THREE.MeshBasicMaterial({color:accents[livery.marking]||accents.cyan,side:THREE.DoubleSide});for(const side of [-1,1]){const mark=new THREE.Mesh(new THREE.PlaneGeometry(1.15,.28),material);mark.rotation.x=-Math.PI/2;mark.position.set(side*2.25,.045,.9);group.add(mark)}jet.add(group)}
}
function createGroundTexture(airportId,night=false,quality="medium"){
 const c=document.createElement("canvas"),size=quality==="low"?512:1024;c.width=size;c.height=size;const x=c.getContext("2d",{willReadFrequently:true}),im=x.createImageData(size,size),d=im.data;
 const p=({tezu:[82,91,65],highland:[91,96,91],coast:[91,113,91],desert:[151,119,75],carrier:[22,62,83]})[airportId]||[82,91,65];
 for(let y=0;y<size;y++)for(let z=0;z<size;z++){const u=z/size,v=y/size,b=Math.sin(u*31+Math.sin(v*13)*2.2)*.5+Math.cos(v*27-u*9)*.25,m=Math.sin(u*137+v*83)*.5+Math.cos(v*119-u*67)*.35,f=Math.sin(z*1.71+y*.93)*.5+Math.cos(y*2.11-z*1.37)*.5,q=Math.sin(u*13+v*8)*Math.cos(v*17-u*6),n=b*17+m*10+f*5+q*11,i=(y*size+z)*4;d[i]=Math.max(0,Math.min(255,p[0]+n));d[i+1]=Math.max(0,Math.min(255,p[1]+n*.82));d[i+2]=Math.max(0,Math.min(255,p[2]+n*.58));d[i+3]=255}
 x.putImageData(im,0,0);let seed=airportId.length*991+37;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};for(let n=0;n<(quality==="low"?18000:42000);n++){const a=.035+rnd()*.08;x.fillStyle=airportId==="desert"?"rgba(54,39,22,"+a+")":airportId==="highland"?"rgba(225,232,230,"+a+")":"rgba(12,28,17,"+a+")";x.fillRect(rnd()*size,rnd()*size,.3+rnd()*1.5,.3+rnd()*1.5)}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=THREE.RepeatWrapping;t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t;
}
function createScene(host,opts={}){
 if(!host)return;
 try{const scene=new THREE.Scene();scene.background=new THREE.Color(opts.night?0x030914:opts.sky?0x83b7d2:0x79a9c4);scene.fog=new THREE.Fog(opts.night?0x030914:0x8eb8ce,170,560);
 const camera=new THREE.PerspectiveCamera(55,1,.1,500);camera.position.set(opts.follow?0:8,opts.follow?4:6,opts.follow?10:11);
 const quality=opts.low?"low":(state.settings.graphics||"medium");const renderer=new THREE.WebGLRenderer({antialias:quality!=="low",alpha:false,powerPreference:"high-performance"});renderer.setPixelRatio(Math.min(devicePixelRatio||1,({low:.85,medium:1,high:1.5,ultra:1.8}[quality]||1)));renderer.shadowMap.enabled=quality!=="low";window.__skyforgeActiveRenderer=renderer;window.__skyforgeApplyGraphicsQuality=(level)=>{const ratios={low:.85,medium:1,high:1.5,ultra:1.8};renderer.setPixelRatio(Math.min(devicePixelRatio||1,ratios[level]||1));renderer.shadowMap.enabled=level!=="low";const shadowSize=level==="ultra"?4096:level==="high"?2048:1024;sun.shadow.mapSize.set(shadowSize,shadowSize);sun.shadow.needsUpdate=true;renderer.shadowMap.needsUpdate=true;renderer.setSize(host.clientWidth||640,host.clientHeight||360,false)};renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;host.appendChild(renderer.domElement);
 scene.add(new THREE.HemisphereLight(opts.night?0x24334d:0xc6e7ff,0x263342,opts.night?.55:1.8));
 const sun=new THREE.DirectionalLight(opts.night?0x6d88c4:0xffffff,opts.night?.35:2.5);sun.position.set(-15,25,12);sun.castShadow=quality!=="low";sun.shadow.mapSize.set(quality==="ultra"?4096:quality==="high"?2048:1024,quality==="ultra"?4096:quality==="high"?2048:1024);sun.shadow.camera.left=-90;sun.shadow.camera.right=90;sun.shadow.camera.top=90;sun.shadow.camera.bottom=-90;sun.shadow.camera.far=220;scene.add(sun);
 const airportId=opts.airport||"tezu";const groundTexture=createGroundTexture(airportId,!!opts.night,quality);const ground=new THREE.Mesh(new THREE.PlaneGeometry(500,500),new THREE.MeshStandardMaterial({map:groundTexture,color:opts.night?0x667080:0xffffff,roughness:1}));ground.rotation.x=-Math.PI/2;ground.position.y=(airportId==="coast"||airportId==="carrier")?-.72:-.5;ground.receiveShadow=true;scene.add(ground);
 const runwayGroup=new THREE.Group();runwayGroup.name="sfRunwayMotion";const runwayLabels={tezu:["09","27"],highland:["04","22"],coast:["18","36"],desert:["13","31"],carrier:["09","27"]}[airportId]||["09","27"];
 const asphaltCanvas=document.createElement("canvas");asphaltCanvas.width=512;asphaltCanvas.height=1024;const asphaltCtx=asphaltCanvas.getContext("2d");asphaltCtx.fillStyle="#343b43";asphaltCtx.fillRect(0,0,512,1024);let noiseSeed=9271;const rand=()=>{noiseSeed=(noiseSeed*1664525+1013904223)>>>0;return noiseSeed/4294967296};for(let n=0;n<11500;n++){const shade=Math.floor(35+rand()*38);asphaltCtx.fillStyle="rgba("+shade+","+shade+","+shade+", "+(.08+rand()*.2)+")";const size=.4+rand()*2.2;asphaltCtx.fillRect(rand()*512,rand()*1024,size,size)}for(let n=0;n<9;n++){asphaltCtx.fillStyle="rgba(12,17,22,.13)";asphaltCtx.fillRect(90+n*42,0,3,1024)}
 const asphaltTexture=new THREE.CanvasTexture(asphaltCanvas);asphaltTexture.wrapS=THREE.RepeatWrapping;asphaltTexture.wrapT=THREE.RepeatWrapping;asphaltTexture.repeat.set(1,5);asphaltTexture.colorSpace=THREE.SRGBColorSpace;
 const runway=new THREE.Mesh(new THREE.PlaneGeometry(13,170),new THREE.MeshStandardMaterial({map:asphaltTexture,color:0xffffff,roughness:.96}));runway.rotation.x=-Math.PI/2;runway.position.set(0,-.47,-24);runwayGroup.add(runway);
 for(let i=0;i<15;i++){const mark=new THREE.Mesh(new THREE.PlaneGeometry(.35,4),new THREE.MeshBasicMaterial({color:opts.night?0xffd56b:0xdce5e8}));mark.rotation.x=-Math.PI/2;mark.position.set(0,-.44,48-i*10);runwayGroup.add(mark)}
 for(const [z,marking] of [[39,runwayLabels[0]],[-87,runwayLabels[1]]]){const numberCanvas=document.createElement("canvas");numberCanvas.width=256;numberCanvas.height=128;const numberCtx=numberCanvas.getContext("2d");numberCtx.clearRect(0,0,256,128);numberCtx.fillStyle="#f2f4ed";numberCtx.font="bold 92px Arial";numberCtx.textAlign="center";numberCtx.textBaseline="middle";numberCtx.fillText(marking,128,64);const numberTexture=new THREE.CanvasTexture(numberCanvas);numberTexture.colorSpace=THREE.SRGBColorSpace;const number=new THREE.Mesh(new THREE.PlaneGeometry(3.2,1.7),new THREE.MeshBasicMaterial({map:numberTexture,transparent:true,side:THREE.DoubleSide,depthWrite:false}));number.rotation.x=-Math.PI/2;number.position.set(0,-.435,z);runwayGroup.add(number)}
 for(const x of [-7.3,7.3])for(let i=0;i<18;i++){const lamp=new THREE.Mesh(new THREE.SphereGeometry(.13,8,8),new THREE.MeshBasicMaterial({color:opts.night?0xffd46b:0x65dbea,toneMapped:false}));lamp.position.set(x,-.1,55-i*9);runwayGroup.add(lamp);if(opts.night){const l=new THREE.PointLight(0xffc76a,1.5,9);l.position.copy(lamp.position);runwayGroup.add(l)}}
 scene.add(runwayGroup);
 const airportConfig={tezu:{heading:90,width:1,length:1,terrain:"valley"},highland:{heading:40,width:.92,length:.76,terrain:"mountain"},coast:{heading:180,width:1.12,length:1.12,terrain:"coast"},desert:{heading:130,width:1.25,length:1.3,terrain:"desert"},carrier:{heading:90,width:2.15,length:1.72,terrain:"carrier"}}[airportId]||{heading:90,width:1,length:1,terrain:"valley"};
 runwayGroup.scale.set(airportConfig.width,1,airportConfig.length);
 runwayGroup.rotation.y=(airportConfig.heading-90)*Math.PI/180;
 const concrete=new THREE.MeshStandardMaterial({color:0x65717a,roughness:.9}),glassTower=new THREE.MeshStandardMaterial({color:0x183d52,metalness:.3,roughness:.2}),buildingMat=new THREE.MeshStandardMaterial({color:0x8997a1,roughness:.85});
 const terminal=new THREE.Group();terminal.position.set(20,-.25,-38);terminal.add(new THREE.Mesh(new THREE.BoxGeometry(17,4,9),buildingMat));const terminalGlass=new THREE.Mesh(new THREE.BoxGeometry(17,1.7,.12),glassTower);terminalGlass.position.set(0,.25,4.56);terminal.add(terminalGlass);scene.add(terminal);terminal.visible=airportId!=="carrier";
 const tower=new THREE.Group();tower.position.set(29,-.3,-30);const shaft=new THREE.Mesh(new THREE.BoxGeometry(2.2,12,2.2),concrete);shaft.position.y=6;tower.add(shaft);const cab=new THREE.Mesh(new THREE.BoxGeometry(4.5,2.4,4.5),glassTower);cab.position.y=12.5;tower.add(cab);const roof=new THREE.Mesh(new THREE.BoxGeometry(5,.35,5),concrete);roof.position.y=13.9;tower.add(roof);scene.add(tower);tower.visible=airportId!=="carrier";
 const taxiway=new THREE.Mesh(new THREE.PlaneGeometry(8,55),new THREE.MeshStandardMaterial({color:0x404b52,roughness:1}));taxiway.rotation.x=-Math.PI/2;taxiway.position.set(12,-.46,-10);scene.add(taxiway);taxiway.visible=airportId!=="carrier";
 if(airportConfig.terrain==="mountain"||airportConfig.terrain==="valley"){
  
  if(airportConfig.terrain==="valley"){
   const riverPoints=[new THREE.Vector3(-190,-.58,-150),new THREE.Vector3(-115,-.58,-95),new THREE.Vector3(-150,-.58,-20),new THREE.Vector3(-85,-.58,55),new THREE.Vector3(-150,-.58,150)];
   const river=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(riverPoints),80,5,8,false),new THREE.MeshStandardMaterial({color:0x287d91,roughness:.25,metalness:.08}));scene.add(river);
   for(let n=0;n<22;n++){const tree=new THREE.Group();const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.18,.26,2.2,6),new THREE.MeshStandardMaterial({color:0x584332}));trunk.position.y=1.1;tree.add(trunk);const crown=new THREE.Mesh(new THREE.ConeGeometry(1.35,3.7,7),new THREE.MeshStandardMaterial({color:n%2?0x315d49:0x477052,roughness:1}));crown.position.y=3.5;tree.add(crown);tree.position.set((n%2?1:-1)*(25+(n%5)*9),-.45,-145+n*12);scene.add(tree)}
  }else{
   // Natural mountain ridges are supplied by the terrain mesh.
   for(let n=0;n<6;n++){const light=new THREE.Mesh(new THREE.SphereGeometry(.34,8,8),new THREE.MeshBasicMaterial({color:0xffc86e,toneMapped:false}));light.position.set((n-2.5)*5,.45,55+n*5);scene.add(light)}
  }
 }
 if(airportConfig.terrain==="coast"||airportConfig.terrain==="carrier"){
  const water=new THREE.Mesh(new THREE.PlaneGeometry(650,650),new THREE.MeshStandardMaterial({color:0x164a65,roughness:.38,metalness:.12}));water.rotation.x=-Math.PI/2;water.position.set(0,-.62,-45);scene.add(water);
  if(airportConfig.terrain==="coast"){const beach=new THREE.Mesh(new THREE.PlaneGeometry(90,24),new THREE.MeshStandardMaterial({color:0xb4a17a,roughness:1}));beach.rotation.x=-Math.PI/2;beach.position.set(-35,-.57,-45);scene.add(beach)}
 }
 if(airportConfig.terrain==="coast"){
  const lighthouse=new THREE.Group();lighthouse.position.set(-58,0,-75);
  const towerBody=new THREE.Mesh(new THREE.CylinderGeometry(1.5,2.4,13,12),new THREE.MeshStandardMaterial({color:0xe2e0d3,roughness:.8}));towerBody.position.y=6.5;lighthouse.add(towerBody);
  const lantern=new THREE.Mesh(new THREE.CylinderGeometry(2.1,2.1,2,12),glassTower);lantern.position.y=13.5;lighthouse.add(lantern);
  const beacon=new THREE.PointLight(0xffd77a,2.4,75);beacon.position.y=14;lighthouse.add(beacon);scene.add(lighthouse);
 }
 if(airportConfig.terrain==="desert"){
  for(let n=0;n<9;n++){const mesa=new THREE.Mesh(new THREE.CylinderGeometry(8+(n%3)*4,12+(n%3)*5,12+(n%4)*5,7),new THREE.MeshStandardMaterial({color:0x92734f,roughness:1}));mesa.position.set((n-4)*34,4,-110-(n%2)*30);scene.add(mesa)}
 }
 if(airportConfig.terrain==="carrier"){
  const hull=new THREE.Mesh(new THREE.BoxGeometry(33,2.2,205),new THREE.MeshStandardMaterial({color:0x293c4b,metalness:.5,roughness:.6}));hull.position.set(0,-1.5,-24);scene.add(hull);
  const island=new THREE.Mesh(new THREE.BoxGeometry(8,10,12),buildingMat);island.position.set(20,4,-70);scene.add(island);
  for(const z of [12,5,-2,-9]){const wire=new THREE.Mesh(new THREE.BoxGeometry(27,.055,.09),new THREE.MeshStandardMaterial({color:0xd8e0e4,metalness:.82,roughness:.25}));wire.position.set(0,-.28,z);scene.add(wire)}
  const deckCentre=new THREE.Mesh(new THREE.PlaneGeometry(.18,190),new THREE.MeshBasicMaterial({color:0xf4c95e}));deckCentre.rotation.x=-Math.PI/2;deckCentre.position.set(0,-.255,-24);scene.add(deckCentre);
  const landingOptic=new THREE.Group();landingOptic.position.set(-13,.4,-70);for(let n=0;n<5;n++){const lamp=new THREE.Mesh(new THREE.SphereGeometry(.24,8,8),new THREE.MeshBasicMaterial({color:n===2?0xff4e45:0xffc66b,toneMapped:false}));lamp.position.set(0,n*.42,0);landingOptic.add(lamp)}scene.add(landingOptic);
 }
 const naturalBackdrop=addNaturalAirportBackdrop(scene,!!opts.night,quality,airportId);const airportDetails=addAirportEnvironment(scene,!!opts.night,airportId);airportDetails.rotation.y=(airportConfig.heading-90)*Math.PI/180;const route=opts.route?addRouteMission(scene):null;
 const jet=makeJet(opts.jetColor||0x9eafbd);scene.add(jet);
 const targets=[];if(opts.targets){for(let i=0;i<5;i++){const target=new THREE.Mesh(new THREE.IcosahedronGeometry(1.45,1),new THREE.MeshStandardMaterial({color:0xff914f,emissive:0x8b2e0b,emissiveIntensity:.8,metalness:.2,roughness:.38}));target.position.set((i%2?1:-1)*(18+i*8),5,-65-i*28);target.userData.hit=false;target.userData.pending=false;const ring=new THREE.Mesh(new THREE.TorusGeometry(2.35,.09,8,32),new THREE.MeshBasicMaterial({color:0xffc16e,toneMapped:false}));ring.rotation.x=Math.PI/2;target.add(ring);const beacon=new THREE.PointLight(0xff7b42,1.8,16);target.add(beacon);scene.add(target);targets.push(target)}}
 let controls=null;if(!opts.follow&&OrbitControls){controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.autoRotate=true;controls.autoRotateSpeed=.5}
 let w=host.clientWidth,h=host.clientHeight;const resize=()=>{w=Math.max(host.clientWidth,1);h=Math.max(host.clientHeight,1);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h)};const ro=typeof ResizeObserver!=="undefined"?new ResizeObserver(resize):null;if(ro)ro.observe(host);else window.addEventListener("resize",resize);resize();
 const projectiles=[],effects=[];let disposed=false,raf,frameCallback=null,lastFrameTime=performance.now(),adaptiveQuality=quality,adaptiveFrames=0,adaptiveWindowStart=lastFrameTime;function loop(now){if(disposed)return;raf=requestAnimationFrame(loop);const frameDt=Math.min(Math.max((now-lastFrameTime)/1000,0),.05);lastFrameTime=now;adaptiveFrames++;if(now-adaptiveWindowStart>=4000){const fps=adaptiveFrames*1000/(now-adaptiveWindowStart),next=nextAdaptiveQuality(adaptiveQuality,fps);if(next!==adaptiveQuality){adaptiveQuality=next;window.__skyforgeApplyGraphicsQuality?.(next);const status=$("#sfAdaptiveQuality");if(status)status.textContent="AUTO GRAPHICS · "+next.toUpperCase()}adaptiveFrames=0;adaptiveWindowStart=now}if(frameCallback)frameCallback(frameDt,now);if(disposed)return;if(controls)controls.update();renderer.render(scene,camera)}raf=requestAnimationFrame(loop);
 const cleanup=()=>{disposed=true;cancelAnimationFrame(raf);if(window.__skyforgeActiveRenderer===renderer){window.__skyforgeActiveRenderer=null;window.__skyforgeApplyGraphicsQuality=null}ro?.disconnect();if(!ro)window.removeEventListener("resize",resize);controls?.dispose();renderer.dispose();host.replaceChildren()};
 return {scene,camera,renderer,jet,targets,projectiles,effects,runwayGroup,naturalBackdrop,airportDetails,route,setFrameCallback(callback){frameCallback=typeof callback==="function"?callback:null},cleanup};
 }catch(error){console.warn("SKYFORGE 3D unavailable; continuing in safe 2D mode.",error);host.innerHTML="<div class='sf-webgl-fallback'><div>3D GRAPHICS UNAVAILABLE</div><p>SKYFORGE will continue without the 3D preview. Try Low graphics or a browser with WebGL enabled.</p></div>";return null}
}
function applySceneryPreset(scene,type){
 if(!scene)return;
 const old=scene.getObjectByName("sfScenery");if(old)scene.remove(old);if(!type||type==="standard")return;
 const group=new THREE.Group();group.name="sfScenery";
 const palettes={alpine:{hill:0x617a70,high:0xb8c9c7,tree:0x355443,sky:0x7592a0},coastal:{hill:0x628a70,high:0x9abf9d,tree:0x39705d,sky:0x6aa2bb},desert:{hill:0xb38b5b,high:0xd4b27b,tree:0x92744f,sky:0xb98d5d},city:{hill:0x536675,high:0x82939c,tree:0x456052,sky:0x5e7082}};
 const p=palettes[type]||palettes.alpine;
 const hillMat=new THREE.MeshStandardMaterial({color:p.hill,roughness:1}),highMat=new THREE.MeshStandardMaterial({color:p.high,roughness:1}),treeMat=new THREE.MeshStandardMaterial({color:p.tree,roughness:1});
 // Smooth, overlapping landforms create a natural horizon instead of repeated cones.
 if(type!=="city"){
  for(let n=0;n<18;n++){
   const side=n%2?1:-1,scale=1+(n%4)*.22;
   const hill=new THREE.Mesh(new THREE.SphereGeometry(1,22,16),n%3===0?highMat:hillMat);
   hill.scale.set((10+(n%5)*4)*scale,(5+(n%4)*2)*scale,(17+(n%6)*4)*scale);
   hill.position.set(side*(27+(n*13%76)),1.8+(n%4)*1.1,-42-(n*19%190));group.add(hill);
  }
  if(type==="coastal"){
   const water=new THREE.Mesh(new THREE.PlaneGeometry(150,260),new THREE.MeshStandardMaterial({color:0x246b88,metalness:.12,roughness:.28}));
   water.rotation.x=-Math.PI/2;water.position.set(95,-.43,-55);group.add(water);
   const shore=new THREE.Mesh(new THREE.PlaneGeometry(22,250),new THREE.MeshStandardMaterial({color:0xc2a779,roughness:1}));shore.rotation.x=-Math.PI/2;shore.position.set(25,-.42,-55);group.add(shore);
  }
  if(type==="alpine"){
   const snow=new THREE.MeshStandardMaterial({color:0xd5e0df,roughness:1});
   for(let n=0;n<8;n++){const cap=new THREE.Mesh(new THREE.SphereGeometry(1,16,10),snow);cap.scale.set(5+(n%3)*2,2.3,7);cap.position.set((n%2?1:-1)*(45+n*5),8+(n%3)*2,-85-n*16);group.add(cap)}
  }
  if(type==="desert"){
   const duneMat=new THREE.MeshStandardMaterial({color:0xc9a16c,roughness:1});
   for(let n=0;n<10;n++){const dune=new THREE.Mesh(new THREE.SphereGeometry(1,20,12),duneMat);dune.scale.set(22+(n%3)*8,3.5,16+(n%4)*5);dune.position.set((n%2?1:-1)*(28+n*5),-.2,-35-n*19);group.add(dune)}
  }
 }else{
  // Rounded cylindrical skyline with varied heights and roof crowns.
  const towerMats=[0x61798a,0x718995,0x4c6377].map(color=>new THREE.MeshStandardMaterial({color,roughness:.72,metalness:.12}));
  for(let n=0;n<18;n++){
   const side=n%2?1:-1,x=side*(34+(n*17%54)),z=-48-(n*21%180),h=7+(n*11%22),r=2.1+(n%4)*.7;
   const tower=new THREE.Mesh(new THREE.CylinderGeometry(r*.88,r,h,16,1),towerMats[n%3]);tower.position.set(x,h/2-.4,z);group.add(tower);
   const roof=new THREE.Mesh(new THREE.SphereGeometry(r,14,8,0,Math.PI*2,0,Math.PI/2),highMat);roof.position.set(x,h-.4,z);group.add(roof);
   const glass=new THREE.Mesh(new THREE.CylinderGeometry(r*.9,r*.9,.12,16),new THREE.MeshBasicMaterial({color:0x9dd8e5}));glass.position.set(x,h*.68,z);group.add(glass);
  }
 }
 // Rounded tree clusters continue the landscape on every preset.
 if(type!=="desert"&&type!=="city"){
  for(let n=0;n<24;n++){const side=n%2?1:-1,x=side*(28+(n*19%64)),z=52-(n*27%200),tree=new THREE.Group();tree.position.set(x,-.35,z);
   const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.11,.17,1.25,8),new THREE.MeshStandardMaterial({color:0x493a2b}));trunk.position.y=.6;tree.add(trunk);
   const crown=new THREE.Mesh(new THREE.SphereGeometry(1,10,8),treeMat);crown.scale.set(1.25,1.7,1.2);crown.position.y=1.75;tree.add(crown);group.add(tree)}
 }
 scene.add(group);scene.background.setHex(p.sky);
}
function applyWeatherVisuals(scene,type){
 if(!scene)return;
 const colors={calm:0x091827,cloudy:0x4b5968,crosswind:0x486779,rain:0x344b5e,fog:0x9aa9b4,turbulence:0x3c4d5c};
 scene.background.setHex(colors[type]||colors.calm);scene.fog.color.setHex(colors[type]||colors.calm);scene.fog.near=type==="fog"?5:35;scene.fog.far=type==="fog"?65:type==="rain"?105:170;
 const old=scene.getObjectByName("sfWeatherFx");if(old)scene.remove(old);
 if(type==="rain"||type==="turbulence"){const group=new THREE.Group();group.name="sfWeatherFx";const pts=[];for(let n=0;n<260;n++)pts.push((Math.random()-.5)*100,Math.random()*45,(Math.random()-.5)*130);const geo=new THREE.BufferGeometry();geo.setAttribute("position",new THREE.Float32BufferAttribute(pts,3));group.add(new THREE.Points(geo,new THREE.PointsMaterial({color:0xb9d7e8,size:type==="rain"?.18:.28,transparent:true,opacity:.5})));scene.add(group)}
}
function landing(){disposeScenes();screen('<section class="screen landing"><div class="landing-copy"><div class="eyebrow">THE NEXT GENERATION FLIGHT ACADEMY</div><div class="hero-label">FLIGHT SYSTEM / 001</div><h1>OWN THE<br><em>SKY.</em></h1><p class="sub">Master the science behind flight. Learn the cockpit. Earn your wings in a fictional, interactive aviation world built for curious future pilots.</p><div class="btn-row">'+button("BEGIN YOUR TRAINING ↗","begin","btn")+' '+button("HOW IT WORKS","how","btn ghost")+'</div><div class="feature-strip"><span><b>08</b> AIRCRAFT</span><span><b>03</b> FLIGHT MODES</span><span><b>20</b> FLIGHT CONTROLS</span><span><b>01</b> PILOT JOURNEY</span></div></div><div class="landing-visual"><div id="landing3d" class="three-stage"></div><div class="stage-caption"><span>SKY-01 / TRAINER</span><span>DRAG TO ROTATE</span></div></div></section>');const s=createScene($("#landing3d"));if(s){loadRealAircraft(s);sceneInstances.push(s.cleanup)}$("#how")?.addEventListener("click",()=>toast("Complete the aviation academy, qualify, then fly missions and unlock aircraft."))}
const lessons=[
{title:"Atmosphere & the four forces",tag:"01 / FLIGHT FUNDAMENTALS",body:"Flight takes place in an atmosphere whose density, pressure and temperature change with altitude and weather. Four principal forces act on an aircraft: lift, weight, thrust and drag. Their balance determines acceleration, climb, descent and steady flight.",points:["Lift acts perpendicular to relative airflow and broadly upward in ordinary upright flight.","Weight is gravitational force acting through the centre of gravity.","Thrust is propulsive force; drag is aerodynamic resistance opposite relative airflow.","In steady level unaccelerated flight, lift approximately balances weight and thrust approximately balances drag.","Air density affects aerodynamic forces, engine output and propeller performance."],fact:"Real aircraft motion also depends on moments, inertia, configuration and changing atmospheric conditions.",q:"In steady, level, unaccelerated flight, which relationship is approximately correct?",a:["Lift equals drag and thrust equals weight","Lift equals weight and thrust equals drag","All four forces are zero","Thrust equals lift"],correct:1},
{title:"Newton's laws & momentum",tag:"02 / FOUNDATIONS OF AERODYNAMICS",body:"Newton's laws and conservation of momentum explain how forces change aircraft motion and how wings redirect air. A change in the momentum of a mass of air is associated with an aerodynamic force on the wing.",points:["First law: motion remains uniform unless a net external force acts.","Second law: net force equals rate of change of momentum; for constant mass F = ma.","Third law: every action has an equal and opposite reaction.","A wing redirects airflow; pressure forces and momentum change are complementary ways to analyse lift.","Impulse is force applied over time and changes momentum; inertia describes resistance to changes in motion."],fact:"Lift is not explained by one slogan alone: pressure distribution and airflow momentum change describe the same aerodynamic interaction from different viewpoints.",q:"Which Newton law relates net force to acceleration for constant mass?",a:["First law","Second law","Third law","Law of gravitation"],correct:1},
{title:"Pressure, Bernoulli & continuity",tag:"03 / FLOW PRINCIPLES",body:"Air is a fluid. Pressure, velocity and density are related by fluid-flow principles. Bernoulli's equation expresses conservation of mechanical energy along a streamline for ideal, steady, incompressible flow with negligible losses.",points:["Static pressure is local fluid pressure; dynamic pressure is q = ½ρV².","For ideal incompressible flow along a streamline: p + ½ρV² + ρgh is constant.","Continuity conserves mass flow: ρAV is constant; for constant density A₁V₁ = A₂V₂.","Real airflow is viscous, three-dimensional and may separate; simplified Bernoulli assumptions have limits.","Pressure distribution integrated over an aircraft surface contributes to aerodynamic force."],fact:"Bernoulli's principle helps explain pressure distribution but is not a complete standalone explanation of lift.",q:"For steady incompressible flow through a streamtube, what does continuity conserve?",a:["Mass flow rate","Temperature only","Wing area","Aircraft weight"],correct:0},
{title:"Aerofoils & generation of lift",tag:"04 / WING AERODYNAMICS",body:"An aerofoil is a cross-sectional shape designed to produce useful aerodynamic forces. Lift results from pressure and shear-stress distribution over its surface and momentum change in the surrounding airflow.",points:["The chord line joins leading and trailing edges; camber describes curvature of the aerofoil mean line.","Angle of attack is between the chord reference line and oncoming relative airflow, not simply nose attitude.","Lift equation: L = ½ρV²SCₗ, where ρ is density, V airspeed, S wing area and Cₗ lift coefficient.","Dynamic pressure varies with speed squared; doubling speed gives four times dynamic pressure if other factors stay constant.","Cₗ depends on angle of attack, aerofoil design and flow conditions; it cannot increase without limit.","Wing planform, aspect ratio, flaps, slats and surface condition influence lift and drag."],fact:"The lift equation is a model; increasing angle of attack without limit does not produce unlimited lift.",q:"If speed doubles while density, wing area and lift coefficient stay constant, lift becomes:",a:["Twice as large","Four times as large","Half as large","Unchanged"],correct:1},
{title:"Boundary layer, separation & stalls",tag:"05 / STALL AERODYNAMICS",body:"Viscosity creates a boundary layer next to a wing surface. An adverse pressure gradient can cause it to lose energy and separate. At sufficiently high angle of attack, extensive separation causes a stall.",points:["The boundary layer is the near-surface region where viscous effects are important.","An adverse pressure gradient can promote boundary-layer separation.","A stall occurs when the wing exceeds its critical angle of attack; lift behaviour deteriorates and drag generally rises.","A stall can occur at many airspeeds and attitudes; it is not simply low speed or engine failure.","High-lift devices alter lift and drag characteristics but have aircraft-specific limits."],fact:"Stall recognition and recovery on real aircraft require approved aircraft-specific instruction and supervised training.",q:"What directly defines an aerodynamic stall?",a:["Engine stopping","Exceeding critical angle of attack","Flying at night","Extending landing gear"],correct:1},
{title:"Drag, thrust & efficiency",tag:"06 / DRAG AND PROPULSION",body:"Drag acts opposite relative airflow. Engines and propulsors create thrust to overcome drag and provide acceleration. Performance depends on the balance between thrust, drag and power.",points:["Parasite drag includes form, skin-friction and interference drag and generally rises strongly with speed.","Induced drag is associated with producing lift and is generally greater at high lift demand and lower speed.","Total drag combines parasite and induced drag; their relative contributions change with speed.","Propellers and jet engines generate thrust by exchanging momentum with airflow.","Power is the rate of doing work; power required depends on thrust and speed.","Flaps can increase lift and drag; airbrakes deliberately increase drag."],fact:"Best speed depends on the objective: climb, range, endurance and approach have different performance requirements.",q:"Which drag component is associated with producing lift?",a:["Induced drag","Skin-friction drag only","Form drag only","Wave drag only"],correct:0},
{title:"Compressibility, Mach & shock waves",tag:"07 / HIGH-SPEED AERODYNAMICS",body:"At higher speeds, density changes caused by pressure disturbances become important. Mach number is true airspeed divided by local speed of sound, which varies mainly with temperature.",points:["Mach M = V/a, where V is true airspeed and a is local speed of sound.","Subsonic, transonic, supersonic and hypersonic describe broad flow regimes.","Local airflow over a wing can become supersonic before the aircraft reaches Mach 1.","Shock waves cause abrupt pressure, temperature and density changes and can produce wave drag and buffet.","Critical Mach is associated with first local sonic flow on the aircraft; it is not the speed of sound everywhere."],fact:"Mach is dimensionless and cannot be converted from km/h without considering local atmospheric conditions.",q:"Mach number is:",a:["Altitude divided by airspeed","True airspeed divided by local speed of sound","Groundspeed multiplied by temperature","Thrust divided by drag"],correct:1},
{title:"Stability, trim & flight controls",tag:"08 / AIRCRAFT DYNAMICS",body:"An aircraft has six degrees of freedom: translation along three axes and rotation about three axes. Stability describes its tendency to return toward equilibrium after a disturbance.",points:["Ailerons mainly control roll about the longitudinal axis; elevator controls pitch about the lateral axis; rudder controls yaw about the vertical axis.","Centre of gravity affects stability, control forces and performance.","Static stability is the initial tendency after disturbance; dynamic stability describes motion over time.","Positive stability tends to restore equilibrium; neutral stability neither restores nor diverges initially; negative stability tends to diverge.","Trim reduces sustained control force; it does not replace active control.","Dihedral, sweep, tail surfaces and aerodynamic damping contribute to stability."],fact:"Pitch, roll and yaw are rotations, not the same as climb, turn and ground track.",q:"Which primary control surface mainly controls yaw?",a:["Aileron","Elevator","Rudder","Flap"],correct:2},
{title:"Turns, load factor & G-force",tag:"09 / MANOEUVRING FLIGHT",body:"A turn requires centripetal acceleration, supplied by a horizontal component of lift in a bank. In an ideal coordinated level turn, the wing must produce more total lift than in level straight flight.",points:["Load factor n is lift divided by weight and is commonly expressed in G.","In an ideal coordinated level turn, n = 1/cos(bank angle).","Higher load factor increases required lift and raises the stall speed for a given configuration.","Slip or skid indicates uncoordinated flight; a coordination display helps identify it.","Turbulence and manoeuvres can produce changing loads; structural limits are aircraft-specific."],fact:"The game's G display is an educational estimate, not a certified structural-load instrument.",q:"In an ideal coordinated level turn, increasing bank angle generally makes load factor:",a:["Decrease","Increase","Become zero","Remain exactly 1 G"],correct:1},
{title:"Atmosphere, weather & performance",tag:"10 / FLIGHT ENVIRONMENT",body:"Atmospheric conditions influence aerodynamic forces, engine output and aircraft performance. Airspeed through the air differs from groundspeed over the ground.",points:["Pressure altitude references a standard pressure setting; density altitude accounts for non-standard temperature and pressure effects.","High density altitude generally reduces lift, engine power and propeller efficiency.","Headwind increases airflow relative to the ground during runway roll; tailwind generally increases take-off and landing distance.","Crosswind affects runway alignment and track; gusts and turbulence create changing conditions.","Airspeed is relative to the air mass; groundspeed is relative to the ground.","Icing, thunderstorms, wind shear, turbulence and poor visibility can create serious hazards."],fact:"Real aircraft performance calculations require current approved aircraft data, not game estimates.",q:"What does high density altitude generally do to aircraft performance?",a:["Improves performance","Reduces performance","Has no effect","Eliminates drag"],correct:1},
{title:"Take-off: becoming airborne",tag:"11 / TAKE-OFF PRINCIPLES",body:"Take-off is a transition from ground roll to flight. The aircraft accelerates while the wings develop increasing aerodynamic force. Actual speeds, distances and procedures are determined from aircraft flight manuals and operating conditions.",points:["Real pilots use checklists, performance data, weather and runway information before departure.","As airspeed rises, dynamic pressure and available lift generally rise; acceleration depends on excess thrust over resistance.","Rotation changes pitch attitude and angle of attack and must occur using aircraft-specific speeds and technique.","The aircraft lifts off when aerodynamic and vertical forces permit flight, then establishes a safe climb.","Flaps may increase lift at lower speed but also add drag; settings are aircraft-specific.","Runway slope, surface, wind, mass, temperature, pressure altitude and obstacles affect take-off performance."],fact:"SKYFORGE take-off is simplified gameplay. Never use its speeds, distances or cues for a real aircraft.",q:"What is the purpose of rotation during take-off?",a:["Deliberately stall the aircraft","Establish take-off attitude and increase angle of attack","Apply wheel brakes","Reduce wing lift"],correct:1},
{title:"Approach, landing & ground effect",tag:"12 / LANDING PRINCIPLES",body:"Landing is a controlled transition from flight to ground roll. The aircraft manages energy, descent path, alignment and configuration. Ground effect occurs when the surface changes wing airflow and reduces induced drag near the ground.",points:["A stable approach manages airspeed, descent rate, configuration and runway alignment.","Flaps change wing camber and often area, increasing lift and drag; limits and procedures vary.","The flare is a gradual attitude change near touchdown to reduce descent rate.","Ground effect near the surface can reduce induced drag and alter handling; it is strongest close to the surface relative to wingspan.","After touchdown, aerodynamic lift decreases as speed reduces; braking systems are aircraft-specific.","Crosswind landing technique, runway condition and go-around decisions require formal training."],fact:"A safe landing begins with a stable approach and willingness to discontinue an unstable approach.",q:"What is ground effect?",a:["A change in wing airflow near the surface that can reduce induced drag","An engine failure","A compass error","A sudden increase in gravity"],correct:0},
{title:"Instruments, equations & final assessment",tag:"13 / KNOWLEDGE INTEGRATION",body:"Pilots cross-check instruments to understand aircraft state. Each instrument displays a different quantity and reference; no single number describes the entire flight condition.",points:["Airspeed indicator shows speed through air; indicated, calibrated, equivalent and true airspeed are distinct.","Altimeter indicates altitude relative to pressure setting; MSL altitude differs from height above ground (AGL).","Vertical speed shows climb/descent rate; attitude indicator shows pitch and bank; heading indicator shows nose direction.","Angle of attack is between wing chord reference and relative airflow, not pitch attitude.","Fuel, RPM, throttle, gear and flap indications describe aircraft/system state.","Core relations: q = ½ρV²; L = qSCₗ; D = qSCᴅ; M = V/a; F = ma; and continuity ρAV = constant."],fact:"This course is educational theory. SKYFORGE is not a substitute for certified flight instruction or real aircraft operating data.",q:"Which instrument indicates rate of climb or descent?",a:["Heading indicator","Vertical-speed indicator","Fuel gauge","Landing-gear indicator"],correct:1}
];
if(state.qualified && state.completedLessons.length < lessons.length){state.completedLessons=[];state.qualified=false;save();}
let lessonIndex=0,quizChoice=null;
function academy(){disposeScenes();lessonIndex=0;renderLesson()}
function renderLesson(){quizChoice=null;const l=lessons[lessonIndex];const done=state.completedLessons.length;screen('<div class="screen"><div class="home-head"><div><div class="eyebrow">SKYFORGE ACADEMY / STUDY PROGRAMME</div><h2>FLIGHT <em>SCIENCE.</em></h2><p>Complete each module and pass its knowledge check to qualify for the flight deck.</p></div><div class="panel"><div class="panel-title">COURSE PROGRESS</div><h3>'+done+' / '+lessons.length+'</h3><div class="progress-line"><i style="width:'+(done/lessons.length*100)+'%"></i></div></div></div><div class="lesson-layout"><nav class="lesson-list">'+lessons.map((x,i)=>'<button class="lesson-tab '+(i===lessonIndex?'active ':'')+(state.completedLessons.includes(i)?'done':'')+'" data-lesson="'+i+'" '+(i>state.completedLessons.length&&!state.completedLessons.includes(i)?'disabled':'')+'>'+String(i+1).padStart(2,"0")+' · '+x.title+'</button>').join("")+'</nav><article class="panel lesson-content"><div class="eyebrow">'+l.tag+'</div><h2>'+l.title+'</h2><p>'+l.body+'</p><ul>'+l.points.map(p=>'<li>'+p+'</li>').join("")+'</ul><div class="science-callout">'+l.fact+'</div><h3 style="font-size:24px;margin-top:20px">KNOWLEDGE CHECK</h3><p>'+l.q+'</p><div class="quiz-options">'+l.a.map((a,i)=>'<button class="quiz-option" data-answer="'+i+'">'+String.fromCharCode(65+i)+'. '+a+'</button>').join("")+'</div><div id="quizFeedback" class="muted" style="margin-top:10px"></div><div class="btn-row">'+button(lessonIndex===lessons.length-1?"COMPLETE COURSE":"SUBMIT & CONTINUE","submitQuiz","btn")+' '+button("BACK TO BRIEFING","home","btn ghost")+'</div></article></div></div>');$$("[data-lesson]").forEach(b=>b.onclick=()=>{lessonIndex=Number(b.dataset.lesson);renderLesson()});$$("[data-answer]").forEach(b=>b.onclick=()=>{quizChoice=Number(b.dataset.answer);$$("[data-answer]").forEach(x=>x.classList.toggle("selected",x===b))});}
function submitQuiz(){if(quizChoice===null){toast("Select an answer first.");return}const l=lessons[lessonIndex];const f=$("#quizFeedback");if(quizChoice!==l.correct){f.textContent="Not quite. Review the lesson and try again.";f.style.color="var(--red)";return}if(!state.completedLessons.includes(lessonIndex)){state.completedLessons.push(lessonIndex);addReward(100,60)}f.textContent="Correct. Module completed — +100 credits and +60 XP.";f.style.color="var(--green)";quizChoice=null;if(lessonIndex<lessons.length-1){setTimeout(()=>{lessonIndex++;renderLesson()},850)}else{state.qualified=true;save();setTimeout(qualification,850)}}
function qualification(){disposeScenes();screen('<section class="screen" style="text-align:center;padding-top:9vh"><div class="eyebrow" style="justify-content:center">ACADEMY ASSESSMENT / PASSED</div><div style="font-size:70px;color:var(--gold);margin:20px">✦</div><h1 style="font-size:clamp(54px,9vw,100px)">YOU ARE<br><em>QUALIFIED.</em></h1><p class="muted" style="max-width:550px;margin:20px auto">You have completed the SKYFORGE introductory aviation science course. Your flight-deck orientation is complete. Your pilot journey starts now.</p><div class="panel" style="max-width:420px;margin:25px auto"><div class="panel-title">CADET CERTIFICATION</div><h3>FLIGHT SCIENCE / LEVEL 01</h3><p class="muted">Six learning modules completed · Knowledge checks passed</p></div>'+button("ENTER THE HANGAR ↗","home","btn")+'</section>')}
const aircraft=[
 ["SKY-01","TRAINER",0,"Free","Starter trainer for learning the basics.",0x9eafbd],
 ["SKY-02","FALCON",1000,"1,000 CR","Responsive light aircraft for progression.",0x6fa6bb],
 ["SKY-03","VIPER",2500,"2,500 CR","Fictional high-performance class.",0x8d9caa],
 ["SKY-04","RAPTOR",5000,"5,000 CR","Advanced handling challenge.",0x9e795c],
 ["SKY-05","PHANTOM",8000,"8,000 CR","A precision flight platform.",0x8997bd],
 ["SKY-06","THUNDER",12000,"12,000 CR","A powerful late-career aircraft.",0x9a9c70],
 ["SKY-07","STORM",18000,"18,000 CR","A specialist challenge aircraft.",0x719b91],
 ["SKY-08","DOMINATOR",30000,"30,000 CR","The ultimate fictional hangar unlock.",0xb18b72]
];
function home(){disposeScenes();screen('<div class="screen"><div class="home-head"><div><div class="eyebrow">PILOT OPERATIONS / MAIN BASE</div><h2>WELCOME TO THE <em>HANGAR.</em></h2><p>Your training continues. Select an operation below.</p></div><div class="panel"><div class="panel-title">PILOT STATUS</div><h3>'+state.rank+'</h3><p class="muted">'+state.xp+' XP · '+state.completedFlights+' flights completed</p></div></div><section class="home-hero"><div class="home-hero-copy"><div class="eyebrow">AIRCRAFT READY / '+aircraft[state.selected][0]+'</div><h2>YOUR SKY.<br><em>YOUR MISSION.</em></h2><p class="muted">The flight line is ready. Choose an aircraft, plan a sortie and build your pilot record.</p><div class="btn-row">'+button("OPEN FLIGHT OPERATIONS ↗","missions","btn")+' '+button("AIRCRAFT SHOP","shop","btn secondary")+'</div></div><div class="home-jet"><img class="home-hangar-photo" src="https://media.defense.gov/2018/Apr/16/2001904201/-1/-1/0/180420-F-ZZ999-412.JPG" alt="U.S. Air Force F-15 fighter aircraft on the runway with an air traffic control tower behind it" loading="eager"><div class="home-photo-caption">FIGHTER FLIGHT LINE · ATC TOWER <span>U.S. AIR FORCE PHOTO</span></div></div></section><div class="dashboard-grid"><div class="dash-card" data-action="academy"><div class="dash-icon">⌁</div><h3>ACADEMY</h3><p>'+state.completedLessons.length+' / '+lessons.length+' modules complete</p><div class="progress-line"><i style="width:'+(state.completedLessons.length/lessons.length*100)+'%"></i></div></div><div class="dash-card" data-action="shop"><div class="dash-icon">✈</div><h3>AIRCRAFT SHOP</h3><p>'+state.owned.length+' of 8 aircraft unlocked</p></div><div class="dash-card" data-action="reward"><div class="dash-icon">◈</div><h3>DAILY REWARD</h3><p>Claim daily pilot supply credits.</p></div><div class="dash-card" data-action="records"><div class="dash-icon">★</div><h3>PILOT RECORD</h3><p>Best score: '+state.bestScore+' · '+state.completedFlights+' sorties</p></div></div></div>');$$("[data-action]").forEach(b=>b.onclick=()=>actions(b.dataset.action))}
function shop(){disposeScenes();screen('<div class="screen"><div class="home-head"><div><div class="eyebrow">AIRCRAFT DIVISION / PROCUREMENT</div><h2>BUILD YOUR <em>FLEET.</em></h2><p>Unlock fictional SKYFORGE aircraft with earned credits. Select an owned aircraft before flight.</p></div><div class="panel"><div class="panel-title">AVAILABLE CREDITS</div><h3 style="color:var(--gold)">◈ '+state.credits.toLocaleString("en-IN")+'</h3></div></div><section class="panel" style="margin-bottom:16px"><h3>REDEEM A FLEET CODE</h3><p class="muted">Enter a valid code to unlock aircraft in this local game profile.</p><div class="btn-row"><input id="sfRedeemCode" type="text" maxlength="32" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="Enter redeem code" style="flex:1;min-width:180px;padding:11px;background:#071522;color:white;border:1px solid #34536b"><button class="btn" data-action="redeemCode">REDEEM</button></div><small>'+((state.redeemedCodes||[]).includes("vishesh")?"Fleet code already redeemed on this device.":"One-time fleet unlock per local pilot profile.")+'</small></section><div class="grid aircraft-shop">'+aircraft.map((a,i)=>'<article class="jet-card '+(state.selected===i?'selected':'')+'"><div class="jet-silhouette">✈</div><div class="eyebrow">AIRCRAFT / '+String(i+1).padStart(2,"0")+'</div><h3>'+a[0]+' <em>'+a[1]+'</em></h3><p>'+a[4]+'</p><div class="jet-price">◈ '+a[3]+'</div>'+ (state.owned.includes(i)?button(state.selected===i?"CURRENT AIRCRAFT":"SELECT AIRCRAFT","selectJet:'+i+'",state.selected===i?"btn secondary":"btn"):button("UNLOCK AIRCRAFT","buyJet:'+i+'","btn"))+'</article>').join("")+'</div><div class="btn-row">'+button("BACK TO HANGAR","home","btn ghost")+'</div></div>')}
function missions(){disposeScenes();screen('<div class="screen"><div class="eyebrow">FLIGHT OPERATIONS / MISSION SELECT</div><h2 style="margin:10px 0">SELECT YOUR <em>SORTIE.</em></h2><p class="muted">Choose a training mission. Each sortie uses the same flight model with a different objective and environment.</p><div class="grid three-col" style="margin-top:24px"><article class="panel"><div class="eyebrow">MISSION 01 / DAY</div><div style="font-size:35px;color:var(--cyan);margin:20px 0">✈</div><h3>ROUTINE FLIGHT</h3><p class="muted">Take off, fly the route, line up with the runway and land safely. Earn a score based on handling and landing.</p>'+button("SELECT ROUTINE FLIGHT","fly:routine","btn")+'</article><article class="panel"><div class="eyebrow">MISSION 02 / ARCADE</div><div style="font-size:35px;color:var(--gold);margin:20px 0">⌖</div><h3>AIRSTRIKE CHALLENGE</h3><p class="muted">Fictional arcade mission: fly through checkpoints and tag glowing training drones. No real-world weapons or tactics.</p>'+button("SELECT AIRSTRIKE","fly:airstrike","btn")+'</article><article class="panel"><div class="eyebrow">MISSION 03 / NIGHT</div><div style="font-size:35px;color:#9dacee;margin:20px 0">☾</div><h3>NIGHT FLYING</h3><p class="muted">Fly with a dark environment, runway lights and illuminated cockpit instruments. Practise controlled approach and landing.</p>'+button("SELECT NIGHT FLIGHT","fly:night","btn")+'</article><article class="panel"><div class="eyebrow">MISSION 04 / NAVIGATION</div><div style="font-size:35px;color:var(--green);margin:20px 0">⌖</div><h3>AIRPORT-TO-AIRPORT</h3><p class="muted">Take off from SKYFORGE CENTRAL, pass three illuminated navigation gates and land at a second fictional airport.</p>'+button("SELECT ROUTE FLIGHT","fly:route","btn")+'</article></div><div class="btn-row">'+button("BACK TO HANGAR","home","btn ghost")+'</div></div>')}
function reward(){const t=todayKey();if(state.lastReward===t){toast("Today's reward has already been claimed on this device.");return}state.lastReward=t;state.streak+=1;addReward(250,25);screen('<div class="screen" style="text-align:center;padding-top:8vh"><div class="eyebrow" style="justify-content:center">DAILY PILOT SUPPLY</div><div style="font-size:75px;color:var(--gold);margin:20px">◈</div><h2>REWARD <em>RECEIVED.</em></h2><p class="muted">Your daily supply has been added to your local pilot profile.</p><div class="panel" style="max-width:390px;margin:25px auto"><h3 style="color:var(--gold);font-size:45px">+250 CR</h3><p>+25 XP · Streak: '+state.streak+' day(s)</p></div>'+button("RETURN TO HANGAR","home","btn")+'<p class="muted" style="max-width:520px;margin:25px auto 0">Prototype note: this daily limit is stored in this browser only. Clearing browser data or using another device can reset it. A real server-backed reward system will be needed to prevent abuse across devices.</p></div>')}
function records(){disposeScenes();screen('<div class="screen"><div class="eyebrow">PILOT RECORD / SERVICE HISTORY</div><h2>YOUR <em>PROGRESS.</em></h2><div class="grid three-col" style="margin-top:22px"><div class="panel"><div class="panel-title">CURRENT RANK</div><h3>'+state.rank+'</h3><p class="muted">'+state.xp+' XP</p></div><div class="panel"><div class="panel-title">FLIGHTS COMPLETED</div><h3>'+state.completedFlights+'</h3><p class="muted">Recorded sorties</p></div><div class="panel"><div class="panel-title">BEST FLIGHT SCORE</div><h3>'+state.bestScore+'</h3><p class="muted">Personal best</p></div></div><div class="panel" style="margin-top:14px"><div class="panel-title">ACADEMY QUALIFICATION</div><h3>'+(state.qualified?"QUALIFIED":"IN TRAINING")+'</h3><p class="muted">'+state.completedLessons.length+' of '+lessons.length+' modules passed</p></div><div class="btn-row">'+button("BACK TO HANGAR","home","btn ghost")+'</div></div>')}
function settings(){
 const old=$("#settingsModal");old?.remove();const el=document.createElement("div");el.id="settingsModal";el.className="modal-backdrop";
 el.innerHTML='<div class="modal"><div class="eyebrow">SYSTEM CONFIGURATION</div><h2>SETTINGS.</h2><div class="setting-row"><span>GRAPHICS QUALITY</span><select id="graphics"><option>low</option><option>medium</option><option>high</option><option>ultra</option></select></div><div class="setting-row"><span>UNITS</span><select id="units"><option value="metric">Metric (m / km/h)</option><option value="imperial">Imperial (ft / kt)</option></select></div><p>Lower graphics can help older phones. Changes apply when the next flight starts.</p><div class="btn-row">'+button("SAVE SETTINGS","saveSettings","btn")+' '+button("CLOSE","closeModal","btn ghost")+'</div><hr style="border-color:var(--line);margin:20px 0"><p>Delete your pilot identity and all SKYFORGE progress saved in this browser. This cannot be undone.</p>'+button("DELETE PILOT ACCOUNT","deleteAccount","btn danger")+'</div>';
 document.body.appendChild(el);$("#graphics").value=state.settings.graphics;$("#units").value=state.settings.units
}
let sim=null,flight=null,keys={},flightLoop=0,simRAF=0,held={},joystick={x:0,y:0};
window.__skyforgeGetFlightState=()=>flight?({...flight,worldX:Number(flight.worldX)||0,worldY:2+(Number(flight.alt)||0)*.003,worldZ:Number(flight.worldZ)||0,atc:{...(window.__skyforgeATCState||{})}}):null;
const controlNames=["PITCH UP","PITCH DOWN","ROLL LEFT","ROLL RIGHT","YAW LEFT","YAW RIGHT","THROTTLE +","THROTTLE −","AIRBRAKE","GEAR","FLAPS","BRAKES","ENGINE","CAMERA","INSTRUMENTS","AUTOPILOT","TRIM +","TRIM −","PAUSE","MISSION"];
function flightStart(mode){if(!localStorage.getItem("skyforge-device-mode-v1")){screen('<div class="screen"><div class="eyebrow">PRE-FLIGHT TUTORIAL / DEVICE SETUP</div><h2>CHOOSE YOUR <em>CONTROLS.</em></h2><p class="muted">Before the sortie starts, tell SKYFORGE which device you are using. Laptop users can fly with keyboard keys; mobile and tablet users keep the touchscreen joystick and buttons.</p><div class="grid two-col" style="margin-top:22px"><button class="panel" id="sfChooseLaptop"><h3>LAPTOP / COMPUTER</h3><p class="muted">Use W, A, S, D, Q, E and system shortcut keys. A compact key guide appears in flight.</p></button><button class="panel" id="sfChooseTouch"><h3>MOBILE / TABLET</h3><p class="muted">Use the virtual joystick, throttle slider and touch control buttons.</p></button></div><p class="muted">Your selection is saved on this device.</p></div>');$("#sfChooseLaptop").onclick=()=>{localStorage.setItem("skyforge-device-mode-v1","laptop");flightStart(mode)};$("#sfChooseTouch").onclick=()=>{localStorage.setItem("skyforge-device-mode-v1","touch");flightStart(mode)};return}disposeScenes();flight={mode,alt:0,speed:0,hasTakenOff:false,phase:"TAKE-OFF",heading:90,pitch:0,roll:0,yaw:0,throttle:0,gear:true,flaps:1,brake:false,engine:true,paused:false,fuel:100,vertical:0,score:0,time:0,landed:false,targets:0,trim:0,external:false,cameraFollow:true,cameraMode:"cockpit",lateralOffset:0,nextGunAt:0,nextMissileAt:0,physicsMode:localStorage.getItem("skyforge-physics-mode")||"advanced",weather:localStorage.getItem("skyforge-weather")||"calm",scenery:localStorage.getItem("skyforge-scenery")||"standard",flightPathAngle:0};flight.aircraftProfile=AIRCRAFT_PROFILES[state.selected]||AIRCRAFT_PROFILES[0];const departureAirport=AIRPORTS.find(a=>a.id===(localStorage.getItem("skyforge-selected-airport")||"tezu"))||AIRPORTS[0];flight.heading=departureAirport.runways[0].heading;flight.airportElevationM=departureAirport.elevationM;flight.airportOriginX=departureAirport.worldX||0;flight.airportOriginZ=departureAirport.worldZ||0;flight.worldX=flight.airportOriginX;flight.worldZ=flight.airportOriginZ;if(mode==="multiplayer"){const spawn=window.__skyforgeMultiplayerSpawn||multiplayerSpawn(window.__skyforgeCloudUid||"guest");flight.multiplayer=true;flight.multiplayerSpawn={x:spawn.x,z:spawn.z};flight.worldX+=spawn.x;flight.worldZ+=spawn.z;flight.alt=1200;flight.speed=420;flight.hasTakenOff=true;flight.phase="AIRBORNE";flight.vertical=0;flight.gear=false;flight.flaps=0;flight.throttle=.78;flight.multiplayerHealth=100;flight.multiplayerScore=0;flight.processedAttacks=new Set();flight.processedResults=new Set();flight.defeated=false;}flight.missionWaypoint=localStorage.getItem("skyforge-active-mission")==="mountain"?{x:flight.airportOriginX,z:flight.airportOriginZ+150,altitudeM:800,label:"VALLEY CHECKPOINT"}:null;renderFlight()}
window.__skyforgeStartFlight=flightStart;
function renderFlight(){const mode=flight.mode;const label={routine:"ROUTINE FLIGHT",airstrike:"AIRSTRIKE CHALLENGE",night:"NIGHT FLYING",route:"AIRPORT-TO-AIRPORT",multiplayer:"GLOBAL AIR COMBAT"}[mode];screen('<div class="screen flight-screen"><div class="flight-header"><div><div class="eyebrow">LIVE SORTIE / '+label+'</div><h2>FLIGHT <em>DECK.</em></h2></div><div class="flight-actions">'+button("Ⅱ PAUSE","pause","btn secondary")+button("EXIT SORTIE","exitFlight","btn ghost")+'</div></div><div class="sf-flight-options"><label>FLIGHT MODEL <select id="physicsMode"><option value="advanced">Advanced aerodynamic model (recommended)</option><option value="classic">Classic flight model (legacy)</option></select></label><label>WEATHER <select id="weatherMode"><option value="calm">Original: Calm / clear</option><option value="cloudy">Cloudy</option><option value="crosswind">Crosswind</option><option value="rain">Rain</option><option value="fog">Fog</option><option value="turbulence">Gusty / turbulence</option></select></label><label>SCENERY <select id="sceneryMode"><option value="standard">Original scenery</option><option value="alpine">Alpine range</option><option value="coastal">Coastal landscape</option><option value="desert">Desert terrain</option><option value="city">City outskirts</option></select></label><label>PAINT SCHEME <select id="paintMode"><option value="default">Original aircraft paint</option><option value="arctic">Arctic white</option><option value="midnight">Midnight blue</option><option value="crimson">Crimson</option><option value="emerald">Emerald</option></select></label><label>WING MARKINGS <select id="markingMode"><option value="none">No markings</option><option value="cyan">Cyan stripe</option><option value="orange">Orange stripe</option><option value="white">White stripe</option></select></label><button class="sf-secondary" id="applyFlightOptions" type="button">APPLY OPTIONS</button><span class="sf-option-note">Original settings remain available. New options apply to this sortie.</span></div><div class="flight-layout"><div class="sim-view"><div id="sim3d" class="sim-canvas"></div><div class="sf-camera-picker"><label for="cameraMode">CAMERA VIEW</label><select id="cameraMode"><option value="cockpit">1 · PILOT / COCKPIT</option><option value="rear">2 · REAR CHASE</option><option value="below">3 · BELOW VIEW</option><option value="top">4 · TOP VIEW</option><option value="front">5 · FRONT / FORWARD FLIGHT VIEW</option><option value="nose">6 · FRONT EXTERNAL (NOSE VIEW)</option></select></div><div class="hud"><div class="hud-col"><div class="hud-box"><span>ALTITUDE MSL</span><b id="hudAlt">300</b> <small>m</small></div><div class="hud-box"><span>AGL</span><b id="hudAgl">300</b> <small>m</small></div><div class="hud-box"><span>AIRSPEED</span><b id="hudSpeed">0</b> <small>km/h</small></div><div class="hud-box"><span>THROTTLE</span><b id="hudThrottle">0</b><small>%</small></div><div class="hud-box sf-combat-score" id="combatScoreBox"><span>MISSION SCORE</span><b id="combatScore">0</b><small>TARGETS <b id="combatTargets">0/5</b></small></div></div><div class="hud-col"><div class="hud-box"><span>HEADING</span><b id="hudHeading">090</b><small>°</small></div><div class="hud-box"><span>MACH</span><b id="hudMach">0.00</b></div><div class="hud-box"><span>VERT. SPEED</span><b id="hudVS">0.0</b><small>m/s</small></div></div></div><div class="crosshair">＋</div>'+(mode==="multiplayer"?'<section id="sfMultiplayerHud" style="position:absolute;top:12px;left:12px;z-index:8;min-width:190px;max-width:260px;padding:12px;background:rgba(3,13,25,.88);border:1px solid #3d7185;border-radius:10px;color:#e9f7ff;font:12px Arial"><b style="letter-spacing:1px">MULTIPLAYER COMBAT</b><div style="margin-top:8px">YOUR HEALTH <strong id="sfMpHealth">100%</strong></div><div style="height:8px;background:#334653;border-radius:8px;margin:5px 0 9px"><div id="sfMpHealthBar" style="height:8px;width:100%;background:#57d69a;border-radius:8px"></div></div><div>YOUR SCORE <strong id="sfMpScore">0</strong></div><div id="sfMpOpponents" style="margin-top:8px">Waiting for opponents…</div><small style="display:block;margin-top:7px;color:#a9c3d4">SPACE: GUN · R: MISSILE</small></section>':'')+'<div id="missionBanner" class="mission-banner">ENGINE READY · INCREASE THROTTLE TO BEGIN TAXI</div></div><aside class="flight-sidebar"><div class="telemetry-panel"><div class="panel-title">FLIGHT TELEMETRY</div><div class="telemetry-grid"><div><span>G-FORCE</span><b id="gForce">1.0 G</b></div><div><span>ANGLE OF ATTACK</span><b id="aoa">0°</b></div><div><span>ENGINE RPM</span><b id="rpm">0</b></div><div><span>FUEL</span><b id="fuel">100%</b></div><div><span>GEAR / FLAPS</span><b id="gearState">DOWN / 1</b></div><div><span>STATUS</span><b id="status">READY</b></div></div><div class="throttle-control" style="margin-top:13px"><div class="throttle-label"><span>THROTTLE</span><b id="throttleText">0%</b></div><input id="throttle" type="range" min="0" max="100" value="0"></div></div><div class="control-pad"><h4>VIRTUAL JOYSTICK / PITCH + ROLL</h4><p class="muted sf-joystick-help">PULL DOWN = NOSE UP · PUSH UP = NOSE DOWN</p><div class="joystick-wrap"><div id="joystick" class="joystick"><div class="stick" id="stick"></div></div></div></div><div class="control-pad"><h4>FLIGHT CONTROL SURFACES</h4><div class="control-grid">'+["PITCH UP","PITCH DN","ROLL L","ROLL R","YAW L","YAW R"].map((x,i)=>'<button class="control-btn" data-hold="'+["pitchUp","pitchDown","rollLeft","rollRight","yawLeft","yawRight"][i]+'">'+x+'</button>').join("")+'</div></div><div class="control-pad"><h4>AIRCRAFT SYSTEMS</h4><div class="control-grid">'+["AIRBRAKE","GEAR","FLAPS","BRAKES","ENGINE","CAMERA","INSTR.","AUTOPILOT","TRIM +","TRIM −","THR +","THR −","PAUSE","MISSION","MISSILE ∞","GUN ∞"].map((x,i)=>'<button class="control-btn" data-system="'+["airbrake","gear","flaps","brakes","engine","camera","instruments","autopilot","trimUp","trimDown","throttleUp","throttleDown","pause","mission","practiceMissile","practiceGun"][i]+'">'+x+'</button>').join("")+'</div></div></aside></div><div class="instrument-row"><span class="mini-instrument">PITCH <b id="pitchVal">0°</b></span><span class="mini-instrument">ROLL <b id="rollVal">0°</b></span><span class="mini-instrument">WIND <b>CALM</b></span><span class="mini-instrument">MISSION <b>'+label+'</b></span></div></div>',"screen flight-screen");
 sim=createScene($("#sim3d"),{follow:true,night:mode==="night",targets:mode==="airstrike",route:mode==="route",low:state.settings.graphics==="low",jetColor:aircraft[state.selected][5],scenery:flight.scenery,airport:localStorage.getItem("skyforge-selected-airport")||"tezu"});if(sim){sim.camera.position.set(0,4,10);sim.jet.position.set(0,2,6);sim.jet.rotation.y=Math.PI;applyLivery(sim.jet,readLivery(),aircraft[state.selected][5]);loadRealAircraft(sim,aircraft[state.selected][5],state.selected);applySceneryPreset(sim.scene,flight.scenery);applyWeatherVisuals(sim.scene,flight.weather);sceneInstances.push(sim.cleanup)}
 if(mode!=="airstrike")$("#combatScoreBox")?.remove();$("#physicsMode").value=flight.physicsMode;$("#weatherMode").value=flight.weather;$("#sceneryMode").value=flight.scenery;$("#paintMode").value=readLivery().paint;$("#markingMode").value=readLivery().marking;
 $("#applyFlightOptions").onclick=()=>{flight.physicsMode=$("#physicsMode").value;flight.weather=$("#weatherMode").value;flight.scenery=$("#sceneryMode").value;localStorage.setItem("skyforge-physics-mode",flight.physicsMode);localStorage.setItem("skyforge-weather",flight.weather);localStorage.setItem("skyforge-scenery",flight.scenery);const livery={paint:$("#paintMode").value,marking:$("#markingMode").value};localStorage.setItem(LIVERY_STORE,JSON.stringify(livery));applySceneryPreset(sim?.scene,flight.scenery);applyWeatherVisuals(sim?.scene,flight.weather);applyLivery(sim?.jet,livery,aircraft[state.selected][5]);if(flight.physicsMode==="classic"&&flight.weather!=="calm")toast("Weather visuals active. Select Advanced model for weather-driven flight physics.");else toast("Options applied: "+flight.physicsMode+" · "+flight.weather)};
 $("#cameraMode").value=flight.cameraMode;$("#cameraMode").onchange=e=>{flight.cameraMode=e.target.value;toast("Camera: "+e.target.selectedOptions[0].text)};
 bindFlightControls();runFlightLoop();
}
function bindHold(){ $$("[data-hold]").forEach(b=>{const k=b.dataset.hold;const on=e=>{e.preventDefault();held[k]=true;b.classList.add("held")};const off=e=>{e.preventDefault();held[k]=false;b.classList.remove("held")};b.addEventListener("pointerdown",on);["pointerup","pointercancel","pointerleave"].forEach(ev=>b.addEventListener(ev,off))})}
function fireMultiplayerAttack(kind){
 const f=flight;if(!f||f.mode!=="multiplayer"||f.defeated)return;
 const now=Date.now();if(now<(f.nextCombatAt||0))return;
 f.nextCombatAt=now+(kind==="missile"?1100:220);
 if(!window.__skyforgeCloudPublishAttack){toast("Multiplayer connection is not ready.");return}
 window.__skyforgeCloudPublishAttack(kind,{x:f.worldX||0,z:f.worldZ||0},f.heading);
 toast(kind==="missile"?"MISSILE LAUNCHED":"GUN BURST");
}
function fireTrainingAmmo(kind){
 if(flight?.mode==="multiplayer"){fireMultiplayerAttack(kind);return}
 if(!flight||flight.mode!=="airstrike"){toast("Practice ammunition is available in the fictional Airstrike Challenge.");return}
 const target=sim?.targets?.find(t=>!t.userData.hit&&!t.userData.pending);if(!target||!sim?.scene||!sim?.jet){if(sim?.targets?.every(t=>t.userData.hit))toast("All five training drones have been tagged.");return}
 target.userData.pending=true;
 const forward=new THREE.Vector3(0,0,1).applyQuaternion(sim.jet.getWorldQuaternion(new THREE.Quaternion())).normalize();const origin=sim.jet.position.clone().addScaledVector(forward,2.25).add(new THREE.Vector3(0,kind==="missile"?-.02:-.08,0));
 const destination=target.getWorldPosition(new THREE.Vector3()),direction=destination.clone().sub(origin).normalize();
 const projectile=new THREE.Group();projectile.name=kind==="missile"?"SF training missile":"SF gun tracer";
 if(kind==="missile"){
  const body=new THREE.Mesh(new THREE.CylinderGeometry(.075,.09,.92,10),new THREE.MeshStandardMaterial({color:0xb9c7d1,metalness:.72,roughness:.28}));projectile.add(body);
  const nose=new THREE.Mesh(new THREE.ConeGeometry(.09,.28,10),new THREE.MeshStandardMaterial({color:0xf0f3f5,metalness:.45,roughness:.24}));nose.position.y=.59;projectile.add(nose);
  for(const side of [-1,1]){const fin=new THREE.Mesh(new THREE.BoxGeometry(.28,.035,.16),new THREE.MeshStandardMaterial({color:0x687d8e,metalness:.55,roughness:.4}));fin.position.set(side*.13,-.28,0);projectile.add(fin)}
  const flame=new THREE.Mesh(new THREE.ConeGeometry(.13,.7,9),new THREE.MeshBasicMaterial({color:0xff8b37,transparent:true,opacity:.92,depthWrite:false}));flame.rotation.x=Math.PI;flame.position.y=-.76;projectile.add(flame);projectile.userData.flame=flame;
 }else{
  const tracer=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,.85,6),new THREE.MeshBasicMaterial({color:0x8ff7ff,toneMapped:false}));projectile.add(tracer);
  const glow=new THREE.Mesh(new THREE.SphereGeometry(.07,8,8),new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false}));glow.position.y=.38;projectile.add(glow);
 }
 projectile.position.copy(origin);projectile.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction);sim.scene.add(projectile);
 const distance=origin.distanceTo(destination);sim.projectiles.push({kind,mesh:projectile,target,origin,destination,direction,elapsed:0,duration:Math.max(kind==="missile"?.9:.55,distance/(kind==="missile"?58:115))});
}
function addTrainingImpact(target,kind){
 if(!sim?.scene||!sim.effects)return;const group=new THREE.Group();group.position.copy(target.getWorldPosition(new THREE.Vector3()));
 const core=new THREE.Mesh(new THREE.SphereGeometry(.42,10,8),new THREE.MeshBasicMaterial({color:kind==="missile"?0xff9a45:0x73f3ff,transparent:true,opacity:.95,depthWrite:false}));group.add(core);
 const ring=new THREE.Mesh(new THREE.TorusGeometry(.65,.08,7,24),new THREE.MeshBasicMaterial({color:0xffd18a,transparent:true,opacity:.9,depthWrite:false}));group.add(ring);
 const sparks=[];for(let i=0;i<8;i++){const spark=new THREE.Mesh(new THREE.SphereGeometry(.075,6,5),new THREE.MeshBasicMaterial({color:i%2?0xffb45f:0x8feeff,transparent:true,opacity:1,toneMapped:false}));spark.position.set(Math.cos(i*Math.PI/4)*.3,Math.sin(i*Math.PI/4)*.3,0);group.add(spark);sparks.push({mesh:spark,velocity:new THREE.Vector3(Math.cos(i*Math.PI/4),Math.sin(i*Math.PI/4),((i%3)-1)*.45).multiplyScalar(5)})}
 sim.scene.add(group);sim.effects.push({group,core,ring,sparks,age:0,duration:.72});
 target.userData.pending=false;target.userData.hit=true;target.material.color.set(0x64df9a);target.material.emissive.set(0x123c26);target.children.forEach(child=>{if(child.material?.color)child.material.color.set(0x65e7a3);if(child.isPointLight)child.color.set(0x65e7a3)});
 const award=scoreTrainingHit(flight,kind);toast((kind==="missile"?"MISSILE IMPACT":"GUN HIT")+" · TARGET "+flight.targets+"/5 · +"+award+" SCORE");renderTelemetry();
}
function updateTrainingVisuals(dt){
 if(!sim)return;
 for(let i=sim.projectiles.length-1;i>=0;i--){const p=sim.projectiles[i];p.elapsed+=dt;const t=Math.min(1,p.elapsed/p.duration);p.mesh.position.lerpVectors(p.origin,p.destination,t);if(p.kind==="missile"&&p.mesh.userData.flame)p.mesh.userData.flame.scale.setScalar(.8+Math.sin(p.elapsed*34)*.22);if(t>=1){sim.scene.remove(p.mesh);p.mesh.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose()});sim.projectiles.splice(i,1);addTrainingImpact(p.target,p.kind)}}
 for(let i=sim.effects.length-1;i>=0;i--){const fx=sim.effects[i];fx.age+=dt;const t=Math.min(1,fx.age/fx.duration);fx.core.scale.setScalar(1+t*3);fx.core.material.opacity=1-t;fx.ring.scale.setScalar(1+t*3);fx.ring.material.opacity=1-t;for(const s of fx.sparks){s.mesh.position.addScaledVector(s.velocity,dt);s.mesh.material.opacity=1-t}if(t>=1){sim.scene.remove(fx.group);fx.group.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose()});sim.effects.splice(i,1)}}
}
function bindFlightControls(){
 bindHold();$("#throttle").oninput=e=>{flight.throttle=Number(e.target.value)/100};
 const map={airbrake:()=>flight.airbrake=!flight.airbrake,gear:()=>{const previous=flight.gear;flight.gear=!flight.gear;flight.gearTransition={from:previous,to:flight.gear,start:performance.now()};},flaps:()=>flight.flaps=(flight.flaps+1)%4,brakes:()=>flight.brake=!flight.brake,engine:()=>flight.engine=!flight.engine,camera:()=>{flight.external=!flight.external;toast(flight.external?"External camera":"Cockpit chase view")},instruments:()=>{$$(".hud").forEach(x=>x.classList.toggle("hidden"))},autopilot:()=>flight.autopilot=!flight.autopilot,trimUp:()=>flight.trim=Math.min(10,flight.trim+1),trimDown:()=>flight.trim=Math.max(-10,flight.trim-1),throttleUp:()=>flight.throttle=Math.min(1,flight.throttle+.1),throttleDown:()=>flight.throttle=Math.max(0,flight.throttle-.1),pause:()=>pauseFlight(),mission:()=>toast("Mission: "+flight.mode+" · Complete the flight and land safely."),practiceMissile:()=>{if(flight.mode==="multiplayer"){fireMultiplayerAttack("missile")}else if(flight.time>=(flight.nextMissileAt||0)){fireTrainingAmmo("missile");flight.nextMissileAt=flight.time+1.1}},practiceGun:()=>{}};
 $$("[data-system]").forEach(b=>b.onclick=()=>{const f=map[b.dataset.system];if(f)f();if(b.dataset.system==="gear"||b.dataset.system==="flaps"||b.dataset.system==="engine"||b.dataset.system==="brakes")toast(b.dataset.system.toUpperCase()+" UPDATED")});
 const gunButton=$('[data-system="practiceGun"]');if(gunButton){gunButton.addEventListener("pointerdown",()=>{held.practiceGun=true;if(flight?.mode==="airstrike"&&flight.time>=(flight.nextGunAt||0)){fireTrainingAmmo("gun");flight.nextGunAt=flight.time+.14}else if(flight?.mode==="multiplayer"){fireMultiplayerAttack("gun")}else if(flight?.mode!=="airstrike")toast("Gun practice is available in the Airstrike Challenge or Multiplayer.")});["pointerup","pointerleave","pointercancel"].forEach(ev=>gunButton.addEventListener(ev,()=>{held.practiceGun=false}))}
 const joy=$("#joystick"),stick=$("#stick");let active=false;
 const move=e=>{if(!active)return;const r=joy.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),lim=38;joystick.x=Math.max(-1,Math.min(1,dx/lim));joystick.y=Math.max(-1,Math.min(1,dy/lim));stick.style.left=(50+joystick.x*35)+"%";stick.style.top=(50+joystick.y*35)+"%"};
 joy.onpointerdown=e=>{active=true;joy.setPointerCapture(e.pointerId);move(e)};joy.onpointermove=move;joy.onpointerup=joy.onpointercancel=()=>{active=false;joystick={x:0,y:0};stick.style.left="50%";stick.style.top="50%"};
 window.onkeydown=e=>{const key=e.key.toLowerCase();keys[key]=true;if([" ","arrowup","arrowdown","arrowleft","arrowright"].includes(key))e.preventDefault();if(e.key==="Escape")pauseFlight();if((flight?.mode==="airstrike"||flight?.mode==="multiplayer")&&key==="r"&&!e.repeat&&flight.time>=(flight.nextMissileAt||0)){fireTrainingAmmo("missile");flight.nextMissileAt=flight.time+1.1}};
 window.onkeyup=e=>{keys[e.key.toLowerCase()]=false;if(e.key===" ")held.practiceGun=false};
}
function updateFlightCamera(dt=1/60){
 if(!flight||!sim?.camera||!sim?.jet)return;
 const j=sim.jet,mode=flight.cameraMode||"cockpit",local=(x,y,z)=>j.localToWorld(new THREE.Vector3(x,y,z));let eye,target;
 // Local +Z is the fighter nose. Each view now has an explicit forward direction.
 if(mode==="cockpit"){eye=local(0,.59,.08);target=local(0,.52,34)}
 else if(mode==="rear"){eye=local(0,2.6,-11);target=local(0,.2,1.5)}
 else if(mode==="below"){eye=local(0,-8,-2);target=local(0,0,0)}
 else if(mode==="top"){eye=local(0,13,-1);target=local(0,0,0)}
 else if(mode==="front"||mode==="forward"){eye=local(0,1.15,4.1);target=local(0,.95,45)}
 else if(mode==="nose"){eye=local(0,2.2,13);target=local(0,.05,0)}
 else{eye=local(0,2.2,13);target=local(0,.05,0)}
 const cameraBlend=1-Math.exp(-12*Math.max(0,dt));sim.camera.position.lerp(eye,cameraBlend);const desiredUp=new THREE.Vector3(0,1,0).applyQuaternion(j.quaternion);sim.camera.userData.sfSmoothedUp??=desiredUp.clone();sim.camera.userData.sfSmoothedUp.lerp(desiredUp,cameraBlend).normalize();sim.camera.up.copy(sim.camera.userData.sfSmoothedUp);sim.camera.userData.sfLookTarget??=target.clone();sim.camera.userData.sfLookTarget.lerp(target,cameraBlend);sim.camera.lookAt(sim.camera.userData.sfLookTarget);
}
function createRemotePilotLabel(name){
 const canvas=document.createElement("canvas");canvas.width=512;canvas.height=128;
 const ctx=canvas.getContext("2d");ctx.fillStyle="rgba(3,13,24,.82)";ctx.fillRect(8,12,496,104);
 ctx.strokeStyle="#54d9e8";ctx.lineWidth=5;ctx.strokeRect(8,12,496,104);
 ctx.fillStyle="#e8f8ff";ctx.font="bold 42px Arial";ctx.textAlign="center";ctx.textBaseline="middle";
 ctx.fillText(String(name||"GUEST PILOT").slice(0,22).toUpperCase(),256,64);
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
 const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,transparent:true,depthTest:false}));
 sprite.scale.set(5.2,1.3,1);sprite.position.set(0,3.1,0);return sprite;
}
function updateMultiplayerCombat(){
 const f=flight;if(!f||f.mode!=="multiplayer")return;
 const peers=window.__skyforgeRemotePilots||[],now=Date.now();
 if(!f.processedAttacks)f.processedAttacks=new Set();
 if(!f.processedResults)f.processedResults=new Set();
 for(const peer of peers){
  const event=peer.combatEvent;
  if(event?.id&&!f.processedAttacks.has(event.id)){
   f.processedAttacks.add(event.id);
   if(!f.defeated&&now-Number(event.at||0)<5000&&now>=Number(event.at||0)){
    const attacker={x:Number(event.origin?.x)||0,z:Number(event.origin?.z)||0,heading:Number(event.heading)||0};
    const victim={x:Number(f.worldX)||0,z:Number(f.worldZ)||0};
    if(isMultiplayerHit(attacker,victim)){
     const hit=applyMultiplayerDamage(f.multiplayerHealth,event.kind);
     f.multiplayerHealth=hit.health;
     window.__skyforgeCloudPublishCombatState?.({health:f.multiplayerHealth,score:f.multiplayerScore||0});
     toast("ENEMY "+String(event.kind||"WEAPON").toUpperCase()+" HIT · "+hit.damage+" DAMAGE");
     if(hit.defeated){
      f.defeated=true;f.engine=false;f.throttle=0;f.multiplayerScore=0;f.multiplayerRespawnAt=now+5000;
      window.__skyforgeCloudPublishCombatResult?.(peer.id);
      window.__skyforgeCloudPublishCombatState?.({health:0,score:0});
      toast("AIRCRAFT DESTROYED · OPPONENT SCORES 1 · RESPAWNING");
     }
    }
   }
  }
  const result=peer.combatResult;
  if(result?.id&&!f.processedResults.has(result.id)){
   f.processedResults.add(result.id);
   if(result.winnerUid===window.__skyforgeCloudUid&&now-Number(result.at||0)<10000){
    f.multiplayerScore=multiplayerScoreAfterResult(f.multiplayerScore,"win");
    window.__skyforgeCloudPublishCombatState?.({health:f.multiplayerHealth,score:f.multiplayerScore});
    toast("KILL CONFIRMED · SCORE "+f.multiplayerScore);
   }
  }
 }
 if(f.defeated&&now>=(f.multiplayerRespawnAt||Infinity)){
  const spawn=f.multiplayerSpawn||multiplayerSpawn(window.__skyforgeCloudUid||"guest");
  f.worldX=f.airportOriginX+spawn.x;f.worldZ=f.airportOriginZ+spawn.z;f.alt=1200;f.speed=420;f.vertical=0;f.pitch=0;f.roll=0;f.engine=true;f.throttle=.78;f.gear=false;f.flaps=0;f.multiplayerHealth=100;f.defeated=false;f.phase="AIRBORNE";
  window.__skyforgeCloudPublishCombatState?.({health:100,score:f.multiplayerScore||0});
  toast("AIRCRAFT RESPAWNED · HEALTH RESTORED");
 }
}
function renderMultiplayerHUD(){
 const f=flight;if(!f||f.mode!=="multiplayer")return;
 const health=Math.max(0,Math.min(100,Number(f.multiplayerHealth??100)));
 const value=$("#sfMpHealth");if(value)value.textContent=health+"%";
 const bar=$("#sfMpHealthBar");if(bar){bar.style.width=health+"%";bar.style.background=health>55?"#57d69a":health>25?"#f0bf55":"#ed6262"}
 const score=$("#sfMpScore");if(score)score.textContent=String(f.multiplayerScore||0);
 const opponents=$("#sfMpOpponents");if(opponents){const peers=(window.__skyforgeRemotePilots||[]);opponents.innerHTML=peers.length?peers.map(p=>'<div style="margin-top:5px;border-top:1px solid #34505f;padding-top:5px">'+String(p.displayName||"Pilot").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]))+' · HP <b>'+Math.max(0,Math.min(100,Number(p.health??100)))+'%</b> · SCORE <b>'+Math.max(0,Number(p.score)||0)+'</b></div>').join(""):"Waiting for opponents…"}
}
function updateRemotePilots(dt=1/60){
 if(!sim?.scene)return;
 if(!sim.remotePilots)sim.remotePilots=new Map();
 const peers=(window.__skyforgeRemotePilots||[]).slice(0,24),active=new Set();
 const blend=1-Math.exp(-Math.max(.001,Math.min(.1,dt))*5);
 for(const peer of peers){
  const pose=peer.pose;if(!pose||Date.now()-Number(pose.updatedAt||0)>7000)continue;
  active.add(peer.id);let aircraft=sim.remotePilots.get(peer.id);
  if(!aircraft){
   aircraft=makeJet(0x4aa7bb,Number(pose.aircraftIndex)||0);aircraft.scale.setScalar(.52);aircraft.userData.remotePilot=true;aircraft.userData.aircraftIndex=Number(pose.aircraftIndex)||0;
   aircraft.userData.nameLabel=createRemotePilotLabel(peer.displayName);aircraft.add(aircraft.userData.nameLabel);
   aircraft.userData.targetPosition=new THREE.Vector3();aircraft.userData.targetYaw=0;
   sim.scene.add(aircraft);sim.remotePilots.set(peer.id,aircraft);
   const remoteHolder={scene:sim.scene,jet:aircraft,renderer:sim.renderer};
   loadRealAircraft(remoteHolder,0x4aa7bb,Number(pose.aircraftIndex)||0,(old,root)=>{
    root.scale.copy(old.scale);root.userData.remotePilot=true;root.userData.aircraftIndex=Number(pose.aircraftIndex)||0;
    root.userData.nameLabel=old.userData.nameLabel;if(root.userData.nameLabel)root.add(root.userData.nameLabel);
    root.userData.targetPosition=old.userData.targetPosition;root.userData.targetYaw=old.userData.targetYaw;
    sim.remotePilots.set(peer.id,root);
   });
  }
  if(aircraft.userData.aircraftIndex!==(Number(pose.aircraftIndex)||0)){sim.scene.remove(aircraft);aircraft=makeJet(0x4aa7bb,Number(pose.aircraftIndex)||0);aircraft.scale.setScalar(.52);aircraft.userData.remotePilot=true;aircraft.userData.aircraftIndex=Number(pose.aircraftIndex)||0;aircraft.userData.nameLabel=createRemotePilotLabel(peer.displayName);aircraft.add(aircraft.userData.nameLabel);aircraft.userData.targetPosition=new THREE.Vector3();aircraft.userData.targetYaw=0;sim.scene.add(aircraft);sim.remotePilots.set(peer.id,aircraft)}
  aircraft.userData.targetPosition.set((Number(pose.x)||0)-(Number(flight?.worldX)||0),(Number(pose.y)||2)-(2+(Number(flight?.alt)||0)*.003),(Number(pose.z)||0)-(Number(flight?.worldZ)||0)+6);
  aircraft.userData.targetYaw=Math.PI+(Number(pose.heading)||0)*Math.PI/180*.1;
  aircraft.position.lerp(aircraft.userData.targetPosition,blend);
  const yaw=aircraft.rotation.y,target=aircraft.userData.targetYaw;
  const delta=Math.atan2(Math.sin(target-yaw),Math.cos(target-yaw));
  aircraft.rotation.y=yaw+delta*blend;aircraft.rotation.z=0;
  aircraft.userData.nameLabel.visible=flight?.cameraMode!=="cockpit";
 }
 updateMultiplayerCombat();
 for(const [id,aircraft] of sim.remotePilots){
  if(!active.has(id)){sim.scene.remove(aircraft);aircraft.traverse?.(node=>{node.geometry?.dispose?.();if(node.material){for(const value of Object.values(node.material))value?.isTexture&&value.dispose?.();node.material.dispose?.()}});sim.remotePilots.delete(id)}
 }
}

function runFlightLoop(){cancelAnimationFrame(simRAF);if(!sim?.setFrameCallback)return;const advancePhysics=createFrameStepper(dt=>{if(flight&&!flight.paused)stepFlight(dt)},{fixedStep:1/60,maxFrameDelta:.05,maxSteps:4});sim.setFrameCallback((dt)=>{if(!flight||flight.paused)return;advancePhysics(dt);if(!flight||!sim)return;const groundTravel=flight.speed*dt*.012;
 if(groundTravel>0){
  if(sim.runwayGroup){sim.runwayGroup.position.z+=groundTravel;if(sim.runwayGroup.position.z>85)sim.runwayGroup.position.z-=170}
  if(sim.airportDetails){sim.airportDetails.position.z+=groundTravel;if(sim.airportDetails.position.z>85)sim.airportDetails.position.z-=170}
  if(sim.naturalBackdrop){sim.naturalBackdrop.position.z+=groundTravel*.35;if(sim.naturalBackdrop.position.z>140)sim.naturalBackdrop.position.z-=360}
 }
 if(sim.route&&flight.mode==="route"){for(const gate of sim.route.markers){if(gate.visible){gate.position.z+=flight.speed*dt*.035;if(gate.position.z>7){gate.visible=false;sim.route.passed++;flight.score+=150;toast("Navigation gate "+sim.route.passed+"/3 passed · +150 score")}}}sim.route.destination.position.z+=flight.speed*dt*.035}
 if(flight.mode==="airstrike"&&(keys[" "]||held.practiceGun)&&flight.time>=(flight.nextGunAt||0)){fireTrainingAmmo("gun");flight.nextGunAt=flight.time+.14}updateTrainingVisuals(dt);updateEngineEffects();updateFlightCamera(dt);updateRemotePilots(dt);window.__skyforgeCloudPublishPose?.({x:flight.worldX||0,y:2+(flight.alt||0)*.003,z:flight.worldZ||0,heading:flight.heading,speed:flight.speed,altitude:flight.alt,aircraftIndex:state.selected,health:flight.multiplayerHealth??100,score:flight.multiplayerScore||0});renderTelemetry();});}
function updateMissionTracking(f,previousHeading){
 f.maxAltitude=Math.max(Number(f.maxAltitude)||0,Number(f.alt)||0);
 f.maxBank=Math.max(Number(f.maxBank)||0,Math.abs(Number(f.roll)||0));
 if(f.hasTakenOff&&f.alt>=250)f.terrainClearanceEstablished=true;
 if(f.terrainClearanceEstablished&&!f.navigationReached&&f.alt<250)f.terrainClearanceLost=true;
 if(f.turnCompleted&&Math.abs(Number(f.roll)||0)<12&&Math.abs(Number(f.pitch)||0)<8)f.pitchRecovered=true;
 const signedDelta=((Number(f.heading)-Number(previousHeading)+540)%360)-180;
 if(Math.abs(Number(f.roll)||0)>12&&Math.abs(signedDelta)>.01){
  const direction=Math.sign(signedDelta);
  if(!f.turnDirection||direction!==f.turnDirection){f.turnDirection=direction;f.turnProgress=0}
  else f.turnProgress=(Number(f.turnProgress)||0)+Math.abs(signedDelta);
  if(f.turnProgress>=330)f.turnCompleted=true;
 }
 if(f.missionWaypoint){const wpDistance=Math.hypot(Number(f.missionWaypoint.x)-Number(f.worldX),Number(f.missionWaypoint.z)-Number(f.worldZ));f.waypointDistanceM=wpDistance*20;if(wpDistance<18&&f.alt>=250&&f.alt<=15000)f.navigationReached=true;}
 if(localStorage.getItem("skyforge-active-mission")==="emergency"&&f.hasTakenOff&&f.alt>80&&!f.emergencyTriggered){
  f.engine=false;f.throttle=0;f.emergencyTriggered=true;toast("SIMULATED ENGINE FAILURE · DECLARE MAYDAY TO TRAINING ATC");
 }
}
function stepFlight(dt){
 const f=flight;if(!f.engine)f.throttle=Math.max(0,f.throttle-dt*.12);
 const k=held, key=(name)=>!!keys[name];
 if(f.mode==="multiplayer"&&(key(" ")||k.practiceGun))fireMultiplayerAttack("gun");
 // Screen-space Y grows downward: pull the stick down toward the pilot for nose-up; push it up for nose-down.
 const pitchInput=pitchCommand({pullBack:!!(k.pitchUp||key("w")||key("arrowup")),pushForward:!!(k.pitchDown||key("s")||key("arrowdown")),joystickY:joystick.y});
 const rollInput=(k.rollRight||key("d")||key("arrowright")?1:0)-(k.rollLeft||key("a")||key("arrowleft")?1:0)+joystick.x;
 const yawInput=(k.yawRight||key("e")?1:0)-(k.yawLeft||key("q")?1:0);
 if(!f.autopilot){if(f.physicsMode!=="advanced"){f.pitch=THREE.MathUtils.clamp(f.pitch+pitchInput*dt*32,-35,35);f.roll=THREE.MathUtils.clamp(f.roll+rollInput*dt*55,-65,65)}f.yaw+=yawInput*dt*25}
 else{f.pitch*=.97;f.roll*=.97}
 if(sim?.jet)updateGearVisuals(sim.jet,f);
 if(f.physicsMode==="advanced"){if(key("shift"))f.throttle=Math.min(1,f.throttle+dt*.3);if(key("control"))f.throttle=Math.max(0,f.throttle-dt*.3);const previousHeading=f.heading;stepAdvancedFlight(f,dt,{pitchInput:f.autopilot?0:pitchInput,rollInput:f.autopilot?0:rollInput,yawInput:f.autopilot?0:yawInput,sim,takeoffAllowed:!!window.__skyforgeATCState?.takeoffClearance});updateMissionTracking(f,previousHeading);{const h=f.heading*Math.PI/180,ds=(f.speed/3.6)*dt*.05;f.worldX=(f.worldX||0)+Math.sin(h)*ds;f.worldZ=(f.worldZ||0)+Math.cos(h)*ds}updateRemotePilots(dt);if(updateGroundState(dt))return;return}
 if(key("shift"))f.throttle=Math.min(1,f.throttle+dt*.3);if(key("control"))f.throttle=Math.max(0,f.throttle-dt*.3);
 const brakingOnGround=f.brake&&f.alt<3;if(brakingOnGround){f.throttle=0;f.speed=Math.max(0,f.speed-dt*groundBrakingRate(f.speed,{wheelBrake:true,airbrake:!!f.airbrake}))}else{const aircraftTopSpeed=(Number(f.aircraftProfile?.cruiseKmh)||650)*1.18;const speedTarget=f.engine?f.throttle*aircraftTopSpeed:0;f.speed+=(speedTarget-f.speed)*dt*.22;if(f.airbrake&&f.alt<3)f.speed=Math.max(0,f.speed-dt*groundBrakingRate(f.speed,{airbrake:true}))}
 const lift=Math.max(0,(f.speed-110)/300)*Math.max(.15,Math.cos(f.pitch*Math.PI/180));
 if(f.alt<=.01){const rotateSpeed=(Number(f.aircraftProfile?.stallKmh)||175)*1.12;if(f.speed<rotateSpeed||f.pitch<4||!f.gear||Number(f.flaps)<1||!window.__skyforgeATCState?.takeoffClearance)f.vertical=0;else f.vertical=Math.max(0,(f.speed-rotateSpeed)*.045+(f.pitch-3)*.12)}
 else f.vertical=(f.pitch/35)*Math.max(0,f.speed/90)*1.7+(lift-.7)*2.0;
 if(f.speed<110&&f.alt>.01)f.vertical=Math.min(f.vertical,-2.5);
 const nextAltitude=f.alt+f.vertical*dt*5;f.alt=Math.max(0,Math.min(MAX_FLIGHT_ALTITUDE_M,nextAltitude));if(f.alt>=MAX_FLIGHT_ALTITUDE_M&&f.vertical>0)f.vertical=0;if(f.alt>15)f.hasTakenOff=true;if(f.hasTakenOff&&f.alt<5)f.phase="LANDING";else if(f.hasTakenOff)f.phase="AIRBORNE";
 const previousHeading=f.heading;f.heading=(f.heading+f.roll*dt*.38+f.yaw*dt+360)%360;updateMissionTracking(f,previousHeading);{const h=f.heading*Math.PI/180,ds=(f.speed/3.6)*dt*.05;f.worldX=(f.worldX||0)+Math.sin(h)*ds;f.worldZ=(f.worldZ||0)+Math.cos(h)*ds}
 f.fuel=Math.max(0,f.fuel-dt*(.012+f.throttle*.045));
 f.time+=dt;f.score+=dt*(f.speed>170?1:0);
 
 if(sim){const j=sim.jet;updateGearVisuals(j,f);j.position.y=2+f.alt*.003;j.rotation.z=-f.roll*Math.PI/180*.45;// Positive pitch is nose-up; the aircraft model points along local +Z.
 j.rotation.x=-f.pitch*Math.PI/180*.35;j.rotation.y=Math.PI+f.heading*Math.PI/180*.1;
 }
 updateRemotePilots(dt);window.__skyforgeCloudPublishPose?.({x:flight.worldX||0,y:2+(flight.alt||0)*.003,z:flight.worldZ||0,heading:flight.heading,speed:flight.speed,altitude:flight.alt,aircraftIndex:state.selected,health:flight.multiplayerHealth??100,score:flight.multiplayerScore||0});
 if(updateGroundState(dt))return;
}
function updateGroundState(dt){
 const f=flight;if(!f)return true;if(classifyImpact(f)==="terrain-impact"){crashFlight("TERRAIN IMPACT — EXCESSIVE DESCENT RATE CLOSE TO THE GROUND");return true}const runwayHeading={tezu:90,highland:40,coast:180,desert:130,carrier:90}[localStorage.getItem("skyforge-selected-airport")||"tezu"]||90;updateLateralPosition(f,dt,runwayHeading);if(sim?.jet)sim.jet.position.x=f.lateralOffset||0;
 const airportId=localStorage.getItem("skyforge-selected-airport")||"tezu";const maxTouchdownSpeed=airportId==="carrier"?320:Math.max(240,(Number(f.aircraftProfile?.stallKmh)||175)*1.65);const contact=classifyLandingSafety(f,{runwayHalfWidth:airportId==="carrier"?14:6.5,landingClearance:!!window.__skyforgeATCState?.landingClearance,maxTouchdownSpeed,maxSinkRate:8,runwayHeading,maxHeadingError:airportId==="carrier"?8:25});
 if(contact==="gear-up"){crashFlight("LANDING GEAR RETRACTED AT TOUCHDOWN");return true}
 if(contact==="off-runway"){crashFlight("AIRCRAFT TOUCHED DOWN OUTSIDE THE RUNWAY");return true}
 if(contact==="unauthorized"){crashFlight("UNAUTHORIZED LANDING — ATC LANDING CLEARANCE REQUIRED");return true}
 if(contact==="misaligned"){crashFlight("UNSTABLE LANDING — AIRCRAFT NOT ALIGNED WITH RUNWAY");return true}
 if(contact==="hard-landing"){crashFlight("HARD LANDING — EXCESSIVE DESCENT RATE AT TOUCHDOWN");return true}
 if(contact==="excessive-speed"){crashFlight("EXCESSIVE TOUCHDOWN SPEED — RUNWAY OVERRUN RISK");return true}
 if(contact==="safe"&&!f.touchdown){f.touchdown={validRunway:true,speed:f.speed,heading:f.heading,vertical:f.vertical,gear:f.gear,lateralOffset:Math.abs(f.lateralOffset||0)};}
 if(contact==="safe"&&f.speed<85&&f.time>12){finishFlight();return true}
 return false;
}
function crashFlight(reason){
 if(!flight||flight.crashed)return;const f=flight;f.crashed=true;f.paused=true;cancelAnimationFrame(simRAF);const mode=f.mode;disposeScenes();flight=null;keys={};held={};joystick={x:0,y:0};
 screen('<div class="screen" style="text-align:center;padding-top:8vh"><div class="eyebrow" style="justify-content:center;color:var(--red)">FLIGHT SAFETY SYSTEM / CRASH REPORT</div><div style="font-size:76px;color:var(--red);margin:18px">⚠</div><h2>AIRCRAFT <em>CRASHED.</em></h2><p class="muted" style="max-width:620px;margin:18px auto">'+reason+'. The sortie was terminated. No flight-completion reward has been issued.</p><div class="grid three-col" style="max-width:700px;margin:24px auto"><div class="panel"><div class="panel-title">AIRSPEED AT IMPACT</div><h3>'+Math.round(f.speed)+' KM/H</h3></div><div class="panel"><div class="panel-title">LANDING GEAR</div><h3>'+(f.gear?"DOWN":"UP")+'</h3></div><div class="panel"><div class="panel-title">RUNWAY OFFSET</div><h3>'+Math.abs(f.lateralOffset||0).toFixed(1)+' M</h3></div></div><div class="btn-row" style="justify-content:center">'+button("RETRY SORTIE","fly:"+mode,"btn")+' '+button("RETURN TO HANGAR","home","btn ghost")+'</div></div>');
}
function renderTelemetry(){const f=flight;if(!f)return;if(window.__skyforgeATCState)window.__skyforgeATCState.airborne=f.alt>15;const set=(id,v)=>{const e=$("#"+id);if(e)e.textContent=v};set("combatScore",Math.round(f.score).toLocaleString());set("combatTargets",f.targets+"/5");renderMultiplayerHUD();const units=state.settings.units;const altitudeM=f.alt+(flight.airportElevationM||0);const alt=units==="imperial"?Math.round(altitudeM*3.28084):Math.round(altitudeM);const agl=units==="imperial"?Math.round(f.alt*3.28084):Math.round(f.alt);const speed=units==="imperial"?Math.round(f.speed*.539957):Math.round(f.speed);set("hudAlt",alt.toLocaleString());set("hudAgl",agl.toLocaleString());set("hudSpeed",speed);set("hudHeading",String(Math.round(f.heading)).padStart(3,"0"));set("hudMach",(f.physicsMode==="advanced"?(f.mach||0):(f.speed/1225)).toFixed(2));set("hudVS",f.vertical.toFixed(1));set("gForce",(f.physicsMode==="advanced"?(f.gForce||1):(1+Math.abs(f.pitch)*.012)).toFixed(1)+" G");set("aoa",Math.round(f.physicsMode==="advanced"?(f.aoa||0):(f.pitch+f.trim))+"°");set("rpm",Math.round(f.throttle*10000));set("fuel",Math.round(f.fuel)+"%");set("gearState",(f.gear?"DOWN":"UP")+" / "+f.flaps);set("status",!f.engine?"OFF":f.speed<100?"TAXI":"AIRBORNE");set("throttleText",Math.round(f.throttle*100)+"%");set("hudThrottle",Math.round(f.throttle*100));set("pitchVal",Math.round(f.pitch)+"°");set("rollVal",Math.round(f.roll)+"°");const windLabel=$(".instrument-row .mini-instrument:nth-child(3) b");if(windLabel)windLabel.textContent=f.physicsMode==="advanced"?(f.weather.toUpperCase()+" "+Math.round(f.windSpeed||0)+" M/S"):"CALM";const banner=$("#missionBanner");if(banner){if(f.mode==="routine")banner.textContent=!f.hasTakenOff?"TAKE-OFF / INCREASE THROTTLE, BUILD SPEED AND CLIMB":f.phase==="LANDING"?"LANDING / ALIGN WITH RUNWAY, LOWER SPEED AND STOP":"ROUTE / FLY THE CIRCUIT AND RETURN TO BASE";if(f.mode==="night")banner.textContent=!f.hasTakenOff?"NIGHT OPS / TAXI AND TAKE OFF USING RUNWAY LIGHTS":f.phase==="LANDING"?"NIGHT OPS / ALIGN WITH ILLUMINATED RUNWAY AND LAND":"NIGHT OPS / FOLLOW INSTRUMENTS AND RUNWAY LIGHTS";if(f.mode==="airstrike")banner.textContent=!f.hasTakenOff?"ARCADE TRAINING / TAKE OFF TO BEGIN":f.targets<5?"ARCADE TRAINING / TAGGED DRONES "+f.targets+"/5 · THEN RETURN TO BASE":"TARGETS COMPLETE / RETURN TO BASE AND LAND";if(f.mode==="route")banner.textContent=!f.hasTakenOff?"ROUTE DEPARTURE / TAKE OFF AND FOLLOW THE LIGHTED GATES":f.phase==="LANDING"?"DESTINATION AIRPORT / LINE UP AND LAND":"NAVIGATION ROUTE / GATES "+(sim?.route?.passed||0)+"/3 · CONTINUE TO DESTINATION";if(f.mode==="multiplayer")banner.textContent=f.defeated?"AIRCRAFT DESTROYED · RESPAWN IN PROGRESS":"GLOBAL COMBAT / SPACE GUN · R MISSILE · TRACK OPPONENTS"}}
function pauseFlight(){if(!flight)return;flight.paused=!flight.paused;if(flight.paused){const el=document.createElement("div");el.id="pauseModal";el.className="modal-backdrop";el.innerHTML='<div class="modal"><div class="eyebrow">SORTIE SUSPENDED</div><h2>FLIGHT <em>PAUSED.</em></h2><p>Your current local flight state is held while paused.</p><div class="btn-row">'+button("RESUME FLIGHT","resume","btn")+' '+button("END SORTIE","exitFlight","btn ghost")+'</div></div>';document.body.appendChild(el)}else $("#pauseModal")?.remove()}
function finishFlight(){if(!flight||flight.landed)return;flight.landed=true;flight.paused=true;cancelAnimationFrame(simRAF);const f=flight,objectiveLabel=f.mode==="route"?"NAV GATES PASSED":"DRONES TAGGED",objectiveValue=f.mode==="route"?(sim?.route?.passed||0)+"/3":f.targets+"/5";const missionId=localStorage.getItem("skyforge-active-mission"),mission=MISSIONS.find(m=>m.id===missionId),missionResult=mission?assessMission(missionId,{...f,atc:window.__skyforgeATCState||{}}):null,missionBonus=missionResult?.complete?1000:0;const missionChecklist=mission?mission.objectives.map((label,i)=>'<li>'+(missionResult?.objectives?.[i]?.complete?'✓ ':'○ ')+label+'</li>').join(''):'';const landingBonus=f.gear?350:0,modeBonus=f.mode==="airstrike"?f.targets*250:0;const score=Math.round(f.score+landingBonus+modeBonus+(f.alt<15?300:0)+missionBonus);const rating=score>1800?"A":score>900?"B":score>400?"C":"D";state.completedFlights++;state.bestScore=Math.max(state.bestScore,score);localStorage.removeItem("skyforge-active-mission");addReward(Math.max(100,Math.round(score/5)),Math.max(30,Math.round(score/12)));disposeScenes();flight=null;screen('<div class="screen" style="text-align:center;padding-top:7vh"><div class="eyebrow" style="justify-content:center">SORTIE REPORT / FLIGHT COMPLETE</div><div style="font:110px Barlow Condensed;color:var(--gold);margin:10px">'+rating+'</div><h2>'+(mission?(missionResult?.complete?'MISSION COMPLETE.':'SORTIE COMPLETE.'):'SORTIE COMPLETE.')+'</h2><p class="muted">Your flight has been recorded in your local pilot log.</p>'+(mission?'<section class="panel" style="max-width:650px;margin:18px auto;text-align:left"><div class="panel-title">SPECIAL SCENARIO / '+mission.title.toUpperCase()+'</div><h3>'+(missionResult?.complete?'OBJECTIVES COMPLETED · +1,000 BONUS':'SORTIE RECORDED · OBJECTIVES NOT ALL MET')+'</h3><p class="muted">'+missionChecklist+'</ol></p></section>':'')+'<div class="grid three-col" style="max-width:700px;margin:25px auto"><div class="panel"><div class="panel-title">FLIGHT SCORE</div><h3>'+score+'</h3></div><div class="panel"><div class="panel-title">'+objectiveLabel+'</div><h3>'+objectiveValue+'</h3></div><div class="panel"><div class="panel-title">REWARD</div><h3 style="color:var(--gold)">+'+Math.max(100,Math.round(score/5))+' CR</h3></div></div><p class="muted">Landing gear '+(f.gear?"down":"up")+' · Fuel remaining '+Math.round(f.fuel)+'%</p>'+button("RETURN TO HANGAR","home","btn")+'</div>')}
function exitFlight(){cancelAnimationFrame(simRAF);disposeScenes();flight=null;$("#pauseModal")?.remove();missions()}
function actions(action){if(action==="redeemCode"){const field=$("#sfRedeemCode"),code=String(field?.value||"").trim().toLowerCase();if(code!=="vishesh"){toast("Invalid redeem code.");return}state.redeemedCodes=Array.isArray(state.redeemedCodes)?state.redeemedCodes:[];if(state.redeemedCodes.includes("vishesh")){toast("This fleet code has already been used on this pilot profile.");return}state.owned=[...new Set([...(state.owned||[0]),...aircraft.map((_,i)=>i)])];state.redeemedCodes.push("vishesh");save();toast("Fleet unlocked: all 8 SKYFORGE aircraft are now available.");shop();return}if(action.startsWith("fly:")){const mode=action.split(":")[1];if(window.__skyforgeATCStartSortie)window.__skyforgeATCStartSortie(mode,flightStart);else flightStart(mode);return}if(action.startsWith("buyJet:")){const i=Number(action.split(":")[1]),a=aircraft[i];if(state.credits<a[2]){toast("Not enough credits. Complete lessons and flights to earn more.");return}state.credits-=a[2];state.owned.push(i);state.selected=i;save();toast(a[0]+" "+a[1]+" unlocked.");shop();return}if(action.startsWith("selectJet:")){state.selected=Number(action.split(":")[1]);save();shop();return}switch(action){case"begin":if(state.qualified)home();else academy();break;case"home":home();break;case"academy":academy();break;case"shop":shop();break;case"missions":missions();break;case"reward":reward();break;case"records":records();break;case"submitQuiz":submitQuiz();break;case"pause":pauseFlight();break;case"resume":flight.paused=false;$("#pauseModal")?.remove();break;case"exitFlight":exitFlight();break;case"saveSettings":state.settings.graphics=$("#graphics").value;state.settings.units=$("#units").value;aircraftTemplatePromises.clear();save();$("#settingsModal")?.remove();toast("Settings saved.");break;case"closeModal":$("#settingsModal")?.remove();break;case"deleteAccount":if(confirm("Permanently delete this SKYFORGE pilot account and all local progress on this browser? This cannot be undone.")){Promise.resolve(window.__skyforgeDeleteAccount?.()).catch(e=>console.warn("Cloud account cleanup:",e)).finally(()=>{for(let i=localStorage.length-1;i>=0;i--){const k=localStorage.key(i);if(k&&k.startsWith("skyforge-"))localStorage.removeItem(k)}state=defaultState();$("#settingsModal")?.remove();landing();updateTop();toast("Local pilot account and progress deleted.")})}break;case"reset":if(confirm("Delete all SKYFORGE progress saved in this browser?")){localStorage.removeItem(STORE);state=defaultState();$("#settingsModal")?.remove();landing();updateTop()}break}}
document.addEventListener("click",e=>{const b=e.target.closest("[data-action]");if(b)actions(b.dataset.action)});
$("#brandHome").onclick=e=>{e.preventDefault();home()};
$("#settingsOpen").onclick=settings;
if(state.qualified)home();else landing();
updateTop();
