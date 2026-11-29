import * as THREE from 'three';
import type { ProceduralTextures } from '../textures';
import type { LightSourceType } from '../../data/anatomyContent';

export interface VisionUpdateParams {
  elapsed: number;
  delta: number;
  isPlaying: boolean;
  showLightRays: boolean;
  eyeCutaway: boolean;
  lightIntensity: number; // 0.1 .. 1.0
  objectDistance: number; // 0.0 (dekat) .. 1.0 (jauh)
  lightSource: LightSourceType;
  highlightKey: string | null;
  selectedOrganId: string | null;
  cutawayAmount: number;
  comparisonBlend: number;
}

export interface VisionMechanismBundle {
  group: THREE.Group;
  clickableMeshes: THREE.Object3D[];
  update: (params: VisionUpdateParams) => void;
}

const _dummy = new THREE.Object3D();
const _vPos = new THREE.Vector3();
const _vNext = new THREE.Vector3();
const _colCyan = new THREE.Color('#38bdf8');
const _colGold = new THREE.Color('#fbbf24');
const _emissiveZero = new THREE.Color(0x000000);
const _emissiveHi = new THREE.Color('#38bdf8');
const _emissiveWarm = new THREE.Color('#f59e0b');
const _emissivePink = new THREE.Color('#f472b6');

export const EYE_CENTER = new THREE.Vector3(0.33, 1.66, 0.7);
const COMP_POS = new THREE.Vector3(-0.78, 1.62, 0.08);
const EYE_RADIUS = 0.172;
const EYE_IN_HEAD_SCALE = 0.85;

function tagClickable(obj: THREE.Object3D, organId: string, bucket: THREE.Object3D[]) {
  obj.userData.organId = organId;
  obj.layers.enable(2);
  bucket.push(obj);
}

/**
 * Anatomically structured 3D Eye & Vision Mechanism for IPAS Kelas 5 SD:
 * - Curved transparent cornea dome (LatheGeometry)
 * - Radial textured iris with recessed dynamic pupil aperture (zero bulging black ball!)
 * - Biconvex crystalline lens with ciliary ring & suspensory zonule fibers
 * - Layered sclera, choroid, retina, fovea & glowing simple photoreceptor cells
 * - 4 selectable 3D light objects: Matahari, Lampu, Senter, Benda Memantulkan Cahaya (Bunga)
 * - Refracting light rays, photon particles, inverted retinal image & optic nerve impulses
 */
export function buildVisionMechanism(textures: ProceduralTextures): VisionMechanismBundle {
  const root = new THREE.Group();
  root.name = 'VisionMechanismRoot';
  root.position.copy(EYE_CENTER);

  const clickableMeshes: THREE.Object3D[] = [];

  // =========================================================================
  // 1. EYEBALL LAYERS (Sklera, Koroid, Retina, Vitreous Humor, Fovea, Photoreceptors)
  // =========================================================================
  const scleraMat = new THREE.MeshPhongMaterial({
    color: '#efece6',
    specular: '#e4dfd7',
    shininess: 48,
    emissive: '#000000',
    side: THREE.DoubleSide,
  });
  // Medial (inner) intact sclera hemisphere aligned along +Z optical axis with clean circular corneal opening
  const scleraMedialGeo = new THREE.SphereGeometry(
    EYE_RADIUS,
    26,
    18,
    -Math.PI * 0.52,
    Math.PI * 1.04,
    0.485,
    Math.PI - 0.485
  );
  scleraMedialGeo.rotateX(Math.PI * 0.5);
  const scleraMedial = new THREE.Mesh(scleraMedialGeo, scleraMat);
  tagClickable(scleraMedial, 'sklera', clickableMeshes);
  root.add(scleraMedial);

  const scleraCoverMat = new THREE.MeshPhongMaterial({
    color: '#efece6',
    specular: '#e4dfd7',
    shininess: 48,
    emissive: '#000000',
    transparent: true,
    opacity: 1.0,
    depthWrite: true,
  });
  // Lateral (outer) cutaway sclera cover — seals completely with scleraMedial in intact face view
  const scleraCoverGeo = new THREE.SphereGeometry(
    EYE_RADIUS + 0.0015,
    24,
    16,
    Math.PI * 0.48,
    Math.PI * 1.04,
    0.485,
    Math.PI - 0.485
  );
  scleraCoverGeo.rotateX(Math.PI * 0.5);
  const scleraCover = new THREE.Mesh(scleraCoverGeo, scleraCoverMat);
  tagClickable(scleraCover, 'sklera', clickableMeshes);
  root.add(scleraCover);

  const choroidMat = new THREE.MeshLambertMaterial({
    color: '#882433',
    emissive: '#000000',
    side: THREE.DoubleSide,
  });
  const choroidShell = new THREE.Mesh(
    new THREE.SphereGeometry(
      EYE_RADIUS * 0.955,
      20,
      14,
      Math.PI * 0.52,
      Math.PI * 1.08,
      0.34,
      Math.PI - 0.68
    ),
    choroidMat
  );
  choroidShell.rotation.y = Math.PI * 0.5;
  tagClickable(choroidShell, 'koroid', clickableMeshes);
  root.add(choroidShell);

  const retinaMat = new THREE.MeshLambertMaterial({
    color: '#f08c9d',
    emissive: '#000000',
    side: THREE.BackSide,
  });
  const retinaShell = new THREE.Mesh(
    new THREE.SphereGeometry(
      EYE_RADIUS * 0.912,
      22,
      16,
      Math.PI * 0.55,
      Math.PI * 1.04,
      0.45,
      Math.PI - 0.9
    ),
    retinaMat
  );
  retinaShell.rotation.y = Math.PI * 0.5;
  tagClickable(retinaShell, 'retina', clickableMeshes);
  root.add(retinaShell);

  // Simple scientific visual of light-sensitive retinal cells (Stage 5 IPAS Kelas 5)
  const RETINA_CELL_COUNT = 24;
  const retinaCellMat = new THREE.MeshBasicMaterial({
    color: '#fde047',
    transparent: true,
    opacity: 0.0,
  });
  const retinaCells = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.008, 6, 5),
    retinaCellMat,
    RETINA_CELL_COUNT
  );
  for (let i = 0; i < RETINA_CELL_COUNT; i++) {
    const ring = i < 8 ? 1 : 2;
    const angle = (i / (ring === 1 ? 8 : 16)) * Math.PI * 2;
    const rad = ring === 1 ? 0.045 : 0.088;
    const cx = Math.cos(angle) * rad;
    const cy = Math.sin(angle) * rad;
    const cz = -Math.sqrt(Math.max(0.002, (EYE_RADIUS * 0.885) ** 2 - cx * cx - cy * cy));
    _dummy.position.set(cx, cy, cz);
    _dummy.scale.setScalar(ring === 1 ? 1.0 : 0.85);
    _dummy.updateMatrix();
    retinaCells.setMatrixAt(i, _dummy.matrix);
  }
  retinaCells.instanceMatrix.needsUpdate = true;
  retinaCells.visible = false;
  root.add(retinaCells);

  // Vitreous humor translucent chamber
  const vitreousMat = new THREE.MeshLambertMaterial({
    color: '#93c5fd',
    emissive: '#000000',
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
  });
  const vitreousMesh = new THREE.Mesh(
    new THREE.SphereGeometry(EYE_RADIUS * 0.78, 16, 12),
    vitreousMat
  );
  vitreousMesh.position.set(0, 0, -0.014);
  vitreousMesh.renderOrder = 2;
  tagClickable(vitreousMesh, 'vitreous_humor', clickableMeshes);
  root.add(vitreousMesh);

  // Fovea centralis spot
  const foveaSpotMat = new THREE.MeshLambertMaterial({
    color: '#fde047',
    emissive: '#f59e0b',
    emissiveIntensity: 0.45,
    side: THREE.DoubleSide,
  });
  const foveaSpot = new THREE.Mesh(new THREE.CircleGeometry(0.026, 16), foveaSpotMat);
  foveaSpot.position.set(0, 0, -EYE_RADIUS * 0.885);
  tagClickable(foveaSpot, 'fovea', clickableMeshes);
  root.add(foveaSpot);

  const foveaRing = new THREE.Mesh(
    new THREE.RingGeometry(0.026, 0.04, 16),
    new THREE.MeshBasicMaterial({
      color: '#fbbf24',
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
    })
  );
  foveaRing.position.set(0, 0, -EYE_RADIUS * 0.882);
  root.add(foveaRing);

  // Projected Retinal Focus Glow
  const invertedImageGroup = new THREE.Group();
  invertedImageGroup.position.set(0, 0, -EYE_RADIUS * 0.86);
  invertedImageGroup.visible = false;

  const foveaGlowMat = new THREE.MeshBasicMaterial({
    color: '#fde047',
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  invertedImageGroup.add(new THREE.Mesh(new THREE.CircleGeometry(0.056, 16), foveaGlowMat));

  const invImageMat = new THREE.MeshBasicMaterial({
    color: '#fef08a',
    transparent: true,
    opacity: 0.0,
  });
  const invStem = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.042, 6), invImageMat);
  invStem.position.set(0, 0.016, 0.004);
  invertedImageGroup.add(invStem);

  const invBlossom = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), invImageMat);
  invBlossom.scale.set(1.1, 1.1, 0.4);
  invBlossom.position.set(0, -0.018, 0.004);
  invertedImageGroup.add(invBlossom);
  root.add(invertedImageGroup);

  // =========================================================================
  // 2. CORNEA (Sculpted Anterior Dome), AQUEOUS HUMOR, IRIS & RECESSED PUPIL
  // =========================================================================
  const corneaPts: THREE.Vector2[] = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    const angle = t * Math.PI * 0.48;
    corneaPts.push(new THREE.Vector2(Math.sin(angle) * 0.098, Math.cos(angle) * 0.062));
  }
  const corneaGeo = new THREE.LatheGeometry(corneaPts, 24);
  corneaGeo.rotateX(Math.PI / 2);

  const corneaMat = new THREE.MeshPhongMaterial({
    color: '#f4faff',
    specular: '#ffffff',
    shininess: 220,
    emissive: '#000000',
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  });
  const corneaMesh = new THREE.Mesh(corneaGeo, corneaMat);
  corneaMesh.position.set(0, 0, 0.142);
  corneaMesh.renderOrder = 7;
  tagClickable(corneaMesh, 'kornea', clickableMeshes);
  root.add(corneaMesh);

  // Lifelike dual corneal catchlight reflections (matched symmetrically with left eye; fade gently on cutaway)
  const rightCatchlightMainMat = new THREE.MeshBasicMaterial({
    color: '#ffffff',
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
  });
  const rightCatchlightMain = new THREE.Mesh(
    new THREE.CircleGeometry(0.0135, 12),
    rightCatchlightMainMat
  );
  rightCatchlightMain.position.set(0.027, 0.025, 0.194);
  rightCatchlightMain.rotation.set(-0.22, 0.24, 0);
  rightCatchlightMain.renderOrder = 8;
  root.add(rightCatchlightMain);

  const rightCatchlightSubMat = new THREE.MeshBasicMaterial({
    color: '#eef7ff',
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });
  const rightCatchlightSub = new THREE.Mesh(
    new THREE.CircleGeometry(0.0065, 10),
    rightCatchlightSubMat
  );
  rightCatchlightSub.position.set(-0.025, -0.021, 0.194);
  rightCatchlightSub.rotation.set(0.18, -0.22, 0);
  rightCatchlightSub.renderOrder = 8;
  root.add(rightCatchlightSub);

  // Subtle limbal corneal edge ring (discreet in portrait view, emphasized in cutaway/cornea focus)
  const corneaLimbusMat = new THREE.MeshBasicMaterial({
    color: '#bae6fd',
    transparent: true,
    opacity: 0.06,
    depthWrite: false,
  });
  const corneaLimbus = new THREE.Mesh(
    new THREE.TorusGeometry(0.095, 0.004, 6, 24),
    corneaLimbusMat
  );
  corneaLimbus.position.set(0, 0, 0.145);
  root.add(corneaLimbus);

  const aqueousMat = new THREE.MeshLambertMaterial({
    color: '#67e8f9',
    emissive: '#000000',
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  });
  const aqueousMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.084, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.44),
    aqueousMat
  );
  aqueousMesh.rotation.x = Math.PI / 2;
  aqueousMesh.position.set(0, 0, 0.114);
  aqueousMesh.renderOrder = 5;
  tagClickable(aqueousMesh, 'aqueous_humor', clickableMeshes);
  root.add(aqueousMesh);

  // Radial Fibrous Dark-Brown Iris (flat recessed ring — pupil sits cleanly inside as a dark opening)
  const irisMat = new THREE.MeshPhongMaterial({
    map: textures.irisColor,
    specular: '#321c10',
    shininess: 18,
    emissive: '#000000',
    side: THREE.DoubleSide,
  });
  const irisDisc = new THREE.Mesh(new THREE.RingGeometry(0.02, 0.085, 28), irisMat);
  irisDisc.position.set(0, 0, 0.144);
  tagClickable(irisDisc, 'iris', clickableMeshes);
  root.add(irisDisc);

  // Recessed Optical Pupil Aperture (flush flat disc inside iris, never a bulging sphere!)
  const pupilMat = new THREE.MeshBasicMaterial({
    color: '#03050a',
    side: THREE.DoubleSide,
  });
  const pupilDisc = new THREE.Mesh(new THREE.CircleGeometry(0.044, 22), pupilMat);
  pupilDisc.position.set(0, 0, 0.1455);
  tagClickable(pupilDisc, 'pupil', clickableMeshes);
  root.add(pupilDisc);

  // Subtle pupil highlight ring (only visible when Pupil is selected/highlighted)
  const pupilHighlightRingMat = new THREE.MeshBasicMaterial({
    color: '#fbbf24',
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
  });
  const pupilHighlightRing = new THREE.Mesh(
    new THREE.RingGeometry(0.044, 0.052, 22),
    pupilHighlightRingMat
  );
  pupilHighlightRing.position.set(0, 0, 0.1462);
  root.add(pupilHighlightRing);

  // =========================================================================
  // 3. CRYSTALLINE LENS, CILIARY RING & SUSPENSORY ZONULE FIBERS
  // =========================================================================
  const lensPoints: THREE.Vector2[] = [];
  for (let i = 0; i <= 14; i++) {
    const angle = (i / 14) * Math.PI;
    lensPoints.push(new THREE.Vector2(Math.sin(angle) * 0.072, Math.cos(angle) * 0.036));
  }
  const lensGeo = new THREE.LatheGeometry(lensPoints, 22);
  lensGeo.rotateX(Math.PI / 2);

  const lensMat = new THREE.MeshPhongMaterial({
    color: '#bae6fd',
    specular: '#ffffff',
    shininess: 140,
    emissive: '#000000',
    transparent: true,
    opacity: 0.74,
    depthWrite: false,
  });
  const lensMesh = new THREE.Mesh(lensGeo, lensMat);
  lensMesh.position.set(0, 0, 0.094);
  lensMesh.renderOrder = 4;
  tagClickable(lensMesh, 'lensa', clickableMeshes);
  root.add(lensMesh);

  const ciliaryRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.088, 0.011, 8, 22),
    new THREE.MeshLambertMaterial({ color: '#b84a55' })
  );
  ciliaryRing.position.set(0, 0, 0.094);
  root.add(ciliaryRing);

  // Delicate suspensory fibers connecting ciliary ring to lens equator
  const zonulePositions: number[] = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    zonulePositions.push(
      Math.cos(a) * 0.068,
      Math.sin(a) * 0.068,
      0.094,
      Math.cos(a) * 0.086,
      Math.sin(a) * 0.086,
      0.094
    );
  }
  const zonuleGeo = new THREE.BufferGeometry();
  zonuleGeo.setAttribute('position', new THREE.Float32BufferAttribute(zonulePositions, 3));
  const zonuleLines = new THREE.LineSegments(
    zonuleGeo,
    new THREE.LineBasicMaterial({ color: '#e2e8f0', transparent: true, opacity: 0.45 })
  );
  root.add(zonuleLines);

  // =========================================================================
  // 4. 4 SELECTABLE 3D LIGHT SOURCE OBJECTS (Matahari, Lampu, Senter, Bunga/Pantulan)
  // =========================================================================
  const sourceGroup = new THREE.Group();
  sourceGroup.position.set(0, 0, 1.02);
  sourceGroup.visible = false;
  root.add(sourceGroup);

  // --- 4A. Benda Memantulkan Cahaya (3D Flower + Overhead Ambient Light Indicator) ---
  const flowerObj = new THREE.Group();
  const stemMat = new THREE.MeshLambertMaterial({
    color: '#22c55e',
    emissive: '#15803d',
    emissiveIntensity: 0.2,
    transparent: true,
    opacity: 0.0,
  });
  const petalMat = new THREE.MeshLambertMaterial({
    color: '#fb7185',
    emissive: '#f43f5e',
    emissiveIntensity: 0.35,
    transparent: true,
    opacity: 0.0,
  });
  const centerMat = new THREE.MeshLambertMaterial({
    color: '#fde047',
    emissive: '#f59e0b',
    emissiveIntensity: 0.6,
    transparent: true,
    opacity: 0.0,
  });
  const stemMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.015, 0.24, 8), stemMat);
  stemMesh.position.set(0, -0.06, 0);
  flowerObj.add(stemMesh);

  const leafGeo = new THREE.SphereGeometry(0.032, 8, 6);
  for (const side of [-1, 1]) {
    const leaf = new THREE.Mesh(leafGeo, stemMat);
    leaf.scale.set(1.5, 0.55, 0.35);
    leaf.position.set(side * 0.042, -0.09 + side * 0.012, 0);
    leaf.rotation.z = side * 0.45;
    flowerObj.add(leaf);
  }
  const blossomGroup = new THREE.Group();
  blossomGroup.position.set(0, 0.09, 0);
  const flowerCenter = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), centerMat);
  flowerCenter.scale.set(1, 1, 0.55);
  blossomGroup.add(flowerCenter);
  const petalGeo = new THREE.SphereGeometry(0.036, 8, 6);
  for (let p = 0; p < 6; p++) {
    const a = (p / 6) * Math.PI * 2;
    const petal = new THREE.Mesh(petalGeo, petalMat);
    petal.scale.set(0.82, 1.35, 0.35);
    petal.position.set(Math.cos(a) * 0.056, Math.sin(a) * 0.056, -0.004);
    petal.rotation.z = a - Math.PI / 2;
    blossomGroup.add(petal);
  }
  flowerObj.add(blossomGroup);
  sourceGroup.add(flowerObj);

  // --- 4B. Matahari (3D Glowing Sun + Corona Spikes) ---
  const sunObj = new THREE.Group();
  const sunCoreMat = new THREE.MeshBasicMaterial({
    color: '#fde047',
    transparent: true,
    opacity: 0.0,
  });
  const sunHaloMat = new THREE.MeshBasicMaterial({
    color: '#fb923c',
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
  });
  sunObj.add(new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), sunCoreMat));
  sunObj.add(new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 10), sunHaloMat));
  const spikeGeo = new THREE.ConeGeometry(0.022, 0.085, 6);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const spike = new THREE.Mesh(spikeGeo, sunCoreMat);
    spike.position.set(Math.cos(a) * 0.16, Math.sin(a) * 0.16, 0);
    spike.rotation.z = a - Math.PI / 2;
    sunObj.add(spike);
  }
  sourceGroup.add(sunObj);

  // --- 4C. Lampu (3D Glowing Bulb Lamp) ---
  const lampObj = new THREE.Group();
  const bulbGlassMat = new THREE.MeshPhongMaterial({
    color: '#fef08a',
    emissive: '#f59e0b',
    emissiveIntensity: 0.9,
    specular: '#ffffff',
    shininess: 100,
    transparent: true,
    opacity: 0.0,
  });
  const lampBaseMat = new THREE.MeshPhongMaterial({
    color: '#94a3b8',
    specular: '#e2e8f0',
    shininess: 70,
    transparent: true,
    opacity: 0.0,
  });
  const bulbGlobe = new THREE.Mesh(new THREE.SphereGeometry(0.095, 16, 12), bulbGlassMat);
  bulbGlobe.position.set(0, 0.04, 0);
  lampObj.add(bulbGlobe);
  const bulbNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.04, 0.06, 12), bulbGlassMat);
  bulbNeck.position.set(0, -0.05, 0);
  lampObj.add(bulbNeck);
  const bulbSocket = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.036, 0.07, 12), lampBaseMat);
  bulbSocket.position.set(0, -0.11, 0);
  lampObj.add(bulbSocket);
  sourceGroup.add(lampObj);

  // --- 4D. Senter (3D Flashlight casting beam) ---
  const torchObj = new THREE.Group();
  const torchBodyMat = new THREE.MeshPhongMaterial({
    color: '#334155',
    specular: '#94a3b8',
    shininess: 60,
    transparent: true,
    opacity: 0.0,
  });
  const torchBezelMat = new THREE.MeshPhongMaterial({
    color: '#38bdf8',
    emissive: '#0284c7',
    emissiveIntensity: 0.4,
    transparent: true,
    opacity: 0.0,
  });
  const torchLensMat = new THREE.MeshBasicMaterial({
    color: '#fef08a',
    transparent: true,
    opacity: 0.0,
  });
  const torchBeamMat = new THREE.MeshBasicMaterial({
    color: '#fde047',
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const torchHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.22, 14), torchBodyMat);
  torchHandle.rotation.x = Math.PI / 2;
  torchHandle.position.set(0, 0, 0.1);
  torchObj.add(torchHandle);
  const torchHead = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.038, 0.07, 14), torchBezelMat);
  torchHead.rotation.x = Math.PI / 2;
  torchHead.position.set(0, 0, -0.04);
  torchObj.add(torchHead);
  const torchLens = new THREE.Mesh(new THREE.CircleGeometry(0.056, 14), torchLensMat);
  torchLens.rotation.y = Math.PI;
  torchLens.position.set(0, 0, -0.076);
  torchObj.add(torchLens);
  const torchBeam = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.42, 16, 1, true), torchBeamMat);
  torchBeam.rotation.x = -Math.PI / 2;
  torchBeam.position.set(0, 0, -0.29);
  torchObj.add(torchBeam);
  sourceGroup.add(torchObj);

  // =========================================================================
  // 5. REFRACTING LIGHT RAYS & PHOTON PARTICLES
  // =========================================================================
  const raysGroup = new THREE.Group();
  raysGroup.visible = false;
  root.add(raysGroup);

  const rayCount = 3;
  const rayLineMat = new THREE.LineBasicMaterial({
    color: '#fde047',
    transparent: true,
    opacity: 0.0,
  });

  const rayGeometries: THREE.BufferGeometry[] = [];
  for (let i = 0; i < rayCount; i++) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(5 * 3), 3));
    rayGeometries.push(geo);
    raysGroup.add(new THREE.Line(geo, rayLineMat));
  }

  const PHOTON_COUNT = 18;
  const photonMat = new THREE.MeshBasicMaterial({
    color: '#fef08a',
    transparent: true,
    opacity: 0.0,
  });
  const photonInstanced = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.013, 6, 5),
    photonMat,
    PHOTON_COUNT
  );
  photonInstanced.frustumCulled = false;
  raysGroup.add(photonInstanced);

  // =========================================================================
  // 6. OPTIC NERVE & BIO-ELECTRIC IMPULSES
  // =========================================================================
  const invScale = 1 / EYE_IN_HEAD_SCALE;
  const opticCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.01, -EYE_RADIUS * 0.95),
    new THREE.Vector3((0.28 - EYE_CENTER.x) * invScale, (1.66 - EYE_CENTER.y) * invScale, (0.34 - EYE_CENTER.z) * invScale),
    new THREE.Vector3((0.22 - EYE_CENTER.x) * invScale, (1.69 - EYE_CENTER.y) * invScale, (0.02 - EYE_CENTER.z) * invScale),
    new THREE.Vector3((0.18 - EYE_CENTER.x) * invScale, (1.74 - EYE_CENTER.y) * invScale, (-0.28 - EYE_CENTER.z) * invScale),
    new THREE.Vector3((0.16 - EYE_CENTER.x) * invScale, (1.8 - EYE_CENTER.y) * invScale, (-0.57 - EYE_CENTER.z) * invScale),
  ]);
  const opticLut = opticCurve.getSpacedPoints(36);

  const opticNerveMat = new THREE.MeshLambertMaterial({
    color: '#f5d77f',
    emissive: '#0284c7',
    emissiveIntensity: 0.22,
    transparent: true,
    opacity: 0.94,
  });
  const opticNerveMesh = new THREE.Mesh(
    new THREE.TubeGeometry(opticCurve, 24, 0.032, 8, false),
    opticNerveMat
  );
  opticNerveMesh.visible = false;
  tagClickable(opticNerveMesh, 'saraf_optik', clickableMeshes);
  root.add(opticNerveMesh);

  const opticSheath = new THREE.Mesh(
    new THREE.TubeGeometry(opticCurve, 18, 0.044, 8, false),
    new THREE.MeshBasicMaterial({
      color: '#bae6fd',
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
    })
  );
  opticSheath.visible = false;
  root.add(opticSheath);

  const IMPULSE_COUNT = 14;
  const impulseMat = new THREE.MeshBasicMaterial({
    color: '#38bdf8',
    transparent: true,
    opacity: 0.0,
  });
  const impulseInstanced = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.02, 6, 5),
    impulseMat,
    IMPULSE_COUNT
  );
  impulseInstanced.frustumCulled = false;
  impulseInstanced.visible = false;
  root.add(impulseInstanced);

  const rayWaypoints: THREE.Vector3[][] = [
    [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()],
    [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()],
    [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()],
  ];

  let animTime = 0;
  let rayBlend = 0;
  let smoothPupilScale = 0.72;
  let smoothLensThick = 1.0;
  let lastRayParamsKey = '';

  function samplePolyline(pts: THREE.Vector3[], t: number, out: THREE.Vector3) {
    const segs = pts.length - 1;
    const scaled = THREE.MathUtils.clamp(t, 0, 0.9999) * segs;
    const idx = Math.floor(scaled);
    out.lerpVectors(pts[idx], pts[idx + 1], scaled - idx);
  }

  function sampleLut(lut: THREE.Vector3[], t: number, out: THREE.Vector3) {
    const maxIdx = lut.length - 1;
    const scaled = THREE.MathUtils.clamp(t, 0, 0.9999) * maxIdx;
    const idx = Math.floor(scaled);
    out.lerpVectors(lut[idx], lut[idx + 1], scaled - idx);
  }

  function update(params: VisionUpdateParams) {
    const {
      delta,
      isPlaying,
      showLightRays,
      eyeCutaway,
      lightIntensity,
      objectDistance,
      lightSource,
      highlightKey,
      selectedOrganId,
      cutawayAmount,
      comparisonBlend,
    } = params;

    if (isPlaying) {
      animTime += delta;
    }

    root.position.lerpVectors(EYE_CENTER, COMP_POS, comparisonBlend);
    root.rotation.set(0, -Math.PI * 0.34 * comparisonBlend, 0);
    root.scale.setScalar(THREE.MathUtils.lerp(EYE_IN_HEAD_SCALE, 1.38, comparisonBlend));

    rayBlend = THREE.MathUtils.damp(rayBlend, showLightRays ? 1 : 0, 5.5, delta);

    // 1. Sclera lateral cutaway cover
    const targetOpen = eyeCutaway || showLightRays || comparisonBlend > 0.2 ? 1.0 : 0.0;
    const openAmount = Math.max(targetOpen, cutawayAmount * 0.88);
    scleraCoverMat.depthWrite = openAmount <= 0.04;
    scleraCoverMat.opacity = THREE.MathUtils.lerp(
      1.0,
      0.0,
      THREE.MathUtils.smoothstep(openAmount, 0.05, 0.72)
    );
    scleraCover.visible = scleraCoverMat.opacity > 0.02;

    // 2. Smooth Animated Pupillary Light Reflex
    const targetPupilScale = THREE.MathUtils.lerp(
      1.32,
      0.42,
      THREE.MathUtils.clamp(lightIntensity, 0.08, 1.0)
    );
    smoothPupilScale = THREE.MathUtils.damp(smoothPupilScale, targetPupilScale, 7.5, delta);
    pupilDisc.scale.setScalar(smoothPupilScale);
    pupilHighlightRing.scale.setScalar(smoothPupilScale);

    // 3. Smooth Animated Lens Accommodation (Dekat = Mencembung, Jauh = Memipih)
    const accommodation = 1.0 - THREE.MathUtils.clamp(objectDistance, 0, 1);
    const targetLensThick = THREE.MathUtils.lerp(0.66, 1.48, accommodation);
    smoothLensThick = THREE.MathUtils.damp(smoothLensThick, targetLensThick, 7.0, delta);
    const lensHeightXY = THREE.MathUtils.lerp(1.08, 0.9, (smoothLensThick - 0.66) / 0.82);
    lensMesh.scale.set(lensHeightXY, lensHeightXY, smoothLensThick);

    // 4. Selectable Light Source Object, Refracting Rays & Inverted Retinal Image
    const raysActive = rayBlend > 0.015;
    sourceGroup.visible = raysActive;
    raysGroup.visible = raysActive;
    invertedImageGroup.visible = raysActive;

    const brightnessVis = THREE.MathUtils.clamp(lightIntensity, 0.1, 1.0);

    if (raysActive) {
      const nearZ = comparisonBlend > 0.5 ? 0.62 : 0.74;
      const farZ = comparisonBlend > 0.5 ? 0.92 : 1.24;
      const localSourceZ = THREE.MathUtils.lerp(nearZ, farZ, objectDistance);
      sourceGroup.position.set(0, 0, localSourceZ);

      // Show only the selected 3D light source object
      flowerObj.visible = lightSource === 'pantulan';
      sunObj.visible = lightSource === 'matahari';
      lampObj.visible = lightSource === 'lampu';
      torchObj.visible = lightSource === 'senter';

      const dimFactor = 0.25 + 0.75 * brightnessVis;
      if (flowerObj.visible) {
        blossomGroup.rotation.z = Math.sin(animTime * 1.4) * 0.08;
        stemMat.opacity = rayBlend * (0.28 + 0.7 * brightnessVis);
        petalMat.opacity = rayBlend * (0.28 + 0.7 * brightnessVis);
        centerMat.opacity = rayBlend * (0.3 + 0.7 * brightnessVis);
      } else if (sunObj.visible) {
        sunObj.rotation.z = animTime * 0.45;
        sunCoreMat.opacity = rayBlend * dimFactor;
        sunHaloMat.opacity = rayBlend * 0.34 * dimFactor;
      } else if (lampObj.visible) {
        bulbGlassMat.opacity = rayBlend * (0.35 + 0.62 * brightnessVis);
        bulbGlassMat.emissiveIntensity = 0.2 + 1.15 * brightnessVis;
        lampBaseMat.opacity = rayBlend * 0.94;
      } else if (torchObj.visible) {
        torchBodyMat.opacity = rayBlend * 0.96;
        torchBezelMat.opacity = rayBlend * 0.96;
        torchLensMat.opacity = rayBlend * dimFactor;
        torchBeamMat.opacity = rayBlend * 0.24 * brightnessVis;
      }

      const rayParamsKey = `${localSourceZ.toFixed(3)}_${smoothPupilScale.toFixed(3)}`;
      if (rayParamsKey !== lastRayParamsKey) {
        lastRayParamsKey = rayParamsKey;
        const corneaZ = 0.204;
        const lensZ = 0.094;
        const retinaZ = -EYE_RADIUS * 0.85;
        const pupilApertureY = 0.042 * smoothPupilScale;

        rayWaypoints[0][0].set(0, 0.13, localSourceZ - 0.04);
        rayWaypoints[0][1].set(0, pupilApertureY * 1.18, corneaZ);
        rayWaypoints[0][2].set(0, pupilApertureY * 0.82, lensZ);
        rayWaypoints[0][3].set(0, 0.014, -0.01);
        rayWaypoints[0][4].set(0, -0.036, retinaZ);

        rayWaypoints[1][0].set(0, 0.005, localSourceZ - 0.04);
        rayWaypoints[1][1].set(0, 0, corneaZ);
        rayWaypoints[1][2].set(0, 0, lensZ);
        rayWaypoints[1][3].set(0, 0, 0);
        rayWaypoints[1][4].set(0, 0, retinaZ);

        rayWaypoints[2][0].set(0, -0.13, localSourceZ - 0.04);
        rayWaypoints[2][1].set(0, -pupilApertureY * 1.18, corneaZ);
        rayWaypoints[2][2].set(0, -pupilApertureY * 0.82, lensZ);
        rayWaypoints[2][3].set(0, -0.014, -0.01);
        rayWaypoints[2][4].set(0, 0.036, retinaZ);

        for (let r = 0; r < rayCount; r++) {
          const posAttr = rayGeometries[r].attributes.position as THREE.BufferAttribute;
          for (let p = 0; p < 5; p++) {
            const pt = rayWaypoints[r][p];
            posAttr.setXYZ(p, pt.x, pt.y, pt.z);
          }
          posAttr.needsUpdate = true;
        }
      }

      const rayAlpha = rayBlend * (0.14 + 0.86 * brightnessVis);
      rayLineMat.opacity = rayAlpha * 0.82;
      photonMat.opacity = rayAlpha;

      for (let i = 0; i < PHOTON_COUNT; i++) {
        const rayIdx = i % rayCount;
        const offset = Math.floor(i / rayCount) / (PHOTON_COUNT / rayCount);
        const t = (animTime * 0.56 + offset) % 1;
        samplePolyline(rayWaypoints[rayIdx], t, _vPos);
        _dummy.position.copy(_vPos);
        const scale = (0.68 + 0.52 * brightnessVis) * Math.sin(t * Math.PI);
        _dummy.scale.setScalar(Math.max(0.01, scale));
        _dummy.updateMatrix();
        photonInstanced.setMatrixAt(i, _dummy.matrix);
      }
      photonInstanced.instanceMatrix.needsUpdate = true;

      foveaGlowMat.opacity = rayBlend * (0.2 + 0.52 * brightnessVis);
      invImageMat.opacity = rayBlend * (0.35 + 0.65 * brightnessVis);
    }

    // 5. Retinal Photoreceptor Cells Highlight (especially vivid in Stage 5 Retina!)
    const activeKey = selectedOrganId || highlightKey;
    const pulse = 0.5 + 0.5 * Math.sin(animTime * 5.0);
    const showRetinaCells =
      (activeKey === 'retina' || activeKey === 'fovea' || showLightRays) && openAmount > 0.35;
    retinaCells.visible = showRetinaCells;
    if (showRetinaCells) {
      const cellBoost = activeKey === 'retina' || activeKey === 'fovea' ? 0.95 : 0.45;
      retinaCellMat.opacity = cellBoost * (0.6 + 0.4 * pulse) * brightnessVis;
    }

    // 6. Optic Nerve & Bio-Electric Impulses
    const nerveVisibility = Math.max(rayBlend, cutawayAmount, comparisonBlend);
    const showNerve = nerveVisibility > 0.04;
    opticNerveMesh.visible = showNerve;
    opticSheath.visible = showNerve;
    impulseInstanced.visible = nerveVisibility > 0.08;

    if (showNerve) {
      opticNerveMat.opacity = THREE.MathUtils.clamp(nerveVisibility, 0, 0.96);
      if (impulseInstanced.visible) {
        impulseMat.opacity = nerveVisibility * (0.35 + 0.65 * brightnessVis);
        for (let i = 0; i < IMPULSE_COUNT; i++) {
          const t = (animTime * 0.68 + i / IMPULSE_COUNT) % 1;
          sampleLut(opticLut, t, _vPos);
          const angle = t * 18 + i;
          _vNext.set(Math.cos(angle) * 0.014, Math.sin(angle) * 0.014, 0);
          _dummy.position.copy(_vPos).add(_vNext);
          _dummy.scale.setScalar(0.68 + 0.52 * Math.sin(t * Math.PI));
          _dummy.updateMatrix();
          impulseInstanced.setMatrixAt(i, _dummy.matrix);
        }
        impulseInstanced.instanceMatrix.needsUpdate = true;
      }
    }

    // 7. Active Organ & Step Highlighting
    const setHi = (
      mat: THREE.MeshLambertMaterial | THREE.MeshPhongMaterial,
      isOn: boolean,
      color: THREE.Color,
      baseIntensity = 0.55
    ) => {
      mat.emissive.copy(isOn ? color : _emissiveZero);
      mat.emissiveIntensity = isOn ? baseIntensity + pulse * 0.45 : 0;
    };

    centerMat.emissiveIntensity = activeKey === 'source' ? 1.3 + pulse * 0.5 : 0.55 * brightnessVis;
    petalMat.emissiveIntensity = activeKey === 'source' ? 0.8 + pulse * 0.35 : 0.32 * brightnessVis;

    setHi(corneaMat, activeKey === 'kornea', _emissiveHi, 0.72);
    corneaMat.opacity = activeKey === 'kornea' ? 0.54 : THREE.MathUtils.lerp(0.24, 0.34, openAmount);
    corneaLimbusMat.opacity =
      activeKey === 'kornea' ? 0.55 : THREE.MathUtils.lerp(0.06, 0.38, openAmount);
    const catchFade = 1.0 - THREE.MathUtils.smoothstep(openAmount, 0.15, 0.75);
    rightCatchlightMainMat.opacity = 0.78 * catchFade;
    rightCatchlightSubMat.opacity = 0.34 * catchFade;

    setHi(aqueousMat, activeKey === 'aqueous_humor', _emissiveHi, 0.75);
    aqueousMat.opacity = activeKey === 'aqueous_humor' ? 0.52 : 0.22;

    setHi(irisMat, activeKey === 'iris' || activeKey === 'pupil', _emissiveHi, 0.48);
    pupilHighlightRingMat.opacity = activeKey === 'pupil' ? 0.6 + 0.35 * pulse : 0.0;

    setHi(lensMat, activeKey === 'lensa', _emissiveHi, 0.68);
    lensMat.opacity = activeKey === 'lensa' ? 0.9 : 0.74;

    setHi(vitreousMat, activeKey === 'vitreous_humor', _emissiveHi, 0.65);
    vitreousMat.opacity = activeKey === 'vitreous_humor' ? 0.42 : 0.14;

    setHi(scleraMat, activeKey === 'sklera', _emissiveHi, 0.35);
    setHi(scleraCoverMat, activeKey === 'sklera', _emissiveHi, 0.35);
    setHi(choroidMat, activeKey === 'koroid', _emissivePink, 0.55);
    setHi(retinaMat, activeKey === 'retina', _emissiveWarm, 0.58);

    foveaSpotMat.emissiveIntensity =
      activeKey === 'fovea' || activeKey === 'retina' ? 1.15 + pulse * 0.6 : 0.45;

    const opticHi = activeKey === 'saraf_optik' || activeKey === 'visual_cortex';
    opticNerveMat.emissive.copy(opticHi ? _colCyan : _colGold);
    opticNerveMat.emissiveIntensity = opticHi ? 0.9 + pulse * 0.5 : 0.18;
  }

  return {
    group: root,
    clickableMeshes,
    update,
  };
}
