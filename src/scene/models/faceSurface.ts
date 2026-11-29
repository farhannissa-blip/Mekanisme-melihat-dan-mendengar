import * as THREE from 'three';

export const HEAD_CENTER_Y = 1.62;
export const EYE_SOCKET_X = 0.33;
export const EYE_SOCKET_Y = 1.66;
export const EYE_SOCKET_Z = 0.7;
export const EYE_EFFECTIVE_RADIUS = 0.146;

export interface MouthMetrics {
  /** Mouth parting line vertical coordinate in unit-sphere ny space */
  seamNy: number;
  /** Upper lip vermilion mask [0..1] */
  upperLipMask: number;
  /** Lower lip vermilion mask [0..1] */
  lowerLipMask: number;
  /** Combined smooth lip pigmentation weight [0..1] */
  lipColorMask: number;
  /** Soft lip parting shadow weight [0..1] */
  seamShadowMask: number;
  /** Subtle mouth corner dimple weight [0..1] */
  cornerDimpleMask: number;
}

/**
 * Shared anatomical mouth contour evaluator used identically by:
 * 1. Unified face mesh sculpting (evaluateHeadPoint)
 * 2. High-resolution procedural face texture & AO (textures.ts)
 * Guarantees pixel-accurate lip pigmentation, Cupid's bow, and gentle friendly smile seam.
 */
export function evaluateMouthMetrics(ux: number, uy: number, uz: number): MouthMetrics {
  if (uz < 0.45) {
    return {
      seamNy: -0.36,
      upperLipMask: 0,
      lowerLipMask: 0,
      lipColorMask: 0,
      seamShadowMask: 0,
      cornerDimpleMask: 0,
    };
  }

  const absX = Math.abs(ux);
  const mouthHalfW = 0.192;
  const mx = absX / mouthHalfW; // 0 at center -> 1 at mouth corners

  // Gentle friendly smile curve: softly upturned corners with delicate central dip
  const cornerLift = 0.022 * Math.min(1.25, mx * mx);
  const centerDip = -0.004 * Math.exp(-Math.pow(ux / 0.032, 2));
  const seamNy = -0.362 + cornerLift + centerDip;

  const dy = uy - seamNy;
  const horizFade = Math.max(0, 1.0 - Math.pow(mx, 2.35));

  // Upper lip shape: soft Cupid's bow arches peaking at |mx| ≈ 0.22
  const cupidArch =
    1.0 +
    0.16 * Math.exp(-Math.pow((mx - 0.22) / 0.16, 2)) -
    0.11 * Math.exp(-Math.pow(mx / 0.11, 2));
  const upperH = 0.034 * Math.pow(horizFade, 0.72) * cupidArch;

  // Lower lip shape: natural soft child fullness (balanced, never too thick/thin)
  const lowerH = 0.042 * Math.pow(horizFade, 0.78);

  let upperLipMask = 0;
  if (upperH > 0.002 && dy > -0.008 && dy < upperH * 1.35) {
    const tUp = dy / Math.max(0.004, upperH);
    if (tUp >= 0 && tUp <= 1.25) {
      const rise = THREE.MathUtils.smoothstep(tUp, 0.0, 0.22);
      const fall = 1.0 - THREE.MathUtils.smoothstep(tUp, 0.58, 1.18);
      upperLipMask = rise * fall * horizFade;
    }
  }

  let lowerLipMask = 0;
  if (lowerH > 0.002 && dy < 0.008 && dy > -lowerH * 1.35) {
    const tLow = -dy / Math.max(0.004, lowerH);
    if (tLow >= 0 && tLow <= 1.25) {
      const rise = THREE.MathUtils.smoothstep(tLow, 0.0, 0.2);
      const fall = 1.0 - THREE.MathUtils.smoothstep(tLow, 0.6, 1.18);
      lowerLipMask = rise * fall * horizFade;
    }
  }

  // Smooth continuous lip color mask (feathered vermilion border — zero sticker edge!)
  const lipColorMask = THREE.MathUtils.clamp(
    Math.max(upperLipMask, lowerLipMask) * 1.15 +
      Math.exp(-Math.pow(dy / 0.009, 2)) * horizFade * 0.7,
    0,
    1
  );

  // Subtle soft oral parting line shadow
  const seamShadowMask =
    Math.exp(-Math.pow(dy / 0.0072, 2)) * Math.max(0, 1.0 - Math.pow(mx, 2.8));

  // Soft natural smile corner dimples
  const cornerDimpleMask =
    Math.exp(-Math.pow((absX - mouthHalfW * 0.98) / 0.032, 2)) *
    Math.exp(-Math.pow((uy - (seamNy + 0.003)) / 0.024, 2));

  return {
    seamNy,
    upperLipMask,
    lowerLipMask,
    lipColorMask,
    seamShadowMask,
    cornerDimpleMask,
  };
}

/**
 * Shared nostril cavity mask used identically by face mesh sculpting AND face texture shading.
 * Returns [0..1] depth weight for genuine recessed anatomical nostrils.
 */
export function evaluateNostrilMask(ux: number, uy: number, uz: number): number {
  if (uz < 0.6) return 0;
  const absX = Math.abs(ux);
  // Slanted anatomical child nostril opening tucked cleanly under alar rim
  const dx = absX - 0.044;
  const dy = uy + 0.168;
  const rotDx = dx * 0.94 + dy * 0.34;
  const rotDy = -dx * 0.34 + dy * 0.94;
  return Math.exp(-Math.pow(rotDx / 0.022, 2) - Math.pow(rotDy / 0.0145, 2));
}

/**
 * Shared spherical UV projection for the entire unified head & periorbital eyelid mesh.
 * - u = 0.5 at straight front (+Z, nose center), wrapping cleanly at theta = ±PI (back of head)
 * - v = 1.0 at crown pole (+Y), 0.5 at equator, 0.0 at bottom pole (-Y)
 */
export function evaluateHeadUV(ux: number, uy: number, uz: number): { u: number; v: number } {
  const theta = Math.atan2(ux, uz); // -PI..PI, 0 at +Z
  const phi = Math.acos(THREE.MathUtils.clamp(uy, -1, 1)); // 0..PI
  return {
    u: 0.5 + theta / (Math.PI * 2),
    v: 1.0 - phi / Math.PI,
  };
}

/**
 * Single source of truth for the entire unified 3D head & Indonesian boy face surface.
 * Sculpted continuously from ONE mathematical field:
 * - Proportional oval-rounded child cranium, forehead, soft cheeks, gentle child jaw & chin
 * - Seamless sculpted nose (nasion, dorsum bridge, rounded tip, columella, alar wings, recessed nostrils)
 * - Seamless sculpted mouth (philtrum, Cupid's bow upper lip, full lower lip, gentle smile seam)
 * - Smooth recessed eye sockets matching exact interactive eyeball coordinates (±0.33, 1.66, 0.70)
 */
export function evaluateHeadPoint(
  nxIn: number,
  nyIn: number,
  nzIn: number,
  out = new THREE.Vector3()
): THREE.Vector3 {
  const len = Math.sqrt(nxIn * nxIn + nyIn * nyIn + nzIn * nzIn) || 1;
  const ux = nxIn / len;
  const uy = nyIn / len;
  const uz = nzIn / len;
  const absX = Math.abs(ux);

  const r = 0.92;
  // Oval slightly rounded child head proportions (width : height : depth)
  let x = ux * r * 0.904;
  let y = uy * r * 1.135;
  let z = uz * r * 1.025;

  // 1. Smooth proportional child forehead & cranial vault fullness
  if (uy > 0.22 && uz > 0.15) {
    const foreheadSmooth =
      Math.exp(-Math.pow((uy - 0.48) / 0.26, 2)) *
      Math.exp(-Math.pow(ux / 0.58, 2)) *
      THREE.MathUtils.clamp((uz - 0.15) * 1.8, 0, 1);
    z += foreheadSmooth * 0.03;
  }

  // 2. Soft youthful lower face taper, child jawline & smooth chin silhouette
  if (uy < 0.08) {
    const lower = THREE.MathUtils.clamp((0.08 - uy) / 1.04, 0, 1);
    x *= 1.0 - Math.pow(lower, 1.16) * 0.245;

    if (uz > -0.15) {
      const frontWeight = THREE.MathUtils.smoothstep(uz, -0.15, 0.35);

      // Gentle rounded child chin (not sharp, not boxy, not overly projecting)
      const chinPeak =
        Math.exp(-Math.pow((uy + 0.68) / 0.19, 2)) *
        Math.exp(-Math.pow(ux / 0.29, 2)) *
        frontWeight;
      z += chinPeak * 0.095;
      y -= chinPeak * 0.012;

      // Soft mentolabial transition between lower lip and chin
      const chinCrease =
        Math.exp(-Math.pow((uy + 0.525) / 0.058, 2)) *
        Math.exp(-Math.pow(ux / 0.22, 2)) *
        frontWeight;
      z -= chinCrease * 0.016;

      // Soft child mandibular contour (smooth, never angular adult jaw)
      const jawSoft =
        Math.exp(-Math.pow((uy + 0.44) / 0.22, 2)) *
        Math.exp(-Math.pow((absX - 0.58) / 0.22, 2)) *
        frontWeight;
      x += Math.sign(ux) * jawSoft * 0.022;
    }

    // Smooth rear/sub-occipital taper into the neck
    if (uz < 0.15) {
      const backWeight = THREE.MathUtils.smoothstep(-uz, -0.15, 0.35);
      z *= 1.0 - lower * 0.35 * backWeight;
    }
  }

  // 3. Occipital curve at back of skull
  if (uz < -0.12 && uy > -0.14) {
    const occ = Math.exp(-Math.pow((uy - 0.12) / 0.42, 2)) * -uz;
    z -= occ * 0.12;
  }

  // 4. Unified Front Facial Anatomy (Brow, Sockets, Cheeks, Nose, Philtrum, Lips)
  if (uz > 0.25) {
    const faceFade = THREE.MathUtils.smoothstep(uz, 0.25, 0.58);

    // Gentle child supraorbital brow ridge & smooth glabella
    const browArch =
      Math.exp(-Math.pow((uy - 0.238) / 0.088, 2)) *
      Math.exp(-Math.pow(ux / 0.56, 2)) *
      faceFade;
    z += browArch * 0.034;

    // Gentle recessed anatomical eye sockets around (±0.33, 1.66)
    const rightSocket =
      Math.exp(-Math.pow((ux - 0.396) / 0.16, 2)) *
      Math.exp(-Math.pow((uy - 0.038) / 0.118, 2));
    const leftSocket =
      Math.exp(-Math.pow((ux + 0.396) / 0.16, 2)) *
      Math.exp(-Math.pow((uy - 0.038) / 0.118, 2));
    z -= (rightSocket + leftSocket) * 0.112 * faceFade;

    // Soft youthful malar cheekbones & natural rounded lower cheeks (continuous 3/4 fullness)
    const cheekUpper =
      Math.exp(-Math.pow((absX - 0.42) / 0.22, 2)) *
      Math.exp(-Math.pow((uy + 0.14) / 0.165, 2)) *
      faceFade;
    z += cheekUpper * 0.074;
    x += Math.sign(ux) * cheekUpper * 0.036;

    const cheekLower =
      Math.exp(-Math.pow((absX - 0.41) / 0.2, 2)) *
      Math.exp(-Math.pow((uy + 0.295) / 0.165, 2)) *
      faceFade;
    z += cheekLower * 0.028;
    x += Math.sign(ux) * cheekLower * 0.018;

    // Gentle temple contour (soft child transition, never gaunt)
    const temple =
      Math.exp(-Math.pow((absX - 0.72) / 0.16, 2)) *
      Math.exp(-Math.pow((uy - 0.2) / 0.22, 2));
    x -= Math.sign(ux) * temple * 0.026;

    // -----------------------------------------------------------------------
    // 4A. UNIFIED SCULPTED CHILD NOSE (Zero separate spheres or tubes!)
    // -----------------------------------------------------------------------
    if (uz > 0.5 && absX < 0.3 && uy > -0.3 && uy < 0.25) {
      // Smooth continuous nasal dorsum bridge from nasion (uy=+0.16..+0.05) to rounded child tip (uy=-0.125)
      // Note: THREE.MathUtils.smoothstep(x, min, max) strictly requires min < max!
      const bridgeStart = 1.0 - THREE.MathUtils.smoothstep(uy, 0.05, 0.16);
      const bridgeRamp = 1.0 - THREE.MathUtils.smoothstep(uy, -0.125, 0.12);
      const underCut = THREE.MathUtils.smoothstep(uy, -0.198, -0.136);

      // Width gently widens from delicate child bridge (0.062) to rounded nasal tip (0.080)
      const noseWidth = THREE.MathUtils.lerp(0.062, 0.08, bridgeRamp);
      // MUST use absX (never signed ux!) so fractional exponent 2.15 never produces NaN
      const noseXProfile = Math.exp(-Math.pow(absX / noseWidth, 2.15));

      // Gentle anatomical concavity at nasion between eyes, rising smoothly to soft tip
      const nasionDip = -0.014 * Math.exp(-Math.pow((uy - 0.072) / 0.048, 2));
      const bridgeHeight =
        (0.032 + 0.082 * Math.pow(Math.max(0, bridgeRamp), 1.08) + nasionDip) *
        bridgeStart *
        underCut;
      z += bridgeHeight * noseXProfile;

      // Softly rounded nasal tip dome (blended continuously with dorsum)
      const tipDome =
        Math.exp(-Math.pow(absX / 0.07, 2)) * Math.exp(-Math.pow((uy + 0.132) / 0.042, 2));
      z += tipDome * 0.028;
      y -= tipDome * 0.007;

      // Subtle sculpted nasal columella between nostrils
      const columella =
        Math.exp(-Math.pow(absX / 0.023, 2)) * Math.exp(-Math.pow((uy + 0.164) / 0.026, 2));
      z += columella * 0.032;

      // Smooth integrated alar wings (sayap hidung) flowing organically into cheeks
      const alarWing =
        Math.exp(-Math.pow((absX - 0.076) / 0.044, 2)) *
        Math.exp(-Math.pow((uy + 0.146) / 0.035, 2));
      z += alarWing * 0.05;
      x += Math.sign(ux) * alarWing * 0.012;

      // Delicate alar-cheek crease (soft realistic transition, never sharp cut)
      const alarCrease =
        Math.exp(-Math.pow((absX - 0.12) / 0.024, 2)) *
        Math.exp(-Math.pow((uy + 0.142) / 0.034, 2));
      z -= alarCrease * 0.01;

      // Genuine sculpted recessed nostril cavities tucked cleanly under the alar rim
      const nostrilDepth = evaluateNostrilMask(ux, uy, uz);
      z -= nostrilDepth * 0.024;
      y += nostrilDepth * 0.008;
    }

    // -----------------------------------------------------------------------
    // 4B. UNIFIED SCULPTED MOUTH, PHILTRUM & NATURAL SMILING LIPS
    // -----------------------------------------------------------------------
    // Soft oral barrel (dental arch fullness curving smoothly into cheeks & chin)
    const oralBarrel =
      Math.exp(-Math.pow(ux / 0.255, 2)) *
      Math.exp(-Math.pow((uy + 0.355) / 0.145, 2)) *
      faceFade;
    z += oralBarrel * 0.046;

    // Delicate philtrum dimple & soft philtrum columns
    const philtrumGroove =
      Math.exp(-Math.pow(ux / 0.032, 2)) * Math.exp(-Math.pow((uy + 0.25) / 0.058, 2));
    z -= philtrumGroove * 0.012;

    const philtrumColumns =
      Math.exp(-Math.pow((absX - 0.048) / 0.022, 2)) *
      Math.exp(-Math.pow((uy + 0.258) / 0.052, 2));
    z += philtrumColumns * 0.0055;

    // Continuous unified upper lip, lower lip, gentle parting seam & smile corner dimples
    const mouth = evaluateMouthMetrics(ux, uy, uz);
    z += mouth.upperLipMask * 0.028;
    y += mouth.upperLipMask * 0.003;

    z += mouth.lowerLipMask * 0.033;
    y -= mouth.lowerLipMask * 0.004;

    z -= mouth.seamShadowMask * 0.019;
    z -= mouth.cornerDimpleMask * 0.01;
  }

  return out.set(x, y + HEAD_CENTER_Y, z);
}

const _pTmp = new THREE.Vector3();
const _pDx = new THREE.Vector3();
const _pDy = new THREE.Vector3();
const _vT1 = new THREE.Vector3();
const _vT2 = new THREE.Vector3();

/**
 * Solves exact unit-sphere direction (ux, uy, uz) for a given front-face world (worldX, worldY)
 * using 3 fast Newton-style refinement steps so periorbital eyelids land 100% flush on the
 * unified face mesh with ZERO gap, ZERO plunge, and ZERO visible patch boundary.
 */
export function solveFrontFaceDirection(
  worldX: number,
  worldY: number
): { ux: number; uy: number; uz: number; point: THREE.Vector3 } {
  let ux = THREE.MathUtils.clamp(worldX / 0.8317, -0.92, 0.92);
  let uy = THREE.MathUtils.clamp((worldY - HEAD_CENTER_Y) / 1.0442, -0.92, 0.92);

  for (let iter = 0; iter < 3; iter++) {
    const uz = Math.sqrt(Math.max(0.02, 1.0 - ux * ux - uy * uy));
    evaluateHeadPoint(ux, uy, uz, _pTmp);
    const errX = worldX - _pTmp.x;
    const errY = worldY - _pTmp.y;
    ux = THREE.MathUtils.clamp(ux + errX / 0.86, -0.94, 0.94);
    uy = THREE.MathUtils.clamp(uy + errY / 1.04, -0.94, 0.94);
  }

  const uz = Math.sqrt(Math.max(0.02, 1.0 - ux * ux - uy * uy));
  const point = evaluateHeadPoint(ux, uy, uz, new THREE.Vector3());
  return { ux, uy, uz, point };
}

/**
 * Computes the exact smooth outward surface normal of the unified head surface at (ux, uy, uz)
 * via central finite differences, allowing the outer perimeter of the eyelid mesh to match
 * the surrounding facial skin normal 100% seamlessly (zero shading seam!).
 */
export function evaluateHeadNormal(
  ux: number,
  uy: number,
  uz: number,
  out = new THREE.Vector3()
): THREE.Vector3 {
  const eps = 0.004;
  // Build two orthogonal tangent offsets on the unit sphere around (ux, uy, uz)
  const uxP = ux + eps;
  const uzXP = Math.sqrt(Math.max(0.01, 1.0 - uxP * uxP - uy * uy));
  const uxM = ux - eps;
  const uzXM = Math.sqrt(Math.max(0.01, 1.0 - uxM * uxM - uy * uy));

  const uyP = uy + eps;
  const uzYP = Math.sqrt(Math.max(0.01, 1.0 - ux * ux - uyP * uyP));
  const uyM = uy - eps;
  const uzYM = Math.sqrt(Math.max(0.01, 1.0 - ux * ux - uyM * uyM));

  evaluateHeadPoint(uxP, uy, uzXP, _pDx);
  evaluateHeadPoint(uxM, uy, uzXM, _pTmp);
  _vT1.subVectors(_pDx, _pTmp);

  evaluateHeadPoint(ux, uyP, uzYP, _pDy);
  evaluateHeadPoint(ux, uyM, uzYM, _pTmp);
  _vT2.subVectors(_pDy, _pTmp);

  return out.crossVectors(_vT1, _vT2).normalize();
}

/**
 * Builds ONE continuous high-resolution face-concentrated anatomical head BufferGeometry:
 * - 128 x 96 grid with smooth non-linear angular density (~3.9x denser across eyes, nose, lips & cheeks)
 * - Seam-welded normals across theta = ±PI (back of head) and top/bottom poles
 * - Clean recessed orbital openings carved well INSIDE the periorbital eyelid hood so skin never clips eyeballs
 */
export function buildUnifiedHeadGeometry(): THREE.BufferGeometry {
  const uSegs = 128;
  const vSegs = 96;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const pt = new THREE.Vector3();

  for (let iv = 0; iv <= vSegs; iv++) {
    const tv = iv / vSegs; // 0 (crown pole) -> 1 (bottom pole)
    // Concentrate vertical resolution smoothly across front facial landmarks (phi ≈ PI/2)
    const phi = tv * Math.PI + 0.28 * Math.sin(2.0 * tv * Math.PI);
    const sinPhi = Math.sin(phi);
    const uy = Math.cos(phi);

    for (let iu = 0; iu <= uSegs; iu++) {
      const tu = iu / uSegs; // 0 -> 1
      const s = tu * 2.0 - 1.0; // -1 (back) -> 0 (front nose) -> +1 (back)
      // Concentrate horizontal resolution smoothly across the front face (theta ≈ 0)
      const theta = s * Math.PI - 0.42 * Math.sin(s * Math.PI);

      const ux = sinPhi * Math.sin(theta);
      const uz = sinPhi * Math.cos(theta);

      evaluateHeadPoint(ux, uy, uz, pt);
      positions.push(pt.x, pt.y, pt.z);

      // Exact spherical UV matching evaluateHeadUV(ux, uy, uz) with guaranteed 0..1 seam wrap
      uvs.push(0.5 + theta / (Math.PI * 2), 1.0 - phi / Math.PI);
    }
  }

  const stride = uSegs + 1;

  // Carve symmetrical eye openings strictly INSIDE the eyelid hood (0.128 x 0.088 < 0.188 x 0.168 hood)
  // Large enough to clear the 0.109 x 0.068 eye aperture & inner canthus completely, with generous 0.06+ overlap
  const isInsideEyeCutout = (vi: number) => {
    const vz = positions[vi * 3 + 2];
    if (vz < 0.45) return false;
    const vx = Math.abs(positions[vi * 3]);
    const vy = positions[vi * 3 + 1];
    const dx = (vx - EYE_SOCKET_X) / 0.128;
    const dy = (vy - EYE_SOCKET_Y) / 0.088;
    return dx * dx + dy * dy < 1.0;
  };

  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * stride + iu;
      const b = a + 1;
      const c = (iv + 1) * stride + iu;
      const d = c + 1;

      if (!isInsideEyeCutout(a) && !isInsideEyeCutout(b) && !isInsideEyeCutout(c)) {
        // Outward-facing winding: (c-a) x (b-a) = (-Y) x (+X) = +Z outward
        indices.push(a, c, b);
      }
      if (!isInsideEyeCutout(b) && !isInsideEyeCutout(c) && !isInsideEyeCutout(d)) {
        indices.push(b, c, d);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  // Weld seam normals cleanly across theta = ±PI (iu = 0 and iu = uSegs) and poles
  const normAttr = geo.attributes.normal as THREE.BufferAttribute;
  const n0 = new THREE.Vector3();
  const n1 = new THREE.Vector3();
  for (let iv = 0; iv <= vSegs; iv++) {
    if (iv === 0) {
      for (let iu = 0; iu <= uSegs; iu++) normAttr.setXYZ(iu, 0, 1, 0);
      continue;
    }
    if (iv === vSegs) {
      const rowStart = vSegs * stride;
      for (let iu = 0; iu <= uSegs; iu++) normAttr.setXYZ(rowStart + iu, 0, -1, 0);
      continue;
    }
    const i0 = iv * stride;
    const i1 = iv * stride + uSegs;
    n0.fromBufferAttribute(normAttr, i0);
    n1.fromBufferAttribute(normAttr, i1);
    n0.add(n1).normalize();
    normAttr.setXYZ(i0, n0.x, n0.y, n0.z);
    normAttr.setXYZ(i1, n0.x, n0.y, n0.z);
  }
  normAttr.needsUpdate = true;

  return geo;
}
