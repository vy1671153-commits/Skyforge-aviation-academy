# SKYFORGE advanced systems expansion

The expanded systems are part of the main simulator experience. Mandatory ATC clearance applies to every sortie. Existing choices remain available:
- The **Advanced aerodynamic flight model** is the recommended default; the original **Classic flight model** remains selectable.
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

## Adaptive graphics

The 3D renderer samples frame rate over four-second windows. It lowers or raises render resolution and shadow quality through the low, medium, high and ultra levels when sustained performance crosses the adaptive thresholds. The renderer continues to use the existing frame-step limits to avoid large physics steps after a slow frame. This is a client-side visual optimisation; actual performance varies by device and browser.

## Global multiplayer combat

The global lobby uses Firebase Anonymous Authentication and one shared presence collection. Joining multiplayer begins with mandatory training ATC communication, then places the pilot airborne at approximately 1,200 m in a separated spawn slot. Each player has a health bar and score panel visible only in multiplayer. Gun hits deal 12 health points and missiles deal 45. When health reaches zero, the defeated pilot's score is reset to zero, the opponent receives one point, and the aircraft respawns after five seconds. These are fictional arcade combat mechanics, not real weapons training or an authoritative competitive server.

## Automated tests

`npm test` tests atmosphere trends, lift/drag coefficient behaviour, stall penalty, weather presets, crosswind drift, rain drag and finite integration telemetry. The current automated suite contains 57 passing tests. GitHub Actions also syntax-checks the JavaScript modules. Passing unit tests does not replace browser/device, mobile performance, Google OAuth or multiplayer integration testing.

## Mandatory training ATC radio protocol

Every sortie begins in the pre-flight radio dialog. The pilot must transmit their callsign and the airport's verification codeword before start-up approval is issued. ATC then assigns a four-digit training squawk; the pilot must read back the start-up approval and squawk before taxi clearance can be requested. Taxi routing and hold-short instructions require a correct readback. Take-off and landing each require a separate clearance and runway readback. The ATC transcript remains visible after the flight deck opens.

| Training airport | Verification codeword | Training squawk | Runway |
|---|---|---:|---:|
| Tezpur Training Field | ORBIT | 4271 | 09 |
| Highland Ridge Airfield | SUMMIT | 3146 | 04 |
| Coastal Point Airport | HORIZON | 5823 | 18 |
| Desert Range Base | NOMAD | 6412 | 13 |
| Aster Naval Training Deck | ANCHOR | 7354 | 09 |

Microphone speech recognition accepts common spoken number forms where the browser supports the Web Speech API. The pilot can always type transmissions instead. This is scripted fictional training ATC, not an operational controller.
