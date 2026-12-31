// Fixed-step simulation keeps aircraft physics stable while rendering follows the display refresh rate.
export function createFrameStepper(update, { fixedStep = 1 / 60, maxFrameDelta = 0.05, maxSteps = 4 } = {}) {
  if (typeof update !== "function") throw new TypeError("update must be a function");
  if (!(fixedStep > 0) || !(maxFrameDelta > 0) || !(maxSteps >= 1)) {
    throw new RangeError("Frame-step limits must be positive");
  }
  let accumulator = 0;
  return function advance(frameDelta) {
    const safeDelta = Number.isFinite(frameDelta)
      ? Math.max(0, Math.min(frameDelta, maxFrameDelta))
      : 0;
    accumulator = Math.min(accumulator + safeDelta, fixedStep * maxSteps);
    let steps = 0;
    while (accumulator + 1e-10 >= fixedStep && steps < maxSteps) {
      update(fixedStep);
      accumulator -= fixedStep;
      steps += 1;
    }
    return { steps, alpha: Math.max(0, accumulator / fixedStep), frameDelta: safeDelta };
  };
}
