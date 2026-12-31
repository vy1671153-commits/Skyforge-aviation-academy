import test from "node:test";
import assert from "node:assert/strict";
import { createATCState, processATCMessage } from "../atc-system.js";
function reachTakeoff(state){
 processATCMessage(state,"SKYFORGE 01, SKYFORGE 01, request start-up clearance, codeword ORBIT, codeword ORBIT");
 processATCMessage(state,"SKYFORGE 01, SKYFORGE 01, start-up approved, squawk 4271, squawk 4271");
 processATCMessage(state,"SKYFORGE 01, SKYFORGE 01, request SKYFORGE 01, taxi to runway 09");
 return processATCMessage(state,"SKYFORGE 01, SKYFORGE 01, SKYFORGE 01, taxi to runway 09 via Alpha, hold short runway 09");
}
test("ATC requires start-up request, readback, taxi request and correct hold-short readback",()=>{
 const s=createATCState();assert.equal(s.taxiClearance,false);
 processATCMessage(s,"SKYFORGE 01, SKYFORGE 01, request start-up clearance, codeword ORBIT, codeword ORBIT");
 assert.equal(s.stage,"startup-readback");
 processATCMessage(s,"SKYFORGE 01, SKYFORGE 01, start-up approved, squawk 4271, squawk 4271");
 assert.equal(s.stage,"taxi-request");
 processATCMessage(s,"SKYFORGE 01, SKYFORGE 01, request SKYFORGE 01, taxi to runway 09");
 assert.equal(s.taxiClearance,false);
 const r=processATCMessage(s,"SKYFORGE 01, SKYFORGE 01, SKYFORGE 01, taxi to runway 09 via Alpha, hold short runway 09");
 assert.equal(r.launch,true);assert.equal(s.taxiClearance,true);
});
test("incorrect taxi readback does not grant taxi clearance",()=>{
 const s=createATCState();
 processATCMessage(s,"SKYFORGE 01, request start-up clearance, codeword ORBIT");processATCMessage(s,"SKYFORGE 01, start-up approved, squawk 4271");
 processATCMessage(s,"SKYFORGE 01, request SKYFORGE 01, taxi to runway 09");
 processATCMessage(s,"SKYFORGE 01, taxi to runway 09");
 assert.equal(s.taxiClearance,false);assert.equal(s.stage,"taxi-readback");
});
test("take-off clearance requires a request and exact runway readback",()=>{
 const s=createATCState();reachTakeoff(s);
 processATCMessage(s,"SKYFORGE 01, SKYFORGE 01, request takeoff");
 assert.equal(s.takeoffClearance,false);
 processATCMessage(s,"SKYFORGE 01, cleared for take-off runway 27");
 assert.equal(s.takeoffClearance,false);
 processATCMessage(s,"SKYFORGE 01, cleared for take-off runway 09");
 assert.equal(s.takeoffClearance,true);
});
test("landing clearance is denied until airborne and requires readback",()=>{
 const s=createATCState();reachTakeoff(s);
 processATCMessage(s,"SKYFORGE 01, request takeoff");processATCMessage(s,"SKYFORGE 01, cleared for takeoff runway 09");
 const denied=processATCMessage(s,"SKYFORGE 01, request landing");
 assert.match(denied.reply,/unable landing clearance/i);assert.equal(s.landingClearance,false);
 s.airborne=true;
 processATCMessage(s,"SKYFORGE 01, SKYFORGE 01, request landing clearance");
 assert.equal(s.landingClearance,false);
 processATCMessage(s,"SKYFORGE 01, cleared to land runway 09");
 assert.equal(s.landingClearance,true);
});

test("MAYDAY receives priority and can obtain emergency landing clearance",()=>{
 const s=createATCState();
 const distress=processATCMessage(s,"MAYDAY MAYDAY MAYDAY, SKYFORGE 01");
 assert.equal(s.mayday,true);assert.equal(distress.emergency,true);
 processATCMessage(s,"SKYFORGE 01, request emergency landing runway 09");
 assert.equal(s.landingClearance,false);
 const readback=processATCMessage(s,"SKYFORGE 01, cleared to land runway 09");
 assert.equal(s.landingClearance,true);assert.match(readback.reply,/Emergency landing clearance confirmed/i);
});

test("airport-specific runway assignments are used in clearances and readbacks",()=>{
 const s=createATCState("routine","coast");
 assert.equal(s.runway,"18");
 processATCMessage(s,"SKYFORGE 01, request start-up clearance, codeword HORIZON");
 processATCMessage(s,"SKYFORGE 01, start-up approved, squawk 5823");
 processATCMessage(s,"SKYFORGE 01, request taxi to runway 18");
 const taxi=processATCMessage(s,"SKYFORGE 01, taxi to runway 18 via Alpha, hold short runway 18");
 assert.equal(taxi.launch,true);
 processATCMessage(s,"SKYFORGE 01, request takeoff");
 processATCMessage(s,"SKYFORGE 01, cleared for takeoff runway 09");
 assert.equal(s.takeoffClearance,false);
 processATCMessage(s,"SKYFORGE 01, cleared for takeoff runway 18");
 assert.equal(s.takeoffClearance,true);
});

test("ATC rejects a missing callsign or incorrect verification codeword",()=>{
 const missing=createATCState();
 assert.equal(processATCMessage(missing,"request start-up clearance, codeword ORBIT").accepted,true);
 assert.equal(missing.stage,"startup-request");
 const wrong=createATCState();
 processATCMessage(wrong,"SKYFORGE 01, request start-up clearance, codeword FALCON");
 assert.equal(wrong.stage,"startup-request");
 const correct=createATCState();
 processATCMessage(correct,"SKYFORGE 01, request start-up clearance, codeword ORBIT");
 assert.equal(correct.stage,"startup-readback");
});
test("ATC requires correct assigned squawk code in the start-up readback",()=>{
 const s=createATCState();
 processATCMessage(s,"SKYFORGE 01, request start-up clearance, codeword ORBIT");
 processATCMessage(s,"SKYFORGE 01, start-up approved, squawk 0000");
 assert.equal(s.stage,"startup-readback");
 processATCMessage(s,"SKYFORGE 01, start-up approved, squawk 4271");
 assert.equal(s.stage,"taxi-request");
});
