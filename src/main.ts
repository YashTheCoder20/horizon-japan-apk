import * as THREE from 'three';
import { ALL_CARS, loadSave, writeSave, getTimedMarketCars } from './economy';

const save = loadSave();

const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(save.isUltraGfx ? Math.min(window.devicePixelRatio, 2) : 1.0);
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.22;
document.body.appendChild(renderer.domElement);
renderer.domElement.id = 'game-canvas';

const scene = new THREE.Scene();
const fog = new THREE.FogExp2(0x1f1135, 0.0028);
scene.fog = fog;

const camera = new THREE.PerspectiveCamera(64, window.innerWidth / window.innerHeight, 0.5, 520);

const ambientLight = new THREE.AmbientLight(0x99aadd, 1.15);
scene.add(ambientLight);

const sunLight = new THREE.DirectionalLight(0xff9966, 2.3);
sunLight.position.set(120, 160, 90);
scene.add(sunLight);

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(5000, 5000),
  new THREE.MeshStandardMaterial({ color: 0x141821, roughness: 0.85, metalness: 0.12 })
);
ground.rotation.x = -Math.PI / 2;
scene.add(ground);

const roadMat = new THREE.MeshStandardMaterial({ color: 0x20232a, roughness: 0.22, metalness: 0.25 });
const lineMat = new THREE.MeshBasicMaterial({ color: 0xffbe0b });
const curbMat = new THREE.MeshBasicMaterial({ color: 0xff1e6e });

function buildRoad(x: number, z: number, width: number, length: number, rotY = 0) {
  const road = new THREE.Mesh(new THREE.PlaneGeometry(width, length), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.rotation.z = rotY;
  road.position.set(x, 0.03, z);
  scene.add(road);

  const centerLine = new THREE.Mesh(new THREE.PlaneGeometry(0.32, length), lineMat);
  centerLine.rotation.x = -Math.PI / 2;
  centerLine.rotation.z = rotY;
  centerLine.position.set(x, 0.05, z);
  scene.add(centerLine);

  const edgeL = new THREE.Mesh(new THREE.PlaneGeometry(0.4, length), curbMat);
  edgeL.rotation.x = -Math.PI / 2;
  edgeL.rotation.z = rotY;
  edgeL.position.set(x - (rotY === 0 ? width / 2 : 0), 0.05, z - (rotY !== 0 ? width / 2 : 0));
  scene.add(edgeL);
}

for (let i = -2400; i <= 2400; i += 400) {
  buildRoad(i, 0, 20, 4800, 0);
  buildRoad(0, i, 20, 4800, Math.PI / 2);
}

const propCount = 550;
const sakuraInst = new THREE.InstancedMesh(
  new THREE.ConeGeometry(4.8, 12, 6),
  new THREE.MeshStandardMaterial({ color: 0xff70a6, roughness: 0.65 }),
  propCount
);
const neonCyanInst = new THREE.InstancedMesh(
  new THREE.BoxGeometry(1.5, 22, 1.5),
  new THREE.MeshBasicMaterial({ color: 0x00f0ff }),
  propCount
);
const neonPinkInst = new THREE.InstancedMesh(
  new THREE.BoxGeometry(1.5, 18, 1.5),
  new THREE.MeshBasicMaterial({ color: 0xff1e6e }),
  propCount
);

const dummy = new THREE.Object3D();
for (let i = 0; i < propCount; i++) {
  const rx = (Math.random() - 0.5) * 3200;
  const rz = (Math.random() - 0.5) * 3200;
  if (Math.abs(rx % 400) < 22 || Math.abs(rz % 400) < 22) continue;

  dummy.position.set(rx, 6, rz);
  dummy.updateMatrix();
  sakuraInst.setMatrixAt(i, dummy.matrix);

  dummy.position.set(rx + 14, 11, rz + 10);
  dummy.updateMatrix();
  if (i % 2 === 0) neonCyanInst.setMatrixAt(i, dummy.matrix);
  else neonPinkInst.setMatrixAt(i, dummy.matrix);
}
scene.add(sakuraInst, neonCyanInst, neonPinkInst);

const carGroup = new THREE.Group();
const bodyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.16, metalness: 0.82 });
const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.72, 4.5), bodyMat);
chassis.position.y = 0.65;
carGroup.add(chassis);

const roof = new THREE.Mesh(
  new THREE.BoxGeometry(1.75, 0.52, 2.15),
  new THREE.MeshStandardMaterial({ color: 0x0c0e14, roughness: 0.08, metalness: 0.95 })
);
roof.position.set(0, 1.24, -0.15);
carGroup.add(roof);

const wing = new THREE.Mesh(
  new THREE.BoxGeometry(2.05, 0.12, 0.35),
  new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.3, metalness: 0.8 })
);
wing.position.set(0, 1.22, 2.05);
carGroup.add(wing);

const tailBar = new THREE.Mesh(
  new THREE.BoxGeometry(1.95, 0.18, 0.1),
  new THREE.MeshBasicMaterial({ color: 0xff1e6e })
);
tailBar.position.set(0, 0.76, 2.27);
carGroup.add(tailBar);

const headLight = new THREE.SpotLight(0xfff5e4, 0, 85, Math.PI / 4.5, 0.35);
headLight.position.set(0, 1.05, -2.1);
headLight.target.position.set(0, 0, -28);
carGroup.add(headLight, headLight.target);
scene.add(carGroup);

function getEquippedCar() {
  return ALL_CARS.find(c => c.id === save.equippedCar) || ALL_CARS[0];
}
bodyMat.color.setHex(getEquippedCar().color);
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
  { id: 'r1', name: 'SHIBUYA NEON SPRINT', category: 'STREET SCENE', x: 0, z: -85, distance: 550, rewardCr: 3500, mesh: new THREE.Mesh() },
  { id: 'r2', name: 'C1 WANGAN EXPRESS', category: 'APEX ROAD', x: 400, z: -220, distance: 800, rewardCr: 5200, mesh: new THREE.Mesh() },
  { id: 'r3', name: 'MT. HARUNA DOWNHILL', category: 'TOUGE DRIFT', x: -400, z: -260, distance: 700, rewardCr: 6400, mesh: new THREE.Mesh() },
  { id: 'r4', name: 'YOKOHAMA BAY CIRCUIT', category: 'STREET SCENE', x: 800, z: 160, distance: 950, rewardCr: 7800, mesh: new THREE.Mesh() }
];

const beaconGeo = new THREE.CylinderGeometry(6.5, 6.5, 55, 18, 1, true);
raceEvents.forEach(ev => {
  ev.mesh = new THREE.Mesh(
    beaconGeo,
    new THREE.MeshBasicMaterial({ color: 0xff1e6e, transparent: true, opacity: 0.48, side: THREE.DoubleSide })
  );
  ev.mesh.position.set(ev.x, 27, ev.z);
  scene.add(ev.mesh);
});

save.quests.forEach(q => {
  const qMesh = new THREE.Mesh(
    beaconGeo,
    new THREE.MeshBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.52, side: THREE.DoubleSide })
  );
  qMesh.position.set(q.x, 27, q.z);
  scene.add(qMesh);
});

let audioCtx: AudioContext | null = null;
let engineOsc: OscillatorNode | null = null;
let engineGain: GainNode | null = null;
let audioOn = false;

const audioBtn = document.getElementById('btn-audio')!;
audioBtn.onclick = () => {
  if (!audioOn) {
    audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    engineOsc = audioCtx.createOscillator();
    engineGain = audioCtx.createGain();
    engineOsc.type = 'sawtooth';
    engineOsc.frequency.value = 65;
    engineGain.gain.value = 0.05;
    engineOsc.connect(engineGain);
    engineGain.connect(audioCtx.destination);
    engineOsc.start();
    audioOn = true;
    audioBtn.textContent = 'AUDIO: ON';
  } else {
    engineOsc?.stop();
    audioCtx?.close();
    audioOn = false;
    audioBtn.textContent = 'AUDIO: OFF';
  }
};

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

const transitionEl = document.getElementById('screen-transition')!;
function triggerFhTransition(callback: () => void) {
  transitionEl.classList.add('active');
  setTimeout(() => {
    callback();
    setTimeout(() => transitionEl.classList.remove('active'), 180);
  }, 240);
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

function renderMenuTab() {
  if (activeTab === 'horizon') {
    const car = getEquippedCar();
    menuBody.innerHTML = `
      <div class="tile pink">
        <h3>CURRENT CAR: ${car.name}</h3>
        <p>Performance Index: <strong>${car.piClass}</strong> | Top Speed: ${car.maxSpeed} KM/H</p>
        <p>Races Won: ${save.racesWon} | Bank: CR ${save.cr.toLocaleString()}</p>
      </div>
      <div class="tile">
        <h3>FAST TRAVEL TO EVENTS</h3>
        <p>Jump straight to any Horizon Japan street sprint or touge drift zone.</p>
        ${raceEvents.map(ev => `
          <div class="tile-footer">
            <span>${ev.name} (+CR ${ev.rewardCr.toLocaleString()})</span>
            <button class="fh-btn primary" onclick="window.fastTravel(${ev.x}, ${ev.z + 25})">TELEPORT</button>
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
            <p style="margin-top:6px;">${q.taskText}</p>
            <div class="progress-bar"><div class="progress-fill" style="width:${pct}%"></div></div>
            <p style="margin-top:4px;">Progress: ${Math.floor(q.progress)} / ${q.target} (${pct}%)</p>
          </div>
          <div class="tile-footer">
            <span style="color:#ffd166;font-weight:900;font-size:12px;">GIFT: ${rewardCar.name}</span>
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
        <h3>MIDNIGHT AUTO MARKET (ZERO MICROTRANSACTIONS)</h3>
        <p>Rare JDM cars rotate automatically every 4 hours. Next rotation in: <strong style="color:#ffd166;">${market.timeLeftText}</strong></p>
      </div>
      ${market.cars.map(car => {
        const owned = save.ownedCars.includes(car.id);
        const canBuy = save.cr >= car.price;
        return `
          <div class="tile pink">
            <div>
              <h3>${car.name}</h3>
              <p>Class: ${car.piClass} | Top Speed: ${car.maxSpeed} KM/H</p>
            </div>
            <div class="tile-footer">
              <span style="color:#ffd166;font-weight:900;">CR ${car.price.toLocaleString()}</span>
              <button class="fh-btn primary" ${owned || !canBuy ? 'disabled' : ''} onclick="window.buyCar('${car.id}')">
                ${owned ? 'IN GARAGE' : canBuy ? 'PURCHASE' : 'NEED MORE CR'}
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
            <h3>${car.name}</h3>
            <p>Class: ${car.piClass} | Top Speed: ${car.maxSpeed} KM/H</p>
          </div>
          <div class="tile-footer">
            <span>${equipped ? 'CURRENTLY DRIVING' : 'READY'}</span>
            <button class="fh-btn primary" ${equipped ? 'disabled' : ''} onclick="window.equipCar('${car.id}')">
              ${equipped ? 'EQUIPPED' : 'GET IN CAR'}
            </button>
          </div>
        </div>
      `;
    }).join('');
  } else if (activeTab === 'tuning') {
    menuBody.innerHTML = `
      <div class="tile">
        <h3>CAR TUNING & ASSISTS</h3>
        <div class="slider-row">
          <label>Drift Angle Bias: ${save.driftBias.toFixed(2)}x</label>
          <input type="range" min="0.7" max="1.6" step="0.05" value="${save.driftBias}" onchange="window.setTuning('driftBias', this.value)" />
        </div>
        <div class="slider-row">
          <label>Final Drive Gear Ratio: ${save.gearRatio.toFixed(2)}</label>
          <input type="range" min="0.8" max="1.3" step="0.05" value="${save.gearRatio}" onchange="window.setTuning('gearRatio', this.value)" />
        </div>
        <div class="tile-footer">
          <span>Traction Control (TCS)</span>
          <button class="fh-btn primary" onclick="window.toggleTcs()">${save.tcsEnabled ? 'ON' : 'OFF'}</button>
        </div>
      </div>
      <div class="tile pink">
        <h3>OPPO F19S PERFORMANCE</h3>
        <p>Smooth Mode locks resolution to 1.0x for 60 FPS on Adreno 610.</p>
        <div class="tile-footer">
          <span>Graphics Mode</span>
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
    bodyMat.color.setHex(getEquippedCar().color);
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
    bodyMat.color.setHex(car.color);
    writeSave(save);
    refreshTopHud();
    renderMenuTab();
  }
};

(window as any).equipCar = (carId: string) => {
  save.equippedCar = carId;
  bodyMat.color.setHex(getEquippedCar().color);
  writeSave(save);
  renderMenuTab();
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
let skillTimer = 0;
let timeOfDay = 18.6;
let activeRace: { name: string; targetZ: number; rewardCr: number } | null = null;

const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  if (isPaused) return;

  const car = getEquippedCar();

  timeOfDay = (timeOfDay + dt * 0.1) % 24;
  const hrs = Math.floor(timeOfDay);
  const mins = Math.floor((timeOfDay - hrs) * 60);
  const isNight = timeOfDay >= 19.2 || timeOfDay < 5.8;
  const isDusk = (timeOfDay >= 17.0 && timeOfDay < 19.2) || (timeOfDay >= 5.8 && timeOfDay < 7.5);

  timeLabel.textContent = `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')} ${isNight ? 'MIDNIGHT' : isDusk ? 'SAKURA DUSK' : 'DAYLIGHT'}`;

  const skyColor = new THREE.Color();
  if (isNight) skyColor.setHex(0x090b16);
  else if (isDusk) skyColor.setHex(0x3a1842);
  else skyColor.setHex(0x4ea8de);

  scene.background = skyColor;
  fog.color.copy(skyColor);
  sunLight.intensity = isNight ? 0.25 : isDusk ? 1.6 : 2.5;
  ambientLight.intensity = isNight ? 0.5 : 1.2;
  headLight.intensity = isNight || isDusk ? 22 : 0;

  if (carGroup.position.x < -250) zoneLabel.textContent = 'MT. HARUNA TOUGE';
  else if (carGroup.position.x > 250) zoneLabel.textContent = 'WANGAN BAY LOOP';
  else zoneLabel.textContent = 'TOKYO C1 EXPRESSWAY';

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

  const kmh = Math.abs(Math.round(speed * 3.6));
  camera.fov = THREE.MathUtils.lerp(camera.fov, 62 + (kmh / 300) * 18, dt * 5);
  camera.updateProjectionMatrix();

  const camOffset = new THREE.Vector3(0, 3.3, 8.0).applyAxisAngle(new THREE.Vector3(0, 1, 0), heading);
  camera.position.lerp(carGroup.position.clone().add(camOffset), dt * 9);
  camera.lookAt(carGroup.position.x, carGroup.position.y + 1.15, carGroup.position.z);

  speedDigits.textContent = String(kmh);
  const gearStep = Math.max(38, Math.round(car.maxSpeed / 6));
  const gear = speed < -1 ? 'R' : String(Math.min(6, Math.max(1, Math.ceil(kmh / gearStep))));
  gearBox.textContent = gear;

  const rpmPct = speed < -1 ? 0.5 : (kmh % gearStep) / gearStep;
  tachoBar.style.strokeDashoffset = String(310 - rpmPct * 232);
  tachoBar.style.stroke = rpmPct > 0.82 ? '#ff1e6e' : '#ffffff';

  if (audioOn && engineOsc) {
    engineOsc.frequency.setTargetAtTime(55 + rpmPct * 165 + Number(gear) * 14, audioCtx!.currentTime, 0.05);
  }

  const kenjiQuest = save.quests.find(q => q.id === 'q_kenji')!;
  const akiraQuest = save.quests.find(q => q.id === 'q_akira')!;
  if (kmh > akiraQuest.progress) akiraQuest.progress = kmh;

  const isDrifting = Math.abs(driftAngle) > 0.24 && kmh > 50;
  tagDrift.classList.toggle('on', isDrifting);

  if (isDrifting) {
    const pts = Math.round(kmh * 14 * dt);
    skillPoints += pts;
    kenjiQuest.progress += pts;
    skillMult = Math.min(5.0, 1.0 + Math.floor(skillPoints / 2500) * 0.5);
    skillTimer = 2.6;
    skillChainEl.style.display = 'inline-block';
    skillTitleEl.textContent = `AWESOME DRIFT x${skillMult.toFixed(1)}`;
    skillScoreEl.textContent = Math.round(skillPoints * skillMult).toLocaleString();
  } else if (skillTimer > 0) {
    skillTimer -= dt;
    if (skillTimer <= 0 && skillPoints > 0) {
      const bankedCr = Math.floor((skillPoints * skillMult) / 22);
      save.cr += bankedCr;
      skillPoints = 0;
      skillMult = 1.0;
      skillChainEl.style.display = 'none';
      writeSave(save);
      refreshTopHud();
    }
  }

  if (!activeRace) {
    let nearest = raceEvents[0];
    let bestDist = Infinity;
    for (const ev of raceEvents) {
      ev.mesh.rotation.y += dt * 1.2;
      const d = Math.hypot(carGroup.position.x - ev.x, carGroup.position.z - ev.z);
      if (d < bestDist) { bestDist = d; nearest = ev; }
      if (d < 15) {
        triggerFhTransition(() => {
          activeRace = { name: ev.name, targetZ: carGroup.position.z - ev.distance, rewardCr: ev.rewardCr };
          eventToast.style.display = 'inline-block';
          eventToast.textContent = `${ev.category}: ${ev.name}`;
        });
        break;
      }
    }
    gpsDistEl.textContent = `${nearest.name}: ${Math.round(bestDist)}M`;
  } else {
    const rem = Math.max(0, Math.round(carGroup.position.z - activeRace.targetZ));
    gpsDistEl.textContent = `FINISH LINE: ${rem}M`;
    if (rem <= 0) {
      save.cr += activeRace.rewardCr;
      save.racesWon += 1;
      save.quests.find(q => q.id === 'q_hana')!.progress = save.racesWon;
      eventToast.textContent = `1ST PLACE FINISH! +CR ${activeRace.rewardCr.toLocaleString()}`;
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
