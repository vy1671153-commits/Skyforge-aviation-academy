import test from "node:test";
import assert from "node:assert/strict";
import {AIRPORTS,AIRCRAFT_PROFILES,MISSIONS,navigationSolution,createReplayBuffer,recordFlightSample,summarizeReplay,nextAdaptiveQuality,assessMission} from "../advanced-systems.js";
test("training network and aircraft fleet have unique identifiers",()=>{assert.equal(new Set(AIRPORTS.map(x=>x.id)).size,AIRPORTS.length);assert.equal(AIRCRAFT_PROFILES.length,8);assert.equal(new Set(AIRCRAFT_PROFILES.map(x=>x.id)).size,8)});
test("four additional missions have briefing objectives",()=>{assert.equal(MISSIONS.length,4);for(const m of MISSIONS)assert.ok(m.objectives.length>=3)});
test("navigation computes signed heading error and runway alignment",()=>{const n=navigationSolution({heading:88,lateralOffset:0,speed:180,alt:20},{...AIRPORTS[0]});assert.equal(n.headingError,2);assert.equal(n.localizer,"CAPTURED")});
test("flight recorder bounds history and summarizes telemetry",()=>{const b=createReplayBuffer(2);recordFlightSample(b,{speed:200,alt:100,fuel:90,gForce:1},1000);recordFlightSample(b,{speed:250,alt:400,fuel:80,gForce:2},2000);recordFlightSample(b,{speed:220,alt:300,fuel:75,gForce:1.5},3000);assert.equal(b.samples.length,2);const s=summarizeReplay(b.samples);assert.equal(s.maxSpeed,250);assert.equal(s.maxAltitude,400);assert.equal(s.sampleCount,2)});
test("adaptive quality responds to sustained low and high FPS samples",()=>{assert.equal(nextAdaptiveQuality("high",20),"medium");assert.equal(nextAdaptiveQuality("medium",60),"high")});
test("mission assessment requires all declared checks",()=>{assert.equal(assessMission("emergency",{atc:{mayday:true,landingClearance:true},emergencyTriggered:true,touchdown:{speed:220,gear:true,vertical:1,validRunway:true},landed:true}).complete,true);assert.equal(assessMission("emergency",{atc:{mayday:true},emergencyTriggered:true,speed:220,gear:true,alt:1,landed:true}).complete,false)});

test("mountain mission checks navigation, altitude, bank and valid touchdown",()=>{
 const good={maxAltitude:1200,maxBank:32,navigationReached:true,terrainClearanceEstablished:true,terrainClearanceLost:false,landed:true,touchdown:{validRunway:true}};
 assert.equal(assessMission("mountain",good).complete,true);
 assert.equal(assessMission("mountain",{...good,maxBank:58}).complete,false);
 assert.equal(assessMission("mountain",{...good,terrainClearanceLost:true}).complete,false);
});
test("aerobatics mission requires a completed turn and level recovery",()=>{
 const good={turnCompleted:true,maxBank:52,pitchRecovered:true,landed:true,touchdown:{validRunway:true}};
 assert.equal(assessMission("aerobatics",good).complete,true);
 assert.equal(assessMission("aerobatics",{...good,pitchRecovered:false}).complete,false);
});
test("carrier mission checks gear, heading, descent, runway and ATC",()=>{
 const good={landed:true,atc:{landingClearance:true},touchdown:{validRunway:true,gear:true,heading:92,vertical:-2,speed:260,lateralOffset:6}};
 assert.equal(assessMission("carrier",good).complete,true);
 assert.equal(assessMission("carrier",{...good,touchdown:{...good.touchdown,heading:120}}).complete,false);
});

test("navigation radar calculates range and relative bearing from simulated world coordinates",()=>{
 const nav=navigationSolution({heading:90,lateralOffset:0,speed:180,alt:20,worldX:0,worldZ:50},{...AIRPORTS[0]});
 assert.equal(nav.rangeKm,1);
 assert.equal(nav.bearingToRunway,180);
 assert.equal(nav.relativeBearing,90);
});

test("navigation solution reports mission waypoint distance and relative bearing",()=>{
 const n=navigationSolution({heading:90,worldX:0,worldZ:0,missionWaypoint:{x:0,z:50}},AIRPORTS[0]);
 assert.equal(n.waypointRangeKm,1);
 assert.equal(n.waypointRelativeBearing,-90);
});

test("replay samples preserve aircraft track coordinates and control inputs",()=>{
 const b=createReplayBuffer(4);
 const sample=recordFlightSample(b,{speed:260,alt:1200,heading:95,vertical:-2,pitch:4,roll:12,throttle:.7,fuel:82,gear:true,flaps:2,gForce:1.4,worldX:35,worldZ:-80,phase:"APPROACH"},1500);
 assert.equal(sample.worldX,35);assert.equal(sample.worldZ,-80);assert.equal(sample.pitch,4);assert.equal(sample.roll,12);assert.equal(sample.phase,"APPROACH");
});

test("training airports expose distinct runway headings, terrain and 3D world locations",()=>{
 assert.equal(AIRPORTS.length,5);
 assert.equal(new Set(AIRPORTS.map(a=>a.runways[0].heading)).size,4);
 assert.equal(new Set(AIRPORTS.map(a=>a.terrain)).size,5);
 assert.equal(new Set(AIRPORTS.map(a=>a.worldX+","+a.worldZ)).size,5);
 for(const airport of AIRPORTS){assert.ok(airport.runways[0].lengthM>250);assert.ok(airport.runways[0].widthM>20)}
});
