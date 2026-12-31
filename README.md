# SKYFORGE — Aviation Academy & Flight Simulator

SKYFORGE is a mobile-first educational aviation academy and fictional 3D flight-simulation game. This branch contains a much larger playable prototype covering the academy-to-hangar-to-flight progression.

## Implemented in this branch

- Grand landing screen and interactive 3D aircraft preview.
- Thirteen aviation-science learning modules with knowledge checks and a qualification screen.
- Pilot profile, XP, ranks, flight records and credits.
- Eight fictional aircraft in an unlockable hangar shop.
- Daily reward claim with a one-per-local-calendar-day check in browser storage.
- Core sortie modes: routine flight, fictional arcade airstrike, night flying and airport route; four additional scenarios cover emergency landing, mountain flying, aerobatics and carrier landing.
- Three.js airport-specific 3D scenes for a valley field, mountain airfield, coastal airport, desert base and fictional carrier deck, with runway alignment and terrain landmarks.
- Flight-deck telemetry and artificial horizon, plus radar/navigation readouts, runway alignment, heading error, FPS monitoring and adaptive graphics quality.
- Touch joystick, throttle slider, keyboard support and 20 named controls / control actions.
- Pause, settings, adaptive graphics quality, metric/imperial display preference and local progress save.
- Mandatory typed or microphone-based training ATC clearances, spoken ATC responses, airport-aware runway assignments, controller handoffs and a scripted MAYDAY/emergency-landing flow.\n- Four additional mission briefings with telemetry-based objective checks.\n- Flight recorder archive with timeline playback, altitude/airspeed charts and JSON export.\n- Shared 3D global lobby with Supabase email/password accounts, synchronized remote aircraft positions, combat events and live pilot roster.\n- Eight distinct procedural aircraft silhouettes, with a separate licensed model for the SKY-04 display aircraft.

## Important prototype boundaries

This is a substantial browser-game prototype, not a certified or aerodynamically validated simulator. The flight model, G indication, angle of attack, atmosphere, lift, drag and aircraft performance are simplified game approximations. Airport geometry, terrain, aircraft variants, mission objectives and ATC are fictional training-game systems. Multiplayer aircraft positions are synchronized between clients but are not driven by an authoritative server, so latency and client-side manipulation can cause discrepancies. The arcade mission uses fictional training targets and does not model real-world weapons or tactics.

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

The flight model is a simplified educational game model. Displayed angle of attack, G-load, Mach, vertical speed and other telemetry are estimates, not validated aerodynamic calculations or certified instrument models. The aircraft performance profiles and procedural silhouettes are not equivalent to fully validated aircraft-specific flight-dynamics models or individually authored high-fidelity 3D assets. ATC is deterministic scripted training logic, not a live air-traffic-control service. Do not use SKYFORGE for real flight training or aircraft decisions.

The 20 named control actions are represented in the flight UI (six primary directional inputs and fourteen system actions). Actual behaviour and usability still require device/browser testing before calling the game release-ready.


## Advanced systems milestone

The Supabase migration branch replaces Firebase authentication, multiplayer presence and leaderboard storage with Supabase Auth, Realtime and PostgreSQL. The Supabase SQL migration and Developer Panel Edge Function must be deployed in the Supabase dashboard; test two separate accounts/devices before release.


## Supabase backend

See [CLOUD-SETUP.md](CLOUD-SETUP.md) for Supabase Auth, multiplayer, leaderboard, RLS and Developer Panel deployment steps. The website browser contains only the public publishable key; server secrets stay in Supabase Edge Function secrets.
