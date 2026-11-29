import * as THREE from 'three';
import { buildSculptedPinna } from './humanHeadModel';
import type { ProceduralTextures } from '../textures';
import type { SoundSourceType } from '../../data/anatomyContent';

export interface HearingUpdateParams {
  elapsed: number;
  delta: number;
  isPlaying: boolean;
  showSoundWaves: boolean;
  earCutaway: boolean;
  cochleaCutaway: boolean;
  soundFrequency: number; // 200 .. 1600 Hz
  soundAmplitude: number; // 0.2 .. 1.0
  soundSource: SoundSourceType;
  highlightKey: string | null;
  selectedOrganId: string | null;
  cutawayAmount: number;
  comparisonBlend: number;
}

export interface HearingMechanismBundle {
  group: THREE.Group;
  clickableMeshes: THREE.Object3D[];
  update: (params: HearingUpdateParams) => void;
}

const _dummy = new THREE.Object3D();
const _vPos = new THREE.Vector3();
const _vNormal = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _emissiveZero = new THREE.Color(0x000000);
const _emissiveAmber = new THREE.Color('#f59e0b');
const _emissiveCyan = new THREE.Color('#38bdf8');
const _emissiveViolet = new THREE.Color('#c084fc');

export const EAR_ORIGIN = new THREE.Vector3(0.84, 1.56, -0.04);
const COMP_POS = new THREE.Vector3(0.84, 1.56, 0.1);

function tagClickable(obj: THREE.Object3D, organId: string, bucket: THREE.Object3D[]) {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.userData.organId = organId;
      child.layers.enable(2);
      bucket.push(child);
    }
  });
}

/**
 * Interconnected 3D Ear Anatomy & Hearing Mechanism for IPAS Kelas 5 SD:
 * - Sculpted multi-ridge Pinna + curved auditory canal
 * - Conical translucent Eardrum with subtle membrane vibration
 * - Interconnected sculpted Ossicles: Martil (Maleus), Landasan (Inkus), Sanggurdi (Stapes)
 * - 2.5-turn tapered spiral Cochlea with cutaway fluid waves & internal hair cells
 * - Vestibula + 3 orthogonal interconnected Semicircular Canals + Auditory Nerve impulses
 * - 4 selectable 3D Sound Sources: Lonceng, Speaker, Drum, Penggaris Bergetar
 */
export function buildHearingMechanism(textures: ProceduralTextures): HearingMechanismBundle {
  const root = new THREE.Group();
  root.name = 'HearingMechanismRoot';
  root.position.copy(EAR_ORIGIN);

  const clickableMeshes: THREE.Object3D[] = [];

  const toLocal = (wx: number, wy: number, wz: number) =>
    new THREE.Vector3(wx - EAR_ORIGIN.x, wy - EAR_ORIGIN.y, wz - EAR_ORIGIN.z);

  // =========================================================================
  // 1. RIGHT OUTER EAR (PINNA / DAUN TELINGA)
  // =========================================================================
  const pinnaMat = new THREE.MeshPhongMaterial({
    color: '#ffffff',
    map: textures.skinTone,
    bumpMap: textures.skinBump,
    bumpScale: 0.0045,
    specular: '#3d271c',
    shininess: 11,
    emissive: '#000000',
    transparent: true,
    opacity: 1.0,
    depthWrite: true,
  });

  const rightPinna = buildSculptedPinna(pinnaMat, 1);
  tagClickable(rightPinna, 'daun_telinga', clickableMeshes);
  root.add(rightPinna);

  // =========================================================================
  // 2. 4 SELECTABLE 3D SOUND SOURCES (Lonceng, Speaker, Drum, Penggaris) + WAVES
  // =========================================================================
  const soundWavesGroup = new THREE.Group();
  soundWavesGroup.visible = false;
  root.add(soundWavesGroup);

  const sourceAnchor = new THREE.Group();
  sourceAnchor.position.set(0.86, 0.04, 0.0);
  soundWavesGroup.add(sourceAnchor);

  // --- 2A. Lonceng (3D Golden Bell) ---
  const bellGroup = new THREE.Group();
  const bellGoldMat = new THREE.MeshPhongMaterial({
    color: '#fbbf24',
    specular: '#fef08a',
    shininess: 95,
    emissive: '#d97706',
    emissiveIntensity: 0.35,
    transparent: true,
    opacity: 0.0,
  });
  const bellHandleMat = new THREE.MeshLambertMaterial({
    color: '#475569',
    transparent: true,
    opacity: 0.0,
  });
  const bellDome = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.09, 0.13, 16, 1, false),
    bellGoldMat
  );
  bellDome.position.y = -0.02;
  bellGroup.add(bellDome);
  const bellRim = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.011, 7, 18), bellGoldMat);
  bellRim.rotation.x = Math.PI / 2;
  bellRim.position.y = -0.085;
  bellGroup.add(bellRim);
  const bellTop = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), bellGoldMat);
  bellTop.position.y = 0.045;
  bellGroup.add(bellTop);
  const bellHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.09, 8), bellHandleMat);
  bellHandle.position.y = 0.105;
  bellGroup.add(bellHandle);
  const bellClapper = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), bellHandleMat);
  bellClapper.position.y = -0.095;
  bellGroup.add(bellClapper);
  sourceAnchor.add(bellGroup);

  // --- 2B. Speaker (3D Cabinet + Pulsing Woofer Cone) ---
  const speakerGroup = new THREE.Group();
  const speakerBoxMat = new THREE.MeshPhongMaterial({
    color: '#1e293b',
    specular: '#64748b',
    shininess: 40,
    transparent: true,
    opacity: 0.0,
  });
  const speakerConeMat = new THREE.MeshPhongMaterial({
    color: '#f59e0b',
    emissive: '#d97706',
    emissiveIntensity: 0.3,
    transparent: true,
    opacity: 0.0,
  });
  const speakerBox = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 0.16), speakerBoxMat);
  speakerGroup.add(speakerBox);
  const speakerRing = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.008, 8, 18), speakerConeMat);
  speakerRing.rotation.y = Math.PI / 2;
  speakerRing.position.set(-0.072, -0.02, 0);
  speakerGroup.add(speakerRing);
  const speakerCone = new THREE.Mesh(new THREE.ConeGeometry(0.056, 0.032, 16), speakerConeMat);
  speakerCone.rotation.z = -Math.PI / 2;
  speakerCone.position.set(-0.075, -0.02, 0);
  speakerGroup.add(speakerCone);
  const speakerTweeter = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), speakerConeMat);
  speakerTweeter.position.set(-0.072, 0.075, 0);
  speakerGroup.add(speakerTweeter);
  sourceAnchor.add(speakerGroup);

  // --- 2C. Drum (3D Drum + Vibrating Head + Bouncing Drumstick) ---
  const drumGroup = new THREE.Group();
  const drumShellMat = new THREE.MeshPhongMaterial({
    color: '#ef4444',
    specular: '#fca5a5',
    shininess: 55,
    transparent: true,
    opacity: 0.0,
  });
  const drumHeadMat = new THREE.MeshPhongMaterial({
    color: '#fef3c7',
    emissive: '#f59e0b',
    emissiveIntensity: 0.2,
    transparent: true,
    opacity: 0.0,
  });
  const drumStickMat = new THREE.MeshLambertMaterial({
    color: '#d6a468',
    transparent: true,
    opacity: 0.0,
  });
  const drumBody = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.13, 18), drumShellMat);
  drumGroup.add(drumBody);
  const drumHead = new THREE.Mesh(new THREE.CylinderGeometry(0.114, 0.114, 0.012, 18), drumHeadMat);
  drumHead.position.y = 0.068;
  drumGroup.add(drumHead);
  const drumStickGroup = new THREE.Group();
  drumStickGroup.position.set(0.07, 0.14, 0.0);
  const drumStick = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.008, 0.2, 8), drumStickMat);
  drumStick.rotation.z = Math.PI * 0.36;
  drumStick.position.set(-0.05, -0.02, 0);
  drumStickGroup.add(drumStick);
  const stickTip = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), drumStickMat);
  stickTip.position.set(-0.12, -0.065, 0);
  drumStickGroup.add(stickTip);
  drumGroup.add(drumStickGroup);
  sourceAnchor.add(drumGroup);

  // --- 2D. Penggaris Bergetar (Clamped Mini Table Edge + Vibrating Ruler) ---
  const rulerGroup = new THREE.Group();
  const blockMat = new THREE.MeshLambertMaterial({
    color: '#475569',
    transparent: true,
    opacity: 0.0,
  });
  const rulerMat = new THREE.MeshPhongMaterial({
    color: '#38bdf8',
    emissive: '#0284c7',
    emissiveIntensity: 0.35,
    specular: '#e0f2fe',
    shininess: 80,
    transparent: true,
    opacity: 0.0,
  });
  const tableBlock = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.12), blockMat);
  tableBlock.position.set(0.08, -0.045, 0);
  rulerGroup.add(tableBlock);
  const rulerPivot = new THREE.Group();
  rulerPivot.position.set(0.03, 0.005, 0);
  const rulerBlade = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.01, 0.045), rulerMat);
  rulerBlade.position.set(-0.11, 0, 0);
  rulerPivot.add(rulerBlade);
  rulerGroup.add(rulerPivot);
  sourceAnchor.add(rulerGroup);

  // Sound Wave Rings & Longitudinal Air Particles
  const WAVE_RINGS = 7;
  const waveRingMeshes: THREE.Mesh[] = [];
  const waveRingMats: THREE.MeshBasicMaterial[] = [];
  const sharedRingGeo = new THREE.TorusGeometry(0.16, 0.0075, 6, 20);

  for (let i = 0; i < WAVE_RINGS; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: '#f59e0b',
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(sharedRingGeo, mat);
    ring.rotation.y = Math.PI / 2;
    soundWavesGroup.add(ring);
    waveRingMeshes.push(ring);
    waveRingMats.push(mat);
  }

  const AIR_PARTICLES = 16;
  const airMat = new THREE.MeshBasicMaterial({
    color: '#fcd34d',
    transparent: true,
    opacity: 0.0,
  });
  const airInstanced = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.011, 5, 5),
    airMat,
    AIR_PARTICLES
  );
  airInstanced.frustumCulled = false;
  soundWavesGroup.add(airInstanced);

  // =========================================================================
  // 3. INTERNAL EAR CONTAINER (Saluran Telinga, Gendang, 3 Tulang, Koklea, Kanalis)
  // =========================================================================
  const internalEarGroup = new THREE.Group();
  internalEarGroup.visible = false;
  root.add(internalEarGroup);

  // Naturally curved auditory canal leading cleanly to eardrum
  const canalCurve = new THREE.CatmullRomCurve3([
    toLocal(0.86, 1.56, -0.04),
    toLocal(0.8, 1.568, -0.038),
    toLocal(0.755, 1.564, -0.04),
    toLocal(0.722, 1.56, -0.04),
  ]);
  const canalMat = new THREE.MeshLambertMaterial({
    color: '#d99a8c',
    emissive: '#000000',
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const canalMesh = new THREE.Mesh(
    new THREE.TubeGeometry(canalCurve, 14, 0.055, 12, false),
    canalMat
  );
  tagClickable(canalMesh, 'saluran_telinga', clickableMeshes);
  internalEarGroup.add(canalMesh);

  // Conical Translucent Eardrum (Gendang Telinga)
  const eardrumMat = new THREE.MeshPhongMaterial({
    map: textures.eardrumColor,
    specular: '#ffffff',
    shininess: 48,
    emissive: '#000000',
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
  });
  const eardrumGeo = new THREE.ConeGeometry(0.062, 0.022, 20, 1, true);
  eardrumGeo.rotateZ(Math.PI / 2);
  const eardrumLocalPos = toLocal(0.72, 1.56, -0.04);
  const eardrumMesh = new THREE.Mesh(eardrumGeo, eardrumMat);
  eardrumMesh.position.copy(eardrumLocalPos);
  eardrumMesh.rotation.y = 0.22;
  tagClickable(eardrumMesh, 'gendang_telinga', clickableMeshes);
  internalEarGroup.add(eardrumMesh);

  const eardrumRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.062, 0.006, 6, 20),
    new THREE.MeshLambertMaterial({ color: '#b4746c' })
  );
  eardrumRim.rotation.y = Math.PI / 2 + 0.22;
  eardrumRim.position.copy(eardrumLocalPos);
  internalEarGroup.add(eardrumRim);

  // =========================================================================
  // 4. MIDDLE EAR: SCULPTED INTERCONNECTED OSSICLES (Martil, Landasan, Sanggurdi)
  // =========================================================================
  const makeBoneMat = () =>
    new THREE.MeshPhongMaterial({
      color: '#f5efe4',
      specular: '#ffffff',
      shininess: 42,
      emissive: '#000000',
    });

  const maleusMat = makeBoneMat();
  const inkusMat = makeBoneMat();
  const stapesMat = makeBoneMat();

  // Tulang Martil (Maleus) — head + neck + curved handle touching eardrum center
  const maleusGroup = new THREE.Group();
  maleusGroup.position.copy(toLocal(0.695, 1.615, -0.04));
  const maleusHead = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 10), maleusMat);
  maleusHead.scale.set(0.95, 1.15, 0.9);
  maleusGroup.add(maleusHead);
  const maleusCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.01, 0),
    new THREE.Vector3(0.01, -0.038, 0.002),
    new THREE.Vector3(0.022, -0.06, 0.0),
  ]);
  maleusGroup.add(new THREE.Mesh(new THREE.TubeGeometry(maleusCurve, 8, 0.007, 7, false), maleusMat));
  tagClickable(maleusGroup, 'maleus', clickableMeshes);
  internalEarGroup.add(maleusGroup);

  // Tulang Landasan (Inkus) — anvil body + short crus + long crus articulating with stapes
  const inkusGroup = new THREE.Group();
  inkusGroup.position.copy(toLocal(0.665, 1.612, -0.042));
  const inkusBody = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 10), inkusMat);
  inkusBody.scale.set(1.2, 0.96, 0.85);
  inkusGroup.add(inkusBody);
  const inkusShortCrus = new THREE.Mesh(new THREE.ConeGeometry(0.009, 0.032, 7), inkusMat);
  inkusShortCrus.rotation.z = Math.PI * 0.48;
  inkusShortCrus.position.set(-0.02, 0.006, -0.006);
  inkusGroup.add(inkusShortCrus);
  const inkusLongCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.004, -0.008, 0),
    new THREE.Vector3(-0.012, -0.035, 0.002),
    new THREE.Vector3(-0.024, -0.042, 0.002),
  ]);
  inkusGroup.add(new THREE.Mesh(new THREE.TubeGeometry(inkusLongCurve, 8, 0.0065, 7, false), inkusMat));
  tagClickable(inkusGroup, 'inkus', clickableMeshes);
  internalEarGroup.add(inkusGroup);

  // Tulang Sanggurdi (Stapes) — unmistakable stirrup arch + oval footplate on oval window
  const stapesBaseLocal = toLocal(0.624, 1.572, -0.04);
  const stapesGroup = new THREE.Group();
  stapesGroup.position.copy(stapesBaseLocal);
  const stapesNeck = new THREE.Mesh(new THREE.SphereGeometry(0.0095, 8, 6), stapesMat);
  stapesNeck.position.set(0.02, 0, 0);
  stapesGroup.add(stapesNeck);
  const stapesArch = new THREE.Mesh(
    new THREE.TorusGeometry(0.02, 0.0046, 7, 16, Math.PI),
    stapesMat
  );
  stapesArch.rotation.z = Math.PI / 2;
  stapesArch.position.set(-0.002, 0, 0);
  stapesGroup.add(stapesArch);
  const stapesFootplate = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.02, 0.0065, 12),
    stapesMat
  );
  stapesFootplate.rotation.z = Math.PI / 2;
  stapesFootplate.position.set(-0.022, 0, 0);
  stapesFootplate.scale.set(1, 1, 0.72);
  stapesGroup.add(stapesFootplate);
  tagClickable(stapesGroup, 'stapes', clickableMeshes);
  internalEarGroup.add(stapesGroup);

  // Tuba Eustachius
  const eustachianCurve = new THREE.CatmullRomCurve3([
    toLocal(0.68, 1.525, -0.02),
    toLocal(0.635, 1.445, 0.03),
    toLocal(0.56, 1.35, 0.095),
  ]);
  const eustachianMat = new THREE.MeshLambertMaterial({
    color: '#d89b96',
    emissive: '#000000',
    transparent: true,
    opacity: 0.84,
  });
  const eustachianMesh = new THREE.Mesh(
    new THREE.TubeGeometry(eustachianCurve, 12, 0.021, 8, false),
    eustachianMat
  );
  tagClickable(eustachianMesh, 'tuba_eustachius', clickableMeshes);
  internalEarGroup.add(eustachianMesh);

  // =========================================================================
  // 5. INNER EAR: VESTIBULA, 3 INTERCONNECTED SEMICIRCULAR CANALS & SPIRAL KOKLEA
  // =========================================================================
  const vestibuleMat = new THREE.MeshPhongMaterial({
    color: '#d8b4fe',
    specular: '#f3e8ff',
    shininess: 48,
    emissive: '#000000',
    transparent: true,
    opacity: 0.88,
  });
  const vestibule = new THREE.Mesh(new THREE.SphereGeometry(0.046, 16, 12), vestibuleMat);
  vestibule.position.copy(toLocal(0.576, 1.575, -0.048));
  tagClickable(vestibule, 'vestibula', clickableMeshes);
  internalEarGroup.add(vestibule);

  const canalsMat = new THREE.MeshPhongMaterial({
    color: '#c4b5fd',
    specular: '#f3e8ff',
    shininess: 48,
    emissive: '#000000',
    transparent: true,
    opacity: 0.9,
  });
  const sharedCanalGeo = new THREE.TorusGeometry(0.048, 0.0098, 8, 22);
  const canalSpecs = [
    { pos: toLocal(0.575, 1.635, -0.058), rot: [0.1, 0.2, 0] },
    { pos: toLocal(0.594, 1.594, -0.094), rot: [Math.PI / 2, 0.15, 0.2] },
    { pos: toLocal(0.546, 1.606, -0.084), rot: [0.25, Math.PI / 2, 0.1] },
  ];
  const canalsGroup = new THREE.Group();
  for (const spec of canalSpecs) {
    const sc = new THREE.Mesh(sharedCanalGeo, canalsMat);
    sc.position.copy(spec.pos);
    sc.rotation.set(spec.rot[0], spec.rot[1], spec.rot[2]);
    canalsGroup.add(sc);
  }
  tagClickable(canalsGroup, 'kanalis_semisirkularis', clickableMeshes);
  internalEarGroup.add(canalsGroup);

  // 2.5-turn Tapered Spiral Cochlea (Rumah Siput)
  const cochleaPoints: THREE.Vector3[] = [];
  const COCHLEA_TURNS = 2.5;
  const COCHLEA_SAMPLES = 44;
  for (let i = 0; i <= COCHLEA_SAMPLES; i++) {
    const t = i / COCHLEA_SAMPLES;
    const angle = t * COCHLEA_TURNS * Math.PI * 2;
    const radius = THREE.MathUtils.lerp(0.074, 0.012, t);
    const xOffset = -t * 0.118;
    cochleaPoints.push(
      toLocal(
        0.556 + xOffset,
        1.545 + Math.sin(angle) * radius,
        -0.025 + Math.cos(angle) * radius
      )
    );
  }
  const cochleaCurve = new THREE.CatmullRomCurve3(cochleaPoints);
  const cochleaLut = cochleaCurve.getSpacedPoints(52);

  const TUBE_SEGS = 44;
  const RAD_SEGS = 9;
  const cochleaGeo = new THREE.TubeGeometry(cochleaCurve, TUBE_SEGS, 0.025, RAD_SEGS, false);
  const cPos = cochleaGeo.attributes.position;
  const radialRingSize = RAD_SEGS + 1;
  for (let s = 0; s <= TUBE_SEGS; s++) {
    const t = s / TUBE_SEGS;
    const center = cochleaCurve.getPoint(t);
    const taper = THREE.MathUtils.lerp(1.06, 0.36, t);
    for (let r = 0; r < radialRingSize; r++) {
      const idx = s * radialRingSize + r;
      if (idx < cPos.count) {
        cPos.setXYZ(
          idx,
          center.x + (cPos.getX(idx) - center.x) * taper,
          center.y + (cPos.getY(idx) - center.y) * taper,
          center.z + (cPos.getZ(idx) - center.z) * taper
        );
      }
    }
  }
  cochleaGeo.computeVertexNormals();

  const cochleaMat = new THREE.MeshPhongMaterial({
    color: '#c084fc',
    specular: '#f5d0fe',
    shininess: 60,
    emissive: '#000000',
    transparent: true,
    opacity: 0.84,
  });
  const cochleaMesh = new THREE.Mesh(cochleaGeo, cochleaMat);
  tagClickable(cochleaMesh, 'koklea', clickableMeshes);
  internalEarGroup.add(cochleaMesh);

  // Fluid wave particles traveling INSIDE the cochlea spiral
  const COCHLEA_FLUID_COUNT = 16;
  const fluidMat = new THREE.MeshBasicMaterial({
    color: '#38bdf8',
    transparent: true,
    opacity: 0.0,
  });
  const cochleaFluidInstanced = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.011, 5, 5),
    fluidMat,
    COCHLEA_FLUID_COUNT
  );
  cochleaFluidInstanced.frustumCulled = false;
  internalEarGroup.add(cochleaFluidInstanced);

  // Internal Microscopic Hair Cells (Scientifically contained INSIDE the spiral canal)
  const HAIR_CELL_COUNT = 24;
  const hairCellGeo = new THREE.CylinderGeometry(0.0018, 0.0032, 0.014, 5);
  hairCellGeo.translate(0, 0.007, 0);
  const hairCellMat = new THREE.MeshBasicMaterial({
    color: '#fde047',
    transparent: true,
    opacity: 0.0,
  });
  const hairCellsInstanced = new THREE.InstancedMesh(hairCellGeo, hairCellMat, HAIR_CELL_COUNT);
  hairCellsInstanced.frustumCulled = false;
  internalEarGroup.add(hairCellsInstanced);

  const resonanceGlowMat = new THREE.MeshBasicMaterial({
    color: '#fde047',
    transparent: true,
    opacity: 0.0,
  });
  const resonanceMarker = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), resonanceGlowMat);
  internalEarGroup.add(resonanceMarker);

  // =========================================================================
  // 6. AUDITORY NERVE & BIO-ELECTRIC IMPULSES TO BRAIN
  // =========================================================================
  const auditoryNerveCurve = new THREE.CatmullRomCurve3([
    toLocal(0.47, 1.545, -0.025),
    toLocal(0.42, 1.585, -0.065),
    toLocal(0.37, 1.64, -0.105),
    toLocal(0.32, 1.7, -0.15),
  ]);
  const auditoryLut = auditoryNerveCurve.getSpacedPoints(28);

  const auditoryNerveMat = new THREE.MeshLambertMaterial({
    color: '#fbbf24',
    emissive: '#f59e0b',
    emissiveIntensity: 0.22,
    transparent: true,
    opacity: 0.94,
  });
  const auditoryNerveMesh = new THREE.Mesh(
    new THREE.TubeGeometry(auditoryNerveCurve, 18, 0.024, 8, false),
    auditoryNerveMat
  );
  tagClickable(auditoryNerveMesh, 'saraf_pendengaran', clickableMeshes);
  internalEarGroup.add(auditoryNerveMesh);

  const NERVE_IMPULSE_COUNT = 14;
  const nerveImpulseMat = new THREE.MeshBasicMaterial({
    color: '#fcd34d',
    transparent: true,
    opacity: 0.0,
  });
  const nerveImpulseInstanced = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.017, 5, 5),
    nerveImpulseMat,
    NERVE_IMPULSE_COUNT
  );
  nerveImpulseInstanced.frustumCulled = false;
  internalEarGroup.add(nerveImpulseInstanced);

  let animTime = 0;
  let waveBlend = 0;

  function sampleLut(lut: THREE.Vector3[], t: number, out: THREE.Vector3) {
    const maxIdx = lut.length - 1;
    const scaled = THREE.MathUtils.clamp(t, 0, 0.9999) * maxIdx;
    const idx = Math.floor(scaled);
    out.lerpVectors(lut[idx], lut[idx + 1], scaled - idx);
  }

  function update(params: HearingUpdateParams) {
    const {
      delta,
      isPlaying,
      showSoundWaves,
      earCutaway,
      cochleaCutaway,
      soundFrequency,
      soundAmplitude,
      soundSource,
      highlightKey,
      selectedOrganId,
      cutawayAmount,
      comparisonBlend,
    } = params;

    const freqNorm = THREE.MathUtils.clamp((soundFrequency - 200) / 1000, 0, 1);
    const ampNorm = THREE.MathUtils.clamp(soundAmplitude, 0.2, 1.0);
    const visualOmega = THREE.MathUtils.lerp(6.5, 22.0, freqNorm);

    if (isPlaying) {
      animTime += delta;
    }

    root.position.lerpVectors(EAR_ORIGIN, COMP_POS, comparisonBlend);
    root.rotation.set(0, -Math.PI * 0.12 * comparisonBlend, 0);
    root.scale.setScalar(THREE.MathUtils.lerp(1.0, 1.32, comparisonBlend));

    waveBlend = THREE.MathUtils.damp(waveBlend, showSoundWaves ? 1 : 0, 5.5, delta);

    // 1. Pinna transparency
    const pinnaFade = Math.max(
      earCutaway ? 0.62 : 0,
      waveBlend * 0.45,
      cutawayAmount * 0.68,
      comparisonBlend * 0.45
    );
    pinnaMat.depthWrite = pinnaFade <= 0.05;
    pinnaMat.opacity = THREE.MathUtils.lerp(1.0, 0.34, pinnaFade);

    // 2. Selectable 3D Sound Source & Sound Waves
    const wavesVisible = waveBlend > 0.015;
    soundWavesGroup.visible = wavesVisible;
    if (wavesVisible) {
      const srcX = comparisonBlend > 0.5 ? 0.62 : 0.86;
      sourceAnchor.position.set(srcX, 0.04, 0.0);

      bellGroup.visible = soundSource === 'lonceng';
      speakerGroup.visible = soundSource === 'speaker';
      drumGroup.visible = soundSource === 'drum';
      rulerGroup.visible = soundSource === 'penggaris';

      const sourceVib = isPlaying ? Math.sin(animTime * visualOmega * 0.65) : 0;

      if (bellGroup.visible) {
        bellGroup.rotation.z = sourceVib * (0.08 + 0.16 * ampNorm);
        bellGoldMat.opacity = waveBlend * 0.96;
        bellHandleMat.opacity = waveBlend * 0.94;
      } else if (speakerGroup.visible) {
        speakerCone.position.x = -0.075 - Math.abs(sourceVib) * (0.012 + 0.018 * ampNorm);
        speakerBoxMat.opacity = waveBlend * 0.96;
        speakerConeMat.opacity = waveBlend * 0.96;
      } else if (drumGroup.visible) {
        drumHead.position.y = 0.068 + sourceVib * (0.005 + 0.007 * ampNorm);
        drumStickGroup.rotation.z = Math.abs(Math.sin(animTime * visualOmega * 0.32)) * 0.32;
        drumShellMat.opacity = waveBlend * 0.96;
        drumHeadMat.opacity = waveBlend * 0.96;
        drumStickMat.opacity = waveBlend * 0.94;
      } else if (rulerGroup.visible) {
        rulerPivot.rotation.z = sourceVib * (0.12 + 0.18 * ampNorm);
        blockMat.opacity = waveBlend * 0.96;
        rulerMat.opacity = waveBlend * 0.96;
      }

      const waveSpeed = THREE.MathUtils.lerp(0.38, 1.08, freqNorm);
      const activeRingCount = Math.round(THREE.MathUtils.lerp(3, WAVE_RINGS, freqNorm));
      const ampScale = THREE.MathUtils.lerp(0.65, 1.32, ampNorm);

      for (let i = 0; i < WAVE_RINGS; i++) {
        if (i >= activeRingCount) {
          waveRingMeshes[i].visible = false;
          continue;
        }
        waveRingMeshes[i].visible = true;
        const phase = (animTime * waveSpeed + i / activeRingCount) % 1;
        waveRingMeshes[i].position.set(THREE.MathUtils.lerp(srcX - 0.1, 0.01, phase), 0, 0);
        waveRingMeshes[i].scale.setScalar(THREE.MathUtils.lerp(1.22, 0.32, phase) * ampScale);
        waveRingMats[i].opacity =
          waveBlend * Math.sin(phase * Math.PI) * (0.38 + 0.56 * ampNorm);
      }

      airMat.opacity = waveBlend * (0.45 + 0.5 * ampNorm);
      for (let i = 0; i < AIR_PARTICLES; i++) {
        const phase = (animTime * waveSpeed * 1.15 + i / AIR_PARTICLES) % 1;
        const localX = THREE.MathUtils.lerp(srcX - 0.12, -0.11, phase);
        const funnel = THREE.MathUtils.lerp(0.14 * ampScale, 0.024, phase);
        const angle = i * 2.399 + animTime * 1.4;
        const radial = funnel * (0.35 + 0.65 * (((i * 7) % 10) / 10));
        const compression =
          Math.sin(localX * (14 + freqNorm * 26) + animTime * visualOmega) *
          (0.01 + 0.022 * ampNorm);
        _dummy.position.set(
          localX + compression,
          Math.sin(angle) * radial,
          Math.cos(angle) * radial
        );
        _dummy.scale.setScalar((0.55 + 0.45 * ampNorm) * Math.sin(phase * Math.PI));
        _dummy.updateMatrix();
        airInstanced.setMatrixAt(i, _dummy.matrix);
      }
      airInstanced.instanceMatrix.needsUpdate = true;
    }

    // 3. Internal Ear Visibility
    const internalVis = Math.max(waveBlend, cutawayAmount, earCutaway ? 1 : 0, comparisonBlend);
    const showInternal = internalVis > 0.04;
    internalEarGroup.visible = showInternal;
    if (!showInternal) return;

    canalMat.opacity = earCutaway ? 0.3 : 0.52;
    const isCochleaOpen = cochleaCutaway || highlightKey === 'koklea' || selectedOrganId === 'koklea';
    cochleaMat.opacity = isCochleaOpen ? 0.34 : 0.84;

    // 4. Subtle Anatomical Eardrum & Articulated Ossicle Motion
    const vibGain = (isPlaying ? 1 : 0) * (0.32 + 0.82 * ampNorm);
    const vib = Math.sin(animTime * visualOmega) * vibGain;
    eardrumMesh.position.x = eardrumLocalPos.x + vib * 0.008;
    eardrumMesh.scale.set(1.0 + vib * 0.22, 1.0, 1.0);

    maleusGroup.rotation.z = vib * 0.16;
    inkusGroup.rotation.z = Math.sin(animTime * visualOmega - 0.4) * 0.14 * vibGain;
    stapesGroup.position.x =
      stapesBaseLocal.x + Math.sin(animTime * visualOmega - 0.78) * 0.0085 * vibGain;

    // 5. Cochlea Fluid Wave & Internal Hair Cells
    const tonotopicTargetT = THREE.MathUtils.lerp(0.84, 0.14, freqNorm);
    sampleLut(cochleaLut, tonotopicTargetT, _vPos);
    resonanceMarker.position.copy(_vPos);
    resonanceMarker.scale.setScalar(
      (0.62 + 0.42 * ampNorm) * (0.85 + 0.22 * Math.sin(animTime * visualOmega * 0.5))
    );
    resonanceGlowMat.opacity = internalVis * (0.42 + 0.45 * ampNorm);

    fluidMat.opacity = internalVis * (isCochleaOpen ? 0.95 : 0.68);
    for (let i = 0; i < COCHLEA_FLUID_COUNT; i++) {
      const t = (animTime * 0.52 + i / COCHLEA_FLUID_COUNT) % 1;
      sampleLut(cochleaLut, t, _vPos);
      _dummy.position.copy(_vPos);
      const distToPeak = Math.abs(t - tonotopicTargetT);
      const peakBoost = Math.exp(-Math.pow(distToPeak / 0.16, 2));
      _dummy.scale.setScalar((0.45 + 0.92 * peakBoost * ampNorm) * Math.sin(t * Math.PI));
      _dummy.updateMatrix();
      cochleaFluidInstanced.setMatrixAt(i, _dummy.matrix);
    }
    cochleaFluidInstanced.instanceMatrix.needsUpdate = true;

    hairCellMat.opacity = internalVis * (isCochleaOpen ? 0.96 : 0.32);
    for (let i = 0; i < HAIR_CELL_COUNT; i++) {
      const t = (i + 0.5) / HAIR_CELL_COUNT;
      sampleLut(cochleaLut, t, _vPos);
      const distToPeak = Math.abs(t - tonotopicTargetT);
      const localEnergy = 0.22 + 0.78 * Math.exp(-Math.pow(distToPeak / 0.18, 2));
      const sway = Math.sin(animTime * visualOmega - t * 14) * 0.42 * localEnergy * vibGain;

      _dummy.position.copy(_vPos);
      _vNormal.set(sway, 1, Math.cos(t * 16) * 0.22).normalize();
      _dummy.quaternion.setFromUnitVectors(_up, _vNormal);
      _dummy.scale.setScalar(THREE.MathUtils.lerp(0.95, 0.48, t) * (0.85 + 0.32 * localEnergy));
      _dummy.updateMatrix();
      hairCellsInstanced.setMatrixAt(i, _dummy.matrix);
    }
    hairCellsInstanced.instanceMatrix.needsUpdate = true;

    // 6. Auditory Nerve Impulses
    nerveImpulseMat.opacity = internalVis * (0.55 + 0.45 * ampNorm);
    const impulseRate = THREE.MathUtils.lerp(0.52, 1.18, freqNorm);
    for (let i = 0; i < NERVE_IMPULSE_COUNT; i++) {
      const t = (animTime * impulseRate + i / NERVE_IMPULSE_COUNT) % 1;
      sampleLut(auditoryLut, t, _vPos);
      _dummy.position.copy(_vPos);
      _dummy.scale.setScalar((0.55 + 0.45 * ampNorm) * (0.65 + 0.45 * Math.sin(t * Math.PI)));
      _dummy.updateMatrix();
      nerveImpulseInstanced.setMatrixAt(i, _dummy.matrix);
    }
    nerveImpulseInstanced.instanceMatrix.needsUpdate = true;

    // 7. Active Organ & Sequential Ossicle Highlighting
    const activeKey = selectedOrganId || highlightKey;
    const pulse = 0.5 + 0.5 * Math.sin(animTime * 5.0);

    const setHi = (
      mat: THREE.MeshLambertMaterial | THREE.MeshPhongMaterial,
      isOn: boolean,
      color: THREE.Color,
      base = 0.5
    ) => {
      mat.emissive.copy(isOn ? color : _emissiveZero);
      mat.emissiveIntensity = isOn ? base + pulse * 0.45 : 0;
    };

    bellGoldMat.emissiveIntensity = activeKey === 'source_sound' ? 1.1 + pulse * 0.5 : 0.35;
    speakerConeMat.emissiveIntensity = activeKey === 'source_sound' ? 0.95 + pulse * 0.45 : 0.3;
    rulerMat.emissiveIntensity = activeKey === 'source_sound' ? 0.9 + pulse * 0.45 : 0.35;

    setHi(pinnaMat, activeKey === 'daun_telinga', _emissiveAmber, 0.38);
    setHi(canalMat, activeKey === 'saluran_telinga', _emissiveAmber, 0.5);
    setHi(eardrumMat, activeKey === 'gendang_telinga', _emissiveAmber, 0.6);

    // Sequential glow ripple across Martil -> Landasan -> Sanggurdi during Stage 5 ('ossicles')
    const seqPhase = (animTime * 1.4) % 3;
    const maleusSeq = activeKey === 'ossicles' && seqPhase < 1.1;
    const inkusSeq = activeKey === 'ossicles' && seqPhase >= 0.9 && seqPhase < 2.1;
    const stapesSeq = activeKey === 'ossicles' && seqPhase >= 1.9;

    setHi(maleusMat, activeKey === 'maleus' || maleusSeq, _emissiveCyan, 0.65);
    setHi(inkusMat, activeKey === 'inkus' || inkusSeq, _emissiveCyan, 0.65);
    setHi(stapesMat, activeKey === 'stapes' || stapesSeq, _emissiveCyan, 0.65);
    setHi(eustachianMat, activeKey === 'tuba_eustachius', _emissiveAmber, 0.5);

    setHi(vestibuleMat, activeKey === 'vestibula', _emissiveViolet, 0.55);
    setHi(canalsMat, activeKey === 'kanalis_semisirkularis', _emissiveViolet, 0.55);
    setHi(cochleaMat, activeKey === 'koklea', _emissiveCyan, 0.62);

    const nerveHi = activeKey === 'saraf_pendengaran' || activeKey === 'auditory_cortex';
    auditoryNerveMat.emissive.copy(nerveHi ? _emissiveCyan : _emissiveAmber);
    auditoryNerveMat.emissiveIntensity = nerveHi ? 0.92 + pulse * 0.5 : 0.22;
  }

  return {
    group: root,
    clickableMeshes,
    update,
  };
}
