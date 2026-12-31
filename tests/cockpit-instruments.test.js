import test from "node:test";
import assert from "node:assert/strict";
import { getCockpitMetrics } from "../cockpit-instruments.js";
test("cockpit instruments report current flight telemetry without inventing values",()=>{
 const m=getCockpitMetrics({speed:245,alt:1200,heading:359,vertical:4.2,fuel:75,throttle:.6,gear:true,flaps:2,engine:true,mach:.7});
 assert.equal(m.speed,245);assert.equal(m.altitude,1200);assert.equal(m.heading,359);assert.equal(m.vertical,"4.2");assert.equal(m.fuel,75);assert.equal(m.rpm,6000);assert.equal(m.gear,"DOWN");assert.equal(m.flaps,2);
});
test("cockpit warnings identify low fuel, unsafe gear, high descent, overspeed and missing ATC clearance",()=>{
 const m=getCockpitMetrics({speed:900,alt:30,vertical:-9,fuel:10,hasTakenOff:true,gear:false,engine:false,atc:{landingClearance:false}});
 assert.ok(m.warnings.includes("FUEL LOW"));assert.ok(m.warnings.includes("LANDING GEAR UP"));assert.ok(m.warnings.includes("HIGH DESCENT RATE"));assert.ok(m.warnings.includes("OVERSPEED"));assert.ok(m.warnings.includes("ENGINE OFF"));assert.ok(m.warnings.includes("LANDING CLEARANCE PENDING"));
});
test("cockpit indicates take-off clearance requirement before departure",()=>{
 const m=getCockpitMetrics({speed:180,alt:0,hasTakenOff:false,engine:true,atc:{takeoffClearance:false}});
 assert.ok(m.warnings.includes("ATC TAKE-OFF CLEARANCE REQUIRED"));
});

test("cockpit altitude adds only a supplied airport elevation",()=>{
 const m=getCockpitMetrics({alt:1200,airportElevationM:73});
 assert.equal(m.altitude,1273);
});
