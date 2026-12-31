import test from "node:test";
import assert from "node:assert/strict";
import { createATCState, processATCMessage } from "../atc-system.js";
function reachTakeoff(state){
 processATCMessage(state,"SKYFORGE 01, request start-up clearance");
 processATCMessage(state,"Start-up approved, SKYFORGE 01");
 processATCMessage(state,"SKYFORGE 01, request taxi to runway 09");
 return processATCMessage(state,"Taxi to runway 09 via Alpha, hold short runway 09");
}
test("ATC requires start-up request, readback, taxi request and correct hold-short readback",()=>{
 const s=createATCState();assert.equal(s.taxiClearance,false);
 processATCMessage(s,"SKYFORGE 01, request start-up clearance");
 assert.equal(s.stage,"startup-readback");
 processATCMessage(s,"Start-up approved, SKYFORGE 01");
 assert.equal(s.stage,"taxi-request");
 processATCMessage(s,"SKYFORGE 01, request taxi to runway 09");
 assert.equal(s.taxiClearance,false);
 const r=processATCMessage(s,"Taxi to runway 09 via Alpha, hold short runway 09");
 assert.equal(r.launch,true);assert.equal(s.taxiClearance,true);
});
test("incorrect taxi readback does not grant taxi clearance",()=>{
 const s=createATCState();
 processATCMessage(s,"request start-up clearance");processATCMessage(s,"start-up approved");
 processATCMessage(s,"request taxi to runway 09");
 processATCMessage(s,"taxi to runway 09");
 assert.equal(s.taxiClearance,false);assert.equal(s.stage,"taxi-readback");
});
test("take-off clearance requires a request and exact runway readback",()=>{
 const s=createATCState();reachTakeoff(s);
 processATCMessage(s,"SKYFORGE 01, request takeoff");
 assert.equal(s.takeoffClearance,false);
 processATCMessage(s,"cleared for take-off runway 27");
 assert.equal(s.takeoffClearance,false);
 processATCMessage(s,"cleared for take-off runway 09");
 assert.equal(s.takeoffClearance,true);
});
test("landing clearance is denied until airborne and requires readback",()=>{
 const s=createATCState();reachTakeoff(s);
 processATCMessage(s,"request takeoff");processATCMessage(s,"cleared for takeoff runway 09");
 const denied=processATCMessage(s,"request landing");
 assert.match(denied.reply,/unable landing clearance/i);assert.equal(s.landingClearance,false);
 s.airborne=true;
 processATCMessage(s,"request landing clearance");
 assert.equal(s.landingClearance,false);
 processATCMessage(s,"cleared to land runway 09");
 assert.equal(s.landingClearance,true);
});

test("MAYDAY receives priority and can obtain emergency landing clearance",()=>{
 const s=createATCState();
 const distress=processATCMessage(s,"MAYDAY MAYDAY MAYDAY, SKYFORGE 01");
 assert.equal(s.mayday,true);assert.equal(distress.emergency,true);
 processATCMessage(s,"request emergency landing runway 09");
 assert.equal(s.landingClearance,false);
 const readback=processATCMessage(s,"cleared to land runway 09");
 assert.equal(s.landingClearance,true);assert.match(readback.reply,/Emergency landing clearance confirmed/i);
});

test("airport-specific runway assignments are used in clearances and readbacks",()=>{
 const s=createATCState("routine","coast");
 assert.equal(s.runway,"18");
 processATCMessage(s,"request start-up clearance");
 processATCMessage(s,"start-up approved");
 processATCMessage(s,"request taxi to runway 18");
 const taxi=processATCMessage(s,"taxi to runway 18 via Alpha, hold short runway 18");
 assert.equal(taxi.launch,true);
 processATCMessage(s,"request takeoff");
 processATCMessage(s,"cleared for takeoff runway 09");
 assert.equal(s.takeoffClearance,false);
 processATCMessage(s,"cleared for takeoff runway 18");
 assert.equal(s.takeoffClearance,true);
});
