# SKYFORGE aircraft model assets

SKYFORGE loads real glTF binary (GLB) aircraft meshes through Three.js GLTFLoader. These are 3D models with embedded materials/textures, not flat photographs. The same loaded model object is used by the flight camera system, so cockpit, chase, front, top and below views observe the same aircraft in the scene.

## External model sources

- **F-15 Eagle** — Innerscene, public-domain CC0; about 48,000 triangles with embedded 4K base-colour, normal and metallic-roughness textures.
  - Model page: https://www.innerscene.com/tools/library/3d-parts/f-15-eagle-fighter-jet-e1d11142
  - GLB: https://www.innerscene.com/api/library/f-15-eagle-fighter-jet-e1d11142/download
- **Modern Fighter Jet** — Mint, CC0 1.0; 19,894 triangles, 1.6 MB GLB, three embedded textures.
  - Model page: https://mint.gg/free-3d-models/modern-fighter-jet
  - GLB: https://mint.gg/free-3d-models/download/modern-fighter-jet.glb
- **Stealth Fighter Jet** — Mint, CC0 1.0; 19,190 triangles, 1.2 MB GLB, three embedded textures.
  - Model page: https://mint.gg/free-3d-models/stealth-fighter-jet
  - GLB: https://mint.gg/free-3d-models/download/stealth-fighter-jet.glb
- **High Altitude Reconnaissance Jet** — Mint, CC0 1.0; 19,136 triangles, 1.4 MB GLB, three embedded textures.
  - Model page: https://mint.gg/free-3d-models/high-altitude-reconnaissance-jet
  - GLB: https://mint.gg/free-3d-models/download/high-altitude-reconnaissance-jet.glb
- **Stealth Fighter LOD fallback** — tevy, CC0 1.0; LOD0/1/2 GLB variants.
  - Model page: https://tevy.dev/models/stealth-fighter
  - GLB: https://tevy.dev/models/stealth-fighter/v1/lod0.glb

## Aircraft selection mapping

The eight fictional SKYFORGE hangar aircraft are currently mapped onto four distinct imported GLB assets (F-15, Modern Fighter, Stealth Fighter and Reconnaissance Jet). This replaces the procedural geometric aircraft placeholders when an external GLB loads successfully. It does **not** yet mean there are eight individually authored, aircraft-specific GLB models. If a remote model host is unavailable or blocks cross-origin loading, the loader tries alternate CC0 sources and finally retains the procedural fallback.

The imported aircraft is normalized to the simulator's common scene scale. A separate simulator root preserves flight transforms, cockpit overlay, engine effects and animated landing-gear controls. Multiplayer remote aircraft use the same model-loading path.

## Important limitations

- These downloaded models are static meshes; SKYFORGE adds its own flight movement, engine effects and landing-gear animation. The GLBs do not contain certified flight-control animations or a fully functional real cockpit.
- Cockpit displays and flight controls are educational game overlays, not operational aircraft avionics.
- External hosting and browser CORS policies can affect whether a model loads. Live browser verification is still required.
- SKYFORGE is a fictional educational video game, not a real aircraft trainer.
