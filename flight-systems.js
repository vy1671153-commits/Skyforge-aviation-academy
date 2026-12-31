const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
export function updateLateralPosition(f,dt,runwayHeading=90){
 const speed=Math.max(0,Number(f.groundSpeed??f.speed)||0)*.012;
 const track=Number(f.groundTrack??f.heading??runwayHeading);
 const delta=((track-runwayHeading+540)%360)-180;
 f.lateralOffset=(Number(f.lateralOffset)||0)+speed*Math.sin(delta*Math.PI/180)*Math.max(0,Number(dt)||0);
 return f.lateralOffset;
}
export function classifyGroundContact(f,{runwayHalfWidth=6.5,contactHeight=.05}={}){
 if(!f||Number(f.alt)>contactHeight)return "airborne";
 const speed=Math.max(0,Number(f.speed)||0);
 // Detect an unsafe high-speed ground run even before the aircraft has formally lifted off.
 if(!f.hasTakenOff&&speed<80)return "airborne";
 if(!f.gear)return "gear-up";
 if(Math.abs(Number(f.lateralOffset)||0)>runwayHalfWidth)return "off-runway";
 return f.hasTakenOff?"runway":"ground";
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

 
// Ground braking rate in km/h per second; wheel brakes and airbrake are distinct.
export function groundBrakingRate(speed,{wheelBrake=false,airbrake=false}={}){
 const v=Math.max(0,Number(speed)||0);
 if(wheelBrake)return airbrake?76:60;
 return airbrake?Math.min(28,v*.036):0;
}

// Screen-space joystick Y is positive downward: pull back (down) is nose-up; push forward (up) is nose-down.
export function pitchCommand({pullBack=false,pushForward=false,joystickY=0}={}){
 const keyboard=(pullBack?1:0)-(pushForward?1:0);
 const stick=Math.max(-1,Math.min(1,Number(joystickY)||0));
 return Math.max(-1,Math.min(1,keyboard+stick));
}

export function classifyLandingSafety(f,{runwayHalfWidth=6.5,contactHeight=.05,landingClearance=true,maxTouchdownSpeed=420,maxSinkRate=8,runwayHeading=90,maxHeadingError=30}={}){
 const contact=classifyGroundContact(f,{runwayHalfWidth,contactHeight});
 if(contact!=="runway")return contact;
 if(!landingClearance)return "unauthorized";
 const headingError=Math.abs(((Number(f.heading||0)-runwayHeading+540)%360)-180);
 if(headingError>maxHeadingError)return "misaligned";
 if(Number(f.vertical||0)<-Math.abs(maxSinkRate))return "hard-landing";
 if(Number(f.speed||0)>maxTouchdownSpeed)return "excessive-speed";
 return "safe";
}

export function classifyImpact(f,{terrainClearanceM=30,maxSinkRateMps=12}={}){
 if(!f||!f.hasTakenOff||Number(f.alt)>terrainClearanceM)return "airborne";
 return Number(f.vertical)<-Math.abs(maxSinkRateMps)?"terrain-impact":"clear";
}
