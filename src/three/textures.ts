import * as THREE from 'three';
import type { Locale, RoomItem, RugItem } from '../types';

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(size = 512): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  return [c, c.getContext('2d')!];
}

function finishTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  maxAnisotropy: number,
  wrap = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = Math.max(1, maxAnisotropy);
  if (wrap) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  }
  tex.needsUpdate = true;
  return tex;
}

/** Iznik ceramic cobalt, turquoise & coral Ottoman floral motif (SRGB + max anisotropy) */
export function createIznikCeramicTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512);
  ctx.fillStyle = '#f2ece1';
  ctx.fillRect(0, 0, 512, 512);

  ctx.fillStyle = '#1b477c';
  ctx.fillRect(0, 28, 512, 22);
  ctx.fillRect(0, 462, 512, 22);
  ctx.fillStyle = '#2d8b8c';
  ctx.fillRect(0, 58, 512, 10);
  ctx.fillRect(0, 444, 512, 10);

  for (let i = 0; i < 8; i++) {
    const cx = i * 64 + 32;
    ctx.fillStyle = '#b93529';
    ctx.beginPath();
    ctx.ellipse(cx, 256, 18, 48, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1b477c';
    ctx.beginPath();
    ctx.arc(cx, 178, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2d8b8c';
    ctx.beginPath();
    ctx.ellipse(cx, 336, 14, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#236e55';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, 390);
    ctx.quadraticCurveTo(cx - 22, 280, cx, 140);
    ctx.stroke();
  }

  return finishTexture(c, true, maxAnisotropy, true);
}

/** Stained mosaic glass globe texture for Turkish lamps */
export function createMosaicGlassTexture(
  variant: 'amber' | 'ruby' | 'turquoise',
  maxAnisotropy: number
): THREE.CanvasTexture {
  const palettes = {
    amber: ['#ffbe55', '#e57b25', '#ffd98a', '#993b1a'],
    ruby: ['#e04538', '#ff9f45', '#8e1c1e', '#ffd485'],
    turquoise: ['#2fa4a8', '#e6b85c', '#1c5a8a', '#f07b3f'],
  };
  const pal = palettes[variant];
  const [c, ctx] = makeCanvas(256);
  ctx.fillStyle = '#2c1e16';
  ctx.fillRect(0, 0, 256, 256);

  const rand = mulberry32(variant.length * 411);
  for (let r = 0; r < 8; r++) {
    for (let col = 0; col < 8; col++) {
      const cx = col * 32 + 16;
      const cy = r * 32 + 16;
      ctx.fillStyle = pal[Math.floor(rand() * pal.length)];
      ctx.beginPath();
      ctx.moveTo(cx, cy - 13);
      ctx.lineTo(cx + 13, cy);
      ctx.lineTo(cx, cy + 13);
      ctx.lineTo(cx - 13, cy);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#ffe9bd';
      ctx.beginPath();
      ctx.arc(cx, cy, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return finishTexture(c, true, maxAnisotropy, true);
}

/** Geometric Anatolian kilim fabric texture for pillows, rolled rugs, and runners */
export function createFabricTexture(
  variant: 'kilim-a' | 'kilim-b' | 'rolled',
  maxAnisotropy: number
): { map: THREE.CanvasTexture; normalMap: THREE.CanvasTexture; dispose: () => void } {
  const [c, ctx] = makeCanvas(512);
  if (variant === 'kilim-a') {
    ctx.fillStyle = '#742020';
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 128) {
      ctx.fillStyle = '#d9c7a8';
      ctx.beginPath();
      ctx.moveTo(256, y + 16);
      ctx.lineTo(440, y + 64);
      ctx.lineTo(256, y + 112);
      ctx.lineTo(72, y + 64);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#1d2d46';
      ctx.beginPath();
      ctx.moveTo(256, y + 36);
      ctx.lineTo(340, y + 64);
      ctx.lineTo(256, y + 92);
      ctx.lineTo(172, y + 64);
      ctx.closePath();
      ctx.fill();
    }
  } else if (variant === 'kilim-b') {
    ctx.fillStyle = '#1d2b44';
    ctx.fillRect(0, 0, 512, 512);
    const stripes = ['#a85234', '#c9a65e', '#d6c8af', '#552920'];
    for (let y = 0; y < 512; y += 32) {
      ctx.fillStyle = stripes[(y / 32) % stripes.length];
      ctx.fillRect(0, y, 512, 20);
    }
  } else {
    ctx.fillStyle = '#65221e';
    ctx.fillRect(0, 0, 512, 512);
    const stripes = ['#8f4d31', '#c7a261', '#213048', '#ddd0b8', '#45241c'];
    for (let i = 0; i < 16; i++) {
      ctx.fillStyle = stripes[i % stripes.length];
      ctx.fillRect(0, i * 32, 512, 22);
    }
  }
  // Subtle woven weft threads over fabric
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  for (let y = 0; y < 512; y += 4) ctx.fillRect(0, y, 512, 1);
  ctx.fillStyle = 'rgba(255,248,235,0.05)';
  for (let x = 0; x < 512; x += 6) ctx.fillRect(x, 0, 1, 512);

  const map = finishTexture(c, true, maxAnisotropy, true);

  // Tangent-space woven normal map (NoColorSpace)
  const [nc, nctx] = makeCanvas(256);
  const nd = nctx.createImageData(256, 256);
  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++) {
      const i = (y * 256 + x) * 4;
      const gx = Math.cos(x * 1.4) * 28;
      const gy = Math.sin(y * 1.8) * 24;
      nd.data[i] = Math.round(128 + gx);
      nd.data[i + 1] = Math.round(128 + gy);
      nd.data[i + 2] = 240;
      nd.data[i + 3] = 255;
    }
  }
  nctx.putImageData(nd, 0, 0);
  const normalMap = finishTexture(nc, false, maxAnisotropy, true);

  return {
    map,
    normalMap,
    dispose: () => {
      map.dispose();
      normalMap.dispose();
    },
  };
}

/**
 * Generates high-resolution Sobel tangent-space normalMap and woven wool roughnessMap
 * from an authentic rug photograph. Both maps remain strictly NoColorSpace (linear).
 */
export function createRugWeaveMaps(
  img: HTMLImageElement,
  maxAnisotropy: number,
  isKilim = false
): { normalMap: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture; dispose: () => void } {
  const size = 512;
  const [srcC, srcCtx] = makeCanvas(size);
  srcCtx.drawImage(img, 0, 0, size, size);
  const srcData = srcCtx.getImageData(0, 0, size, size).data;

  // Height field combining luminance + fine knot/weft frequency
  const height = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const lum = (srcData[i] * 0.299 + srcData[i + 1] * 0.587 + srcData[i + 2] * 0.114) / 255;
      const knot = isKilim
        ? Math.sin(y * 1.9) * 0.09 + Math.sin(x * 0.95) * 0.05
        : Math.sin(x * 2.1) * Math.cos(y * 2.1) * 0.14;
      height[y * size + x] = lum * 0.55 + knot;
    }
  }

  const [norC, norCtx] = makeCanvas(size);
  const norImg = norCtx.createImageData(size, size);
  const [rghC, rghCtx] = makeCanvas(size);
  const rghImg = rghCtx.createImageData(size, size);

  const strength = isKilim ? 2.4 : 3.2;
  const sampleH = (x: number, y: number) => {
    const cx = Math.max(0, Math.min(size - 1, x));
    const cy = Math.max(0, Math.min(size - 1, y));
    return height[cy * size + cx];
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      // Sobel tangent-space gradient
      const tl = sampleH(x - 1, y - 1);
      const l = sampleH(x - 1, y);
      const bl = sampleH(x - 1, y + 1);
      const t = sampleH(x, y - 1);
      const b = sampleH(x, y + 1);
      const tr = sampleH(x + 1, y - 1);
      const r = sampleH(x + 1, y);
      const br = sampleH(x + 1, y + 1);

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dz = 1.0;
      const invLen = 1.0 / Math.hypot(dx, dy, dz);

      norImg.data[idx] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      norImg.data[idx + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
      norImg.data[idx + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      norImg.data[idx + 3] = 255;

      // Wool roughness sits naturally around 0.78..0.95 (darker yarn slightly glossier sheen)
      const h = height[y * size + x];
      const roughVal = Math.max(198, Math.min(246, Math.round(212 + (1 - h) * 32)));
      rghImg.data[idx] = roughVal;
      rghImg.data[idx + 1] = roughVal;
      rghImg.data[idx + 2] = roughVal;
      rghImg.data[idx + 3] = 255;
    }
  }

  norCtx.putImageData(norImg, 0, 0);
  rghCtx.putImageData(rghImg, 0, 0);

  const normalMap = finishTexture(norC, false, maxAnisotropy, false);
  const roughnessMap = finishTexture(rghC, false, maxAnisotropy, false);

  return {
    normalMap,
    roughnessMap,
    dispose: () => {
      normalMap.dispose();
      roughnessMap.dispose();
    },
  };
}

/** Museum wall placard texture (used on lit MeshStandardMaterial, never MeshBasicMaterial) */
export function createBrassPlacardTexture(
  rug: RugItem,
  locale: Locale,
  isNight: boolean,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 240;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = isNight ? '#1c1713' : '#f4efe6';
  ctx.fillRect(0, 0, c.width, c.height);

  ctx.strokeStyle = isNight ? '#c8a363' : '#85622a';
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, c.width - 10, c.height - 10);
  ctx.strokeStyle = isNight ? 'rgba(200,163,99,0.38)' : 'rgba(133,98,42,0.3)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(14, 14, c.width - 28, c.height - 28);

  ctx.fillStyle = isNight ? '#d4b06f' : '#85622a';
  ctx.font = '600 20px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`#${rug.sku}  ·  ${rug.region[locale].split('·')[0].trim().toUpperCase()}`, 32, 54);

  ctx.fillStyle = isNight ? '#f4ede0' : '#1d1915';
  const title = rug.title[locale];
  const maxTextW = c.width - 64;
  ctx.font = '500 32px "Cormorant Garamond", Georgia, serif';
  if (ctx.measureText(title).width > maxTextW) {
    ctx.font = '500 27px "Cormorant Garamond", Georgia, serif';
  }
  ctx.fillText(title, 32, 110, maxTextW);

  ctx.fillStyle = isNight ? '#beb3a3' : '#564d42';
  ctx.font = '400 19px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(rug.era[locale], 32, 156, maxTextW);
  ctx.fillText(`${rug.sizeLabel}  ·  $${rug.priceUsd.toLocaleString('en-US')}`, 32, 192, maxTextW);

  return finishTexture(c, true, maxAnisotropy, false);
}

/** Archway lintel sign guiding visitors between regional rooms */
export function createPortalSignTexture(
  room: RoomItem,
  directionArrow: '↑' | '↓',
  locale: Locale,
  isNight: boolean,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 192;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = isNight ? '#1b1612' : '#2d251e';
  ctx.fillRect(0, 0, c.width, c.height);

  ctx.strokeStyle = '#c8a363';
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, c.width - 16, c.height - 16);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#d2ae6d';
  ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(
    `${directionArrow}  ${room.code[locale].toUpperCase()}  ·  ${
      locale === 'tr' ? 'GEÇİŞ KEMERİ' : 'CHAMBER PORTAL'
    }`,
    384,
    64
  );

  ctx.fillStyle = '#f4ede0';
  ctx.font = '500 44px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(room.title[locale], 384, 128, c.width - 64);

  return finishTexture(c, true, maxAnisotropy, false);
}

/** Realistic dark vaulted corridor perspective depth for connecting portal archways */
export function createPortalDepthTexture(
  isNight: boolean,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 768;
  const ctx = c.getContext('2d')!;

  // Deep arched corridor base
  const bg = ctx.createLinearGradient(0, 0, 0, 768);
  bg.addColorStop(0, isNight ? '#0c0907' : '#2a221b');
  bg.addColorStop(0.55, isNight ? '#1b120b' : '#3d3024');
  bg.addColorStop(0.82, isNight ? '#2c1c10' : '#4f3f30');
  bg.addColorStop(1, isNight ? '#170f09' : '#32261c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 768);

  // Perspective corridor stone side walls
  ctx.fillStyle = isNight ? 'rgba(90, 58, 32, 0.28)' : 'rgba(195, 175, 145, 0.24)';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(138, 175);
  ctx.lineTo(138, 600);
  ctx.lineTo(0, 768);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(512, 0);
  ctx.lineTo(374, 175);
  ctx.lineTo(374, 600);
  ctx.lineTo(512, 768);
  ctx.closePath();
  ctx.fill();

  // Warm distant amber chamber light glow
  const glow = ctx.createRadialGradient(256, 445, 18, 256, 445, 215);
  glow.addColorStop(0, isNight ? 'rgba(240, 172, 92, 0.72)' : 'rgba(248, 224, 176, 0.65)');
  glow.addColorStop(0.35, isNight ? 'rgba(165, 98, 42, 0.34)' : 'rgba(196, 152, 98, 0.32)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 512, 768);

  // Perspective floor planks leading inward + subtle brass threshold line
  const floorG = ctx.createLinearGradient(0, 595, 0, 768);
  floorG.addColorStop(0, isNight ? 'rgba(218, 154, 78, 0.36)' : 'rgba(232, 212, 180, 0.42)');
  floorG.addColorStop(1, isNight ? 'rgba(14, 10, 7, 0.9)' : 'rgba(42, 34, 26, 0.75)');
  ctx.fillStyle = floorG;
  ctx.beginPath();
  ctx.moveTo(138, 600);
  ctx.lineTo(374, 600);
  ctx.lineTo(512, 768);
  ctx.lineTo(0, 768);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(210, 174, 109, 0.55)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(20, 756);
  ctx.lineTo(492, 756);
  ctx.stroke();

  // Inner distant arch silhouette
  ctx.strokeStyle = isNight ? 'rgba(210, 174, 109, 0.25)' : 'rgba(235, 220, 192, 0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(138, 600);
  ctx.lineTo(138, 310);
  ctx.arc(256, 310, 118, Math.PI, 0, false);
  ctx.lineTo(374, 600);
  ctx.stroke();

  // Outer arch edge vignette framing doorway
  const vig = ctx.createRadialGradient(256, 400, 140, 256, 384, 420);
  vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vig.addColorStop(1, isNight ? 'rgba(5, 3, 2, 0.72)' : 'rgba(18, 14, 10, 0.45)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, 512, 768);

  return finishTexture(c, true, maxAnisotropy, false);
}
