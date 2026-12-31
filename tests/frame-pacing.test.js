import test from "node:test";
import assert from "node:assert/strict";
import { createFrameStepper } from "../frame-pacing.js";

test("30 FPS display frames advance two fixed 60 Hz physics steps", () => {
  const deltas = [];
  const advance = createFrameStepper(dt => deltas.push(dt));
  const result = advance(1 / 30);
  assert.equal(result.steps, 2);
  assert.equal(deltas.length, 2);
  assert.ok(deltas.every(dt => Math.abs(dt - 1 / 60) < 1e-12));
});

test("long frame stalls are capped instead of causing a simulation jump", () => {
  let steps = 0;
  const advance = createFrameStepper(() => steps++);
  const result = advance(0.5);
  assert.equal(result.frameDelta, 0.05);
  assert.equal(result.steps, 3);
  assert.equal(steps, 3);
});

test("invalid and negative frame deltas do not advance physics", () => {
  let steps = 0;
  const advance = createFrameStepper(() => steps++);
  assert.equal(advance(-1).steps, 0);
  assert.equal(advance(Number.NaN).steps, 0);
  assert.equal(advance(Number.POSITIVE_INFINITY).steps, 0);
  assert.equal(steps, 0);
});

test("sub-frame time is carried forward without losing smooth progress", () => {
  let steps = 0;
  const advance = createFrameStepper(() => steps++);
  advance(1 / 120);
  assert.equal(steps, 0);
  advance(1 / 120);
  assert.equal(steps, 1);
});
