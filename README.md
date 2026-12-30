# SKYFORGE — Aviation Academy & Flight Simulator

SKYFORGE is a mobile-first educational aviation academy and fictional 3D flight-simulation game. This branch contains a much larger playable prototype covering the academy-to-hangar-to-flight progression.

## Implemented in this branch

- Grand landing screen and interactive 3D aircraft preview.
- Six aviation-science learning modules with knowledge checks and a qualification screen.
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
