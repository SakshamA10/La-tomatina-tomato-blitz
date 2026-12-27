import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { TomatinaAudio } from './audio';
import {
  buildCharacterRig,
  buildPowerUpMesh,
  buildSpanishPlaza,
  buildTomatoMesh,
  createDynamicAssetCache,
  disposeSubtree,
  type CharacterRig,
  type DynamicAssetCache,
  type PlazaResult,
} from './models';
import { buildTextureLibrary, type TextureLibrary } from './textures';
import {
  ARENA_HALF_D,
  ARENA_HALF_W,
  TOTAL_WAVES,
  type ArenaObstacle,
  type EnemyArchetype,
  type FloatingCallout,
  type GamePhase,
  type HudSnapshot,
  type PowerUpType,
  type WaveBanner,
} from './types';

// Pre-allocated math helpers (zero per-frame GC allocation)
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vProj = new THREE.Vector3();
const _mat = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _scale = new THREE.Vector3();
const _color = new THREE.Color();
const _raycaster = new THREE.Raycaster();
const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _ndc = new THREE.Vector2();

const MAX_DROPLETS = 180;
const MAX_SPLATS = 72;
const MAX_PROJECTILES = 60;
const MAX_SHOCK_RINGS = 24;
const SPLAT_LIFETIME = 4.4;
const SPLAT_FADE_DURATION = 1.25;
const INTRO_DURATION = 2.5;
const GRAVITY = 28;
const COMBO_WINDOW = 4.2;
const DASH_COOLDOWN = 2.0;
const DASH_DURATION = 0.22;
const MESS_GRID_X = 16;
const MESS_GRID_Z = 13;

interface SplatEntry {
  active: boolean;
  x: number;
  y: number;
  z: number;
  rotY: number;
  baseScaleX: number;
  baseScaleZ: number;
  life: number;
  maxLife: number;
}

interface Droplet {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  life: number;
  maxLife: number;
  colorHex: number;
}

interface ProjectileEntity {
  id: number;
  owner: 'player' | 'enemy';
  kind: 'tomato' | 'mega' | 'mortar';
  mesh: THREE.Group;
  telegraph?: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  radius: number;
  spinX: number;
  spinZ: number;
  bouncesLeft: number;
  targetX: number;
  targetZ: number;
}

interface EnemyEntity {
  id: number;
  archetype: EnemyArchetype;
  rig: CharacterRig;
  x: number;
  z: number;
  vx: number;
  vz: number;
  facing: number;
  hp: number;
  maxHp: number;
  shieldHp: number;
  maxShieldHp: number;
  speed: number;
  radius: number;
  fireTimer: number;
  hitFlash: number;
  walkPhase: number;
  scoreValue: number;
}

interface PowerUpEntity {
  id: number;
  type: PowerUpType;
  mesh: THREE.Group;
  x: number;
  z: number;
  age: number;
  maxAge: number;
}

interface ShockRing {
  mesh: THREE.Mesh;
  age: number;
  maxAge: number;
  maxScale: number;
}

export interface ArenaCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onCallout: (callout: FloatingCallout) => void;
  onWaveBanner: (banner: WaveBanner) => void;
  onGameOver: (score: number, wave: number, bestCombo: number, splats: number, messPct: number, victory: boolean) => void;
  onContextLost?: (lost: boolean) => void;
}

const WAVE_TITLES = [
  { title: 'First Volley!', subtitle: 'Rookies rush the sunlit plaza' },
  { title: 'Double Trouble', subtitle: 'Fast Turbo Runners join the brawl' },
  { title: 'EL GIGANTE ARRIVES!', subtitle: 'Dodge the boss mortar rings' },
  { title: 'Barrel Brigade', subtitle: 'Flank the brass shields or use Mega Bomb' },
  { title: 'Total Fiesta Chaos!', subtitle: 'Full-plaza tomato frenzy!' },
];

export class TomatinaArenaEngine {
  private container: HTMLElement;
  private audio: TomatinaAudio;
  private callbacks: ArenaCallbacks;

  private isSoftwareGl = false;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private textures!: TextureLibrary;
  private assetCache!: DynamicAssetCache;
  private plaza!: PlazaResult;
  private obstacles: ArenaObstacle[] = [];
  private contextLost = false;
  private envRT: THREE.WebGLRenderTarget | null = null;

  private playerRig!: CharacterRig;
  private aimReticle!: THREE.Group;
  private dropletInst!: THREE.InstancedMesh;
  private splatInst!: THREE.InstancedMesh;
  private droplets: Droplet[] = [];
  private splatsPool: SplatEntry[] = [];
  private dropletCursor = 0;
  private splatCursor = 0;
  private messGrid = new Uint8Array(MESS_GRID_X * MESS_GRID_Z);
  private messFilled = 0;

  private enemies: EnemyEntity[] = [];
  private projectiles: ProjectileEntity[] = [];
  private powerUps: PowerUpEntity[] = [];
  private shockRings: ShockRing[] = [];

  private phase: GamePhase = 'TITLE_MENU';
  private rafId = 0;
  private timeoutId = 0;
  private disposed = false;
  private lastTime = 0;
  private elapsed = 0;
  private lastHudPush = 0;
  private idCounter = 1;

  // Player state
  private px = 0;
  private pz = 3.5;
  private pvx = 0;
  private pvz = 0;
  private pFacing = 0;
  private pWalkPhase = 0;
  private hp = 5;
  private readonly maxHp = 5;
  private invulnTimer = 0;
  private dashTimer = 0;
  private dashCdTimer = 0;
  private dashDirX = 0;
  private dashDirZ = -1;
  private fireCd = 0;
  private megaCharge = 35; // Start partially charged so players taste it fast!
  private tripleTimer = 0;
  private chiliTimer = 0;
  private throwAnimTimer = 0;

  // Aim & input
  private keys = new Set<string>();
  private leftMouseDown = false;
  private rightMouseDown = false;
  private aimX = 0;
  private aimZ = -2;
  private pointerNdcX = 0;
  private pointerNdcY = 0;

  // Wave & score state
  private score = 0;
  private wave = 1;
  private combo = 0;
  private bestCombo = 1;
  private comboTimer = 0;
  private splats = 0;
  private pendingSpawns = 0;
  private spawnTimer = 0;
  private wavePauseTimer = 0;
  private truckDropTimer = 11;
  private truckBounce = 0;
  private demoThrowTimer = 0.6;
  private shakeIntensity = 0;
  private hitstopTimer = 0;
  private introTimer = 0;
  private introBeat = 0;
  private introLanded = false;
  private introLabel = '';
  private camLookX = 0;
  private camLookY = 0.2;
  private camLookZ = 2.0;

  constructor(container: HTMLElement, audio: TomatinaAudio, callbacks: ArenaCallbacks) {
    this.container = container;
    this.audio = audio;
    this.callbacks = callbacks;

    this.initRenderer();
    this.initScene();
    this.initPools();
    this.initPlayer();
    this.bindEvents();

    this.lastTime = performance.now();
    this.loop();
    this.emitHud(true);
  }

  private detectSoftwareGl(): boolean {
    try {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2') || probe.getContext('webgl');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const name = String(gl.getParameter(param) || '');
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(name);
    } catch {
      return true;
    }
  }

  private initRenderer(): void {
    this.isSoftwareGl = this.detectSoftwareGl();
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'default',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.container.appendChild(this.renderer.domElement);

    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.onContextRestored);
  }

  private onContextLost = (e: Event): void => {
    e.preventDefault();
    this.contextLost = true;
    this.callbacks.onContextLost?.(true);
  };

  private onContextRestored = (): void => {
    this.contextLost = false;
    this.callbacks.onContextLost?.(false);
  };

  private initScene(): void {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x6bc4ff);
    this.scene.fog = new THREE.Fog(0x9bd6ff, 44, 118);

    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(48, w / Math.max(1, h), 0.2, 220);
    this.camera.position.set(0, 17, 22);
    this.camera.lookAt(0, 0, -1);

    // Mandatory studio environment map for glossy tomatoes, shields & sunglasses
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envScene = new RoomEnvironment();
    this.envRT = pmrem.fromScene(envScene, 0.04);
    this.scene.environment = this.envRT.texture;
    envScene.dispose();
    pmrem.dispose();

    // Warm Spanish daylight rig + cool sky / warm terracotta fill
    const hemi = new THREE.HemisphereLight(0xb8e2ff, 0xc7895c, 0.92);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff1cc, 1.85);
    sun.position.set(16, 28, 18);
    if (!this.isSoftwareGl) {
      sun.castShadow = true;
      sun.shadow.mapSize.width = 1024;
      sun.shadow.mapSize.height = 1024;
      sun.shadow.camera.near = 4;
      sun.shadow.camera.far = 75;
      const d = 24;
      sun.shadow.camera.left = -d;
      sun.shadow.camera.right = d;
      sun.shadow.camera.top = d;
      sun.shadow.camera.bottom = -d;
      sun.shadow.bias = -0.0005;
      sun.shadow.normalBias = 0.02;
    }
    this.scene.add(sun);

    const rim = new THREE.DirectionalLight(0x88ccff, 0.52);
    rim.position.set(-18, 14, -18);
    this.scene.add(rim);

    // Build textures, reusable dynamic asset cache & sunlit Buñol plaza
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = buildTextureLibrary(maxAniso);
    this.assetCache = createDynamicAssetCache(this.textures);
    this.plaza = buildSpanishPlaza(this.textures);
    this.obstacles = this.plaza.obstacles;
    this.scene.add(this.plaza.group);

    // Crisp 3D ground aim reticle
    this.aimReticle = new THREE.Group();
    const outerRing = new THREE.Mesh(
      new THREE.RingGeometry(0.68, 0.88, 24),
      new THREE.MeshBasicMaterial({
        color: 0xe52822,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      })
    );
    outerRing.rotation.x = -Math.PI / 2;
    const innerDot = new THREE.Mesh(
      new THREE.CircleGeometry(0.18, 16),
      new THREE.MeshBasicMaterial({
        color: 0xffb800,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    innerDot.rotation.x = -Math.PI / 2;
    innerDot.position.y = 0.01;
    this.aimReticle.add(outerRing, innerDot);
    this.aimReticle.position.set(0, 0.06, -2);
    this.aimReticle.visible = false;
    this.scene.add(this.aimReticle);
  }

  private initPools(): void {
    // Instanced flying tomato juice droplets
    const dropGeo = new THREE.SphereGeometry(0.16, 7, 6);
    const dropMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.25,
      metalness: 0.05,
    });
    this.dropletInst = new THREE.InstancedMesh(dropGeo, dropMat, MAX_DROPLETS);
    this.dropletInst.frustumCulled = false;
    this.dropletInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.scene.add(this.dropletInst);

    this.droplets = [];
    for (let i = 0; i < MAX_DROPLETS; i++) {
      this.droplets.push({
        active: false,
        x: 0,
        y: -50,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        size: 0,
        life: 0,
        maxLife: 1,
        colorHex: 0xe52822,
      });
      _mat.makeScale(0, 0, 0);
      this.dropletInst.setMatrixAt(i, _mat);
      this.dropletInst.setColorAt(i, _color.setHex(0xe52822));
    }
    this.dropletInst.instanceMatrix.needsUpdate = true;

    // Instanced persistent glossy floor splats with polygonOffset to prevent z-fighting
    const splatGeo = new THREE.PlaneGeometry(1, 1);
    splatGeo.rotateX(-Math.PI / 2);
    const splatMat = new THREE.MeshStandardMaterial({
      map: this.textures.splat,
      transparent: true,
      depthWrite: false,
      roughness: 0.2,
      metalness: 0.08,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    this.splatInst = new THREE.InstancedMesh(splatGeo, splatMat, MAX_SPLATS);
    this.splatInst.frustumCulled = false;
    this.splatInst.receiveShadow = false;
    this.scene.add(this.splatInst);
    this.clearSplats();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  private initPlayer(): void {
    this.playerRig = buildCharacterRig('player', this.textures, this.assetCache);
    this.playerRig.root.position.set(this.px, 0, this.pz);
    this.scene.add(this.playerRig.root);
  }

  public startNewGame(): void {
    this.audio.unlock();
    this.clearDynamicEntities();
    this.clearSplats();

    this.phase = 'INTRO';
    this.introTimer = 0;
    this.introBeat = 0;
    this.introLanded = false;
    this.introLabel = 'GET READY!';
    this.px = 0;
    this.pz = 4.6;
    this.pvx = 0;
    this.pvz = 0;
    this.pFacing = 0; // Face the front intro camera
    this.hp = this.maxHp;
    this.invulnTimer = 1.0;
    this.dashTimer = 0;
    this.dashCdTimer = 0;
    this.fireCd = 0;
    this.megaCharge = 40;
    this.tripleTimer = 0;
    this.chiliTimer = 0;
    this.score = 0;
    this.wave = 1;
    this.combo = 0;
    this.bestCombo = 1;
    this.comboTimer = 0;
    this.splats = 0;
    this.wavePauseTimer = 0;
    this.truckDropTimer = 10;
    this.shakeIntensity = 0;
    this.hitstopTimer = 0;
    this.leftMouseDown = false;
    this.rightMouseDown = false;
    this.aimReticle.visible = false;
    this.playerRig.root.visible = true;
    this.playerRig.body.visible = true;
    this.playerRig.root.position.set(this.px, 6.0, this.pz);
    this.playerRig.root.rotation.y = 0;
    this.camLookX = this.px;
    this.camLookY = 1.4;
    this.camLookZ = this.pz;

    // Play snappy entrance hop whistle
    this.audio.playThrow(0.4);
    this.emitHud(true);
  }

  public togglePause(): void {
    if (this.phase === 'PLAYING') {
      this.phase = 'PAUSED';
      this.leftMouseDown = false;
      this.rightMouseDown = false;
      this.emitHud(true);
    } else if (this.phase === 'PAUSED') {
      this.phase = 'PLAYING';
      this.lastTime = performance.now();
      this.emitHud(true);
    }
  }

  public triggerMegaFromHud(): void {
    if (this.phase === 'PLAYING') {
      this.fireMegaBomb();
    }
  }

  public triggerDashFromHud(): void {
    if (this.phase === 'PLAYING') {
      this.triggerDash();
    }
  }

  private beginWave(waveNum: number): void {
    this.wave = waveNum;
    const isBoss = waveNum % 2 === 0;
    const isFinale = waveNum === TOTAL_WAVES;
    this.pendingSpawns = isBoss
      ? 5 + Math.min(20, Math.floor(waveNum * 0.5))
      : 6 + Math.min(26, Math.floor(waveNum * 0.9));
    this.spawnTimer = 0.4;
    this.truckBounce = 1.0;

    this.audio.playTruckHorn(isBoss);
    const meta = isFinale
      ? { title: 'GRAND FINALE!', subtitle: 'Survive Wave 50 to win La Tomatina!' }
      : isBoss
        ? WAVE_TITLES[2]
        : WAVE_TITLES[Math.min(WAVE_TITLES.length - 1, (waveNum - 1) % WAVE_TITLES.length)];
    this.callbacks.onWaveBanner({
      id: this.idCounter++,
      wave: waveNum,
      title: isFinale
        ? `Wave ${waveNum}/${TOTAL_WAVES} · GRAND FINALE!`
        : isBoss
          ? `Wave ${waveNum}/${TOTAL_WAVES} · EL GIGANTE!`
          : `Wave ${waveNum}/${TOTAL_WAVES} · ${meta.title}`,
      subtitle: meta.subtitle,
    });

    // Spawn El Gigante boss right away on every 2nd wave
    if (isBoss) {
      this.spawnEnemy('boss');
    }

    // Celebrate wave start with a fresh tomato crate drop off the truck
    this.spawnPowerUp(waveNum === 1 ? 'triple' : this.pickRandomPowerUp());
  }

  private pickRandomPowerUp(): PowerUpType {
    const r = Math.random();
    if (this.hp < this.maxHp && r < 0.28) return 'towel';
    if (r < 0.56) return 'triple';
    if (r < 0.8) return 'golden';
    return 'chili';
  }

  private clearDynamicEntities(): void {
    for (const e of this.enemies) {
      this.scene.remove(e.rig.root);
      disposeSubtree(e.rig.root, this.assetCache);
    }
    this.enemies = [];

    for (const p of this.projectiles) {
      this.scene.remove(p.mesh);
      disposeSubtree(p.mesh, this.assetCache);
      if (p.telegraph) {
        this.scene.remove(p.telegraph);
      }
    }
    this.projectiles = [];

    for (const pu of this.powerUps) {
      this.scene.remove(pu.mesh);
      disposeSubtree(pu.mesh, this.assetCache);
    }
    this.powerUps = [];

    for (const sr of this.shockRings) {
      this.scene.remove(sr.mesh);
      (sr.mesh.material as THREE.Material).dispose();
    }
    this.shockRings = [];

    for (const d of this.droplets) {
      d.active = false;
      d.y = -50;
    }
    for (let i = 0; i < MAX_DROPLETS; i++) {
      _mat.makeScale(0, 0, 0);
      this.dropletInst.setMatrixAt(i, _mat);
    }
    this.dropletInst.instanceMatrix.needsUpdate = true;
  }

  private clearSplats(): void {
    this.splatCursor = 0;
    this.messGrid.fill(0);
    this.messFilled = 0;
    this.splatsPool = [];
    for (let i = 0; i < MAX_SPLATS; i++) {
      this.splatsPool.push({
        active: false,
        x: 0,
        y: 0,
        z: 0,
        rotY: 0,
        baseScaleX: 0,
        baseScaleZ: 0,
        life: 0,
        maxLife: SPLAT_LIFETIME,
      });
    }
    _mat.makeScale(0, 0, 0);
    for (let i = 0; i < MAX_SPLATS; i++) {
      this.splatInst.setMatrixAt(i, _mat);
      this.splatInst.setColorAt(i, _color.setHex(0xe52822));
    }
    this.splatInst.instanceMatrix.needsUpdate = true;
    if (this.splatInst.instanceColor) this.splatInst.instanceColor.needsUpdate = true;
  }

  private addFloorSplat(x: number, z: number, scale: number, hexColor = 0xe52822): void {
    if (Math.abs(x) > ARENA_HALF_W + 1 || Math.abs(z) > ARENA_HALF_D + 1) return;

    const idx = this.splatCursor % MAX_SPLATS;
    this.splatCursor += 1;

    const rotY = Math.random() * Math.PI * 2;
    const baseScaleZ = scale * (0.85 + Math.random() * 0.3);
    const y = 0.015 + (idx % 12) * 0.002;
    const entry = this.splatsPool[idx];
    entry.active = true;
    entry.x = x;
    entry.y = y;
    entry.z = z;
    entry.rotY = rotY;
    entry.baseScaleX = scale;
    entry.baseScaleZ = baseScaleZ;
    entry.life = SPLAT_LIFETIME;
    entry.maxLife = SPLAT_LIFETIME;

    _vA.set(x, y, z);
    _euler.set(0, rotY, 0);
    _quat.setFromEuler(_euler);
    _scale.set(scale, 1, baseScaleZ);
    _mat.compose(_vA, _quat, _scale);
    this.splatInst.setMatrixAt(idx, _mat);
    this.splatInst.setColorAt(idx, _color.setHex(hexColor));
    this.splatInst.instanceMatrix.needsUpdate = true;
    if (this.splatInst.instanceColor) this.splatInst.instanceColor.needsUpdate = true;

    // Update spatial Plaza Mess % grid
    const gx = Math.floor(((x + ARENA_HALF_W) / (ARENA_HALF_W * 2)) * MESS_GRID_X);
    const gz = Math.floor(((z + ARENA_HALF_D) / (ARENA_HALF_D * 2)) * MESS_GRID_Z);
    const rad = scale > 3.2 ? 1 : 0;
    for (let dx = -rad; dx <= rad; dx++) {
      for (let dz = -rad; dz <= rad; dz++) {
        const cx = gx + dx;
        const cz = gz + dz;
        if (cx >= 0 && cx < MESS_GRID_X && cz >= 0 && cz < MESS_GRID_Z) {
          const gi = cz * MESS_GRID_X + cx;
          if (this.messGrid[gi] === 0) {
            this.messGrid[gi] = 1;
            this.messFilled += 1;
          }
        }
      }
    }
  }

  private getMessPct(): number {
    return Math.min(100, Math.round((this.messFilled / (MESS_GRID_X * MESS_GRID_Z)) * 100));
  }

  private spawnDroplets(x: number, y: number, z: number, count: number, colorHex: number, speed = 8): void {
    for (let i = 0; i < count; i++) {
      const idx = this.dropletCursor % MAX_DROPLETS;
      this.dropletCursor += 1;
      const d = this.droplets[idx];
      const angle = Math.random() * Math.PI * 2;
      const spd = (0.4 + Math.random() * 0.9) * speed;
      d.active = true;
      d.x = x;
      d.y = y;
      d.z = z;
      d.vx = Math.cos(angle) * spd;
      d.vy = 2.8 + Math.random() * speed * 0.85;
      d.vz = Math.sin(angle) * spd;
      d.size = 0.7 + Math.random() * 0.9;
      d.life = 0.45 + Math.random() * 0.35;
      d.maxLife = d.life;
      d.colorHex = colorHex;
      this.dropletInst.setColorAt(idx, _color.setHex(colorHex));
    }
    if (this.dropletInst.instanceColor) this.dropletInst.instanceColor.needsUpdate = true;
  }

  private spawnShockRing(x: number, z: number, maxScale: number, colorHex = 0xe52822): void {
    if (this.shockRings.length >= MAX_SHOCK_RINGS) {
      const oldest = this.shockRings.shift();
      if (oldest) {
        this.scene.remove(oldest.mesh);
        (oldest.mesh.material as THREE.Material).dispose();
      }
    }
    const mesh = new THREE.Mesh(
      this.assetCache.shockRingGeo,
      new THREE.MeshBasicMaterial({
        color: colorHex,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
      })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0.08, z);
    this.scene.add(mesh);
    this.shockRings.push({ mesh, age: 0, maxAge: 0.42, maxScale });
  }

  private emitComicCallout(worldX: number, worldY: number, worldZ: number, text: string, color = '#FFB800'): void {
    _vProj.set(worldX, worldY, worldZ).project(this.camera);
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const sx = (_vProj.x * 0.5 + 0.5) * w;
    const sy = (-_vProj.y * 0.5 + 0.5) * h;
    if (sx < 20 || sx > w - 20 || sy < 20 || sy > h - 20) return;

    this.callbacks.onCallout({
      id: this.idCounter++,
      text,
      color,
      screenX: sx,
      screenY: sy,
    });
  }

  private spawnPowerUp(type: PowerUpType): void {
    if (this.powerUps.length >= 3) return;
    const mesh = buildPowerUpMesh(type, this.assetCache);
    const rawX = (Math.random() - 0.5) * (ARENA_HALF_W * 1.45);
    const rawZ = -2 + Math.random() * (ARENA_HALF_D * 0.9);
    const { x, z } = this.resolveObstacles(rawX, rawZ, 0.9);
    mesh.position.set(x, 0, z);
    this.scene.add(mesh);
    this.powerUps.push({
      id: this.idCounter++,
      type,
      mesh,
      x,
      z,
      age: 0,
      maxAge: 18,
    });
  }

  private spawnEnemy(forced?: EnemyArchetype): void {
    let type: EnemyArchetype = forced ?? 'rookie';
    if (!forced) {
      const r = Math.random();
      if (this.wave >= 4 && r < 0.24) type = 'shield';
      else if (this.wave >= 2 && r < 0.56) type = 'runner';
      else type = 'rookie';
    }

    const rig = buildCharacterRig(type, this.textures, this.assetCache);
    // Spawn around the street archways away from player
    const edge = Math.floor(Math.random() * 3); // north, west, east
    let sx = 0;
    let sz = -ARENA_HALF_D + 1.5;
    if (edge === 1) {
      sx = -ARENA_HALF_W + 1.5;
      sz = (Math.random() - 0.5) * (ARENA_HALF_D * 1.4);
    } else if (edge === 2) {
      sx = ARENA_HALF_W - 1.5;
      sz = (Math.random() - 0.5) * (ARENA_HALF_D * 1.4);
    } else {
      sx = (Math.random() - 0.5) * (ARENA_HALF_W * 1.3);
      sz = -ARENA_HALF_D + 1.8;
    }

    const radius = type === 'boss' ? 1.4 : type === 'shield' ? 0.95 : 0.78;
    const safeSpawn = this.resolveObstacles(sx, sz, radius);
    sx = safeSpawn.x;
    sz = safeSpawn.z;
    rig.root.position.set(sx, 0, sz);
    this.scene.add(rig.root);

    const maxHp =
      type === 'boss'
        ? 12 + Math.min(48, Math.floor(this.wave * 1.1))
        : type === 'shield'
          ? 2
          : type === 'runner'
            ? 1
            : 2;
    const maxShieldHp =
      type === 'shield' ? (this.wave >= 40 ? 5 : this.wave >= 20 ? 4 : 3) : 0;
    const speed =
      type === 'runner' ? 6.1 : type === 'boss' ? 2.4 : type === 'shield' ? 2.75 : 3.55;
    const scoreValue = type === 'boss' ? 1200 : type === 'shield' ? 220 : type === 'runner' ? 140 : 100;

    this.enemies.push({
      id: this.idCounter++,
      archetype: type,
      rig,
      x: sx,
      z: sz,
      vx: 0,
      vz: 0,
      facing: 0,
      hp: maxHp,
      maxHp,
      shieldHp: maxShieldHp,
      maxShieldHp,
      speed: speed * (1 + Math.min(0.65, (this.wave - 1) * 0.016)),
      radius,
      fireTimer: type === 'boss' ? 1.8 : 1.5 + Math.random() * 1.8,
      hitFlash: 0,
      walkPhase: Math.random() * Math.PI * 2,
      scoreValue,
    });

    this.spawnShockRing(sx, sz, type === 'boss' ? 3.8 : 1.9, 0xffb800);
  }

  private launchTomato(
    owner: 'player' | 'enemy',
    kind: 'tomato' | 'mega' | 'mortar',
    sx: number,
    sy: number,
    sz: number,
    tx: number,
    tz: number,
    flightTime: number
  ): void {
    if (this.projectiles.length >= MAX_PROJECTILES) {
      const oldest = this.projectiles.shift();
      if (oldest) {
        this.scene.remove(oldest.mesh);
        disposeSubtree(oldest.mesh, this.assetCache);
        if (oldest.telegraph) this.scene.remove(oldest.telegraph);
      }
    }

    const isGolden = kind === 'mega';
    const radius = kind === 'mega' ? 0.56 : kind === 'mortar' ? 0.44 : 0.25;
    const mesh = buildTomatoMesh(radius, isGolden, this.assetCache);
    mesh.position.set(sx, sy, sz);
    this.scene.add(mesh);

    const t = Math.max(0.18, flightTime);
    const vx = (tx - sx) / t;
    const vz = (tz - sz) / t;
    const vy = (0.25 - sy + 0.5 * GRAVITY * t * t) / t;

    let telegraph: THREE.Mesh | undefined;
    if (kind === 'mortar') {
      telegraph = new THREE.Mesh(this.assetCache.mortarRingGeo, this.assetCache.mortarRingMat);
      telegraph.rotation.x = -Math.PI / 2;
      telegraph.position.set(tx, 0.07, tz);
      this.scene.add(telegraph);
    }

    this.projectiles.push({
      id: this.idCounter++,
      owner,
      kind,
      mesh,
      telegraph,
      x: sx,
      y: sy,
      z: sz,
      vx,
      vy,
      vz,
      radius,
      spinX: (Math.random() - 0.5) * 14,
      spinZ: (Math.random() - 0.5) * 14,
      bouncesLeft: kind === 'mega' ? 1 : 0,
      targetX: tx,
      targetZ: tz,
    });
  }

  private firePlayerTomato(): void {
    if (this.fireCd > 0 || this.phase !== 'PLAYING') return;
    this.fireCd = this.chiliTimer > 0 ? 0.14 : 0.2;
    this.throwAnimTimer = 0.16;

    const dx = this.aimX - this.px;
    const dz = this.aimZ - this.pz;
    const dist = Math.hypot(dx, dz);
    const clampedDist = Math.min(18, Math.max(2, dist));
    const baseAngle = Math.atan2(dx, dz);
    const spreadAngles = this.tripleTimer > 0 ? [-0.22, 0, 0.22] : [0];

    for (const offset of spreadAngles) {
      const a = baseAngle + offset;
      const tx = this.px + Math.sin(a) * clampedDist;
      const tz = this.pz + Math.cos(a) * clampedDist;
      // Snappy low-arc fastball so anyone standing between you and the reticle gets hit first!
      const flight = Math.min(0.56, Math.max(0.16, clampedDist / 32));
      this.launchTomato('player', 'tomato', this.px, 1.45, this.pz, tx, tz, flight);
    }

    this.audio.playThrow((Math.random() - 0.5) * 0.5);
  }

  private fireMegaBomb(): void {
    if (this.megaCharge < 100 || this.phase !== 'PLAYING') return;
    this.megaCharge = 0;
    this.throwAnimTimer = 0.28;
    const dx = this.aimX - this.px;
    const dz = this.aimZ - this.pz;
    const dist = Math.min(15, Math.max(2.5, Math.hypot(dx, dz)));
    const a = Math.atan2(dx, dz);
    const tx = this.px + Math.sin(a) * dist;
    const tz = this.pz + Math.cos(a) * dist;

    this.launchTomato('player', 'mega', this.px, 1.9, this.pz, tx, tz, 0.56);
    this.audio.playThrow(-0.6);
    this.emitComicCallout(this.px, 2.5, this.pz, 'MEGA!', '#FFB800');
    this.emitHud(true);
  }

  private triggerDash(): void {
    if (this.dashCdTimer > 0 || this.phase !== 'PLAYING') return;
    this.dashTimer = DASH_DURATION;
    this.dashCdTimer = this.chiliTimer > 0 ? DASH_COOLDOWN * 0.6 : DASH_COOLDOWN;
    this.invulnTimer = Math.max(this.invulnTimer, DASH_DURATION + 0.12);

    let mx = 0;
    let mz = 0;
    if (this.keys.has('KeyW') || this.keys.has('w') || this.keys.has('ArrowUp')) mz -= 1;
    if (this.keys.has('KeyS') || this.keys.has('s') || this.keys.has('ArrowDown')) mz += 1;
    if (this.keys.has('KeyA') || this.keys.has('a') || this.keys.has('ArrowLeft')) mx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('d') || this.keys.has('ArrowRight')) mx += 1;

    if (mx !== 0 || mz !== 0) {
      const len = Math.hypot(mx, mz);
      this.dashDirX = mx / len;
      this.dashDirZ = mz / len;
    } else {
      this.dashDirX = Math.sin(this.pFacing);
      this.dashDirZ = Math.cos(this.pFacing);
    }

    this.audio.playDash();
    this.spawnDroplets(this.px, 0.35, this.pz, 10, this.chiliTimer > 0 ? 0xff8800 : 0xe52822, 6);
  }

  private resolveObstacles(x: number, z: number, radius: number): { x: number; z: number } {
    const maxX = Math.max(0.5, ARENA_HALF_W - radius);
    const maxZ = Math.max(0.5, ARENA_HALF_D - radius);
    let ox = Number.isFinite(x) ? THREE.MathUtils.clamp(x, -maxX, maxX) : 0;
    let oz = Number.isFinite(z) ? THREE.MathUtils.clamp(z, -maxZ, maxZ) : 0;

    for (let iter = 0; iter < 2; iter++) {
      for (const obs of this.obstacles) {
        let dx = ox - obs.x;
        let dz = oz - obs.z;
        const minD = obs.radius + radius;
        let d = Math.hypot(dx, dz);
        if (d < minD) {
          if (d <= 0.001) {
            // Escape straight toward arena center if dead-center on an obstacle
            dx = -obs.x;
            dz = -obs.z;
            d = Math.hypot(dx, dz) || 1;
          }
          ox = obs.x + (dx / d) * minD;
          oz = obs.z + (dz / d) * minD;
        }
      }
      ox = THREE.MathUtils.clamp(ox, -maxX, maxX);
      oz = THREE.MathUtils.clamp(oz, -maxZ, maxZ);
    }

    return { x: ox, z: oz };
  }

  private registerComboHit(basePoints: number, worldX: number, worldZ: number, label?: string): void {
    this.combo += 1;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    this.comboTimer = COMBO_WINDOW;
    this.splats += 1;

    const mult = Math.min(12, 1 + Math.floor((this.combo - 1) / 2));
    const gained = basePoints * mult;
    this.score += gained;
    this.megaCharge = Math.min(100, this.megaCharge + 10);

    const text =
      label ??
      (this.combo >= 8
        ? `FIESTA ×${mult}!`
        : this.combo >= 5
          ? `JUICY ×${mult}!`
          : this.combo >= 3
            ? `SPLAT ×${mult}`
            : `+${gained}`);
    this.emitComicCallout(worldX, 2.3, worldZ, text, this.combo >= 5 ? '#FFB800' : '#FFF8EC');
  }

  private breakEnemyShield(enemy: EnemyEntity): void {
    enemy.shieldHp = 0;
    enemy.archetype = 'rookie';
    enemy.radius = 0.78;
    enemy.speed = Math.max(enemy.speed, 3.6);
    if (enemy.rig.shield) {
      enemy.rig.shield.visible = false;
    }
    this.audio.playShieldClang();
    this.spawnShockRing(enemy.x, enemy.z, 2.4, 0xffb800);
    this.spawnDroplets(enemy.x, 1.15, enemy.z, 14, 0xffb800, 9);
    this.emitComicCallout(enemy.x, 2.7, enemy.z, 'SHIELD BROKE!', '#FFB800');
    this.megaCharge = Math.min(100, this.megaCharge + 8);
    this.shakeIntensity = Math.max(this.shakeIntensity, 0.22);
  }

  private damageEnemy(enemy: EnemyEntity, dmg: number, fromX: number, fromZ: number, isMega = false): boolean {
    // Mega bombs shatter any remaining shield right away
    if (isMega && enemy.archetype === 'shield' && enemy.shieldHp > 0) {
      this.breakEnemyShield(enemy);
    } else if (!isMega && enemy.archetype === 'shield' && enemy.shieldHp > 0) {
      const hitDirX = fromX - enemy.x;
      const hitDirZ = fromZ - enemy.z;
      const frontDot =
        (hitDirX * Math.sin(enemy.facing) + hitDirZ * Math.cos(enemy.facing)) /
        (Math.hypot(hitDirX, hitDirZ) || 1);
      if (frontDot > 0.4) {
        enemy.shieldHp -= dmg;
        enemy.hitFlash = 0.2;
        if (enemy.shieldHp <= 0) {
          this.breakEnemyShield(enemy);
          return false;
        }
        // Visibly dent & swap shared shield material stage as its durability drops
        if (enemy.rig.shield) {
          const ratio = enemy.shieldHp / Math.max(1, enemy.maxShieldHp);
          enemy.rig.shield.scale.setScalar(0.84 + 0.16 * ratio);
          enemy.rig.shield.rotation.z = (1 - ratio) * 0.26 * (enemy.shieldHp % 2 === 0 ? 1 : -1);
          enemy.rig.shield.material =
            ratio <= 0.35
              ? this.assetCache.shieldLowMat
              : ratio <= 0.7
                ? this.assetCache.shieldMidMat
                : this.assetCache.shieldFullMat;
        }
        this.megaCharge = Math.min(100, this.megaCharge + 4);
        this.audio.playShieldClang();
        const sd = Math.hypot(enemy.x - fromX, enemy.z - fromZ) || 1;
        enemy.vx += ((enemy.x - fromX) / sd) * 2.8;
        enemy.vz += ((enemy.z - fromZ) / sd) * 2.8;
        this.emitComicCallout(
          enemy.x,
          2.5,
          enemy.z,
          `CRACK! ${enemy.shieldHp}/${enemy.maxShieldHp}`,
          '#FFB800'
        );
        this.spawnDroplets(enemy.x, 1.1, enemy.z, 7, 0xffb800, 7);
        return false;
      }
    }

    enemy.hp -= dmg;
    enemy.hitFlash = 0.22;
    const kd = Math.hypot(enemy.x - fromX, enemy.z - fromZ) || 1;
    const knock = (isMega ? 10.5 : 4.8) * (enemy.archetype === 'boss' ? 0.35 : 1);
    enemy.vx += ((enemy.x - fromX) / kd) * knock;
    enemy.vz += ((enemy.z - fromZ) / kd) * knock;
    this.spawnDroplets(enemy.x, 1.2, enemy.z, isMega ? 18 : 10, 0xe52822, isMega ? 11 : 7);
    this.addFloorSplat(enemy.x, enemy.z, isMega ? 3.2 : 1.7, isMega ? 0xd91f1a : 0xe52822);

    if (enemy.hp <= 0) {
      this.scene.remove(enemy.rig.root);
      disposeSubtree(enemy.rig.root, this.assetCache);
      this.registerComboHit(
        enemy.scoreValue,
        enemy.x,
        enemy.z,
        enemy.archetype === 'boss' ? 'BOSS KO!' : undefined
      );
      this.audio.playSplat(this.combo, enemy.archetype === 'boss' || isMega);
      this.spawnShockRing(enemy.x, enemy.z, enemy.archetype === 'boss' ? 6.2 : 2.6, 0xe52822);
      if (enemy.archetype === 'boss') {
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.85);
        this.hitstopTimer = 0.08;
        this.spawnPowerUp('golden');
        this.spawnPowerUp('towel');
        this.addFloorSplat(enemy.x, enemy.z, 4.8, 0xb91c1c);
      } else {
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.16);
      }
      return true;
    }

    if (!isMega) {
      this.megaCharge = Math.min(100, this.megaCharge + 6);
    }
    this.audio.playSplat(Math.max(1, this.combo), false);
    this.emitComicCallout(enemy.x, 2.2, enemy.z, 'SPLAT!', '#FFF8EC');
    return false;
  }

  private detonateMega(x: number, z: number): void {
    this.audio.playMegaExplosion();
    this.shakeIntensity = Math.max(this.shakeIntensity, 0.9);
    this.hitstopTimer = 0.06;
    this.spawnShockRing(x, z, 7.6, 0xffb800);
    this.spawnShockRing(x, z, 5.4, 0xe52822);
    this.spawnDroplets(x, 0.8, z, 36, 0xe52822, 13);
    this.spawnDroplets(x, 1.0, z, 14, 0xffb800, 10);
    this.addFloorSplat(x, z, 5.2, 0xc91b16);

    const blastR = 5.8;
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (Math.hypot(e.x - x, e.z - z) <= blastR + e.radius) {
        const died = this.damageEnemy(e, 5, x, z, true);
        if (died) this.enemies.splice(i, 1);
      }
    }

    this.emitComicCallout(x, 2.8, z, 'MEGA SPLASH!', '#FFB800');
  }

  private damagePlayer(x: number, z: number): void {
    if (this.invulnTimer > 0 || this.phase !== 'PLAYING') return;
    this.hp -= 1;
    this.invulnTimer = 1.25;
    this.combo = 0;
    this.comboTimer = 0;
    this.shakeIntensity = Math.max(this.shakeIntensity, 0.65);
    this.audio.playPlayerHit();
    this.spawnDroplets(this.px, 1.1, this.pz, 14, 0xe52822, 8);
    this.addFloorSplat(x, z, 1.9, 0xb91c1c);
    this.emitComicCallout(this.px, 2.5, this.pz, 'OUCH!', '#E52822');

    if (this.hp <= 0) {
      this.phase = 'GAME_OVER';
      this.leftMouseDown = false;
      this.rightMouseDown = false;
      this.aimReticle.visible = false;
      this.audio.playGameOver();
      this.callbacks.onGameOver(
        this.score,
        this.wave,
        this.bestCombo,
        this.splats,
        this.getMessPct(),
        false
      );
    }
    this.emitHud(true);
  }

  private animateRig(rig: CharacterRig, walking: boolean, phase: number, hitFlash: number, isDashing = false): void {
    const bob = walking ? Math.abs(Math.sin(phase)) * 0.18 : 0;
    const swing = walking ? Math.sin(phase) * 0.65 : 0;
    rig.body.position.y = bob;
    rig.leftLeg.rotation.x = swing;
    rig.rightLeg.rotation.x = -swing;
    rig.leftArm.rotation.x = -swing * 0.7;
    rig.rightArm.rotation.x = swing * 0.7;

    if (isDashing) {
      rig.body.rotation.x = 0.42;
    } else if (hitFlash > 0) {
      const sq = 1 + Math.sin(hitFlash * 28) * 0.18;
      rig.body.scale.set(rig.baseScale * sq, rig.baseScale / sq, rig.baseScale * sq);
      rig.body.rotation.x = -0.18;
    } else {
      rig.body.scale.setScalar(rig.baseScale);
      rig.body.rotation.x = 0;
    }
  }

  private step(dt: number): void {
    this.elapsed += dt;

    // Gentle breeze on festive overhead bunting
    this.plaza.buntingLines.forEach((line, i) => {
      line.rotation.x = Math.sin(this.elapsed * 2.2 + i * 1.1) * 0.08;
    });

    // Tomato truck bounce after honking
    if (this.truckBounce > 0) {
      this.truckBounce = Math.max(0, this.truckBounce - dt * 2.4);
      this.plaza.truckGroup.position.y = Math.abs(Math.sin(this.truckBounce * Math.PI * 3)) * 0.45 * this.truckBounce;
    } else {
      this.plaza.truckGroup.position.y = Math.sin(this.elapsed * 5) * 0.025;
    }

    this.stepDroplets(dt);
    this.stepSplats(dt);
    this.stepShockRings(dt);

    if (this.phase === 'TITLE_MENU') {
      this.stepTitleDemo(dt);
      return;
    }

    if (this.phase === 'INTRO') {
      this.stepIntro(dt);
      return;
    }

    if (this.phase !== 'PLAYING') {
      this.stepCamera(dt);
      return;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      return;
    }

    this.stepPlayer(dt);
    this.stepEnemies(dt);
    this.stepProjectiles(dt);
    this.stepPowerUps(dt);
    this.stepWaves(dt);
    this.stepCamera(dt);

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 0;
      }
    }

    this.emitHud(false);
  }

  private stepTitleDemo(dt: number): void {
    // Live sunlit carnival backdrop with random arcing tomatoes & splats!
    this.demoThrowTimer -= dt;
    if (this.demoThrowTimer <= 0) {
      this.demoThrowTimer = 0.55 + Math.random() * 0.4;
      const tx = (Math.random() - 0.5) * 22;
      const tz = (Math.random() - 0.5) * 16;
      this.launchTomato('player', Math.random() < 0.14 ? 'mega' : 'tomato', 0, 3.8, -ARENA_HALF_D - 2.2, tx, tz, 0.9);
    }

    this.stepProjectiles(dt, true);

    // Smooth cinematic orbit framing the enlarged sunlit plaza & truck
    const orbitAngle = Math.sin(this.elapsed * 0.22) * 0.45;
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, Math.sin(orbitAngle) * 28, 2.5, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, 16.5, 2.5, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, 25 + Math.cos(orbitAngle) * 3.5, 2.5, dt);
    this.camera.lookAt(0, 1.2, -2);
    this.playerRig.root.visible = false;
  }

  private stepIntro(dt: number): void {
    this.introTimer += dt;
    const t = this.introTimer;

    // 1. Hero leap drop onto the center cobblestones (0.0 -> 0.55s)
    if (t < 0.55) {
      const p = t / 0.55;
      const y = (1 - p * p) * 6.0;
      this.playerRig.root.position.set(this.px, y, this.pz);
      this.playerRig.body.scale.set(0.92, 1.12, 0.92);
      this.playerRig.leftArm.rotation.x = -2.2;
      this.playerRig.rightArm.rotation.x = -2.2;
      this.playerRig.root.rotation.y = 0;
    } else {
      if (!this.introLanded) {
        this.introLanded = true;
        this.audio.playSplat(1, false);
        this.spawnShockRing(this.px, this.pz, 2.6, 0xffb800);
        this.spawnDroplets(this.px, 0.25, this.pz, 10, 0xe52822, 6);
        this.shakeIntensity = 0.28;
      }

      // 2. Squash-and-stretch landing bounce + fighting stance arm pumps (0.55 -> 1.95s)
      const sinceLand = t - 0.55;
      const squashDecay = Math.exp(-sinceLand * 9);
      const bounce = Math.abs(Math.sin(sinceLand * 10.5)) * 0.28;
      const sx = 1 + squashDecay * 0.26;
      const sy = 1 - squashDecay * 0.22;
      this.playerRig.root.position.set(this.px, 0, this.pz);
      this.playerRig.body.position.y = bounce;
      this.playerRig.body.scale.set(sx, sy, sx);

      // Alternating hype boxer/thrower fist pumps
      this.playerRig.leftArm.rotation.x = -1.6 + Math.sin(sinceLand * 15) * 0.55;
      this.playerRig.rightArm.rotation.x = -1.6 - Math.sin(sinceLand * 15) * 0.55;
      this.playerRig.leftLeg.rotation.x = Math.sin(sinceLand * 10.5) * 0.22;
      this.playerRig.rightLeg.rotation.x = -Math.sin(sinceLand * 10.5) * 0.22;
      this.playerRig.head.rotation.z = Math.sin(sinceLand * 8) * 0.1;

      // Spin around smoothly toward the tomato truck in final beat
      if (t > 1.85) {
        const turnT = Math.min(1, (t - 1.85) / 0.55);
        this.playerRig.root.rotation.y = THREE.MathUtils.lerp(0, Math.PI, turnT);
      } else {
        this.playerRig.root.rotation.y = Math.sin(sinceLand * 4) * 0.18;
      }
    }

    // Countdown cues with audio chimes
    if (t >= 0.45 && this.introBeat === 0) {
      this.introBeat = 1;
      this.introLabel = '3';
      this.audio.playThrow(-0.3);
      this.emitHud(true);
    } else if (t >= 1.0 && this.introBeat === 1) {
      this.introBeat = 2;
      this.introLabel = '2';
      this.audio.playThrow(0.0);
      this.emitHud(true);
    } else if (t >= 1.55 && this.introBeat === 2) {
      this.introBeat = 3;
      this.introLabel = '1';
      this.audio.playThrow(0.35);
      this.emitHud(true);
    } else if (t >= 2.05 && this.introBeat === 3) {
      this.introBeat = 4;
      this.introLabel = '¡TOMATINA!';
      this.audio.playPowerUp();
      this.spawnShockRing(this.px, this.pz, 3.8, 0xe52822);
      this.emitHud(true);
    }

    // Dynamic camera sweep: low front-3/4 close-up -> steady elevated battle view
    const camT = Math.min(1, t / INTRO_DURATION);
    const ease = camT < 0.5 ? 2 * camT * camT : 1 - Math.pow(-2 * camT + 2, 2) / 2;
    const closeX = 4.2;
    const closeY = 3.2;
    const closeZ = this.pz + 6.4;
    const arenaX = this.px * 0.88;
    const arenaY = 23.0;
    const arenaZ = this.pz * 0.9 + 14.8;

    this.camera.position.x = THREE.MathUtils.lerp(closeX, arenaX, ease);
    this.camera.position.y = THREE.MathUtils.lerp(closeY, arenaY, ease);
    this.camera.position.z = THREE.MathUtils.lerp(closeZ, arenaZ, ease);
    this.camLookX = THREE.MathUtils.lerp(this.px, this.px * 0.88, ease);
    this.camLookY = THREE.MathUtils.lerp(1.4, 0.35, ease);
    this.camLookZ = THREE.MathUtils.lerp(this.pz, this.pz * 0.9 - 0.6, ease);
    this.camera.lookAt(this.camLookX, this.camLookY, this.camLookZ);

    if (t >= INTRO_DURATION) {
      this.phase = 'PLAYING';
      this.introLabel = '';
      this.pFacing = Math.PI;
      this.playerRig.body.scale.setScalar(1);
      this.playerRig.body.position.y = 0;
      this.playerRig.head.rotation.z = 0;
      this.aimReticle.visible = true;
      this.beginWave(1);
      this.emitHud(true);
    }
  }

  private stepPlayer(dt: number): void {
    this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    this.dashCdTimer = Math.max(0, this.dashCdTimer - dt);
    this.fireCd = Math.max(0, this.fireCd - dt);
    this.tripleTimer = Math.max(0, this.tripleTimer - dt);
    this.chiliTimer = Math.max(0, this.chiliTimer - dt);
    this.throwAnimTimer = Math.max(0, this.throwAnimTimer - dt);
    if (this.megaCharge < 100) {
      this.megaCharge = Math.min(100, this.megaCharge + 4.5 * dt);
    }

    // Update 3D aim point from cursor raycast
    _ndc.set(this.pointerNdcX, this.pointerNdcY);
    _raycaster.setFromCamera(_ndc, this.camera);
    if (_raycaster.ray.intersectPlane(_groundPlane, _vB)) {
      this.aimX = THREE.MathUtils.clamp(_vB.x, -ARENA_HALF_W, ARENA_HALF_W);
      this.aimZ = THREE.MathUtils.clamp(_vB.z, -ARENA_HALF_D, ARENA_HALF_D);
      this.aimReticle.position.set(this.aimX, 0.06, this.aimZ);
      this.aimReticle.rotation.y += dt * 2.2;
    }

    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      const dashSpd = this.chiliTimer > 0 ? 25 : 21;
      this.pvx = this.dashDirX * dashSpd;
      this.pvz = this.dashDirZ * dashSpd;
      if (Math.random() < 0.7) {
        this.addFloorSplat(this.px, this.pz, 1.2, this.chiliTimer > 0 ? 0xff6b00 : 0xe52822);
      }
    } else {
      let mx = 0;
      let mz = 0;
      if (this.keys.has('KeyW') || this.keys.has('w') || this.keys.has('ArrowUp')) mz -= 1;
      if (this.keys.has('KeyS') || this.keys.has('s') || this.keys.has('ArrowDown')) mz += 1;
      if (this.keys.has('KeyA') || this.keys.has('a') || this.keys.has('ArrowLeft')) mx -= 1;
      if (this.keys.has('KeyD') || this.keys.has('d') || this.keys.has('ArrowRight')) mx += 1;

      const moveSpeed = this.chiliTimer > 0 ? 11.4 : 8.9;
      if (mx !== 0 || mz !== 0) {
        const len = Math.hypot(mx, mz);
        this.pvx = THREE.MathUtils.damp(this.pvx, (mx / len) * moveSpeed, 20, dt);
        this.pvz = THREE.MathUtils.damp(this.pvz, (mz / len) * moveSpeed, 20, dt);
      } else {
        this.pvx = THREE.MathUtils.damp(this.pvx, 0, 16, dt);
        this.pvz = THREE.MathUtils.damp(this.pvz, 0, 16, dt);
      }
    }

    const nextX = this.px + this.pvx * dt;
    const nextZ = this.pz + this.pvz * dt;
    const resolved = this.resolveObstacles(nextX, nextZ, 0.76);
    if (Math.abs(resolved.x - nextX) > 0.001 && Math.sign(this.pvx) === Math.sign(nextX - resolved.x)) {
      this.pvx = 0;
    }
    if (Math.abs(resolved.z - nextZ) > 0.001 && Math.sign(this.pvz) === Math.sign(nextZ - resolved.z)) {
      this.pvz = 0;
    }
    this.px = resolved.x;
    this.pz = resolved.z;

    const targetFace = Math.atan2(this.aimX - this.px, this.aimZ - this.pz);
    this.pFacing = targetFace;

    const speed = Math.hypot(this.pvx, this.pvz);
    if (speed > 0.6) {
      this.pWalkPhase += dt * (speed * 1.45);
    }

    this.playerRig.root.position.set(this.px, 0, this.pz);
    this.playerRig.root.rotation.y = this.pFacing;
    this.animateRig(this.playerRig, speed > 0.8, this.pWalkPhase, 0, this.dashTimer > 0);
    if (this.throwAnimTimer > 0) {
      this.playerRig.rightArm.rotation.x = -1.65;
    }

    // Subtle invulnerability blink on hit
    this.playerRig.body.visible = this.invulnTimer > 0 && this.dashTimer <= 0 ? Math.floor(this.elapsed * 18) % 2 === 0 : true;

    if (this.playerRig.dashRing) {
      const ready = this.dashCdTimer <= 0;
      const mat = this.playerRig.dashRing.material as THREE.MeshBasicMaterial;
      mat.opacity = ready ? 0.62 : 0.16;
      mat.color.setHex(this.chiliTimer > 0 ? 0xff4500 : 0xffb800);
    }

    if (this.leftMouseDown) {
      this.firePlayerTomato();
    }
    if (this.rightMouseDown && this.megaCharge >= 100) {
      this.fireMegaBomb();
    }
  }

  private stepEnemies(dt: number): void {
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      e.hitFlash = Math.max(0, e.hitFlash - dt);
      e.fireTimer -= dt;

      const dx = this.px - e.x;
      const dz = this.pz - e.z;
      const dist = Math.hypot(dx, dz) || 1;
      e.facing = Math.atan2(dx, dz);

      // Distinct archetype movement logic
      const desiredRange = e.archetype === 'runner' ? 3.2 : e.archetype === 'boss' ? 8.5 : 6.8;
      let moveX = 0;
      let moveZ = 0;
      if (dist > desiredRange + 0.8) {
        moveX = dx / dist;
        moveZ = dz / dist;
      } else if (dist < desiredRange - 1.5 && e.archetype !== 'runner') {
        moveX = -dx / dist;
        moveZ = -dz / dist;
      } else {
        // Playful strafing around player
        const dir = e.id % 2 === 0 ? 1 : -1;
        moveX = (-dz / dist) * dir * 0.85;
        moveZ = (dx / dist) * dir * 0.85;
      }

      // Soft separation between enemies so squads never clump into one blob
      for (let j = 0; j < this.enemies.length; j++) {
        if (i === j) continue;
        const other = this.enemies[j];
        const sx = e.x - other.x;
        const sz = e.z - other.z;
        const sd = Math.hypot(sx, sz);
        const minSep = e.radius + other.radius + 0.3;
        if (sd > 0.01 && sd < minSep) {
          moveX += (sx / sd) * 1.4;
          moveZ += (sz / sd) * 1.4;
        }
      }

      const mLen = Math.hypot(moveX, moveZ) || 1;
      e.vx = THREE.MathUtils.damp(e.vx, (moveX / mLen) * e.speed, 6, dt);
      e.vz = THREE.MathUtils.damp(e.vz, (moveZ / mLen) * e.speed, 6, dt);

      const pos = this.resolveObstacles(e.x + e.vx * dt, e.z + e.vz * dt, e.radius);
      e.x = pos.x;
      e.z = pos.z;

      const spd = Math.hypot(e.vx, e.vz);
      e.walkPhase += dt * spd * 1.55;
      e.rig.root.position.set(e.x, 0, e.z);
      e.rig.root.rotation.y = e.facing;
      this.animateRig(e.rig, spd > 0.5, e.walkPhase, e.hitFlash);

      // Runner bumps hurt player if super close
      if (dist < e.radius + 0.65 && e.archetype === 'runner') {
        this.damagePlayer(e.x, e.z);
      }

      // Throwing attacks
      if (e.fireTimer <= 0) {
        if (e.archetype === 'boss') {
          // Boss launches 3 telegraphed ground mortar rings!
          e.fireTimer = 2.6;
          for (let m = 0; m < 3; m++) {
            const spreadX = (Math.random() - 0.5) * 4.5;
            const spreadZ = (Math.random() - 0.5) * 4.5;
            const tx = THREE.MathUtils.clamp(this.px + spreadX, -ARENA_HALF_W + 2, ARENA_HALF_W - 2);
            const tz = THREE.MathUtils.clamp(this.pz + spreadZ, -ARENA_HALF_D + 2, ARENA_HALF_D - 2);
            this.launchTomato('enemy', 'mortar', e.x, 3.2, e.z, tx, tz, 1.15 + m * 0.14);
          }
          this.audio.playThrow(-0.8);
        } else {
          e.fireTimer = e.archetype === 'runner' ? 2.4 : 2.1 + Math.random() * 1.2;
          const lead = Math.random() < 0.45 ? 0.35 : 0;
          const tx = this.px + this.pvx * lead + (Math.random() - 0.5) * 1.6;
          const tz = this.pz + this.pvz * lead + (Math.random() - 0.5) * 1.6;
          const fTime = Math.min(0.95, Math.max(0.45, dist / 15));
          this.launchTomato('enemy', 'tomato', e.x, 1.45, e.z, tx, tz, fTime);
        }
      }
    }
  }

  /**
   * Swept 2D segment-vs-circle intersection with height check.
   * Returns earliest hit fraction t in [0, 1], or -1 if no hit.
   */
  private sweepCylinderHit(
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    cx: number,
    cz: number,
    radius: number,
    height: number
  ): number {
    const dx = x1 - x0;
    const dz = z1 - z0;
    const fx = x0 - cx;
    const fz = z0 - cz;
    const r2 = radius * radius;
    const c = fx * fx + fz * fz - r2;

    if (c <= 0) {
      return y0 <= height || y1 <= height ? 0 : -1;
    }

    const a = dx * dx + dz * dz;
    if (a < 1e-6) return -1;

    const b = 2 * (fx * dx + fz * dz);
    const disc = b * b - 4 * a * c;
    if (disc < 0) return -1;

    const t = (-b - Math.sqrt(disc)) / (2 * a);
    if (t < 0 || t > 1) return -1;

    const hy = y0 + (y1 - y0) * t;
    return hy <= height ? t : -1;
  }

  private stepProjectiles(dt: number, isDemo = false): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      const prevX = p.x;
      const prevY = p.y;
      const prevZ = p.z;
      p.vy -= GRAVITY * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      if (!Number.isFinite(p.x) || !Number.isFinite(p.y) || !Number.isFinite(p.z)) {
        this.scene.remove(p.mesh);
        disposeSubtree(p.mesh, this.assetCache);
        if (p.telegraph) this.scene.remove(p.telegraph);
        this.projectiles.splice(i, 1);
        continue;
      }

      if (p.telegraph) {
        const pulse = 0.85 + Math.sin(this.elapsed * 16) * 0.15;
        p.telegraph.scale.setScalar(pulse);
      }

      let removed = false;

      if (!isDemo) {
        // Find the EARLIEST swept impact along (prev -> current) so anyone standing
        // between shooter and target circle always gets hit first!
        let bestT = 2;
        let hitKind: 'none' | 'obstacle' | 'enemy' | 'player' = 'none';
        let hitEnemyIdx = -1;

        for (const obs of this.obstacles) {
          const t = this.sweepCylinderHit(
            prevX,
            prevY,
            prevZ,
            p.x,
            p.y,
            p.z,
            obs.x,
            obs.z,
            obs.radius + p.radius,
            obs.height
          );
          if (t >= 0 && t < bestT) {
            bestT = t;
            hitKind = 'obstacle';
          }
        }

        if (p.owner === 'player') {
          for (let ei = 0; ei < this.enemies.length; ei++) {
            const e = this.enemies[ei];
            const hitY = e.archetype === 'boss' ? 3.5 : 2.35;
            const t = this.sweepCylinderHit(
              prevX,
              prevY,
              prevZ,
              p.x,
              p.y,
              p.z,
              e.x,
              e.z,
              e.radius + p.radius + 0.25,
              hitY
            );
            if (t >= 0 && t < bestT) {
              bestT = t;
              hitKind = 'enemy';
              hitEnemyIdx = ei;
            }
          }
        } else if (p.owner === 'enemy' && p.kind !== 'mortar') {
          const t = this.sweepCylinderHit(
            prevX,
            prevY,
            prevZ,
            p.x,
            p.y,
            p.z,
            this.px,
            this.pz,
            0.72 + p.radius,
            1.95
          );
          if (t >= 0 && t < bestT) {
            bestT = t;
            hitKind = 'player';
          }
        }

        if (hitKind !== 'none') {
          const hx = prevX + (p.x - prevX) * bestT;
          const hy = prevY + (p.y - prevY) * bestT;
          const hz = prevZ + (p.z - prevZ) * bestT;

          if (hitKind === 'obstacle') {
            if (p.kind === 'mega') {
              this.detonateMega(hx, hz);
            } else {
              this.spawnDroplets(hx, hy, hz, 7, 0xe52822, 6);
              this.addFloorSplat(hx, hz, 1.3);
            }
          } else if (hitKind === 'enemy' && hitEnemyIdx >= 0) {
            const e = this.enemies[hitEnemyIdx];
            if (p.kind === 'mega') {
              this.detonateMega(hx, hz);
            } else {
              const died = this.damageEnemy(e, 1, prevX, prevZ, false);
              if (died) this.enemies.splice(hitEnemyIdx, 1);
            }
          } else if (hitKind === 'player') {
            this.damagePlayer(hx, hz);
          }
          removed = true;
        }
      }

      p.mesh.position.set(p.x, p.y, p.z);
      p.mesh.rotation.x += p.spinX * dt;
      p.mesh.rotation.z += p.spinZ * dt;

      // Ground impact
      if (!removed && p.y <= p.radius) {
        if (p.kind === 'mega') {
          if (p.bouncesLeft > 0) {
            p.bouncesLeft -= 1;
            p.y = p.radius;
            p.vy = 8.2;
            p.vx *= 0.4;
            p.vz *= 0.4;
            this.addFloorSplat(p.x, p.z, 2.2, 0xffb800);
            this.spawnDroplets(p.x, 0.3, p.z, 10, 0xffb800, 7);
          } else {
            if (isDemo) {
              this.spawnDroplets(p.x, 0.5, p.z, 22, 0xe52822, 11);
              this.addFloorSplat(p.x, p.z, 4.2, 0xdc2626);
              this.spawnShockRing(p.x, p.z, 5.2, 0xffb800);
            } else {
              this.detonateMega(p.x, p.z);
            }
            removed = true;
          }
        } else if (p.kind === 'mortar') {
          this.spawnShockRing(p.x, p.z, 2.8, 0xe52822);
          this.spawnDroplets(p.x, 0.4, p.z, 14, 0xe52822, 9);
          this.addFloorSplat(p.x, p.z, 2.8, 0xb91c1c);
          this.audio.playSplat(1, true);
          if (!isDemo && Math.hypot(this.px - p.x, this.pz - p.z) <= 2.35) {
            this.damagePlayer(p.x, p.z);
          }
          removed = true;
        } else {
          this.spawnDroplets(p.x, 0.2, p.z, isDemo ? 7 : 6, 0xe52822, 5.5);
          this.addFloorSplat(p.x, p.z, isDemo ? 1.85 : 1.35, 0xe52822);
          if (!isDemo && p.owner === 'player') {
            // Generous tiny splash radius makes arcade aiming feel ultra-juicy
            for (let ei = this.enemies.length - 1; ei >= 0; ei--) {
              const e = this.enemies[ei];
              if (Math.hypot(p.x - e.x, p.z - e.z) <= e.radius + 1.05) {
                const died = this.damageEnemy(e, 1, prevX, prevZ, false);
                if (died) this.enemies.splice(ei, 1);
                break;
              }
            }
          }
          removed = true;
        }
      }

      if (removed) {
        this.scene.remove(p.mesh);
        disposeSubtree(p.mesh, this.assetCache);
        if (p.telegraph) this.scene.remove(p.telegraph);
        this.projectiles.splice(i, 1);
      }
    }
  }

  private stepPowerUps(dt: number): void {
    this.truckDropTimer -= dt;
    if (this.truckDropTimer <= 0) {
      this.truckDropTimer = 11 + Math.random() * 4;
      this.spawnPowerUp(this.pickRandomPowerUp());
      this.truckBounce = 0.65;
    }

    for (let i = this.powerUps.length - 1; i >= 0; i--) {
      const pu = this.powerUps[i];
      pu.age += dt;
      pu.mesh.rotation.y += dt * 1.9;
      pu.mesh.position.y = Math.sin(this.elapsed * 3.5 + pu.id) * 0.14;

      if (Math.hypot(this.px - pu.x, this.pz - pu.z) <= 1.35) {
        this.audio.playPowerUp();
        if (pu.type === 'triple') {
          this.tripleTimer = 9;
          this.emitComicCallout(pu.x, 2.3, pu.z, 'TRIPLE SLING!', '#2563EB');
        } else if (pu.type === 'golden') {
          this.megaCharge = 100;
          this.score += 300;
          this.emitComicCallout(pu.x, 2.3, pu.z, 'MEGA READY!', '#FFB800');
        } else if (pu.type === 'chili') {
          this.chiliTimer = 7;
          this.emitComicCallout(pu.x, 2.3, pu.z, 'CHILI BOOST!', '#FF4500');
        } else {
          this.hp = Math.min(this.maxHp, this.hp + 1);
          this.emitComicCallout(pu.x, 2.3, pu.z, '+1 HEART!', '#10B981');
        }
        this.spawnShockRing(pu.x, pu.z, 2.4, 0xffb800);
        this.scene.remove(pu.mesh);
        disposeSubtree(pu.mesh, this.assetCache);
        this.powerUps.splice(i, 1);
        this.emitHud(true);
        continue;
      }

      if (pu.age >= pu.maxAge) {
        this.scene.remove(pu.mesh);
        disposeSubtree(pu.mesh, this.assetCache);
        this.powerUps.splice(i, 1);
      }
    }
  }

  private stepWaves(dt: number): void {
    const maxConcurrent = Math.min(12, 7 + Math.floor(this.wave / 8));
    if (this.pendingSpawns > 0) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0 && this.enemies.length < maxConcurrent) {
        this.spawnEnemy();
        this.pendingSpawns -= 1;
        this.spawnTimer = Math.max(0.55, 1.75 - this.wave * 0.03);
      }
    } else if (this.enemies.length === 0) {
      this.wavePauseTimer += dt;
      if (this.wavePauseTimer >= 1.45) {
        this.wavePauseTimer = 0;
        this.score += 250 * this.wave;
        if (this.wave >= TOTAL_WAVES) {
          this.phase = 'GAME_OVER';
          this.leftMouseDown = false;
          this.rightMouseDown = false;
          this.aimReticle.visible = false;
          this.audio.playPowerUp();
          this.spawnShockRing(this.px, this.pz, 8.5, 0xffb800);
          this.spawnDroplets(this.px, 1.4, this.pz, 36, 0xffb800, 12);
          this.callbacks.onGameOver(
            this.score,
            TOTAL_WAVES,
            this.bestCombo,
            this.splats,
            this.getMessPct(),
            true
          );
          this.emitHud(true);
          return;
        }
        this.beginWave(this.wave + 1);
      }
    }
  }

  private stepDroplets(dt: number): void {
    let dirty = false;
    for (let i = 0; i < MAX_DROPLETS; i++) {
      const d = this.droplets[i];
      if (!d.active) continue;
      dirty = true;
      d.life -= dt;
      d.vy -= GRAVITY * 0.9 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.z += d.vz * dt;
      if (d.y < 0.05 || d.life <= 0) {
        d.active = false;
        _mat.makeScale(0, 0, 0);
      } else {
        const s = d.size * (d.life / d.maxLife);
        _vA.set(d.x, d.y, d.z);
        _quat.identity();
        _scale.set(s, s, s);
        _mat.compose(_vA, _quat, _scale);
      }
      this.dropletInst.setMatrixAt(i, _mat);
    }
    if (dirty) {
      this.dropletInst.instanceMatrix.needsUpdate = true;
    }
  }

  private stepSplats(dt: number): void {
    let dirty = false;
    for (let i = 0; i < MAX_SPLATS; i++) {
      const s = this.splatsPool[i];
      if (!s.active) continue;
      s.life -= dt;
      if (s.life <= 0) {
        s.active = false;
        _mat.makeScale(0, 0, 0);
        this.splatInst.setMatrixAt(i, _mat);
        dirty = true;
      } else if (s.life < SPLAT_FADE_DURATION) {
        const k = Math.max(0.01, s.life / SPLAT_FADE_DURATION);
        _vA.set(s.x, s.y, s.z);
        _euler.set(0, s.rotY, 0);
        _quat.setFromEuler(_euler);
        _scale.set(s.baseScaleX * k, 1, s.baseScaleZ * k);
        _mat.compose(_vA, _quat, _scale);
        this.splatInst.setMatrixAt(i, _mat);
        dirty = true;
      }
    }
    if (dirty) {
      this.splatInst.instanceMatrix.needsUpdate = true;
    }
  }

  private stepShockRings(dt: number): void {
    for (let i = this.shockRings.length - 1; i >= 0; i--) {
      const sr = this.shockRings[i];
      sr.age += dt;
      const t = sr.age / sr.maxAge;
      if (t >= 1) {
        this.scene.remove(sr.mesh);
        (sr.mesh.material as THREE.Material).dispose();
        this.shockRings.splice(i, 1);
        continue;
      }
      sr.mesh.scale.setScalar(0.5 + t * sr.maxScale);
      (sr.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.9;
    }
  }

  private stepCamera(dt: number): void {
    this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 2.8);
    const sx = (Math.random() - 0.5) * this.shakeIntensity * 0.9;
    const sz = (Math.random() - 0.5) * this.shakeIntensity * 0.9;

    // Steady fixed-angle elevated follow camera: zero aim-swing disorientation,
    // full visibility along the bottom edge and all four corners of the plaza.
    const focusX = this.px * 0.88;
    const focusZ = this.pz * 0.9;
    const camY = 23.0 + (this.dashTimer > 0 ? 0.45 : 0);

    this.camLookX = THREE.MathUtils.damp(this.camLookX, focusX, 8.0, dt);
    this.camLookY = THREE.MathUtils.damp(this.camLookY, 0.35, 8.0, dt);
    this.camLookZ = THREE.MathUtils.damp(this.camLookZ, focusZ - 0.6, 8.0, dt);

    this.camera.position.x = this.camLookX + sx;
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, camY, 8.0, dt);
    this.camera.position.z = this.camLookZ + 15.4 + sz;
    this.camera.lookAt(this.camLookX, this.camLookY, this.camLookZ);

    const targetFov = this.dashTimer > 0 ? 48 : 45;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 10, dt);
      this.camera.updateProjectionMatrix();
    }
  }

  private emitHud(force: boolean): void {
    const now = performance.now();
    if (!force && now - this.lastHudPush < 80) return;
    this.lastHudPush = now;

    const boss = this.enemies.find((e) => e.archetype === 'boss');
    this.callbacks.onHudUpdate({
      phase: this.phase,
      score: this.score,
      wave: this.wave,
      enemiesRemaining: this.enemies.length + this.pendingSpawns,
      combo: this.combo,
      comboTimerPct: this.combo > 0 ? Math.max(0, (this.comboTimer / COMBO_WINDOW) * 100) : 0,
      hp: this.hp,
      maxHp: this.maxHp,
      megaCharge: Math.round(this.megaCharge),
      dashReadyPct: Math.round(Math.max(0, Math.min(1, 1 - this.dashCdTimer / DASH_COOLDOWN)) * 100),
      messPct: this.getMessPct(),
      splats: this.splats,
      tripleTimer: Math.max(0, Number(this.tripleTimer.toFixed(1))),
      chiliTimer: Math.max(0, Number(this.chiliTimer.toFixed(1))),
      bestCombo: this.bestCombo,
      truckCountdown: Math.max(0, Math.ceil(this.truckDropTimer)),
      isBossWave: Boolean(boss),
      bossHpPct: boss ? Math.max(0, Math.round((boss.hp / boss.maxHp) * 100)) : 0,
      introLabel: this.introLabel || undefined,
      totalWaves: TOTAL_WAVES,
    });
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || (typeof gl.isContextLost === 'function' && gl.isContextLost())) {
      this.timeoutId = window.setTimeout(cb, 250);
      return;
    }
    if (typeof gl.fenceSync !== 'function') {
      this.timeoutId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      if (typeof gl.isContextLost === 'function' && gl.isContextLost()) {
        this.timeoutId = window.setTimeout(cb, 250);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.timeoutId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.timeoutId = window.setTimeout(cb, 80);
      }
    };
    this.timeoutId = window.setTimeout(poll, 5);
  }

  private loop = (): void => {
    if (this.disposed) return;
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0, (now - this.lastTime) / 1000));
    this.lastTime = now;

    if (!this.contextLost) {
      try {
        this.step(dt);
        this.renderer.render(this.scene, this.camera);
      } catch (err) {
        console.error('[TomatoBlitz] Frame error recovered:', err);
      }
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.loop);
    } else {
      this.rafId = requestAnimationFrame(this.loop);
    }
  };

  private handleResize = (): void => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    this.keys.add(e.code);
    if (e.key) this.keys.add(e.key.toLowerCase());
    if (
      e.code === 'ArrowUp' ||
      e.code === 'ArrowDown' ||
      e.code === 'ArrowLeft' ||
      e.code === 'ArrowRight'
    ) {
      e.preventDefault();
    }
    if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
      if (this.phase === 'PLAYING') {
        e.preventDefault();
        this.triggerDash();
      }
    } else if (e.code === 'KeyE' || e.code === 'KeyQ') {
      this.fireMegaBomb();
    } else if (e.code === 'KeyP' || e.code === 'Escape') {
      if (this.phase === 'PLAYING' || this.phase === 'PAUSED') {
        this.togglePause();
      }
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
    if (e.key) this.keys.delete(e.key.toLowerCase());
  };

  private onWindowBlur = (): void => {
    this.keys.clear();
    this.leftMouseDown = false;
    this.rightMouseDown = false;
  };

  private updatePointerNdc(clientX: number, clientY: number): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNdcX = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    this.pointerNdcY = -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
  }

  private onPointerMove = (e: PointerEvent): void => {
    this.updatePointerNdc(e.clientX, e.clientY);
    if (e.pointerType === 'mouse' && this.phase === 'PLAYING') {
      this.leftMouseDown = (e.buttons & 1) !== 0;
      this.rightMouseDown = (e.buttons & 2) !== 0;
    }
  };

  private onPointerDown = (e: PointerEvent): void => {
    if (this.phase !== 'PLAYING') return;
    this.audio.unlock();
    this.updatePointerNdc(e.clientX, e.clientY);
    if (e.button === 2) {
      e.preventDefault();
      this.rightMouseDown = true;
      this.fireMegaBomb();
    } else if (e.button === 0) {
      this.leftMouseDown = true;
      this.firePlayerTomato();
    }
    if (e.pointerType === 'mouse') {
      this.leftMouseDown = this.leftMouseDown || (e.buttons & 1) !== 0;
      this.rightMouseDown = this.rightMouseDown || (e.buttons & 2) !== 0;
    }
  };

  private onPointerUp = (e: PointerEvent): void => {
    if (e.button === 0) this.leftMouseDown = false;
    else if (e.button === 2) this.rightMouseDown = false;
    if (e.pointerType === 'mouse') {
      this.leftMouseDown = (e.buttons & 1) !== 0;
      this.rightMouseDown = (e.buttons & 2) !== 0;
    }
  };

  private onContextMenu = (e: MouseEvent): void => {
    if (this.phase === 'PLAYING' || this.phase === 'INTRO') e.preventDefault();
  };

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);
    this.renderer.domElement.addEventListener('pointermove', this.onPointerMove);
    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointerup', this.onPointerUp);
    this.renderer.domElement.addEventListener('contextmenu', this.onContextMenu);
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    clearTimeout(this.timeoutId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);
    this.renderer.domElement.removeEventListener('pointermove', this.onPointerMove);
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointerup', this.onPointerUp);
    this.renderer.domElement.removeEventListener('contextmenu', this.onContextMenu);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.onContextRestored);

    this.clearDynamicEntities();
    if (this.playerRig) {
      this.scene.remove(this.playerRig.root);
      disposeSubtree(this.playerRig.root, this.assetCache);
    }
    if (this.aimReticle) {
      this.scene.remove(this.aimReticle);
      disposeSubtree(this.aimReticle, this.assetCache);
    }
    this.plaza.dispose();
    this.assetCache.dispose();
    this.textures.dispose();
    if (this.envRT) {
      this.envRT.dispose();
      this.envRT = null;
    }
    this.dropletInst.geometry.dispose();
    (this.dropletInst.material as THREE.Material).dispose();
    this.splatInst.geometry.dispose();
    (this.splatInst.material as THREE.Material).dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
