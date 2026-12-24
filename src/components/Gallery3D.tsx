import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { Locale, RugItem, TourMode } from '../types';
import { tLocale } from '../i18n';

interface Props {
  rugs: RugItem[];
  locale: Locale;
  tourMode: TourMode;
  focusRugId: string | null;
  paused: boolean;
  onFocusHandled: () => void;
  onInspectRug: (rugId: string) => void;
}

const HALL_HALF_W = 6.2;
const HALL_HALF_L = 15.0;
const EYE_HEIGHT = 1.68;

function makeStoneWallTexture(isNight: boolean): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = isNight ? '#1b1916' : '#efeae0';
  ctx.fillRect(0, 0, 512, 512);
  // Subtle plaster trowel grain
  for (let i = 0; i < 4800; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const w = 8 + Math.random() * 34;
    const h = 1 + Math.random() * 2.5;
    ctx.fillStyle = isNight
      ? `rgba(255,244,225,${(Math.random() * 0.025).toFixed(4)})`
      : `rgba(110,98,80,${(Math.random() * 0.032).toFixed(4)})`;
    ctx.fillRect(x, y, w, h);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 1.5);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeFloorTexture(isNight: boolean): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = isNight ? '#171512' : '#ddd6c8';
  ctx.fillRect(0, 0, 512, 512);
  // Subtle honed limestone slabs
  for (let r = 0; r < 2; r++) {
    for (let col = 0; col < 2; col++) {
      const shade = isNight ? (r + col) % 2 === 0 ? 2 : -2 : (r + col) % 2 === 0 ? 4 : -4;
      const base = isNight ? 24 + shade : 221 + shade;
      ctx.fillStyle = `rgb(${base},${base - (isNight ? 2 : 6)},${base - (isNight ? 5 : 16)})`;
      ctx.fillRect(col * 256 + 2, r * 256 + 2, 252, 252);
    }
  }
  // Fine stone veins/flecks
  for (let i = 0; i < 2400; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    ctx.fillStyle = isNight
      ? `rgba(215,198,170,${(Math.random() * 0.025).toFixed(4)})`
      : `rgba(92,82,66,${(Math.random() * 0.032).toFixed(4)})`;
    ctx.fillRect(x, y, 2 + Math.random() * 5, 1 + Math.random() * 2);
  }
  // Hairline joints
  ctx.strokeStyle = isNight ? 'rgba(0,0,0,0.45)' : 'rgba(90,82,68,0.18)';
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, 512, 512);
  ctx.beginPath();
  ctx.moveTo(256, 0);
  ctx.lineTo(256, 512);
  ctx.moveTo(0, 256);
  ctx.lineTo(512, 256);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 12);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makePlacardTexture(rug: RugItem, locale: Locale, isNight: boolean): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 240;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = isNight ? '#1b1815' : '#faf7f1';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = isNight ? '#c9a86a' : 'rgba(26,24,21,0.22)';
  ctx.lineWidth = 3;
  ctx.strokeRect(6, 6, c.width - 12, c.height - 12);

  ctx.fillStyle = isNight ? '#c9a86a' : '#8e6d32';
  ctx.font = '500 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`#${rug.sku}  ·  ${rug.region[locale].split('·')[0].trim().toUpperCase()}`, 34, 54);

  ctx.fillStyle = isNight ? '#f2ece1' : '#1a1815';
  ctx.font = '500 36px "Cormorant Garamond", Georgia, serif';
  const title = rug.title[locale];
  const short = title.length > 26 ? `${title.slice(0, 25)}…` : title;
  ctx.fillText(short, 34, 112);

  ctx.fillStyle = isNight ? '#a89f92' : '#5f594f';
  ctx.font = '400 21px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(rug.era[locale], 34, 158);
  ctx.fillText(rug.sizeLabel, 34, 194);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeWallBannerTexture(text: string, isNight: boolean): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, c.width, c.height);
  ctx.fillStyle = isNight ? '#c9a86a' : '#6c5326';
  ctx.textAlign = 'center';
  ctx.font = '500 58px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('ENJOY ISTANBUL', 512, 108);
  ctx.fillStyle = isNight ? '#bfb6a8' : '#4d463c';
  ctx.font = '400 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(text.toUpperCase(), 512, 168);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function getStandPoint(rug: RugItem) {
  const isLeft = rug.gallerySlot.wall === 'left';
  const x = isLeft ? -2.65 : 2.65;
  const z = rug.gallerySlot.z;
  const targetYaw = isLeft ? Math.PI / 2 : -Math.PI / 2;
  return { x, z, yaw: targetYaw };
}

export function Gallery3D({
  rugs,
  locale,
  tourMode,
  focusRugId,
  paused,
  onFocusHandled,
  onInspectRug,
}: Props) {
  const t = tLocale(locale);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const [mode2D, setMode2D] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);
  const [nearRugId, setNearRugId] = useState<string | null>(null);
  const [isTouch, setIsTouch] = useState(false);

  const controlsRef = useRef({
    x: 0,
    z: 12.6,
    yaw: 0, // 0 faces -Z down the gallery corridor
    pitch: 0.0,
    keys: new Set<string>(),
    touchWalk: 0,
    dragging: false,
    dragDist: 0,
    lastX: 0,
    lastY: 0,
    glide: null as null | {
      sx: number;
      sz: number;
      syaw: number;
      spitch: number;
      tx: number;
      tz: number;
      tyaw: number;
      tpitch: number;
      t: number;
      dur: number;
    },
    paused: false,
    skippedByCV: false,
    locale: 'tr' as Locale,
    tourMode: 'day' as TourMode,
    nearRugId: null as string | null,
    onInspectRug,
  });

  controlsRef.current.paused = paused;
  controlsRef.current.locale = locale;
  controlsRef.current.tourMode = tourMode;
  controlsRef.current.onInspectRug = onInspectRug;

  const glideToRugRef = useRef<(rug: RugItem) => void>(() => {});
  const resetViewRef = useRef<() => void>(() => {});
  const refreshThemeTexturesRef = useRef<() => void>(() => {});
  const sceneReadyRef = useRef(false);
  const pendingFocusRef = useRef<string | null>(focusRugId);
  const onFocusHandledRef = useRef(onFocusHandled);
  pendingFocusRef.current = focusRugId;
  onFocusHandledRef.current = onFocusHandled;

  useEffect(() => {
    setIsTouch(window.matchMedia('(pointer: coarse)').matches);
  }, []);

  // Glide camera when navigating from Blog or Collection (waits for scene ready)
  useEffect(() => {
    if (!focusRugId) return;
    const rug = rugs.find((r) => r.id === focusRugId);
    if (!rug) {
      onFocusHandled();
      return;
    }
    if (mode2D || webglFailed) {
      onInspectRug(rug.id);
      onFocusHandled();
      return;
    }
    if (sceneReadyRef.current) {
      glideToRugRef.current(rug);
      onFocusHandled();
    }
  }, [focusRugId, rugs, mode2D, webglFailed, onFocusHandled, onInspectRug]);

  // Refresh placard & architectural wall/floor textures when locale or tour changes
  useEffect(() => {
    refreshThemeTexturesRef.current();
  }, [locale, tourMode]);

  useEffect(() => {
    if (mode2D || webglFailed) return;
    const host = canvasHostRef.current;
    const stageEl = stageRef.current;
    if (!host || !stageEl) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'default' });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const fog = new THREE.FogExp2(0xf2ede2, 0.018);
    scene.fog = fog;
    scene.background = new THREE.Color(0xf2ede2);

    const camera = new THREE.PerspectiveCamera(54, 1, 0.1, 80);
    camera.rotation.order = 'YXZ';

    // Lighting rig (smoothly lerped between Day Tour and Night Tour)
    const hemi = new THREE.HemisphereLight(0xfffcf5, 0xcabfa8, 1.45);
    scene.add(hemi);

    const skylight1 = new THREE.DirectionalLight(0xfffaf0, 1.15);
    skylight1.position.set(1.5, 9, 4);
    scene.add(skylight1);

    const fillBack = new THREE.DirectionalLight(0xeae1d0, 0.45);
    fillBack.position.set(-2, 4, -12);
    scene.add(fillBack);

    // Architectural Materials
    let wallTexDay = makeStoneWallTexture(false);
    let wallTexNight = makeStoneWallTexture(true);
    let floorTexDay = makeFloorTexture(false);
    let floorTexNight = makeFloorTexture(true);

    const wallMat = new THREE.MeshStandardMaterial({
      map: controlsRef.current.tourMode === 'night' ? wallTexNight : wallTexDay,
      roughness: 0.92,
      metalness: 0.02,
    });
    const floorMat = new THREE.MeshStandardMaterial({
      map: controlsRef.current.tourMode === 'night' ? floorTexNight : floorTexDay,
      roughness: 0.68,
      metalness: 0.05,
    });
    const ceilingMat = new THREE.MeshStandardMaterial({
      color: 0xf6f3ec,
      roughness: 0.95,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xc8a464,
      metalness: 0.88,
      roughness: 0.25,
    });
    const baseboardMat = new THREE.MeshStandardMaterial({
      color: 0xc2b8a5,
      roughness: 0.72,
    });
    const skylightStripMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    const hallW = HALL_HALF_W * 2;
    const hallL = HALL_HALF_L * 2;
    const hallH = 5.1;

    // Floor
    const floorGeo = new THREE.PlaneGeometry(hallW, hallL);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    // Ceiling
    const ceilGeo = new THREE.PlaneGeometry(hallW, hallL);
    ceilGeo.rotateX(Math.PI / 2);
    const ceilMesh = new THREE.Mesh(ceilGeo, ceilingMat);
    ceilMesh.position.y = hallH;
    scene.add(ceilMesh);

    // Linear recessed skylight strip down center
    const stripGeo = new THREE.PlaneGeometry(1.9, hallL - 3.5);
    stripGeo.rotateX(Math.PI / 2);
    const stripMesh = new THREE.Mesh(stripGeo, skylightStripMat);
    stripMesh.position.set(0, hallH - 0.02, 0);
    scene.add(stripMesh);

    // Walls
    const sideWallGeo = new THREE.PlaneGeometry(hallL, hallH);
    const leftWall = new THREE.Mesh(sideWallGeo, wallMat);
    leftWall.rotation.y = Math.PI / 2;
    leftWall.position.set(-HALL_HALF_W, hallH / 2, 0);
    scene.add(leftWall);

    const rightWall = new THREE.Mesh(sideWallGeo, wallMat);
    rightWall.rotation.y = -Math.PI / 2;
    rightWall.position.set(HALL_HALF_W, hallH / 2, 0);
    scene.add(rightWall);

    const endWallGeo = new THREE.PlaneGeometry(hallW, hallH);
    const farWall = new THREE.Mesh(endWallGeo, wallMat);
    farWall.position.set(0, hallH / 2, -HALL_HALF_L);
    scene.add(farWall);

    const backWall = new THREE.Mesh(endWallGeo, wallMat);
    backWall.rotation.y = Math.PI;
    backWall.position.set(0, hallH / 2, HALL_HALF_L);
    scene.add(backWall);

    // Minimalist Baseboards
    const bbSideGeo = new THREE.BoxGeometry(0.08, 0.16, hallL);
    const bbLeft = new THREE.Mesh(bbSideGeo, baseboardMat);
    bbLeft.position.set(-HALL_HALF_W + 0.04, 0.08, 0);
    scene.add(bbLeft);
    const bbRight = new THREE.Mesh(bbSideGeo, baseboardMat);
    bbRight.position.set(HALL_HALF_W - 0.04, 0.08, 0);
    scene.add(bbRight);

    // Far End Wall Museum Title Plaque
    let bannerTex = makeWallBannerTexture(
      tLocale(controlsRef.current.locale).brandSub,
      controlsRef.current.tourMode === 'night'
    );
    const bannerMat = new THREE.MeshBasicMaterial({ map: bannerTex, transparent: true });
    const bannerMesh = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 1.2), bannerMat);
    bannerMesh.position.set(0, 2.55, -HALL_HALF_L + 0.06);
    scene.add(bannerMesh);

    // Subtle brass accent line under title
    const lineMesh = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.018, 0.02), brassMat);
    lineMesh.position.set(0, 1.9, -HALL_HALF_L + 0.06);
    scene.add(lineMesh);

    // Center sculptural travertine museum bench
    const benchMat = new THREE.MeshStandardMaterial({
      color: 0xe6dfd2,
      roughness: 0.78,
    });
    const benchTop = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.16, 4.2), benchMat);
    benchTop.position.set(0, 0.44, -0.2);
    scene.add(benchTop);
    const legGeo = new THREE.BoxGeometry(0.95, 0.36, 0.24);
    const leg1 = new THREE.Mesh(legGeo, benchMat);
    leg1.position.set(0, 0.18, -1.75);
    scene.add(leg1);
    const leg2 = new THREE.Mesh(legGeo, benchMat);
    leg2.position.set(0, 0.18, 1.35);
    scene.add(leg2);

    // Hanging Rug Assemblies
    const rugHitMeshes: THREE.Mesh[] = [];
    const rugSpots: THREE.SpotLight[] = [];
    const placardEntries: Array<{ rug: RugItem; mat: THREE.MeshBasicMaterial; tex: THREE.CanvasTexture }> = [];
    const disposables: Array<{ dispose: () => void }> = [
      floorGeo,
      ceilGeo,
      stripGeo,
      sideWallGeo,
      endWallGeo,
      bbSideGeo,
      legGeo,
      wallMat,
      floorMat,
      ceilingMat,
      brassMat,
      baseboardMat,
      skylightStripMat,
      benchMat,
      bannerMat,
    ];

    const texLoader = new THREE.TextureLoader();

    rugs.forEach((rug) => {
      const isLeft = rug.gallerySlot.wall === 'left';
      const wallX = isLeft ? -HALL_HALF_W : HALL_HALF_W;
      const inward = isLeft ? 1 : -1;
      const z = rug.gallerySlot.z;

      const aspect = rug.widthCm / rug.heightCm;
      const isLarge = rug.heightCm >= 260;
      const rugH = isLarge ? 2.85 : 2.38;
      const rugW = Math.min(2.6, Math.max(1.25, rugH * aspect));
      const centerY = 2.02;

      const rugGroup = new THREE.Group();
      rugGroup.position.set(wallX + inward * 0.11, centerY, z);
      rugGroup.rotation.y = isLeft ? Math.PI / 2 : -Math.PI / 2;
      scene.add(rugGroup);

      // Soft cast wall shadow plane behind rug
      const shadowGeo = new THREE.PlaneGeometry(rugW + 0.12, rugH + 0.12);
      const shadowMat = new THREE.MeshBasicMaterial({
        color: 0x000000,
        transparent: true,
        opacity: 0.22,
      });
      const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
      shadowPlane.position.set(0.03, -0.04, -0.075);
      rugGroup.add(shadowPlane);
      disposables.push(shadowGeo, shadowMat);

      // Subtle sculpted hanging rug mesh
      const rugGeo = new THREE.PlaneGeometry(rugW, rugH, 18, 24);
      const rp = rugGeo.attributes.position;
      for (let i = 0; i < rp.count; i++) {
        const px = rp.getX(i);
        const py = rp.getY(i);
        const normY = (py + rugH / 2) / rugH;
        rp.setZ(i, Math.sin(px * 2.8) * 0.014 * (1 - normY) + Math.sin(normY * Math.PI) * 0.01);
      }
      rugGeo.computeVertexNormals();

      const rugMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.88,
        metalness: 0.02,
      });
      const rugMesh = new THREE.Mesh(rugGeo, rugMat);
      rugMesh.userData = { rugId: rug.id };
      rugGroup.add(rugMesh);
      rugHitMeshes.push(rugMesh);
      disposables.push(rugGeo, rugMat);

      const loadedTex = texLoader.load(rug.image, (tx) => {
        tx.colorSpace = THREE.SRGBColorSpace;
        tx.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
        rugMat.map = tx;
        rugMat.needsUpdate = true;
      });
      disposables.push(loadedTex);

      // Brushed brass hanging rod & wall brackets
      const rodGeo = new THREE.CylinderGeometry(0.024, 0.024, rugW + 0.34, 18);
      rodGeo.rotateZ(Math.PI / 2);
      const rod = new THREE.Mesh(rodGeo, brassMat);
      rod.position.set(0, rugH / 2 + 0.045, 0.0);
      rugGroup.add(rod);
      disposables.push(rodGeo);

      const capGeo = new THREE.SphereGeometry(0.036, 12, 12);
      const capL = new THREE.Mesh(capGeo, brassMat);
      capL.position.set(-(rugW / 2 + 0.17), rugH / 2 + 0.045, 0);
      const capR = new THREE.Mesh(capGeo, brassMat);
      capR.position.set(rugW / 2 + 0.17, rugH / 2 + 0.045, 0);
      rugGroup.add(capL, capR);
      disposables.push(capGeo);

      const bracketGeo = new THREE.BoxGeometry(0.03, 0.04, 0.14);
      const bL = new THREE.Mesh(bracketGeo, brassMat);
      bL.position.set(-(rugW / 2 + 0.02), rugH / 2 + 0.045, -0.05);
      const bR = new THREE.Mesh(bracketGeo, brassMat);
      bR.position.set(rugW / 2 + 0.02, rugH / 2 + 0.045, -0.05);
      rugGroup.add(bL, bR);
      disposables.push(bracketGeo);

      // Museum Wall Placard beside rug (towards entrance side for easy reading)
      const placardTex = makePlacardTexture(
        rug,
        controlsRef.current.locale,
        controlsRef.current.tourMode === 'night'
      );
      const placardMat = new THREE.MeshBasicMaterial({ map: placardTex });
      const placardGeo = new THREE.PlaneGeometry(0.76, 0.36);
      const placardMesh = new THREE.Mesh(placardGeo, placardMat);
      placardMesh.userData = { rugId: rug.id };
      placardMesh.position.set(isLeft ? -(rugW / 2 + 0.56) : rugW / 2 + 0.56, -0.52, -0.08);
      rugGroup.add(placardMesh);
      rugHitMeshes.push(placardMesh);
      placardEntries.push({ rug, mat: placardMat, tex: placardTex });
      disposables.push(placardGeo, placardMat);

      // Individual gallery pin-spotlight aimed directly at this rug
      const spot = new THREE.SpotLight(0xffe5bd, 0.5, 9.5, Math.PI / 5.2, 0.62, 1.3);
      spot.position.set(wallX + inward * 1.95, 4.78, z);
      spot.target.position.set(wallX + inward * 0.12, centerY, z);
      scene.add(spot);
      scene.add(spot.target);
      rugSpots.push(spot);
    });

    // Expose live refresh for locale & Day/Night texture switching
    refreshThemeTexturesRef.current = () => {
      const isNight = controlsRef.current.tourMode === 'night';
      wallMat.map = isNight ? wallTexNight : wallTexDay;
      wallMat.needsUpdate = true;
      floorMat.map = isNight ? floorTexNight : floorTexDay;
      floorMat.needsUpdate = true;

      bannerTex.dispose();
      bannerTex = makeWallBannerTexture(tLocale(controlsRef.current.locale).brandSub, isNight);
      bannerMat.map = bannerTex;
      bannerMat.needsUpdate = true;

      for (const entry of placardEntries) {
        entry.tex.dispose();
        entry.tex = makePlacardTexture(entry.rug, controlsRef.current.locale, isNight);
        entry.mat.map = entry.tex;
        entry.mat.needsUpdate = true;
      }
    };

    const startGlide = (tx: number, tz: number, tyaw: number, tpitch = 0) => {
      const st = controlsRef.current;
      // Shortest angle interpolation
      let deltaYaw = ((tyaw - st.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      st.glide = {
        sx: st.x,
        sz: st.z,
        syaw: st.yaw,
        spitch: st.pitch,
        tx,
        tz,
        tyaw: st.yaw + deltaYaw,
        tpitch,
        t: 0,
        dur: 0.95,
      };
    };

    glideToRugRef.current = (rug: RugItem) => {
      const sp = getStandPoint(rug);
      startGlide(sp.x, sp.z, sp.yaw, 0.04);
    };
    resetViewRef.current = () => {
      startGlide(0, 12.6, 0, 0);
    };
    sceneReadyRef.current = true;
    if (pendingFocusRef.current) {
      const pendingRug = rugs.find((r) => r.id === pendingFocusRef.current);
      if (pendingRug) {
        glideToRugRef.current(pendingRug);
        onFocusHandledRef.current();
      }
    }

    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();

    function handleClickAt(clientX: number, clientY: number) {
      const rect = renderer.domElement.getBoundingClientRect();
      ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ndc, camera);

      const hits = raycaster.intersectObjects(rugHitMeshes, false);
      if (hits.length > 0) {
        const rugId = hits[0].object.userData?.rugId as string | undefined;
        const rug = rugs.find((r) => r.id === rugId);
        if (rug) {
          const sp = getStandPoint(rug);
          const dist = Math.hypot(controlsRef.current.x - sp.x, controlsRef.current.z - sp.z);
          if (dist < 1.9) {
            controlsRef.current.onInspectRug(rug.id);
          } else {
            glideToRugRef.current(rug);
          }
          return;
        }
      }

      const floorHits = raycaster.intersectObject(floorMesh, false);
      if (floorHits.length > 0) {
        const pt = floorHits[0].point;
        const tx = Math.max(-4.5, Math.min(4.5, pt.x));
        const tz = Math.max(-12.8, Math.min(13.2, pt.z));
        startGlide(tx, tz, controlsRef.current.yaw, 0);
      }
    }

    function resize() {
      const w = host!.clientWidth || window.innerWidth;
      const h = host!.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    }
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(host);

    const onDown = (e: PointerEvent) => {
      controlsRef.current.dragging = true;
      controlsRef.current.dragDist = 0;
      controlsRef.current.lastX = e.clientX;
      controlsRef.current.lastY = e.clientY;
    };
    const onMove = (e: PointerEvent) => {
      if (!controlsRef.current.dragging) return;
      const dx = e.clientX - controlsRef.current.lastX;
      const dy = e.clientY - controlsRef.current.lastY;
      controlsRef.current.lastX = e.clientX;
      controlsRef.current.lastY = e.clientY;
      controlsRef.current.dragDist += Math.hypot(dx, dy);
      if (controlsRef.current.dragDist > 4) {
        controlsRef.current.glide = null;
        controlsRef.current.yaw += dx * 0.0045;
        controlsRef.current.pitch = Math.max(
          -0.42,
          Math.min(0.45, controlsRef.current.pitch + dy * 0.0038)
        );
      }
    };
    const onUp = (e: PointerEvent) => {
      const wasClick = controlsRef.current.dragging && controlsRef.current.dragDist < 8;
      controlsRef.current.dragging = false;
      if (wasClick) handleClickAt(e.clientX, e.clientY);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (controlsRef.current.paused) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        controlsRef.current.keys.add(k);
        controlsRef.current.glide = null;
      } else if ((k === 'e' || k === 'enter') && controlsRef.current.nearRugId) {
        controlsRef.current.onInspectRug(controlsRef.current.nearRugId);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      controlsRef.current.keys.delete(e.key.toLowerCase());
    };

    // Efficient Background Processing per Modern Web Guidance
    let rafId = 0;
    let running = false;
    let lastTs = performance.now();
    let nightBlend = controlsRef.current.tourMode === 'night' ? 1 : 0;

    const dayBg = new THREE.Color(0xf4efe6);
    const nightBg = new THREE.Color(0x0f0e0c);
    const dayCeil = new THREE.Color(0xfaf7f2);
    const nightCeil = new THREE.Color(0x161411);
    const dayStrip = new THREE.Color(0xffffff);
    const nightStrip = new THREE.Color(0x282522);
    const dayBench = new THREE.Color(0xe6dfd2);
    const nightBench = new THREE.Color(0x2a2621);
    const dayBB = new THREE.Color(0xc4baaa);
    const nightBB = new THREE.Color(0x0e0c0a);

    const frame = (ts: number) => {
      if (!running) return;
      rafId = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;

      const st = controlsRef.current;
      // Smooth lighting transition between Gündüz Turu & Gece Turu
      const targetNight = st.tourMode === 'night' ? 1 : 0;
      nightBlend += (targetNight - nightBlend) * Math.min(1, dt * 4.5);

      const curBg = dayBg.clone().lerp(nightBg, nightBlend);
      scene.background = curBg;
      fog.color.copy(curBg);
      fog.density = 0.015 + nightBlend * 0.012;
      ceilingMat.color.copy(dayCeil).lerp(nightCeil, nightBlend);
      skylightStripMat.color.copy(dayStrip).lerp(nightStrip, nightBlend);
      benchMat.color.copy(dayBench).lerp(nightBench, nightBlend);
      baseboardMat.color.copy(dayBB).lerp(nightBB, nightBlend);
      hemi.intensity = 1.48 - nightBlend * 1.05;
      skylight1.intensity = 1.18 - nightBlend * 0.96;
      fillBack.intensity = 0.45 - nightBlend * 0.3;
      const spotPower = 1.1 + nightBlend * 16.5;
      for (const s of rugSpots) {
        s.intensity = spotPower;
      }

      // Glide animation
      if (st.glide) {
        st.glide.t += dt;
        const p = Math.min(1, st.glide.t / st.glide.dur);
        const ease = 1 - Math.pow(1 - p, 3);
        st.x = st.glide.sx + (st.glide.tx - st.glide.sx) * ease;
        st.z = st.glide.sz + (st.glide.tz - st.glide.sz) * ease;
        st.yaw = st.glide.syaw + (st.glide.tyaw - st.glide.syaw) * ease;
        st.pitch = st.glide.spitch + (st.glide.tpitch - st.glide.spitch) * ease;
        if (p >= 1) st.glide = null;
      }

      // Keyboard / touch free walk
      const forward =
        (st.keys.has('w') || st.keys.has('arrowup') ? 1 : 0) -
        (st.keys.has('s') || st.keys.has('arrowdown') ? 1 : 0) +
        st.touchWalk;
      const strafe =
        (st.keys.has('d') || st.keys.has('arrowright') ? 1 : 0) -
        (st.keys.has('a') || st.keys.has('arrowleft') ? 1 : 0);

      if (forward !== 0 || strafe !== 0) {
        const speed = 4.6 * dt;
        const sinY = Math.sin(st.yaw);
        const cosY = Math.cos(st.yaw);
        let nx = st.x + (-sinY * forward + cosY * strafe) * speed;
        let nz = st.z + (-cosY * forward - sinY * strafe) * speed;
        // Clamp to gallery walls
        nx = Math.max(-4.5, Math.min(4.5, nx));
        nz = Math.max(-13.0, Math.min(13.4, nz));
        // Gentle bench avoidance
        if (Math.abs(nx) < 0.85 && nz > -2.5 && nz < 2.1) {
          if (Math.abs(st.x) >= 0.85) nx = st.x;
          else nz = st.z;
        }
        st.x = nx;
        st.z = nz;
      }

      camera.position.set(st.x, EYE_HEIGHT, st.z);
      camera.rotation.set(st.pitch, st.yaw, 0);

      // Detect nearest rug for contextual museum plaque prompt
      let closestId: string | null = null;
      let closestDist = 3.55;
      for (const rug of rugs) {
        const isLeft = rug.gallerySlot.wall === 'left';
        const rx = isLeft ? -HALL_HALF_W + 1.0 : HALL_HALF_W - 1.0;
        const d = Math.hypot(st.x - rx, st.z - rug.gallerySlot.z);
        if (d < closestDist) {
          closestDist = d;
          closestId = rug.id;
        }
      }
      if (closestId !== st.nearRugId) {
        st.nearRugId = closestId;
        setNearRugId(closestId);
      }

      renderer.render(scene, camera);
    };

    const syncRunning = () => {
      const shouldRun = !document.hidden && !controlsRef.current.skippedByCV;
      if (shouldRun && !running) {
        running = true;
        lastTs = performance.now();
        rafId = requestAnimationFrame(frame);
      } else if (!shouldRun && running) {
        running = false;
        cancelAnimationFrame(rafId);
      }
    };

    const onCV = (e: Event) => {
      const ev = e as Event & { skipped?: boolean };
      controlsRef.current.skippedByCV = Boolean(ev.skipped);
      syncRunning();
    };
    const onVisibility = () => syncRunning();

    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    document.addEventListener('visibilitychange', onVisibility);
    stageEl.addEventListener('contentvisibilityautostatechange', onCV);

    syncRunning();

    return () => {
      sceneReadyRef.current = false;
      running = false;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      dom.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      document.removeEventListener('visibilitychange', onVisibility);
      stageEl.removeEventListener('contentvisibilityautostatechange', onCV);

      wallTexDay.dispose();
      wallTexNight.dispose();
      floorTexDay.dispose();
      floorTexNight.dispose();
      bannerTex.dispose();
      placardEntries.forEach((p) => p.tex.dispose());
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (dom.parentNode === host) host.removeChild(dom);
    };
  }, [rugs, mode2D, webglFailed]);

  const nearRug = rugs.find((r) => r.id === nearRugId) ?? null;
  const knotted = rugs.filter((r) => r.wing === 'knotted');
  const kilims = rugs.filter((r) => r.wing === 'kilim');

  if (mode2D || webglFailed) {
    return (
      <section className="corridor-2d" aria-label={t.galleryWelcome}>
        <div className="corridor-banner">
          <div>
            <p className="gallery-eyebrow">{t.galleryWelcome}</p>
            <h1>Enjoy Istanbul</h1>
            {webglFailed && (
              <p className="gallery-hint" style={{ marginTop: '0.5rem' }}>{t.fallbackNote}</p>
            )}
          </div>
          {!webglFailed && (
            <button type="button" className="hud-ghost-btn" onClick={() => setMode2D(false)}>
              {t.switchTo3D}
            </button>
          )}
        </div>

        <h2 className="corridor-wing-title">{t.wingKnotted}</h2>
        <div className="corridor-wall-grid">
          {knotted.map((rug) => (
            <button
              key={rug.id}
              type="button"
              className="hanging-frame-card"
              onClick={() => onInspectRug(rug.id)}
            >
              <div className="brass-rod" aria-hidden="true" />
              <div className="hanging-rug-img-wrap">
                <img src={rug.image} alt={rug.title[locale]} />
              </div>
              <div className="museum-placard">
                <div className="museum-placard-meta">
                  <span>{rug.region[locale].split('·')[0].trim()}</span>
                  <span>#{rug.sku}</span>
                </div>
                <div className="museum-placard-title">{rug.title[locale]}</div>
              </div>
            </button>
          ))}
        </div>

        <h2 className="corridor-wing-title">{t.wingKilim}</h2>
        <div className="corridor-wall-grid">
          {kilims.map((rug) => (
            <button
              key={rug.id}
              type="button"
              className="hanging-frame-card"
              onClick={() => onInspectRug(rug.id)}
            >
              <div className="brass-rod" aria-hidden="true" />
              <div className="hanging-rug-img-wrap">
                <img src={rug.image} alt={rug.title[locale]} />
              </div>
              <div className="museum-placard">
                <div className="museum-placard-meta">
                  <span>{rug.region[locale].split('·')[0].trim()}</span>
                  <span>#{rug.sku}</span>
                </div>
                <div className="museum-placard-title">{rug.title[locale]}</div>
              </div>
            </button>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section ref={stageRef} className="gallery-stage" aria-label={t.galleryWelcome}>
      <div ref={canvasHostRef} className="gallery-canvas-wrap" />

      <div className="gallery-top-caption">
        <div className="gallery-caption-card">
          <p className="gallery-eyebrow">{t.galleryWelcome}</p>
          <p className="gallery-hint">{isTouch ? t.galleryHintTouch : t.galleryHint}</p>
        </div>
        <div className="gallery-quick-actions">
          <button type="button" className="hud-ghost-btn" onClick={() => resetViewRef.current()}>
            {t.resetView}
          </button>
          <button type="button" className="hud-ghost-btn" onClick={() => setMode2D(true)}>
            {t.switchTo2D}
          </button>
        </div>
      </div>

      {nearRug && !paused && (
        <div className="proximity-prompt" role="region" aria-label={nearRug.title[locale]}>
          <div className="proximity-meta">
            <span className="proximity-region">
              {nearRug.region[locale]} · #{nearRug.sku}
            </span>
            <span className="proximity-title">{nearRug.title[locale]}</span>
            <span className="proximity-sub">
              {nearRug.era[locale]} · {nearRug.sizeLabel}
            </span>
          </div>
          <button
            type="button"
            className="btn-primary-brass"
            onClick={() => onInspectRug(nearRug.id)}
          >
            {t.inspectCta}
          </button>
        </div>
      )}

      <div className="gallery-dock">
        <div className="dock-wing-list" role="navigation" aria-label="Gallery rugs">
          {knotted.map((rug, i) => (
            <button
              key={rug.id}
              type="button"
              className="dock-item"
              aria-current={nearRugId === rug.id ? 'true' : undefined}
              onClick={() => glideToRugRef.current(rug)}
            >
              <span className="dock-num">0{i + 1}</span>
              <span>{rug.title[locale].split(' ')[0]}</span>
            </button>
          ))}
          <span className="dock-divider" aria-hidden="true" />
          {kilims.map((rug, i) => (
            <button
              key={rug.id}
              type="button"
              className="dock-item"
              aria-current={nearRugId === rug.id ? 'true' : undefined}
              onClick={() => glideToRugRef.current(rug)}
            >
              <span className="dock-num">0{i + 5}</span>
              <span>
                {rug.id === 'reyhanli-090144'
                  ? locale === 'tr'
                    ? 'Reyhanlı'
                    : 'Reyhanlı'
                  : rug.title[locale].split(' ')[0]}
              </span>
            </button>
          ))}
        </div>

        <div className="mobile-walk-pad">
          <button
            type="button"
            className="hud-ghost-btn"
            aria-label={t.stepForward}
            onPointerDown={() => {
              controlsRef.current.glide = null;
              controlsRef.current.touchWalk = 1;
            }}
            onPointerUp={() => {
              controlsRef.current.touchWalk = 0;
            }}
            onPointerLeave={() => {
              controlsRef.current.touchWalk = 0;
            }}
          >
            ↑
          </button>
          <button
            type="button"
            className="hud-ghost-btn"
            aria-label={t.stepBack}
            onPointerDown={() => {
              controlsRef.current.glide = null;
              controlsRef.current.touchWalk = -1;
            }}
            onPointerUp={() => {
              controlsRef.current.touchWalk = 0;
            }}
            onPointerLeave={() => {
              controlsRef.current.touchWalk = 0;
            }}
          >
            ↓
          </button>
        </div>
      </div>
    </section>
  );
}
