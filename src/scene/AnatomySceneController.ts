import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  FACE_HOTSPOTS,
  MODE_CAMERA_PRESETS,
  type AppMode,
  type CameraPreset,
  type LightSourceType,
  type SoundSourceType,
} from '../data/anatomyContent';
import { createProceduralTextures, type ProceduralTextures } from './textures';
import { buildHumanHeadModel, type HumanHeadBundle } from './models/humanHeadModel';
import { buildVisionMechanism, type VisionMechanismBundle } from './models/visionMechanism';
import { buildHearingMechanism, type HearingMechanismBundle } from './models/hearingMechanism';

export interface SceneSimulationState {
  mode: AppMode;
  isPlaying: boolean;
  autoRotate: boolean;
  cutawayAmount: number; // 0..1
  eyeCutaway: boolean;
  earCutaway: boolean;
  cochleaCutaway: boolean;
  lightIntensity: number; // 0.1..1.0
  objectDistance: number; // 0..1
  lightSource: LightSourceType;
  soundFrequency: number; // 200..1200
  soundAmplitude: number; // 0.2..1.0
  soundSource: SoundSourceType;
  highlightKey: string | null;
  selectedOrganId: string | null;
  calloutWorldPos: [number, number, number] | null;
  showLabels: boolean;
}

export interface ProjectedLabel {
  x: number;
  y: number;
  visible: boolean;
}

export interface SceneCallbacks {
  onSelectModeFrom3D: (mode: 'mata' | 'telinga') => void;
  onSelectOrganFrom3D: (organId: string) => void;
  onUpdateProjections: (
    hotspots: Record<'mata' | 'telinga', ProjectedLabel>,
    callout: ProjectedLabel
  ) => void;
  onContextLost?: () => void;
  onContextRestored?: () => void;
}

// Pre-allocated scratch math objects (Zero GC inside render loop)
const _projVec = new THREE.Vector3();
const _zoomDir = new THREE.Vector3();
const _pointerNdc = new THREE.Vector2();
const _curCamOffset = new THREE.Vector3();
const _tgtCamOffset = new THREE.Vector3();
const _curSph = new THREE.Spherical();
const _tgtSph = new THREE.Spherical();

function detectMobileDevice(): boolean {
  if (typeof window === 'undefined') return false;
  const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const narrow = window.innerWidth <= 900;
  const mobileUa = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
  return coarse || mobileUa || narrow;
}

function inspectIsSoftwareRenderer(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export class AnatomySceneController {
  private container: HTMLDivElement;
  private callbacks: SceneCallbacks;
  private isSoftwareGl: boolean;
  private isMobile: boolean;
  private minFrameIntervalMs: number;
  private lastRenderTimeMs = 0;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private textures: ProceduralTextures;

  private headModel: HumanHeadBundle;
  private visionModel: VisionMechanismBundle;
  private hearingModel: HearingMechanismBundle;
  private allOrganMeshes: THREE.Object3D[] = [];

  private raycaster = new THREE.Raycaster();
  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;
  private pageHidden = false;
  private loopScheduled = false;
  private wakeUntilMs = 0;

  // Smooth camera transition targets
  private transitionActive = false;
  private targetCamPos = new THREE.Vector3(...MODE_CAMERA_PRESETS.wajah.position);
  private targetLookAt = new THREE.Vector3(...MODE_CAMERA_PRESETS.wajah.target);

  // Smooth interpolations
  private currentCutaway = 0;
  private currentComparisonBlend = 0;

  private state: SceneSimulationState = {
    mode: 'wajah',
    isPlaying: true,
    autoRotate: false,
    cutawayAmount: 0,
    eyeCutaway: true,
    earCutaway: true,
    cochleaCutaway: false,
    lightIntensity: 0.78,
    objectDistance: 0.48,
    lightSource: 'pantulan',
    soundFrequency: 440,
    soundAmplitude: 0.62,
    soundSource: 'lonceng',
    highlightKey: null,
    selectedOrganId: null,
    calloutWorldPos: null,
    showLabels: true,
  };

  private pointerDownPos = { x: 0, y: 0 };
  private lastHoverCheck = 0;

  private hotspotProj: Record<'mata' | 'telinga', ProjectedLabel> = {
    mata: { x: 0, y: 0, visible: false },
    telinga: { x: 0, y: 0, visible: false },
  };
  private calloutProj: ProjectedLabel = { x: 0, y: 0, visible: false };

  constructor(container: HTMLDivElement, callbacks: SceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isMobile = detectMobileDevice();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    // 1. Single lightweight WebGLRenderer (NEVER create a second throwaway probe context!)
    try {
      this.renderer = new THREE.WebGLRenderer({
        antialias: !this.isMobile,
        alpha: false,
        stencil: false,
        powerPreference: this.isMobile ? 'low-power' : 'default',
        failIfMajorPerformanceCaveat: false,
      });
    } catch {
      // Safe fallback if antialias or powerPreference option is rejected by a driver
      this.renderer = new THREE.WebGLRenderer({
        antialias: false,
        stencil: false,
      });
    }

    const gl = this.renderer.getContext();
    this.isSoftwareGl = inspectIsSoftwareRenderer(gl);
    // Cap frame rate gently on mobile (30fps) and software GL (20fps) so UI & touch stay instant
    this.minFrameIntervalMs = this.isSoftwareGl ? 50 : this.isMobile ? 32 : 0;

    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.shadowMap.enabled = false;

    const maxDpr = this.isSoftwareGl || this.isMobile ? 1.0 : 1.5;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    this.renderer.setSize(width, height);
    this.renderer.domElement.className = 'w-full h-full block touch-canvas';
    container.appendChild(this.renderer.domElement);

    // 2. Clean dark museum backdrop (NO heavy PMREM/RoomEnvironment cubemap generation!)
    const bgHex = '#0b111c';
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(bgHex);

    // 3. Camera
    this.camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 30);
    this.camera.position.set(...MODE_CAMERA_PRESETS.wajah.position);

    // 4. OrbitControls (1-finger drag rotate, 2-finger pinch zoom, scroll zoom, safe distance clamping)
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(...MODE_CAMERA_PRESETS.wajah.target);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.08;
    this.controls.enableRotate = true;
    this.controls.enableZoom = true;
    this.controls.enablePan = true;
    this.controls.rotateSpeed = 0.78;
    this.controls.zoomSpeed = 0.95;
    this.controls.panSpeed = 0.6;
    this.controls.autoRotate = false;
    this.controls.autoRotateSpeed = 1.4;
    this.controls.minDistance = 0.74;
    this.controls.maxDistance = 7.4;
    this.controls.maxPolarAngle = Math.PI * 0.64;
    this.controls.minPolarAngle = Math.PI * 0.14;
    this.controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_PAN,
    };
    this.controls.addEventListener('start', this.onControlsStart);
    this.controls.addEventListener('change', this.onControlsChange);
    this.controls.update();

    // 5. Fast 3-Point Studio Lighting Rig (Replaces expensive IBL/PMREM cleanly!)
    const hemiFill = new THREE.HemisphereLight('#d4e6ff', '#273144', 0.95);
    this.scene.add(hemiFill);

    const keyLight = new THREE.DirectionalLight('#fff5ea', 1.25);
    keyLight.position.set(3.2, 4.4, 3.8);
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#7dd3fc', 0.72);
    rimLight.position.set(-3.2, 2.6, -3.2);
    this.scene.add(rimLight);

    // Soft back-right fill so rear & 3/4-back hair contours stay legible without harsh specular glare
    const backFill = new THREE.DirectionalLight('#e6edf7', 0.58);
    backFill.position.set(2.8, 2.5, -3.4);
    this.scene.add(backFill);

    const frontFill = new THREE.DirectionalLight('#e2e8f0', 0.35);
    frontFill.position.set(-2.0, 1.0, 2.6);
    this.scene.add(frontFill);

    // Subtle studio floor horizon disc
    const floorDisc = new THREE.Mesh(
      new THREE.CircleGeometry(10, 24),
      new THREE.MeshBasicMaterial({ color: '#0e1624' })
    );
    floorDisc.rotation.x = -Math.PI / 2;
    floorDisc.position.y = -0.004;
    this.scene.add(floorDisc);

    // 6. Lightweight Procedural Textures & 3D Anatomical Models
    this.textures = createProceduralTextures();

    this.headModel = buildHumanHeadModel(this.textures);
    this.visionModel = buildVisionMechanism(this.textures);
    this.hearingModel = buildHearingMechanism(this.textures);

    this.scene.add(this.headModel.group);
    this.scene.add(this.visionModel.group);
    this.scene.add(this.hearingModel.group);

    this.allOrganMeshes = [
      ...this.visionModel.clickableMeshes,
      ...this.hearingModel.clickableMeshes,
    ];

    // 7. Bind events
    window.addEventListener('resize', this.onResize);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    dom.addEventListener('pointerup', this.onPointerUp);
    if (!this.isMobile) {
      dom.addEventListener('pointermove', this.onPointerMove);
    }
    dom.addEventListener('webglcontextlost', this.onWebGLContextLost);
    dom.addEventListener('webglcontextrestored', this.onWebGLContextRestored);

    // 8. Start on-demand wake loop
    this.clock.start();
    this.wakeLoop(1200);
  }

  private wakeLoop(holdMs = 900) {
    if (this.disposed || this.pageHidden) return;
    const targetUntil = performance.now() + holdMs;
    if (targetUntil > this.wakeUntilMs) {
      this.wakeUntilMs = targetUntil;
    }
    if (!this.loopScheduled) {
      this.loopScheduled = true;
      this.clock.getDelta();
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  public updateState(next: Partial<SceneSimulationState>) {
    this.state = { ...this.state, ...next };
    this.controls.autoRotate = this.state.autoRotate;
    this.wakeLoop(1400);
  }

  public flyToPreset(preset: CameraPreset) {
    this.targetCamPos.set(...preset.position);
    this.targetLookAt.set(...preset.target);
    this.transitionActive = true;
    this.wakeLoop(1600);
  }

  public zoomByFactor(factor: number) {
    this.transitionActive = false;
    _zoomDir.subVectors(this.camera.position, this.controls.target);
    const currentDist = _zoomDir.length();
    const nextDist = THREE.MathUtils.clamp(
      currentDist * factor,
      this.controls.minDistance,
      this.controls.maxDistance
    );
    _zoomDir.normalize().multiplyScalar(nextDist);
    this.targetCamPos.copy(this.controls.target).add(_zoomDir);
    this.targetLookAt.copy(this.controls.target);
    this.transitionActive = true;
    this.wakeLoop(1200);
  }

  private onControlsStart = () => {
    this.transitionActive = false;
    this.wakeLoop(1200);
  };

  private onControlsChange = () => {
    this.wakeLoop(800);
  };

  private onVisibilityChange = () => {
    this.pageHidden = document.hidden;
    if (!this.pageHidden && !this.disposed) {
      this.wakeLoop(1000);
    }
  };

  private onResize = () => {
    if (this.disposed) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    if (width <= 0 || height <= 0) return;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    const maxDpr = this.isSoftwareGl || this.isMobile ? 1.0 : 1.5;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    this.wakeLoop(600);
  };

  private onPointerDown = (e: PointerEvent) => {
    this.pointerDownPos.x = e.clientX;
    this.pointerDownPos.y = e.clientY;
  };

  private onPointerUp = (e: PointerEvent) => {
    const dx = e.clientX - this.pointerDownPos.x;
    const dy = e.clientY - this.pointerDownPos.y;
    if (dx * dx + dy * dy > 81) return; // Drag gesture, not tap

    if (this.state.mode === 'wajah') {
      const hitMode = this.raycastFaceHotspots(e.clientX, e.clientY);
      if (hitMode) {
        this.callbacks.onSelectModeFrom3D(hitMode);
        return;
      }
    }

    if (this.state.mode !== 'wajah') {
      const organId = this.raycastOrgans(e.clientX, e.clientY);
      if (organId) {
        this.callbacks.onSelectOrganFrom3D(organId);
      }
    }
  };

  private onPointerMove = (e: PointerEvent) => {
    const now = performance.now();
    if (now - this.lastHoverCheck < 90) return;
    this.lastHoverCheck = now;

    if (this.state.mode === 'wajah') {
      const hitMode = this.raycastFaceHotspots(e.clientX, e.clientY);
      this.renderer.domElement.style.cursor = hitMode ? 'pointer' : 'grab';
    } else {
      const hitOrgan = this.raycastOrgans(e.clientX, e.clientY);
      this.renderer.domElement.style.cursor = hitOrgan ? 'pointer' : 'grab';
    }
  };

  private setPointerNdc(clientX: number, clientY: number) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    _pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    _pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  }

  private raycastFaceHotspots(clientX: number, clientY: number): 'mata' | 'telinga' | null {
    this.setPointerNdc(clientX, clientY);
    this.raycaster.layers.set(1);
    this.raycaster.setFromCamera(_pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.headModel.clickTargets, false);
    if (hits.length > 0) {
      const targetMode = hits[0].object.userData?.targetMode;
      if (targetMode === 'mata' || targetMode === 'telinga') {
        return targetMode;
      }
    }
    return null;
  }

  private raycastOrgans(clientX: number, clientY: number): string | null {
    this.setPointerNdc(clientX, clientY);
    this.raycaster.layers.set(2);
    this.raycaster.setFromCamera(_pointerNdc, this.camera);

    let candidates: THREE.Object3D[] = this.allOrganMeshes;
    if (this.state.mode === 'mata' || this.state.mode === 'cahaya') {
      candidates = this.visionModel.clickableMeshes;
    } else if (this.state.mode === 'telinga' || this.state.mode === 'bunyi') {
      candidates = this.hearingModel.clickableMeshes;
    }

    const hits = this.raycaster.intersectObjects(candidates, false);
    for (let i = 0; i < hits.length; i++) {
      const obj = hits[i].object;
      if (!obj.visible) continue;
      let parent = obj.parent;
      let isVis = true;
      while (parent) {
        if (!parent.visible) {
          isVis = false;
          break;
        }
        parent = parent.parent;
      }
      if (!isVis) continue;
      const organId = obj.userData?.organId;
      if (typeof organId === 'string') {
        return organId;
      }
    }
    return null;
  }

  private onWebGLContextLost = (e: Event) => {
    e.preventDefault();
    this.callbacks.onContextLost?.();
  };

  private onWebGLContextRestored = () => {
    this.callbacks.onContextRestored?.();
    this.wakeLoop(1200);
  };

  private projectPointToScreen(
    worldCoords: [number, number, number],
    width: number,
    height: number,
    out: ProjectedLabel
  ) {
    _projVec.set(worldCoords[0], worldCoords[1], worldCoords[2]);
    _projVec.project(this.camera);
    const inFront = _projVec.z >= -1 && _projVec.z <= 1;
    out.x = (_projVec.x * 0.5 + 0.5) * width;
    out.y = (-_projVec.y * 0.5 + 0.5) * height;
    out.visible =
      inFront && out.x >= 20 && out.x <= width - 20 && out.y >= 48 && out.y <= height - 48;
  }

  private tick = (nowMs: number) => {
    this.loopScheduled = false;
    if (this.disposed || this.pageHidden) return;

    // Gentle FPS cap on mobile/software GL to keep browser UI & touch silky-responsive
    if (this.minFrameIntervalMs > 0 && nowMs - this.lastRenderTimeMs < this.minFrameIntervalMs) {
      this.loopScheduled = true;
      this.frameId = requestAnimationFrame(this.tick);
      return;
    }
    this.lastRenderTimeMs = nowMs;

    const rawDelta = this.clock.getDelta();
    const delta = Math.min(rawDelta, 0.1);
    const elapsed = this.clock.getElapsedTime();

    // 1. Smooth cinematic spherical orbit camera transition (orbits cleanly around head)
    if (this.transitionActive) {
      const k = 6.2;
      const alpha = 1 - Math.exp(-k * delta);

      _curCamOffset.subVectors(this.camera.position, this.controls.target);
      _tgtCamOffset.subVectors(this.targetCamPos, this.targetLookAt);

      this.controls.target.x = THREE.MathUtils.damp(
        this.controls.target.x,
        this.targetLookAt.x,
        k,
        delta
      );
      this.controls.target.y = THREE.MathUtils.damp(
        this.controls.target.y,
        this.targetLookAt.y,
        k,
        delta
      );
      this.controls.target.z = THREE.MathUtils.damp(
        this.controls.target.z,
        this.targetLookAt.z,
        k,
        delta
      );

      _curSph.setFromVector3(_curCamOffset);
      _tgtSph.setFromVector3(_tgtCamOffset);

      let dTheta = _tgtSph.theta - _curSph.theta;
      while (dTheta > Math.PI) dTheta -= Math.PI * 2;
      while (dTheta < -Math.PI) dTheta += Math.PI * 2;
      // When rotating ~180 deg between front and rear, consistently orbit via the +X (ear) side
      if (Math.abs(dTheta) > Math.PI * 0.92 && _curSph.theta >= -0.35 && _curSph.theta <= 0.35) {
        dTheta = Math.abs(dTheta);
      }

      _curSph.theta += dTheta * alpha;
      _curSph.phi = THREE.MathUtils.damp(_curSph.phi, _tgtSph.phi, k, delta);
      _curSph.radius = THREE.MathUtils.damp(_curSph.radius, _tgtSph.radius, k, delta);
      _curSph.makeSafe();

      _curCamOffset.setFromSpherical(_curSph);
      this.camera.position.copy(this.controls.target).add(_curCamOffset);

      if (
        this.camera.position.distanceToSquared(this.targetCamPos) < 0.0005 &&
        this.controls.target.distanceToSquared(this.targetLookAt) < 0.0005
      ) {
        this.camera.position.copy(this.targetCamPos);
        this.controls.target.copy(this.targetLookAt);
        this.transitionActive = false;
      }
    }

    this.controls.update();

    // 2. Smooth cutaway & side-by-side comparison transitions
    this.currentCutaway = THREE.MathUtils.damp(
      this.currentCutaway,
      this.state.cutawayAmount,
      6.5,
      delta
    );
    const targetComp = this.state.mode === 'perbandingan' ? 1 : 0;
    this.currentComparisonBlend = THREE.MathUtils.damp(
      this.currentComparisonBlend,
      targetComp,
      6.0,
      delta
    );

    this.headModel.setComparisonBlend(this.currentComparisonBlend);
    this.headModel.setCutaway(this.currentCutaway);
    this.headModel.updateIdle(elapsed, this.state.mode, this.state.highlightKey);

    const showLightRays =
      this.state.mode === 'cahaya' || this.state.mode === 'perbandingan';
    const showSoundWaves =
      this.state.mode === 'bunyi' || this.state.mode === 'perbandingan';

    const eyeActiveForHighlight =
      this.state.mode === 'mata' ||
      this.state.mode === 'cahaya' ||
      this.state.mode === 'jelajah' ||
      this.state.mode === 'transparan' ||
      this.state.mode === 'perbandingan';

    const earActiveForHighlight =
      this.state.mode === 'telinga' ||
      this.state.mode === 'bunyi' ||
      this.state.mode === 'jelajah' ||
      this.state.mode === 'transparan' ||
      this.state.mode === 'perbandingan';

    const allowEyeCutaway =
      eyeActiveForHighlight || this.currentCutaway > 0.08;

    // 3. Update Vision & Hearing mechanisms
    this.visionModel.update({
      elapsed,
      delta,
      isPlaying: this.state.isPlaying,
      showLightRays,
      eyeCutaway: allowEyeCutaway && this.state.eyeCutaway,
      lightIntensity: this.state.lightIntensity,
      objectDistance: this.state.objectDistance,
      lightSource: this.state.lightSource,
      highlightKey: this.state.mode === 'cahaya' ? this.state.highlightKey : null,
      selectedOrganId: eyeActiveForHighlight ? this.state.selectedOrganId : null,
      cutawayAmount: this.currentCutaway,
      comparisonBlend: this.currentComparisonBlend,
    });

    this.hearingModel.update({
      elapsed,
      delta,
      isPlaying: this.state.isPlaying,
      showSoundWaves,
      earCutaway: this.state.earCutaway,
      cochleaCutaway: this.state.cochleaCutaway,
      soundFrequency: this.state.soundFrequency,
      soundAmplitude: this.state.soundAmplitude,
      soundSource: this.state.soundSource,
      highlightKey: this.state.mode === 'bunyi' ? this.state.highlightKey : null,
      selectedOrganId: earActiveForHighlight ? this.state.selectedOrganId : null,
      cutawayAmount: this.currentCutaway,
      comparisonBlend: this.currentComparisonBlend,
    });

    // 4. Render frame
    this.renderer.render(this.scene, this.camera);

    // 5. Project 3D Face Hotspots & Active Callout into DOM screen coords
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;

    for (const hs of FACE_HOTSPOTS) {
      this.projectPointToScreen(hs.position, width, height, this.hotspotProj[hs.mode]);
      if (this.state.mode !== 'wajah' || !this.state.showLabels) {
        this.hotspotProj[hs.mode].visible = false;
      }
    }

    if (
      this.state.calloutWorldPos &&
      this.state.mode !== 'wajah' &&
      this.state.mode !== 'perbandingan' &&
      this.state.showLabels
    ) {
      this.projectPointToScreen(this.state.calloutWorldPos, width, height, this.calloutProj);
    } else {
      this.calloutProj.visible = false;
    }

    this.callbacks.onUpdateProjections(this.hotspotProj, this.calloutProj);

    // 6. On-demand loop scheduling (sleeps completely when idle to keep devices cool & responsive)
    const isAnimatedMode =
      (this.state.mode === 'cahaya' ||
        this.state.mode === 'bunyi' ||
        this.state.mode === 'perbandingan') &&
      this.state.isPlaying;
    const needsContinuousAnim =
      isAnimatedMode ||
      this.state.autoRotate ||
      this.transitionActive ||
      Math.abs(this.currentCutaway - this.state.cutawayAmount) > 0.004 ||
      Math.abs(this.currentComparisonBlend - targetComp) > 0.004 ||
      performance.now() < this.wakeUntilMs;

    if (needsContinuousAnim) {
      this.loopScheduled = true;
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);

    window.removeEventListener('resize', this.onResize);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    dom.removeEventListener('pointerup', this.onPointerUp);
    dom.removeEventListener('pointermove', this.onPointerMove);
    dom.removeEventListener('webglcontextlost', this.onWebGLContextLost);
    dom.removeEventListener('webglcontextrestored', this.onWebGLContextRestored);

    this.controls.removeEventListener('start', this.onControlsStart);
    this.controls.removeEventListener('change', this.onControlsChange);
    this.controls.dispose();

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

    this.textures.dispose();
    this.renderer.dispose();
    if (dom.parentNode === this.container) {
      this.container.removeChild(dom);
    }
  }
}
