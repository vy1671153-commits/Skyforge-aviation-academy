import test from "node:test";
import assert from "node:assert/strict";
import { createATCState, processATCMessage, getATCExample } from "../atc-system.js";
function reachTakeoff(state,word="ORBIT",squawk="4271",runway="09"){
 processATCMessage(state,"SKYFORGE 01, request start-up clearance, codeword "+word);
 processATCMessage(state,"SKYFORGE 01, start-up approved, squawk "+squawk);
 processATCMessage(state,"SKYFORGE 01, request taxi to runway "+runway);
 return processATCMessage(state,"SKYFORGE 01, taxi to runway "+runway+" via Alpha, hold short runway "+runway);
}
test("ATC requires start-up request, verification word, squawk readback and taxi hold-short readback",()=>{
 const s=createATCState();assert.equal(s.taxiClearance,false);
 processATCMessage(s,"SKYFORGE 01, request start-up clearance, codeword ORBIT");
 assert.equal(s.stage,"startup-readback");
 processATCMessage(s,"SKYFORGE 01, start-up approved, squawk 4271");
 assert.equal(s.stage,"taxi-request");
 processATCMessage(s,"SKYFORGE 01, request taxi to runway 09");
 assert.equal(s.taxiClearance,false);
 const r=processATCMessage(s,"SKYFORGE 01, taxi to runway 09 via Alpha, hold short runway 09");
 assert.equal(r.launch,true);assert.equal(s.taxiClearance,true);
});
test("ATC rejects a taxi readback that omits the assigned taxiway Alpha",()=>{
 const s=createATCState();
 processATCMessage(s,"SKYFORGE 01, request start-up clearance, codeword ORBIT");
 processATCMessage(s,"SKYFORGE 01, start-up approved, squawk 4271");
 processATCMessage(s,"SKYFORGE 01, request taxi to runway 09");
 processATCMessage(s,"SKYFORGE 01, taxi to runway 09, hold short runway 09");
 assert.equal(s.taxiClearance,false);
 assert.equal(s.stage,"taxi-readback");
});
test("incorrect taxi readback does not grant taxi clearance",()=>{
 const s=createATCState();
 processATCMessage(s,"SKYFORGE 01, request start-up clearance, codeword ORBIT");
 processATCMessage(s,"SKYFORGE 01, start-up approved, squawk 4271");
 processATCMessage(s,"SKYFORGE 01, request taxi to runway 09");
 processATCMessage(s,"SKYFORGE 01, taxi to runway 09");
 assert.equal(s.taxiClearance,false);assert.equal(s.stage,"taxi-readback");
});
test("take-off clearance requires a callsign request and exact runway readback",()=>{
 const s=createATCState();reachTakeoff(s);
 processATCMessage(s,"request takeoff");
 assert.equal(s.takeoffClearance,false);
 processATCMessage(s,"SKYFORGE 01, request takeoff");
 processATCMessage(s,"SKYFORGE 01, cleared for take-off runway 27");
 assert.equal(s.takeoffClearance,false);
 processATCMessage(s,"SKYFORGE 01, cleared for take-off runway 09");
 assert.equal(s.takeoffClearance,true);
});
test("landing clearance is denied until airborne and requires readback",()=>{
 const s=createATCState();reachTakeoff(s);
 processATCMessage(s,"SKYFORGE 01, request takeoff");
 processATCMessage(s,"SKYFORGE 01, cleared for takeoff runway 09");
 const denied=processATCMessage(s,"SKYFORGE 01, request landing");
 assert.match(denied.reply,/unable landing clearance/i);assert.equal(s.landingClearance,false);
 s.airborne=true;
 processATCMessage(s,"SKYFORGE 01, request landing clearance");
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
test("airport-specific runway and radio code assignments are used",()=>{
 const s=createATCState("routine","coast");
 assert.equal(s.runway,"18");assert.equal(s.trainingCodeword,"HORIZON");assert.equal(s.squawkCode,"5823");
 assert.equal(reachTakeoff(s,"HORIZON","5823","18").launch,true);
 processATCMessage(s,"SKYFORGE 01, request takeoff");
 processATCMessage(s,"SKYFORGE 01, cleared for takeoff runway 09");
 assert.equal(s.takeoffClearance,false);
 processATCMessage(s,"SKYFORGE 01, cleared for takeoff runway 18");
 assert.equal(s.takeoffClearance,true);
});
test("ATC rejects a missing callsign or incorrect verification codeword",()=>{
 const missing=createATCState();
 processATCMessage(missing,"request start-up clearance, codeword ORBIT");
 assert.equal(missing.stage,"startup-request");
 const wrong=createATCState();
 processATCMessage(wrong,"SKYFORGE 01, request start-up clearance, codeword FALCON");
 assert.equal(wrong.stage,"startup-request");
 const correct=createATCState();
 processATCMessage(correct,"SKYFORGE 01, request start-up clearance, codeword ORBIT");
 assert.equal(correct.stage,"startup-readback");
});
test("ATC requires the assigned squawk code in the start-up readback",()=>{
 const s=createATCState();
 processATCMessage(s,"SKYFORGE 01, request start-up clearance, codeword ORBIT");
 processATCMessage(s,"SKYFORGE 01, start-up approved, squawk 0000");
 assert.equal(s.stage,"startup-readback");
 processATCMessage(s,"SKYFORGE 01, start-up approved, squawk 4271");
 assert.equal(s.stage,"taxi-request");
});

test("ATC accepts spoken callsign, squawk digits and runway phraseology from speech recognition",()=>{
 const state=createATCState();
 processATCMessage(state,"SKYFORGE zero one, request start up clearance, codeword ORBIT");
 assert.equal(state.stage,"startup-readback");
 processATCMessage(state,"SKYFORGE zero one, start up approved, squawk four two seven one");
 assert.equal(state.stage,"taxi-request");
 processATCMessage(state,"SKYFORGE zero one, request taxi to runway zero niner");
 const result=processATCMessage(state,"SKYFORGE zero one, taxi to runway zero niner via Alpha, hold short runway zero niner");
 assert.equal(result.launch,true);
});

test("radio coach provides a stage-specific start-up transmission",()=>{
 const s=createATCState();assert.match(getATCExample(s),/request start-up clearance.*ORBIT/i);
});
test("radio coach suggests taxi-complete and hold-short phraseology before take-off",()=>{
 const s=createATCState();reachTakeoff(s);assert.match(getATCExample(s),/taxi complete.*holding short runway zero niner/i);
});
test("ATC acknowledges taxi complete using Roger while retaining hold-short requirement",()=>{
 const s=createATCState();reachTakeoff(s);
 const r=processATCMessage(s,"SKYFORGE 01, taxi complete, holding short runway zero niner");
 assert.match(r.reply,/Roger/i);assert.equal(s.taxiComplete,true);assert.equal(s.takeoffClearance,false);
});

test("ATC accepts concise ready-for-departure wording after taxi",()=>{
 const s=createATCState();reachTakeoff(s);
 const r=processATCMessage(s,"SKYFORGE 01, ready for departure");
 assert.match(r.reply,/cleared for take-off/i);assert.equal(s.stage,"takeoff-readback");
});
test("ATC accepts Affirm as a start-up acknowledgement",()=>{
 const s=createATCState();
 processATCMessage(s,"SKYFORGE 01, request start-up clearance, codeword ORBIT");
 processATCMessage(s,"SKYFORGE 01, start-up affirm, squawk four two seven one");
 assert.equal(s.stage,"taxi-request");
});
