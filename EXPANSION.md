# SKYFORGE Additive Expansion

This expansion is loaded alongside the existing game. It does not replace or rewrite the original academy, aircraft list, hangar, credits, flight modes, 20 control actions, settings, or existing save key.

## New player identity and rank system

- First launch asks the player to enter a display name.
- The name is stored separately in browser local storage under `skyforge-identity-v1`.
- The header displays the fictional SKYFORGE rank before the player's name.
- Rank is calculated from the existing XP total; it does not replace the original game's saved rank field.

| SKYFORGE rank | XP threshold |
|---|---:|
| Cadet Pilot | 0 |
| Aviation Student | 100 |
| Flight Trainee | 350 |
| Junior Pilot | 800 |
| Senior Pilot | 1,600 |
| Flight Leader | 3,000 |
| Squadron Ace | 5,000 |
| Master Aviator | 8,000 |
| Flight Instructor | 12,000 |

These are fictional game ranks inspired by military-style progression. They are not official Indian Air Force ranks, appointments, or qualifications.

## Added modules

- **Aerodynamics Lab:** interactive sliders for angle of attack, speed, air density, and wing area. Displays dynamic pressure and illustrative lift/drag estimates. The model is educational and is not validated aircraft performance data.
- **Mission Centre:** additional briefings that launch one of the original three simulator modes. They do not claim new flight physics or bespoke mission scoring.
- **Smart Instructor:** a curated, keyword-matched aviation science knowledge helper. It is not connected to a generative AI service.
- **Flight Recorder:** samples the displayed flight telemetry locally, saves up to 20 sortie records, plots altitude and airspeed traces, and exports JSON.
- **Career & Awards:** rank progression, XP-to-next-rank display, pilot statistics, and achievements.
- **Environment Centre:** educational descriptions of clear conditions, crosswind, fog, rain, turbulence, and density altitude.
- **Artificial horizon:** an additional attitude indicator overlay during flight, driven by the existing displayed pitch and roll values.

## Storage and privacy

The pilot display name and flight recorder use separate local-storage keys. They are stored in this browser only. Do not enter sensitive personal information. Clearing browser storage can remove this information.

## Not included / future engineering work

The existing flight model remains unchanged by design. The new artificial horizon visualises the existing pitch/roll estimates; it does not make those values physically validated. The Aerodynamics Lab is a separate learning model and does not drive the aircraft in the flight simulator. The Environment Centre is educational and does not alter in-flight weather.

A physically validated six-degree-of-freedom model, aircraft-specific performance, dynamic weather integrated into flight physics, advanced 3D scenery, full replay camera controls, real conversational AI, secure accounts/cloud saves, online multiplayer, and global leaderboards still require further development. Cloud and multiplayer features need a backend service; they cannot be securely delivered by a static GitHub Pages site alone.

SKYFORGE remains a fictional educational game and is not certified flight training.
