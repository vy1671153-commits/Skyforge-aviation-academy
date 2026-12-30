# SKYFORGE advanced systems expansion

All new systems are optional. Existing choices remain available:
- The original **Classic flight model** remains the default and is still selectable.
- **Calm / clear** remains the original weather option.
- **Standard scenery** and **original aircraft paint** remain available.
- Existing aircraft, hangar, 13-module academy, three flight modes, credits, rewards, 20 control actions, and original local progress store are retained.

## New flight model

The selectable Advanced model is a game-oriented point-mass aerodynamic model. It includes:
- ISA-style temperature, pressure and density variation with altitude.
- Dynamic pressure, lift and drag estimates.
- Lift coefficient varying with angle of attack, flap setting and a simplified stall/separation penalty.
- Thrust, mass, gravity, longitudinal acceleration and flight-path response.
- Damped pitch/roll/yaw control response.
- Gear and flap drag effects, fuel burn, local speed of sound and Mach.
- Wind headwind/crosswind, wind drift, rain drag and turbulence gust effects.

It is more physically grounded than the original arcade-style model, but it is not a validated 6-degree-of-freedom model, does not model aircraft-specific aerodynamic tables or full rigid-body moments, and must not be used for real flight training.

## Added weather choices

- Original: Calm / clear
- Cloudy
- Crosswind
- Rain
- Fog
- Gusty / turbulence

Weather affects the Advanced model through density modifiers, headwind/crosswind, drag and gust disturbance. In Classic mode, the new weather choices alter the scene appearance only; select Advanced to enable weather-driven physics.

## Added scenery choices

- Original standard environment
- Alpine range
- Coastal landscape
- Desert terrain
- City outskirts

The scenery presets add procedural background geometry and lighting/sky changes. They are not detailed geographic terrain or photogrammetry.

## Aircraft customisation

Paint finishes: original, arctic white, midnight blue, crimson and emerald.
Wing markings: none, cyan, orange and white.
The selected appearance is stored separately from the original game progress and appears in the hangar and simulator.

## Google account, squadron rooms and leaderboard

The optional Firebase layer includes:
- Firebase Anonymous Authentication for guest access (no Google account required).
- Join one global lobby; there are no room codes.
- Live roster and flight telemetry updates between authenticated members.
- A Firestore leaderboard whose documents are written by a Cloud Function, not directly by the browser.
- Firestore security rules that prevent client writes to leaderboard entries.
- A Cloud Function that checks basic telemetry ranges and derives leaderboard XP.

This is a first multiplayer milestone: members share a room and telemetry, but aircraft are not yet rendered as synchronised remote aircraft in one shared 3D world. Server-authoritative flight simulation, stronger anti-cheat, voice chat and persistent squadron management remain future work.

## Setup required

Fill in `firebase-config.js` with the Firebase Web App configuration, enable Anonymous Authentication, add the GitHub Pages host to Firebase authorized domains, create Firestore, and deploy:
`firebase deploy --only firestore:rules,functions:verifyFlightAndUpdateLeaderboard`

See `CLOUD-SETUP.md`. No service-account key belongs in the static website.

## Automated tests

`npm test` tests atmosphere trends, lift/drag coefficient behaviour, stall penalty, weather presets, crosswind drift, rain drag and finite integration telemetry. Eight tests currently pass in the local Node run. GitHub Actions also syntax-checks the JavaScript modules. Passing unit tests does not replace browser/device, mobile performance, Google OAuth or multiplayer integration testing.


## Hosting and AI scope

The website is hosted with GitHub Pages. Firebase Hosting and Firebase App Hosting are not used or configured by this project. The AI instructor and its OpenAI/Firebase callable integration have been removed from the app and Cloud Functions. No OpenAI API key or AI tutor deployment is required.
