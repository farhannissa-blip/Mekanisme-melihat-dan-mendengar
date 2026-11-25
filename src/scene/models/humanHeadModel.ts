import * as THREE from 'three';
import type { ProceduralTextures } from '../textures';
import type { AppMode } from '../../data/anatomyContent';
import { buildMensTexturedHair } from './hairModel';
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
 * Museum-grade sculpted 3D human head & bust on a digital science pedestal.
 * Uses smooth custom-sculpted BufferGeometry cranium/face (natural brow, recessed orbits,
 * defined cheekbones, seamless sculpted nose bridge/alae, philtrum/lips, jawline, chin,
 * sternocleidomastoid neck & collarbone) with fast zero-recompile transparency switching.
 */
export function buildHumanHeadModel(textures: ProceduralTextures): HumanHeadBundle {
  const root = new THREE.Group();
  root.name = 'HumanHeadRoot';

  const clickTargets: THREE.Object3D[] = [];

  // Static transparent:true avoids ANY shader recompilation when cutaway changes
  const skinMat = new THREE.MeshPhongMaterial({
    color: new THREE.Color('#ffffff'),
    map: textures.skinTone,
    specular: new THREE.Color('#5a4336'),
    shininess: 22,
    transparent: true,
    opacity: 1.0,
    depthWrite: true,
  });

  const lipMat = new THREE.MeshPhongMaterial({
    color: new THREE.Color('#c97a72'),
    specular: new THREE.Color('#7a4d48'),
    shininess: 34,
    transparent: true,
    opacity: 1.0,
    depthWrite: true,
  });

  const lipLineMat = new THREE.MeshLambertMaterial({
    color: new THREE.Color('#6f3a36'),
    transparent: true,
    opacity: 1.0,
    depthWrite: true,
  });

  const browMat = new THREE.MeshLambertMaterial({
    color: new THREE.Color('#2a211c'),
    transparent: true,
    opacity: 1.0,
    depthWrite: true,
  });

  const nostrilMat = new THREE.MeshLambertMaterial({
    color: new THREE.Color('#6e483d'),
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

    // Subtle clavicle ridge & sternocleidomastoid neck contour
    if (z > 0.1 && y > 0.56 && y < 0.72) {
      const clav =
        Math.exp(-Math.pow((y - 0.63) / 0.045, 2)) *
        Math.exp(-Math.pow((Math.abs(x) - 0.28) / 0.2, 2));
      z += clav * 0.028;
    }
    if (z > 0.05 && y >= 0.72 && y <= 1.04) {
      const scm =
        Math.exp(-Math.pow((Math.abs(x) - 0.16) / 0.075, 2)) *
        THREE.MathUtils.clamp((y - 0.72) / 0.3, 0, 1);
      z += scm * 0.018;
    }

    nbPos.setXYZ(i, x, y, z);
  }
  neckBustGeo.computeVertexNormals();
  headShellGroup.add(new THREE.Mesh(neckBustGeo, skinMat));

  // Sculpted Cranium & Proportional Face Surface (72x52 smooth anatomical mesh for crisp orbital sockets)
  const craniumGeo = new THREE.SphereGeometry(0.92, 72, 52);
  const pos = craniumGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const len = Math.sqrt(x * x + y * y + z * z) || 1;
    const nx = x / len;
    const ny = y / len;
    const nz = z / len;

    // Proportional human head ratios (width : height : depth)
    x *= 0.895;
    y *= 1.165;
    z *= 1.025;

    // Slight forehead refinement & cranial vault fullness
    if (ny > 0.25 && nz > 0.2) {
      const foreheadSmooth =
        Math.exp(-Math.pow((ny - 0.46) / 0.24, 2)) *
        Math.exp(-Math.pow(nx / 0.52, 2));
      z += foreheadSmooth * 0.025;
    }

    // Natural lower face taper, mandible jawline & chin eminence
    if (ny < 0.06) {
      const lower = THREE.MathUtils.clamp((0.06 - ny) / 1.0, 0, 1);
      x *= 1.0 - lower * 0.31;
      if (nz > 0) {
        const chinPeak =
          Math.exp(-Math.pow((ny + 0.74) / 0.19, 2)) *
          Math.exp(-Math.pow(nx / 0.26, 2));
        z += chinPeak * 0.145;

        // Subtle mentolabial sulcus (crease above chin)
        const chinCrease =
          Math.exp(-Math.pow((ny + 0.58) / 0.06, 2)) *
          Math.exp(-Math.pow(nx / 0.2, 2));
        z -= chinCrease * 0.024;

        // Defined mandibular jaw angle
        const jawAngle =
          Math.exp(-Math.pow((ny + 0.46) / 0.21, 2)) *
          Math.exp(-Math.pow((Math.abs(nx) - 0.6) / 0.2, 2));
        x += Math.sign(nx) * jawAngle * 0.052;
      } else {
        z *= 1.0 - lower * 0.38;
      }
    }

    // Occipital curve at back of skull
    if (nz < -0.15 && ny > -0.12) {
      const occ = Math.exp(-Math.pow((ny - 0.12) / 0.42, 2)) * -nz;
      z -= occ * 0.125;
    }

    // Detailed front facial landmarks
    if (nz > 0.3) {
      // Supraorbital brow arch
      const brow =
        Math.exp(-Math.pow((ny - 0.24) / 0.085, 2)) *
        Math.exp(-Math.pow(nx / 0.56, 2)) *
        THREE.MathUtils.clamp((nz - 0.38) * 1.65, 0, 1);
      z += brow * 0.058;

      // Gentle sculpted orbital contour around (±0.33, 1.66)
      const rightSocket =
        Math.exp(-Math.pow((nx - 0.4) / 0.155, 2)) *
        Math.exp(-Math.pow((ny - 0.037) / 0.115, 2));
      const leftSocket =
        Math.exp(-Math.pow((nx + 0.4) / 0.155, 2)) *
        Math.exp(-Math.pow((ny - 0.037) / 0.115, 2));
      z -= (rightSocket + leftSocket) * 0.12;

      // Sculpted nasal bridge emerging seamlessly from glabella
      const nasalRidge =
        Math.exp(-Math.pow(nx / 0.085, 2)) *
        Math.exp(-Math.pow((ny + 0.05) / 0.16, 2)) *
        THREE.MathUtils.clamp((nz - 0.62) * 2.8, 0, 1);
      z += nasalRidge * 0.095;

      // Zygomatic cheekbones
      const rightCheek =
        Math.exp(-Math.pow((nx - 0.45) / 0.21, 2)) *
        Math.exp(-Math.pow((ny + 0.11) / 0.15, 2));
      const leftCheek =
        Math.exp(-Math.pow((nx + 0.45) / 0.21, 2)) *
        Math.exp(-Math.pow((ny + 0.11) / 0.15, 2));
      z += (rightCheek + leftCheek) * 0.072;
      x += (rightCheek - leftCheek) * 0.036;

      // Subtle hollow below cheekbones
      const cheekHollow =
        Math.exp(-Math.pow((Math.abs(nx) - 0.48) / 0.16, 2)) *
        Math.exp(-Math.pow((ny + 0.33) / 0.14, 2));
      x -= Math.sign(nx) * cheekHollow * 0.022;

      // Natural temporal indentation
      const temple =
        Math.exp(-Math.pow((Math.abs(nx) - 0.72) / 0.15, 2)) *
        Math.exp(-Math.pow((ny - 0.2) / 0.21, 2));
      x -= Math.sign(nx) * temple * 0.044;

      // Oral mound & gentle philtrum groove
      const mouthMound =
        Math.exp(-Math.pow(nx / 0.27, 2)) * Math.exp(-Math.pow((ny + 0.41) / 0.16, 2));
      z += mouthMound * 0.062;

      const philtrum =
        Math.exp(-Math.pow(nx / 0.036, 2)) * Math.exp(-Math.pow((ny + 0.27) / 0.065, 2));
      z -= philtrum * 0.016;
    }

    pos.setXYZ(i, x, y + 1.62, z);
  }
  craniumGeo.computeVertexNormals();

  // Carve genuine symmetrical eye-socket openings behind the 360° periorbital eyelid rings
  // so facial skin triangles can NEVER slice across or obscure either eyeball
  const craniumIdx = craniumGeo.index;
  if (craniumIdx) {
    const isInsideEyeOpening = (vi: number) => {
      const vz = pos.getZ(vi);
      if (vz < 0.4) return false;
      const vx = Math.abs(pos.getX(vi));
      const vy = pos.getY(vi);
      const dx = (vx - EYE_SOCKET_X) / 0.114;
      const dy = (vy - EYE_SOCKET_Y) / 0.072;
      return dx * dx + dy * dy < 1.0;
    };
    const filtered: number[] = [];
    for (let i = 0; i < craniumIdx.count; i += 3) {
      const a = craniumIdx.getX(i);
      const b = craniumIdx.getX(i + 1);
      const c = craniumIdx.getX(i + 2);
      if (isInsideEyeOpening(a) || isInsideEyeOpening(b) || isInsideEyeOpening(c)) {
        continue;
      }
      filtered.push(a, b, c);
    }
    craniumGeo.setIndex(filtered);
  }

  headShellGroup.add(new THREE.Mesh(craniumGeo, skinMat));

  // Seamless Sculpted Nose Tip, Septum, Alae & Nostrils
  const noseGroup = new THREE.Group();
  noseGroup.position.set(0, 1.545, 0.91);

  const noseDorsumCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.17, -0.025),
    new THREE.Vector3(0, 0.05, 0.035),
    new THREE.Vector3(0, -0.075, 0.095),
    new THREE.Vector3(0, -0.115, 0.072),
  ]);
  const noseDorsumGeo = new THREE.TubeGeometry(noseDorsumCurve, 14, 0.056, 10, false);
  const ndPos = noseDorsumGeo.attributes.position;
  for (let i = 0; i < ndPos.count; i++) {
    const ny = ndPos.getY(i);
    const widthScale = THREE.MathUtils.lerp(0.92, 0.65, THREE.MathUtils.clamp((ny + 0.11) / 0.28, 0, 1));
    ndPos.setX(i, ndPos.getX(i) * widthScale);
  }
  noseDorsumGeo.computeVertexNormals();
  noseGroup.add(new THREE.Mesh(noseDorsumGeo, skinMat));

  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.064, 14, 12), skinMat);
  noseTip.position.set(0, -0.092, 0.095);
  noseTip.scale.set(1.06, 0.86, 0.96);
  noseGroup.add(noseTip);

  for (const side of [-1, 1]) {
    const ala = new THREE.Mesh(new THREE.SphereGeometry(0.054, 12, 10), skinMat);
    ala.position.set(side * 0.068, -0.115, 0.045);
    ala.scale.set(0.95, 0.76, 1.12);
    noseGroup.add(ala);

    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), nostrilMat);
    nostril.position.set(side * 0.042, -0.135, 0.056);
    nostril.scale.set(0.85, 0.45, 1.35);
    noseGroup.add(nostril);
  }
  detailFeaturesGroup.add(noseGroup);

  // Helper: build a smoothly tapered anatomical tube along a 3D curve (no origin-scale shift)
  const buildTaperedTube = (
    curve: THREE.CatmullRomCurve3,
    tubularSegments: number,
    baseRadius: number,
    radialSegments: number,
    yFlatten: number,
    zFlatten: number,
    minEndScale = 0.24
  ) => {
    const geo = new THREE.TubeGeometry(curve, tubularSegments, baseRadius, radialSegments, false);
    const p = geo.attributes.position;
    const ringStride = radialSegments + 1;

    for (let i = 0; i <= tubularSegments; i++) {
      const t = i / tubularSegments;
      const center = curve.getPointAt(t);
      // Smooth sine arch taper: fuller in middle, delicately tapered at corners
      const taper = minEndScale + (1 - minEndScale) * Math.pow(Math.sin(t * Math.PI), 0.72);

      for (let j = 0; j < ringStride; j++) {
        const idx = i * ringStride + j;
        const dx = (p.getX(idx) - center.x) * taper;
        const dy = (p.getY(idx) - center.y) * taper * yFlatten;
        const dz = (p.getZ(idx) - center.z) * taper * zFlatten;
        p.setXYZ(idx, center.x + dx, center.y + dy, center.z + dz);
      }
    }
    geo.computeVertexNormals();
    return geo;
  };

  // Sculpted 3D Mouth (Cupid's Bow Upper Lip, Full Lower Lip & Gentle Smile Seam)
  // Positioned flush on the sculpted oral mound surface (y ≈ 1.225, z ≈ 0.935 center → 0.874 corners)
  const mouthGroup = new THREE.Group();
  mouthGroup.name = 'SculptedMouth';

  // Upper Lip (with soft Cupid's bow dip at center & gentle upward corners)
  const upperLipCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.168, 1.236, 0.868),
    new THREE.Vector3(-0.095, 1.244, 0.916),
    new THREE.Vector3(-0.042, 1.254, 0.936),
    new THREE.Vector3(0.0, 1.246, 0.944),
    new THREE.Vector3(0.042, 1.254, 0.936),
    new THREE.Vector3(0.095, 1.244, 0.916),
    new THREE.Vector3(0.168, 1.236, 0.868),
  ]);
  const upperLip = new THREE.Mesh(
    buildTaperedTube(upperLipCurve, 24, 0.029, 10, 0.82, 0.92, 0.22),
    lipMat
  );
  mouthGroup.add(upperLip);

  // Lower Lip (natural soft fullness below lip seam)
  const lowerLipCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.164, 1.232, 0.87),
    new THREE.Vector3(-0.088, 1.206, 0.918),
    new THREE.Vector3(0.0, 1.198, 0.942),
    new THREE.Vector3(0.088, 1.206, 0.918),
    new THREE.Vector3(0.164, 1.232, 0.87),
  ]);
  const lowerLip = new THREE.Mesh(
    buildTaperedTube(lowerLipCurve, 24, 0.034, 10, 0.86, 0.94, 0.2),
    lipMat
  );
  mouthGroup.add(lowerLip);

  // Delicate Oral Parting Line (Garis Bibir dengan senyum ramah & alami)
  const mouthSeamCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.172, 1.238, 0.87),
    new THREE.Vector3(-0.085, 1.224, 0.928),
    new THREE.Vector3(0.0, 1.223, 0.95),
    new THREE.Vector3(0.085, 1.224, 0.928),
    new THREE.Vector3(0.172, 1.238, 0.87),
  ]);
  const mouthSeam = new THREE.Mesh(
    buildTaperedTube(mouthSeamCurve, 22, 0.0085, 8, 0.72, 0.85, 0.35),
    lipLineMat
  );
  mouthGroup.add(mouthSeam);

  detailFeaturesGroup.add(mouthGroup);

  // Anatomical Eyebrows (flush on supraorbital brow arch)
  for (const side of [-1, 1]) {
    const browCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.125, 1.848, 0.912),
      new THREE.Vector3(side * 0.285, 1.878, 0.892),
      new THREE.Vector3(side * 0.445, 1.856, 0.808),
      new THREE.Vector3(side * 0.555, 1.812, 0.695),
    ]);
    const browMesh = new THREE.Mesh(
      buildTaperedTube(browCurve, 16, 0.022, 8, 0.68, 0.6, 0.28),
      browMat
    );
    detailFeaturesGroup.add(browMesh);
  }

  // Symmetrical Sculpted Anatomical Upper & Lower Eyelids (hugging both eyeballs cleanly)
  const eyelidsBundle = buildSymmetricalEyelids(skinMat);
  detailFeaturesGroup.add(eyelidsBundle.group);

  // Sculpted Men's Short Textured Haircut (contoured base + layered directional hair clumps)
  const hairBundle = buildMensTexturedHair(textures);
  detailFeaturesGroup.add(hairBundle.group);

  // Left Intact External Eye (100% symmetrical anatomical match to right interactive eyeball)
  const leftEyeGroup = new THREE.Group();
  leftEyeGroup.position.set(-EYE_SOCKET_X, EYE_SOCKET_Y, EYE_SOCKET_Z);
  const leftScleraMat = new THREE.MeshPhongMaterial({
    color: '#ece8e1',
    specular: '#d4d0c8',
    shininess: 34,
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

  const leftIrisMat = new THREE.MeshLambertMaterial({
    map: textures.irisColor,
    transparent: true,
    opacity: 1,
    depthWrite: true,
  });
  const leftIris = new THREE.Mesh(new THREE.CircleGeometry(0.0715, 26), leftIrisMat);
  leftIris.position.set(0, 0, 0.1225);
  leftEyeGroup.add(leftIris);

  const leftPupil = new THREE.Mesh(
    new THREE.CircleGeometry(0.0255, 18),
    new THREE.MeshBasicMaterial({ color: '#03050a' })
  );
  leftPupil.position.set(0, 0, 0.124);
  leftEyeGroup.add(leftPupil);

  // Subtle curved cornea dome matching right eye's glossy anterior surface
  const leftCorneaPts: THREE.Vector2[] = [];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    const angle = t * Math.PI * 0.48;
    leftCorneaPts.push(new THREE.Vector2(Math.sin(angle) * 0.083, Math.cos(angle) * 0.0525));
  }
  const leftCorneaGeo = new THREE.LatheGeometry(leftCorneaPts, 20);
  leftCorneaGeo.rotateX(Math.PI * 0.5);
  const leftCorneaMat = new THREE.MeshPhongMaterial({
    color: '#e0f2fe',
    specular: '#ffffff',
    shininess: 160,
    transparent: true,
    opacity: 0.3,
    depthWrite: false,
  });
  const leftCornea = new THREE.Mesh(leftCorneaGeo, leftCorneaMat);
  leftCornea.position.set(0, 0, 0.1205);
  leftEyeGroup.add(leftCornea);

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
    skinMat,
    lipMat,
    lipLineMat,
    ...hairBundle.materials,
    ...eyelidsBundle.materials,
    browMat,
    nostrilMat,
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

    skinMat.opacity = shellOpacity;
    lipMat.opacity = shellOpacity;
    lipLineMat.opacity = shellOpacity;
    nostrilMat.opacity = shellOpacity;
    const hairOpacity = THREE.MathUtils.lerp(1.0, 0.1, effectiveCut) * (1 - comparisonHide * 0.92);
    for (let i = 0; i < hairBundle.materials.length; i++) {
      hairBundle.materials[i].opacity = hairOpacity;
    }
    for (let i = 0; i < eyelidsBundle.materials.length; i++) {
      eyelidsBundle.materials[i].opacity = shellOpacity;
    }
    browMat.opacity = shellOpacity;
    leftScleraMat.opacity = THREE.MathUtils.lerp(1.0, 0.16, effectiveCut) * (1 - comparisonHide);
    leftIrisMat.opacity = THREE.MathUtils.lerp(1.0, 0.16, effectiveCut) * (1 - comparisonHide);
    leftCorneaMat.opacity = THREE.MathUtils.lerp(0.3, 0.04, effectiveCut) * (1 - comparisonHide);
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
 * Reusable composite sculpted outer ear (pinna / daun telinga):
 * Helix rim, antihelix fold, triangular fossa, concha bowl, tragus, antitragus & earlobe.
 */
export function buildSculptedPinna(material: THREE.Material, side: 1 | -1): THREE.Group {
  const group = new THREE.Group();

  // Outer curled helix rim
  const helixCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.04, 0.068),
    new THREE.Vector3(side * 0.048, 0.185, 0.036),
    new THREE.Vector3(side * 0.088, 0.16, -0.075),
    new THREE.Vector3(side * 0.09, -0.02, -0.118),
    new THREE.Vector3(side * 0.056, -0.16, -0.055),
    new THREE.Vector3(side * 0.018, -0.198, 0.015),
    new THREE.Vector3(0.0, -0.185, 0.055),
  ]);
  group.add(new THREE.Mesh(new THREE.TubeGeometry(helixCurve, 20, 0.03, 8, false), material));

  // Inner antihelix ridge
  const antiHelixCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(side * 0.034, 0.125, 0.01),
    new THREE.Vector3(side * 0.056, 0.055, -0.052),
    new THREE.Vector3(side * 0.048, -0.065, -0.054),
    new THREE.Vector3(side * 0.028, -0.115, 0.005),
  ]);
  group.add(new THREE.Mesh(new THREE.TubeGeometry(antiHelixCurve, 14, 0.023, 7, false), material));

  // Upper antihelix crus
  const crusCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(side * 0.048, 0.07, -0.035),
    new THREE.Vector3(side * 0.032, 0.115, 0.032),
  ]);
  group.add(new THREE.Mesh(new THREE.TubeGeometry(crusCurve, 8, 0.016, 6, false), material));

  // Concha acoustic funnel bowl
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.112, 14, 10, 0, Math.PI), material);
  bowl.scale.set(0.56, 1.28, 0.96);
  bowl.rotation.y = side === 1 ? -Math.PI / 2 : Math.PI / 2;
  bowl.position.set(side * 0.018, 0.0, -0.028);
  group.add(bowl);

  // Soft earlobe
  const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.054, 10, 10), material);
  lobe.scale.set(0.66, 1.04, 0.88);
  lobe.position.set(side * 0.024, -0.172, 0.006);
  group.add(lobe);

  // Tragus protective flap
  const tragus = new THREE.Mesh(new THREE.SphereGeometry(0.031, 10, 8), material);
  tragus.scale.set(0.62, 1.18, 0.82);
  tragus.position.set(side * 0.034, -0.02, 0.068);
  group.add(tragus);

  // Antitragus
  const antitragus = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), material);
  antitragus.position.set(side * 0.034, -0.11, -0.008);
  group.add(antitragus);

  return group;
}
