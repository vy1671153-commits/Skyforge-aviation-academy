import test from "node:test";
import assert from "node:assert/strict";
import { updateLateralPosition, classifyGroundContact, classifyLandingSafety, classifyImpact, scoreTrainingHit, projectileProgress, groundBrakingRate, pitchCommand } from "../flight-systems.js";

test("runway-aligned aircraft keeps its centreline offset",()=>{
 const f={speed:180,heading:90,lateralOffset:0};
 assert.equal(updateLateralPosition(f,1),0);
});
test("cross-track motion accumulates lateral runway displacement",()=>{
 const f={groundSpeed:180,groundTrack:100,lateralOffset:0};
 const offset=updateLateralPosition(f,1);
 assert.ok(offset>0);
 assert.ok(offset<10);
});
test("touchdown with gear retracted is classified as a crash",()=>{
 assert.equal(classifyGroundContact({hasTakenOff:true,alt:0,gear:false,lateralOffset:0}),"gear-up");
});
test("touchdown outside the runway is classified as a crash",()=>{
 assert.equal(classifyGroundContact({hasTakenOff:true,alt:0,gear:true,lateralOffset:6.6}),"off-runway");
});
test("safe touchdown requires takeoff history, gear down and runway contact",()=>{
 assert.equal(classifyGroundContact({hasTakenOff:true,alt:0,gear:true,lateralOffset:6.5}),"runway");
 assert.equal(classifyGroundContact({hasTakenOff:false,alt:0,gear:false,lateralOffset:90}),"airborne");
 assert.equal(classifyGroundContact({hasTakenOff:true,alt:1,gear:false,lateralOffset:0}),"airborne");
});
test("confirmed target impact awards the configured mission score",()=>{
 const f={targets:0,score:0};
 assert.equal(scoreTrainingHit(f,"gun"),100);
 assert.equal(scoreTrainingHit(f,"missile"),250);
 assert.deepEqual(f,{targets:2,score:350});
});
test("projectile progress is clamped between launch and impact",()=>{
 assert.equal(projectileProgress(0,1),0);
 assert.equal(projectileProgress(.5,1),.5);
 assert.equal(projectileProgress(2,1),1);
});

test("ground braking rate distinguishes wheel brakes and airbrake",()=>{
 assert.equal(groundBrakingRate(760,{wheelBrake:true,airbrake:true}),76);
 assert.equal(groundBrakingRate(760,{wheelBrake:true}),60);
 assert.ok(groundBrakingRate(760,{airbrake:true})>0);
});
test("pulling joystick back commands nose-up pitch",()=>{
 assert.equal(pitchCommand({joystickY:1}),1);
 assert.equal(pitchCommand({pullBack:true}),1);
});
test("pushing joystick forward commands nose-down pitch",()=>{
 assert.equal(pitchCommand({joystickY:-1}),-1);
 assert.equal(pitchCommand({pushForward:true}),-1);
});
test("pitch command remains bounded when keyboard and stick inputs combine",()=>{
 assert.equal(pitchCommand({pullBack:true,joystickY:1}),1);
 assert.equal(pitchCommand({pushForward:true,joystickY:-1}),-1);
});

test("landing safety rejects excessive sink rate, excessive speed and missing ATC clearance",()=>{
 const base={hasTakenOff:true,alt:0,gear:true,lateralOffset:0,vertical:-2,speed:220,heading:90};
 assert.equal(classifyLandingSafety(base,{landingClearance:true,maxTouchdownSpeed:260}),"safe");
 assert.equal(classifyLandingSafety({...base,vertical:-9},{landingClearance:true,maxTouchdownSpeed:260}),"hard-landing");
 assert.equal(classifyLandingSafety({...base,speed:280},{landingClearance:true,maxTouchdownSpeed:260}),"excessive-speed");
 assert.equal(classifyLandingSafety(base,{landingClearance:false,maxTouchdownSpeed:260}),"unauthorized");
 assert.equal(classifyLandingSafety({...base,heading:130},{landingClearance:true,maxTouchdownSpeed:260,runwayHeading:90,maxHeadingError:25}),"misaligned");
 assert.equal(classifyLandingSafety({...base,heading:44},{landingClearance:true,maxTouchdownSpeed:260,runwayHeading:40,maxHeadingError:8}),"safe");
});

test("screen-space joystick pulled down commands nose-up",()=>{
 assert.equal(pitchCommand({joystickY:1}),1);
});
test("screen-space joystick pushed up commands nose-down",()=>{
 assert.equal(pitchCommand({joystickY:-1}),-1);
});
test("high-speed takeoff roll with gear retracted is a crash condition",()=>{
 assert.equal(classifyGroundContact({hasTakenOff:false,alt:0,gear:false,speed:120,lateralOffset:0}),"gear-up");
});
test("idle aircraft on the ground is not falsely classified as a crash",()=>{
 assert.equal(classifyGroundContact({hasTakenOff:false,alt:0,gear:false,speed:0,lateralOffset:0}),"airborne");
});

test("rapid descent close to the ground is classified as terrain impact",()=>{
 assert.equal(classifyImpact({hasTakenOff:true,alt:20,vertical:-14}),"terrain-impact");
});
test("normal approach descent is not classified as immediate terrain impact",()=>{
 assert.equal(classifyImpact({hasTakenOff:true,alt:20,vertical:-6}),"clear");
});
test("high-altitude descent is not classified as terrain impact",()=>{
 assert.equal(classifyImpact({hasTakenOff:true,alt:500,vertical:-30}),"airborne");
});
