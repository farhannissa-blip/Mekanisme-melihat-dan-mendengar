import * as THREE from 'three';
import type { ProceduralTextures } from '../textures';
import type { AppMode } from '../../data/anatomyContent';
import { buildMensTexturedHair } from './hairModel';
import { buildUnifiedHeadGeometry } from './faceSurface';
import {
  buildSymmetricalEyelids,
  EYE_EFFECTIVE_RADIUS,
  EYE_SOCKET_X,
  EYE_SOCKET_Y,
  EYE_SOCKET_Z,
} from './eyelidModel';

export interface HumanHeadBundle {
  group: THREE.Group;
  clickTargets: THREE.Object3D[];
  visualCortexGlow: THREE.Mesh;
  auditoryCortexGlow: THREE.Mesh;
  setCutaway: (cutawayAmount: number) => void;
  setComparisonBlend: (blend: number) => void;
  updateIdle: (elapsed: number, activeMode: AppMode, highlightKey?: string | null) => void;
}

/**
 * Unified anatomical 3D Indonesian boy head & bust on a digital science pedestal.
 * Uses ONE continuous high-resolution face-concentrated BufferGeometry (integrated forehead,
 * smooth eye sockets, sculpted nose & recessed nostrils, philtrum, smiling lips, soft child cheeks,
 * jawline & chin) with matched 512x512 anatomical albedo/AO/eyebrow texture and seamless periorbital eyelids.
 */
export function buildHumanHeadModel(textures: ProceduralTextures): HumanHeadBundle {
  const root = new THREE.Group();
  root.name = 'HumanHeadRoot';

  const clickTargets: THREE.Object3D[] = [];

  // Unified face material (head mesh + seamless periorbital eyelids share identical map, bump & shading)
  // Static transparent:true avoids ANY shader recompilation when cutaway changes
  const faceMat = new THREE.MeshPhongMaterial({
    color: new THREE.Color('#ffffff'),
    map: textures.faceColor,
    bumpMap: textures.faceBump,
    bumpScale: 0.0045,
    specular: new THREE.Color('#3d271c'),
    shininess: 11,
    emissive: new THREE.Color('#000000'),
    transparent: true,
    opacity: 1.0,
    depthWrite: true,
  });

  // Harmonized sawo matang skin material for neck/bust & outer ears (exact match with faceMat & pinnaMat)
  const skinMat = new THREE.MeshPhongMaterial({
    color: new THREE.Color('#ffffff'),
    map: textures.skinTone,
    bumpMap: textures.skinBump,
    bumpScale: 0.0045,
    specular: new THREE.Color('#3d271c'),
    shininess: 11,
    emissive: new THREE.Color('#000000'),
    transparent: true,
    opacity: 1.0,
    depthWrite: true,
  });

  // =========================================================================
  // 1. DIGITAL SCIENCE MUSEUM PEDESTAL (Grounded flush at y = 0)
  // =========================================================================
  const pedestalGroup = new THREE.Group();

  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 4.2),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.76,
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.002;
  pedestalGroup.add(shadowPlane);

  const baseCylinder = new THREE.Mesh(
    new THREE.CylinderGeometry(1.18, 1.34, 0.14, 32),
    new THREE.MeshPhongMaterial({
      color: '#142034',
      specular: '#64748b',
      shininess: 40,
    })
  );
  baseCylinder.position.y = 0.07;
  pedestalGroup.add(baseCylinder);

  const plateTop = new THREE.Mesh(
    new THREE.CylinderGeometry(1.12, 1.16, 0.032, 32),
    new THREE.MeshLambertMaterial({
      map: textures.pedestalRing,
    })
  );
  plateTop.position.y = 0.156;
  pedestalGroup.add(plateTop);

  const trimRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.15, 0.017, 8, 36),
    new THREE.MeshPhongMaterial({
      color: '#38bdf8',
      emissive: '#0284c7',
      emissiveIntensity: 0.35,
      specular: '#e0f2fe',
      shininess: 90,
    })
  );
  trimRing.rotation.x = Math.PI / 2;
  trimRing.position.y = 0.165;
  pedestalGroup.add(trimRing);

  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.58, 0.28, 24),
    new THREE.MeshPhongMaterial({
      color: '#1b2840',
      specular: '#64748b',
      shininess: 48,
    })
  );
  stem.position.y = 0.3;
  pedestalGroup.add(stem);

  root.add(pedestalGroup);

  // =========================================================================
  // 2. SCULPTED ANATOMICAL HUMAN HEAD, NECK & UPPER BUST
  // =========================================================================
  const headShellGroup = new THREE.Group();
  headShellGroup.name = 'HeadShellGroup';

  // Secondary detail group (culled smoothly at high transparency to keep mobile crisp)
  const detailFeaturesGroup = new THREE.Group();
  headShellGroup.add(detailFeaturesGroup);

  // Sculpted Upper Shoulders, Clavicle & Sternocleidomastoid Neck
  const bustPoints: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.42),
    new THREE.Vector2(0.7, 0.42),
    new THREE.Vector2(0.76, 0.48),
    new THREE.Vector2(0.65, 0.59),
    new THREE.Vector2(0.44, 0.69),
    new THREE.Vector2(0.355, 0.83),
    new THREE.Vector2(0.365, 0.99),
    new THREE.Vector2(0.34, 1.13),
    new THREE.Vector2(0.0, 1.15),
  ];
  const neckBustGeo = new THREE.LatheGeometry(bustPoints, 28);
  const nbPos = neckBustGeo.attributes.position;
  for (let i = 0; i < nbPos.count; i++) {
    let x = nbPos.getX(i);
    const y = nbPos.getY(i);
    let z = nbPos.getZ(i);

    const shoulderBlend = THREE.MathUtils.clamp((0.77 - y) / 0.35, 0, 1);
    x *= 1.0 + shoulderBlend * 0.44;
    z = z * (0.94 - shoulderBlend * 0.24) - 0.045 * (1 - shoulderBlend);

    // Gentle youthful clavicle & soft neck contour
    if (z > 0.1 && y > 0.56 && y < 0.72) {
      const clav =
        Math.exp(-Math.pow((y - 0.63) / 0.048, 2)) *
        Math.exp(-Math.pow((Math.abs(x) - 0.28) / 0.2, 2));
      z += clav * 0.016;
    }
    if (z > 0.05 && y >= 0.72 && y <= 1.04) {
      const scm =
        Math.exp(-Math.pow((Math.abs(x) - 0.16) / 0.08, 2)) *
        THREE.MathUtils.clamp((y - 0.72) / 0.3, 0, 1);
      z += scm * 0.011;
    }

    nbPos.setXYZ(i, x, y, z);
  }
  neckBustGeo.computeVertexNormals();
  headShellGroup.add(new THREE.Mesh(neckBustGeo, skinMat));

  // Unified High-Resolution Sculpted Head & Face Mesh (integrated nose, nostrils, lips, philtrum, cheeks & chin)
  const craniumGeo = buildUnifiedHeadGeometry();
  const craniumMesh = new THREE.Mesh(craniumGeo, faceMat);
  craniumMesh.name = 'UnifiedAnatomicalHead';
  headShellGroup.add(craniumMesh);

  // Symmetrical Seamless Periorbital Eyelids sharing exact faceMat, UVs & analytical surface normals
  const eyelidsBundle = buildSymmetricalEyelids(faceMat);
  detailFeaturesGroup.add(eyelidsBundle.group);

  // Sculpted Thick Slightly-Wavy Jet-Black Boy's Haircut (unobstructed eyes & ears)
  const hairBundle = buildMensTexturedHair(textures);
  detailFeaturesGroup.add(hairBundle.group);

  // Left Intact External Eye (100% symmetrical dark-brown anatomical match to right interactive eyeball)
  const leftEyeGroup = new THREE.Group();
  leftEyeGroup.position.set(-EYE_SOCKET_X, EYE_SOCKET_Y, EYE_SOCKET_Z);
  const leftScleraMat = new THREE.MeshPhongMaterial({
    color: '#efece6',
    specular: '#e4dfd7',
    shininess: 48,
    transparent: true,
    opacity: 1,
    depthWrite: true,
  });
  const leftScleraGeo = new THREE.SphereGeometry(
    EYE_EFFECTIVE_RADIUS,
    24,
    18,
    0,
    Math.PI * 2,
    0.485,
    Math.PI - 0.485
  );
  leftScleraGeo.rotateX(Math.PI * 0.5);
  leftEyeGroup.add(new THREE.Mesh(leftScleraGeo, leftScleraMat));

  const leftIrisMat = new THREE.MeshPhongMaterial({
    map: textures.irisColor,
    specular: '#321c10',
    shininess: 18,
    transparent: true,
    opacity: 1,
    depthWrite: true,
  });
  const leftIris = new THREE.Mesh(new THREE.CircleGeometry(0.0725, 28), leftIrisMat);
  leftIris.position.set(0, 0, 0.1225);
  leftEyeGroup.add(leftIris);

  const leftPupil = new THREE.Mesh(
    new THREE.CircleGeometry(0.0275, 20),
    new THREE.MeshBasicMaterial({ color: '#040407' })
  );
  leftPupil.position.set(0, 0, 0.124);
  leftEyeGroup.add(leftPupil);

  // Curved glossy cornea dome matching right eye's specular anterior surface
  const leftCorneaPts: THREE.Vector2[] = [];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    const angle = t * Math.PI * 0.48;
    leftCorneaPts.push(new THREE.Vector2(Math.sin(angle) * 0.083, Math.cos(angle) * 0.0525));
  }
  const leftCorneaGeo = new THREE.LatheGeometry(leftCorneaPts, 20);
  leftCorneaGeo.rotateX(Math.PI * 0.5);
  const leftCorneaMat = new THREE.MeshPhongMaterial({
    color: '#f4faff',
    specular: '#ffffff',
    shininess: 220,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  });
  const leftCornea = new THREE.Mesh(leftCorneaGeo, leftCorneaMat);
  leftCornea.position.set(0, 0, 0.1205);
  leftEyeGroup.add(leftCornea);

  // Lifelike dual corneal catchlight reflections (matched symmetrically on right eye)
  const leftCatchlightMainMat = new THREE.MeshBasicMaterial({
    color: '#ffffff',
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
  });
  const leftCatchlightMain = new THREE.Mesh(
    new THREE.CircleGeometry(0.0115, 12),
    leftCatchlightMainMat
  );
  leftCatchlightMain.position.set(0.023, 0.021, 0.165);
  leftCatchlightMain.rotation.set(-0.22, 0.24, 0);
  leftEyeGroup.add(leftCatchlightMain);

  const leftCatchlightSubMat = new THREE.MeshBasicMaterial({
    color: '#eef7ff',
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });
  const leftCatchlightSub = new THREE.Mesh(
    new THREE.CircleGeometry(0.0055, 10),
    leftCatchlightSubMat
  );
  leftCatchlightSub.position.set(-0.021, -0.018, 0.165);
  leftCatchlightSub.rotation.set(0.18, -0.22, 0);
  leftEyeGroup.add(leftCatchlightSub);

  detailFeaturesGroup.add(leftEyeGroup);

  // Left Sculpted Outer Ear (Pinna)
  const leftEarGroup = buildSculptedPinna(skinMat, -1);
  leftEarGroup.position.set(-0.83, 1.56, -0.04);
  detailFeaturesGroup.add(leftEarGroup);

  root.add(headShellGroup);

  // =========================================================================
  // 3. TRANSLUCENT INTERNAL CEREBRAL BRAIN (Occipital Visual & Temporal Auditory)
  // =========================================================================
  const brainGroup = new THREE.Group();
  brainGroup.position.set(0, 1.88, -0.1);
  brainGroup.visible = false;

  const brainMat = new THREE.MeshPhongMaterial({
    color: new THREE.Color('#cfa1ae'),
    specular: new THREE.Color('#5a434c'),
    shininess: 26,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
  });

  // Sculpted cerebral hemispheres with subtle cortical ridge modulation
  for (const side of [-1, 1]) {
    const hemiGeo = new THREE.SphereGeometry(0.46, 22, 16);
    const hp = hemiGeo.attributes.position;
    for (let i = 0; i < hp.count; i++) {
      let x = hp.getX(i) * 0.72;
      let y = hp.getY(i) * 0.92;
      let z = hp.getZ(i) * 1.24;
      const gyri = 1.0 + 0.025 * Math.sin(x * 24 + y * 18) * Math.cos(z * 18);
      x *= gyri;
      y *= gyri;
      z *= gyri;
      hp.setXYZ(i, x, y, z);
    }
    hemiGeo.computeVertexNormals();
    const hemi = new THREE.Mesh(hemiGeo, brainMat);
    hemi.position.set(side * 0.245, 0.04, 0.0);
    brainGroup.add(hemi);

    const tempGeo = new THREE.SphereGeometry(0.24, 14, 12);
    tempGeo.scale(0.85, 0.78, 1.32);
    const temp = new THREE.Mesh(tempGeo, brainMat);
    temp.position.set(side * 0.335, -0.18, -0.02);
    brainGroup.add(temp);
  }

  const cerebellum = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), brainMat);
  cerebellum.scale.set(1.45, 0.72, 0.85);
  cerebellum.position.set(0, -0.34, -0.34);
  brainGroup.add(cerebellum);

  const brainstem = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.085, 0.45, 12), brainMat);
  brainstem.position.set(0, -0.52, -0.16);
  brainstem.rotation.x = 0.22;
  brainGroup.add(brainstem);

  // Visual Cortex Activation Node (Occipital Lobe)
  const visualCortexMat = new THREE.MeshBasicMaterial({
    color: '#38bdf8',
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
  });
  const visualCortexGlow = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 12), visualCortexMat);
  visualCortexGlow.scale.set(1.08, 0.9, 0.78);
  visualCortexGlow.position.set(0.16, -0.08, -0.49);
  brainGroup.add(visualCortexGlow);

  // Auditory Cortex Activation Node (Temporal Lobe)
  const auditoryCortexMat = new THREE.MeshBasicMaterial({
    color: '#f59e0b',
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
  });
  const auditoryCortexGlow = new THREE.Mesh(
    new THREE.SphereGeometry(0.17, 14, 12),
    auditoryCortexMat
  );
  auditoryCortexGlow.scale.set(0.78, 0.85, 1.18);
  auditoryCortexGlow.position.set(0.32, -0.18, -0.05);
  brainGroup.add(auditoryCortexGlow);

  root.add(brainGroup);

  // =========================================================================
  // 4. INVISIBLE RAYCAST HIT COLLIDERS (Layer 1) FOR FACE HOTSPOT CLICKING
  // =========================================================================
  const colliderMat = new THREE.MeshBasicMaterial({ visible: false });

  const eyeCollider = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 10), colliderMat);
  eyeCollider.position.set(EYE_SOCKET_X, EYE_SOCKET_Y, 0.8);
  eyeCollider.layers.set(1);
  eyeCollider.userData = { targetMode: 'mata', label: 'Petualangan Mata' };
  root.add(eyeCollider);
  clickTargets.push(eyeCollider);

  const earCollider = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 10), colliderMat);
  earCollider.position.set(0.92, 1.56, -0.04);
  earCollider.layers.set(1);
  earCollider.userData = { targetMode: 'telinga', label: 'Petualangan Telinga' };
  root.add(earCollider);
  clickTargets.push(earCollider);

  const shellMats = [
    faceMat,
    skinMat,
    ...hairBundle.materials,
    ...eyelidsBundle.materials,
    leftScleraMat,
    leftIrisMat,
  ];

  let currentCutaway = 0;
  let comparisonHide = 0;

  function setCutaway(cutawayAmount: number) {
    currentCutaway = THREE.MathUtils.clamp(cutawayAmount, 0, 1);

    const effectiveCut = Math.max(currentCutaway, comparisonHide);
    const shellOpacity =
      THREE.MathUtils.lerp(1.0, 0.14, effectiveCut) * (1 - comparisonHide * 0.92);
    const isSolid = effectiveCut < 0.03 && comparisonHide < 0.02;

    for (let i = 0; i < shellMats.length; i++) {
      shellMats[i].depthWrite = isSolid;
    }

    faceMat.opacity = shellOpacity;
    skinMat.opacity = shellOpacity;
    const hairOpacity = THREE.MathUtils.lerp(1.0, 0.1, effectiveCut) * (1 - comparisonHide * 0.92);
    for (let i = 0; i < hairBundle.materials.length; i++) {
      hairBundle.materials[i].opacity = hairOpacity;
    }
    for (let i = 0; i < eyelidsBundle.materials.length; i++) {
      eyelidsBundle.materials[i].opacity = shellOpacity;
    }
    leftScleraMat.opacity = THREE.MathUtils.lerp(1.0, 0.16, effectiveCut) * (1 - comparisonHide);
    leftIrisMat.opacity = THREE.MathUtils.lerp(1.0, 0.16, effectiveCut) * (1 - comparisonHide);
    leftCorneaMat.opacity = THREE.MathUtils.lerp(0.24, 0.03, effectiveCut) * (1 - comparisonHide);
    leftCatchlightMainMat.opacity =
      THREE.MathUtils.lerp(0.78, 0.0, effectiveCut * 1.4) * (1 - comparisonHide);
    leftCatchlightSubMat.opacity =
      THREE.MathUtils.lerp(0.34, 0.0, effectiveCut * 1.4) * (1 - comparisonHide);
    leftPupil.visible = effectiveCut < 0.55 && comparisonHide < 0.2;

    detailFeaturesGroup.visible = effectiveCut < 0.72 && comparisonHide < 0.5;

    const brainAlpha =
      THREE.MathUtils.smoothstep(currentCutaway, 0.08, 0.85) * 0.45 * (1 - comparisonHide);
    brainGroup.visible = brainAlpha > 0.01;
    brainMat.opacity = brainAlpha;
  }

  function setComparisonBlend(blend: number) {
    comparisonHide = THREE.MathUtils.clamp(blend, 0, 1);
    root.visible = comparisonHide < 0.95;
    pedestalGroup.visible = comparisonHide < 0.65;
  }

  function updateIdle(elapsed: number, activeMode: AppMode, highlightKey?: string | null) {
    if (!brainGroup.visible) return;
    const pulse = 0.65 + 0.35 * Math.sin(elapsed * 3.8);
    const brainVisibleFactor =
      THREE.MathUtils.smoothstep(currentCutaway, 0.12, 0.75) * (1 - comparisonHide);

    const isEyeFocus = activeMode === 'mata' || activeMode === 'cahaya';
    const isEarFocus = activeMode === 'telinga' || activeMode === 'bunyi';

    if (isEyeFocus) {
      const boost = highlightKey === 'visual_cortex' ? 1.45 : 1.0;
      visualCortexMat.opacity = Math.min(0.92, brainVisibleFactor * (0.42 + 0.28 * pulse) * boost);
      auditoryCortexMat.opacity = brainVisibleFactor * 0.08;
    } else if (isEarFocus) {
      const boost = highlightKey === 'auditory_cortex' ? 1.45 : 1.0;
      auditoryCortexMat.opacity = Math.min(
        0.92,
        brainVisibleFactor * (0.42 + 0.28 * pulse) * boost
      );
      visualCortexMat.opacity = brainVisibleFactor * 0.08;
    } else {
      visualCortexMat.opacity = brainVisibleFactor * 0.28;
      auditoryCortexMat.opacity = brainVisibleFactor * 0.28;
    }
  }

  return {
    group: root,
    clickTargets,
    visualCortexGlow,
    auditoryCortexGlow,
    setCutaway,
    setComparisonBlend,
    updateIdle,
  };
}

/**
 * Reusable anatomically sculpted outer ear (pinna / daun telinga):
 * Projects naturally off the cranium (never flat) with curled helix & crus of helix,
 * bifurcated antihelix (superior & inferior crura framing triangular fossa),
 * deep sculpted concha acoustic bowl, tragus, antitragus, and rounded fleshy earlobe.
 * Keeps acoustic canal anchor fixed at local (0, 0, 0) for exact hearing mechanism alignment.
 */
export function buildSculptedPinna(material: THREE.Material, side: 1 | -1): THREE.Group {
  const group = new THREE.Group();

  // Outer curled helix rim (starts from crus of helix inside concha -> arches out with realistic depth -> earlobe)
  const helixCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(side * 0.012, 0.015, 0.042),
    new THREE.Vector3(side * 0.014, 0.072, 0.066),
    new THREE.Vector3(side * 0.056, 0.184, 0.036),
    new THREE.Vector3(side * 0.106, 0.162, -0.078),
    new THREE.Vector3(side * 0.112, -0.015, -0.126),
    new THREE.Vector3(side * 0.074, -0.155, -0.06),
    new THREE.Vector3(side * 0.03, -0.198, 0.014),
    new THREE.Vector3(side * 0.004, -0.184, 0.055),
  ]);
  group.add(new THREE.Mesh(new THREE.TubeGeometry(helixCurve, 26, 0.028, 10, false), material));

  // Main antihelix ridge (distinct inner Y-fold curving parallel to helix)
  const antiHelixCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(side * 0.05, 0.115, -0.018),
    new THREE.Vector3(side * 0.074, 0.046, -0.064),
    new THREE.Vector3(side * 0.064, -0.062, -0.062),
    new THREE.Vector3(side * 0.04, -0.115, -0.002),
  ]);
  group.add(new THREE.Mesh(new THREE.TubeGeometry(antiHelixCurve, 16, 0.022, 8, false), material));

  // Superior crus of antihelix (upper arm of Y-fold)
  const superiorCrusCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(side * 0.062, 0.068, -0.044),
    new THREE.Vector3(side * 0.054, 0.132, -0.012),
    new THREE.Vector3(side * 0.038, 0.148, 0.022),
  ]);
  group.add(new THREE.Mesh(new THREE.TubeGeometry(superiorCrusCurve, 10, 0.016, 7, false), material));

  // Inferior crus of antihelix (lower arm framing the triangular fossa)
  const inferiorCrusCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(side * 0.062, 0.062, -0.042),
    new THREE.Vector3(side * 0.042, 0.088, 0.016),
    new THREE.Vector3(side * 0.024, 0.082, 0.048),
  ]);
  group.add(new THREE.Mesh(new THREE.TubeGeometry(inferiorCrusCurve, 10, 0.015, 7, false), material));

  // Sculpted back & concha acoustic bowl (curved outward for realistic 3D ear depth)
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.116, 16, 12, 0, Math.PI), material);
  bowl.scale.set(0.66, 1.3, 1.0);
  bowl.rotation.y = side === 1 ? -Math.PI / 2 - 0.18 : Math.PI / 2 + 0.18;
  bowl.position.set(side * 0.024, 0.0, -0.034);
  group.add(bowl);

  // Scapha fossa smooth backing between helix & antihelix so ear looks solid from every angle
  const scaphaBack = new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 10), material);
  scaphaBack.scale.set(0.34, 1.25, 0.82);
  scaphaBack.position.set(side * 0.056, 0.035, -0.072);
  scaphaBack.rotation.y = side * -0.26;
  group.add(scaphaBack);

  // Soft fleshy earlobe (lobus telinga)
  const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), material);
  lobe.scale.set(0.68, 1.06, 0.9);
  lobe.position.set(side * 0.03, -0.172, 0.008);
  group.add(lobe);

  // Tragus protective cartilage flap anterior to ear canal
  const tragus = new THREE.Mesh(new THREE.SphereGeometry(0.031, 10, 8), material);
  tragus.scale.set(0.65, 1.18, 0.84);
  tragus.position.set(side * 0.038, -0.022, 0.068);
  group.add(tragus);

  // Antitragus prominence opposite tragus across intertragic notch
  const antitragus = new THREE.Mesh(new THREE.SphereGeometry(0.023, 10, 8), material);
  antitragus.scale.set(0.85, 0.92, 0.9);
  antitragus.position.set(side * 0.042, -0.112, -0.008);
  group.add(antitragus);

  return group;
}
