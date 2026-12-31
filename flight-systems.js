const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
export function updateLateralPosition(f,dt,runwayHeading=90){
 const speed=Math.max(0,Number(f.groundSpeed??f.speed)||0)*.012;
 const track=Number(f.groundTrack??f.heading??runwayHeading);
 const delta=((track-runwayHeading+540)%360)-180;
 f.lateralOffset=(Number(f.lateralOffset)||0)+speed*Math.sin(delta*Math.PI/180)*Math.max(0,Number(dt)||0);
 return f.lateralOffset;
}
export function classifyGroundContact(f,{runwayHalfWidth=6.5,contactHeight=.05}={}){
 if(!f||!f.hasTakenOff||Number(f.alt)>contactHeight)return "airborne";
 if(!f.gear)return "gear-up";
 if(Math.abs(Number(f.lateralOffset)||0)>runwayHalfWidth)return "off-runway";
 return "runway";
}
export function scoreTrainingHit(f,kind){
 const award=kind==="missile"?250:100;
 f.targets=(Number(f.targets)||0)+1;
 f.score=(Number(f.score)||0)+award;
 return award;
}
export function projectileProgress(elapsed,duration){
 if(!(duration>0))return 1;
 return clamp((Number(elapsed)||0)/duration,0,1);
}

// Ground braking rate is expressed in km/h per second. Combined wheel and air brakes
// are calibrated to bring a high-speed (760 km/h) rollout to a gradual stop in ~10 s.
export function groundBrakingRate(speed,{wheelBrake=false,airbrake=false}={}){
 const v=Math.max(0,Number(speed)||0);
 if(wheelBrake)return airbrake?76:60;
 return airbrake?Math.min(28,v*.036):0;
}


// Conventional control mapping: pull back (stick toward pilot) is positive/nose-up;
// push forward (stick away from pilot) is negative/nose-down. Screen Y is positive downward.
export function pitchCommand({pullBack=false,pushForward=false,joystickY=0}={}){
 const keyboard=(pullBack?1:0)-(pushForward?1:0);
 const stick=Math.max(-1,Math.min(1,Number(joystickY)||0));
 return Math.max(-1,Math.min(1,keyboard+stick));
}
