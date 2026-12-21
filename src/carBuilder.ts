import * as THREE from 'three';
import type { HybridCarSpec } from './economy';

export function buildCrispHybridCar(
  root: THREE.Group,
  wheels: THREE.Mesh[],
  spec: HybridCarSpec,
  paintColor: number
) {
  while (root.children.length > 0) root.remove(root.children[0]);
  wheels.length = 0;

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: paintColor,
    roughness: 0.14,
    metalness: 0.86,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06
  });
  const carbonMat = new THREE.MeshStandardMaterial({ color: 0x14171f, roughness: 0.3, metalness: 0.75 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x070a12, roughness: 0.05, metalness: 0.95, clearcoat: 1.0 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xd8e2dc, roughness: 0.15, metalness: 0.95 });
  const caliperMat = new THREE.MeshBasicMaterial({ color: 0xff176b });

  // Main Sculpted Tub & Widebody Flared Fenders
  const tub = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.52, 4.56), bodyMat);
  tub.position.y = 0.56;
  tub.castShadow = true;
  root.add(tub);

  const fenderFL = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.44, 1.28), bodyMat);
  fenderFL.position.set(0, 0.56, -1.36);
  const fenderRL = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.48, 1.38), bodyMat);
  fenderRL.position.set(0, 0.58, 1.36);
  fenderFL.castShadow = true;
  fenderRL.castShadow = true;
  root.add(fenderFL, fenderRL);

  // Carbon Side Skirts & Front Splitter + Canards
  const skirtL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 2.2), carbonMat);
  skirtL.position.set(-1.12, 0.32, 0);
  const skirtR = skirtL.clone();
  skirtR.position.x = 1.12;

  const splitter = new THREE.Mesh(new THREE.BoxGeometry(2.32, 0.07, 0.52), carbonMat);
  splitter.position.set(0, 0.3, -2.28);

  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.26, 0.12), carbonMat);
  grille.position.set(0, 0.48, -2.28);
  root.add(skirtL, skirtR, splitter, grille);

  // Sculpted Hood with Vents
  const hood = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 0.2, 1.68),
    spec.bodyStyle === 'WIDEBODY_DRIFT' ? carbonMat : bodyMat
  );
  hood.position.set(0, 0.86, -1.36);
  hood.rotation.x = 0.08;
  root.add(hood);

  // Hybrid Greenhouse Cabin & Side Mirrors
  const isFastback = spec.bodyStyle === 'HATCH_COUPE' || spec.bodyStyle === 'ROTARY_FASTBACK';
  const isMidEngine = spec.bodyStyle === 'MID_ENGINE_EXOTIC';
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.48, isFastback ? 2.48 : 1.96), glassMat);
  cabin.position.set(0, 1.1, isMidEngine ? -0.36 : 0.05);
  cabin.castShadow = true;

  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.08, isFastback ? 1.88 : 1.38), bodyMat);
  roof.position.set(0, 1.35, isMidEngine ? -0.32 : 0.08);

  const mirrorL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.16), carbonMat);
  mirrorL.position.set(-1.02, 0.96, -0.68);
  const mirrorR = mirrorL.clone();
  mirrorR.position.x = 1.02;
  root.add(cabin, roof, mirrorL, mirrorR);

  // Fused Rear Wing or Ducktail + Dual Titanium Exhausts
  if (spec.bodyStyle === 'AWD_GODZILLA' || spec.bodyStyle === 'TWIN_TURBO_GT' || spec.bodyStyle === 'MID_ENGINE_EXOTIC') {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.07, 0.36), carbonMat);
    wing.position.set(0, 1.3, 2.1);
    const endPlateL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.24, 0.42), bodyMat);
    endPlateL.position.set(-1.13, 1.3, 2.1);
    const endPlateR = endPlateL.clone();
    endPlateR.position.x = 1.13;
    const strutL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.44, 0.2), carbonMat);
    strutL.position.set(-0.68, 1.06, 2.1);
    const strutR = strutL.clone();
    strutR.position.x = 0.68;
    root.add(wing, endPlateL, endPlateR, strutL, strutR);
  } else {
    const ducktail = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.22, 0.28), bodyMat);
    ducktail.position.set(0, 0.96, 2.2);
    ducktail.rotation.x = -0.36;
    root.add(ducktail);
  }

  const diffuser = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.22, 0.26), carbonMat);
  diffuser.position.set(0, 0.35, 2.24);
  const pipeL = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.25, 12), chromeMat);
  pipeL.rotation.x = Math.PI / 2;
  pipeL.position.set(-0.62, 0.32, 2.34);
  const pipeR = pipeL.clone();
  pipeR.position.x = 0.62;
  root.add(diffuser, pipeL, pipeR);

  // LED Headlight Blades & Full-Width Neon Tail Light
  const headL = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.13, 0.08), new THREE.MeshBasicMaterial({ color: 0xe0fbfc }));
  headL.position.set(-0.68, 0.72, -2.29);
  const headR = headL.clone();
  headR.position.x = 0.68;

  const tailBar = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.15, 0.08), new THREE.MeshBasicMaterial({ color: 0xff176b }));
  tailBar.position.set(0, 0.74, 2.29);
  root.add(headL, headR, tailBar);

  // 4 Crisp Wheels with Chrome Rims & Red Brake Calipers
  const tireGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.32, 20);
  tireGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.34, 16);
  rimGeo.rotateZ(Math.PI / 2);
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x101114, roughness: 0.75 });

  const offsets = [
    [-1.07, 0.42, -1.36],
    [1.07, 0.42, -1.36],
    [-1.09, 0.42, 1.36],
    [1.09, 0.42, 1.36]
  ];

  offsets.forEach(([wx, wy, wz]) => {
    const tire = new THREE.Mesh(tireGeo, tireMat);
    const rim = new THREE.Mesh(rimGeo, chromeMat);
    tire.add(rim);
    tire.position.set(wx, wy, wz);
    tire.castShadow = true;
    root.add(tire);
    wheels.push(tire);

    const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.18, 0.16), caliperMat);
    caliper.position.set(wx > 0 ? wx - 0.12 : wx + 0.12, wy + 0.08, wz - 0.12);
    root.add(caliper);
  });
}
