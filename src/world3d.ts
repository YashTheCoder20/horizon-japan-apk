import * as THREE from 'three';

export function buildJapanOpenWorld(scene: THREE.Scene, isHighDetail: boolean) {
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  // 1. Textured Asphalt & Japan Terrain
  const groundGeo = new THREE.PlaneGeometry(6000, 6000);
  const groundMat = new THREE.MeshStandardMaterial({ color: 0x162127, roughness: 0.9, metalness: 0.05 });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  worldGroup.add(ground);

  // 2. Mt. Haruna 3D Volcano Cone + Snow Cap
  const mountain = new THREE.Mesh(
    new THREE.ConeGeometry(420, 260, 24),
    new THREE.MeshStandardMaterial({ color: 0x1f2d38, roughness: 0.85 })
  );
  mountain.position.set(-850, 130, -900);
  const snowCap = new THREE.Mesh(
    new THREE.ConeGeometry(135, 85, 24),
    new THREE.MeshStandardMaterial({ color: 0xeef4ff, roughness: 0.4 })
  );
  snowCap.position.set(-850, 220, -900);
  worldGroup.add(mountain, snowCap);

  // 3. Multi-Lane Highways + Elevated Expressways + Overhead Gantries
  const roadMat = new THREE.MeshStandardMaterial({
    color: 0x22262e,
    roughness: isHighDetail ? 0.18 : 0.45,
    metalness: isHighDetail ? 0.35 : 0.1
  });
  const dashMat = new THREE.MeshBasicMaterial({ color: 0xffd166 });
  const neonEdgeMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff });

  for (let i = -2400; i <= 2400; i += 400) {
    const roadZ = new THREE.Mesh(new THREE.PlaneGeometry(24, 4800), roadMat);
    roadZ.rotation.x = -Math.PI / 2;
    roadZ.position.set(i, 0.03, 0);
    roadZ.receiveShadow = true;

    const roadX = new THREE.Mesh(new THREE.PlaneGeometry(4800, 24), roadMat);
    roadX.rotation.x = -Math.PI / 2;
    roadX.position.set(0, 0.04, i);
    roadX.receiveShadow = true;

    const lineZ = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 4800), dashMat);
    lineZ.rotation.x = -Math.PI / 2;
    lineZ.position.set(i, 0.06, 0);

    const lineX = new THREE.Mesh(new THREE.PlaneGeometry(4800, 0.4), neonEdgeMat);
    lineX.rotation.x = -Math.PI / 2;
    lineX.position.set(0, 0.06, i);

    worldGroup.add(roadZ, roadX, lineZ, lineX);
  }

  // 4. Tokyo Neon Skyscrapers (Instanced for 60 FPS on Mobile)
  const bldgCount = isHighDetail ? 450 : 160;
  const bldgGeo = new THREE.BoxGeometry(28, 1, 28);
  const bldgMat = new THREE.MeshStandardMaterial({ color: 0x101522, roughness: 0.25, metalness: 0.7 });
  const bldgInst = new THREE.InstancedMesh(bldgGeo, bldgMat, bldgCount);
  bldgInst.castShadow = isHighDetail;
  bldgInst.receiveShadow = isHighDetail;

  const neonStripGeo = new THREE.BoxGeometry(28.6, 2.2, 28.6);
  const neonStripMat = new THREE.MeshBasicMaterial({ color: 0xff1e6e });
  const neonStripInst = new THREE.InstancedMesh(neonStripGeo, neonStripMat, bldgCount);

  const dummy = new THREE.Object3D();
  for (let i = 0; i < bldgCount; i++) {
    const bx = (Math.random() - 0.5) * 3400;
    const bz = (Math.random() - 0.5) * 3400;
    if (Math.abs(bx % 400) < 38 || Math.abs(bz % 400) < 38) continue;

    const h = 35 + Math.random() * 145;
    dummy.position.set(bx, h / 2, bz);
    dummy.scale.set(1, h, 1);
    dummy.updateMatrix();
    bldgInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(bx, h - 4, bz);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    neonStripInst.setMatrixAt(i, dummy.matrix);
  }
  worldGroup.add(bldgInst, neonStripInst);

  // 5. Traditional Japanese Red Torii Gates Along the Main Highway
  const toriiMat = new THREE.MeshStandardMaterial({ color: 0xe63946, roughness: 0.4 });
  for (let z = -200; z >= -1800; z -= 400) {
    const gate = new THREE.Group();
    const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.1, 16, 10), toriiMat);
    pL.position.set(-13, 8, 0);
    const pR = pL.clone();
    pR.position.x = 13;
    const topBeam = new THREE.Mesh(new THREE.BoxGeometry(32, 1.5, 1.8), toriiMat);
    topBeam.position.set(0, 15.5, 0);
    const subBeam = new THREE.Mesh(new THREE.BoxGeometry(28, 1.0, 1.2), toriiMat);
    subBeam.position.set(0, 12.8, 0);
    gate.add(pL, pR, topBeam, subBeam);
    gate.position.set(0, 0, z);
    worldGroup.add(gate);
  }

  return worldGroup;
}
