import * as THREE from 'three';
import {
  evaluateHeadUV,
  evaluateMouthMetrics,
  evaluateNostrilMask,
} from './models/faceSurface';

export interface ProceduralTextures {
  skinTone: THREE.CanvasTexture;
  skinBump: THREE.CanvasTexture;
  faceColor: THREE.CanvasTexture;
  faceBump: THREE.CanvasTexture;
  irisColor: THREE.CanvasTexture;
  eardrumColor: THREE.CanvasTexture;
  hairStrands: THREE.CanvasTexture;
  hairBump: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  pedestalRing: THREE.CanvasTexture;
  dispose: () => void;
}

/**
 * High-clarity, mobile-fast procedural CanvasTextures (128px–512px).
 * Zero network fetches, <15ms startup CPU time, crisp close-up detail for face, eye & ear.
 */
export function createProceduralTextures(): ProceduralTextures {
  const skinTone = createSkinToneTexture();
  const skinBump = createSkinBumpTexture();
  const { faceColor, faceBump } = createFaceTextures();
  const irisColor = createIrisTexture();
  const eardrumColor = createEardrumTexture();
  const { hairStrands, hairBump } = createHairTextures();
  const contactShadow = createContactShadowTexture();
  const pedestalRing = createPedestalRingTexture();

  return {
    skinTone,
    skinBump,
    faceColor,
    faceBump,
    irisColor,
    eardrumColor,
    hairStrands,
    hairBump,
    contactShadow,
    pedestalRing,
    dispose: () => {
      skinTone.dispose();
      skinBump.dispose();
      faceColor.dispose();
      faceBump.dispose();
      irisColor.dispose();
      eardrumColor.dispose();
      hairStrands.dispose();
      hairBump.dispose();
      contactShadow.dispose();
      pedestalRing.dispose();
    },
  };
}

function createSkinToneTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Restored natural sawo matang Indonesian boy skin for neck & sculpted ears
    const grad = ctx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0.0, '#c48e66');
    grad.addColorStop(0.42, '#ba845d');
    grad.addColorStop(0.75, '#ae7852');
    grad.addColorStop(1.0, '#9f6a47');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    const warmSub = ctx.createRadialGradient(
      size * 0.5,
      size * 0.5,
      size * 0.04,
      size * 0.5,
      size * 0.5,
      size * 0.45
    );
    warmSub.addColorStop(0, 'rgba(186, 108, 78, 0.08)');
    warmSub.addColorStop(1, 'rgba(186, 108, 78, 0)');
    ctx.fillStyle = warmSub;
    ctx.fillRect(0, 0, size, size);

    let seed = 4129;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 800; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 0.7 + rand() * 2.5;
      ctx.fillStyle =
        rand() > 0.5
          ? `rgba(224, 182, 146, ${0.02 + rand() * 0.02})`
          : `rgba(110, 66, 42, ${0.02 + rand() * 0.022})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  return tex;
}

/**
 * Generates matched 512x512 anatomical faceColor & faceBump maps registered 1:1 with
 * evaluateHeadUV(ux, uy, uz) in faceSurface.ts:
 * - Restored natural sawo matang skin matching neck & ears identically
 * - Soft anatomical AO around eye sockets, nose wings, philtrum & under-chin
 * - Shaded recessed nostrils inside sculpted cavities
 * - Seamless feathered natural lips matching exact sculpted mouth contour
 * - Multi-stroke natural feathered black eyebrows (zero protruding tube geometry!)
 */
function createFaceTextures(): {
  faceColor: THREE.CanvasTexture;
  faceBump: THREE.CanvasTexture;
} {
  const size = 512;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');

  if (cCtx && bCtx) {
    const imgData = cCtx.createImageData(size, size);
    const data = imgData.data;

    // Fast deterministic pixel hash for subtle micro-skin grain (eliminates plastic look)
    const hash2 = (x: number, y: number) => {
      const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
      return n - Math.floor(n);
    };

    for (let py = 0; py < size; py++) {
      const v = 1.0 - (py + 0.5) / size; // 1 at top -> 0 at bottom
      const phi = (1.0 - v) * Math.PI;
      const sinPhi = Math.sin(phi);
      const uy = Math.cos(phi);

      // Restored natural Indonesian sawo matang gradient (exact match with skinTone #c48e66 -> #9f6a47)
      const gradT = THREE.MathUtils.clamp((uy + 0.85) / 1.55, 0, 1);
      const baseR = THREE.MathUtils.lerp(164, 196, gradT);
      const baseG = THREE.MathUtils.lerp(112, 142, gradT);
      const baseB = THREE.MathUtils.lerp(77, 102, gradT);

      for (let px = 0; px < size; px++) {
        const u = (px + 0.5) / size;
        const theta = (u - 0.5) * Math.PI * 2;
        const ux = sinPhi * Math.sin(theta);
        const uz = sinPhi * Math.cos(theta);
        const absX = Math.abs(ux);

        const grain = (hash2(px, py) - 0.5) * 4.2;
        let r = baseR + grain;
        let g = baseG + grain * 0.82;
        let b = baseB + grain * 0.65;

        if (uz > 0.25) {
          const frontFade = THREE.MathUtils.smoothstep(uz, 0.25, 0.62);

          // 1. Subtle healthy child warmth on cheeks & nose tip (stays true sawo matang)
          const cheekBlush =
            Math.exp(-Math.pow((absX - 0.39) / 0.19, 2)) *
            Math.exp(-Math.pow((uy + 0.15) / 0.15, 2)) *
            frontFade;
          r += cheekBlush * 7;
          g -= cheekBlush * 3;
          b -= cheekBlush * 3;

          const noseTipWarmth =
            Math.exp(-Math.pow(ux / 0.085, 2)) *
            Math.exp(-Math.pow((uy + 0.13) / 0.06, 2)) *
            frontFade;
          r += noseTipWarmth * 5;
          g -= noseTipWarmth * 1.5;
          b -= noseTipWarmth * 2;

          // Very gentle natural highlight on forehead center & nasal bridge
          const tZoneLight =
            (Math.exp(-Math.pow(ux / 0.28, 2)) * Math.exp(-Math.pow((uy - 0.36) / 0.16, 2)) +
              Math.exp(-Math.pow(ux / 0.045, 2)) * Math.exp(-Math.pow((uy + 0.04) / 0.11, 2)) * 0.7) *
            frontFade;
          r += tZoneLight * 5;
          g += tZoneLight * 3.8;
          b += tZoneLight * 2.5;

          // 2. Soft anatomical ambient occlusion (warm umber, NEVER black or harsh!)
          const innerEyeAO =
            Math.exp(-Math.pow((absX - 0.245) / 0.085, 2)) *
            Math.exp(-Math.pow((uy - 0.045) / 0.075, 2)) *
            frontFade;
          const upperLidAO =
            Math.exp(-Math.pow((absX - 0.39) / 0.13, 2)) *
            Math.exp(-Math.pow((uy - 0.125) / 0.045, 2)) *
            frontFade;
          const underNoseAO =
            Math.exp(-Math.pow(ux / 0.115, 2)) *
            Math.exp(-Math.pow((uy + 0.182) / 0.032, 2)) *
            frontFade;
          const alarAO =
            Math.exp(-Math.pow((absX - 0.118) / 0.028, 2)) *
            Math.exp(-Math.pow((uy + 0.145) / 0.034, 2)) *
            frontFade;
          const chinFoldAO =
            Math.exp(-Math.pow(ux / 0.16, 2)) *
            Math.exp(-Math.pow((uy + 0.485) / 0.038, 2)) *
            frontFade;

          const totalAO = Math.min(
            0.28,
            innerEyeAO * 0.12 + upperLidAO * 0.11 + underNoseAO * 0.16 + alarAO * 0.14 + chinFoldAO * 0.09
          );
          r *= 1.0 - totalAO * 0.72;
          g *= 1.0 - totalAO * 0.92;
          b *= 1.0 - totalAO * 1.05;

          // 3. Natural recessed nostril shading (softly tucked inside sculpted nostril cavity)
          const nostril = evaluateNostrilMask(ux, uy, uz);
          if (nostril > 0.01) {
            const nBlend = Math.pow(THREE.MathUtils.clamp(nostril * 1.1, 0, 1), 1.2);
            r = THREE.MathUtils.lerp(r, 76, nBlend * 0.76);
            g = THREE.MathUtils.lerp(g, 45, nBlend * 0.78);
            b = THREE.MathUtils.lerp(b, 33, nBlend * 0.8);
          }

          // 4. Seamless natural child lip pigmentation (harmonized with natural sawo matang skin)
          const mouth = evaluateMouthMetrics(ux, uy, uz);
          if (mouth.lipColorMask > 0.005) {
            const isLower = mouth.lowerLipMask > mouth.upperLipMask;
            const lipR = isLower ? 170 : 158;
            const lipG = isLower ? 102 : 91;
            const lipB = isLower ? 90 : 81;
            const w = THREE.MathUtils.smoothstep(mouth.lipColorMask, 0.04, 0.82) * 0.84;
            r = THREE.MathUtils.lerp(r, lipR, w);
            g = THREE.MathUtils.lerp(g, lipG, w);
            b = THREE.MathUtils.lerp(b, lipB, w);

            // Soft natural highlight pillow on center of lower lip
            if (isLower) {
              const lipGlow = Math.exp(-Math.pow(ux / 0.075, 2)) * mouth.lowerLipMask;
              r += lipGlow * 10;
              g += lipGlow * 6.5;
              b += lipGlow * 5.5;
            }
          }

          // Gentle natural smiling mouth parting line (soft shadow, never artificial black stroke)
          if (mouth.seamShadowMask > 0.01) {
            const sW = THREE.MathUtils.clamp(mouth.seamShadowMask * 0.54, 0, 0.56);
            r = THREE.MathUtils.lerp(r, 88, sW);
            g = THREE.MathUtils.lerp(g, 48, sW);
            b = THREE.MathUtils.lerp(b, 40, sW);
          }

          if (mouth.cornerDimpleMask > 0.02) {
            const cW = mouth.cornerDimpleMask * 0.13;
            r *= 1.0 - cW * 0.7;
            g *= 1.0 - cW * 0.9;
            b *= 1.0 - cW * 1.0;
          }
        }

        // Gentle sub-jaw warm shadow transitioning smoothly into neck
        if (uy < -0.74) {
          const neckShade = THREE.MathUtils.smoothstep(-uy, 0.74, 0.96) * 0.14;
          r *= 1.0 - neckShade * 0.8;
          g *= 1.0 - neckShade * 0.92;
          b *= 1.0 - neckShade;
        }

        const idx = (py * size + px) * 4;
        data[idx] = THREE.MathUtils.clamp(Math.round(r), 0, 255);
        data[idx + 1] = THREE.MathUtils.clamp(Math.round(g), 0, 255);
        data[idx + 2] = THREE.MathUtils.clamp(Math.round(b), 0, 255);
        data[idx + 3] = 255;
      }
    }
    cCtx.putImageData(imgData, 0, 0);

    // Initialize faceBump with soft organic skin pores
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, size, size);

    let seed = 8843;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < 4200; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const rad = 0.5 + rand() * 1.35;
      const isPore = rand() > 0.45;
      const shade = isPore ? 96 + Math.floor(rand() * 24) : 138 + Math.floor(rand() * 24);
      bCtx.fillStyle = `rgba(${shade}, ${shade}, ${shade}, ${0.12 + rand() * 0.14})`;
      bCtx.beginPath();
      bCtx.arc(x, y, rad, 0, Math.PI * 2);
      bCtx.fill();
    }

    // 5. Paint Natural Multi-Stroke Feathered Black Child Eyebrows onto faceColor & faceBump
    // Zero protruding tube geometry — organic hair-by-hair realism right on the supraorbital arch!
    const uvToPx = (ux: number, uy: number) => {
      const uz = Math.sqrt(Math.max(0.02, 1.0 - ux * ux - uy * uy));
      const { u, v } = evaluateHeadUV(ux, uy, uz);
      return { x: u * size, y: (1.0 - v) * size };
    };

    for (const side of [-1, 1] as const) {
      // Soft underlying skin-shadow base under eyebrow hairs
      cCtx.save();
      cCtx.lineCap = 'round';
      cCtx.strokeStyle = 'rgba(34, 24, 20, 0.24)';
      cCtx.lineWidth = 7.5;
      cCtx.beginPath();
      for (let i = 0; i <= 16; i++) {
        const t = i / 16;
        const bx = side * THREE.MathUtils.lerp(0.165, 0.535, t);
        const by = 0.208 + Math.sin(t * Math.PI * 0.88) * 0.036 - Math.pow(t, 2.2) * 0.028;
        const p = uvToPx(bx, by);
        if (i === 0) cCtx.moveTo(p.x, p.y);
        else cCtx.lineTo(p.x, p.y);
      }
      cCtx.stroke();
      cCtx.restore();

      // 150 delicate individual tapered black eyebrow hairs per brow
      for (let h = 0; h < 150; h++) {
        const t = Math.pow(rand(), 0.92); // slightly denser medial-to-mid, softly feathered tail
        const env = Math.sin(THREE.MathUtils.clamp(t, 0.02, 0.98) * Math.PI);
        const bandHalfH = (0.008 + 0.017 * Math.pow(env, 0.65)) * (1.0 - t * 0.35);

        const bx = side * THREE.MathUtils.lerp(0.15, 0.555, t) + (rand() - 0.5) * 0.012;
        const centerY = 0.208 + Math.sin(t * Math.PI * 0.88) * 0.036 - Math.pow(t, 2.2) * 0.028;
        const by = centerY + (rand() - 0.5) * 2.0 * bandHalfH;

        // Hair direction: slightly upward at medial head, flowing smoothly outward along brow arch
        const lenX = side * (0.014 + rand() * 0.018);
        const lenY = THREE.MathUtils.lerp(0.016, -0.008, t) + (rand() - 0.5) * 0.008;

        const p0 = uvToPx(bx, by);
        const p1 = uvToPx(bx + lenX, by + lenY);

        const alpha = (0.28 + rand() * 0.52) * Math.pow(env, 0.38);
        const dark = 16 + Math.floor(rand() * 20);
        cCtx.strokeStyle = `rgba(${dark}, ${dark - 2}, ${dark - 2}, ${alpha})`;
        cCtx.lineWidth = 0.75 + rand() * 0.95;
        cCtx.lineCap = 'round';
        cCtx.beginPath();
        cCtx.moveTo(p0.x, p0.y);
        cCtx.lineTo(p1.x, p1.y);
        cCtx.stroke();

        // Matching fine brow hair micro-bump
        bCtx.strokeStyle = `rgba(210, 210, 210, ${alpha * 0.55})`;
        bCtx.lineWidth = 0.8 + rand() * 0.8;
        bCtx.lineCap = 'round';
        bCtx.beginPath();
        bCtx.moveTo(p0.x, p0.y);
        bCtx.lineTo(p1.x, p1.y);
        bCtx.stroke();
      }
    }
  }

  const faceColor = new THREE.CanvasTexture(colorCanvas);
  faceColor.colorSpace = THREE.SRGBColorSpace;
  faceColor.wrapS = THREE.RepeatWrapping;
  faceColor.wrapT = THREE.ClampToEdgeWrapping;
  faceColor.generateMipmaps = true;
  faceColor.minFilter = THREE.LinearMipmapLinearFilter;

  const faceBump = new THREE.CanvasTexture(bumpCanvas);
  faceBump.wrapS = THREE.RepeatWrapping;
  faceBump.wrapT = THREE.ClampToEdgeWrapping;
  faceBump.generateMipmaps = true;
  faceBump.minFilter = THREE.LinearMipmapLinearFilter;

  return { faceColor, faceBump };
}

function createSkinBumpTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, size, size);

    let seed = 6217;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    // Subtle soft dermis micro-relief (gentle natural pores & organic velvet texture)
    for (let i = 0; i < 2200; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 0.55 + rand() * 1.45;
      const isPore = rand() > 0.45;
      const shade = isPore ? 92 + Math.floor(rand() * 26) : 140 + Math.floor(rand() * 26);
      const alpha = 0.14 + rand() * 0.16;
      ctx.fillStyle = `rgba(${shade}, ${shade}, ${shade}, ${alpha})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  return tex;
}

function createIrisTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = size / 2;
    const cy = size / 2;
    const radius = size * 0.49;

    // Rich realistic dark-brown (cokelat gelap) iris with warm chestnut-umber depth
    const bg = ctx.createRadialGradient(cx, cy, radius * 0.08, cx, cy, radius);
    bg.addColorStop(0.0, '#0d0603');
    bg.addColorStop(0.24, '#2a1308');
    bg.addColorStop(0.45, '#4c2712');
    bg.addColorStop(0.68, '#391c0c');
    bg.addColorStop(0.86, '#221006');
    bg.addColorStop(1.0, '#0f0703');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);

    let seed = 9187;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    // Intricate radial dark-brown & warm-amber iris stroma fibers
    for (let i = 0; i < 240; i++) {
      const angle = (i / 240) * Math.PI * 2 + (rand() - 0.5) * 0.025;
      const rInner = radius * (0.16 + rand() * 0.14);
      const rOuter = radius * (0.74 + rand() * 0.22);
      const tone = rand();
      if (tone > 0.56) {
        ctx.strokeStyle = `rgba(154, 92, 46, ${0.16 + rand() * 0.24})`;
      } else if (tone > 0.26) {
        ctx.strokeStyle = `rgba(98, 52, 24, ${0.22 + rand() * 0.26})`;
      } else {
        ctx.strokeStyle = `rgba(20, 9, 4, ${0.32 + rand() * 0.34})`;
      }
      ctx.lineWidth = 0.8 + rand() * 1.4;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(angle) * rInner, cy + Math.sin(angle) * rInner);
      ctx.lineTo(cx + Math.cos(angle) * rOuter, cy + Math.sin(angle) * rOuter);
      ctx.stroke();
    }

    // Subtle warm chestnut collarette ring around pupil zone
    ctx.strokeStyle = 'rgba(164, 98, 50, 0.32)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.42, 0, Math.PI * 2);
    ctx.stroke();

    // Subtle lower-outer warm light scatter inside dark brown iris (lifelike depth)
    const irisGlow = ctx.createRadialGradient(
      cx + radius * 0.18,
      cy + radius * 0.22,
      radius * 0.04,
      cx + radius * 0.18,
      cy + radius * 0.22,
      radius * 0.52
    );
    irisGlow.addColorStop(0, 'rgba(168, 104, 54, 0.22)');
    irisGlow.addColorStop(1, 'rgba(168, 104, 54, 0)');
    ctx.fillStyle = irisGlow;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.86, 0, Math.PI * 2);
    ctx.fill();

    // Crisp dark limbal ring framing the outer iris margin
    const limbus = ctx.createRadialGradient(cx, cy, radius * 0.8, cx, cy, radius * 1.02);
    limbus.addColorStop(0, 'rgba(10, 5, 2, 0)');
    limbus.addColorStop(0.65, 'rgba(10, 5, 2, 0.72)');
    limbus.addColorStop(1, 'rgba(8, 4, 2, 0.96)');
    ctx.fillStyle = limbus;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 1.02, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  return tex;
}

function createEardrumTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = size / 2;
    const cy = size / 2;
    const r = size * 0.48;

    const grad = ctx.createRadialGradient(cx, cy, 3, cx, cy, r);
    grad.addColorStop(0, '#f8ddd6');
    grad.addColorStop(0.42, '#ebb9b0');
    grad.addColorStop(0.84, '#cc8e85');
    grad.addColorStop(1, '#9a5f59');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Radial collagen fibers
    for (let i = 0; i < 42; i++) {
      const a = (i / 42) * Math.PI * 2;
      ctx.strokeStyle = 'rgba(255, 244, 240, 0.28)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 6, cy + Math.sin(a) * 6);
      ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      ctx.stroke();
    }

    // Concentric fibrous rings
    for (const frac of [0.35, 0.62, 0.86]) {
      ctx.strokeStyle = 'rgba(148, 86, 80, 0.16)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(cx, cy, r * frac, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Malleus stria & umbo anchor hint
    ctx.strokeStyle = 'rgba(255, 248, 236, 0.55)';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx - r * 0.14, cy - r * 0.62);
    ctx.stroke();

    // Cone of light specular reflection
    const cone = ctx.createLinearGradient(cx, cy, cx + r * 0.72, cy + r * 0.62);
    cone.addColorStop(0, 'rgba(255, 255, 255, 0.62)');
    cone.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + r * 0.7, cy + r * 0.44);
    ctx.lineTo(cx + r * 0.44, cy + r * 0.76);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const half = size / 2;
    const grad = ctx.createRadialGradient(half, half, 2, half, half, half);
    grad.addColorStop(0, 'rgba(2, 6, 14, 0.76)');
    grad.addColorStop(0.55, 'rgba(2, 6, 14, 0.36)');
    grad.addColorStop(1, 'rgba(2, 6, 14, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  return tex;
}

function createPedestalRingTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = size / 2;
    const cy = size / 2;
    ctx.fillStyle = '#111b2e';
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.32)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.44, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(167, 139, 250, 0.22)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.34, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      const major = i % 6 === 0;
      const r0 = size * (major ? 0.37 : 0.41);
      const r1 = size * 0.44;
      ctx.strokeStyle = major ? 'rgba(56, 189, 248, 0.58)' : 'rgba(148, 163, 184, 0.22)';
      ctx.lineWidth = major ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  return tex;
}

function createHairTextures(): {
  hairStrands: THREE.CanvasTexture;
  hairBump: THREE.CanvasTexture;
} {
  const size = 256;

  // 1. Rich jet-black (hitam pekat) natural strand albedo with subtle organic tonal variation
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d');

  // 2. Matching directional fibrous bump map for realistic wavy strand shading
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');

  if (cCtx && bCtx) {
    // Deep natural jet-black base with subtle charcoal luminance so sculpted waves stay legible
    const baseGrad = cCtx.createLinearGradient(0, 0, 0, size);
    baseGrad.addColorStop(0.0, '#101013');
    baseGrad.addColorStop(0.35, '#17171c');
    baseGrad.addColorStop(0.72, '#1d1d23');
    baseGrad.addColorStop(1.0, '#111115');
    cCtx.fillStyle = baseGrad;
    cCtx.fillRect(0, 0, size, size);

    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, size, size);

    let seed = 7331;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    // Draw seamlessly wrapping fine directional wavy hair fibers along V axis (y: 0 -> size)
    for (let i = 0; i < 560; i++) {
      const x0 = rand() * size;
      const sway = (rand() - 0.5) * 11;
      const lineW = 0.6 + rand() * 1.4;
      const tone = rand();

      let strokeColor = 'rgba(7, 7, 9, 0.54)';
      let bumpColor = 'rgba(38, 38, 38, 0.48)';
      if (tone > 0.74) {
        // Fine natural silky cool-charcoal micro-sheen strand
        strokeColor = `rgba(74, 78, 88, ${0.18 + rand() * 0.18})`;
        bumpColor = `rgba(226, 226, 226, ${0.3 + rand() * 0.24})`;
      } else if (tone > 0.34) {
        // Deep charcoal-black fiber
        strokeColor = `rgba(38, 39, 46, ${0.28 + rand() * 0.22})`;
        bumpColor = `rgba(168, 168, 168, ${0.26 + rand() * 0.22})`;
      }

      // Draw across -size, 0, +size offsets so wrapS tiling has ZERO vertical seam
      for (const offset of [-size, 0, size]) {
        const sx = x0 + offset;
        if (sx < -20 || sx > size + 20) continue;

        cCtx.strokeStyle = strokeColor;
        cCtx.lineWidth = lineW;
        cCtx.beginPath();
        cCtx.moveTo(sx, 0);
        cCtx.bezierCurveTo(sx + sway, size * 0.33, sx - sway * 0.65, size * 0.66, sx, size);
        cCtx.stroke();

        bCtx.strokeStyle = bumpColor;
        bCtx.lineWidth = lineW;
        bCtx.beginPath();
        bCtx.moveTo(sx, 0);
        bCtx.bezierCurveTo(sx + sway, size * 0.33, sx - sway * 0.65, size * 0.66, sx, size);
        bCtx.stroke();
      }
    }
  }

  const hairStrands = new THREE.CanvasTexture(colorCanvas);
  hairStrands.colorSpace = THREE.SRGBColorSpace;
  hairStrands.wrapS = THREE.RepeatWrapping;
  hairStrands.wrapT = THREE.RepeatWrapping;
  hairStrands.generateMipmaps = false;
  hairStrands.minFilter = THREE.LinearFilter;

  const hairBump = new THREE.CanvasTexture(bumpCanvas);
  hairBump.wrapS = THREE.RepeatWrapping;
  hairBump.wrapT = THREE.RepeatWrapping;
  hairBump.generateMipmaps = false;
  hairBump.minFilter = THREE.LinearFilter;

  return { hairStrands, hairBump };
}
