import * as THREE from 'three';

export interface SculptedEyelidsBundle {
  group: THREE.Group;
  materials: THREE.Material[];
}

export const EYE_SOCKET_X = 0.33;
export const EYE_SOCKET_Y = 1.66;
export const EYE_SOCKET_Z = 0.7;
export const EYE_EFFECTIVE_RADIUS = 0.146;

/**
 * Exact face surface Z evaluator matching craniumGeo in humanHeadModel.ts around the orbital zone.
 * Allows the outer perimeter of the 360° periorbital eyelid ring to fuse flush into facial skin
 * with zero gap, zero floating shelf, and zero exposed sclera from any 360° camera angle.
 */
function evaluateCraniumFaceZ(worldX: number, worldY: number): number {
  const nx = THREE.MathUtils.clamp(worldX / 0.8234, -0.95, 0.95);
  const ny = THREE.MathUtils.clamp((worldY - 1.62) / 1.0718, -0.95, 0.95);
  const nz = Math.sqrt(Math.max(0.02, 1.0 - nx * nx - ny * ny));

  let z = nz * 0.943;

  // Forehead smooth lift
  if (ny > 0.25 && nz > 0.2) {
    const foreheadSmooth =
      Math.exp(-Math.pow((ny - 0.46) / 0.24, 2)) * Math.exp(-Math.pow(nx / 0.52, 2));
    z += foreheadSmooth * 0.025;
  }

  if (nz > 0.3) {
    // Supraorbital brow arch
    const brow =
      Math.exp(-Math.pow((ny - 0.24) / 0.085, 2)) *
      Math.exp(-Math.pow(nx / 0.56, 2)) *
      THREE.MathUtils.clamp((nz - 0.38) * 1.65, 0, 1);
    z += brow * 0.058;

    // Gentle sculpted orbital contour matching craniumGeo in humanHeadModel.ts
    const rightSocket =
      Math.exp(-Math.pow((nx - 0.4) / 0.155, 2)) *
      Math.exp(-Math.pow((ny - 0.037) / 0.115, 2));
    const leftSocket =
      Math.exp(-Math.pow((nx + 0.4) / 0.155, 2)) *
      Math.exp(-Math.pow((ny - 0.037) / 0.115, 2));
    z -= (rightSocket + leftSocket) * 0.12;

    // Sculpted nasal bridge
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
  }

  return z;
}

/**
 * Evaluates the smooth almond-shaped eye opening point (dx, dy) in eye-local space
 * for continuous 360° parameter alpha in [0, 2*PI]:
 * - alpha = 0: outer canthus (lateral corner toward temple)
 * - alpha = PI/2: upper eyelid apex
 * - alpha = PI: inner canthus (medial corner toward nose)
 * - alpha = 3*PI/2: lower eyelid bottom
 */
function evaluateAperturePoint(alpha: number): { dx: number; dy: number } {
  const cosA = Math.cos(alpha);
  const sinA = Math.sin(alpha);

  // Natural alert human eye opening clearly displaying the iris, pupil, and clean sclera corners
  const halfW = 0.112;
  const dx = cosA * halfW;

  // Natural subtle upward outer canthal tilt (inner corner slightly lower, outer slightly higher)
  const tiltY = 0.0065 * cosA - 0.002;

  // Upper arch peaks slightly medial; lower cradle fuller slightly lateral
  const upperH = 0.068 * (1.0 - 0.075 * cosA);
  const lowerH = 0.062 * (1.0 + 0.065 * cosA);
  const h = sinA >= 0 ? upperH : lowerH;

  // Exponent 0.88 creates softly rounded natural corners (never harsh geometric triangles)
  const dy = tiltY + Math.sign(sinA) * Math.pow(Math.abs(sinA), 0.88) * h;

  return { dx, dy };
}

/**
 * Builds ONE single continuous, watertight 360° periorbital eyelid ring (upper lid, lower lid,
 * medial canthus, and lateral canthus welded smoothly with zero seams, zero holes, and zero
 * exposed white sclera above/below/outside the eyelids).
 */
function buildPeriorbitalEyelidRing(side: 1 | -1): THREE.BufferGeometry {
  const uSegs = 56;
  const vSegs = 14;

  const cx = side * EYE_SOCKET_X;
  const cy = EYE_SOCKET_Y;
  const cz = EYE_SOCKET_Z;
  const rEye = EYE_EFFECTIVE_RADIUS;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs; // 0 = inner eyeball contact edge -> 0.14 = lid margin -> 1.0 = face skin fusion

    for (let iu = 0; iu <= uSegs; iu++) {
      const u = iu / uSegs;
      const alpha = u * Math.PI * 2;
      const cosA = Math.cos(alpha);
      const sinA = Math.sin(alpha);
      const upperWeight = Math.max(0, sinA);
      const lowerWeight = Math.max(0, -sinA);
      const midLidWeight = Math.abs(sinA); // 1 at top/bottom center, 0 at inner/outer corners

      const inner = evaluateAperturePoint(alpha);

      // Outer 360° periorbital boundary generously covering the entire carved socket rim & eyeball
      const rxOuter = cosA >= 0 ? 0.188 : 0.172;
      const ryOuter = sinA >= 0 ? 0.174 : 0.166;
      const dxOuter = cosA * rxOuter;
      const dyOuter = sinA * ryOuter + (sinA >= 0 ? 0.008 : -0.004);

      let dx: number;
      let dy: number;
      let z: number;

      if (v < 0.14) {
        // Inner palpebral lip wrapping tightly onto the eyeball surface (zero gap from any angle!)
        const tLip = v / 0.14;
        const inset = THREE.MathUtils.lerp(0.93, 1.0, tLip);
        dx = inner.dx * inset;
        dy = inner.dy * inset;

        const r2 = dx * dx + dy * dy;
        const eyeSurfZ = cz + Math.sqrt(Math.max(0.0004, rEye * rEye - r2));
        // Gentle anterior corneal accommodation right across the central cornea dome
        const corneaBump = Math.pow(midLidWeight, 1.35) * 0.013 * tLip;
        const lipThickness = THREE.MathUtils.lerp(0.002, 0.014, Math.pow(tLip, 0.72));
        z = eyeSurfZ + lipThickness + corneaBump;
      } else {
        // Continuous 360° eyelid hood expanding from lid margin seamlessly onto the facial skin
        const t = (v - 0.14) / 0.86; // 0 = lid margin -> 1 = orbital face skin
        const tPos = Math.pow(t, 0.94);

        dx = THREE.MathUtils.lerp(inner.dx, dxOuter, tPos);
        dy = THREE.MathUtils.lerp(inner.dy, dyOuter, tPos);

        const worldX = cx + side * dx;
        const worldY = cy + dy;
        const faceZ = evaluateCraniumFaceZ(worldX, worldY);

        // Spherical eyeball surface height (smoothly extrapolated past equator for continuous wrap)
        const rXY = Math.sqrt(dx * dx + dy * dy);
        const clampedR = Math.min(rXY, rEye * 0.985);
        const sphereZ = cz + Math.sqrt(Math.max(0.0004, rEye * rEye - clampedR * clampedR));

        // Sculpted eyelid anatomy: tarsal fullness, natural upper crease, subtle lower cradle
        const baseThickness = THREE.MathUtils.lerp(0.014, 0.008, t);
        const upperTarsal =
          Math.exp(-Math.pow((t - 0.24) / 0.2, 2)) * 0.0065 * Math.pow(upperWeight, 0.85);
        const upperCrease =
          -Math.exp(-Math.pow((t - 0.48) / 0.095, 2)) * 0.0062 * Math.pow(upperWeight, 1.15);
        const upperPreSeptal =
          Math.exp(-Math.pow((t - 0.68) / 0.16, 2)) * 0.0045 * Math.pow(upperWeight, 0.9);
        const lowerCradle =
          Math.exp(-Math.pow((t - 0.26) / 0.22, 2)) * 0.0042 * Math.pow(lowerWeight, 0.9);
        const corneaBump =
          Math.pow(midLidWeight, 1.35) * (1.0 - THREE.MathUtils.smoothstep(t, 0.0, 0.55)) * 0.013;

        const lidWrapZ =
          sphereZ + baseThickness + upperTarsal + upperCrease + upperPreSeptal + lowerCradle + corneaBump;

        // Smooth transition from eyeball-wrapping lid hood directly into the sculpted face skin
        const faceBlend = THREE.MathUtils.smoothstep(t, 0.34, 0.94);
        const faceTargetZ = faceZ - THREE.MathUtils.smoothstep(t, 0.72, 1.0) * 0.0045;
        z = THREE.MathUtils.lerp(lidWrapZ, faceTargetZ, faceBlend);

        // Safety floor: anywhere directly over the eyeball sphere, NEVER dip inside sclera
        if (rXY < rEye + 0.006) {
          const safeEyeballZ =
            cz + Math.sqrt(Math.max(0.0, (rEye + 0.006) * (rEye + 0.006) - rXY * rXY));
          const safeFade = 1.0 - THREE.MathUtils.smoothstep(rXY, rEye * 0.86, rEye + 0.006);
          z = Math.max(z, safeEyeballZ + 0.003 * safeFade);
        }
      }

      const localX = side * dx;
      const localY = dy;
      const localZ = z - cz;
      positions.push(localX, localY, localZ);

      // Sample exact mid-face warm skin tone from textures.skinTone (matches surrounding face 100%)
      uvs.push(0.5 + (localX / 0.82) * 0.15, 0.48 - (localY / 1.07) * 0.15);
    }
  }

  // Exact outward-facing triangle winding for BOTH left (-1) and right (+1) eyes
  const stride = uSegs + 1;
  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * stride + iu;
      const b = a + 1;
      const c = (iv + 1) * stride + iu;
      const d = c + 1;
      if (side === 1) {
        // Right eye (+X): (c-a) x (b-a) = (+radial) x (+CCW) = +Z outward
        indices.push(a, c, b);
        indices.push(b, c, d);
      } else {
        // Left eye (-X mirrored): (b-a) x (c-a) = +Z outward
        indices.push(a, b, c);
        indices.push(b, d, c);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  // Weld 360° seam normals at iu = 0 and iu = uSegs (alpha = 0 & 2*PI) for silky smooth corner shading
  const normAttr = geo.attributes.normal as THREE.BufferAttribute;
  const n0 = new THREE.Vector3();
  const n1 = new THREE.Vector3();
  for (let iv = 0; iv <= vSegs; iv++) {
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

/**
 * Builds a subtle, anatomically tapered upper lash-line rim hugging the upper eyelid margin
 * symmetrically on both eyes without harsh outlines.
 */
function buildUpperLashRim(side: 1 | -1): THREE.BufferGeometry {
  const rEye = EYE_EFFECTIVE_RADIUS;
  const pts: THREE.Vector3[] = [];
  const samples = 18;

  for (let i = 0; i <= samples; i++) {
    const frac = i / samples; // 0 = outer corner -> 1 = inner corner along upper arch (alpha: 0.08 -> PI-0.08)
    const alpha = THREE.MathUtils.lerp(0.08, Math.PI - 0.08, frac);
    const sinA = Math.sin(alpha);
    const { dx, dy } = evaluateAperturePoint(alpha);
    const r2 = dx * dx + dy * dy;
    const eyeSurfZ = Math.sqrt(Math.max(0.0004, rEye * rEye - r2));
    const corneaBump = Math.pow(Math.max(0, sinA), 1.35) * 0.013;

    pts.push(new THREE.Vector3(side * dx, dy + 0.001, eyeSurfZ + 0.0135 + corneaBump));
  }

  const curve = new THREE.CatmullRomCurve3(pts);
  const segs = 22;
  const radialSegs = 6;
  const geo = new THREE.TubeGeometry(curve, segs, 0.0036, radialSegs, false);
  const pos = geo.attributes.position;
  const ringStride = radialSegs + 1;

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const center = curve.getPointAt(t);
    const taper = 0.2 + 0.8 * Math.pow(Math.sin(t * Math.PI), 0.7);
    for (let j = 0; j < ringStride; j++) {
      const idx = i * ringStride + j;
      pos.setXYZ(
        idx,
        center.x + (pos.getX(idx) - center.x) * taper,
        center.y + (pos.getY(idx) - center.y) * taper * 0.65,
        center.z + (pos.getZ(idx) - center.z) * taper * 0.72
      );
    }
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds 100% symmetrical, continuous 360° periorbital eyelid hoods for both left and right eyes.
 * Completely encloses upper, lower, medial, and lateral sclera and blends seamlessly into face skin.
 */
export function buildSymmetricalEyelids(skinMat: THREE.MeshPhongMaterial): SculptedEyelidsBundle {
  const group = new THREE.Group();
  group.name = 'SculptedAnatomicalEyelids';

  const lashLineMat = new THREE.MeshLambertMaterial({
    color: new THREE.Color('#2c201a'),
    transparent: true,
    opacity: 1.0,
    depthWrite: true,
  });

  for (const side of [-1, 1] as const) {
    const eyeSocketGroup = new THREE.Group();
    eyeSocketGroup.name = side === 1 ? 'RightEyelids' : 'LeftEyelids';
    eyeSocketGroup.position.set(side * EYE_SOCKET_X, EYE_SOCKET_Y, EYE_SOCKET_Z);

    const periorbitalMesh = new THREE.Mesh(buildPeriorbitalEyelidRing(side), skinMat);
    periorbitalMesh.name = side === 1 ? 'RightPeriorbitalEyelid' : 'LeftPeriorbitalEyelid';
    eyeSocketGroup.add(periorbitalMesh);

    const lashMesh = new THREE.Mesh(buildUpperLashRim(side), lashLineMat);
    lashMesh.name = side === 1 ? 'RightUpperLashRim' : 'LeftUpperLashRim';
    eyeSocketGroup.add(lashMesh);

    group.add(eyeSocketGroup);
  }

  return {
    group,
    materials: [lashLineMat],
  };
}
