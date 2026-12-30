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
