import * as THREE from 'three';

/**
 * Procedural 2D Canvas textures for crisp Mediterranean stone, stucco, terracotta,
 * wood barrels, festive stripes, and glossy tomato splat decals.
 * Zero external image dependencies / zero 404s.
 */

export interface TextureLibrary {
  cobble: THREE.CanvasTexture;
  stucco: THREE.CanvasTexture;
  terracotta: THREE.CanvasTexture;
  wood: THREE.CanvasTexture;
  splat: THREE.CanvasTexture;
  blueStripe: THREE.CanvasTexture;
  sky: THREE.CanvasTexture;
  shadowBlob: THREE.CanvasTexture;
  dispose: () => void;
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, anisotropy);
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

function createCobbleCanvas(): HTMLCanvasElement {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  // Warm Spanish mortar grout
  ctx.fillStyle = '#B8A081';
  ctx.fillRect(0, 0, size, size);

  const rows = 8;
  const cols = 6;
  const cellH = size / rows;
  const cellW = size / cols;
  const palette = ['#EDE0C8', '#E5D3B3', '#DFC9A4', '#F1E5D0', '#D9BF99'];

  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 0 ? 0 : cellW * 0.5;
    for (let col = -1; col <= cols; col++) {
      const x = col * cellW + offset + 4;
      const y = r * cellH + 4;
      const w = cellW - 8;
      const h = cellH - 8;
      const idx = (r * 7 + (col + 4) * 3) % palette.length;
      ctx.fillStyle = palette[idx];
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 8);
      ctx.fill();

      // Subtle sunlit bevel edge
      ctx.fillStyle = 'rgba(255, 250, 238, 0.35)';
      ctx.fillRect(x + 4, y + 3, w - 8, 5);
      ctx.fillStyle = 'rgba(130, 96, 62, 0.14)';
      ctx.fillRect(x + 4, y + h - 6, w - 8, 4);
    }
  }
  return c;
}

function createStuccoCanvas(): HTMLCanvasElement {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#FAF2E4';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 900; i++) {
    const x = (i * 73) % size;
    const y = (i * 137) % size;
    const r = 2 + (i % 6);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(218, 198, 168, 0.22)' : 'rgba(255, 255, 255, 0.28)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  return c;
}

function createTerracottaCanvas(): HTMLCanvasElement {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#A84222';
  ctx.fillRect(0, 0, size, size);

  const cols = 8;
  const rows = 6;
  const tw = size / cols;
  const th = size / rows;
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const shade = (r + col) % 3;
      ctx.fillStyle = shade === 0 ? '#D46239' : shade === 1 ? '#C6532D' : '#DE7144';
      ctx.beginPath();
      ctx.roundRect(col * tw + 2, r * th + 2, tw - 4, th - 3, 6);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 214, 170, 0.25)';
      ctx.fillRect(col * tw + 5, r * th + 4, tw - 14, 4);
    }
  }
  return c;
}

function createWoodCanvas(): HTMLCanvasElement {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#8F5832';
  ctx.fillRect(0, 0, size, size);
  for (let x = 0; x < size; x += 32) {
    ctx.fillStyle = x % 64 === 0 ? '#9B623B' : '#834F2C';
    ctx.fillRect(x, 0, 30, size);
    ctx.fillStyle = '#522E17';
    ctx.fillRect(x + 30, 0, 2, size);
  }
  for (let i = 0; i < 60; i++) {
    ctx.fillStyle = 'rgba(56, 30, 14, 0.14)';
    ctx.fillRect((i * 19) % size, 0, 2, size);
  }
  return c;
}

function createSplatCanvas(): HTMLCanvasElement {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  const cx = size / 2;
  const cy = size / 2;

  // Glossy irregular splash blob + comic splatter satellites
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  const lobes = 12;
  for (let i = 0; i <= lobes * 8; i++) {
    const a = (i / (lobes * 8)) * Math.PI * 2;
    const wave =
      0.66 +
      0.2 * Math.sin(a * 5 + 0.4) +
      0.13 * Math.cos(a * 7 - 0.8) +
      0.08 * Math.sin(a * 11);
    const r = 82 * wave;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();

  // Outer flying splatter droplets
  const drops = [
    [0.2, 0.22, 11],
    [0.82, 0.24, 9],
    [0.88, 0.66, 12],
    [0.18, 0.78, 10],
    [0.52, 0.12, 8],
    [0.64, 0.9, 9],
    [0.1, 0.5, 7],
    [0.92, 0.44, 6],
  ];
  for (const [fx, fy, r] of drops) {
    ctx.beginPath();
    ctx.arc(fx * size, fy * size, r, 0, Math.PI * 2);
    ctx.fill();
  }

  return c;
}

function createStripeCanvas(): HTMLCanvasElement {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  for (let y = 0; y < size; y += 16) {
    ctx.fillStyle = (y / 16) % 2 === 0 ? '#2563EB' : '#FFF8EC';
    ctx.fillRect(0, y, size, 16);
  }
  return c;
}

function createSkyCanvas(): HTMLCanvasElement {
  const w = 512;
  const h = 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#2B8FF7');
  grad.addColorStop(0.55, '#68C2FF');
  grad.addColorStop(0.85, '#BBE8FF');
  grad.addColorStop(1, '#FFF1D4');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Crisp fluffy Mediterranean daylight clouds
  ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
  const clouds = [
    [90, 96, 44],
    [125, 92, 34],
    [60, 102, 28],
    [320, 74, 48],
    [360, 82, 36],
    [282, 86, 30],
    [455, 112, 38],
  ];
  for (const [x, y, r] of clouds) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  return c;
}

function createShadowBlobCanvas(): HTMLCanvasElement {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(26, 20, 18, 0.45)');
  g.addColorStop(0.65, 'rgba(26, 20, 18, 0.16)');
  g.addColorStop(1, 'rgba(26, 20, 18, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return c;
}

export function buildTextureLibrary(maxAnisotropy: number): TextureLibrary {
  const cobble = finalizeTexture(createCobbleCanvas(), maxAnisotropy, 7, 6);
  const stucco = finalizeTexture(createStuccoCanvas(), maxAnisotropy, 2, 1);
  const terracotta = finalizeTexture(createTerracottaCanvas(), maxAnisotropy, 3, 2);
  const wood = finalizeTexture(createWoodCanvas(), maxAnisotropy, 2, 1);
  const splat = finalizeTexture(createSplatCanvas(), maxAnisotropy);
  const blueStripe = finalizeTexture(createStripeCanvas(), maxAnisotropy, 2, 2);
  const sky = finalizeTexture(createSkyCanvas(), maxAnisotropy);
  const shadowBlob = finalizeTexture(createShadowBlobCanvas(), maxAnisotropy);

  return {
    cobble,
    stucco,
    terracotta,
    wood,
    splat,
    blueStripe,
    sky,
    shadowBlob,
    dispose: () => {
      cobble.dispose();
      stucco.dispose();
      terracotta.dispose();
      wood.dispose();
      splat.dispose();
      blueStripe.dispose();
      sky.dispose();
      shadowBlob.dispose();
    },
  };
}
