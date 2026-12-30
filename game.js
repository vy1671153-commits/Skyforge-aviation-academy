import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import { OrbitControls } from "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/controls/OrbitControls.js";

const toast = document.querySelector("#toast");
let toastTimer;
function notify(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
}

function buildAircraft() {
  const jet = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x9eafbd, metalness: 0.72, roughness: 0.32 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x172b3d, metalness: 0.55, roughness: 0.38 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x1a91b5, metalness: 0.65, roughness: 0.12, transparent: true, opacity: 0.82 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0x55d9e8, emissive: 0x0b5260, metalness: 0.5, roughness: 0.35 });

  function shape(geometry, material, position, rotation) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...position);
    if (rotation) mesh.rotation.set(...rotation);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    jet.add(mesh);
    return mesh;
  }

  // Original, low-poly fictional trainer aircraft. This is a visual prototype, not a real aircraft model.
  shape(new THREE.CylinderGeometry(0.28, 0.42, 5.6, 12), bodyMat, [0, 0, 0], [Math.PI / 2, 0, 0]);
  shape(new THREE.ConeGeometry(0.29, 1.25, 12), bodyMat, [0, 0, -3.35], [Math.PI, 0, 0]);
  shape(new THREE.ConeGeometry(0.4, 1.0, 12), darkMat, [0, 0, 3.25], [0, 0, 0]);

  const wingGeo = new THREE.BufferGeometry();
  const wingVertices = new Float32Array([
    0,0,0,  4.2,0,1.05,  3.05,0,2.15,
    0,0,0,  3.05,0,2.15, -3.05,0,2.15,
    0,0,0, -3.05,0,2.15, -4.2,0,1.05
  ]);
  wingGeo.setAttribute("position", new THREE.BufferAttribute(wingVertices, 3));
  wingGeo.computeVertexNormals();
  shape(wingGeo, bodyMat, [0, 0, 0]);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.09, 0.32), darkMat);
  wing.position.set(0, -0.03, 0.85);
  wing.rotation.y = 0.08;
  jet.add(wing);

  const tailGeo = new THREE.BoxGeometry(3.0, 0.08, 0.55);
  const tail = new THREE.Mesh(tailGeo, bodyMat);
  tail.position.set(0, 0.05, 2.45);
  jet.add(tail);

  shape(new THREE.BoxGeometry(0.13, 0.95, 1.05), bodyMat, [0, 0.48, 2.15], [0.18, 0, 0]);
  shape(new THREE.BoxGeometry(0.13, 0.95, 1.05), bodyMat, [0, 0.48, 2.15], [0.18, Math.PI, 0]);

  const canopy = shape(new THREE.SphereGeometry(0.48, 16, 10), glassMat, [0, 0.35, -0.65]);
  canopy.scale.set(0.78, 0.62, 1.75);
  shape(new THREE.CylinderGeometry(0.19, 0.19, 0.15, 12), accentMat, [0, -0.02, 3.82], [Math.PI/2, 0, 0]);
  return jet;
}

function createStage(elementId, options = {}) {
  const host = document.getElementById(elementId);
  if (!host) return null;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  camera.position.set(8, 5, 9);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
  renderer.setSize(host.clientWidth, host.clientHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  host.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight(0xb9e6ff, 0x152236, 2.0));
  const key = new THREE.DirectionalLight(0xffffff, 2.6);
  key.position.set(5, 8, 7);
  scene.add(key);
  const rim = new THREE.PointLight(0x38cce0, 22, 25);
  rim.position.set(-5, 1, -4);
  scene.add(rim);

  const aircraft = buildAircraft();
  aircraft.rotation.y = -0.55;
  aircraft.scale.setScalar(options.scale || 1);
  scene.add(aircraft);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.minDistance = 6;
  controls.maxDistance = 17;
  controls.maxPolarAngle = Math.PI * 0.78;
  controls.target.set(0, 0, 0);
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.65;
  if (options.hangar) {
    camera.position.set(7, 3.5, 8);
    controls.minDistance = 5;
    controls.maxDistance = 14;
  }

  const resize = new ResizeObserver(() => {
    const w = Math.max(host.clientWidth, 1);
    const h = Math.max(host.clientHeight, 1);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
  });
  resize.observe(host);

  let frame = 0;
  let running = true;
  function animate() {
    if (!running) return;
    frame = requestAnimationFrame(animate);
    controls.update();
    renderer.render(scene, camera);
  }
  animate();
  return {
    dispose() {
      running = false;
      cancelAnimationFrame(frame);
      resize.disconnect();
      controls.dispose();
      renderer.dispose();
      host.replaceChildren();
    }
  };
}

let stages = [];
try {
  const heroStage = createStage("hero3d", { scale: 0.9 });
  const hangarStage = createStage("hangar3d", { scale: 0.78, hangar: true });
  stages = [heroStage, hangarStage].filter(Boolean);
} catch (error) {
  console.error("3D scene could not start:", error);
  notify("3D preview could not start. Check your browser's WebGL support and internet connection.");
}

document.querySelector("#enterHangar").addEventListener("click", () => {
  document.querySelector("#hangar").scrollIntoView({ behavior: "smooth" });
});
document.querySelector("#startFlight").addEventListener("click", () => {
  notify("SKY-01 selected. Full flight controls and physics are the next development module.");
  document.querySelector("#instruments").scrollIntoView({ behavior: "smooth" });
});
document.querySelector("#academyInfo").addEventListener("click", () => {
  document.querySelector("#academy").scrollIntoView({ behavior: "smooth" });
});
document.querySelector("#soundToggle").addEventListener("click", () => {
  notify("Audio is planned for a later simulator update.");
});

// Prototype-only telemetry animation. Replace with physics-engine outputs in the flight module.
let elapsed = 0;
const telemetryTimer = window.setInterval(() => {
  elapsed += 0.12;
  const speed = Math.round(320 + Math.sin(elapsed) * 12);
  const altitude = Math.round(1200 + Math.sin(elapsed * 0.45) * 18);
  const heading = Math.round((90 + Math.sin(elapsed * 0.2) * 4 + 360) % 360);
  document.querySelector("#speedValue").innerHTML = speed + ' <small>km/h</small>';
  document.querySelector("#altitudeValue").innerHTML = altitude.toLocaleString("en-IN") + ' <small>m</small>';
  document.querySelector("#heightValue").innerHTML = (altitude - 350).toLocaleString("en-IN") + ' <small>m</small>';
  document.querySelector("#machValue").textContent = (speed / 1225).toFixed(2);
  document.querySelector("#headingValue").innerHTML = String(heading).padStart(3, "0") + ' <small>°</small>';
  document.querySelector("#verticalValue").innerHTML = (Math.cos(elapsed * 0.45) * 2.1).toFixed(1) + ' <small>m/s</small>';
}, 900);

window.addEventListener("pagehide", () => {
  window.clearInterval(telemetryTimer);
  stages.forEach(stage => stage.dispose());
});
