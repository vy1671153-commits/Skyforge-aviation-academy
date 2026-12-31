import test from "node:test";
import assert from "node:assert/strict";
import { atmosphere, aeroCoefficients, stepAdvancedFlight, WEATHER } from "../advanced-flight.js";

test("standard atmosphere density decreases with altitude",()=>{
  const sea=atmosphere(0),high=atmosphere(8000);
  assert.ok(sea.densityKgM3>high.densityKgM3);
  assert.ok(sea.speedOfSoundMS>high.speedOfSoundMS);
});
test("angle of attack increases lift coefficient in the attached-flow region",()=>{
  const low=aeroCoefficients(2),high=aeroCoefficients(8);
  assert.ok(high.cl>low.cl);
});
test("stall model reduces lift coefficient at excessive angle of attack",()=>{
  const attached=aeroCoefficients(10),stalled=aeroCoefficients(28);
  assert.ok(stalled.cl<attached.cl);
  assert.ok(stalled.stall>0);
});
test("flaps and landing gear increase lift/drag characteristics",()=>{
  const clean=aeroCoefficients(5,0,false),configured=aeroCoefficients(5,3,true);
  assert.ok(configured.cl>clean.cl);
  assert.ok(configured.cd>clean.cd);
});
test("weather presets expose different wind and visibility",()=>{
  assert.ok(WEATHER.crosswind.wind>WEATHER.calm.wind);
  assert.ok(WEATHER.fog.visibility<WEATHER.calm.visibility);
});
test("advanced flight integration produces finite telemetry",()=>{
  const f={alt:0,speed:100,heading:90,pitch:8,roll:0,throttle:.8,engine:true,gear:true,flaps:1,brake:false,fuel:100,time:0,score:0,weather:"calm",flightPathAngle:0,trim:0};
  for(let i=0;i<120;i++)stepAdvancedFlight(f,1/60,{pitchInput:0,rollInput:0,yawInput:0,sim:null});
  for(const key of ["alt","speed","heading","vertical","mach","aoa","gForce","fuel","airDensity"])assert.ok(Number.isFinite(f[key]),key+" must be finite");
  assert.ok(f.speed>=0&&f.speed<=900);
  assert.ok(f.fuel<100);
});

test("crosswind changes ground track independently of heading",()=>{
 const f={alt:100,speed:360,heading:0,pitch:2,roll:0,throttle:0,engine:false,gear:false,flaps:0,brake:false,fuel:100,time:0,score:0,weather:"crosswind",flightPathAngle:0,trim:0};
 stepAdvancedFlight(f,.1);
 assert.ok(Math.abs(f.groundTrack-f.heading)>.1);
});
test("rain adds aerodynamic drag compared with calm air",()=>{
 const make=weather=>({alt:100,speed:360,heading:0,pitch:4,roll:0,throttle:.2,engine:true,gear:false,flaps:0,brake:false,fuel:100,time:0,score:0,weather,flightPathAngle:0,trim:0});
 const calm=make("calm"),rain=make("rain");
 stepAdvancedFlight(calm,.01);stepAdvancedFlight(rain,.01);
 assert.ok(rain.dragN>calm.dragN);
});

test("aircraft profiles change acceleration and expose stall warning",()=>{
 const base={alt:0,speed:240,heading:90,pitch:2,roll:0,throttle:1,engine:true,gear:true,flaps:1,brake:false,fuel:100,time:0,score:0,weather:"calm",flightPathAngle:0,trim:0};
 const light={...base,aircraftProfile:{massKg:5200,wingAreaM2:22,thrustN:42000,stallKmh:150}};
 const heavy={...base,aircraftProfile:{massKg:14800,wingAreaM2:42,thrustN:128000,stallKmh:220}};
 stepAdvancedFlight(light,.1);stepAdvancedFlight(heavy,.1);
 assert.notEqual(light.speed,heavy.speed);
 const slow={...base,speed:80,throttle:.2,aircraftProfile:{massKg:9000,wingAreaM2:28,thrustN:76000,stallKmh:190}};
 stepAdvancedFlight(slow,.1);
 assert.equal(slow.stallWarning,true);
 assert.equal(slow.stalled,true);
});

test("advanced takeoff requires ATC clearance, gear down, rotation attitude and profile speed",()=>{
 const base={alt:0,speed:300,heading:90,pitch:8,roll:0,throttle:1,engine:true,gear:true,flaps:1,brake:false,fuel:100,time:0,score:0,weather:"calm",flightPathAngle:0,trim:0,aircraftProfile:{massKg:5200,wingAreaM2:22,thrustN:42000,stallKmh:150}};
 const denied={...base};stepAdvancedFlight(denied,1/60,{takeoffAllowed:false});assert.equal(denied.takeoffReady,false);assert.equal(denied.alt,0);
 const gearUp={...base,gear:false};stepAdvancedFlight(gearUp,1/60,{takeoffAllowed:true});assert.equal(gearUp.takeoffReady,false);
 const flapsUp={...base,flaps:0};stepAdvancedFlight(flapsUp,1/60,{takeoffAllowed:true});assert.equal(flapsUp.takeoffReady,false);
 const cleared={...base};stepAdvancedFlight(cleared,1/60,{takeoffAllowed:true});assert.equal(cleared.takeoffReady,true);
});

test("standard atmosphere remains valid above the tropopause and through the high-altitude game ceiling",()=>{
 const tropopause=atmosphere(11000),stratosphere=atmosphere(16000),ceiling=atmosphere(20000);
 assert.ok(tropopause.densityKgM3>stratosphere.densityKgM3);
 assert.ok(stratosphere.densityKgM3>ceiling.densityKgM3);
 assert.ok(Number.isFinite(ceiling.pressurePa)&&ceiling.pressurePa>0);
});
test("advanced flight altitude is not capped at the old 3,500 metre mission waypoint",()=>{
 const f={alt:5000,speed:620,heading:90,pitch:18,roll:0,throttle:1,engine:true,gear:false,flaps:0,brake:false,fuel:100,time:0,score:0,weather:"calm",flightPathAngle:10,trim:0};
 for(let i=0;i<60;i++)stepAdvancedFlight(f,1/60,{pitchInput:1,rollInput:0,yawInput:0});
 assert.ok(f.alt>5000);
});
