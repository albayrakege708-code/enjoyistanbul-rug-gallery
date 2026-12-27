import * as THREE from 'three';
import type { Locale, RoomItem, RugItem } from '../types';

export interface PBRTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  dispose: () => void;
}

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

function configureTex(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  isColor: boolean
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeCanvas(size = 512): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  return [c, c.getContext('2d')!];
}

function packPBR(
  colorC: HTMLCanvasElement,
  bumpC: HTMLCanvasElement,
  roughC: HTMLCanvasElement,
  rx: number,
  ry: number
): PBRTextureSet {
  const map = configureTex(colorC, rx, ry, true);
  const bumpMap = configureTex(bumpC, rx, ry, false);
  const roughnessMap = configureTex(roughC, rx, ry, false);
  return {
    map,
    bumpMap,
    roughnessMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
      roughnessMap.dispose();
    },
  };
}

/** Historic Sultanahmet terracotta brick running-bond masonry */
export function createBrickPBR(rx = 3, ry = 1.6): PBRTextureSet {
  const rand = mulberry32(1041);
  const [cc, cctx] = makeCanvas(512);
  const [bc, bctx] = makeCanvas(512);
  const [rc, rctx] = makeCanvas(512);

  // Lime mortar base
  cctx.fillStyle = '#9c8b78';
  cctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#282828';
  bctx.fillRect(0, 0, 512, 512);
  rctx.fillStyle = '#f0f0f0';
  rctx.fillRect(0, 0, 512, 512);

  const rows = 12;
  const cols = 4;
  const rh = 512 / rows;
  const cw = 512 / cols;
  const mortar = 5;

  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 1 ? cw * 0.5 : 0;
    for (let col = -1; col <= cols; col++) {
      const x = col * cw + offset + mortar * 0.5;
      const y = r * rh + mortar * 0.5;
      const w = cw - mortar;
      const h = rh - mortar;

      const tone = rand();
      const baseR = Math.round(112 + tone * 44 - (rand() > 0.85 ? 20 : 0));
      const baseG = Math.round(62 + tone * 26);
      const baseB = Math.round(46 + tone * 20);
      cctx.fillStyle = `rgb(${baseR},${baseG},${baseB})`;
      cctx.fillRect(x, y, w, h);

      // Aged brick texture speckles & kiln scorch marks
      for (let i = 0; i < 24; i++) {
        const sx = x + rand() * w;
        const sy = y + rand() * h;
        const sw = 4 + rand() * 14;
        const sh = 2 + rand() * 6;
        cctx.fillStyle =
          rand() > 0.48
            ? `rgba(45,22,15,${(0.08 + rand() * 0.16).toFixed(3)})`
            : `rgba(195,138,104,${(0.06 + rand() * 0.14).toFixed(3)})`;
        cctx.fillRect(sx, sy, sw, sh);
      }

      const bVal = Math.round(168 + rand() * 64);
      bctx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
      bctx.fillRect(x, y, w, h);

      const rVal = Math.round(196 + rand() * 44);
      rctx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
      rctx.fillRect(x, y, w, h);
    }
  }

  return packPBR(cc, bc, rc, rx, ry);
}

/** 5th-century Roman opus-mixtum: alternating cut limestone and thin terracotta brick bands */
export function createRomanArchPBR(rx = 2.6, ry = 1.6): PBRTextureSet {
  const rand = mulberry32(3089);
  const [cc, cctx] = makeCanvas(512);
  const [bc, bctx] = makeCanvas(512);
  const [rc, rctx] = makeCanvas(512);

  cctx.fillStyle = '#8b7e6f';
  cctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#303030';
  bctx.fillRect(0, 0, 512, 512);
  rctx.fillStyle = '#e8e8e8';
  rctx.fillRect(0, 0, 512, 512);

  // Two broad bands of alternating limestone courses and 4 thin brick courses
  let y = 0;
  let bandIdx = 0;
  while (y < 512) {
    const isBrickBand = bandIdx % 2 === 1;
    if (isBrickBand) {
      const brickRows = 3;
      const bh = 22;
      for (let br = 0; br < brickRows && y < 512; br++) {
        const off = br % 2 === 1 ? 32 : 0;
        for (let x = -32; x < 512; x += 64) {
          const t = rand();
          cctx.fillStyle = `rgb(${Math.round(126 + t * 34)},${Math.round(64 + t * 22)},${Math.round(48 + t * 14)})`;
          cctx.fillRect(x + off + 2, y + 2, 60, bh - 4);
          const bv = Math.round(170 + rand() * 55);
          bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
          bctx.fillRect(x + off + 2, y + 2, 60, bh - 4);
          rctx.fillStyle = '#d6d6d6';
          rctx.fillRect(x + off + 2, y + 2, 60, bh - 4);
        }
        y += bh;
      }
    } else {
      const stoneH = 95;
      const cols = 3;
      const sw = 512 / cols;
      const off = (bandIdx / 2) % 2 === 1 ? sw * 0.45 : 0;
      for (let col = -1; col <= cols; col++) {
        const sx = col * sw + off + 3;
        const t = rand();
        cctx.fillStyle = `rgb(${Math.round(168 + t * 28)},${Math.round(154 + t * 26)},${Math.round(132 + t * 24)})`;
        cctx.fillRect(sx, y + 3, sw - 6, stoneH - 6);
        // Subtle limestone pitting
        for (let i = 0; i < 40; i++) {
          cctx.fillStyle =
            rand() > 0.5 ? 'rgba(65,55,44,0.12)' : 'rgba(225,212,190,0.12)';
          cctx.fillRect(sx + rand() * (sw - 12), y + 5 + rand() * (stoneH - 12), 6 + rand() * 14, 2 + rand() * 4);
        }
        const bv = Math.round(180 + rand() * 50);
        bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
        bctx.fillRect(sx, y + 3, sw - 6, stoneH - 6);
        rctx.fillStyle = '#c8c8c8';
        rctx.fillRect(sx, y + 3, sw - 6, stoneH - 6);
      }
      y += stoneH;
    }
    bandIdx++;
  }

  return packPBR(cc, bc, rc, rx, ry);
}

/** Kapalıçarşı Küfeki cut-stone ashlar masonry */
export function createLimestonePBR(rx = 2.6, ry = 1.6): PBRTextureSet {
  const rand = mulberry32(2027);
  const [cc, cctx] = makeCanvas(512);
  const [bc, bctx] = makeCanvas(512);
  const [rc, rctx] = makeCanvas(512);

  cctx.fillStyle = '#a99a84';
  cctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#404040';
  bctx.fillRect(0, 0, 512, 512);
  rctx.fillStyle = '#d4d4d4';
  rctx.fillRect(0, 0, 512, 512);

  const rows = 6;
  const cols = 3;
  const rh = 512 / rows;
  const cw = 512 / cols;

  for (let r = 0; r < rows; r++) {
    const off = r % 2 === 1 ? cw * 0.5 : 0;
    for (let col = -1; col <= cols; col++) {
      const x = col * cw + off + 2;
      const y = r * rh + 2;
      const w = cw - 4;
      const h = rh - 4;
      const t = rand();
      cctx.fillStyle = `rgb(${Math.round(186 + t * 24)},${Math.round(170 + t * 22)},${Math.round(145 + t * 20)})`;
      cctx.fillRect(x, y, w, h);

      for (let i = 0; i < 45; i++) {
        cctx.fillStyle =
          rand() > 0.45 ? 'rgba(98,82,62,0.08)' : 'rgba(235,224,204,0.12)';
        cctx.fillRect(x + rand() * w, y + rand() * h, 8 + rand() * 20, 2 + rand() * 5);
      }

      const bv = Math.round(175 + rand() * 48);
      bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bctx.fillRect(x, y, w, h);
      const rv = Math.round(172 + rand() * 38);
      rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rctx.fillRect(x, y, w, h);
    }
  }

  return packPBR(cc, bc, rc, rx, ry);
}

/** Warm aged Sirkeci han lime-plaster wall */
export function createHanPlasterPBR(rx = 2.5, ry = 1.4): PBRTextureSet {
  const rand = mulberry32(4099);
  const [cc, cctx] = makeCanvas(512);
  const [bc, bctx] = makeCanvas(512);
  const [rc, rctx] = makeCanvas(512);

  cctx.fillStyle = '#a78d70';
  cctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#909090';
  bctx.fillRect(0, 0, 512, 512);
  rctx.fillStyle = '#dedede';
  rctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 2400; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const w = 14 + rand() * 48;
    const h = 8 + rand() * 26;
    const dark = rand() > 0.52;
    cctx.fillStyle = dark
      ? `rgba(74,54,38,${(0.025 + rand() * 0.055).toFixed(3)})`
      : `rgba(222,202,174,${(0.03 + rand() * 0.06).toFixed(3)})`;
    cctx.fillRect(x, y, w, h);

    const b = dark ? 115 : 175;
    bctx.fillStyle = `rgba(${b},${b},${b},0.08)`;
    bctx.fillRect(x, y, w, h);
  }

  return packPBR(cc, bc, rc, rx, ry);
}

/** Floor PBR textures per chamber */
export function createFloorPBR(
  style: 'terracotta' | 'marble-inlay' | 'flagstone' | 'walnut'
): PBRTextureSet {
  const rand = mulberry32(style.length * 919);
  const [cc, cctx] = makeCanvas(512);
  const [bc, bctx] = makeCanvas(512);
  const [rc, rctx] = makeCanvas(512);

  if (style === 'terracotta') {
    cctx.fillStyle = '#4a3a2f';
    cctx.fillRect(0, 0, 512, 512);
    bctx.fillStyle = '#303030';
    bctx.fillRect(0, 0, 512, 512);
    rctx.fillStyle = '#e5e5e5';
    rctx.fillRect(0, 0, 512, 512);

    const grid = 4;
    const sz = 512 / grid;
    for (let r = 0; r < grid; r++) {
      for (let col = 0; col < grid; col++) {
        const t = rand();
        const x = col * sz + 3;
        const y = r * sz + 3;
        cctx.fillStyle = `rgb(${Math.round(132 + t * 28)},${Math.round(88 + t * 22)},${Math.round(64 + t * 18)})`;
        cctx.fillRect(x, y, sz - 6, sz - 6);
        for (let i = 0; i < 30; i++) {
          cctx.fillStyle = rand() > 0.5 ? 'rgba(60,34,20,0.09)' : 'rgba(215,172,135,0.09)';
          cctx.fillRect(x + rand() * (sz - 12), y + rand() * (sz - 12), 10 + rand() * 20, 4 + rand() * 8);
        }
        const bv = Math.round(180 + rand() * 45);
        bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
        bctx.fillRect(x, y, sz - 6, sz - 6);
        const rv = Math.round(145 + rand() * 35);
        rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
        rctx.fillRect(x, y, sz - 6, sz - 6);
      }
    }
    return packPBR(cc, bc, rc, 4, 5);
  }

  if (style === 'marble-inlay') {
    cctx.fillStyle = '#cfc4b2';
    cctx.fillRect(0, 0, 512, 512);
    bctx.fillStyle = '#b0b0b0';
    bctx.fillRect(0, 0, 512, 512);
    rctx.fillStyle = '#484848'; // Polished marble sheen!
    rctx.fillRect(0, 0, 512, 512);

    // Cream & dark-slate checkerboard with brass/umber border lines
    const half = 256;
    for (let r = 0; r < 2; r++) {
      for (let col = 0; col < 2; col++) {
        const isDark = (r + col) % 2 === 1;
        const x = col * half;
        const y = r * half;
        cctx.fillStyle = isDark ? '#322d2a' : '#d8cebc';
        cctx.fillRect(x + 4, y + 4, half - 8, half - 8);
        // Marble veins
        for (let v = 0; v < 8; v++) {
          cctx.beginPath();
          let vx = x + rand() * half;
          let vy = y + rand() * half;
          cctx.moveTo(vx, vy);
          for (let s = 0; s < 5; s++) {
            vx += (rand() - 0.5) * 70;
            vy += (rand() - 0.5) * 70;
            cctx.lineTo(vx, vy);
          }
          cctx.strokeStyle = isDark ? 'rgba(218,195,152,0.18)' : 'rgba(105,94,80,0.14)';
          cctx.lineWidth = 1.2 + rand() * 2;
          cctx.stroke();
        }
        // Fine inlaid diamond at center
        cctx.save();
        cctx.translate(x + half / 2, y + half / 2);
        cctx.rotate(Math.PI / 4);
        cctx.fillStyle = isDark ? '#b59356' : '#5e503d';
        cctx.fillRect(-16, -16, 32, 32);
        cctx.restore();
        rctx.fillStyle = isDark ? '#3a3a3a' : '#555555';
        rctx.fillRect(x + 4, y + 4, half - 8, half - 8);
      }
    }
    return packPBR(cc, bc, rc, 4, 5);
  }

  if (style === 'flagstone') {
    cctx.fillStyle = '#2d2925';
    cctx.fillRect(0, 0, 512, 512);
    bctx.fillStyle = '#222222';
    bctx.fillRect(0, 0, 512, 512);
    rctx.fillStyle = '#ececec';
    rctx.fillRect(0, 0, 512, 512);

    const rows = 4;
    const rh = 512 / rows;
    for (let r = 0; r < rows; r++) {
      let x = 0;
      while (x < 512) {
        const w = Math.min(512 - x, 110 + Math.round(rand() * 140));
        const t = rand();
        const base = Math.round(88 + t * 30);
        cctx.fillStyle = `rgb(${base + 6},${base + 2},${base - 4})`;
        cctx.fillRect(x + 3, r * rh + 3, w - 6, rh - 6);
        for (let i = 0; i < 30; i++) {
          cctx.fillStyle = rand() > 0.5 ? 'rgba(30,26,22,0.16)' : 'rgba(175,160,140,0.09)';
          cctx.fillRect(x + 4 + rand() * (w - 8), r * rh + 4 + rand() * (rh - 8), 8 + rand() * 18, 2 + rand() * 5);
        }
        const bv = Math.round(165 + rand() * 55);
        bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
        bctx.fillRect(x + 3, r * rh + 3, w - 6, rh - 6);
        const rv = Math.round(170 + rand() * 45);
        rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
        rctx.fillRect(x + 3, r * rh + 3, w - 6, rh - 6);
        x += w;
      }
    }
    return packPBR(cc, bc, rc, 4, 5);
  }

  // Smoked walnut floorboards
  cctx.fillStyle = '#2d1e15';
  cctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#303030';
  bctx.fillRect(0, 0, 512, 512);
  rctx.fillStyle = '#757575';
  rctx.fillRect(0, 0, 512, 512);

  const planks = 8;
  const pw = 512 / planks;
  for (let p = 0; p < planks; p++) {
    const x = p * pw + 2;
    const t = rand();
    cctx.fillStyle = `rgb(${Math.round(74 + t * 28)},${Math.round(48 + t * 18)},${Math.round(31 + t * 12)})`;
    cctx.fillRect(x, 0, pw - 4, 512);
    // Horizontal end joint
    const jy = Math.round(80 + rand() * 350);
    cctx.fillStyle = '#1f140d';
    cctx.fillRect(x, jy, pw - 4, 3);
    // Longitudinal wood grain
    for (let g = 0; g < 18; g++) {
      cctx.fillStyle =
        rand() > 0.5 ? 'rgba(32,18,10,0.2)' : 'rgba(138,94,62,0.14)';
      cctx.fillRect(x + rand() * (pw - 8), 0, 1 + rand() * 3, 512);
    }
    const bv = Math.round(160 + rand() * 45);
    bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bctx.fillRect(x, 0, pw - 4, 512);
    const rv = Math.round(108 + rand() * 42);
    rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rctx.fillRect(x, 0, pw - 4, 512);
  }
  return packPBR(cc, bc, rc, 4, 5);
}

/** Vault & dome ceiling textures */
export function createVaultCeilingPBR(
  style: 'brick' | 'painted-dome' | 'stone-vault' | 'timber'
): PBRTextureSet {
  if (style === 'brick') return createBrickPBR(4, 3);
  if (style === 'stone-vault') return createRomanArchPBR(3.5, 2.5);
  if (style === 'timber') return createFloorPBR('walnut');

  // Painted ochre & sapphire Ottoman bedesten dome plaster
  const rand = mulberry32(7717);
  const [cc, cctx] = makeCanvas(512);
  const [bc, bctx] = makeCanvas(512);
  const [rc, rctx] = makeCanvas(512);

  cctx.fillStyle = '#29221d';
  cctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#888888';
  bctx.fillRect(0, 0, 512, 512);
  rctx.fillStyle = '#d8d8d8';
  rctx.fillRect(0, 0, 512, 512);

  // Warm parchment ground with ochre/indigo arabesque bands
  const g = cctx.createRadialGradient(256, 256, 20, 256, 256, 256);
  g.addColorStop(0, '#c8ab75');
  g.addColorStop(0.28, '#534332');
  g.addColorStop(0.6, '#233252');
  g.addColorStop(1, '#3d2d22');
  cctx.fillStyle = g;
  cctx.fillRect(0, 0, 512, 512);

  cctx.strokeStyle = 'rgba(220,185,112,0.55)';
  cctx.lineWidth = 4;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    cctx.beginPath();
    cctx.moveTo(256, 256);
    cctx.lineTo(256 + Math.cos(a) * 260, 256 + Math.sin(a) * 260);
    cctx.stroke();
  }
  cctx.strokeStyle = 'rgba(220,185,112,0.45)';
  for (const r of [68, 138, 210]) {
    cctx.beginPath();
    cctx.arc(256, 256, r, 0, Math.PI * 2);
    cctx.stroke();
  }
  for (let i = 0; i < 1200; i++) {
    cctx.fillStyle = `rgba(18,12,8,${(rand() * 0.08).toFixed(3)})`;
    cctx.fillRect(rand() * 512, rand() * 512, 6 + rand() * 14, 3 + rand() * 8);
  }
  return packPBR(cc, bc, rc, 1, 1);
}

/** Iznik ceramic cobalt, turquoise & coral Ottoman floral motif */
export function createIznikCeramicTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512);
  ctx.fillStyle = '#f2ece1';
  ctx.fillRect(0, 0, 512, 512);

  // Horizontal cobalt framing bands
  ctx.fillStyle = '#1b477c';
  ctx.fillRect(0, 28, 512, 22);
  ctx.fillRect(0, 462, 512, 22);
  ctx.fillStyle = '#2d8b8c';
  ctx.fillRect(0, 58, 512, 10);
  ctx.fillRect(0, 444, 512, 10);

  // Repeating stylized Ottoman tulips & carnations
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
    // Leaf accents
    ctx.strokeStyle = '#236e55';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, 390);
    ctx.quadraticCurveTo(cx - 22, 280, cx, 140);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

/** Stained mosaic glass globe texture for Turkish lamps */
export function createMosaicGlassTexture(variant: 'amber' | 'ruby' | 'turquoise' = 'amber'): THREE.CanvasTexture {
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
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** Geometric Anatolian kilim fabric texture for pillows, rolled rugs, and runners */
export function createFabricTexture(variant: 'kilim-a' | 'kilim-b' | 'rolled' = 'kilim-a'): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256);
  if (variant === 'kilim-a') {
    ctx.fillStyle = '#7e2022';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 64) {
      ctx.fillStyle = '#e2d2b5';
      ctx.beginPath();
      ctx.moveTo(128, y + 8);
      ctx.lineTo(220, y + 32);
      ctx.lineTo(128, y + 56);
      ctx.lineTo(36, y + 32);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#1f2e47';
      ctx.beginPath();
      ctx.moveTo(128, y + 18);
      ctx.lineTo(170, y + 32);
      ctx.lineTo(128, y + 46);
      ctx.lineTo(86, y + 32);
      ctx.closePath();
      ctx.fill();
    }
  } else if (variant === 'kilim-b') {
    ctx.fillStyle = '#1f2e47';
    ctx.fillRect(0, 0, 256, 256);
    const stripes = ['#b85c3d', '#d6b46b', '#dfd2ba', '#5c2d23'];
    for (let y = 0; y < 256; y += 16) {
      ctx.fillStyle = stripes[(y / 16) % stripes.length];
      ctx.fillRect(0, y, 256, 10);
    }
  } else {
    ctx.fillStyle = '#6d2520';
    ctx.fillRect(0, 0, 256, 256);
    const stripes = ['#9c5838', '#d2ae6d', '#24344c', '#e6dac4', '#4e2920'];
    for (let i = 0; i < 16; i++) {
      ctx.fillStyle = stripes[i % stripes.length];
      ctx.fillRect(0, i * 16, 256, 11);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** Generate a tactile weave bump map directly from a loaded rug HTMLImageElement */
export function createWoolBumpFromImage(img: HTMLImageElement): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.drawImage(img, 0, 0, 256, 256);
  const data = ctx.getImageData(0, 0, 256, 256);
  const px = data.data;
  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++) {
      const i = (y * 256 + x) * 4;
      const lum = px[i] * 0.299 + px[i + 1] * 0.587 + px[i + 2] * 0.114;
      // Add fine warp/weft knot grain
      const knot = ((x + y) % 2 === 0 ? 12 : -12) + Math.sin(y * 1.4) * 8;
      const v = Math.max(0, Math.min(255, Math.round(lum * 0.65 + 90 + knot)));
      px[i] = v;
      px[i + 1] = v;
      px[i + 2] = v;
      px[i + 3] = 255;
    }
  }
  ctx.putImageData(data, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Illuminated brass-framed museum wall placard beside each hanging rug */
export function createBrassPlacardTexture(
  rug: RugItem,
  locale: Locale,
  isNight: boolean
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 240;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = isNight ? '#17130f' : '#faf5ec';
  ctx.fillRect(0, 0, c.width, c.height);

  // Outer brass bezel
  ctx.strokeStyle = isNight ? '#d2ae6d' : '#8d682b';
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, c.width - 10, c.height - 10);
  ctx.strokeStyle = isNight ? 'rgba(210,174,109,0.35)' : 'rgba(141,104,43,0.32)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(14, 14, c.width - 28, c.height - 28);

  ctx.fillStyle = isNight ? '#d2ae6d' : '#8d682b';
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

  ctx.fillStyle = isNight ? '#b9ad9c' : '#5b5246';
  ctx.font = '400 19px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(rug.era[locale], 32, 156, maxTextW);
  ctx.fillText(`${rug.sizeLabel}  ·  $${rug.priceUsd.toLocaleString('en-US')}`, 32, 192, maxTextW);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Soft circular radial sprite texture for glowing dust motes */
export function createSoftDotTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255, 232, 178, 1)');
  g.addColorStop(0.35, 'rgba(244, 207, 132, 0.65)');
  g.addColorStop(1, 'rgba(244, 207, 132, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Smooth vertical fade grayscale alphaMap for soft volumetric spotlight haze */
export function createLightBeamTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, 128, 256);
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#c8c8c8');
  g.addColorStop(0.35, '#787878');
  g.addColorStop(0.75, '#1e1e1e');
  g.addColorStop(1, '#000000');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.NoColorSpace;
  return tex;
}

/** Archway lintel sign guiding visitors between regional rooms */
export function createPortalSignTexture(
  room: RoomItem,
  directionArrow: '↑' | '↓',
  locale: Locale,
  isNight: boolean
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 192;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = isNight ? '#16120e' : '#2a221b';
  ctx.fillRect(0, 0, c.width, c.height);

  ctx.strokeStyle = '#d2ae6d';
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
  ctx.fillText(room.title[locale], 384, 128);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
