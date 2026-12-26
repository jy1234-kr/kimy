import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  FaceMood,
  createApronTexture,
  createBusLedTexture,
  createCarpetTexture,
  createContactShadowTexture,
  createDropletGaugeTexture,
  createFloatingLabelTexture,
  createGloomLinesTexture,
  createLaceHeadrestTexture,
  createPuddleTexture,
  createRestStopSignTexture,
  createSeatFabricTexture,
  createSnowSpriteTexture,
  createSpeechBubbleTexture,
  createWcSignTexture,
  createYeonghoFaceTexture,
} from './textures';
import { RenderState } from './types';

// Reusable scratch math objects (zero GC in render loop)
const _colorA = new THREE.Color();
const _colorB = new THREE.Color();
const _dummy = new THREE.Object3D();

interface SkyPhase {
  t: number;
  bg: string;
  fog: string;
  keyColor: string;
  keyInt: number;
  hemiSky: string;
  hemiGround: string;
  hemiInt: number;
  mtnFar: string;
  mtnNear: string;
  cabinInt: number;
}

const SKY_PHASES: SkyPhase[] = [
  {
    t: 0.0, // 00:00 새벽 출발
    bg: '#1c3458',
    fog: '#244068',
    keyColor: '#dbeafe',
    keyInt: 1.55,
    hemiSky: '#6b93c8',
    hemiGround: '#1a2436',
    hemiInt: 1.05,
    mtnFar: '#466185',
    mtnNear: '#2b405f',
    cabinInt: 2.2,
  },
  {
    t: 0.28, // 02:30 폭설 한낮
    bg: '#7d98b5',
    fog: '#96aec6',
    keyColor: '#fff7ed',
    keyInt: 2.05,
    hemiSky: '#cbd5e1',
    hemiGround: '#334155',
    hemiInt: 1.25,
    mtnFar: '#8aa0b8',
    mtnNear: '#5e7692',
    cabinInt: 1.7,
  },
  {
    t: 0.58, // 05:15 해 질 녘
    bg: '#5f4d6e',
    fog: '#785a72',
    keyColor: '#fdba74',
    keyInt: 1.85,
    hemiSky: '#c08497',
    hemiGround: '#242038',
    hemiInt: 0.95,
    mtnFar: '#6b5c7e',
    mtnNear: '#3b3754',
    cabinInt: 2.45,
  },
  {
    t: 0.8, // 07:15 심야 고립
    bg: '#0d192f',
    fog: '#14223d',
    keyColor: '#93c5fd',
    keyInt: 0.95,
    hemiSky: '#2e4a73',
    hemiGround: '#0e1624',
    hemiInt: 0.65,
    mtnFar: '#1f2f4d',
    mtnNear: '#131f36',
    cabinInt: 3.1,
  },
  {
    t: 1.0, // 09:00 휴게소 새벽빛
    bg: '#1c2f4f',
    fog: '#2c4166',
    keyColor: '#fde68a',
    keyInt: 1.5,
    hemiSky: '#7c96bd',
    hemiGround: '#1f2937',
    hemiInt: 0.95,
    mtnFar: '#3d5274',
    mtnNear: '#23344f',
    cabinInt: 3.2,
  },
];

interface SpriteFloat {
  sprite: THREE.Sprite;
  mat: THREE.SpriteMaterial;
  tex: THREE.CanvasTexture;
  vy: number;
  life: number;
  maxLife: number;
}

interface TreeData {
  x: number;
  z: number;
  scale: number;
  speed: number;
}

interface CarData {
  group: THREE.Group;
  hazardL: THREE.Mesh;
  hazardR: THREE.Mesh;
  x: number;
  z: number;
}

export class Daegwallyeong3DView {
  public readonly isSoftwareGl: boolean;
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private fog: THREE.FogExp2;

  // Lights
  private keyLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private cabinLight: THREE.PointLight;
  private restLight: THREE.PointLight;

  // Environment materials to tint smoothly with sky cycle
  private mtnFarMat: THREE.MeshStandardMaterial;
  private mtnNearMat: THREE.MeshStandardMaterial;

  // Animated 3D groups
  private busCabin: THREE.Group;
  private strapPivot: THREE.Group;
  private curtainMesh: THREE.Mesh;
  private slidingPane: THREE.Mesh;
  private bottlePivot: THREE.Group;

  // Yeongho composite character
  private yeonghoRoot: THREE.Group;
  private yeonghoTorso: THREE.Group;
  private headPivot: THREE.Group;
  private hairBangs: THREE.Mesh;
  private leftArm: THREE.Group;
  private rightArm: THREE.Group;
  private leftLeg: THREE.Group;
  private rightLeg: THREE.Group;
  private coffeeCan: THREE.Group;
  private sweatDrop1: THREE.Mesh;
  private sweatDrop2: THREE.Mesh;
  private stressCross: THREE.Group;
  private glassLeftLens: THREE.MeshPhysicalMaterial;
  private glassRightLens: THREE.MeshPhysicalMaterial;

  // Skill & hazard visual rings
  private meditateGroup: THREE.Group;
  private meditateOrbs: THREE.Mesh[] = [];
  private coffeeHalo: THREE.Mesh;
  private hazardArrow: THREE.Group;
  private neighborGroup: THREE.Group;
  private neighborRamen: THREE.Group;
  private neighborCider: THREE.Group;
  private neighborPhone: THREE.Group;
  private neighborHead: THREE.Mesh;
  private neighborShockSprite: THREE.Sprite;

  // Fail cutscene slapstick props (cartoon puddle, droplets, gloom lines)
  private puddleMesh: THREE.Mesh;
  private puddleRing: THREE.Mesh;
  private peeDrops: { mesh: THREE.Mesh; phase: number; vx: number; vz: number }[] = [];
  private gloomSprite: THREE.Sprite;

  // Extra bus props & victory props
  private ledTex: { texture: THREE.CanvasTexture; update: (t: string, c: string) => void };
  private dropletTex: { texture: THREE.CanvasTexture; update: (p: number) => void };
  private dropletSprite: THREE.Sprite;
  private wcSignMesh: THREE.Mesh;
  private confetti: { mesh: THREE.Mesh; vx: number; vy: number; vz: number; rx: number; ry: number }[] = [];
  private failShockSpawned = false;
  private failSplashSpawned = false;
  private failSilenceSpawned = false;
  private clearConfettiSpawned = false;
  private radioNoteTimer = 0;

  // Outside world
  private pineMesh: THREE.InstancedMesh;
  private pineCapMesh: THREE.InstancedMesh;
  private trees: TreeData[] = [];
  private cars: CarData[] = [];
  private restStopGroup: THREE.Group;
  private restSignTex: { texture: THREE.CanvasTexture; update: (t: string) => void };
  private snowPoints: THREE.Points;
  private snowGeo: THREE.BufferGeometry;
  private snowPositions: Float32Array;
  private snowSpeeds: Float32Array;

  // Dynamic CanvasTextures & sprites
  private faceTex: { texture: THREE.CanvasTexture; update: (m: FaceMood, f: number) => void };
  private speechTex: { texture: THREE.CanvasTexture; update: (t: string) => void };
  private speechSprite: THREE.Sprite;
  private speechMat: THREE.SpriteMaterial;
  private floats: SpriteFloat[] = [];

  // Shared disposable assets
  private envRT: THREE.WebGLRenderTarget;
  private disposed = false;
  private width = 1280;
  private height = 720;
  private contextLost = false;
  private onContextLost?: (lost: boolean) => void;

  private readonly handleLost = (e: Event) => {
    e.preventDefault();
    this.contextLost = true;
    this.onContextLost?.(true);
  };
  private readonly handleRestored = () => {
    this.contextLost = false;
    this.onContextLost?.(false);
  };

  constructor(container: HTMLElement, onContextLost?: (lost: boolean) => void) {
    this.container = container;
    this.onContextLost = onContextLost;

    // Detect software WebGL strictly for rendering cost (never alters scene content!)
    this.isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = this.renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.setAttribute('aria-label', '영호쌤의 대관령 9시간 3D 게임 화면');
    canvas.addEventListener('webglcontextlost', this.handleLost);
    canvas.addEventListener('webglcontextrestored', this.handleRestored);
    this.container.appendChild(canvas);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#1c3458');
    this.fog = new THREE.FogExp2('#244068', 0.032);
    this.scene.fog = this.fog;

    // Studio environment map for crisp metal/glass highlights on every device
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(48, 16 / 9, 0.1, 140);
    this.camera.position.set(0, 1.48, 3.6);
    this.camera.lookAt(0, 1.12, -1.0);

    // 3-point + cabin lighting rig
    this.hemiLight = new THREE.HemisphereLight('#6b93c8', '#1a2436', 1.05);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight('#dbeafe', 1.55);
    this.keyLight.position.set(3.5, 6, 4.5);
    if (!this.isSoftwareGl) {
      this.keyLight.castShadow = true;
      this.keyLight.shadow.mapSize.set(1024, 1024);
      this.keyLight.shadow.camera.near = 0.5;
      this.keyLight.shadow.camera.far = 20;
      const d = 5;
      this.keyLight.shadow.camera.left = -d;
      this.keyLight.shadow.camera.right = d;
      this.keyLight.shadow.camera.top = d;
      this.keyLight.shadow.camera.bottom = -d;
      this.keyLight.shadow.bias = -0.0005;
      this.keyLight.shadow.normalBias = 0.02;
    }
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight('#93c5fd', 0.85);
    this.rimLight.position.set(-2.5, 3.2, -5.0);
    this.scene.add(this.rimLight);

    this.cabinLight = new THREE.PointLight('#fde68a', 2.2, 9, 1.6);
    this.cabinLight.position.set(0, 2.35, 1.15);
    this.scene.add(this.cabinLight);

    this.restLight = new THREE.PointLight('#fbbf24', 0, 22, 1.3);
    this.restLight.position.set(4.0, 2.5, -9.0);
    this.scene.add(this.restLight);

    // Build modular 3D scene layers
    this.mtnFarMat = new THREE.MeshStandardMaterial({ color: '#466185', roughness: 0.95, metalness: 0.02, flatShading: true });
    this.mtnNearMat = new THREE.MeshStandardMaterial({ color: '#2b405f', roughness: 0.92, metalness: 0.02, flatShading: true });

    const outside = this.buildOutsideWorld();
    this.pineMesh = outside.pineMesh;
    this.pineCapMesh = outside.pineCapMesh;
    this.restStopGroup = outside.restStopGroup;
    this.restSignTex = outside.restSignTex;

    const snow = this.buildSnowPoints();
    this.snowPoints = snow.points;
    this.snowGeo = snow.geo;
    this.snowPositions = snow.positions;
    this.snowSpeeds = snow.speeds;

    const cabin = this.buildBusCabin();
    this.busCabin = cabin.group;
    this.strapPivot = cabin.strapPivot;
    this.curtainMesh = cabin.curtainMesh;
    this.slidingPane = cabin.slidingPane;
    this.bottlePivot = cabin.bottlePivot;

    const neighbor = this.buildNeighborPassenger();
    this.neighborGroup = neighbor.group;
    this.neighborRamen = neighbor.ramen;
    this.neighborCider = neighbor.cider;
    this.neighborPhone = neighbor.phone;
    this.neighborHead = neighbor.head;
    this.neighborShockSprite = neighbor.shockSprite;
    this.busCabin.add(this.neighborGroup);

    // Overhead digital Korean express bus LED destination/clock sign
    this.ledTex = createBusLedTexture();
    const ledMat = new THREE.MeshStandardMaterial({
      map: this.ledTex.texture,
      emissive: '#ffffff',
      emissiveMap: this.ledTex.texture,
      emissiveIntensity: 0.95,
      roughness: 0.3,
    });
    const ledSign = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.34, 0.08), [
      new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.5 }),
      new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.5 }),
      new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.5 }),
      new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.5 }),
      ledMat,
      new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.5 }),
    ]);
    ledSign.position.set(0, 2.38, -1.25);
    this.busCabin.add(ledSign);

    // Slapstick cartoon expanding puddle beneath center seat
    const puddleMat = new THREE.MeshPhysicalMaterial({
      map: createPuddleTexture(),
      color: '#fde047',
      transparent: true,
      opacity: 0.92,
      roughness: 0.08,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    this.puddleMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.45), puddleMat);
    this.puddleMesh.rotation.x = -Math.PI / 2;
    this.puddleMesh.position.set(0, 0.032, 0.32);
    this.puddleMesh.scale.set(0.01, 0.01, 1);
    this.puddleMesh.visible = false;
    this.busCabin.add(this.puddleMesh);

    // Expanding ripple ring on top of puddle
    this.puddleRing = new THREE.Mesh(
      new THREE.RingGeometry(0.18, 0.24, 32),
      new THREE.MeshBasicMaterial({
        color: '#fef9c3',
        transparent: true,
        opacity: 0.75,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    this.puddleRing.rotation.x = -Math.PI / 2;
    this.puddleRing.position.set(0, 0.04, 0.32);
    this.puddleRing.visible = false;
    this.busCabin.add(this.puddleRing);

    // Cartoon yellow arc droplets beneath the seat cushion during FAIL_ANIM
    const dropGeo = new THREE.SphereGeometry(0.042, 10, 10);
    const dropMat = new THREE.MeshStandardMaterial({
      color: '#facc15',
      emissive: '#eab308',
      emissiveIntensity: 0.45,
      roughness: 0.12,
    });
    for (let i = 0; i < 12; i++) {
      const m = new THREE.Mesh(dropGeo, dropMat);
      m.scale.set(0.85, 1.35, 0.85);
      m.visible = false;
      this.busCabin.add(m);
      this.peeDrops.push({
        mesh: m,
        phase: (i / 12) * Math.PI * 2,
        vx: (Math.random() - 0.5) * 0.42,
        vz: 0.12 + Math.random() * 0.28,
      });
    }

    // Glowing green WC → rest stop neon sign on Clear!
    const wcMat = new THREE.MeshStandardMaterial({
      map: createWcSignTexture(),
      emissive: '#10b981',
      emissiveMap: createWcSignTexture(),
      emissiveIntensity: 0.85,
      roughness: 0.3,
    });
    this.wcSignMesh = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.72, 0.08), wcMat);
    this.wcSignMesh.position.set(-2.0, 1.85, -3.5);
    this.wcSignMesh.visible = false;
    this.scene.add(this.wcSignMesh);

    // Victory confetti pool inside cabin
    const confettiColors = ['#fbbf24', '#34d399', '#38bdf8', '#fb7185', '#f8fafc'];
    const confGeo = new THREE.PlaneGeometry(0.085, 0.055);
    for (let i = 0; i < 36; i++) {
      const cm = new THREE.Mesh(
        confGeo,
        new THREE.MeshBasicMaterial({ color: confettiColors[i % confettiColors.length], side: THREE.DoubleSide })
      );
      cm.visible = false;
      this.busCabin.add(cm);
      this.confetti.push({
        mesh: cm,
        vx: (Math.random() - 0.5) * 2.2,
        vy: 1.6 + Math.random() * 1.8,
        vz: (Math.random() - 0.5) * 1.2,
        rx: (Math.random() - 0.5) * 9,
        ry: (Math.random() - 0.5) * 9,
      });
    }

    this.faceTex = createYeonghoFaceTexture();
    const char = this.buildYeonghoCharacter();
    this.yeonghoRoot = char.root;
    this.yeonghoTorso = char.torso;
    this.headPivot = char.headPivot;
    this.hairBangs = char.hairBangs;
    this.leftArm = char.leftArm;
    this.rightArm = char.rightArm;
    this.leftLeg = char.leftLeg;
    this.rightLeg = char.rightLeg;
    this.coffeeCan = char.coffeeCan;
    this.sweatDrop1 = char.sweatDrop1;
    this.sweatDrop2 = char.sweatDrop2;
    this.stressCross = char.stressCross;
    this.glassLeftLens = char.glassLeftLens;
    this.glassRightLens = char.glassRightLens;
    this.busCabin.add(this.yeonghoRoot);

    // Meditation aura rings + floating watercolor orbs
    this.meditateGroup = this.buildMeditationAura();
    this.yeonghoRoot.add(this.meditateGroup);

    // Coffee diuretic halo ring
    const haloGeo = new THREE.TorusGeometry(0.68, 0.032, 12, 48);
    const haloMat = new THREE.MeshStandardMaterial({
      color: '#f59e0b',
      emissive: '#f59e0b',
      emissiveIntensity: 0.9,
      roughness: 0.25,
      transparent: true,
      opacity: 0.85,
    });
    this.coffeeHalo = new THREE.Mesh(haloGeo, haloMat);
    this.coffeeHalo.position.set(0, 1.05, 0.05);
    this.coffeeHalo.visible = false;
    this.yeonghoRoot.add(this.coffeeHalo);

    // 3D Hazard direction arrow beside Yeongho
    this.hazardArrow = this.buildHazardArrow();
    this.hazardArrow.visible = false;
    this.busCabin.add(this.hazardArrow);

    // Speech bubble sprite floating above Yeongho
    this.speechTex = createSpeechBubbleTexture();
    this.speechMat = new THREE.SpriteMaterial({
      map: this.speechTex.texture,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    this.speechSprite = new THREE.Sprite(this.speechMat);
    this.speechSprite.position.set(0, 2.02, 0.48);
    this.speechSprite.scale.set(2.25, 0.49, 1);
    this.speechSprite.renderOrder = 20;
    this.speechSprite.visible = false;
    this.busCabin.add(this.speechSprite);

    // Floating cartoon droplet pressure icon beside Yeongho at >= 65% urge
    this.dropletTex = createDropletGaugeTexture();
    this.dropletSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.dropletTex.texture,
        transparent: true,
        depthTest: false,
        depthWrite: false,
      })
    );
    this.dropletSprite.position.set(-0.78, 1.56, 0.45);
    this.dropletSprite.scale.set(0.46, 0.52, 1);
    this.dropletSprite.renderOrder = 22;
    this.dropletSprite.visible = false;
    this.busCabin.add(this.dropletSprite);

    // Anime vertical blue gloom lines behind Yeongho's head after fail
    this.gloomSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: createGloomLinesTexture(),
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      })
    );
    this.gloomSprite.position.set(0, 1.62, -0.05);
    this.gloomSprite.scale.set(1.15, 1.05, 1);
    this.gloomSprite.visible = false;
    this.busCabin.add(this.gloomSprite);

    this.resize();
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  private buildOutsideWorld() {
    // Deep snowy mountainside ground plane outside the bus
    const groundGeo = new THREE.PlaneGeometry(90, 60);
    const groundMat = new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      roughness: 0.9,
      metalness: 0.02,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, -0.35, -24);
    this.scene.add(ground);

    // Highway asphalt strip right outside the window
    const roadGeo = new THREE.PlaneGeometry(90, 5.5);
    const roadMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.85, metalness: 0.05 });
    const road = new THREE.Mesh(roadGeo, roadMat);
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, -0.33, -6.5);
    this.scene.add(road);

    // Guardrail + snowbank along highway edge
    const railMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.4, metalness: 0.65 });
    const rail = new THREE.Mesh(new THREE.BoxGeometry(60, 0.16, 0.08), railMat);
    rail.position.set(0, 0.3, -4.4);
    this.scene.add(rail);

    const snowBankMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.95 });
    const snowBank = new THREE.Mesh(new THREE.BoxGeometry(60, 0.45, 0.7), snowBankMat);
    snowBank.position.set(0, -0.1, -4.1);
    this.scene.add(snowBank);

    // Far Taebaek mountain range
    const farCount = 11;
    for (let i = 0; i < farCount; i++) {
      const h = 8 + Math.abs(Math.sin(i * 1.7 + 0.4)) * 9;
      const r = 6.5 + Math.abs(Math.cos(i * 2.1)) * 4;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), this.mtnFarMat);
      cone.position.set(-34 + i * 7.2, h * 0.45 - 0.8, -34 - (i % 2) * 5);
      cone.rotation.y = i * 0.8;
      this.scene.add(cone);

      // Snow peak cap
      const cap = new THREE.Mesh(
        new THREE.ConeGeometry(r * 0.44, h * 0.42, 6),
        new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.9, flatShading: true })
      );
      cap.position.set(cone.position.x, cone.position.y + h * 0.3, cone.position.z);
      cap.rotation.y = cone.rotation.y;
      this.scene.add(cap);
    }

    // Near mountain ridge
    for (let i = 0; i < 12; i++) {
      const h = 4.5 + Math.abs(Math.sin(i * 2.4 + 1.1)) * 4.5;
      const r = 4.8 + Math.abs(Math.cos(i * 1.5)) * 2.8;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), this.mtnNearMat);
      cone.position.set(-28 + i * 5.2, h * 0.42 - 0.6, -19 - (i % 3) * 2.5);
      cone.rotation.y = i * 1.1;
      this.scene.add(cone);
    }

    // Instanced frosted pine trees drifting slowly past the window
    const treeCount = 40;
    const pineGeo = new THREE.ConeGeometry(0.7, 2.5, 6);
    const pineMat = new THREE.MeshStandardMaterial({ color: '#1b3d3a', roughness: 0.9 });
    const pineMesh = new THREE.InstancedMesh(pineGeo, pineMat, treeCount);
    pineMesh.frustumCulled = false;

    const capGeo = new THREE.ConeGeometry(0.45, 1.15, 6);
    const capMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.95 });
    const pineCapMesh = new THREE.InstancedMesh(capGeo, capMat, treeCount);
    pineCapMesh.frustumCulled = false;

    for (let i = 0; i < treeCount; i++) {
      const x = -22 + Math.random() * 44;
      const z = -9.8 - Math.random() * 7.5;
      const scale = 0.72 + Math.random() * 0.78;
      this.trees.push({ x, z, scale, speed: 0.28 + Math.random() * 0.08 });
      const tint = new THREE.Color('#1b3d3a').offsetHSL(0, 0, (Math.random() - 0.5) * 0.06);
      pineMesh.setColorAt(i, tint);
    }
    if (pineMesh.instanceColor) pineMesh.instanceColor.needsUpdate = true;
    this.scene.add(pineMesh);
    this.scene.add(pineCapMesh);

    // Stalled cars outside in the blizzard with glowing red taillights & hazard lights
    const bodyMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.45, metalness: 0.5 });
    const tailMat = new THREE.MeshStandardMaterial({
      color: '#ef4444',
      emissive: '#ef4444',
      emissiveIntensity: 2.2,
      roughness: 0.2,
    });
    const hazardMat = new THREE.MeshStandardMaterial({
      color: '#fbbf24',
      emissive: '#f59e0b',
      emissiveIntensity: 1.8,
      roughness: 0.2,
    });

    for (let i = 0; i < 5; i++) {
      const car = new THREE.Group();
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.58, 0.9), bodyMat);
      base.position.y = 0.35;
      car.add(base);
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.42, 0.82), bodyMat);
      cabin.position.set(-0.08, 0.78, 0);
      car.add(cabin);
      const tailL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.2), tailMat);
      tailL.position.set(-0.88, 0.42, 0.28);
      car.add(tailL);
      const tailR = tailL.clone();
      tailR.position.z = -0.28;
      car.add(tailR);
      const hazardL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.1, 0.1), hazardMat);
      hazardL.position.set(-0.88, 0.42, 0.4);
      car.add(hazardL);
      const hazardR = hazardL.clone();
      hazardR.position.z = -0.4;
      car.add(hazardR);

      const x = -11 + i * 5.6;
      const z = i % 2 === 0 ? -6.1 : -7.6;
      car.position.set(x, -0.32, z);
      this.scene.add(car);
      this.cars.push({ group: car, hazardL, hazardR, x, z });
    }

    // Approaching 3D Daegwallyeong Rest Stop Sign
    const restStopGroup = new THREE.Group();
    const poleMat = new THREE.MeshStandardMaterial({ color: '#64748b', metalness: 0.75, roughness: 0.35 });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 3.8, 12), poleMat);
    pole.position.y = 1.6;
    restStopGroup.add(pole);

    const restSignTex = createRestStopSignTexture();
    const boardMat = new THREE.MeshStandardMaterial({
      map: restSignTex.texture,
      emissive: '#0ea5e9',
      emissiveMap: restSignTex.texture,
      emissiveIntensity: 0.55,
      roughness: 0.35,
    });
    const board = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.2, 0.12), [
      poleMat,
      poleMat,
      poleMat,
      poleMat,
      boardMat,
      poleMat,
    ]);
    board.position.set(0, 3.1, 0.08);
    restStopGroup.add(board);

    restStopGroup.position.set(14, -0.4, -8.5);
    restStopGroup.visible = false;
    this.scene.add(restStopGroup);

    return { pineMesh, pineCapMesh, restStopGroup, restSignTex };
  }

  private buildSnowPoints() {
    const count = 650;
    const positions = new Float32Array(count * 3);
    const speeds = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 26;
      positions[i * 3 + 1] = Math.random() * 10 - 1;
      positions[i * 3 + 2] = -2.2 - Math.random() * 16;
      speeds[i * 2] = -0.8 - Math.random() * 1.6; // vx
      speeds[i * 2 + 1] = -0.7 - Math.random() * 1.3; // vy
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: '#f8fafc',
      size: 0.18,
      map: createSnowSpriteTexture(),
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      sizeAttenuation: true,
    });
    const points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    this.scene.add(points);
    return { points, geo, positions, speeds };
  }

  private buildBusCabin() {
    const group = new THREE.Group();
    const darkTrim = new THREE.MeshStandardMaterial({ color: '#0d1728', roughness: 0.55, metalness: 0.35 });
    const wallMat = new THREE.MeshStandardMaterial({ color: '#1b2b42', roughness: 0.72, metalness: 0.12 });
    const metalMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.28, metalness: 0.82 });
    const carpetMat = new THREE.MeshStandardMaterial({ map: createCarpetTexture(), roughness: 0.95 });

    // Bus floor
    const floor = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.16, 6.2), carpetMat);
    floor.position.set(0, -0.08, 0.6);
    floor.receiveShadow = true;
    group.add(floor);

    // Lower back cabin wall beneath panoramic window
    const lowerWall = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.05, 0.18), wallMat);
    lowerWall.position.set(0, 0.52, -1.55);
    lowerWall.receiveShadow = true;
    group.add(lowerWall);

    // Window sill metallic ledge
    const sill = new THREE.Mesh(new THREE.BoxGeometry(6.9, 0.08, 0.34), darkTrim);
    sill.position.set(0, 1.06, -1.46);
    group.add(sill);

    // Upper ceiling overhang & warm LED strip
    const ceiling = new THREE.Mesh(new THREE.BoxGeometry(6.9, 0.3, 4.8), darkTrim);
    ceiling.position.set(0, 2.74, 0.25);
    group.add(ceiling);

    const ledMat = new THREE.MeshStandardMaterial({
      color: '#fef3c7',
      emissive: '#fde68a',
      emissiveIntensity: 1.6,
      roughness: 0.3,
    });
    const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.05, 0.1), ledMat);
    ledStrip.position.set(0, 2.57, -0.95);
    group.add(ledStrip);

    // Left & right structural window pillars
    const pillarL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.75, 0.28), darkTrim);
    pillarL.position.set(-2.4, 1.9, -1.5);
    group.add(pillarL);
    const pillarR = pillarL.clone();
    pillarR.position.x = 2.4;
    group.add(pillarR);

    // Outer bus side walls framing the viewport
    const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.0, 5.2), darkTrim);
    sideL.position.set(-3.25, 1.4, 0.5);
    group.add(sideL);
    const sideR = sideL.clone();
    sideR.position.x = 3.25;
    group.add(sideR);

    // Overhead luggage rail + art teacher's rolled canvas sketch tube!
    const rackRail = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 4.8, 10), metalMat);
    rackRail.rotation.z = Math.PI / 2;
    rackRail.position.set(0, 2.28, -1.05);
    group.add(rackRail);

    const tubeMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.6 });
    const sketchTube = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 1.1, 14), tubeMat);
    sketchTube.rotation.z = Math.PI / 2;
    sketchTube.position.set(-1.35, 2.38, -1.12);
    group.add(sketchTube);

    // Window glass (translucent subtle glaze) & right sliding pane for E skill!
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: '#e0f2fe',
      transparent: true,
      opacity: 0.14,
      roughness: 0.08,
      metalness: 0.05,
      depthWrite: false,
    });
    const fixedPane = new THREE.Mesh(new THREE.PlaneGeometry(3.15, 1.56), glassMat);
    fixedPane.position.set(-0.68, 1.86, -1.52);
    group.add(fixedPane);

    const slidingPane = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.52), glassMat);
    slidingPane.position.set(1.56, 1.86, -1.49);
    group.add(slidingPane);

    // Left pleated indigo window curtain
    const curtainMat = new THREE.MeshStandardMaterial({ color: '#312e58', roughness: 0.88, side: THREE.DoubleSide });
    const curtainGeo = new THREE.CylinderGeometry(0.16, 0.24, 1.54, 12, 4, true);
    const curtainMesh = new THREE.Mesh(curtainGeo, curtainMat);
    curtainMesh.position.set(-2.08, 1.86, -1.36);
    curtainMesh.scale.set(1.2, 1, 0.45);
    group.add(curtainMesh);

    // Hanging overhead bus grab strap (pendulum physics!)
    const strapPivot = new THREE.Group();
    strapPivot.position.set(-1.35, 2.55, 0.25);
    const strapBand = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, 0.42, 0.02),
      new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.7 })
    );
    strapBand.position.y = -0.21;
    strapPivot.add(strapBand);
    const strapRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.11, 0.025, 10, 24),
      new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.35, metalness: 0.1 })
    );
    strapRing.position.y = -0.5;
    strapPivot.add(strapRing);
    group.add(strapPivot);

    // Wobbling translucent plastic water bottle on the window sill!
    const bottlePivot = new THREE.Group();
    bottlePivot.position.set(1.88, 1.1, -1.36);
    const bottleBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.068, 0.068, 0.3, 14),
      new THREE.MeshPhysicalMaterial({
        color: '#bae6fd',
        transparent: true,
        opacity: 0.42,
        roughness: 0.12,
        depthWrite: false,
      })
    );
    bottleBody.position.y = 0.15;
    bottlePivot.add(bottleBody);
    const bottleWater = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 0.16, 12),
      new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.18, transparent: true, opacity: 0.85 })
    );
    bottleWater.position.y = 0.085;
    bottlePivot.add(bottleWater);
    const bottleCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.036, 0.045, 12),
      new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.4 })
    );
    bottleCap.position.y = 0.32;
    bottlePivot.add(bottleCap);
    group.add(bottlePivot);

    // Center Express Bus Seat (composite multi-part!)
    const seatGroup = this.buildExpressSeat();
    seatGroup.position.set(0, 0, -0.3);
    group.add(seatGroup);

    // Soft radial contact shadow under center seat
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(1.9, 1.7),
      new THREE.MeshBasicMaterial({
        map: createContactShadowTexture(),
        transparent: true,
        opacity: 0.65,
        depthWrite: false,
      })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.set(0, 0.015, 0.05);
    group.add(shadowPlane);

    this.scene.add(group);
    return { group, strapPivot, curtainMesh, slidingPane, bottlePivot };
  }

  private buildExpressSeat(): THREE.Group {
    const g = new THREE.Group();
    const shellMat = new THREE.MeshStandardMaterial({ color: '#1e2f4a', roughness: 0.48, metalness: 0.25 });
    const fabricMat = new THREE.MeshStandardMaterial({
      map: createSeatFabricTexture(),
      roughness: 0.88,
      metalness: 0.02,
    });
    const laceMat = new THREE.MeshStandardMaterial({
      map: createLaceHeadrestTexture(),
      roughness: 0.92,
    });

    // Base pedestal
    const pedestal = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.36, 0.65), shellMat);
    pedestal.position.set(0, 0.18, 0.05);
    pedestal.castShadow = true;
    pedestal.receiveShadow = true;
    g.add(pedestal);

    // Seat cushion
    const cushion = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.18, 0.95), fabricMat);
    cushion.position.set(0, 0.45, 0.14);
    cushion.castShadow = true;
    cushion.receiveShadow = true;
    g.add(cushion);

    // Backrest shell + upholstered cushion
    const backShell = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.28, 0.18), shellMat);
    backShell.position.set(0, 1.12, -0.26);
    backShell.rotation.x = -0.08;
    backShell.castShadow = true;
    g.add(backShell);

    const backPad = new THREE.Mesh(new THREE.BoxGeometry(1.04, 1.14, 0.12), fabricMat);
    backPad.position.set(0, 1.12, -0.15);
    backPad.rotation.x = -0.08;
    backPad.receiveShadow = true;
    g.add(backPad);

    // Classic white lace antimacassar headrest cover
    const lace = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.34, 0.15), laceMat);
    lace.position.set(0, 1.56, -0.16);
    lace.rotation.x = -0.08;
    g.add(lace);

    // Sculpted armrests
    const armGeo = new THREE.BoxGeometry(0.14, 0.1, 0.72);
    const armL = new THREE.Mesh(armGeo, shellMat);
    armL.position.set(-0.61, 0.72, 0.1);
    g.add(armL);
    const armR = armL.clone();
    armR.position.x = 0.61;
    g.add(armR);

    return g;
  }

  private buildNeighborPassenger() {
    const group = new THREE.Group();
    group.position.set(1.52, 0, -0.62);

    const seatMat = new THREE.MeshStandardMaterial({ color: '#1b2b44', roughness: 0.75 });
    const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.88, 1.25, 0.18), seatMat);
    seatBack.position.set(0, 1.05, -0.2);
    group.add(seatBack);

    const coatMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.85 });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.42, 8, 16), coatMat);
    body.position.set(0, 0.86, 0.08);
    group.add(body);

    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.21, 18, 16),
      new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.82 })
    );
    head.position.set(0, 1.38, 0.08);
    group.add(head);

    // Cup ramen prop
    const ramen = new THREE.Group();
    const cup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.09, 0.22, 16),
      new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.5 })
    );
    ramen.add(cup);
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.114, 0.104, 0.07, 16),
      new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.5 })
    );
    band.position.y = 0.02;
    ramen.add(band);
    ramen.position.set(-0.26, 1.18, 0.34);
    ramen.visible = false;
    group.add(ramen);

    // Cider can prop
    const cider = new THREE.Group();
    const can = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 0.2, 14),
      new THREE.MeshStandardMaterial({ color: '#10b981', metalness: 0.65, roughness: 0.25 })
    );
    cider.add(can);
    cider.position.set(-0.24, 1.24, 0.36);
    cider.rotation.z = 0.25;
    cider.visible = false;
    group.add(cider);

    // Glowing smartphone prop (waterfall ASMR video event!)
    const phone = new THREE.Group();
    const phoneBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.2, 0.02),
      new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.35 })
    );
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.092, 0.175),
      new THREE.MeshBasicMaterial({ color: '#38bdf8' })
    );
    screen.position.z = 0.011;
    phone.add(phoneBody, screen);
    phone.position.set(-0.24, 1.18, 0.36);
    phone.rotation.y = -0.35;
    phone.visible = false;
    group.add(phone);

    // Comic exclamation shock sprite when Yeongho has the accident
    const shockTex = createFloatingLabelTexture('헉!!', '#fde047');
    const shockSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: shockTex, transparent: true, depthTest: false })
    );
    shockSprite.position.set(-0.08, 1.88, 0.25);
    shockSprite.scale.set(0.85, 0.3, 1);
    shockSprite.renderOrder = 22;
    shockSprite.visible = false;
    group.add(shockSprite);

    return { group, ramen, cider, phone, head, shockSprite };
  }

  private buildYeonghoCharacter() {
    const root = new THREE.Group();
    root.position.set(0, 0.54, 0.08);

    const torso = new THREE.Group();
    root.add(torso);

    const sweaterMat = new THREE.MeshStandardMaterial({ color: '#702459', roughness: 0.88, metalness: 0.02 });
    const apronMat = new THREE.MeshStandardMaterial({ map: createApronTexture(), roughness: 0.9 });
    const skinMat = new THREE.MeshStandardMaterial({ color: '#f9d7aa', roughness: 0.72 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.9 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: '#3b2314', roughness: 0.55 });

    // Legs & knees (pivot at hip, grounded feet!)
    const makeLeg = (side: -1 | 1) => {
      const leg = new THREE.Group();
      leg.position.set(side * 0.2, 0.02, 0.06);
      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.34, 8, 14), pantsMat);
      thigh.rotation.x = Math.PI / 2;
      thigh.position.set(0, -0.02, 0.22);
      thigh.castShadow = true;
      leg.add(thigh);
      const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.3, 8, 14), pantsMat);
      shin.position.set(0, -0.25, 0.42);
      shin.castShadow = true;
      leg.add(shin);
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.26), shoeMat);
      shoe.position.set(0, -0.45, 0.48);
      leg.add(shoe);
      return leg;
    };
    const leftLeg = makeLeg(-1);
    const rightLeg = makeLeg(1);
    root.add(leftLeg);
    root.add(rightLeg);

    // Rounded plum knit sweater torso
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.34, 10, 20), sweaterMat);
    body.position.set(0, 0.34, 0.02);
    body.scale.set(1.06, 1.0, 0.85);
    body.castShadow = true;
    body.receiveShadow = true;
    torso.add(body);

    // White knit shirt collar
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.16, 0.042, 10, 24),
      new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.85 })
    );
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.66, 0.04);
    torso.add(collar);

    // Olive-cream artist apron front panel
    const apron = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 0.06), apronMat);
    apron.position.set(0, 0.33, 0.28);
    apron.castShadow = true;
    torso.add(apron);

    // 3D Paintbrush peeking out of apron pocket!
    const brushGroup = new THREE.Group();
    const handle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.012, 0.24, 10),
      new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.55 })
    );
    brushGroup.add(handle);
    const tip = new THREE.Mesh(
      new THREE.ConeGeometry(0.026, 0.075, 10),
      new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.45 })
    );
    tip.position.y = 0.145;
    brushGroup.add(tip);
    brushGroup.position.set(0.12, 0.42, 0.33);
    brushGroup.rotation.z = -0.28;
    torso.add(brushGroup);

    // Articulated arms (shoulder pivot)
    const makeArm = (side: -1 | 1) => {
      const arm = new THREE.Group();
      arm.position.set(side * 0.38, 0.56, 0.05);
      const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.36, 8, 14), sweaterMat);
      sleeve.position.set(side * 0.04, -0.22, 0.12);
      sleeve.rotation.x = -0.42;
      sleeve.castShadow = true;
      arm.add(sleeve);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.082, 14, 12), skinMat);
      hand.position.set(side * 0.04, -0.41, 0.25);
      arm.add(hand);
      return arm;
    };
    const leftArm = makeArm(-1);
    const rightArm = makeArm(1);
    torso.add(leftArm);
    torso.add(rightArm);

    // 3D Coffee can attached to right hand
    const coffeeCan = new THREE.Group();
    const canBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 0.16, 16),
      new THREE.MeshStandardMaterial({ color: '#b45309', metalness: 0.65, roughness: 0.25 })
    );
    coffeeCan.add(canBody);
    const canStripe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.057, 0.057, 0.048, 16),
      new THREE.MeshStandardMaterial({ color: '#fde68a', roughness: 0.35 })
    );
    coffeeCan.add(canStripe);
    coffeeCan.position.set(0.02, -0.36, 0.33);
    coffeeCan.visible = false;
    rightArm.add(coffeeCan);

    // Head pivot
    const headPivot = new THREE.Group();
    headPivot.position.set(0, 0.72, 0.05);
    torso.add(headPivot);

    // Head base sphere + dynamic face decal curved slightly forward
    const headSphere = new THREE.Mesh(new THREE.SphereGeometry(0.295, 28, 22), skinMat);
    headSphere.position.set(0, 0.24, 0);
    headSphere.castShadow = true;
    headPivot.add(headSphere);

    // Face front curved spherical patch aligned smoothly to +Z (left-to-right unmirrored)
    const faceMat = new THREE.MeshStandardMaterial({
      map: this.faceTex.texture,
      roughness: 0.72,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const faceGeo = new THREE.SphereGeometry(
      0.301,
      28,
      22,
      Math.PI * 0.2,
      Math.PI * 0.6,
      Math.PI * 0.22,
      Math.PI * 0.56
    );
    const faceMesh = new THREE.Mesh(faceGeo, faceMat);
    faceMesh.position.set(0, 0.24, 0);
    headPivot.add(faceMesh);

    // Ears
    const earGeo = new THREE.SphereGeometry(0.068, 12, 10);
    const earL = new THREE.Mesh(earGeo, skinMat);
    earL.position.set(-0.29, 0.22, 0);
    headPivot.add(earL);
    const earR = earL.clone();
    earR.position.x = 0.29;
    headPivot.add(earR);

    // Hair cap + fluttering bangs
    const hairMat = new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.85 });
    const hairCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.314, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.54),
      hairMat
    );
    hairCap.position.set(0, 0.265, -0.025);
    hairCap.castShadow = true;
    headPivot.add(hairCap);

    const hairBangs = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.1, 0.14), hairMat);
    hairBangs.position.set(0, 0.45, 0.23);
    hairBangs.rotation.z = 0.08;
    headPivot.add(hairBangs);

    // 3D Tortoiseshell Round Glasses!
    const rimMat = new THREE.MeshStandardMaterial({ color: '#3b2314', roughness: 0.32, metalness: 0.25 });
    const rimGeo = new THREE.TorusGeometry(0.082, 0.014, 10, 24);
    const rimL = new THREE.Mesh(rimGeo, rimMat);
    rimL.position.set(-0.088, 0.25, 0.308);
    headPivot.add(rimL);
    const rimR = rimL.clone();
    rimR.position.x = 0.088;
    headPivot.add(rimR);

    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.018, 0.016), rimMat);
    bridge.position.set(0, 0.25, 0.308);
    headPivot.add(bridge);

    const glassLeftLens = new THREE.MeshPhysicalMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0.14,
      roughness: 0.06,
      metalness: 0.05,
      depthWrite: false,
    });
    const glassRightLens = glassLeftLens.clone();
    const lensGeo = new THREE.CircleGeometry(0.075, 20);
    const lensL = new THREE.Mesh(lensGeo, glassLeftLens);
    lensL.position.set(-0.088, 0.25, 0.305);
    headPivot.add(lensL);
    const lensR = new THREE.Mesh(lensGeo, glassRightLens);
    lensR.position.set(0.088, 0.25, 0.305);
    headPivot.add(lensR);

    // 3D Cold Sweat drops near temples
    const sweatGeo = new THREE.SphereGeometry(0.032, 10, 10);
    const sweatMat = new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: '#0284c7',
      emissiveIntensity: 0.45,
      roughness: 0.1,
    });
    const sweatDrop1 = new THREE.Mesh(sweatGeo, sweatMat);
    sweatDrop1.scale.set(0.85, 1.35, 0.85);
    sweatDrop1.position.set(0.28, 0.36, 0.24);
    sweatDrop1.visible = false;
    headPivot.add(sweatDrop1);
    const sweatDrop2 = sweatDrop1.clone();
    sweatDrop2.position.set(-0.28, 0.36, 0.24);
    headPivot.add(sweatDrop2);

    // Comic red stress cross-vein on forehead
    const stressCross = new THREE.Group();
    const veinMat = new THREE.MeshStandardMaterial({ color: '#e11d48', emissive: '#e11d48', emissiveIntensity: 0.7 });
    const bar1 = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.025, 0.025), veinMat);
    const bar2 = bar1.clone();
    bar2.rotation.z = Math.PI / 2;
    stressCross.add(bar1, bar2);
    stressCross.position.set(0.21, 0.44, 0.26);
    stressCross.visible = false;
    headPivot.add(stressCross);

    return {
      root,
      torso,
      headPivot,
      hairBangs,
      leftArm,
      rightArm,
      leftLeg,
      rightLeg,
      coffeeCan,
      sweatDrop1,
      sweatDrop2,
      stressCross,
      glassLeftLens,
      glassRightLens,
    };
  }

  private buildMeditationAura(): THREE.Group {
    const g = new THREE.Group();
    g.position.set(0, 0.8, 0);
    g.visible = false;

    const ring1 = new THREE.Mesh(
      new THREE.TorusGeometry(0.76, 0.022, 12, 48),
      new THREE.MeshStandardMaterial({
        color: '#34d399',
        emissive: '#10b981',
        emissiveIntensity: 0.9,
        transparent: true,
        opacity: 0.8,
      })
    );
    ring1.rotation.x = Math.PI / 2.2;
    g.add(ring1);

    const orbColors = ['#34d399', '#38bdf8', '#fde68a', '#6ee7b7', '#a7f3d0', '#7dd3fc'];
    for (let i = 0; i < 6; i++) {
      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(0.055, 12, 10),
        new THREE.MeshStandardMaterial({
          color: orbColors[i],
          emissive: orbColors[i],
          emissiveIntensity: 0.85,
          roughness: 0.2,
        })
      );
      g.add(orb);
      this.meditateOrbs.push(orb);
    }
    return g;
  }

  private buildHazardArrow(): THREE.Group {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      color: '#fbbf24',
      emissive: '#f59e0b',
      emissiveIntensity: 1.2,
      roughness: 0.25,
    });
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.34, 4), mat);
    cone.rotation.z = -Math.PI / 2;
    g.add(cone);
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.12), mat);
    shaft.position.x = -0.2;
    g.add(shaft);
    return g;
  }

  spawnFloat(text: string, color: string): void {
    const tex = createFloatingLabelTexture(text, color);
    const mat = new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.position.set(
      (Math.random() - 0.5) * 0.9,
      1.68 + Math.random() * 0.2,
      0.65
    );
    sprite.scale.set(1.15, 0.36, 1);
    sprite.renderOrder = 25;
    this.busCabin.add(sprite);
    this.floats.push({ sprite, mat, tex, vy: 0.72, life: 0.95, maxLife: 0.95 });
  }

  resize(): void {
    const rect = this.container.getBoundingClientRect();
    this.width = Math.max(320, Math.floor(rect.width || window.innerWidth));
    this.height = Math.max(360, Math.floor(rect.height || window.innerHeight));
    const aspect = this.width / this.height;
    this.camera.aspect = aspect;
    // Pull camera back slightly on portrait mobile so cabin & Yeongho frame cleanly
    this.camera.fov = aspect < 0.85 ? 58 : aspect < 1.2 ? 52 : 46;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(this.width, this.height);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  }

  private sampleSky(progress: number) {
    const p = THREE.MathUtils.clamp(progress, 0, 1);
    let i = 0;
    while (i < SKY_PHASES.length - 2 && p > SKY_PHASES[i + 1].t) i++;
    const a = SKY_PHASES[i];
    const b = SKY_PHASES[i + 1];
    const t = (p - a.t) / Math.max(0.001, b.t - a.t);

    _colorA.set(a.bg).lerp(_colorB.set(b.bg), t);
    (this.scene.background as THREE.Color).copy(_colorA);

    _colorA.set(a.fog).lerp(_colorB.set(b.fog), t);
    this.fog.color.copy(_colorA);

    _colorA.set(a.keyColor).lerp(_colorB.set(b.keyColor), t);
    this.keyLight.color.copy(_colorA);
    this.keyLight.intensity = THREE.MathUtils.lerp(a.keyInt, b.keyInt, t);

    _colorA.set(a.hemiSky).lerp(_colorB.set(b.hemiSky), t);
    this.hemiLight.color.copy(_colorA);
    _colorA.set(a.hemiGround).lerp(_colorB.set(b.hemiGround), t);
    this.hemiLight.groundColor.copy(_colorA);
    this.hemiLight.intensity = THREE.MathUtils.lerp(a.hemiInt, b.hemiInt, t);

    _colorA.set(a.mtnFar).lerp(_colorB.set(b.mtnFar), t);
    this.mtnFarMat.color.copy(_colorA);
    _colorA.set(a.mtnNear).lerp(_colorB.set(b.mtnNear), t);
    this.mtnNearMat.color.copy(_colorA);

    return THREE.MathUtils.lerp(a.cabinInt, b.cabinInt, t);
  }

  render(state: RenderState, dt: number): void {
    if (this.disposed || this.contextLost) return;

    const progress = THREE.MathUtils.clamp(state.gameMinutes / state.targetMinutes, 0, 1);
    const cabinBaseInt = this.sampleSky(progress);

    // Subtle danger crimson interior mood pulse at >= 78% urge
    const urgeRatio = THREE.MathUtils.clamp(state.urge / 100, 0, 1);
    if (state.urge >= 78 && state.mode === 'PLAYING') {
      const pulse = 0.55 + Math.sin(state.animTime * 12) * 0.45;
      _colorA.set('#fde68a').lerp(_colorB.set('#fb7185'), ((state.urge - 78) / 22) * pulse * 0.85);
      this.cabinLight.color.copy(_colorA);
      this.cabinLight.intensity = cabinBaseInt + pulse * 0.8;
    } else {
      this.cabinLight.color.set('#fde68a');
      this.cabinLight.intensity = cabinBaseInt;
    }

    // Pine trees drifting extremely slowly (trapped in Daegwallyeong blizzard!)
    for (let i = 0; i < this.trees.length; i++) {
      const tree = this.trees[i];
      tree.x -= tree.speed * dt;
      if (tree.x < -22) tree.x = 22;
      _dummy.position.set(tree.x, tree.scale * 1.1 - 0.35, tree.z);
      _dummy.scale.set(tree.scale, tree.scale, tree.scale);
      _dummy.rotation.set(0, i * 0.7, 0);
      _dummy.updateMatrix();
      this.pineMesh.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(tree.x, tree.scale * 1.65 - 0.35, tree.z);
      _dummy.updateMatrix();
      this.pineCapMesh.setMatrixAt(i, _dummy.matrix);
    }
    this.pineMesh.instanceMatrix.needsUpdate = true;
    this.pineCapMesh.instanceMatrix.needsUpdate = true;

    // Stalled cars blinking hazards outside
    const hazardOn = Math.floor(state.animTime * 2.2) % 2 === 0;
    for (let i = 0; i < this.cars.length; i++) {
      const c = this.cars[i];
      c.x -= 0.14 * dt;
      if (c.x < -14) c.x = 14;
      c.group.position.x = c.x;
      c.hazardL.visible = hazardOn && i % 2 === 0;
      c.hazardR.visible = hazardOn && i % 2 === 0;
    }

    // Approaching rest stop sign after 07:30!
    if (progress > 0.78 || state.mode === 'CLEAR') {
      const approach = state.mode === 'CLEAR' ? 1 : THREE.MathUtils.clamp((progress - 0.78) / 0.22, 0, 1);
      this.restStopGroup.visible = true;
      this.restStopGroup.position.x = THREE.MathUtils.lerp(13.5, 2.35, approach);
      this.restStopGroup.position.z = THREE.MathUtils.lerp(-10.5, -5.2, approach);
      this.restLight.position.set(this.restStopGroup.position.x, 3.0, this.restStopGroup.position.z + 1.5);
      this.restLight.intensity = approach * 8.5;
      this.restSignTex.update(state.mode === 'CLEAR' ? '도착!' : `${Math.max(10, Math.round((1 - approach) * 1800))}m`);
    } else {
      this.restStopGroup.visible = false;
      this.restLight.intensity = 0;
    }

    // Overhead digital bus LED display update
    const minsClamped = Math.max(0, Math.min(state.targetMinutes, Math.floor(state.gameMinutes)));
    const hh = String(Math.floor(minsClamped / 60)).padStart(2, '0');
    const mm = String(minsClamped % 60).padStart(2, '0');
    if (state.mode === 'CLEAR') {
      this.ledTex.update(`도착! · ${hh}:${mm}`, '#34d399');
    } else if (state.mode === 'FAIL_ANIM' || state.mode === 'GAME_OVER') {
      this.ledTex.update(`긴급 정차 · ${hh}:${mm}`, '#fb7185');
    } else if (state.urge >= 80 && state.mode === 'PLAYING') {
      this.ledTex.update(`위험! · ${hh}:${mm}`, '#fb7185');
    } else {
      this.ledTex.update(`대관령 · ${hh}:${mm}`, '#fbbf24');
    }

    // Reset cutscene one-shot flags while playing / title
    if (state.mode === 'PLAYING' || state.mode === 'TITLE_MENU') {
      this.failShockSpawned = false;
      this.failSplashSpawned = false;
      this.failSilenceSpawned = false;
      this.clearConfettiSpawned = false;
    }

    // 3D Snowfall update (blizzard gust + open window!)
    const windBoost = (state.windowOpenTime > 0 ? 3.5 : 1.0) * (state.gustTime > 0 ? 2.2 : 1.0);
    for (let i = 0; i < this.snowSpeeds.length / 2; i++) {
      let x = this.snowPositions[i * 3] + this.snowSpeeds[i * 2] * dt * windBoost;
      let y = this.snowPositions[i * 3 + 1] + this.snowSpeeds[i * 2 + 1] * dt * (state.windowOpenTime > 0 ? 1.55 : 1);
      if (y < -1.0) {
        y = 9.0;
        x = (Math.random() - 0.5) * 26;
      }
      if (x < -14) x = 14;
      this.snowPositions[i * 3] = x;
      this.snowPositions[i * 3 + 1] = y;
    }
    this.snowGeo.attributes.position.needsUpdate = true;

    // Bus cabin sway, roll, bump, emergency brake pitch & camera shake
    this.busCabin.position.x = state.swayX * 0.015;
    this.busCabin.position.y = state.bumpOffset * 0.008;
    this.busCabin.rotation.z = state.rollAngle * 0.8 + (state.gustTime > 0 ? Math.sin(state.animTime * 9) * 0.035 : 0);
    this.busCabin.rotation.x = THREE.MathUtils.damp(this.busCabin.rotation.x, state.brakePitch, 8, dt);

    const shakeX = state.shakeTime > 0 ? (Math.random() - 0.5) * state.shakeMag * 0.015 : 0;
    const shakeY = state.shakeTime > 0 ? (Math.random() - 0.5) * state.shakeMag * 0.014 : 0;
    const aspect = this.width / this.height;
    const baseZ = aspect < 0.85 ? 4.35 : aspect < 1.2 ? 3.9 : 3.55;
    const clearPull = state.mode === 'CLEAR' ? 0.35 : 0;

    // Dramatic camera framing during FAIL_ANIM peeing cutscene
    let targetCamX = state.postureSmooth * 0.24 + shakeX;
    let targetCamY = 1.46 + shakeY + clearPull * 0.15;
    let targetCamZ = baseZ + clearPull;
    let targetLookY = 1.16;

    if (state.mode === 'FAIL_ANIM') {
      const p = state.failAnimProgress;
      if (p < 0.72) {
        // Zoom slightly closer and tilt slightly down to frame the slapstick puddle!
        targetCamX = 0.05;
        targetCamY = 1.32;
        targetCamZ = Math.max(2.95, baseZ - 0.65);
        targetLookY = 0.86;
      } else {
        targetCamX = 0.1;
        targetCamY = 1.42;
        targetCamZ = baseZ;
        targetLookY = 0.96;
      }
    } else if (state.mode === 'GAME_OVER') {
      targetCamX = 0.1;
      targetCamY = 1.42;
      targetCamZ = baseZ + 0.12;
      targetLookY = 0.98;
    }

    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, targetCamX, 5.5, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, targetCamY, 5.5, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, targetCamZ, 4.5, dt);
    this.camera.lookAt(state.postureSmooth * 0.12, targetLookY, -0.35);

    // Strap pendulum, curtain flutter, sliding window pane & bottle wobble
    this.strapPivot.rotation.z =
      Math.sin(state.animTime * 2.5) * 0.12 +
      state.rollAngle * 2.8 +
      (state.gustTime > 0 ? Math.sin(state.animTime * 11) * 0.25 : 0);
    this.curtainMesh.rotation.z = Math.sin(state.animTime * 3.0) * 0.05 + (state.windowOpenTime > 0 || state.gustTime > 0 ? -0.32 : 0);
    const paneTargetX = state.windowOpenTime > 0 ? 0.92 : 1.56;
    this.slidingPane.position.x = THREE.MathUtils.damp(this.slidingPane.position.x, paneTargetX, 10, dt);
    this.bottlePivot.rotation.z = state.rollAngle * 2.4 + (urgeRatio > 0.7 ? Math.sin(state.animTime * 20) * 0.035 : 0);

    // Floating musical notes during radio valley-water event
    if (state.radioTime > 0 && state.mode === 'PLAYING') {
      this.radioNoteTimer -= dt;
      if (this.radioNoteTimer <= 0) {
        this.radioNoteTimer = 0.52;
        this.spawnFloat(Math.random() > 0.5 ? '♪ 졸졸' : '♫ 쏴아', '#7dd3fc');
      }
    }

    // Neighbor passenger reactions (ramen / cider / phone / shock recoil!)
    const isFailScene = state.mode === 'FAIL_ANIM' || state.mode === 'GAME_OVER';
    this.neighborRamen.visible = !isFailScene && state.neighborAction === 'ramen' && state.neighborTimer > 0;
    this.neighborCider.visible = !isFailScene && state.neighborAction === 'cider' && state.neighborTimer > 0;
    this.neighborPhone.visible = !isFailScene && state.neighborAction === 'phone' && state.neighborTimer > 0;

    if (isFailScene && (state.mode === 'GAME_OVER' || state.failAnimProgress > 0.18)) {
      this.neighborGroup.position.x = THREE.MathUtils.damp(this.neighborGroup.position.x, 1.88, 7, dt);
      this.neighborHead.rotation.y = THREE.MathUtils.damp(this.neighborHead.rotation.y, -0.78, 8, dt);
      this.neighborHead.rotation.x = 0;
      this.neighborShockSprite.visible = state.mode === 'FAIL_ANIM' && state.failAnimProgress < 0.88;
    } else {
      this.neighborGroup.position.x = THREE.MathUtils.damp(this.neighborGroup.position.x, 1.52, 6, dt);
      this.neighborHead.rotation.y = THREE.MathUtils.damp(this.neighborHead.rotation.y, 0, 6, dt);
      this.neighborHead.rotation.x =
        state.neighborAction === 'sleep' ? 0.24 + Math.sin(state.animTime * 1.4) * 0.08 : 0;
      this.neighborShockSprite.visible = false;
    }

    // ----------------------------------------------------------------
    // Slapstick Peeing Cutscene Puddle, Ripple & Comic Arc Droplets!
    // ----------------------------------------------------------------
    if (isFailScene) {
      const fp = state.mode === 'GAME_OVER' ? 1 : state.failAnimProgress;
      if (fp > 0.05 && !this.failShockSpawned) {
        this.failShockSpawned = true;
        this.spawnFloat('앗...!!', '#fde047');
      }
      if (fp > 0.2 && !this.failSplashSpawned) {
        this.failSplashSpawned = true;
        this.spawnFloat('쏴아아아...', '#facc15');
      }
      if (fp > 0.72 && !this.failSilenceSpawned) {
        this.failSilenceSpawned = true;
        this.spawnFloat('...조용', '#94a3b8');
      }

      // Expanding glossy golden cartoon puddle under seat cushion
      const puddleScale = THREE.MathUtils.clamp((fp - 0.14) / 0.62, 0.01, 1);
      this.puddleMesh.visible = fp > 0.12;
      const sx = THREE.MathUtils.lerp(0.15, 1.38, puddleScale);
      const sz = THREE.MathUtils.lerp(0.15, 1.18, puddleScale);
      this.puddleMesh.scale.set(sx, sz, 1);

      // Expanding ripple ring on puddle while actively splashing
      if (state.mode === 'FAIL_ANIM' && fp > 0.16 && fp < 0.85) {
        this.puddleRing.visible = true;
        const rCycle = ((state.animTime * 2.1) % 1);
        const rScale = 0.5 + rCycle * 2.8;
        this.puddleRing.scale.set(rScale, rScale, 1);
        (this.puddleRing.material as THREE.MeshBasicMaterial).opacity = (1 - rCycle) * 0.75;
      } else {
        this.puddleRing.visible = false;
      }

      // Cartoon yellow arc droplets beneath seat edge
      const showDrops = state.mode === 'FAIL_ANIM' && fp > 0.15 && fp < 0.74;
      for (let i = 0; i < this.peeDrops.length; i++) {
        const d = this.peeDrops[i];
        d.mesh.visible = showDrops;
        if (showDrops) {
          const t = ((state.animTime * 3.2 + d.phase / (Math.PI * 2)) % 1);
          d.mesh.position.set(
            d.vx * t * 1.4,
            0.5 - t * 0.52 + Math.sin(t * Math.PI) * 0.08,
            0.22 + d.vz * t * 1.15
          );
        }
      }

      // Anime vertical blue gloom lines behind Yeongho's head
      this.gloomSprite.visible = fp > 0.4;
      this.gloomSprite.position.y = 1.62 - Math.sin(state.animTime * 2) * 0.03;
    } else {
      this.puddleMesh.visible = false;
      this.puddleRing.visible = false;
      this.gloomSprite.visible = false;
      for (const d of this.peeDrops) d.mesh.visible = false;
    }

    // ----------------------------------------------------------------
    // Victory WC → Neon Sign & Confetti Celebration!
    // ----------------------------------------------------------------
    this.wcSignMesh.visible = state.mode === 'CLEAR';
    if (state.mode === 'CLEAR') {
      this.wcSignMesh.position.x = THREE.MathUtils.damp(this.wcSignMesh.position.x, -1.6, 5, dt);
      if (!this.clearConfettiSpawned) {
        this.clearConfettiSpawned = true;
        for (const c of this.confetti) {
          c.mesh.visible = true;
          c.mesh.position.set((Math.random() - 0.5) * 0.6, 1.35, 0.2);
          c.vy = 1.6 + Math.random() * 1.8;
        }
      }
      for (const c of this.confetti) {
        c.vy -= 2.4 * dt;
        c.mesh.position.x += c.vx * dt;
        c.mesh.position.y += c.vy * dt;
        c.mesh.position.z += c.vz * dt;
        c.mesh.rotation.x += c.rx * dt;
        c.mesh.rotation.y += c.ry * dt;
        if (c.mesh.position.y < 0.05) {
          c.mesh.position.set((Math.random() - 0.5) * 1.4, 2.5, (Math.random() - 0.5) * 0.8);
          c.vy = 0.2;
        }
      }
    } else {
      for (const c of this.confetti) c.mesh.visible = false;
    }

    // ----------------------------------------------------------------
    // Yeongho 3D Character Animation & Dynamic Face Texture
    // ----------------------------------------------------------------
    const trembleFreq = urgeRatio > 0.78 ? 36 : urgeRatio > 0.55 ? 20 : 8;
    const trembleAmp =
      state.mode === 'PLAYING' && state.meditateTime <= 0
        ? urgeRatio > 0.78
          ? 0.032
          : urgeRatio > 0.55
            ? 0.016
            : 0.005
        : state.mode === 'FAIL_ANIM' && state.failAnimProgress < 0.45
          ? 0.028
          : 0.002;
    const trembleX = Math.sin(state.animTime * trembleFreq) * trembleAmp;
    const jumpY = state.mode === 'CLEAR' ? Math.abs(Math.sin(state.animTime * 7.5)) * 0.18 : 0;

    this.yeonghoRoot.position.x = state.postureSmooth * 0.34 + trembleX;
    this.yeonghoRoot.position.y = 0.54 + jumpY;
    this.yeonghoTorso.rotation.z = -state.postureSmooth * 0.16;

    // Squash & stretch on SPACE hold tap
    const sy = 1 - state.holdAnim * 0.08;
    const sx = 1 + state.holdAnim * 0.07;
    this.yeonghoTorso.scale.set(sx, sy, sx);

    // Legs: squeezing together with urge OR crossed tightly during F Leg-Cross skill!
    const squeeze = urgeRatio * 0.065 + state.holdAnim * 0.035;
    if (state.legCrossTime > 0 && state.mode === 'PLAYING') {
      this.leftLeg.position.x = THREE.MathUtils.damp(this.leftLeg.position.x, -0.08, 12, dt);
      this.leftLeg.rotation.z = THREE.MathUtils.damp(this.leftLeg.rotation.z, -0.18, 12, dt);
      this.rightLeg.position.x = THREE.MathUtils.damp(this.rightLeg.position.x, 0.02, 12, dt);
      this.rightLeg.position.y = THREE.MathUtils.damp(this.rightLeg.position.y, 0.14, 12, dt);
      this.rightLeg.rotation.z = THREE.MathUtils.damp(this.rightLeg.rotation.z, 0.42, 12, dt);
    } else {
      this.leftLeg.position.x = THREE.MathUtils.damp(this.leftLeg.position.x, -0.2 + squeeze, 12, dt);
      this.leftLeg.rotation.z = THREE.MathUtils.damp(this.leftLeg.rotation.z, 0, 12, dt);
      this.rightLeg.position.x = THREE.MathUtils.damp(this.rightLeg.position.x, 0.2 - squeeze, 12, dt);
      this.rightLeg.position.y = THREE.MathUtils.damp(this.rightLeg.position.y, 0.02, 12, dt);
      this.rightLeg.rotation.z = THREE.MathUtils.damp(this.rightLeg.rotation.z, 0, 12, dt);
    }

    // Arm choreography
    if (state.mode === 'CLEAR') {
      const wave = Math.sin(state.animTime * 10) * 0.35;
      this.leftArm.rotation.set(-2.3, 0, -0.35 + wave);
      this.rightArm.rotation.set(-2.3, 0, 0.35 - wave);
      this.coffeeCan.visible = false;
    } else if (state.mode === 'FAIL_ANIM' && state.failAnimProgress < 0.7) {
      // Hands fly up beside cheeks in comedic shock!
      this.leftArm.rotation.set(-1.75, 0.2, -0.22);
      this.rightArm.rotation.set(-1.75, -0.2, 0.22);
      this.coffeeCan.visible = false;
    } else if (state.mode === 'GAME_OVER' || state.mode === 'FAIL_ANIM') {
      // Defeated slumped arms
      this.leftArm.rotation.set(0.35, 0, 0.18);
      this.rightArm.rotation.set(0.35, 0, -0.18);
      this.coffeeCan.visible = false;
    } else if (state.meditateTime > 0) {
      this.leftArm.rotation.set(-0.65, 0.45, 0.32);
      this.rightArm.rotation.set(-0.65, -0.45, -0.32);
      this.coffeeCan.visible = false;
    } else if (state.coffeeSipAnim > 0) {
      this.leftArm.rotation.set(0.18 + state.holdAnim * 0.3, 0, 0);
      this.rightArm.rotation.set(-1.35 * state.coffeeSipAnim, -0.22, -0.18);
      this.coffeeCan.visible = true;
    } else {
      this.leftArm.rotation.set(0.18 + state.holdAnim * 0.35, 0, 0);
      this.rightArm.rotation.set(0.18 + state.holdAnim * 0.35, 0, 0);
      this.coffeeCan.visible = false;
    }

    // Hair bangs flutter on window open or blizzard gust
    this.hairBangs.rotation.z =
      0.08 + (state.windowOpenTime > 0 || state.gustTime > 0 ? Math.sin(state.animTime * 32) * 0.24 : 0);

    // Face mood & glasses fog
    let mood: FaceMood = 'calm';
    if (state.mode === 'CLEAR') mood = 'clear';
    else if (state.mode === 'FAIL_ANIM') mood = state.failAnimProgress < 0.28 ? 'shock' : 'cry';
    else if (state.mode === 'GAME_OVER') mood = 'fail';
    else if (state.meditateTime > 0) mood = 'meditate';
    else if (urgeRatio > 0.76 || state.holdAnim > 0.25) mood = 'strain';
    else if (urgeRatio > 0.56) mood = 'panic';
    else if (urgeRatio > 0.32) mood = 'worried';
    else if (Math.sin(state.animTime * 0.9) > 0.98) mood = 'blink';

    this.faceTex.update(mood, urgeRatio);

    const lensOpacity =
      state.mode === 'GAME_OVER' || (state.mode === 'FAIL_ANIM' && state.failAnimProgress > 0.65)
        ? 0.82
        : 0.14;
    this.glassLeftLens.opacity = lensOpacity;
    this.glassRightLens.opacity = lensOpacity;

    // Sweat drops & comic stress cross
    const showSweat = urgeRatio > 0.36 && state.mode === 'PLAYING' && state.meditateTime <= 0;
    this.sweatDrop1.visible = showSweat;
    this.sweatDrop2.visible = showSweat && urgeRatio > 0.72;
    if (showSweat) {
      this.sweatDrop1.position.y = 0.4 - ((state.animTime * 0.22) % 0.18);
      this.sweatDrop2.position.y = 0.4 - (((state.animTime * 0.25) + 0.09) % 0.18);
    }
    this.stressCross.visible = urgeRatio > 0.78 && state.mode === 'PLAYING' && state.meditateTime <= 0;
    if (this.stressCross.visible) {
      const sp = 1 + Math.sin(state.animTime * 18) * 0.18;
      this.stressCross.scale.set(sp, sp, sp);
    }

    // Floating cartoon droplet pressure icon beside Yeongho at >= 65% urge
    if (state.mode === 'PLAYING' && state.urge >= 65 && state.meditateTime <= 0) {
      this.dropletSprite.visible = true;
      this.dropletTex.update(state.urge);
      const bob = Math.sin(state.animTime * (state.urge >= 85 ? 24 : 10)) * 0.04;
      this.dropletSprite.position.set(this.yeonghoRoot.position.x - 0.78, 1.56 + bob, 0.45);
    } else {
      this.dropletSprite.visible = false;
    }

    // Meditation aura rings & orbs
    this.meditateGroup.visible = state.meditateTime > 0;
    if (this.meditateGroup.visible) {
      this.meditateGroup.rotation.y += dt * 1.4;
      for (let i = 0; i < this.meditateOrbs.length; i++) {
        const angle = state.animTime * 2.1 + (i * Math.PI * 2) / this.meditateOrbs.length;
        const orb = this.meditateOrbs[i];
        orb.position.set(Math.cos(angle) * 0.78, Math.sin(angle * 1.5) * 0.24, Math.sin(angle) * 0.65);
      }
    }

    // Coffee halo ring
    this.coffeeHalo.visible = state.coffeeBoostTime > 0;
    if (this.coffeeHalo.visible) {
      this.coffeeHalo.rotation.z += dt * 2.5;
      const hs = 1 + Math.sin(state.animTime * 12) * 0.05;
      this.coffeeHalo.scale.set(hs, hs, hs);
    }

    // 3D Hazard arrow beside shoulder
    if (state.pendingHazard && state.mode === 'PLAYING') {
      const safe = state.pendingHazard.event.safePosture;
      if (safe === -1 || safe === 1) {
        this.hazardArrow.visible = true;
        this.hazardArrow.position.set(safe * 0.92 + Math.sin(state.animTime * 16) * safe * 0.08, 1.32, 0.35);
        this.hazardArrow.rotation.z = safe === -1 ? Math.PI : 0;
      } else {
        this.hazardArrow.visible = false;
      }
    } else {
      this.hazardArrow.visible = false;
    }

    // Speech bubble sprite
    if (state.speechTimer > 0 && state.speechText && state.mode === 'PLAYING') {
      this.speechSprite.visible = true;
      this.speechTex.update(state.speechText);
      this.speechSprite.position.x = this.yeonghoRoot.position.x * 0.7;
      this.speechMat.opacity = Math.min(1, state.speechTimer / 0.35);
    } else {
      this.speechSprite.visible = false;
    }

    // Floating comic feedback sprites
    for (let i = this.floats.length - 1; i >= 0; i--) {
      const f = this.floats[i];
      f.life -= dt;
      f.sprite.position.y += f.vy * dt;
      f.mat.opacity = Math.max(0, Math.min(1, (f.life / f.maxLife) * 1.4));
      if (f.life <= 0) {
        this.busCabin.remove(f.sprite);
        f.mat.dispose();
        f.tex.dispose();
        this.floats.splice(i, 1);
      }
    }

    this.renderer.render(this.scene, this.camera);
  }

  getContext(): WebGL2RenderingContext {
    return this.renderer.getContext() as WebGL2RenderingContext;
  }

  dispose(): void {
    this.disposed = true;
    const canvas = this.renderer.domElement;
    canvas.removeEventListener('webglcontextlost', this.handleLost);
    canvas.removeEventListener('webglcontextrestored', this.handleRestored);

    for (const f of this.floats) {
      f.mat.dispose();
      f.tex.dispose();
    }
    this.floats = [];
    this.envRT.dispose();
    this.faceTex.texture.dispose();
    this.speechTex.texture.dispose();
    this.restSignTex.texture.dispose();
    this.ledTex.texture.dispose();
    this.dropletTex.texture.dispose();

    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material?.dispose();
        }
      }
    });

    this.renderer.dispose();
    if (canvas.parentElement === this.container) {
      this.container.removeChild(canvas);
    }
  }
}
