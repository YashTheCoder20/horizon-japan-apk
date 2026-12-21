export interface CarSpec {
  id: string;
  name: string;
  piClass: 'B 680' | 'A 795' | 'S1 885' | 'S2 960';
  price: number;
  maxSpeed: number;
  accel: number;
  driftFactor: number;
  color: number;
}

export interface CharacterQuest {
  id: string;
  npcName: string;
  title: string;
  spotName: string;
  x: number;
  z: number;
  taskText: string;
  type: 'DRIFT' | 'SPEED' | 'RACES';
  target: number;
  progress: number;
  rewardCarId: string;
  claimed: boolean;
}

export const ALL_CARS: CarSpec[] = [
  { id: 'ae86', name: '1986 Toyota Sprinter Trueno GT Apex', piClass: 'B 680', price: 0, maxSpeed: 192, accel: 35, driftFactor: 1.25, color: 0xf8f9fa },
  { id: 'silvia_s15', name: '2000 Nissan Silvia Spec-R (S15)', piClass: 'A 795', price: 75000, maxSpeed: 232, accel: 43, driftFactor: 1.35, color: 0xff1e6e },
  { id: 'rx7_fd', name: '1997 Mazda RX-7 Spirit R Type-A', piClass: 'A 795', price: 125000, maxSpeed: 248, accel: 47, driftFactor: 1.32, color: 0xffbe0b },
  { id: 'gtr_r34', name: '2002 Nissan Skyline GT-R V-Spec II', piClass: 'S1 885', price: 195000, maxSpeed: 276, accel: 55, driftFactor: 1.12, color: 0x0077ff },
  { id: 'supra_mk4', name: '1998 Toyota Supra RZ Twin-Turbo', piClass: 'S1 885', price: 240000, maxSpeed: 288, accel: 58, driftFactor: 1.20, color: 0xff5400 },
  { id: 'nsx_r', name: '2002 Honda NSX-R GT', piClass: 'S2 960', price: 360000, maxSpeed: 304, accel: 63, driftFactor: 1.15, color: 0xe63946 }
];

export interface SaveState {
  cr: number;
  ownedCars: string[];
  equippedCar: string;
  racesWon: number;
  tcsEnabled: boolean;
  driftBias: number;
  gearRatio: number;
  isUltraGfx: boolean;
  quests: CharacterQuest[];
}

const DEFAULT_QUESTS: CharacterQuest[] = [
  {
    id: 'q_kenji',
    npcName: 'KENJI TAKAHASHI',
    title: 'Daikoku PA Street Tuner',
    spotName: 'Tokyo Bay Parking Area',
    x: 0,
    z: -160,
    taskText: 'Accumulate 30,000 Drift Skill Points across Japan',
    type: 'DRIFT',
    target: 30000,
    progress: 0,
    rewardCarId: 'silvia_s15',
    claimed: false
  },
  {
    id: 'q_akira',
    npcName: 'AKIRA SATO',
    title: 'Wangan Midnight Runner',
    spotName: 'C1 Outer Loop Straight',
    x: 400,
    z: -320,
    taskText: 'Clock 215 KM/H on any highway straight',
    type: 'SPEED',
    target: 215,
    progress: 0,
    rewardCarId: 'gtr_r34',
    claimed: false
  },
  {
    id: 'q_hana',
    npcName: 'HANA FUJIWARA',
    title: 'Mt. Haruna Touge Specialist',
    spotName: 'Sakura Ridge Hairpins',
    x: -400,
    z: -360,
    taskText: 'Win 6 Horizon Street & Touge Events',
    type: 'RACES',
    target: 6,
    progress: 0,
    rewardCarId: 'nsx_r',
    claimed: false
  }
];

export function loadSave(): SaveState {
  const raw = localStorage.getItem('fh6_japan_apk_save_v2');
  if (raw) {
    try { return JSON.parse(raw); } catch {}
  }
  return {
    cr: 5000,
    ownedCars: ['ae86'],
    equippedCar: 'ae86',
    racesWon: 0,
    tcsEnabled: true,
    driftBias: 1.0,
    gearRatio: 1.0,
    isUltraGfx: false,
    quests: JSON.parse(JSON.stringify(DEFAULT_QUESTS))
  };
}

export function writeSave(state: SaveState) {
  localStorage.setItem('fh6_japan_apk_save_v2', JSON.stringify(state));
}

export function getTimedMarketCars(): { cars: CarSpec[]; timeLeftText: string } {
  const windowMs = 4 * 60 * 60 * 1000;
  const now = Date.now();
  const windowIndex = Math.floor(now / windowMs);
  const remaining = windowMs - (now % windowMs);

  const hrs = Math.floor(remaining / 3600000);
  const mins = Math.floor((remaining % 3600000) / 60000);
  const secs = Math.floor((remaining % 60000) / 1000);
  const timeLeftText = `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  const pool = ALL_CARS.filter(c => c.price > 0);
  const picked: CarSpec[] = [];
  for (let i = 0; i < 3; i++) {
    picked.push(pool[(windowIndex + i * 2) % pool.length]);
  }
  return { cars: picked, timeLeftText };
}
