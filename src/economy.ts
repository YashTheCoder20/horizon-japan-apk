export interface HybridCarSpec {
  id: string;
  brand: string;
  name: string;
  fusionRecipe: string; // e.g., "AE86 Trueno + Skyline R32"
  bodyStyle: 'HATCH_COUPE' | 'WIDEBODY_DRIFT' | 'ROTARY_FASTBACK' | 'AWD_GODZILLA' | 'TWIN_TURBO_GT' | 'MID_ENGINE_EXOTIC';
  piClass: 'B 685' | 'A 798' | 'S1 890' | 'S2 965';
  price: number;
  maxSpeed: number;
  accel: number;
  driftFactor: number;
  defaultColor: number;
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

// GTA-Style Merged Cars: Each car fuses 2 legendary cars into a unique original hybrid!
export const ALL_CARS: HybridCarSpec[] = [
  {
    id: 'elegy_86',
    brand: 'ANNIS',
    name: 'Elegy RH-86',
    fusionRecipe: 'Fuses 1986 AE86 Trueno Hatch + Skyline R32 Front',
    bodyStyle: 'HATCH_COUPE',
    piClass: 'B 685',
    price: 0,
    maxSpeed: 196,
    accel: 36,
    driftFactor: 1.28,
    defaultColor: 0xf8f9fa
  },
  {
    id: 'remus_s15',
    brand: 'ANNIS',
    name: 'Remus Silvia-Z',
    fusionRecipe: 'Fuses Silvia S15 Spec-R + Fairlady 350Z Rear',
    bodyStyle: 'WIDEBODY_DRIFT',
    piClass: 'A 798',
    price: 75000,
    maxSpeed: 235,
    accel: 44,
    driftFactor: 1.38,
    defaultColor: 0xff1e6e
  },
  {
    id: 'zr_rx7',
    brand: 'ANNIS',
    name: 'ZR-380 Apex',
    fusionRecipe: 'Fuses Mazda RX-7 FD + Dodge Viper Wide Fenders',
    bodyStyle: 'ROTARY_FASTBACK',
    piClass: 'A 798',
    price: 125000,
    maxSpeed: 252,
    accel: 48,
    driftFactor: 1.34,
    defaultColor: 0xffbe0b
  },
  {
    id: 'elegy_gtr',
    brand: 'ANNIS',
    name: 'Elegy Skyline-35',
    fusionRecipe: 'Fuses Skyline GT-R R34 + GT-R R35 Aero',
    bodyStyle: 'AWD_GODZILLA',
    piClass: 'S1 890',
    price: 195000,
    maxSpeed: 278,
    accel: 56,
    driftFactor: 1.14,
    defaultColor: 0x0077ff
  },
  {
    id: 'jester_mk4',
    brand: 'DINKA',
    name: 'Jester Supra-GT',
    fusionRecipe: 'Fuses Toyota Supra MK4 + Lexus LFA V10 Deck',
    bodyStyle: 'TWIN_TURBO_GT',
    piClass: 'S1 890',
    price: 240000,
    maxSpeed: 290,
    accel: 59,
    driftFactor: 1.22,
    defaultColor: 0xff5400
  },
  {
    id: 'infernus_nsx',
    brand: 'DINKA',
    name: 'Infernus NSX-R',
    fusionRecipe: 'Fuses Honda NSX-R + Lamborghini Diablo Doors',
    bodyStyle: 'MID_ENGINE_EXOTIC',
    piClass: 'S2 965',
    price: 360000,
    maxSpeed: 308,
    accel: 64,
    driftFactor: 1.16,
    defaultColor: 0xe63946
  }
];

export interface SaveState {
  cr: number;
  ownedCars: string[];
  equippedCar: string;
  carColors: Record<string, number>;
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
    title: 'Daikoku PA Drift Tuner',
    spotName: 'Tokyo Bay Parking',
    x: 0,
    z: -160,
    taskText: 'Score 30,000 Drift Skill Points anywhere in Japan',
    type: 'DRIFT',
    target: 30000,
    progress: 0,
    rewardCarId: 'remus_s15',
    claimed: false
  },
  {
    id: 'q_akira',
    npcName: 'AKIRA SATO',
    title: 'Wangan Midnight Runner',
    spotName: 'C1 Outer Loop',
    x: 400,
    z: -320,
    taskText: 'Hit 215 KM/H on any highway straight',
    type: 'SPEED',
    target: 215,
    progress: 0,
    rewardCarId: 'elegy_gtr',
    claimed: false
  },
  {
    id: 'q_hana',
    npcName: 'HANA FUJIWARA',
    title: 'Mt. Haruna Touge Queen',
    spotName: 'Sakura Ridge Hairpins',
    x: -400,
    z: -360,
    taskText: 'Win 6 Horizon Street & Touge Races',
    type: 'RACES',
    target: 6,
    progress: 0,
    rewardCarId: 'infernus_nsx',
    claimed: false
  }
];

export function loadSave(): SaveState {
  const raw = localStorage.getItem('fh6_gta_fusion_v3');
  if (raw) {
    try { return JSON.parse(raw); } catch {}
  }
  return {
    cr: 5000,
    ownedCars: ['elegy_86'],
    equippedCar: 'elegy_86',
    carColors: {},
    racesWon: 0,
    tcsEnabled: true,
    driftBias: 1.0,
    gearRatio: 1.0,
    isUltraGfx: false,
    quests: JSON.parse(JSON.stringify(DEFAULT_QUESTS))
  };
}

export function writeSave(state: SaveState) {
  localStorage.setItem('fh6_gta_fusion_v3', JSON.stringify(state));
}

export function getTimedMarketCars(): { cars: HybridCarSpec[]; timeLeftText: string } {
  const windowMs = 4 * 60 * 60 * 1000;
  const now = Date.now();
  const windowIndex = Math.floor(now / windowMs);
  const remaining = windowMs - (now % windowMs);

  const hrs = Math.floor(remaining / 3600000);
  const mins = Math.floor((remaining % 3600000) / 60000);
  const secs = Math.floor((remaining % 60000) / 1000);
  const timeLeftText = `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  const pool = ALL_CARS.filter(c => c.price > 0);
  const picked: HybridCarSpec[] = [];
  for (let i = 0; i < 3; i++) {
    picked.push(pool[(windowIndex + i * 2) % pool.length]);
  }
  return { cars: picked, timeLeftText };
}
