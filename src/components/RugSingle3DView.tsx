import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { Locale, RugItem, TourMode } from '../types';
import { tLocale } from '../i18n';
import { createRugWeaveMaps } from '../three/textures';
import { loadGalleryEnvironmentHDR } from '../three/assetLoaders';

interface Props {
  rug: RugItem;
  locale: Locale;
  tourMode: TourMode;
}

export function RugSingle3DView({ rug, locale, tourMode }: Props) {
  const t = tLocale(locale);
  const hostRef = useRef<HTMLDivElement>(null);
  const [posture, setPosture] = useState<'hang' | 'flat'>('hang');
  const [lightAngle, setLightAngle] = useState(32);
  const [webglError, setWebglError] = useState(false);

  const stateRef = useRef({
    yaw: 0.22,
    pitch: 0.1,
    distance: 4.1,
    dragging: false,
    lastX: 0,
    lastY: 0,
    posture: 'hang' as 'hang' | 'flat',
    lightAngle: 32,
    tourMode: 'night' as TourMode,
  });

  stateRef.current.posture = posture;
  stateRef.current.lightAngle = lightAngle;
  stateRef.current.tourMode = tourMode;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'default' });
    } catch {
      setWebglError(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    host.appendChild(renderer.domElement);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 40);

    // Subtle Poly Haven museum HDRI reflections for realistic brushed brass & wool sheen
    let disposed = false;
    loadGalleryEnvironmentHDR(renderer, '/env/museum_of_ethnography_1k.hdr')
      .then((envTex) => {
        if (disposed) return;
        scene.environment = envTex;
        scene.environmentIntensity = 0.35;
      })
      .catch(() => {});

    // Zero AmbientLight — subtle cool fill + primary warm shadow-casting SpotLight
    const hemi = new THREE.HemisphereLight(0xdbe7f8, 0x3b3128, 0.28);
    scene.add(hemi);

    const keySpot = new THREE.SpotLight(0xffd9b0, 32, 18, 0.52, 0.8, 2);
    keySpot.position.set(2.2, 3.2, 3.6);
    keySpot.castShadow = true;
    keySpot.shadow.mapSize.set(2048, 2048);
    keySpot.shadow.bias = -0.0003;
    keySpot.shadow.normalBias = 0.025;
    keySpot.shadow.radius = 4;
    scene.add(keySpot);
    scene.add(keySpot.target);

    const rimLight = new THREE.DirectionalLight(0xc8d8ea, 0.32);
    rimLight.position.set(-2.8, 1.4, -2.5);
    scene.add(rimLight);

    const group = new THREE.Group();
    scene.add(group);

    // Real physical aspect ratio
    const ratio = rug.widthCm / rug.heightCm;
    const rugH = 2.45;
    const rugW = Math.min(2.6, Math.max(1.15, rugH * ratio));

    const geo = new THREE.PlaneGeometry(rugW, rugH, 28, 36);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const normY = (y + rugH / 2) / rugH;
      const hangWave = Math.sin(x * 3.1) * 0.015 * (1 - normY) + Math.sin(normY * Math.PI) * 0.011;
      pos.setZ(i, hangWave);
    }
    geo.computeVertexNormals();

    const mat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.9,
      metalness: 0.0,
      sheen: 0.52,
      sheenRoughness: 0.72,
      sheenColor: new THREE.Color('#f3e5cf'),
      side: THREE.DoubleSide,
    });
    const rugMesh = new THREE.Mesh(geo, mat);
    rugMesh.castShadow = true;
    rugMesh.receiveShadow = true;
    group.add(rugMesh);

    // Brushed brass hanging rod (metalness 1, roughness 0.32) with finials
    const rodGeo = new THREE.CylinderGeometry(0.024, 0.024, rugW + 0.28, 24);
    rodGeo.rotateZ(Math.PI / 2);
    const rodMat = new THREE.MeshStandardMaterial({
      color: 0xcca35c,
      metalness: 1.0,
      roughness: 0.32,
    });
    const rod = new THREE.Mesh(rodGeo, rodMat);
    rod.position.set(0, rugH / 2 + 0.035, 0.01);
    rod.castShadow = true;
    group.add(rod);

    const finialGeo = new THREE.SphereGeometry(0.038, 16, 14);
    const finL = new THREE.Mesh(finialGeo, rodMat);
    finL.position.set(-(rugW / 2 + 0.14), rugH / 2 + 0.035, 0.01);
    const finR = new THREE.Mesh(finialGeo, rodMat);
    finR.position.set(rugW / 2 + 0.14, rugH / 2 + 0.035, 0.01);
    group.add(finL, finR);

    // Real shadow-receiving gallery floor for Flat Lay posture
    const floorGeo = new THREE.PlaneGeometry(10, 10);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x26211c,
      roughness: 0.88,
      metalness: 0.0,
      transparent: true,
      opacity: 0.0,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.position.y = -0.14;
    floor.receiveShadow = true;
    scene.add(floor);

    let disposeWeave: (() => void) | null = null;
    const loader = new THREE.TextureLoader();
    const mapTex = loader.load(rug.image, (t) => {
      if (disposed) return;
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = maxAniso;
      mat.map = t;
      if (t.image instanceof HTMLImageElement) {
        const weave = createRugWeaveMaps(t.image, maxAniso, rug.category === 'kilim');
        disposeWeave = weave.dispose;
        mat.normalMap = weave.normalMap;
        mat.normalScale.set(rug.category === 'kilim' ? 0.85 : 1.25, rug.category === 'kilim' ? 0.85 : 1.25);
        mat.roughnessMap = weave.roughnessMap;
      }
      mat.needsUpdate = true;
    });

    function resize() {
      const w = host!.clientWidth || 640;
      const h = host!.clientHeight || 420;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    }
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(host);

    const onDown = (e: PointerEvent) => {
      stateRef.current.dragging = true;
      stateRef.current.lastX = e.clientX;
      stateRef.current.lastY = e.clientY;
    };
    const onMove = (e: PointerEvent) => {
      if (!stateRef.current.dragging) return;
      const dx = e.clientX - stateRef.current.lastX;
      const dy = e.clientY - stateRef.current.lastY;
      stateRef.current.lastX = e.clientX;
      stateRef.current.lastY = e.clientY;
      stateRef.current.yaw += dx * 0.008;
      stateRef.current.pitch = Math.max(-0.85, Math.min(1.15, stateRef.current.pitch + dy * 0.007));
    };
    const onUp = () => {
      stateRef.current.dragging = false;
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      stateRef.current.distance = Math.max(2.1, Math.min(6.2, stateRef.current.distance + e.deltaY * 0.003));
    };

    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    dom.addEventListener('wheel', onWheel, { passive: false });

    let rafId = 0;
    let curRotX = 0;
    let lastTs = performance.now();
    const animate = (ts = performance.now()) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;
      const st = stateRef.current;
      const isNight = st.tourMode === 'night';
      scene.background = new THREE.Color(isNight ? 0x120f0c : 0xece5d8);
      scene.environmentIntensity = isNight ? 0.28 : 0.42;
      hemi.intensity = isNight ? 0.22 : 0.42;
      keySpot.intensity = isNight ? 42 : 30;
      rimLight.intensity = isNight ? 0.28 : 0.4;

      const targetRotX = st.posture === 'flat' ? -Math.PI / 2 : 0;
      curRotX += (targetRotX - curRotX) * (1 - Math.exp(-dt * 9));
      group.rotation.x = curRotX;
      rod.visible = st.posture === 'hang';
      finL.visible = st.posture === 'hang';
      finR.visible = st.posture === 'hang';
      const flatProgress = Math.min(1, Math.abs(curRotX) / (Math.PI / 2));
      floorMat.opacity = flatProgress > 0.85 ? ((flatProgress - 0.85) / 0.15) * 0.92 : 0;
      floorMat.color.setHex(isNight ? 0x1a1511 : 0xdad2c4);

      const rad = (st.lightAngle * Math.PI) / 180;
      keySpot.position.set(Math.sin(rad) * 4.2, 2.8 + Math.cos(rad) * 1.1, Math.cos(rad) * 3.8);

      const dist = st.distance;
      camera.position.set(
        Math.sin(st.yaw) * Math.cos(st.pitch) * dist,
        Math.sin(st.pitch) * dist,
        Math.cos(st.yaw) * Math.cos(st.pitch) * dist
      );
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      dom.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      dom.removeEventListener('wheel', onWheel);
      geo.dispose();
      rodGeo.dispose();
      finialGeo.dispose();
      floorGeo.dispose();
      mat.dispose();
      rodMat.dispose();
      floorMat.dispose();
      mapTex.dispose();
      disposeWeave?.();
      renderer.dispose();
      if (dom.parentNode === host) host.removeChild(dom);
    };
  }, [rug]);

  if (webglError) {
    return (
      <div className="loupe-canvas-area">
        <img src={rug.image} alt={rug.title[locale]} className="loupe-rug-img" />
      </div>
    );
  }

  return (
    <>
      <div className="stage-toolbar">
        <div className="stage-chip-group">
          <button
            type="button"
            className="stage-chip"
            aria-pressed={posture === 'hang'}
            onClick={() => setPosture('hang')}
          >
            {t.postureHang}
          </button>
          <button
            type="button"
            className="stage-chip"
            aria-pressed={posture === 'flat'}
            onClick={() => setPosture('flat')}
          >
            {t.postureFlat}
          </button>
        </div>
        <span style={{ fontSize: '0.67rem', color: 'var(--ink-secondary)', letterSpacing: '0.06em' }}>
          {t.dragOrbit}
        </span>
      </div>

      <div ref={hostRef} className="single3d-stage" aria-label={rug.title[locale]} />

      <div className="stage-footer-controls">
        <label className="slider-control">
          <span>{t.lightAngle}</span>
          <input
            type="range"
            className="museum-range"
            min={-75}
            max={75}
            value={lightAngle}
            onChange={(e) => setLightAngle(Number(e.target.value))}
          />
          <span style={{ fontVariantNumeric: 'tabular-nums', width: '32px', textAlign: 'right' }}>
            {lightAngle}°
          </span>
        </label>
      </div>
    </>
  );
}
