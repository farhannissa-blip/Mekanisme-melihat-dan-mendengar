import * as THREE from 'three';

export interface ProceduralTextures {
  skinTone: THREE.CanvasTexture;
  irisColor: THREE.CanvasTexture;
  eardrumColor: THREE.CanvasTexture;
  hairStrands: THREE.CanvasTexture;
  hairBump: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  pedestalRing: THREE.CanvasTexture;
  dispose: () => void;
}

/**
 * High-clarity, mobile-fast procedural CanvasTextures (128px–256px).
 * Zero network fetches, <8ms startup CPU time, crisp close-up detail for eye & ear.
 */
export function createProceduralTextures(): ProceduralTextures {
  const skinTone = createSkinToneTexture();
  const irisColor = createIrisTexture();
  const eardrumColor = createEardrumTexture();
  const { hairStrands, hairBump } = createHairTextures();
  const contactShadow = createContactShadowTexture();
  const pedestalRing = createPedestalRingTexture();

  return {
    skinTone,
    irisColor,
    eardrumColor,
    hairStrands,
    hairBump,
    contactShadow,
    pedestalRing,
    dispose: () => {
      skinTone.dispose();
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
    // Warm museum anatomical mannequin skin gradient (subtle organic warmth)
    const grad = ctx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0.0, '#e3bc9f');
    grad.addColorStop(0.45, '#e7bfa3');
    grad.addColorStop(0.7, '#dfb295');
    grad.addColorStop(1.0, '#d3a284');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Subtle facial blush warmth near mid-zone
    const warmCheek = ctx.createRadialGradient(
      size * 0.5,
      size * 0.54,
      size * 0.05,
      size * 0.5,
      size * 0.54,
      size * 0.42
    );
    warmCheek.addColorStop(0, 'rgba(218, 134, 114, 0.14)');
    warmCheek.addColorStop(1, 'rgba(218, 134, 114, 0)');
    ctx.fillStyle = warmCheek;
    ctx.fillRect(0, 0, size, size);

    // Subtle organic micro-variation (prevents plastic look)
    let seed = 4129;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 600; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 1 + rand() * 3.5;
      ctx.fillStyle =
        rand() > 0.5 ? 'rgba(255, 232, 214, 0.035)' : 'rgba(145, 92, 68, 0.03)';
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

    const bg = ctx.createRadialGradient(cx, cy, radius * 0.1, cx, cy, radius);
    bg.addColorStop(0.0, '#160d07');
    bg.addColorStop(0.22, '#4a2912');
    bg.addColorStop(0.42, '#8b572a');
    bg.addColorStop(0.68, '#3f626e');
    bg.addColorStop(0.88, '#1e323d');
    bg.addColorStop(1.0, '#0d161c');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);

    let seed = 9187;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    // Rich radial iris stroma fibers
    for (let i = 0; i < 180; i++) {
      const angle = (i / 180) * Math.PI * 2 + (rand() - 0.5) * 0.03;
      const rInner = radius * (0.18 + rand() * 0.14);
      const rOuter = radius * (0.74 + rand() * 0.22);
      ctx.strokeStyle =
        rand() > 0.42
          ? `rgba(226, 174, 108, ${0.18 + rand() * 0.28})`
          : `rgba(26, 52, 64, ${0.24 + rand() * 0.26})`;
      ctx.lineWidth = 0.9 + rand() * 1.5;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(angle) * rInner, cy + Math.sin(angle) * rInner);
      ctx.lineTo(cx + Math.cos(angle) * rOuter, cy + Math.sin(angle) * rOuter);
      ctx.stroke();
    }

    // Golden collarette ring
    ctx.strokeStyle = 'rgba(232, 180, 114, 0.34)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.44, 0, Math.PI * 2);
    ctx.stroke();

    // Limbal ring darkening
    const limbus = ctx.createRadialGradient(cx, cy, radius * 0.82, cx, cy, radius * 1.02);
    limbus.addColorStop(0, 'rgba(8, 14, 22, 0)');
    limbus.addColorStop(0.68, 'rgba(8, 14, 22, 0.68)');
    limbus.addColorStop(1, 'rgba(8, 14, 22, 0.94)');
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

  // 1. Natural dark brown / soft espresso strand albedo with subtle organic tonal depth
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d');

  // 2. Matching directional fibrous bump map for realistic strand shading
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');

  if (cCtx && bCtx) {
    // Rich natural dark-brown base (avoids crushed pitch-black so back/crown details stay crisp)
    const baseGrad = cCtx.createLinearGradient(0, 0, 0, size);
    baseGrad.addColorStop(0.0, '#2d221b');
    baseGrad.addColorStop(0.35, '#3b2d24');
    baseGrad.addColorStop(0.75, '#433329');
    baseGrad.addColorStop(1.0, '#30241d');
    cCtx.fillStyle = baseGrad;
    cCtx.fillRect(0, 0, size, size);

    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, size, size);

    let seed = 7331;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    // Draw seamlessly wrapping fine directional hair fibers along V axis (y: 0 -> size)
    for (let i = 0; i < 460; i++) {
      const x0 = rand() * size;
      const sway = (rand() - 0.5) * 7;
      const lineW = 0.65 + rand() * 1.45;
      const tone = rand();

      let strokeColor = 'rgba(26, 19, 15, 0.46)';
      let bumpColor = 'rgba(48, 48, 48, 0.44)';
      if (tone > 0.72) {
        // Soft natural warm-chestnut micro-highlight strand
        strokeColor = `rgba(108, 84, 68, ${0.18 + rand() * 0.2})`;
        bumpColor = `rgba(218, 218, 218, ${0.26 + rand() * 0.24})`;
      } else if (tone > 0.34) {
        // Medium dark-espresso fiber
        strokeColor = `rgba(78, 59, 48, ${0.24 + rand() * 0.22})`;
        bumpColor = `rgba(162, 162, 162, ${0.24 + rand() * 0.22})`;
      }

      // Draw across -size, 0, +size offsets so wrapS tiling has ZERO vertical seam
      for (const offset of [-size, 0, size]) {
        const sx = x0 + offset;
        if (sx < -16 || sx > size + 16) continue;

        cCtx.strokeStyle = strokeColor;
        cCtx.lineWidth = lineW;
        cCtx.beginPath();
        cCtx.moveTo(sx, 0);
        cCtx.bezierCurveTo(sx + sway, size * 0.33, sx - sway * 0.5, size * 0.66, sx, size);
        cCtx.stroke();

        bCtx.strokeStyle = bumpColor;
        bCtx.lineWidth = lineW;
        bCtx.beginPath();
        bCtx.moveTo(sx, 0);
        bCtx.bezierCurveTo(sx + sway, size * 0.33, sx - sway * 0.5, size * 0.66, sx, size);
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
