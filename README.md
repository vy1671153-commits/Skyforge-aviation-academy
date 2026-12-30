# SKYFORGE — Aviation Academy & Flight Simulator

SKYFORGE is a mobile-first educational aviation academy and fictional 3D flight-simulation game. This branch contains a much larger playable prototype covering the academy-to-hangar-to-flight progression.

## Implemented in this branch

- Grand landing screen and interactive 3D aircraft preview.
- Thirteen aviation-science learning modules with knowledge checks and a qualification screen.
- Pilot profile, XP, ranks, flight records and credits.
- Eight fictional aircraft in an unlockable hangar shop.
- Daily reward claim with a one-per-local-calendar-day check in browser storage.
- Three mission choices: routine flight, fictional arcade airstrike challenge, and night flying.
- Three.js 3D flight scene, runway, runway lights, simple aircraft motion and five fictional training-drone targets.
- Flight-deck telemetry: altitude, AGL, airspeed, Mach, heading, vertical speed, G indication, angle of attack, RPM, fuel, gear and flaps.
- Touch joystick, throttle slider, keyboard support and 20 named controls / control actions.
- Pause, settings, low/medium/high graphics selection, metric/imperial display preference and local progress save.

## Important prototype boundaries

This is a substantial browser-game prototype, not a certified or aerodynamically validated simulator. The current flight model is deliberately simplified for game interaction; its G indication, angle of attack, atmosphere, lift, drag and aircraft performance are illustrative approximations. The runway/terrain is a simple scene, and landing completion is detected by a basic game condition. The arcade mission uses fictional glowing training targets and does not model real-world weapons or tactics.

The daily reward is limited using local browser storage only. It is **not** a server-controlled anti-cheat system: clearing browser data, changing devices or manipulating local storage can bypass it. A production shared account, cloud save and secure daily reward require a backend, authentication, database and server-side validation.

## Run

Serve the repository root with a static web server. ES modules generally do not run when the HTML file is opened directly as a `file://` URL.

```bash
python -m http.server 8000
```

Open `http://localhost:8000` in a modern browser with WebGL and internet access. Three.js and fonts are loaded from CDNs.

## GitHub Pages

In repository Settings → Pages, select **Deploy from a branch**, branch **main** (or merge this branch first), folder **/(root)**, then Save.

## Controls

Touch: use the on-screen joystick, throttle slider and flight-control buttons.

Keyboard:
- W / S or arrow up / down: pitch
- A / D or arrow left / right: roll
- Q / E: yaw
- Shift / Control: throttle up / down
- Escape: pause

The on-screen 20-control panel also includes airbrake, gear, flaps, brakes, engine, camera, instruments, autopilot, trim, pause and mission information.

## Safety

SKYFORGE is an educational fictional game, not real-world pilot training. It must not be used for aircraft operation, navigation, weapons training or aviation decisions. All aircraft names and performance are fictional.


## Expanded compulsory flight-science academy

The academy now contains 13 sequential modules with knowledge checks: atmosphere and four forces; Newton's laws and momentum; Bernoulli and continuity; aerofoils and lift; boundary layers and stalls; drag and propulsion; compressibility and Mach; stability and controls; turns and load factor; weather and performance; take-off; landing and ground effect; and instruments/equation integration.

All modules must be completed before the qualification screen unlocks the hangar. This is an educational overview, not a complete professional ground-school syllabus or approved flight instruction.

## Simulation limitations

The current flight model is a simplified arcade-style prototype. Its displayed angle of attack, G-load, Mach, vertical speed and other telemetry are estimates derived from simplified game variables, not validated aerodynamic calculations or certified instrument models. The simulator does not yet implement a validated six-degree-of-freedom flight-dynamics model, aircraft-specific performance tables, realistic atmosphere/wind modelling, or professional cockpit systems. Do not use it for real flight training or aircraft decisions.

The 20 named control actions are represented in the flight UI (six primary directional inputs and fourteen system actions). Actual behaviour and usability still require device/browser testing before calling the game release-ready.
