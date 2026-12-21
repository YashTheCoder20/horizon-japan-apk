import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { SMAAPass } from 'three/examples/jsm/postprocessing/SMAAPass.js';
import { ALL_CARS, type GfxPreset, loadSave, writeSave, getTimedMarketCars } from './economy';
import { buildJapanOpenWorld } from './world3d';
import { buildCrispHybridCar } from './carBuilder';

const save = loadSave();

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(save.gfx.resScale);
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = save.gfx.exposure;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);
renderer.domElement.id = 'game-canvas';

const scene = new THREE.Scene();
const fog = new THREE.FogExp2(0x281845, 0.002);
scene.fog = fog;

const camera = new THREE.PerspectiveCamera(64, window.innerWidth / window.innerHeight, 0.5, save.gfx.drawDistance);

const ambientLight = new THREE.AmbientLight(0xb8c8ff, 1.45);
scene.add(ambientLight);

const sunLight = new THREE.DirectionalLight(0xffb07c, 2.6);
sunLight.position.set(120, 160, 90);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
scene.add(sunLight);

let japanWorld = buildJapanOpenWorld(scene, save.gfx.preset === 'HIGH' || save.gfx.preset === 'ULTRA');

const carGroup = new THREE.Group();
const carMeshRoot = new THREE.Group();
carGroup.add(carMeshRoot);
const wheels: THREE.Mesh[] = [];

function getEquippedCar() {
  return ALL_CARS.find(c => c.id === save.equippedCar) || ALL_CARS[0];
}

function refreshPlayerCar() {
  const spec = getEquippedCar();
  const color = save.carColors[spec.id] ?? spec.defaultColor;
  buildCrispHybridCar(carMeshRoot, wheels, spec, color);
}
refreshPlayerCar();

const headLight = new THREE.SpotLight(0xfff5e4, 22, 100, Math.PI / 4, 0.35);
headLight.position.set(0, 1.05, -2.1);
headLight.target.position.set(0, 0, -32);
carGroup.add(headLight, headLight.target);
scene.add(carGroup);

// Post-Processing Pipeline (SMAA Anti-Aliasing + Bloom)
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.55, 0.4, 0.85);
composer.addPass(bloomPass);
const smaaPass = new SMAAPass();
composer.addPass(smaaPass);

// AI Traffic
interface TrafficCar { mesh: THREE.Group; axis: 'x' | 'z'; dir: number; speed: number; }
const trafficCars: TrafficCar[] = [];
const tColors = [0x90e0ef, 0xf4a261, 0xe9c46a, 0xa8dadc, 0xffffff];
const tGlass = new THREE.MeshStandardMaterial({ color: 0x090c14, roughness: 0.1, metalness: 0.9 });

for (let i = 0; i < 18; i++) {
  const tGroup = new THREE.Group();
  const tBody = new THREE.Mesh(
    new THREE.BoxGeometry(2.0, 0.85, 4.2),
    new THREE.MeshStandardMaterial({ color: tColors[i % tColors.length], roughness: 0.3, metalness: 0.6 })
  );
  tBody.position.y = 0.65;
  const tCabin = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.5, 2.0), tGlass);
  tCabin.position.y = 1.25;
  tGroup.add(tBody, tCabin);

  const onZ = i % 2 === 0;
  const lane = ((i % 5) - 2) * 400 + (i % 2 === 0 ? 5 : -5);
  const along = (Math.random() - 0.5) * 2400;
  tGroup.position.set(onZ ? lane : along, 0, onZ ? along : lane);
  if (!onZ) tGroup.rotation.y = Math.PI / 2;

  scene.add(tGroup);
  trafficCars.push({ mesh: tGroup, axis: onZ ? 'z' : 'x', dir: i % 3 === 0 ? -1 : 1, speed: 16 + (i % 6) * 2 });
}

interface RaceEvent { id: string; name: string; category: string; x: number; z: number; distance: number; rewardCr: number; mesh: THREE.Mesh; }
const raceEvents: RaceEvent[] = [
  { id: 'r1', name: 'SHIBUYA NEON SPRINT', category: 'STREET SCENE', x: 0, z: -85, distance: 650, rewardCr: 3500, mesh: new THREE.Mesh() },
  { id: 'r2', name: 'C1 WANGAN EXPRESS', category: 'APEX ROAD', x: 400, z: -220, distance: 900, rewardCr: 5200, mesh: new THREE.Mesh() },
  { id: 'r3', name: 'MT. HARUNA DOWNHILL', category: 'TOUGE DRIFT', x: -400, z: -260, distance: 750, rewardCr: 6400, mesh: new THREE.Mesh() },
  { id: 'r4', name: 'YOKOHAMA BAY CIRCUIT', category: 'STREET SCENE', x: 800, z: 160, distance: 1050, rewardCr: 7800, mesh: new THREE.Mesh() }
];

const beaconGeo = new THREE.CylinderGeometry(6.5, 6.5, 55, 18, 1, true);
raceEvents.forEach(ev => {
  ev.mesh = new THREE.Mesh(beaconGeo, new THREE.MeshBasicMaterial({ color: 0xff176b, transparent: true, opacity: 0.52, side: THREE.DoubleSide }));
  ev.mesh.position.set(ev.x, 27, ev.z);
  scene.add(ev.mesh);
});

save.quests.forEach(q => {
  const qMesh = new THREE.Mesh(beaconGeo, new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.55, side: THREE.DoubleSide }));
  qMesh.position.set(q.x, 27, q.z);
  scene.add(qMesh);
});

const checkpointGate = new THREE.Group();
const pL = new THREE.Mesh(new THREE.BoxGeometry(1.2, 12, 1.2), new THREE.MeshBasicMaterial({ color: 0x00e5ff }));
pL.position.set(-11, 6, 0);
const pR = pL.clone();
pR.position.x = 11;
const pTop = new THREE.Mesh(new THREE.BoxGeometry(23.2, 1.2, 1.2), new THREE.MeshBasicMaterial({ color: 0xff176b }));
pTop.position.set(0, 12, 0);
checkpointGate.add(pL, pR, pTop);
checkpointGate.visible = false;
scene.add(checkpointGate);
