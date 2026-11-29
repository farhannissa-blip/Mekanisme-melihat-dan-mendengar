import * as THREE from 'three';
import {
  EYE_EFFECTIVE_RADIUS,
  EYE_SOCKET_X,
  EYE_SOCKET_Y,
  EYE_SOCKET_Z,
  evaluateHeadNormal,
  evaluateHeadUV,
  solveFrontFaceDirection,
} from './faceSurface';

export { EYE_EFFECTIVE_RADIUS, EYE_SOCKET_X, EYE_SOCKET_Y, EYE_SOCKET_Z };

export interface SculptedEyelidsBundle {
  group: THREE.Group;
  materials: THREE.Material[];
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

  // Natural friendly child eye opening clearly displaying dark-brown iris, pupil & clean sclera
  const halfW = 0.109;
  const dx = cosA * halfW;

  // Natural subtle upward outer canthal tilt (inner corner slightly lower, outer slightly higher)
  const tiltY = 0.0055 * cosA - 0.0015;

  // Youthful balanced upper arch & soft rounded lower eyelid cradle
  const upperH = 0.068 * (1.0 - 0.07 * cosA);
  const lowerH = 0.061 * (1.0 + 0.06 * cosA);
  const h = sinA >= 0 ? upperH : lowerH;

  // Exponent 0.87 creates softly rounded natural corners (never sharp triangles)
  const dy = tiltY + Math.sign(sinA) * Math.pow(Math.abs(sinA), 0.87) * h;

  return { dx, dy };
}

/**
 * Builds ONE continuous, watertight 360° periorbital eyelid hood that melts invisibly
 * into the unified face mesh:
 * - Outer perimeter lands tangent-flush on exact faceSurface geometry (zero step, zero plunge)
 * - Outer vertex UVs match exact faceSurface spherical UVs (1:1 pixel match with faceColor/faceBump)
 * - Outer vertex normals blend smoothly into exact analytical faceSurface normals (zero patch border!)
 */
function buildPeriorbitalEyelidRing(side: 1 | -1): THREE.BufferGeometry {
  const uSegs = 64;
  const vSegs = 18;

  const cx = side * EYE_SOCKET_X;
  const cy = EYE_SOCKET_Y;
  const cz = EYE_SOCKET_Z;
  const rEye = EYE_EFFECTIVE_RADIUS;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  // Store exact face surface normal & blend factor for every vertex so outer edge has ZERO shading seam
  const targetFaceNormals: Array<{ nx: number; ny: number; nz: number; blend: number }> = [];
  const tmpFaceNorm = new THREE.Vector3();

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs; // 0 = inner eyeball contact edge -> 0.14 = lid margin -> 1.0 = tangent face fusion

    for (let iu = 0; iu <= uSegs; iu++) {
      const u = iu / uSegs;
      const alpha = u * Math.PI * 2;
      const cosA = Math.cos(alpha);
      const sinA = Math.sin(alpha);
      const upperWeight = Math.max(0, sinA);
      const lowerWeight = Math.max(0, -sinA);
      const midLidWeight = Math.abs(sinA);

      const inner = evaluateAperturePoint(alpha);

      // Generous organic periorbital perimeter spanning smoothly across socket rim
      const rxOuter = cosA >= 0 ? 0.188 : 0.17;
      const ryOuter = sinA >= 0 ? 0.168 : 0.162;
      const dxOuter = cosA * rxOuter;
      const dyOuter = sinA * ryOuter + (sinA >= 0 ? 0.006 : -0.004);

      let dx: number;
      let dy: number;
      let z: number;
      let normBlend = 0;

      if (v < 0.14) {
        // Inner palpebral lip hugging eyeball surface tightly (zero gap from any 360° angle)
        const tLip = v / 0.14;
        const inset = THREE.MathUtils.lerp(0.93, 1.0, tLip);
        dx = inner.dx * inset;
        dy = inner.dy * inset;

        const r2 = dx * dx + dy * dy;
        const eyeSurfZ = cz + Math.sqrt(Math.max(0.0004, rEye * rEye - r2));
        const corneaBump = Math.pow(midLidWeight, 1.35) * 0.0125 * tLip;
        const lipThickness = THREE.MathUtils.lerp(0.002, 0.013, Math.pow(tLip, 0.72));
        z = eyeSurfZ + lipThickness + corneaBump;
      } else {
        const t = (v - 0.14) / 0.86; // 0 = lid margin -> 1 = exact flush face fusion
        const tPos = Math.pow(t, 0.94);

        dx = THREE.MathUtils.lerp(inner.dx, dxOuter, tPos);
        dy = THREE.MathUtils.lerp(inner.dy, dyOuter, tPos);

        const worldX = cx + side * dx;
        const worldY = cy + dy;
        const solved = solveFrontFaceDirection(worldX, worldY);
        const faceZ = solved.point.z;

        const rXY = Math.sqrt(dx * dx + dy * dy);
        const clampedR = Math.min(rXY, rEye * 0.985);
        const sphereZ = cz + Math.sqrt(Math.max(0.0004, rEye * rEye - clampedR * clampedR));

        // Subtle anatomical eyelid sculpting: soft tarsal fullness, delicate upper crease, smooth lower cradle
        const baseThickness = THREE.MathUtils.lerp(0.013, 0.005, t);
        const upperTarsal =
          Math.exp(-Math.pow((t - 0.23) / 0.19, 2)) * 0.0058 * Math.pow(upperWeight, 0.85);
        const upperCrease =
          -Math.exp(-Math.pow((t - 0.47) / 0.095, 2)) * 0.0052 * Math.pow(upperWeight, 1.15);
        const upperPreSeptal =
          Math.exp(-Math.pow((t - 0.68) / 0.16, 2)) * 0.0036 * Math.pow(upperWeight, 0.9);
        const lowerCradle =
          Math.exp(-Math.pow((t - 0.25) / 0.22, 2)) * 0.0036 * Math.pow(lowerWeight, 0.9);
        const corneaBump =
          Math.pow(midLidWeight, 1.35) * (1.0 - THREE.MathUtils.smoothstep(t, 0.0, 0.55)) * 0.0125;

        const lidWrapZ =
          sphereZ + baseThickness + upperTarsal + upperCrease + upperPreSeptal + lowerCradle + corneaBump;

        // Smooth tangent arrival onto the exact face surface (zero z-fighting, zero visible seam!)
        const faceBlend = THREE.MathUtils.smoothstep(t, 0.24, 0.88);
        const microHover = THREE.MathUtils.lerp(
          0.0012,
          0.0006,
          THREE.MathUtils.smoothstep(t, 0.68, 1.0)
        );
        z = THREE.MathUtils.lerp(lidWrapZ, faceZ + microHover, faceBlend);

        // Wherever the intact cranium mesh exists outside the inner eye cutout (0.128 x 0.088),
        // keep the eyelid surface smoothly above faceZ so cranium skin NEVER pokes through the eyelid!
        const cutNormR2 = (dx / 0.128) * (dx / 0.128) + (dy / 0.088) * (dy / 0.088);
        if (cutNormR2 > 0.72) {
          const intactMask = THREE.MathUtils.smoothstep(cutNormR2, 0.72, 0.98);
          const minFlushZ = faceZ + microHover;
          if (z < minFlushZ) {
            z = THREE.MathUtils.lerp(z, minFlushZ, intactMask);
          }
        }

        // Safety floor strictly over the eyeball sphere so eyelid NEVER clips into white sclera
        if (rXY < rEye + 0.005) {
          const safeEyeballZ =
            cz + Math.sqrt(Math.max(0.0, (rEye + 0.005) * (rEye + 0.005) - rXY * rXY));
          const safeFade = 1.0 - THREE.MathUtils.smoothstep(rXY, rEye * 0.86, rEye + 0.005);
          z = Math.max(z, safeEyeballZ + 0.0028 * safeFade);
        }

        normBlend = THREE.MathUtils.smoothstep(t, 0.56, 0.94);
        evaluateHeadNormal(solved.ux, solved.uy, solved.uz, tmpFaceNorm);

        const localX = side * dx;
        const localY = dy;
        const localZ = z - cz;
        positions.push(localX, localY, localZ);

        const headUV = evaluateHeadUV(solved.ux, solved.uy, solved.uz);
        uvs.push(headUV.u, headUV.v);

        targetFaceNormals.push({
          nx: tmpFaceNorm.x,
          ny: tmpFaceNorm.y,
          nz: tmpFaceNorm.z,
          blend: normBlend,
        });
        continue;
      }

      const localX = side * dx;
      const localY = dy;
      const localZ = z - cz;
      positions.push(localX, localY, localZ);

      const solvedUV = solveFrontFaceDirection(cx + localX, cy + localY);
      const headUV = evaluateHeadUV(solvedUV.ux, solvedUV.uy, solvedUV.uz);
      uvs.push(headUV.u, headUV.v);

      targetFaceNormals.push({
        nx: 0,
        ny: 0,
        nz: 1,
        blend: 0,
      });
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
        indices.push(a, c, b);
        indices.push(b, c, d);
      } else {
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

  // 1. Weld 360° seam normals at iu = 0 and iu = uSegs for silky corner shading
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

  // 2. Blend outer perimeter normals smoothly into exact analytical faceSurface normals
  // Eliminates ANY shading discontinuity or visible patch outline around both eyes!
  for (let idx = 0; idx < targetFaceNormals.length; idx++) {
    const tf = targetFaceNormals[idx];
    if (tf.blend > 0.001) {
      n0.fromBufferAttribute(normAttr, idx);
      n1.set(tf.nx, tf.ny, tf.nz);
      n0.lerp(n1, tf.blend).normalize();
      normAttr.setXYZ(idx, n0.x, n0.y, n0.z);
    }
  }
  normAttr.needsUpdate = true;

  return geo;
}

/**
 * Builds a delicate, anatomically tapered upper lash-line rim hugging the upper eyelid margin
 * symmetrically on both eyes without harsh outlines.
 */
function buildUpperLashRim(side: 1 | -1): THREE.BufferGeometry {
  const rEye = EYE_EFFECTIVE_RADIUS;
  const pts: THREE.Vector3[] = [];
  const samples = 20;

  for (let i = 0; i <= samples; i++) {
    const frac = i / samples;
    const alpha = THREE.MathUtils.lerp(0.08, Math.PI - 0.08, frac);
    const sinA = Math.sin(alpha);
    const { dx, dy } = evaluateAperturePoint(alpha);
    const r2 = dx * dx + dy * dy;
    const eyeSurfZ = Math.sqrt(Math.max(0.0004, rEye * rEye - r2));
    const corneaBump = Math.pow(Math.max(0, sinA), 1.35) * 0.0125;

    pts.push(new THREE.Vector3(side * dx, dy + 0.0008, eyeSurfZ + 0.0128 + corneaBump));
  }

  const curve = new THREE.CatmullRomCurve3(pts);
  const segs = 22;
  const radialSegs = 6;
  const geo = new THREE.TubeGeometry(curve, segs, 0.0034, radialSegs, false);
  const pos = geo.attributes.position;
  const ringStride = radialSegs + 1;

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const center = curve.getPointAt(t);
    const taper = 0.2 + 0.8 * Math.pow(Math.sin(t * Math.PI), 0.72);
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
 * Builds 100% symmetrical, seamless 360° periorbital eyelid hoods sharing the unified face material.
 */
export function buildSymmetricalEyelids(faceMat: THREE.MeshPhongMaterial): SculptedEyelidsBundle {
  const group = new THREE.Group();
  group.name = 'SculptedAnatomicalEyelids';

  const lashLineMat = new THREE.MeshLambertMaterial({
    color: new THREE.Color('#161416'),
    transparent: true,
    opacity: 1.0,
    depthWrite: true,
  });

  const lowerLashMat = new THREE.MeshLambertMaterial({
    color: new THREE.Color('#3b2820'),
    transparent: true,
    opacity: 0.55,
    depthWrite: true,
  });

  for (const side of [-1, 1] as const) {
    const eyeSocketGroup = new THREE.Group();
    eyeSocketGroup.name = side === 1 ? 'RightEyelids' : 'LeftEyelids';
    eyeSocketGroup.position.set(side * EYE_SOCKET_X, EYE_SOCKET_Y, EYE_SOCKET_Z);

    const periorbitalMesh = new THREE.Mesh(buildPeriorbitalEyelidRing(side), faceMat);
    periorbitalMesh.name = side === 1 ? 'RightPeriorbitalEyelid' : 'LeftPeriorbitalEyelid';
    eyeSocketGroup.add(periorbitalMesh);

    const lashMesh = new THREE.Mesh(buildUpperLashRim(side), lashLineMat);
    lashMesh.name = side === 1 ? 'RightUpperLashRim' : 'LeftUpperLashRim';
    eyeSocketGroup.add(lashMesh);

    // Subtle delicate lower lash margin for lifelike close-up depth
    const lowerPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 14; i++) {
      const frac = i / 14;
      const alpha = THREE.MathUtils.lerp(Math.PI + 0.14, Math.PI * 2 - 0.14, frac);
      const { dx, dy } = evaluateAperturePoint(alpha);
      const r2 = dx * dx + dy * dy;
      const eyeSurfZ = Math.sqrt(Math.max(0.0004, EYE_EFFECTIVE_RADIUS * EYE_EFFECTIVE_RADIUS - r2));
      const corneaBump = Math.pow(Math.max(0, -Math.sin(alpha)), 1.35) * 0.0125;
      lowerPts.push(new THREE.Vector3(side * dx, dy - 0.0008, eyeSurfZ + 0.0122 + corneaBump));
    }
    const lowerLashMesh = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lowerPts), 16, 0.0016, 5, false),
      lowerLashMat
    );
    eyeSocketGroup.add(lowerLashMesh);

    group.add(eyeSocketGroup);
  }

  return {
    group,
    materials: [lashLineMat, lowerLashMat],
  };
}
