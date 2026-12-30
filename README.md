# SKYFORGE — Aviation Academy

SKYFORGE is a mobile-friendly 3D aviation academy and fighter jet flight simulator featuring realistic flight mechanics, cockpit instruments, 20 controls, aircraft hangars, unlockable jets, training lessons, pilot progression, and routine, combat, and night flight missions.

## Project direction

SKYFORGE is intended to grow into a complete educational aviation platform and fictional flight-simulation game. The feature plan includes:

- Responsive, mobile-first interface with landscape flight gameplay.
- 3D hangar and fictional aircraft collection with unlock progression.
- Flight deck telemetry: altitude (MSL), height above ground (AGL), airspeed, Mach, heading, vertical speed, attitude, engine and navigation indications.
- A 20-control touch interface using virtual joysticks, sliders and buttons.
- Flight dynamics for pitch, roll, yaw, throttle, lift, drag, engine response, fuel, flaps, landing gear, brakes and environmental effects.
- Routine flight, fictional arcade combat challenges and night-flight missions.
- Aviation academy lessons, assessments, pilot profile, achievements and progression.
- Daily rewards and persistent player data, with a secure backend planned for shared accounts and server-side reward limits.

## Current prototype

The initial version contains a responsive landing page, a procedural low-poly fictional trainer aircraft rendered with Three.js, a 3D hangar preview with touch/mouse orbit controls, and a demonstration flight-deck dashboard.

**Prototype notice:** the displayed telemetry is illustrative and animated. It is not yet connected to flight physics. The complete simulator, all 20 controls, mission logic, aircraft unlock economy, accounts and secure daily rewards are planned development modules—not features claimed as complete in this first commit.

## Run locally

You can serve the project with any simple static web server. Because the 3D scene uses JavaScript ES modules, opening `index.html` directly as a local file may be blocked by browser security rules.

For example, with Python installed:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000` in a modern browser.

Three.js and OrbitControls are loaded from jsDelivr, and the display font is loaded from Google Fonts, so an internet connection is needed for those external assets.

## Deployment

The project is structured for GitHub Pages. In the repository settings, open **Pages**, choose **Deploy from a branch**, select **main** and **/(root)**, then save.

## Technology

- HTML, CSS and JavaScript modules
- Three.js for real-time 3D graphics
- GitHub for source control and GitHub Pages for static hosting

## Safety and scope

SKYFORGE is an educational fictional simulation. It is not a certified flight-training device and must not be used for real-world aviation decisions. Aircraft names and performance in the game are fictional.

## License

This repository is intended to use the MIT License. Add the standard MIT license file through GitHub's repository license option if it has not already been added.
