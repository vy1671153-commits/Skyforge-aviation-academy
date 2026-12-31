import test from "node:test";
import assert from "node:assert/strict";
import {multiplayerSpawn,isMultiplayerHit,applyMultiplayerDamage,multiplayerScoreAfterResult} from "../multiplayer-combat.js";
test("multiplayer pilots receive deterministic separated airborne spawn points",()=>{
 const a=multiplayerSpawn("pilot-a"),b=multiplayerSpawn("pilot-b");
 assert.deepEqual(a,multiplayerSpawn("pilot-a"));
 assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>1);
 assert.ok(Math.abs(Math.hypot(a.x,a.z)-34)<.01);
});
test("multiplayer hit validation checks range and forward firing cone",()=>{
 assert.equal(isMultiplayerHit({x:0,z:0,heading:90},{x:20,z:0}),true);
 assert.equal(isMultiplayerHit({x:0,z:0,heading:90},{x:-20,z:0}),false);
 assert.equal(isMultiplayerHit({x:0,z:0,heading:90},{x:60,z:0}),false);
});
test("multiplayer health falls to zero with weapon damage",()=>{
 assert.deepEqual(applyMultiplayerDamage(100,"gun"),{health:88,damage:12,defeated:false});
 assert.deepEqual(applyMultiplayerDamage(45,"missile"),{health:0,damage:45,defeated:true});
});
test("multiplayer score awards one point to winner and resets defeated pilot to zero",()=>{
 assert.equal(multiplayerScoreAfterResult(0,"win"),1);
 assert.equal(multiplayerScoreAfterResult(7,"loss"),0);
});
