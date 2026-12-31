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
