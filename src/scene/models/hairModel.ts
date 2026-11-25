import * as THREE from 'three';
import type { ProceduralTextures } from '../textures';

export interface SculptedHairBundle {
  group: THREE.Group;
  materials: THREE.MeshPhongMaterial[];
}

/**
 * Exact anatomical skull surface evaluator matching craniumGeo in humanHeadModel.ts.
 * Ensures every hair vertex and clump hugs the cranium cleanly with zero gap and zero clipping.
 */
function evaluateSkullSurface(nx: number, ny: number, nz: number): THREE.Vector3 {
  const len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
  const ux = nx / len;
  const uy = ny / len;
  const uz = nz / len;

  const r = 0.92;
  let x = ux * r * 0.895;
  let y = uy * r * 1.165;
  let z = uz * r * 1.025;

  // Forehead smooth lift
  if (uy > 0.25 && uz > 0.2) {
    const foreheadSmooth =
      Math.exp(-Math.pow((uy - 0.46) / 0.24, 2)) * Math.exp(-Math.pow(ux / 0.52, 2));
    z += foreheadSmooth * 0.025;
  }

  // Lower face taper & occipital back taper
  if (uy < 0.06) {
    const lower = THREE.MathUtils.clamp((0.06 - uy) / 1.0, 0, 1);
    x *= 1.0 - lower * 0.31;
    if (uz <= 0) {
      z *= 1.0 - lower * 0.38;
    }
  }

  // Occipital curve at back of skull
  if (uz < -0.15 && uy > -0.12) {
    const occ = Math.exp(-Math.pow((uy - 0.12) / 0.42, 2)) * -uz;
    z -= occ * 0.125;
  }

  // Temporal indentation on upper-front sides
  if (uz > 0.3) {
    const temple =
      Math.exp(-Math.pow((Math.abs(ux) - 0.72) / 0.15, 2)) *
      Math.exp(-Math.pow((uy - 0.2) / 0.21, 2));
    x -= Math.sign(ux) * temple * 0.044;
  }

  return new THREE.Vector3(x, y + 1.62, z);
}

/**
 * Natural male hairline latitude (phi from top pole, in radians) around azimuth angle theta:
 * - theta = 0 is straight front (+Z, forehead)
 * - theta = ±PI/2 are left/right sides (ears at z ≈ -0.04, x ≈ ±0.83)
 * - theta = ±PI is straight back (-Z, clean tapered nape well above neck)
 */
function getMaleHairlinePhi(theta: number): number {
  const absT = Math.abs(theta); // 0 (front) -> PI (back)

  // Gentle organic irregularity at front/temples, smoothly damped at nape for a neat tapered cut
  const backCleanMask = THREE.MathUtils.smoothstep(absT, 1.85, 2.55);
  const organicWobble =
    (Math.sin(theta * 5.0 + 0.45) * 0.012 + Math.cos(theta * 9.0 - 0.35) * 0.006) *
    (1.0 - backCleanMask * 0.78);

  // Smooth transition: forehead (1.08) -> side (1.44) -> behind ear (1.70) -> clean tapered nape (1.81)
  const frontToSide = THREE.MathUtils.smoothstep(absT, 0.72, 1.48);
  const sideToMastoid = THREE.MathUtils.smoothstep(absT, 1.66, 2.28);
  const mastoidToNape = THREE.MathUtils.smoothstep(absT, 2.25, 2.85);

  let phi = THREE.MathUtils.lerp(1.08, 1.45, frontToSide);
  phi = THREE.MathUtils.lerp(phi, 1.72, sideToMastoid);
  phi = THREE.MathUtils.lerp(phi, 1.81, mastoidToNape);

  // Subtle natural male temple corner recess (absT ≈ 0.60 rad)
  const templeRecess = Math.exp(-Math.pow((absT - 0.6) / 0.2, 2)) * -0.07;

  // Neat tapered sideburn dipping gently in front of the ear tragus (absT ≈ 1.32 rad)
  const sideburnDip = Math.exp(-Math.pow((absT - 1.32) / 0.13, 2)) * 0.17;

  // Clean arch hugging closely over the ear helix so the pinna remains 100% unobstructed (absT ≈ 1.60 rad)
  const earArchCutout = Math.exp(-Math.pow((absT - 1.6) / 0.17, 2)) * -0.1;

  // Subtle natural upward center-nape arch for an anatomical tapered male neckline (never boxy or low)
  const napeCenterArch = Math.exp(-Math.pow((absT - Math.PI) / 0.42, 2)) * -0.022;

  return phi + organicWobble + templeRecess + sideburnDip + earArchCutout + napeCenterArch;
}

/**
 * Shared radial hair-volume thickness profile over the skull surface.
 * Used by both the watertight base mesh AND sculpted micro-clumps so every lock hugs
 * the sculpted hair mass cleanly with zero floating gaps and zero skull penetration.
 */
function evaluateHairBaseOffset(
  nx: number,
  ny: number,
  nz: number,
  theta: number,
  phi: number,
  v: number
): number {
  const topMask = THREE.MathUtils.smoothstep(ny, 0.3, 0.85);
  const upperFrontBoost =
    THREE.MathUtils.smoothstep(nz, -0.08, 0.72) * THREE.MathUtils.smoothstep(ny, 0.36, 0.82);

  // Balanced occipital & upper-back crown fullness (neither puffed out nor flat-painted)
  const backMask = THREE.MathUtils.smoothstep(-nz, 0.05, 0.72);
  const upperBackVolume =
    backMask * THREE.MathUtils.smoothstep(ny, 0.18, 0.78) * 0.024;
  const midOccipitalVolume =
    backMask * Math.exp(-Math.pow((phi - 1.18) / 0.45, 2)) * 0.017;

  // Progressive barber-tapered fade approaching hairline, sideburns, and nape
  const napeTaperStart = THREE.MathUtils.lerp(0.76, 0.68, backMask);
  const edgeFade = 1.0 - THREE.MathUtils.smoothstep(v, napeTaperStart, 1.0);

  // Integrated multi-frequency organic hair-flow ripples (continuous across theta = ±PI!)
  // Radiates gently with natural curved growth from the slightly off-center back crown
  const crownCurveShift = Math.sin(phi * 1.9) * 0.42 + (backMask * Math.sin(theta) * 0.35);
  const waveA = Math.sin(theta * 12.0 + phi * 3.2 + crownCurveShift);
  const waveB = Math.cos(theta * 19.0 - phi * 2.4 + Math.sin(theta * 3.0) * 0.6);
  const waveC = Math.sin(theta * 7.0 + phi * 5.2 - 0.5);

  // Damp ripples right at the very top pole (phi -> 0) to prevent any geometric pinch
  const poleFade = THREE.MathUtils.smoothstep(phi, 0.06, 0.28);
  const strandRelief =
    (waveA * 0.45 + waveB * 0.35 + waveC * 0.2) *
    0.0065 *
    (0.4 + 0.6 * topMask + 0.25 * backMask) *
    poleFade *
    edgeFade;

  // Subtle modern side-swept top volume
  const sweepAsym = Math.exp(-Math.pow((nx - 0.2) / 0.52, 2)) * topMask * 0.019;

  const thickness =
    (0.013 +
      topMask * 0.041 +
      upperFrontBoost * 0.02 +
      upperBackVolume +
      midOccipitalVolume +
      sweepAsym) *
      edgeFade +
    0.0028;

  // Tuck the final hairline border ring subtly into the skull so there is NEVER a visible gap or shelf
  const borderTuck = v > 0.94 ? THREE.MathUtils.smoothstep(v, 0.94, 1.0) * -0.0055 : 0;

  return thickness + strandRelief + borderTuck;
}

/**
 * Builds the seamless, watertight sculpted hair base shell hugging the cranium.
 * Features exact integer UV wrapping and welded seam normals along theta = ±PI so the
 * back of the head has ZERO vertical seam, ZERO crown pinch, and a soft tapered neckline.
 */
function buildContouredHairBase(): THREE.BufferGeometry {
  const radialSegs = 72;
  const ringSegs = 28;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r <= ringSegs; r++) {
    const v = r / ringSegs; // 0 = crown center, 1 = hairline/nape border

    for (let s = 0; s <= radialSegs; s++) {
      const u = s / radialSegs;
      const theta = (u - 0.5) * Math.PI * 2; // -PI (back) -> 0 (front) -> +PI (back)
      const maxPhi = getMaleHairlinePhi(theta);

      // Keep crown cleanly closed with zero pinhole while giving dense detail down to nape
      const phi = r === 0 ? 0.0005 : v * maxPhi;

      const sinPhi = Math.sin(phi);
      const nx = sinPhi * Math.sin(theta);
      const ny = Math.cos(phi);
      const nz = sinPhi * Math.cos(theta);

      const skullPt = evaluateSkullSurface(nx, ny, nz);
      const outDir = new THREE.Vector3(skullPt.x, skullPt.y - 1.62, skullPt.z).normalize();
      const offset = evaluateHairBaseOffset(nx, ny, nz, theta, phi, v);

      const finalPt = skullPt.addScaledVector(outDir, offset);
      positions.push(finalPt.x, finalPt.y, finalPt.z);

      // Exact integer horizontal repeat (6.0) eliminates any texture seam at center back (theta = ±PI)
      uvs.push(u * 6.0, v * 2.6);
    }
  }

  const stride = radialSegs + 1;
  for (let r = 0; r < ringSegs; r++) {
    for (let s = 0; s < radialSegs; s++) {
      const a = r * stride + s;
      const b = a + 1;
      const c = (r + 1) * stride + s;
      const d = c + 1;
      // Front-facing outward winding: (c-a) x (b-a) = (-Y) x (+X) = +Z outward
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  // Weld seam normals at s = 0 & s = radialSegs (theta = ±PI) + crown pole for silky back shading
  const normAttr = geo.attributes.normal as THREE.BufferAttribute;
  const nA = new THREE.Vector3();
  const nB = new THREE.Vector3();
  for (let r = 0; r <= ringSegs; r++) {
    if (r === 0) {
      for (let s = 0; s <= radialSegs; s++) {
        normAttr.setXYZ(s, 0, 1, 0);
      }
      continue;
    }
    const i0 = r * stride;
    const i1 = r * stride + radialSegs;
    nA.fromBufferAttribute(normAttr, i0);
    nB.fromBufferAttribute(normAttr, i1);
    nA.add(nB).normalize();
    normAttr.setXYZ(i0, nA.x, nA.y, nA.z);
    normAttr.setXYZ(i1, nA.x, nA.y, nA.z);
  }
  normAttr.needsUpdate = true;

  return geo;
}

interface LockSpec {
  points: THREE.Vector3[];
  width: number;
  thickness: number;
  segments?: number;
  highlight?: boolean;
  /** Softness of tip taper: higher = gentler blended tip (avoids spiky/jagged strips) */
  tipPower?: number;
}

/**
 * Builds a softly-feathered, scalp-blended hair clump along a 3D curve.
 * Uses a low-profile rounded arch whose outer margins tuck into the underlying hair base
 * so clumps merge visually into one cohesive haircut rather than floating strips/panels.
 */
function buildSculptedLockGeometry(spec: LockSpec): THREE.BufferGeometry {
  const segs = spec.segments ?? 9;
  const curve = new THREE.CatmullRomCurve3(spec.points);
  const tipPow = spec.tipPower ?? 1.55;

  // 8-point feathered crescent cross-section: rounded crown ridge with tucked-in margins
  const profile: Array<[number, number, number]> = [
    // [sideFactor, normalFactor, uCoord]
    [-1.0, -0.32, 0.0],
    [-0.7, 0.28, 0.18],
    [-0.28, 0.86, 0.36],
    [0.0, 1.0, 0.5],
    [0.28, 0.86, 0.64],
    [0.7, 0.28, 0.82],
    [1.0, -0.32, 1.0],
    [0.0, -0.45, 0.5], // buried underside spine
  ];
  const ringCount = profile.length;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const headCenter = new THREE.Vector3(0, 1.62, 0);
  const upVec = new THREE.Vector3();
  const sideVec = new THREE.Vector3();

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const pt = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t).normalize();

    upVec.copy(pt).sub(headCenter).normalize();
    sideVec.crossVectors(tangent, upVec);
    if (sideVec.lengthSq() < 0.0001) {
      sideVec.set(1, 0, 0);
    } else {
      sideVec.normalize();
    }
    upVec.crossVectors(sideVec, tangent).normalize();

    // Organic hair clump profile: anchored root -> smooth body -> softly feathered tip
    const rootTaper = THREE.MathUtils.smoothstep(t, 0.0, 0.22);
    const tipTaper = 1.0 - Math.pow(t, tipPow);
    const widthScale = (0.36 + 0.64 * rootTaper) * Math.max(0.08, tipTaper);
    const thickScale = (0.28 + 0.72 * rootTaper) * Math.max(0.06, tipTaper);

    const halfW = spec.width * 0.5 * widthScale;
    const thick = spec.thickness * thickScale;

    for (let j = 0; j < ringCount; j++) {
      const [sx, ny, uCoord] = profile[j];
      const vx = pt.x + sideVec.x * (sx * halfW) + upVec.x * (ny * thick);
      const vy = pt.y + sideVec.y * (sx * halfW) + upVec.y * (ny * thick);
      const vz = pt.z + sideVec.z * (sx * halfW) + upVec.z * (ny * thick);
      positions.push(vx, vy, vz);
      uvs.push(uCoord, t * 1.1);
    }
  }

  for (let i = 0; i < segs; i++) {
    for (let j = 0; j < ringCount; j++) {
      const nextJ = (j + 1) % ringCount;
      const a = i * ringCount + j;
      const b = i * ringCount + nextJ;
      const c = (i + 1) * ringCount + j;
      const d = (i + 1) * ringCount + nextJ;
      // Outward-facing winding: (b-a) x (c-a) = (+sideVec) x (+tangent) = +upVec
      indices.push(a, b, c);
      indices.push(b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Lightweight BufferGeometry merger (keeps total hair draw calls to 3 for mobile/tablet speed).
 */
function mergeSimpleGeometries(geos: THREE.BufferGeometry[]): THREE.BufferGeometry {
  let totalVerts = 0;
  let totalIndices = 0;
  for (const g of geos) {
    totalVerts += g.attributes.position.count;
    totalIndices += g.index ? g.index.count : 0;
  }

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);
  const indices = new Uint32Array(totalIndices);

  let vOffset = 0;
  let iOffset = 0;

  for (const g of geos) {
    const pos = g.attributes.position;
    const norm = g.attributes.normal;
    const uv = g.attributes.uv;
    const idx = g.index;

    positions.set(pos.array as Float32Array, vOffset * 3);
    if (norm) normals.set(norm.array as Float32Array, vOffset * 3);
    if (uv) uvs.set(uv.array as Float32Array, vOffset * 2);

    if (idx) {
      for (let k = 0; k < idx.count; k++) {
        indices[iOffset + k] = idx.getX(k) + vOffset;
      }
      iOffset += idx.count;
    }

    vOffset += pos.count;
    g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  merged.setIndex(new THREE.BufferAttribute(indices, 1));
  return merged;
}

/**
 * Normalizes any azimuth angle theta into [-PI, +PI].
 */
function wrapTheta(theta: number): number {
  let t = theta;
  while (t > Math.PI) t -= Math.PI * 2;
  while (t < -Math.PI) t += Math.PI * 2;
  return t;
}

/**
 * Places a control point directly relative to the sculpted contoured hair base surface
 * at spherical (theta, phi) + extraOffset (negative tucks inside base, positive lifts gently).
 */
function hairBasePtAt(theta: number, phi: number, extraOffset: number): THREE.Vector3 {
  const wTheta = wrapTheta(theta);
  const maxPhi = getMaleHairlinePhi(wTheta);
  const clampedPhi = THREE.MathUtils.clamp(phi, 0.005, maxPhi - 0.015);
  const v = THREE.MathUtils.clamp(clampedPhi / maxPhi, 0, 1);

  const sinP = Math.sin(clampedPhi);
  const nx = sinP * Math.sin(wTheta);
  const ny = Math.cos(clampedPhi);
  const nz = sinP * Math.cos(wTheta);

  const pt = evaluateSkullSurface(nx, ny, nz);
  const out = new THREE.Vector3(pt.x, pt.y - 1.62, pt.z).normalize();
  const baseOffset = evaluateHairBaseOffset(nx, ny, nz, wTheta, clampedPhi, v);
  return pt.addScaledVector(out, baseOffset + extraOffset);
}

/**
 * Builds a complete, anatomically fitted 3D short-textured men's haircut:
 * - Seamless contoured hair base with natural hairline, clean ear arch, and tapered nape
 * - Cohesive sculpted hair clumps on top/front, natural curved crown flow, closely shingled
 *   short back occipital layers, and sleek tapered sides (zero hanging strips or gaps).
 */
export function buildMensTexturedHair(textures: ProceduralTextures): SculptedHairBundle {
  const group = new THREE.Group();
  group.name = 'MensShortTexturedHair';

  // Soft natural matte-velvet hair shading (never plastic/glossy, never crushed black)
  const baseMat = new THREE.MeshPhongMaterial({
    color: new THREE.Color('#f4ece6'),
    map: textures.hairStrands,
    bumpMap: textures.hairBump,
    bumpScale: 0.018,
    specular: new THREE.Color('#42332a'),
    shininess: 11,
    transparent: true,
    opacity: 1.0,
    depthWrite: true,
  });

  const mainClumpMat = new THREE.MeshPhongMaterial({
    color: new THREE.Color('#fbf2eb'),
    map: textures.hairStrands,
    bumpMap: textures.hairBump,
    bumpScale: 0.021,
    specular: new THREE.Color('#4b3a30'),
    shininess: 14,
    transparent: true,
    opacity: 1.0,
    depthWrite: true,
  });

  const accentClumpMat = new THREE.MeshPhongMaterial({
    color: new THREE.Color('#ffe9da'),
    map: textures.hairStrands,
    bumpMap: textures.hairBump,
    bumpScale: 0.021,
    specular: new THREE.Color('#564337'),
    shininess: 16,
    transparent: true,
    opacity: 1.0,
    depthWrite: true,
  });

  // 1. Watertight contoured anatomical hair base shell
  const baseMesh = new THREE.Mesh(buildContouredHairBase(), baseMat);
  baseMesh.name = 'HairContouredBase';
  group.add(baseMesh);

  // 2. Cohesive sculpted directional hair clumps
  const mainLockGeos: THREE.BufferGeometry[] = [];
  const accentLockGeos: THREE.BufferGeometry[] = [];

  let seed = 2026;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const addLock = (spec: LockSpec) => {
    const geo = buildSculptedLockGeometry(spec);
    if (spec.highlight) {
      accentLockGeos.push(geo);
    } else {
      mainLockGeos.push(geo);
    }
  };

  // =========================================================================
  // A. TOP & UPPER CROWN LAYERED LOCKS (Swept gently forward & to the right)
  // =========================================================================
  const topRows = [
    { count: 7, startPhi: 0.08, endPhi: 0.56, lift: 0.014, width: 0.132, thick: 0.025 },
    { count: 8, startPhi: 0.24, endPhi: 0.78, lift: 0.016, width: 0.125, thick: 0.026 },
    { count: 8, startPhi: 0.42, endPhi: 0.94, lift: 0.015, width: 0.118, thick: 0.024 },
    { count: 7, startPhi: 0.58, endPhi: 1.04, lift: 0.012, width: 0.108, thick: 0.021 },
  ];

  topRows.forEach((row, rowIdx) => {
    for (let i = 0; i < row.count; i++) {
      const frac = row.count > 1 ? i / (row.count - 1) : 0.5;
      const startTheta = THREE.MathUtils.lerp(-0.96, 0.78, frac) + (rand() - 0.5) * 0.08;
      const sweepDelta = 0.2 + (rand() - 0.5) * 0.06;
      const jitterPhi = (rand() - 0.5) * 0.04;

      const sPhi = Math.max(0.04, row.startPhi + jitterPhi);
      const tipTheta = startTheta + sweepDelta;
      const ePhi = Math.min(getMaleHairlinePhi(tipTheta) - 0.02, row.endPhi + jitterPhi);

      // Root & tip softly tucked into the sculpted base; mid-body gives natural layered volume
      const p0 = hairBasePtAt(startTheta, sPhi, -0.004);
      const p1 = hairBasePtAt(
        startTheta + sweepDelta * 0.42,
        THREE.MathUtils.lerp(sPhi, ePhi, 0.36),
        row.lift + rand() * 0.005
      );
      const p2 = hairBasePtAt(
        startTheta + sweepDelta * 0.8,
        THREE.MathUtils.lerp(sPhi, ePhi, 0.74),
        row.lift * 0.78 + rand() * 0.004
      );
      const p3 = hairBasePtAt(tipTheta, ePhi, -0.003);

      addLock({
        points: [p0, p1, p2, p3],
        width: row.width * (0.92 + rand() * 0.16),
        thickness: row.thick * (0.9 + rand() * 0.18),
        segments: 9,
        highlight: (i + rowIdx) % 4 === 1,
      });
    }
  });

  // =========================================================================
  // B. FRONT TEXTURED FRINGE (Soft short bangs neatly above eyebrows)
  // =========================================================================
  const fringeCount = 9;
  for (let i = 0; i < fringeCount; i++) {
    const frac = i / (fringeCount - 1);
    const startTheta = THREE.MathUtils.lerp(-0.62, 0.54, frac);
    const sweep = 0.16 + (rand() - 0.5) * 0.06;
    const tipTheta = startTheta + sweep;
    const hairline = getMaleHairlinePhi(tipTheta);

    const p0 = hairBasePtAt(startTheta, hairline - 0.32, -0.003);
    const p1 = hairBasePtAt(startTheta + sweep * 0.48, hairline - 0.15, 0.013 + rand() * 0.005);
    const p2 = hairBasePtAt(tipTheta, hairline - 0.015 + (rand() - 0.5) * 0.02, -0.002);

    addLock({
      points: [p0, p1, p2],
      width: 0.096 + rand() * 0.02,
      thickness: 0.02 + rand() * 0.005,
      segments: 7,
      highlight: i % 3 === 0,
    });
  }

  // =========================================================================
  // C. COHESIVE BACK CROWN & OCCIPITAL SHINGLED SHORT LAYERS
  // Small, closely overlapping, gently curved short tufts that hug the skull
  // contour and merge cleanly into the tapered nape — zero hanging strips!
  // =========================================================================
  // Tier 1: Back-crown transition (natural curved growth fanning smoothly from slightly off-center crown)
  // Tier 2: Upper-mid occipital short textured tufts
  // Tier 3: Mid-lower occipital fine tapered shingle layer (ends cleanly above the sleek nape fade)
  const backTiers = [
    {
      count: 12,
      arcHalf: 1.38,
      startPhi: 0.14,
      endPhi: 0.54,
      lift: 0.01,
      width: 0.112,
      thick: 0.017,
      curveBias: 0.14,
    },
    {
      count: 16,
      arcHalf: 1.48,
      startPhi: 0.42,
      endPhi: 0.88,
      lift: 0.0085,
      width: 0.114,
      thick: 0.015,
      curveBias: 0.12,
    },
    {
      count: 18,
      arcHalf: 1.46,
      startPhi: 0.78,
      endPhi: 1.24,
      lift: 0.0065,
      width: 0.11,
      thick: 0.0125,
      curveBias: 0.09,
    },
    {
      count: 16,
      arcHalf: 1.28,
      startPhi: 1.12,
      endPhi: 1.54,
      lift: 0.0045,
      width: 0.102,
      thick: 0.01,
      curveBias: 0.06,
    },
  ];

  backTiers.forEach((tier, tIdx) => {
    for (let i = 0; i < tier.count; i++) {
      // Stagger each row half-a-step so seams never align vertically into columns
      const stagger = tIdx % 2 === 0 ? 0.0 : 0.42 / tier.count;
      const frac = THREE.MathUtils.clamp(i / (tier.count - 1) + stagger - 0.21 / tier.count, 0, 1);

      // Cover entire rear + 3/4-back arc cleanly (around theta = PI)
      const angleOffset = THREE.MathUtils.lerp(-tier.arcHalf, tier.arcHalf, frac);
      const jitterT = (rand() - 0.5) * 0.06;
      const startTheta = wrapTheta(Math.PI + angleOffset + jitterT);

      // Natural slightly curved growth direction from off-center crown whorl (+0.16 rad bias)
      // Gently sweeps outward toward ears on the flanks & slightly diagonally down at center-back
      const whorlRel = angleOffset - 0.16;
      const naturalCurve =
        Math.sign(whorlRel) * Math.min(0.2, Math.abs(whorlRel) * 0.14) +
        tier.curveBias * 0.32 +
        (rand() - 0.5) * 0.07;

      const midTheta = wrapTheta(startTheta + naturalCurve * 0.52);
      const endTheta = wrapTheta(startTheta + naturalCurve);

      const jitterPhi = (rand() - 0.5) * 0.045;
      const sPhi = Math.max(0.08, tier.startPhi + jitterPhi);

      // Keep every back clump cleanly ABOVE the sleek tapered nape edge (never dangling)
      const maxAllowedPhi = getMaleHairlinePhi(endTheta) - 0.18;
      const ePhi = Math.min(maxAllowedPhi, tier.endPhi + jitterPhi);
      if (ePhi - sPhi < 0.16) continue;

      const p0 = hairBasePtAt(startTheta, sPhi, -0.0045);
      const p1 = hairBasePtAt(
        midTheta,
        THREE.MathUtils.lerp(sPhi, ePhi, 0.46),
        tier.lift + rand() * 0.0025
      );
      const p2 = hairBasePtAt(
        wrapTheta(startTheta + naturalCurve * 0.84),
        THREE.MathUtils.lerp(sPhi, ePhi, 0.8),
        tier.lift * 0.48
      );
      const p3 = hairBasePtAt(endTheta, ePhi, -0.004);

      addLock({
        points: [p0, p1, p2, p3],
        width: tier.width * (0.9 + rand() * 0.2),
        thickness: tier.thick * (0.9 + rand() * 0.18),
        segments: 7,
        highlight: (i + tIdx * 2) % 4 === 2,
        tipPower: 1.45,
      });
    }
  });

  // =========================================================================
  // D. LEFT & RIGHT TAPERED SIDE LOCKS (Bridging temples, ears & 3/4-back)
  // =========================================================================
  for (const side of [-1, 1]) {
    // Upper side transition (connects fuller top smoothly down to tapered sides)
    const upperSideThetas = [0.82, 1.04, 1.26, 1.48, 1.7];
    upperSideThetas.forEach((absT, idx) => {
      const startTheta = side * absT;
      const endTheta = side * (absT + 0.17);
      const startPhi = 0.5 + idx * 0.04;
      const maxEdge = getMaleHairlinePhi(endTheta) - 0.12;
      const endPhi = Math.min(maxEdge, startPhi + 0.44);
      if (endPhi - startPhi < 0.14) return;

      const p0 = hairBasePtAt(startTheta, startPhi, -0.004);
      const p1 = hairBasePtAt(
        (startTheta + endTheta) * 0.5,
        (startPhi + endPhi) * 0.5,
        0.0085 + (idx < 2 ? 0.003 : 0)
      );
      const p2 = hairBasePtAt(endTheta, endPhi, -0.0035);

      addLock({
        points: [p0, p1, p2],
        width: 0.098,
        thickness: 0.015,
        segments: 6,
        highlight: idx === 1 || idx === 3,
      });
    });

    // Lower sleek side taper right above temple/ear/behind-ear
    const lowerSideThetas = [1.02, 1.24, 1.46, 1.68, 1.88];
    lowerSideThetas.forEach((absT, idx) => {
      const startTheta = side * absT;
      const endTheta = side * (absT + 0.14);
      const startPhi = 0.86 + idx * 0.05;
      const maxEdge = getMaleHairlinePhi(endTheta) - 0.09;
      const endPhi = Math.min(maxEdge, startPhi + 0.36);
      if (endPhi - startPhi < 0.12) return;

      const p0 = hairBasePtAt(startTheta, startPhi, -0.004);
      const p1 = hairBasePtAt(
        (startTheta + endTheta) * 0.5,
        (startPhi + endPhi) * 0.5,
        0.005
      );
      const p2 = hairBasePtAt(endTheta, endPhi, -0.004);

      addLock({
        points: [p0, p1, p2],
        width: 0.088,
        thickness: 0.011,
        segments: 6,
        highlight: idx === 2,
      });
    });
  }

  if (mainLockGeos.length > 0) {
    const mainMesh = new THREE.Mesh(mergeSimpleGeometries(mainLockGeos), mainClumpMat);
    mainMesh.name = 'HairMainClumps';
    group.add(mainMesh);
  }

  if (accentLockGeos.length > 0) {
    const accentMesh = new THREE.Mesh(mergeSimpleGeometries(accentLockGeos), accentClumpMat);
    accentMesh.name = 'HairAccentClumps';
    group.add(accentMesh);
  }

  return {
    group,
    materials: [baseMat, mainClumpMat, accentClumpMat],
  };
}
