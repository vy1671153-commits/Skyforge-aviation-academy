import { groundBrakingRate } from "./flight-systems.js";
/* Optional advanced point-mass flight model for SKYFORGE.
   Educational game physics only; not an aircraft flight-dynamics certification model. */
export const WEATHER = {
  calm:{label:"Calm / clear",wind:0,direction:0,gust:0,rain:0,density:1,drag:1,visibility:1},
  cloudy:{label:"Cloudy",wind:3,direction:25,gust:1,rain:0,density:1.01,drag:1,visibility:.85},
  crosswind:{label:"Crosswind",wind:12,direction:90,gust:2,rain:0,density:1,drag:1,visibility:.9},
  rain:{label:"Rain",wind:7,direction:35,gust:2,rain:1,density:1.005,drag:1.035,visibility:.72},
  fog:{label:"Fog",wind:2,direction:0,gust:0,rain:0,density:1.015,drag:1,visibility:.18},
  turbulence:{label:"Gusty / turbulence",wind:9,direction:55,gust:8,rain:0,density:1,drag:1.01,visibility:.8}
};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const MAX_FLIGHT_ALTITUDE_M=20000;
export function atmosphere(altitudeM=0,weather="calm"){
  const h=clamp(altitudeM,0,MAX_FLIGHT_ALTITUDE_M);
  const t0=h<=11000?288.15-.0065*h:216.65;
  const pressure=h<=11000?101325*Math.pow(t0/288.15,5.25588):22632.06*Math.exp(-9.80665*(h-11000)/(287.05*216.65));
  const temp=t0+(WEATHER[weather]?.rain?-.5:0);
  const density=pressure/(287.05*temp)*(WEATHER[weather]?.density??1);
  return {temperatureK:temp,pressurePa:pressure,densityKgM3:density,speedOfSoundMS:Math.sqrt(1.4*287.05*temp)};
}
export function aeroCoefficients(aoaDeg,flaps=0,gear=false){
  const alpha=aoaDeg*Math.PI/180;
  const clRaw=.22+5.1*alpha+flaps*.28;
  const stall=clamp((Math.abs(aoaDeg)-15)/9,0,1);
  const cl=clamp(clRaw,-1.25,1.55)*(1-.72*stall);
  const cd0=.028+flaps*.012+(gear?.018:0);
  const cd=cd0+.052*cl*cl+stall*.16;
  return {cl,cd,stall};
}
export function stepAdvancedFlight(f,dt,{pitchInput=0,rollInput=0,yawInput=0,sim=null,takeoffAllowed=true}={}){
  const w=WEATHER[f.weather]??WEATHER.calm,atm=atmosphere(f.alt,f.weather);
  const profile=f.aircraftProfile||{},mass=clamp(Number(profile.massKg)||9000,4500,20000),wingArea=clamp(Number(profile.wingAreaM2)||28,18,48),gravity=9.80665,thrustMax=clamp(Number(profile.thrustN)||76000,35000,140000),stallKmh=clamp(Number(profile.stallKmh)||175,130,250);
  const oldSpeed=Math.max(0,(Number(f.speed)||0)/3.6);
  const hdg=(Number(f.heading)||0)*Math.PI/180;
  const windDir=(w.direction||0)*Math.PI/180;
  const headWind=w.wind*Math.cos(windDir-hdg);
  const crossWind=w.wind*Math.sin(windDir-hdg);
  const airSpeed=Math.max(0,oldSpeed+headWind);
  const q=.5*atm.densityKgM3*airSpeed*airSpeed;
  const gamma=(Number(f.flightPathAngle)||0)*Math.PI/180;
  const aoa=clamp((f.pitch||0)-(gamma*180/Math.PI),-30,30)+(f.trim||0);
  const flap=Math.max(0,Math.min(3,Number(f.flaps)||0));
  const coeff=aeroCoefficients(aoa,flap,f.gear);
  const lowSpeedStall=clamp((stallKmh-airSpeed*3.6)/Math.max(25,stallKmh*.32),0,1);
  const lift=q*wingArea*coeff.cl*(1-.62*lowSpeedStall);
  const drag=q*wingArea*coeff.cd*(w.drag||1)*(f.airbrake?1.65:1)*(1+.75*lowSpeedStall);
  const brakingOnGround=!!f.brake&&f.alt<3; // ground wheel braking
  const thrust=f.engine&&!brakingOnGround?thrustMax*clamp(f.throttle,0,1):0;
  const gammaRate=airSpeed>12?(lift*Math.cos((f.roll||0)*Math.PI/180)-mass*gravity*Math.cos(gamma))/(mass*airSpeed):0;
  f.flightPathAngle=clamp((gamma+gammaRate*dt)*180/Math.PI,-45,35);
  const gammaNew=f.flightPathAngle*Math.PI/180;
  let accel=(thrust-drag)/mass-gravity*Math.sin(gammaNew);
  if(brakingOnGround)accel-=groundBrakingRate(f.speed,{wheelBrake:true,airbrake:!!f.airbrake})*.55/3.6;
  else if(f.airbrake&&f.alt<3)accel-=groundBrakingRate(f.speed,{airbrake:true})/3.6;
  f.speed=clamp((oldSpeed+accel*dt)*3.6,0,900);
  f.vertical=airSpeed*Math.sin(gammaNew);
  const onGround=(Number(f.alt)||0)<15&&!f.hasTakenOff;const takeoffReady=takeoffAllowed&&!!f.gear&&Number(f.flaps)>=1&&Number(f.pitch||0)>=4&&f.speed>=stallKmh*1.08;f.takeoffReady=takeoffReady;if(onGround&&!takeoffReady){f.vertical=0;f.flightPathAngle=0}
  const nextAltitude=(f.alt||0)+f.vertical*dt;f.alt=clamp(nextAltitude,0,MAX_FLIGHT_ALTITUDE_M);if(f.alt>=MAX_FLIGHT_ALTITUDE_M&&f.vertical>0){f.vertical=0;f.flightPathAngle=Math.min(0,f.flightPathAngle)}
  const bank=(f.roll||0)*Math.PI/180;
  const turnRate=airSpeed>8?gravity*Math.tan(bank)/airSpeed:0;
  const rudderRate=(f.yawRate||0)*Math.PI/180;
  f.heading=((f.heading||90)+(turnRate*180/Math.PI+rudderRate*180/Math.PI)*dt+360)%360;
  f.groundTrack=(f.heading+Math.atan2(crossWind,Math.max(5,airSpeed))*180/Math.PI+360)%360;
  f.groundSpeed=Math.hypot(Math.max(0,airSpeed-headWind),crossWind)*3.6;
  const gust=(w.gust||0)*Math.sin((f.time||0)*2.7)*.035;
  f.rollRate=(f.rollRate||0)+(rollInput*26-(f.rollRate||0)*2.1)*dt;
  f.pitchRate=(f.pitchRate||0)+(pitchInput*18-(f.pitchRate||0)*2.3)*dt;
  f.yawRate=(f.yawRate||0)+(yawInput*8-(f.yawRate||0)*2.5)*dt;
  f.roll=clamp((f.roll||0)+f.rollRate*dt+gust,-65,65);
  f.pitch=clamp((f.pitch||0)+f.pitchRate*dt,-30,30);
  f.aoa=aoa;f.stallWarning=airSpeed*3.6<stallKmh*1.12||coeff.stall>.45;f.stalled=airSpeed*3.6<stallKmh*.82||coeff.stall>.82;f.dynamicPressure=q;f.liftN=lift;f.dragN=drag;f.thrustN=thrust;
  f.gForce=Math.max(0,Math.sqrt(lift*lift+drag*drag)/(mass*gravity));
  f.mach=airSpeed/atm.speedOfSoundMS;f.airDensity=atm.densityKgM3;
  f.windSpeed=w.wind;f.crosswind=crossWind;
  f.fuel=Math.max(0,(f.fuel||0)-dt*(.008+clamp(f.throttle,0,1)*.06));
  f.time=(f.time||0)+dt;if(f.speed>170)f.score=(f.score||0)+dt;
  if(f.alt>15)f.hasTakenOff=true;
  if(f.hasTakenOff&&f.alt<5)f.phase="LANDING";else if(f.hasTakenOff)f.phase="AIRBORNE";
  if(sim){
    const j=sim.jet;j.position.y=2+f.alt*.003;
    j.rotation.z=-bank*.45;// Positive pitch is nose-up; the aircraft model points along local +Z.
    j.rotation.x=-(f.pitch||0)*Math.PI/180*.35;
    j.rotation.y=Math.PI+f.heading*Math.PI/180*.1;
    if(sim.camera){sim.camera.position.x=clamp(sim.camera.position.x,-25,25);sim.camera.position.y=4+(f.pitch||0)*.04;sim.camera.lookAt(j.position)}
  }
  return f.hasTakenOff&&f.alt<.6&&f.speed<165&&f.gear&&!f.landed&&f.time>12;
}
