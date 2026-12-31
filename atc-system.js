/* SKYFORGE deterministic training ATC. This is a fictional educational simulation,
   not a real ATC service or operational aviation communication system. */
const RUNWAY_BY_AIRPORT={tezu:"09",highland:"04",coast:"18",desert:"13",carrier:"09"};
export function createATCState(mode="routine",airportId="tezu"){
 const runway=RUNWAY_BY_AIRPORT[airportId]||"09";
 return {mode,airportId,callSign:"SKYFORGE 01",runway,controller:"GROUND",stage:"startup-request",taxiClearance:false,takeoffClearance:false,landingClearance:false,airborne:false,mayday:false,emergencyAcknowledged:false,transcript:[]};
}
const norm=s=>String(s||"").toLowerCase().replace(/[’']/g,"'").replace(/[^a-z0-9 ]/g," ").replace(/\s+/g," ").trim();
const runwayReadback=(s,runway="09")=>{
 const words={"04":"zero four","09":"zero niner","13":"one three","18":"one eight"}[runway]||runway;
 return new RegExp("runway\\\\s*"+runway+"|runway "+words,"i").test(s);
};
