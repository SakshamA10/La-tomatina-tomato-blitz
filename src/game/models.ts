import * as THREE from 'three';
import type { TextureLibrary } from './textures';
import {
  ARENA_HALF_D,
  ARENA_HALF_W,
  type ArenaObstacle,
  type EnemyArchetype,
  type PowerUpType,
} from './types';

export interface CharacterRig {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  shadow: THREE.Mesh;
  shield?: THREE.Mesh;
  dashRing?: THREE.Mesh;
  baseScale: number;
}

export interface PlazaResult {
  group: THREE.Group;
  truckGroup: THREE.Group;
  buntingLines: THREE.Group[];
  obstacles: ArenaObstacle[];
  dispose: () => void;
}

export interface DynamicAssetCache {
  tomatoBodyGeo: THREE.SphereGeometry;
  tomatoLeafGeo: THREE.ConeGeometry;
  tomatoStemGeo: THREE.CylinderGeometry;
  tomatoRedMat: THREE.MeshStandardMaterial;
  tomatoGoldMat: THREE.MeshStandardMaterial;
  tomatoStemMat: THREE.MeshStandardMaterial;
  mortarRingGeo: THREE.RingGeometry;
  mortarRingMat: THREE.MeshBasicMaterial;
  shockRingGeo: THREE.RingGeometry;
  // Shared character rig geometries & materials (zero GPU allocation on enemy spawn/death!)
  shadowGeo: THREE.PlaneGeometry;
  shadowMat: THREE.MeshBasicMaterial;
  legGeo: THREE.CapsuleGeometry;
  shoeGeo: THREE.BoxGeometry;
  torsoGeo: THREE.CylinderGeometry;
  apronGeo: THREE.BoxGeometry;
  skullGeo: THREE.SphereGeometry;
  visorGeo: THREE.BoxGeometry;
  bridgeGeo: THREE.BoxGeometry;
  eyeGeo: THREE.SphereGeometry;
  armGeo: THREE.CapsuleGeometry;
  bossCannonGeo: THREE.CylinderGeometry;
  shieldGeo: THREE.CylinderGeometry;
  rookieBrimGeo: THREE.CylinderGeometry;
  rookieCrownGeo: THREE.CylinderGeometry;
  runnerCapGeo: THREE.SphereGeometry;
  runnerBillGeo: THREE.BoxGeometry;
  shieldHatGeo: THREE.CylinderGeometry;
  bossHatGeo: THREE.CylinderGeometry;
  bossVisorGeo: THREE.BoxGeometry;
  bossStacheGeo: THREE.TorusGeometry;
  skinMat: THREE.MeshStandardMaterial;
  shoeMat: THREE.MeshStandardMaterial;
  glassMat: THREE.MeshStandardMaterial;
  goldMat: THREE.MeshStandardMaterial;
  rookieShirtMat: THREE.MeshStandardMaterial;
  runnerShirtMat: THREE.MeshStandardMaterial;
  shieldShirtMat: THREE.MeshStandardMaterial;
  bossShirtMat: THREE.MeshStandardMaterial;
  pantsDefaultMat: THREE.MeshStandardMaterial;
  pantsShieldMat: THREE.MeshStandardMaterial;
  pantsBossMat: THREE.MeshStandardMaterial;
  rookieBrimMat: THREE.MeshStandardMaterial;
  rookieCrownMat: THREE.MeshStandardMaterial;
  runnerCapMat: THREE.MeshStandardMaterial;
  runnerBillMat: THREE.MeshStandardMaterial;
  shieldHatMat: THREE.MeshStandardMaterial;
  bossHatMat: THREE.MeshStandardMaterial;
  stacheMat: THREE.MeshStandardMaterial;
  shieldFullMat: THREE.MeshStandardMaterial;
  shieldMidMat: THREE.MeshStandardMaterial;
  shieldLowMat: THREE.MeshStandardMaterial;
  sharedGeos: Set<THREE.BufferGeometry>;
  sharedMats: Set<THREE.Material>;
  dispose: () => void;
}

export function createDynamicAssetCache(textures?: TextureLibrary): DynamicAssetCache {
  const tomatoBodyGeo = new THREE.SphereGeometry(1, 10, 8);
  tomatoBodyGeo.scale(1.08, 0.88, 1.08);
  const tomatoLeafGeo = new THREE.ConeGeometry(0.24, 0.55, 4);
  const tomatoStemGeo = new THREE.CylinderGeometry(0.08, 0.12, 0.36, 5);

  const tomatoRedMat = new THREE.MeshStandardMaterial({
    color: 0xe52822,
    roughness: 0.18,
    metalness: 0.1,
  });
  const tomatoGoldMat = new THREE.MeshStandardMaterial({
    color: 0xffb800,
    roughness: 0.18,
    metalness: 0.72,
    emissive: 0x5c3600,
    emissiveIntensity: 0.3,
  });
  const tomatoStemMat = new THREE.MeshStandardMaterial({ color: 0x2f7d22, roughness: 0.72 });

  const mortarRingGeo = new THREE.RingGeometry(1.7, 2.2, 24);
  const mortarRingMat = new THREE.MeshBasicMaterial({
    color: 0xe52822,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
  });
  const shockRingGeo = new THREE.RingGeometry(0.45, 0.75, 20);

  // Shared character parts
  const shadowGeo = new THREE.PlaneGeometry(1.55, 1.55);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: textures?.shadowBlob,
    transparent: true,
    depthWrite: false,
    opacity: 0.65,
  });
  const legGeo = new THREE.CapsuleGeometry(0.16, 0.34, 4, 8);
  const shoeGeo = new THREE.BoxGeometry(0.26, 0.16, 0.4);
  const torsoGeo = new THREE.CylinderGeometry(0.36, 0.42, 0.78, 10);
  const apronGeo = new THREE.BoxGeometry(0.56, 0.56, 0.12);
  const skullGeo = new THREE.SphereGeometry(0.36, 10, 8);
  const visorGeo = new THREE.BoxGeometry(0.52, 0.14, 0.16);
  const bridgeGeo = new THREE.BoxGeometry(0.12, 0.05, 0.08);
  const eyeGeo = new THREE.SphereGeometry(0.06, 6, 6);
  const armGeo = new THREE.CapsuleGeometry(0.13, 0.44, 4, 8);
  const bossCannonGeo = new THREE.CylinderGeometry(0.18, 0.22, 0.95, 8);
  const shieldGeo = new THREE.CylinderGeometry(0.68, 0.68, 0.1, 14);
  const rookieBrimGeo = new THREE.CylinderGeometry(0.58, 0.62, 0.06, 12);
  const rookieCrownGeo = new THREE.CylinderGeometry(0.3, 0.34, 0.24, 10);
  const runnerCapGeo = new THREE.SphereGeometry(0.36, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.52);
  const runnerBillGeo = new THREE.BoxGeometry(0.36, 0.05, 0.3);
  const shieldHatGeo = new THREE.CylinderGeometry(0.32, 0.28, 0.45, 10);
  const bossHatGeo = new THREE.CylinderGeometry(0.42, 0.38, 0.26, 12);
  const bossVisorGeo = new THREE.BoxGeometry(0.56, 0.06, 0.32);
  const bossStacheGeo = new THREE.TorusGeometry(0.22, 0.065, 6, 10, Math.PI);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1b88e, roughness: 0.62 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x1a1412, roughness: 0.55 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x1a1412, roughness: 0.15, metalness: 0.75 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xffb800, metalness: 0.72, roughness: 0.25 });
  const rookieShirtMat = new THREE.MeshStandardMaterial({ map: textures?.blueStripe, color: 0xffffff, roughness: 0.68 });
  const runnerShirtMat = new THREE.MeshStandardMaterial({ color: 0xffc800, roughness: 0.72 });
  const shieldShirtMat = new THREE.MeshStandardMaterial({ color: 0x2f855a, roughness: 0.72 });
  const bossShirtMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72 });
  const pantsDefaultMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 });
  const pantsShieldMat = new THREE.MeshStandardMaterial({ color: 0x3b2f2a, roughness: 0.85 });
  const pantsBossMat = new THREE.MeshStandardMaterial({ color: 0x7c1d18, roughness: 0.85 });
  const rookieBrimMat = new THREE.MeshStandardMaterial({ color: 0xecc94b, roughness: 0.85 });
  const rookieCrownMat = new THREE.MeshStandardMaterial({ color: 0xd69e2e, roughness: 0.85 });
  const runnerCapMat = new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.45 });
  const runnerBillMat = new THREE.MeshStandardMaterial({ color: 0x0891b2, roughness: 0.45 });
  const shieldHatMat = new THREE.MeshStandardMaterial({ color: 0xfff8ec, roughness: 0.78 });
  const bossHatMat = new THREE.MeshStandardMaterial({ color: 0xe52822, roughness: 0.4 });
  const stacheMat = new THREE.MeshStandardMaterial({ color: 0x2b1d14, roughness: 0.85 });
  const shieldFullMat = new THREE.MeshStandardMaterial({ color: 0xe6a117, metalness: 0.8, roughness: 0.24 });
  const shieldMidMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0x451a03,
    emissiveIntensity: 0.35,
    metalness: 0.72,
    roughness: 0.35,
  });
  const shieldLowMat = new THREE.MeshStandardMaterial({
    color: 0xd9480f,
    emissive: 0x7c1d18,
    emissiveIntensity: 0.55,
    metalness: 0.65,
    roughness: 0.42,
  });

  const sharedGeos = new Set<THREE.BufferGeometry>([
    tomatoBodyGeo,
    tomatoLeafGeo,
    tomatoStemGeo,
    mortarRingGeo,
    shockRingGeo,
    shadowGeo,
    legGeo,
    shoeGeo,
    torsoGeo,
    apronGeo,
    skullGeo,
    visorGeo,
    bridgeGeo,
    eyeGeo,
    armGeo,
    bossCannonGeo,
    shieldGeo,
    rookieBrimGeo,
    rookieCrownGeo,
    runnerCapGeo,
    runnerBillGeo,
    shieldHatGeo,
    bossHatGeo,
    bossVisorGeo,
    bossStacheGeo,
  ]);
  const sharedMats = new Set<THREE.Material>([
    tomatoRedMat,
    tomatoGoldMat,
    tomatoStemMat,
    mortarRingMat,
    shadowMat,
    skinMat,
    shoeMat,
    glassMat,
    goldMat,
    rookieShirtMat,
    runnerShirtMat,
    shieldShirtMat,
    bossShirtMat,
    pantsDefaultMat,
    pantsShieldMat,
    pantsBossMat,
    rookieBrimMat,
    rookieCrownMat,
    runnerCapMat,
    runnerBillMat,
    shieldHatMat,
    bossHatMat,
    stacheMat,
    shieldFullMat,
    shieldMidMat,
    shieldLowMat,
  ]);

  return {
    tomatoBodyGeo,
    tomatoLeafGeo,
    tomatoStemGeo,
    tomatoRedMat,
    tomatoGoldMat,
    tomatoStemMat,
    mortarRingGeo,
    mortarRingMat,
    shockRingGeo,
    shadowGeo,
    shadowMat,
    legGeo,
    shoeGeo,
    torsoGeo,
    apronGeo,
    skullGeo,
    visorGeo,
    bridgeGeo,
    eyeGeo,
    armGeo,
    bossCannonGeo,
    shieldGeo,
    rookieBrimGeo,
    rookieCrownGeo,
    runnerCapGeo,
    runnerBillGeo,
    shieldHatGeo,
    bossHatGeo,
    bossVisorGeo,
    bossStacheGeo,
    skinMat,
    shoeMat,
    glassMat,
    goldMat,
    rookieShirtMat,
    runnerShirtMat,
    shieldShirtMat,
    bossShirtMat,
    pantsDefaultMat,
    pantsShieldMat,
    pantsBossMat,
    rookieBrimMat,
    rookieCrownMat,
    runnerCapMat,
    runnerBillMat,
    shieldHatMat,
    bossHatMat,
    stacheMat,
    shieldFullMat,
    shieldMidMat,
    shieldLowMat,
    sharedGeos,
    sharedMats,
    dispose: () => {
      sharedGeos.forEach((g) => g.dispose());
      sharedMats.forEach((m) => m.dispose());
    },
  };
}

export function disposeSubtree(root: THREE.Object3D, cache?: DynamicAssetCache): void {
  const seenGeos = new Set<THREE.BufferGeometry>();
  const seenMats = new Set<THREE.Material>();
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    if (mesh.geometry && (!cache || !cache.sharedGeos.has(mesh.geometry)) && !seenGeos.has(mesh.geometry)) {
      seenGeos.add(mesh.geometry);
      mesh.geometry.dispose();
    }
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const mat of mats) {
      if (mat && (!cache || !cache.sharedMats.has(mat)) && !seenMats.has(mat)) {
        seenMats.add(mat);
        mat.dispose();
      }
    }
  });
}

/**
 * Glossy multi-part ripe tomato projectile mesh (squashed sphere + green star calyx + stem).
 * Reuses shared geometries & materials when a DynamicAssetCache is supplied so firing hundreds
 * of tomatoes never leaks GPU memory or recompiles shaders.
 */
export function buildTomatoMesh(
  radius: number,
  isGolden = false,
  cache?: DynamicAssetCache
): THREE.Group {
  const g = new THREE.Group();

  if (cache) {
    const inner = new THREE.Group();
    inner.scale.setScalar(radius);

    const body = new THREE.Mesh(cache.tomatoBodyGeo, isGolden ? cache.tomatoGoldMat : cache.tomatoRedMat);
    body.castShadow = true;
    inner.add(body);

    for (let i = 0; i < 4; i++) {
      const leaf = new THREE.Mesh(cache.tomatoLeafGeo, cache.tomatoStemMat);
      const a = (i * Math.PI) / 2 + 0.4;
      leaf.position.set(Math.cos(a) * 0.22, 0.84, Math.sin(a) * 0.22);
      leaf.rotation.z = -Math.cos(a) * 1.15;
      leaf.rotation.x = Math.sin(a) * 1.15;
      inner.add(leaf);
    }

    const stem = new THREE.Mesh(cache.tomatoStemGeo, cache.tomatoStemMat);
    stem.position.y = 0.96;
    inner.add(stem);

    g.add(inner);
    return g;
  }

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: isGolden ? 0xffb800 : 0xe52822,
    roughness: 0.22,
    metalness: isGolden ? 0.55 : 0.02,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
  });
  const bodyGeo = new THREE.SphereGeometry(radius, 14, 12);
  bodyGeo.scale(1.08, 0.88, 1.08);
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.castShadow = true;
  g.add(body);

  // Leafy green crown calyx + tiny stem
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x2f7d22, roughness: 0.72 });
  const leafGeo = new THREE.ConeGeometry(radius * 0.24, radius * 0.55, 4);
  for (let i = 0; i < 4; i++) {
    const leaf = new THREE.Mesh(leafGeo, stemMat);
    const a = (i * Math.PI) / 2 + 0.4;
    leaf.position.set(Math.cos(a) * radius * 0.22, radius * 0.84, Math.sin(a) * radius * 0.22);
    leaf.rotation.z = -Math.cos(a) * 1.15;
    leaf.rotation.x = Math.sin(a) * 1.15;
    g.add(leaf);
  }

  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.08, radius * 0.12, radius * 0.36, 6),
    stemMat
  );
  stem.position.y = radius * 0.96;
  g.add(stem);

  return g;
}

/**
 * Composite multi-part 3D character rig with bottom-center ground pivot.
 */
export function buildCharacterRig(
  role: 'player' | EnemyArchetype,
  textures: TextureLibrary,
  cache?: DynamicAssetCache
): CharacterRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const isBoss = role === 'boss';
  const baseScale = isBoss ? 1.85 : role === 'shield' ? 1.2 : role === 'runner' ? 0.94 : 1.0;
  body.scale.setScalar(baseScale);

  // Ground contact shadow blob
  const shadow = new THREE.Mesh(
    cache ? cache.shadowGeo : new THREE.PlaneGeometry(1.55 * baseScale, 1.55 * baseScale),
    cache
      ? cache.shadowMat
      : new THREE.MeshBasicMaterial({
          map: textures.shadowBlob,
          transparent: true,
          depthWrite: false,
          opacity: 0.65,
        })
  );
  if (cache) shadow.scale.setScalar(baseScale);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  root.add(shadow);

  // Color kit per archetype for instant silhouette & hue readability
  const shirtColor =
    role === 'player'
      ? 0xfff8ec
      : role === 'runner'
        ? 0xffc800
        : role === 'shield'
          ? 0x2f855a
          : role === 'boss'
            ? 0x1e293b
            : 0xffffff;
  const pantsColor =
    role === 'player' ? 0x2563eb : role === 'boss' ? 0x7c1d18 : role === 'shield' ? 0x3b2f2a : 0x334155;
  const skinMat = cache ? cache.skinMat : new THREE.MeshStandardMaterial({ color: 0xf1b88e, roughness: 0.62 });
  const shirtMat = cache
    ? role === 'rookie'
      ? cache.rookieShirtMat
      : role === 'runner'
        ? cache.runnerShirtMat
        : role === 'shield'
          ? cache.shieldShirtMat
          : role === 'boss'
            ? cache.bossShirtMat
            : new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.72 })
    : role === 'rookie'
      ? new THREE.MeshStandardMaterial({ map: textures.blueStripe, roughness: 0.68 })
      : new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.72 });
  const pantsMat = cache
    ? role === 'boss'
      ? cache.pantsBossMat
      : role === 'shield'
        ? cache.pantsShieldMat
        : role === 'player'
          ? new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.85 })
          : cache.pantsDefaultMat
    : new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.85 });
  const shoeMat = cache ? cache.shoeMat : new THREE.MeshStandardMaterial({ color: 0x1a1412, roughness: 0.55 });

  // Legs
  const legGeo = cache ? cache.legGeo : new THREE.CapsuleGeometry(0.16, 0.34, 4, 8);
  const leftLeg = new THREE.Mesh(legGeo, pantsMat);
  leftLeg.position.set(-0.2, 0.42, 0);
  leftLeg.castShadow = true;
  body.add(leftLeg);

  const rightLeg = new THREE.Mesh(legGeo, pantsMat);
  rightLeg.position.set(0.2, 0.42, 0);
  rightLeg.castShadow = true;
  body.add(rightLeg);

  // Chunky sneakers
  const shoeGeo = cache ? cache.shoeGeo : new THREE.BoxGeometry(0.26, 0.16, 0.4);
  const leftShoe = new THREE.Mesh(shoeGeo, shoeMat);
  leftShoe.position.set(0, -0.28, 0.08);
  leftLeg.add(leftShoe);
  const rightShoe = new THREE.Mesh(shoeGeo, shoeMat);
  rightShoe.position.set(0, -0.28, 0.08);
  rightLeg.add(rightShoe);

  // Torso
  const torso = new THREE.Mesh(cache ? cache.torsoGeo : new THREE.CylinderGeometry(0.36, 0.42, 0.78, 12), shirtMat);
  torso.position.y = 1.02;
  torso.castShadow = true;
  body.add(torso);

  // Player red festival apron / Boss gold sash
  if (role === 'player' || role === 'boss') {
    const apron = new THREE.Mesh(
      cache ? cache.apronGeo : new THREE.BoxGeometry(0.56, 0.56, 0.12),
      cache && role === 'boss'
        ? cache.goldMat
        : new THREE.MeshStandardMaterial({
            color: role === 'player' ? 0xe52822 : 0xffb800,
            roughness: 0.5,
          })
    );
    apron.position.set(0, 0.92, 0.34);
    body.add(apron);
  }

  // Head group
  const head = new THREE.Group();
  head.position.y = 1.68;
  body.add(head);

  const skull = new THREE.Mesh(cache ? cache.skullGeo : new THREE.SphereGeometry(0.36, 14, 12), skinMat);
  skull.castShadow = true;
  head.add(skull);

  // Sunglasses / expressive eyes
  const glassMat = cache
    ? cache.glassMat
    : new THREE.MeshStandardMaterial({
        color: 0x1a1412,
        roughness: 0.15,
        metalness: 0.75,
      });
  if (role === 'player' || role === 'runner') {
    const visor = new THREE.Mesh(cache ? cache.visorGeo : new THREE.BoxGeometry(0.52, 0.14, 0.16), glassMat);
    visor.position.set(0, 0.06, 0.3);
    head.add(visor);
    const bridge = new THREE.Mesh(
      cache ? cache.bridgeGeo : new THREE.BoxGeometry(0.12, 0.05, 0.08),
      cache ? cache.goldMat : new THREE.MeshStandardMaterial({ color: 0xffb800, metalness: 0.8, roughness: 0.2 })
    );
    bridge.position.set(0, 0.08, 0.36);
    head.add(bridge);
  } else {
    const eyeGeo = cache ? cache.eyeGeo : new THREE.SphereGeometry(0.06, 8, 8);
    const eL = new THREE.Mesh(eyeGeo, glassMat);
    eL.position.set(-0.13, 0.06, 0.31);
    const eR = new THREE.Mesh(eyeGeo, glassMat);
    eR.position.set(0.13, 0.06, 0.31);
    head.add(eL, eR);
  }

  // Role-specific hats & silhouettes
  if (role === 'player') {
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.34, 0.08, 8, 16),
      new THREE.MeshStandardMaterial({ color: 0xe52822, roughness: 0.55 })
    );
    band.rotation.x = Math.PI / 2;
    band.position.y = 0.16;
    head.add(band);

    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.33, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
      new THREE.MeshStandardMaterial({ color: 0x2b1d14, roughness: 0.9 })
    );
    hair.position.y = 0.1;
    head.add(hair);

    const tailGeo = new THREE.ConeGeometry(0.08, 0.42, 6);
    const tail1 = new THREE.Mesh(tailGeo, new THREE.MeshStandardMaterial({ color: 0xe52822 }));
    tail1.position.set(-0.08, 0.12, -0.45);
    tail1.rotation.x = -Math.PI * 0.62;
    const tail2 = tail1.clone();
    tail2.position.x = 0.08;
    head.add(tail1, tail2);
  } else if (role === 'rookie') {
    const brim = new THREE.Mesh(
      cache ? cache.rookieBrimGeo : new THREE.CylinderGeometry(0.58, 0.62, 0.06, 16),
      cache ? cache.rookieBrimMat : new THREE.MeshStandardMaterial({ color: 0xecc94b, roughness: 0.85 })
    );
    brim.position.y = 0.22;
    const crown = new THREE.Mesh(
      cache ? cache.rookieCrownGeo : new THREE.CylinderGeometry(0.3, 0.34, 0.24, 14),
      cache ? cache.rookieCrownMat : new THREE.MeshStandardMaterial({ color: 0xd69e2e, roughness: 0.85 })
    );
    crown.position.y = 0.34;
    head.add(brim, crown);
  } else if (role === 'runner') {
    const cap = new THREE.Mesh(
      cache ? cache.runnerCapGeo : new THREE.SphereGeometry(0.36, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
      cache ? cache.runnerCapMat : new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.45 })
    );
    cap.position.y = 0.08;
    const bill = new THREE.Mesh(
      cache ? cache.runnerBillGeo : new THREE.BoxGeometry(0.36, 0.05, 0.3),
      cache ? cache.runnerBillMat : new THREE.MeshStandardMaterial({ color: 0x0891b2, roughness: 0.45 })
    );
    bill.position.set(0, 0.14, -0.35);
    head.add(cap, bill);
  } else if (role === 'shield') {
    const hat = new THREE.Mesh(
      cache ? cache.shieldHatGeo : new THREE.CylinderGeometry(0.32, 0.28, 0.45, 12),
      cache ? cache.shieldHatMat : new THREE.MeshStandardMaterial({ color: 0xfff8ec, roughness: 0.78 })
    );
    hat.position.y = 0.38;
    head.add(hat);
  } else if (role === 'boss') {
    const hatBase = new THREE.Mesh(
      cache ? cache.bossHatGeo : new THREE.CylinderGeometry(0.42, 0.38, 0.26, 14),
      cache ? cache.bossHatMat : new THREE.MeshStandardMaterial({ color: 0xe52822, roughness: 0.4 })
    );
    hatBase.position.y = 0.28;
    const visor = new THREE.Mesh(
      cache ? cache.bossVisorGeo : new THREE.BoxGeometry(0.56, 0.06, 0.32),
      cache ? cache.goldMat : new THREE.MeshStandardMaterial({ color: 0xffb800, metalness: 0.75, roughness: 0.22 })
    );
    visor.position.set(0, 0.18, 0.32);
    const stache = new THREE.Mesh(
      cache ? cache.bossStacheGeo : new THREE.TorusGeometry(0.22, 0.065, 8, 12, Math.PI),
      cache ? cache.stacheMat : new THREE.MeshStandardMaterial({ color: 0x2b1d14, roughness: 0.85 })
    );
    stache.position.set(0, -0.11, 0.3);
    stache.rotation.z = Math.PI;
    head.add(hatBase, visor, stache);
  }

  // Arms
  const armGeo = cache ? cache.armGeo : new THREE.CapsuleGeometry(0.13, 0.44, 4, 8);
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.48, 1.24, 0);
  const lMesh = new THREE.Mesh(armGeo, shirtMat);
  lMesh.position.y = -0.22;
  leftArm.add(lMesh);
  body.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.48, 1.24, 0);
  const rMesh = new THREE.Mesh(armGeo, shirtMat);
  rMesh.position.y = -0.22;
  rightArm.add(rMesh);

  // Held tomato prop in right hand
  const heldTomato = buildTomatoMesh(role === 'boss' ? 0.24 : 0.17, role === 'player', cache);
  heldTomato.position.set(0, -0.5, 0.16);
  rightArm.add(heldTomato);
  body.add(rightArm);

  // Boss twin-barrel tomato bazooka on left arm!
  if (role === 'boss') {
    const cannon = new THREE.Mesh(
      cache ? cache.bossCannonGeo : new THREE.CylinderGeometry(0.18, 0.22, 0.95, 10),
      cache ? cache.goldMat : new THREE.MeshStandardMaterial({ color: 0xffb800, metalness: 0.72, roughness: 0.25 })
    );
    cannon.rotation.x = Math.PI / 2;
    cannon.position.set(-0.06, -0.32, 0.35);
    cannon.castShadow = true;
    leftArm.add(cannon);
  }

  // Barrel Shielder brass lid shield (swaps between 3 shared stage materials on damage!)
  let shield: THREE.Mesh | undefined;
  if (role === 'shield') {
    shield = new THREE.Mesh(
      cache ? cache.shieldGeo : new THREE.CylinderGeometry(0.68, 0.68, 0.1, 16),
      cache ? cache.shieldFullMat : new THREE.MeshStandardMaterial({ color: 0xe6a117, metalness: 0.8, roughness: 0.24 })
    );
    shield.rotation.x = Math.PI / 2;
    shield.position.set(0, 1.0, 0.68);
    shield.castShadow = true;
    body.add(shield);
  }

  // Subtle player dash-cooldown ring around feet
  let dashRing: THREE.Mesh | undefined;
  if (role === 'player') {
    dashRing = new THREE.Mesh(
      new THREE.RingGeometry(0.72, 0.86, 28),
      new THREE.MeshBasicMaterial({
        color: 0xffb800,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      })
    );
    dashRing.rotation.x = -Math.PI / 2;
    dashRing.position.y = 0.05;
    root.add(dashRing);
  }

  return { root, body, head, leftArm, rightArm, leftLeg, rightLeg, shadow, shield, dashRing, baseScale };
}

export function buildPowerUpMesh(type: PowerUpType, cache?: DynamicAssetCache): THREE.Group {
  const g = new THREE.Group();
  const colors: Record<PowerUpType, number> = {
    triple: 0x2563eb,
    golden: 0xffb800,
    chili: 0xff4500,
    towel: 0x10b981,
  };

  // Glowing pedestal ring
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.56, 0.78, 24),
    new THREE.MeshBasicMaterial({
      color: colors[type],
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.06;
  g.add(ring);

  // Iconic floating prop inside crate ring
  if (type === 'golden') {
    const tom = buildTomatoMesh(0.45, true, cache);
    tom.position.y = 0.9;
    g.add(tom);
  } else if (type === 'triple') {
    [-0.32, 0, 0.32].forEach((ox, i) => {
      const t = buildTomatoMesh(0.24, false, cache);
      t.position.set(ox, i === 1 ? 1.05 : 0.82, 0);
      g.add(t);
    });
  } else if (type === 'chili') {
    const pod = new THREE.Mesh(
      new THREE.ConeGeometry(0.22, 0.86, 10),
      new THREE.MeshStandardMaterial({ color: 0xff3b14, roughness: 0.2, metalness: 0.12 })
    );
    pod.position.y = 0.95;
    pod.rotation.z = 2.4;
    g.add(pod);
  } else {
    // Crisp rolled emerald/white fresh towel with red cross emblem
    const roll = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 0.76, 12),
      new THREE.MeshStandardMaterial({ color: 0xfff8ec, roughness: 0.8 })
    );
    roll.rotation.z = Math.PI / 2;
    roll.position.y = 0.9;
    g.add(roll);
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.24, 12),
      new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.5 })
    );
    band.rotation.z = Math.PI / 2;
    band.position.y = 0.9;
    g.add(band);
  }

  return g;
}

/**
 * Builds the entire sun-drenched Buñol Spanish plaza, surrounding stucco buildings,
 * wrought-iron balconies, olive planters, wine barrel cover, overhead bunting flags,
 * and the iconic parked La Tomatina tomato dump truck.
 */
export function buildSpanishPlaza(textures: TextureLibrary): PlazaResult {
  const group = new THREE.Group();
  const obstacles: ArenaObstacle[] = [];
  const buntingLines: THREE.Group[] = [];

  // 1. Sky dome gradient backdrop
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(130, 24, 16),
    new THREE.MeshBasicMaterial({ map: textures.sky, side: THREE.BackSide, fog: false })
  );
  group.add(skyDome);

  // 2. Vast surrounding ground skirt so world never floats in a void
  const skirt = new THREE.Mesh(
    new THREE.PlaneGeometry(240, 240),
    new THREE.MeshStandardMaterial({ color: 0xd9c29e, roughness: 0.95 })
  );
  skirt.rotation.x = -Math.PI / 2;
  skirt.position.y = -0.06;
  skirt.receiveShadow = true;
  group.add(skirt);

  // 3. Playable cobblestone plaza floor
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(ARENA_HALF_W * 2 + 4, ARENA_HALF_D * 2 + 4),
    new THREE.MeshStandardMaterial({
      map: textures.cobble,
      roughness: 0.84,
      metalness: 0.04,
    })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0;
  floor.receiveShadow = true;
  group.add(floor);

  // Subtle decorative terracotta stone border framing the arena bounds
  const borderMat = new THREE.MeshStandardMaterial({ color: 0xc85a32, roughness: 0.82 });
  const borderPositions: [number, number, number, number][] = [
    [0, -ARENA_HALF_D - 0.5, ARENA_HALF_W * 2 + 1.5, 1],
    [0, ARENA_HALF_D + 0.5, ARENA_HALF_W * 2 + 1.5, 1],
    [-ARENA_HALF_W - 0.5, 0, 1, ARENA_HALF_D * 2 + 1.5],
    [ARENA_HALF_W + 0.5, 0, 1, ARENA_HALF_D * 2 + 1.5],
  ];
  for (const [bx, bz, bw, bd] of borderPositions) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.24, bd), borderMat);
    curb.position.set(bx, 0.12, bz);
    curb.receiveShadow = true;
    group.add(curb);
  }

  // 4. Surrounding Spanish stucco townhouses with terracotta roofs & balconies
  const buildHouse = (
    x: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rotY: number,
    wallTint: number,
    shutterColor: number
  ) => {
    const hGroup = new THREE.Group();
    hGroup.position.set(x, 0, z);
    hGroup.rotation.y = rotY;

    const walls = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({ map: textures.stucco, color: wallTint, roughness: 0.86 })
    );
    walls.position.y = h / 2;
    walls.castShadow = true;
    walls.receiveShadow = true;
    hGroup.add(walls);

    // Warm pitched terracotta tile roof
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.8, 0.65, d + 0.9),
      new THREE.MeshStandardMaterial({ map: textures.terracotta, roughness: 0.78 })
    );
    roof.position.y = h + 0.3;
    roof.castShadow = true;
    hGroup.add(roof);

    // Arched windows with vibrant cobalt/teal shutters
    const winMat = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.25, metalness: 0.4 });
    const shutterMat = new THREE.MeshStandardMaterial({ color: shutterColor, roughness: 0.7 });
    const cols = Math.max(2, Math.floor(w / 3.4));
    for (let i = 0; i < cols; i++) {
      const wx = ((i + 0.5) / cols - 0.5) * (w - 1.6);
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.8, 0.14), winMat);
      win.position.set(wx, h * 0.64, d / 2 + 0.04);
      hGroup.add(win);

      const sL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.8, 0.12), shutterMat);
      sL.position.set(wx - 0.82, h * 0.64, d / 2 + 0.06);
      const sR = sL.clone();
      sR.position.x = wx + 0.82;
      hGroup.add(sL, sR);

      // Wrought iron balcony sill
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(1.9, 0.12, 0.55),
        new THREE.MeshStandardMaterial({ color: 0x22201e, metalness: 0.8, roughness: 0.35 })
      );
      rail.position.set(wx, h * 0.46, d / 2 + 0.28);
      hGroup.add(rail);
    }

    group.add(hGroup);
  };

  // Back/North row flanking the Tomato Truck gap
  buildHouse(-16.8, -ARENA_HALF_D - 5.6, 13, 9.6, 6, 0, 0xfdf1dc, 0x2563eb);
  buildHouse(16.8, -ARENA_HALF_D - 5.6, 13, 8.8, 6, 0, 0xfae1c3, 0x0f766e);
  // Left/West row
  buildHouse(-ARENA_HALF_W - 5.2, -7.8, 13, 9.0, 6, Math.PI / 2, 0xfef4e4, 0xd97706);
  buildHouse(-ARENA_HALF_W - 5.2, 8.2, 13, 8.2, 6, Math.PI / 2, 0xf8dcc8, 0x2563eb);
  // Right/East row
  buildHouse(ARENA_HALF_W + 5.2, -7.8, 13, 8.9, 6, -Math.PI / 2, 0xfcead0, 0xc2410c);
  buildHouse(ARENA_HALF_W + 5.2, 8.2, 13, 9.2, 6, -Math.PI / 2, 0xfef6e6, 0x0f766e);

  // 5. Iconic La Tomatina Dump Truck parked at the north plaza entrance
  const truckGroup = new THREE.Group();
  truckGroup.position.set(0, 0, -ARENA_HALF_D - 2.9);

  // Red chassis & bed overflowing with bright tomatoes
  const bed = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 2.3, 3.6),
    new THREE.MeshStandardMaterial({ color: 0xe52822, roughness: 0.45, metalness: 0.15 })
  );
  bed.position.set(-0.9, 2.1, 0);
  bed.castShadow = true;
  truckGroup.add(bed);

  const cab = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 2.8, 3.3),
    new THREE.MeshStandardMaterial({ color: 0xffb800, roughness: 0.35, metalness: 0.2 })
  );
  cab.position.set(3.9, 2.0, 0);
  cab.castShadow = true;
  truckGroup.add(cab);

  const windshield = new THREE.Mesh(
    new THREE.BoxGeometry(0.15, 1.1, 2.6),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.12, metalness: 0.8 })
  );
  windshield.position.set(5.22, 2.5, 0);
  truckGroup.add(windshield);

  const wheelGeo = new THREE.CylinderGeometry(0.85, 0.85, 0.55, 16);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1a1412, roughness: 0.88 });
  const wheelCoords: [number, number][] = [
    [-2.8, 1.75],
    [-2.8, -1.75],
    [1.1, 1.75],
    [1.1, -1.75],
    [3.8, 1.75],
    [3.8, -1.75],
  ];
  for (const [wx, wz] of wheelCoords) {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.rotation.x = Math.PI / 2;
    w.position.set(wx, 0.85, wz);
    w.castShadow = true;
    truckGroup.add(w);
  }

  // Overflowing mound of glossy tomatoes in truck bed
  for (let i = 0; i < 18; i++) {
    const t = buildTomatoMesh(0.45 + (i % 3) * 0.08, i === 5);
    t.position.set(-3.2 + (i % 6) * 1.05, 3.3 + Math.floor(i / 6) * 0.24, -1.0 + (i % 3) * 0.95);
    truckGroup.add(t);
  }

  group.add(truckGroup);

  // 6. Decorative Wine Barrels & Tomato Crate cover inside the arena
  const barrelSpots: [number, number, number][] = [
    [-10.2, -7.2, 1.0],
    [10.2, -7.2, 1.0],
    [-10.2, 7.2, 1.0],
    [10.2, 7.2, 1.0],
  ];
  const barrelMat = new THREE.MeshStandardMaterial({ map: textures.wood, roughness: 0.82 });
  const hoopMat = new THREE.MeshStandardMaterial({ color: 0x262626, metalness: 0.85, roughness: 0.3 });

  for (const [bx, bz, r] of barrelSpots) {
    const bGroup = new THREE.Group();
    bGroup.position.set(bx, 0, bz);

    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.85, r * 0.92, 1.45, 16), barrelMat);
    cyl.position.y = 0.725;
    cyl.castShadow = true;
    cyl.receiveShadow = true;
    bGroup.add(cyl);

    [0.32, 1.12].forEach((hy) => {
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(r * 0.88, 0.05, 8, 18), hoopMat);
      hoop.rotation.x = Math.PI / 2;
      hoop.position.y = hy;
      bGroup.add(hoop);
    });

    // Heap of 3 glossy tomatoes sitting right on top of each barrel
    [-0.25, 0.22, 0].forEach((ox, idx) => {
      const tom = buildTomatoMesh(0.24, idx === 2 && bx > 0);
      tom.position.set(ox, 1.62, idx === 2 ? -0.22 : 0.16);
      bGroup.add(tom);
    });

    group.add(bGroup);
    obstacles.push({ x: bx, z: bz, radius: r * 1.05, height: 1.45 });
  }

  // 7. Olive planters perched on the outer corner curbs so borders stay 100% snag-free
  const planterCorners: [number, number][] = [
    [-ARENA_HALF_W - 0.65, -ARENA_HALF_D - 0.65],
    [ARENA_HALF_W + 0.65, -ARENA_HALF_D - 0.65],
    [-ARENA_HALF_W - 0.65, ARENA_HALF_D + 0.65],
    [ARENA_HALF_W + 0.65, ARENA_HALF_D + 0.65],
  ];
  const potMat = new THREE.MeshStandardMaterial({ color: 0xc85a32, roughness: 0.78 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x3f7d20, roughness: 0.72 });
  for (const [px, pz] of planterCorners) {
    const pot = new THREE.Group();
    pot.position.set(px, 0, pz);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.65, 0.95, 12), potMat);
    bowl.position.y = 0.48;
    bowl.castShadow = true;
    pot.add(bowl);

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 1.2, 8), barrelMat);
    trunk.position.y = 1.45;
    pot.add(trunk);

    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.05, 1), leafMat);
    crown.position.y = 2.4;
    crown.scale.set(1.1, 0.8, 1.1);
    crown.castShadow = true;
    pot.add(crown);

    group.add(pot);
  }

  // 8. Festive crisscrossing overhead bunting pennant strands
  const flagColors = [0xe52822, 0xffb800, 0x2563eb, 0x10b981, 0xfff8ec];
  const buildBunting = (zPos: number, height: number) => {
    const line = new THREE.Group();
    const flagCount = 15;
    for (let i = 0; i < flagCount; i++) {
      const t = i / (flagCount - 1);
      const fx = -ARENA_HALF_W + t * ARENA_HALF_W * 2;
      const sag = Math.sin(t * Math.PI) * 1.15;
      const flag = new THREE.Mesh(
        new THREE.ConeGeometry(0.42, 0.78, 3),
        new THREE.MeshStandardMaterial({
          color: flagColors[i % flagColors.length],
          roughness: 0.75,
          side: THREE.DoubleSide,
        })
      );
      flag.rotation.x = Math.PI;
      flag.position.set(fx, height - sag, zPos);
      line.add(flag);
    }
    group.add(line);
    buntingLines.push(line);
  };
  // Frame only the north skyline behind the arena so decorations never block gameplay sightlines
  buildBunting(-ARENA_HALF_D - 0.6, 11.4);
  buildBunting(-ARENA_HALF_D - 4.2, 13.0);

  return {
    group,
    truckGroup,
    buntingLines,
    obstacles,
    dispose: () => {
      group.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry.dispose();
          if (Array.isArray(m.material)) {
            m.material.forEach((mat) => mat.dispose());
          } else {
            m.material.dispose();
          }
        }
      });
    },
  };
}
