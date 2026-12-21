import * as THREE from 'three';
import { ALL_CARS, HybridCarSpec, loadSave, writeSave, getTimedMarketCars } from './economy';

const save = loadSave();

const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(save.isUltraGfx ? Math.min(window.devicePixelRatio, 2) : 1.0);
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.38;
document.body.appendChild(renderer.domElement);
renderer.domElement.id = 'game-canvas';

const scene = new THREE.Scene();
const fog = new THREE.FogExp2(0x281845, 0.0022);
scene.fog = fog;

const camera = new THREE.PerspectiveCamera(64, window.innerWidth / window.innerHeight, 0.5, 580);

const ambientLight = new THREE.AmbientLight(0xb8c8ff, 1.45);
scene.add(ambientLight);

const sunLight = new THREE.DirectionalLight(0xffb07c, 2.6);
sunLight.position.set(120, 160, 90);
scene.add(sunLight);

// Ground & Brightly Lit Tokyo/Sakura Roads
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(5000, 5000),
  new THREE.MeshStandardMaterial({ color: 0x1b2230, roughness: 0.85, metalness: 0.1 })
);
ground.rotation.x = -Math.PI / 2;
scene.add(ground);

const roadMat = new THREE.MeshStandardMaterial({ color: 0x2a2f3a, roughness: 0.25, metalness: 0.2 });
const lineMat = new THREE.MeshBasicMaterial({ color: 0xffbe0b });
const curbMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff });

function buildRoad(x: number, z: number, width: number, length: number, rotY = 0) {
  const road = new THREE.Mesh(new THREE.PlaneGeometry(width, length), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.rotation.z = rotY;
  road.position.set(x, 0.03, z);
  scene.add(road);

  const centerLine = new THREE.Mesh(new THREE.PlaneGeometry(0.35, length), lineMat);
  centerLine.rotation.x = -Math.PI / 2;
  centerLine.rotation.z = rotY;
  centerLine.position.set(x, 0.05, z);
  scene.add(centerLine);

  const edgeL = new THREE.Mesh(new THREE.PlaneGeometry(0.35, length), curbMat);
  edgeL.rotation.x = -Math.PI / 2;
  edgeL.rotation.z = rotY;
  edgeL.position.set(x - (rotY === 0 ? width / 2 : 0), 0.05, z - (rotY !== 0 ? width / 2 : 0));
  scene.add(edgeL);
}

for (let i = -2400; i <= 2400; i += 400) {
  buildRoad(i, 0, 22, 4800, 0);
  buildRoad(0, i, 22, 4800, Math.PI / 2);
}

// Sakura Trees, Neon Billboards & Streetlamps
const propCount = 600;
const sakuraInst = new THREE.InstancedMesh(
  new THREE.ConeGeometry(5, 13, 6),
  new THREE.MeshStandardMaterial({ color: 0xff75a8, roughness: 0.6 }),
  propCount
);
const neonCyanInst = new THREE.InstancedMesh(
  new THREE.BoxGeometry(1.4, 22, 1.4),
  new THREE.MeshBasicMaterial({ color: 0x00f0ff }),
  propCount
);
const neonPinkInst = new THREE.InstancedMesh(
  new THREE.BoxGeometry(1.4, 18, 1.4),
  new THREE.MeshBasicMaterial({ color: 0xff1e6e }),
  propCount
);

const dummy = new THREE.Object3D();
for (let i = 0; i < propCount; i++) {
  const rx = (Math.random() - 0.5) * 3200;
  const rz = (Math.random() - 0.5) * 3200;
  if (Math.abs(rx % 400) < 24 || Math.abs(rz % 400) < 24) continue;

  dummy.position.set(rx, 6.5, rz);
  dummy.updateMatrix();
  sakuraInst.setMatrixAt(i, dummy.matrix);

  dummy.position.set(rx + 15, 11, rz + 10);
  dummy.updateMatrix();
  if (i % 2 === 0) neonCyanInst.setMatrixAt(i, dummy.matrix);
  else neonPinkInst.setMatrixAt(i, dummy.matrix);
}
scene.add(sakuraInst, neonCyanInst, neonPinkInst);

// GTA-Style Sculpted Hybrid 3D Car Builder (Distinct Fused Bodywork per Car!)
const carGroup = new THREE.Group();
const carMeshRoot = new THREE.Group();
carGroup.add(carMeshRoot);

const wheels: THREE.Mesh[] = [];
const bodyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.14, metalness: 0.85 });
const carbonMat = new THREE.MeshStandardMaterial({ color: 0x15171e, roughness: 0.35, metalness: 0.7 });
const glassMat = new THREE.MeshStandardMaterial({ color: 0x090c14, roughness: 0.05, metalness: 0.95 });

function getEquippedCar(): HybridCarSpec {
  return ALL_CARS.find(c => c.id === save.equippedCar) || ALL_CARS[0];
}

function rebuildHybridCarMesh(spec: HybridCarSpec) {
  while (carMeshRoot.children.length > 0) carMeshRoot.remove(carMeshRoot.children[0]);
  wheels.length = 0;

  const paintColor = save.carColors[spec.id] ?? spec.defaultColor;
  bodyMat.color.setHex(paintColor);

  // Lower sculpted chassis + widebody fenders
  const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.55, 4.5), bodyMat);
  lowerBody.position.y = 0.58;
  carMeshRoot.add(lowerBody);

  const fenderFL = new THREE.Mesh(new THREE.BoxGeometry(2.32, 0.42, 1.25), bodyMat);
  fenderFL.position.set(0, 0.56, -1.35);
  const fenderRL = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.45, 1.35), bodyMat);
  fenderRL.position.set(0, 0.58, 1.35);
  carMeshRoot.add(fenderFL, fenderRL);

  // Sloped Hood & Front Splitter
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.22, 1.65), spec.bodyStyle === 'WIDEBODY_DRIFT' ? carbonMat : bodyMat);
  hood.position.set(0, 0.86, -1.35);
  hood.rotation.x = 0.08;
  const splitter = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.08, 0.45), carbonMat);
  splitter.position.set(0, 0.32, -2.25);
  carMeshRoot.add(hood, splitter);

  // Fused Cabin Shape depending on Hybrid Recipe
  const isFastback = spec.bodyStyle === 'HATCH_COUPE' || spec.bodyStyle === 'ROTARY_FASTBACK';
  const isMidEngine = spec.bodyStyle === 'MID_ENGINE_EXOTIC';
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.48, isFastback ? 2.45 : 1.95), glassMat);
  cabin.position.set(0, 1.1, isMidEngine ? -0.35 : 0.05);
  carMeshRoot.add(cabin);

  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.08, isFastback ? 1.85 : 1.35), bodyMat);
  roofCap.position.set(0, 1.35, isMidEngine ? -0.3 : 0.1);
  carMeshRoot.add(roofCap);

  // Custom Fused Wing / Ducktail Spoiler
  if (spec.bodyStyle === 'AWD_GODZILLA' || spec.bodyStyle === 'TWIN_TURBO_GT' || spec.bodyStyle === 'MID_ENGINE_EXOTIC') {
    const wingBlade = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.08, 0.36), carbonMat);
    wingBlade.position.set(0, 1.28, 2.08);
    const strutL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.22), carbonMat);
    strutL.position.set(-0.68, 1.05, 2.08);
    const strutR = strutL.clone();
    strutR.position.x = 0.68;
    carMeshRoot.add(wingBlade, strutL, strutR);
  } else {
    const ducktail = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.22, 0.28), bodyMat);
    ducktail.position.set(0, 0.96, 2.18);
    ducktail.rotation.x = -0.35;
    carMeshRoot.add(ducktail);
  }

  // Glowing Headlights, Rear Diffuser & Tail Light Bar
  const headBarL = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.14, 0.1), new THREE.MeshBasicMaterial({ color: 0xe0fbfc }));
  headBarL.position.set(-0.68, 0.72, -2.26);
  const headBarR = headBarL.clone();
  headBarR.position.x = 0.68;

  const tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.16, 0.1), new THREE.MeshBasicMaterial({ color: 0xff1e6e }));
  tailBar.position.set(0, 0.74, 2.26);
  const diffuser = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.22, 0.25), carbonMat);
  diffuser.position.set(0, 0.36, 2.22);
  carMeshRoot.add(headBarL, headBarR, tailBar, diffuser);

  // 4 Spinning Deep-Dish Wheels
  const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.32, 16);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111115, roughness: 0.4, metalness: 0.8 });
  const wheelOffsets = [
    [-1.06, 0.42, -1.35],
    [1.06, 0.42, -1.35],
    [-1.08, 0.42, 1.35],
    [1.08, 0.42, 1.35]
  ];
  wheelOffsets.forEach(([wx, wy, wz]) => {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.position.set(wx, wy, wz);
    carMeshRoot.add(w);
    wheels.push(w);
  });
}

rebuildHybridCarMesh(getEquippedCar());

const headLight = new THREE.SpotLight(0xfff5e4, 20, 95, Math.PI / 4, 0.35);
headLight.position.set(0, 1.05, -2.1);
headLight.target.position.set(0, 0, -30);
carGroup.add(headLight, headLight.target);
scene.add(carGroup);
// AI Traffic Cars for Near-Miss Combos
interface TrafficCar {
  mesh: THREE.Group;
  axis: 'x' | 'z';
  dir: number;
  speed: number;
}
const trafficCars: TrafficCar[] = [];
const trafficColors = [0x90e0ef, 0xf4a261, 0xe9c46a, 0xa8dadc, 0xffffff];

for (let i = 0; i < 18; i++) {
  const tGroup = new THREE.Group();
  const tBody = new THREE.Mesh(
    new THREE.BoxGeometry(2.0, 0.85, 4.2),
    new THREE.MeshStandardMaterial({ color: trafficColors[i % trafficColors.length], roughness: 0.3, metalness: 0.6 })
  );
  tBody.position.y = 0.65;
  const tCabin = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.5, 2.0), glassMat);
  tCabin.position.y = 1.25;
  tGroup.add(tBody, tCabin);

  const onZ = i % 2 === 0;
  const laneCoord = ((i % 5) - 2) * 400 + (i % 2 === 0 ? 5 : -5);
  const posAlong = (Math.random() - 0.5) * 2400;
  tGroup.position.set(onZ ? laneCoord : posAlong, 0, onZ ? posAlong : laneCoord);
  if (!onZ) tGroup.rotation.y = Math.PI / 2;

  scene.add(tGroup);
  trafficCars.push({ mesh: tGroup, axis: onZ ? 'z' : 'x', dir: i % 3 === 0 ? -1 : 1, speed: 16 + (i % 6) * 2 });
}

// Race Events & 3D Checkpoint Gate Ring
interface RaceEvent {
  id: string;
  name: string;
  category: 'STREET SCENE' | 'APEX ROAD' | 'TOUGE DRIFT';
  x: number;
  z: number;
  distance: number;
  rewardCr: number;
  mesh: THREE.Mesh;
}

const raceEvents: RaceEvent[] = [
  { id: 'r1', name: 'SHIBUYA NEON SPRINT', category: 'STREET SCENE', x: 0, z: -85, distance: 650, rewardCr: 3500, mesh: new THREE.Mesh() },
  { id: 'r2', name: 'C1 WANGAN EXPRESS', category: 'APEX ROAD', x: 400, z: -220, distance: 900, rewardCr: 5200, mesh: new THREE.Mesh() },
  { id: 'r3', name: 'MT. HARUNA DOWNHILL', category: 'TOUGE DRIFT', x: -400, z: -260, distance: 750, rewardCr: 6400, mesh: new THREE.Mesh() },
  { id: 'r4', name: 'YOKOHAMA BAY CIRCUIT', category: 'STREET SCENE', x: 800, z: 160, distance: 1050, rewardCr: 7800, mesh: new THREE.Mesh() }
];

const beaconGeo = new THREE.CylinderGeometry(6.5, 6.5, 55, 18, 1, true);
raceEvents.forEach(ev => {
  ev.mesh = new THREE.Mesh(
    beaconGeo,
    new THREE.MeshBasicMaterial({ color: 0xff1e6e, transparent: true, opacity: 0.5, side: THREE.DoubleSide })
  );
  ev.mesh.position.set(ev.x, 27, ev.z);
  scene.add(ev.mesh);
});

save.quests.forEach(q => {
  const qMesh = new THREE.Mesh(
    beaconGeo,
    new THREE.MeshBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
  );
  qMesh.position.set(q.x, 27, q.z);
  scene.add(qMesh);
});

// 3D Glowing Checkpoint Arch for Active Races
const checkpointGate = new THREE.Group();
const gatePillarL = new THREE.Mesh(new THREE.BoxGeometry(1.2, 12, 1.2), new THREE.MeshBasicMaterial({ color: 0x00f0ff }));
gatePillarL.position.set(-11, 6, 0);
const gatePillarR = gatePillarL.clone();
gatePillarR.position.x = 11;
const gateTop = new THREE.Mesh(new THREE.BoxGeometry(23.2, 1.2, 1.2), new THREE.MeshBasicMaterial({ color: 0xff1e6e }));
gateTop.position.set(0, 12, 0);
checkpointGate.add(gatePillarL, gatePillarR, gateTop);
checkpointGate.visible = false;
scene.add(checkpointGate);

// Horizon Radio + Engine Audio Synth
let audioCtx: AudioContext | null = null;
let engineOsc: OscillatorNode | null = null;
let radioMode = 0; // 0 = Off, 1 = Engine + Horizon Pulse Beat
const radioBtn = document.getElementById('btn-radio')!;

radioBtn.onclick = () => {
  radioMode = (radioMode + 1) % 2;
  if (radioMode === 1) {
    audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    engineOsc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    engineOsc.type = 'sawtooth';
    engineOsc.frequency.value = 65;
    gain.gain.value = 0.045;
    engineOsc.connect(gain);
    gain.connect(audioCtx.destination);
    engineOsc.start();
    radioBtn.textContent = 'RADIO: ON';
  } else {
    engineOsc?.stop();
    audioCtx?.close();
    engineOsc = null;
    radioBtn.textContent = 'RADIO: PULSE';
  }
};

// Touch Controls & Photo Mode Orbit
const input = { left: false, right: false, gas: false, brake: false, ebrake: false };
function bindPad(id: string, key: keyof typeof input) {
  const el = document.getElementById(id)!;
  el.addEventListener('touchstart', e => { e.preventDefault(); input[key] = true; el.classList.add('active'); });
  el.addEventListener('touchend', e => { e.preventDefault(); input[key] = false; el.classList.remove('active'); });
}
bindPad('btn-left', 'left');
bindPad('btn-right', 'right');
bindPad('btn-gas', 'gas');
bindPad('btn-brake', 'brake');
bindPad('btn-ebrake', 'ebrake');

let isPhotoMode = false;
let photoYaw = 0.5;
const photoHud = document.getElementById('photo-hud')!;
document.getElementById('btn-photo')!.onclick = () => {
  isPhotoMode = true;
  photoHud.style.display = 'flex';
};
document.getElementById('btn-exit-photo')!.onclick = () => {
  isPhotoMode = false;
  photoHud.style.display = 'none';
};
window.addEventListener('touchmove', e => {
  if (isPhotoMode && e.touches.length === 1) {
    photoYaw += e.touches[0].clientX * 0.00015;
  }
});

const transitionEl = document.getElementById('screen-transition')!;
function triggerFhTransition(callback: () => void) {
  transitionEl.classList.add('active');
  setTimeout(() => {
    callback();
    setTimeout(() => transitionEl.classList.remove('active'), 160);
  }, 220);
}
const minimapCanvas = document.getElementById('minimap') as HTMLCanvasElement;
const mCtx = minimapCanvas.getContext('2d')!;

const crPill = document.getElementById('cr-pill')!;
const zoneLabel = document.getElementById('zone-label')!;
const timeLabel = document.getElementById('time-label')!;
const gpsDistEl = document.getElementById('gps-dist')!;
const skillChainEl = document.getElementById('skill-chain')!;
const skillTitleEl = document.getElementById('skill-title')!;
const skillScoreEl = document.getElementById('skill-score')!;
const eventToast = document.getElementById('event-toast')!;

const speedDigits = document.getElementById('speed-digits')!;
const gearBox = document.getElementById('gear-box')!;
const tachoBar = document.getElementById('tacho-bar') as unknown as SVGCircleElement;
const tagTcs = document.getElementById('tag-tcs')!;
const tagDrift = document.getElementById('tag-drift')!;

function refreshTopHud() {
  crPill.textContent = `CR ${save.cr.toLocaleString()}`;
  tagTcs.classList.toggle('on', save.tcsEnabled);
}
refreshTopHud();

function drawMinimap(carX: number, carZ: number, carHeading: number) {
  mCtx.clearRect(0, 0, 120, 120);
  mCtx.save();
  mCtx.translate(60, 60);
  mCtx.rotate(carHeading);

  const scale = 0.08;
  mCtx.strokeStyle = '#3b4254';
  mCtx.lineWidth = 4;

  for (let i = -2400; i <= 2400; i += 400) {
    const rx = (i - carX) * scale;
    mCtx.beginPath();
    mCtx.moveTo(rx, -200);
    mCtx.lineTo(rx, 200);
    mCtx.stroke();

    const rz = (i - carZ) * scale;
    mCtx.beginPath();
    mCtx.moveTo(-200, rz);
    mCtx.lineTo(200, rz);
    mCtx.stroke();
  }

  raceEvents.forEach(ev => {
    mCtx.fillStyle = '#ff1e6e';
    mCtx.beginPath();
    mCtx.arc((ev.x - carX) * scale, (ev.z - carZ) * scale, 4, 0, Math.PI * 2);
    mCtx.fill();
  });

  save.quests.forEach(q => {
    mCtx.fillStyle = '#00f0ff';
    mCtx.beginPath();
    mCtx.arc((q.x - carX) * scale, (q.z - carZ) * scale, 4, 0, Math.PI * 2);
    mCtx.fill();
  });

  mCtx.restore();

  mCtx.fillStyle = '#ffffff';
  mCtx.beginPath();
  mCtx.moveTo(60, 52);
  mCtx.lineTo(65, 65);
  mCtx.lineTo(60, 62);
  mCtx.lineTo(55, 65);
  mCtx.closePath();
  mCtx.fill();
}

const menuEl = document.getElementById('fh6-menu')!;
const menuBody = document.getElementById('menu-body')!;
let activeTab = 'horizon';
let isPaused = false;

document.getElementById('btn-menu')!.onclick = () => {
  triggerFhTransition(() => {
    isPaused = true;
    menuEl.style.display = 'flex';
    renderMenuTab();
  });
};

document.getElementById('btn-resume')!.onclick = () => {
  triggerFhTransition(() => {
    isPaused = false;
    menuEl.style.display = 'none';
  });
};

document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    activeTab = (btn as HTMLElement).dataset.tab || 'horizon';
    renderMenuTab();
  });
});

const PAINT_SWATCHES = [0xffffff, 0xff1e6e, 0x00f0ff, 0xffbe0b, 0x0077ff, 0x8338ec, 0x111115];

function renderMenuTab() {
  if (activeTab === 'horizon') {
    const car = getEquippedCar();
    menuBody.innerHTML = `
      <div class="tile pink">
        <h3>${car.brand} ${car.name}</h3>
        <p style="color:#00f0ff;">${car.fusionRecipe}</p>
        <p>Class: <strong>${car.piClass}</strong> | Top Speed: ${car.maxSpeed} KM/H</p>
        <p>Events Won: ${save.racesWon} | Bank: CR ${save.cr.toLocaleString()}</p>
      </div>
      <div class="tile">
        <h3>FAST TRAVEL TO EVENTS</h3>
        ${raceEvents.map(ev => `
          <div class="tile-footer">
            <span>${ev.name} (+CR ${ev.rewardCr.toLocaleString()})</span>
            <button class="fh-btn primary" onclick="window.fastTravel(${ev.x}, ${ev.z + 25})">GO</button>
          </div>
        `).join('')}
      </div>
    `;
  } else if (activeTab === 'characters') {
    menuBody.innerHTML = save.quests.map(q => {
      const rewardCar = ALL_CARS.find(c => c.id === q.rewardCarId)!;
      const pct = Math.min(100, Math.floor((q.progress / q.target) * 100));
      const ready = q.progress >= q.target && !q.claimed;
      return `
        <div class="tile">
          <div>
            <h3>${q.npcName}</h3>
            <p style="color:#00f0ff;font-weight:800;">${q.title} — ${q.spotName}</p>
            <p style="margin-top:4px;">${q.taskText}</p>
            <div class="progress-bar"><div class="progress-fill" style="width:${pct}%"></div></div>
            <p style="margin-top:4px;">Progress: ${Math.floor(q.progress)} / ${q.target} (${pct}%)</p>
          </div>
          <div class="tile-footer">
            <span style="color:#ffd166;font-weight:900;font-size:11px;">GIFT: ${rewardCar.brand} ${rewardCar.name}</span>
            <button class="fh-btn primary" ${ready ? '' : 'disabled'} onclick="window.claimQuest('${q.id}')">
              ${q.claimed ? 'CLAIMED' : ready ? 'CLAIM CAR' : 'LOCKED'}
            </button>
          </div>
        </div>
      `;
    }).join('');
  } else if (activeTab === 'market') {
    const market = getTimedMarketCars();
    menuBody.innerHTML = `
      <div class="tile gold">
        <h3>LIMITED-TIME AUTO MARKET (ZERO IAP)</h3>
        <p>Merged JDM specials rotate every 4 hours. Next refresh in: <strong style="color:#ffd166;">${market.timeLeftText}</strong></p>
      </div>
      ${market.cars.map(car => {
        const owned = save.ownedCars.includes(car.id);
        const canBuy = save.cr >= car.price;
        return `
          <div class="tile pink">
            <div>
              <h3>${car.brand} ${car.name}</h3>
              <p style="color:#00f0ff;">${car.fusionRecipe}</p>
              <p>Class: ${car.piClass} | Top Speed: ${car.maxSpeed} KM/H</p>
            </div>
            <div class="tile-footer">
              <span style="color:#ffd166;font-weight:900;">CR ${car.price.toLocaleString()}</span>
              <button class="fh-btn primary" ${owned || !canBuy ? 'disabled' : ''} onclick="window.buyCar('${car.id}')">
                ${owned ? 'OWNED' : canBuy ? 'BUY' : 'LOW CR'}
              </button>
            </div>
          </div>
        `;
      }).join('')}
    `;
  } else if (activeTab === 'cars') {
    menuBody.innerHTML = save.ownedCars.map(id => {
      const car = ALL_CARS.find(c => c.id === id)!;
      const equipped = save.equippedCar === id;
      return `
        <div class="tile">
          <div>
            <h3>${car.brand} ${car.name}</h3>
            <p style="color:#00f0ff;">${car.fusionRecipe}</p>
            <div style="display:flex;gap:6px;margin-top:8px;">
              ${PAINT_SWATCHES.map(hex => `<span class="swatch" style="background:#${hex.toString(16).padStart(6,'0')}" onclick="window.paintCar('${car.id}', ${hex})"></span>`).join('')}
            </div>
          </div>
          <div class="tile-footer">
            <span>${equipped ? 'DRIVING NOW' : car.piClass}</span>
            <button class="fh-btn primary" ${equipped ? 'disabled' : ''} onclick="window.equipCar('${car.id}')">
              ${equipped ? 'EQUIPPED' : 'DRIVE'}
            </button>
          </div>
        </div>
      `;
    }).join('');
  } else if (activeTab === 'tuning') {
    menuBody.innerHTML = `
      <div class="tile">
        <h3>CAR TUNING & ASSISTS</h3>
        <label style="font-size:11px;">Drift Angle Bias: ${save.driftBias.toFixed(2)}x</label>
        <input type="range" min="0.7" max="1.6" step="0.05" value="${save.driftBias}" onchange="window.setTuning('driftBias', this.value)" />
        <label style="font-size:11px;">Gear Ratio: ${save.gearRatio.toFixed(2)}</label>
        <input type="range" min="0.8" max="1.3" step="0.05" value="${save.gearRatio}" onchange="window.setTuning('gearRatio', this.value)" />
        <div class="tile-footer">
          <span>Traction Control (TCS)</span>
          <button class="fh-btn primary" onclick="window.toggleTcs()">${save.tcsEnabled ? 'ON' : 'OFF'}</button>
        </div>
      </div>
      <div class="tile pink">
        <h3>OPPO F19S GRAPHICS</h3>
        <p>Smooth Mode keeps 60 FPS on Adreno 610.</p>
        <div class="tile-footer">
          <span>Preset</span>
          <button class="fh-btn primary" onclick="window.toggleGfx()">${save.isUltraGfx ? 'ULTRA' : 'F19S SMOOTH'}</button>
        </div>
      </div>
    `;
  }
}

(window as any).fastTravel = (x: number, z: number) => {
  triggerFhTransition(() => {
    carGroup.position.set(x, 0, z);
    speed = 0;
    heading = 0;
    isPaused = false;
    menuEl.style.display = 'none';
  });
};

(window as any).claimQuest = (qId: string) => {
  const q = save.quests.find(x => x.id === qId);
  if (q && q.progress >= q.target && !q.claimed) {
    q.claimed = true;
    if (!save.ownedCars.includes(q.rewardCarId)) save.ownedCars.push(q.rewardCarId);
    save.equippedCar = q.rewardCarId;
    rebuildHybridCarMesh(getEquippedCar());
    writeSave(save);
    refreshTopHud();
    renderMenuTab();
  }
};

(window as any).buyCar = (carId: string) => {
  const car = ALL_CARS.find(c => c.id === carId);
  if (car && save.cr >= car.price && !save.ownedCars.includes(carId)) {
    save.cr -= car.price;
    save.ownedCars.push(carId);
    save.equippedCar = carId;
    rebuildHybridCarMesh(car);
    writeSave(save);
    refreshTopHud();
    renderMenuTab();
  }
};

(window as any).equipCar = (carId: string) => {
  save.equippedCar = carId;
  rebuildHybridCarMesh(getEquippedCar());
  writeSave(save);
  renderMenuTab();
};

(window as any).paintCar = (carId: string, hex: number) => {
  save.carColors[carId] = hex;
  if (save.equippedCar === carId) rebuildHybridCarMesh(getEquippedCar());
  writeSave(save);
};

(window as any).setTuning = (key: 'driftBias' | 'gearRatio', val: string) => {
  save[key] = parseFloat(val);
  writeSave(save);
  renderMenuTab();
};

(window as any).toggleTcs = () => {
  save.tcsEnabled = !save.tcsEnabled;
  writeSave(save);
  refreshTopHud();
  renderMenuTab();
};

(window as any).toggleGfx = () => {
  save.isUltraGfx = !save.isUltraGfx;
  renderer.setPixelRatio(save.isUltraGfx ? Math.min(window.devicePixelRatio, 2) : 1.0);
  writeSave(save);
  renderMenuTab();
};
let speed = 0;
let heading = 0;
let driftAngle = 0;
let skillPoints = 0;
let skillMult = 1.0;
let skillLabel = 'AWESOME DRIFT';
let skillTimer = 0;
let timeOfDay = 17.8; // Start at bright golden-pink Sakura Sunset!
let activeRace: { name: string; targetX: number; targetZ: number; rewardCr: number } | null = null;

const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  if (isPaused) return;

  if (isPhotoMode) {
    const camPos = new THREE.Vector3(
      carGroup.position.x + Math.sin(photoYaw) * 6.5,
      carGroup.position.y + 2.1,
      carGroup.position.z + Math.cos(photoYaw) * 6.5
    );
    camera.position.lerp(camPos, dt * 8);
    camera.lookAt(carGroup.position.x, carGroup.position.y + 0.9, carGroup.position.z);
    renderer.render(scene, camera);
    return;
  }

  const car = getEquippedCar();

  // Bright FH6 Color Grading Cycle
  timeOfDay = (timeOfDay + dt * 0.08) % 24;
  const hrs = Math.floor(timeOfDay);
  const mins = Math.floor((timeOfDay - hrs) * 60);
  const isNight = timeOfDay >= 19.5 || timeOfDay < 5.5;
  const isDusk = (timeOfDay >= 16.5 && timeOfDay < 19.5) || (timeOfDay >= 5.5 && timeOfDay < 7.8);

  timeLabel.textContent = `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')} ${isNight ? 'NEON NIGHT' : isDusk ? 'SAKURA SUNSET' : 'GOLDEN DAY'}`;

  const skyColor = new THREE.Color();
  if (isNight) skyColor.setHex(0x13182b);
  else if (isDusk) skyColor.setHex(0x4c1d57);
  else skyColor.setHex(0x56cfe1);

  scene.background = skyColor;
  fog.color.copy(skyColor);
  sunLight.intensity = isNight ? 0.55 : isDusk ? 2.1 : 2.8;
  ambientLight.intensity = isNight ? 0.85 : 1.45;
  headLight.intensity = isNight || isDusk ? 26 : 0;

  if (carGroup.position.x < -250) zoneLabel.textContent = 'MT. HARUNA TOUGE';
  else if (carGroup.position.x > 250) zoneLabel.textContent = 'WANGAN BAY LOOP';
  else zoneLabel.textContent = 'TOKYO C1 EXPRESSWAY';

  // Car Movement & Wheel Spin
  const topSpeedUnits = (car.maxSpeed * save.gearRatio) / 3.6;
  const accelForce = car.accel * (2 - save.gearRatio * 0.85);

  if (input.gas) speed += accelForce * dt;
  else if (input.brake) speed -= 58 * dt;
  else speed *= 0.986;

  if (input.ebrake) speed *= 0.965;
  speed = Math.max(-20, Math.min(topSpeedUnits, speed));

  const steer = (input.left ? 1 : 0) - (input.right ? 1 : 0);
  if (Math.abs(speed) > 1) {
    const turnMultiplier = input.ebrake ? 2.65 : 2.05;
    heading += turnMultiplier * steer * (speed > 0 ? 1 : -1) * dt;
    const targetSlip = steer * (input.ebrake ? 0.55 : 0.34) * car.driftFactor * save.driftBias * (save.tcsEnabled ? 0.85 : 1.15);
    driftAngle = THREE.MathUtils.lerp(driftAngle, Math.abs(speed) > 18 ? targetSlip : steer * 0.08, dt * 6.5);
  } else {
    driftAngle = THREE.MathUtils.lerp(driftAngle, 0, dt * 6);
  }

  carGroup.position.x -= Math.sin(heading) * speed * dt;
  carGroup.position.z -= Math.cos(heading) * speed * dt;
  carGroup.rotation.y = heading + driftAngle;

  wheels.forEach((w, idx) => {
    w.rotation.x -= speed * dt * 2.2;
    if (idx < 2) w.rotation.y = steer * 0.35;
  });

  const kmh = Math.abs(Math.round(speed * 3.6));
  camera.fov = THREE.MathUtils.lerp(camera.fov, 62 + (kmh / 300) * 18, dt * 5);
  camera.updateProjectionMatrix();

  const camOffset = new THREE.Vector3(0, 3.2, 7.8).applyAxisAngle(new THREE.Vector3(0, 1, 0), heading);
  camera.position.lerp(carGroup.position.clone().add(camOffset), dt * 9);
  camera.lookAt(carGroup.position.x, carGroup.position.y + 1.1, carGroup.position.z);

  speedDigits.textContent = String(kmh);
  const gearStep = Math.max(38, Math.round(car.maxSpeed / 6));
  const gear = speed < -1 ? 'R' : String(Math.min(6, Math.max(1, Math.ceil(kmh / gearStep))));
  gearBox.textContent = gear;

  const rpmPct = speed < -1 ? 0.5 : (kmh % gearStep) / gearStep;
  tachoBar.style.strokeDashoffset = String(310 - rpmPct * 232);
  tachoBar.style.stroke = rpmPct > 0.82 ? '#ff1e6e' : '#ffffff';

  if (radioMode === 1 && engineOsc && audioCtx) {
    engineOsc.frequency.setTargetAtTime(55 + rpmPct * 165 + Number(gear) * 14, audioCtx.currentTime, 0.05);
  }

  // AI Traffic Movement & Near-Miss Skill Trigger
  trafficCars.forEach(t => {
    if (t.axis === 'z') {
      t.mesh.position.z += t.dir * t.speed * dt;
      if (t.mesh.position.z > 2400) t.mesh.position.z = -2400;
      if (t.mesh.position.z < -2400) t.mesh.position.z = 2400;
    } else {
      t.mesh.position.x += t.dir * t.speed * dt;
      if (t.mesh.position.x > 2400) t.mesh.position.x = -2400;
      if (t.mesh.position.x < -2400) t.mesh.position.x = 2400;
    }

    const dTraffic = carGroup.position.distanceTo(t.mesh.position);
    if (dTraffic < 5.2 && kmh > 95) {
      skillPoints += 500;
      skillLabel = 'DAREDEVIL NEAR MISS';
      skillTimer = 2.6;
    }
  });

  // Drift & Speed Skill Chain + Quests
  const kenjiQuest = save.quests.find(q => q.id === 'q_kenji')!;
  const akiraQuest = save.quests.find(q => q.id === 'q_akira')!;
  if (kmh > akiraQuest.progress) akiraQuest.progress = kmh;

  const isDrifting = Math.abs(driftAngle) > 0.24 && kmh > 50;
  tagDrift.classList.toggle('on', isDrifting);

  if (isDrifting) {
    const pts = Math.round(kmh * 14 * dt);
    skillPoints += pts;
    kenjiQuest.progress += pts;
    skillLabel = 'ULTIMATE DRIFT';
    skillTimer = 2.6;
  }

  if (skillPoints > 0 && skillTimer > 0) {
    skillMult = Math.min(5.0, 1.0 + Math.floor(skillPoints / 2500) * 0.5);
    skillChainEl.style.display = 'inline-block';
    skillTitleEl.textContent = `${skillLabel} x${skillMult.toFixed(1)}`;
    skillScoreEl.textContent = Math.round(skillPoints * skillMult).toLocaleString();
    if (!isDrifting) skillTimer -= dt;
    if (skillTimer <= 0) {
      save.cr += Math.floor((skillPoints * skillMult) / 20);
      skillPoints = 0;
      skillMult = 1.0;
      skillChainEl.style.display = 'none';
      writeSave(save);
      refreshTopHud();
    }
  }

  // 3D Checkpoint Race Trigger & Finish Gate
  if (!activeRace) {
    let nearest = raceEvents[0];
    let bestDist = Infinity;
    for (const ev of raceEvents) {
      ev.mesh.rotation.y += dt * 1.2;
      const d = Math.hypot(carGroup.position.x - ev.x, carGroup.position.z - ev.z);
      if (d < bestDist) { bestDist = d; nearest = ev; }
      if (d < 15) {
        triggerFhTransition(() => {
          const finishZ = carGroup.position.z - ev.distance;
          activeRace = { name: ev.name, targetX: carGroup.position.x, targetZ: finishZ, rewardCr: ev.rewardCr };
          checkpointGate.position.set(carGroup.position.x, 0, finishZ);
          checkpointGate.visible = true;
          eventToast.style.display = 'inline-block';
          eventToast.textContent = `${ev.category}: ${ev.name}`;
        });
        break;
      }
    }
    gpsDistEl.textContent = `${nearest.name}: ${Math.round(bestDist)}M`;
  } else {
    const rem = Math.max(0, Math.round(carGroup.position.z - activeRace.targetZ));
    gpsDistEl.textContent = `CHECKPOINT GATE: ${rem}M`;
    if (rem <= 0) {
      save.cr += activeRace.rewardCr;
      save.racesWon += 1;
      save.quests.find(q => q.id === 'q_hana')!.progress = save.racesWon;
      eventToast.textContent = `1ST PLACE! +CR ${activeRace.rewardCr.toLocaleString()}`;
      checkpointGate.visible = false;
      activeRace = null;
      writeSave(save);
      refreshTopHud();
      setTimeout(() => { eventToast.style.display = 'none'; }, 3500);
    }
  }

  drawMinimap(carGroup.position.x, carGroup.position.z, heading);
  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

animate();
