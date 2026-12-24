import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { Locale, RugItem, TourMode } from '../types';
import { tLocale } from '../i18n';

interface Props {
  rug: RugItem;
  locale: Locale;
  tourMode: TourMode;
}

function createWoolBumpTexture(img: HTMLImageElement): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.drawImage(img, 0, 0, c.width, c.height);
    const id = ctx.getImageData(0, 0, c.width, c.height);
    const d = id.data;
    for (let i = 0; i < d.length; i += 4) {
      const lum = d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114;
      const grain = ((i / 4) % 3 === 0 ? 18 : -10);
      const v = Math.max(0, Math.min(255, lum * 0.65 + 72 + grain));
      d[i] = v;
      d[i + 1] = v;
      d[i + 2] = v;
    }
    ctx.putImageData(id, 0, 0);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

export function RugSingle3DView({ rug, locale, tourMode }: Props) {
  const t = tLocale(locale);
  const hostRef = useRef<HTMLDivElement>(null);
  const [posture, setPosture] = useState<'hang' | 'flat'>('hang');
  const [lightAngle, setLightAngle] = useState(38);
  const [webglError, setWebglError] = useState(false);

  const stateRef = useRef({
    yaw: 0.22,
    pitch: 0.08,
    distance: 4.1,
    dragging: false,
    lastX: 0,
    lastY: 0,
    posture: 'hang' as 'hang' | 'flat',
    lightAngle: 38,
    tourMode: 'day' as TourMode,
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
    renderer.toneMappingExposure = 1.08;
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 40);

    const ambLight = new THREE.HemisphereLight(0xfef9f0, 0x7b7163, 1.3);
    scene.add(ambLight);

    const keyLight = new THREE.DirectionalLight(0xfff1d8, 2.2);
    keyLight.position.set(2.5, 2.4, 3.2);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xc8d8ea, 0.6);
    rimLight.position.set(-2.8, 1.2, -2.5);
    scene.add(rimLight);

    const group = new THREE.Group();
    scene.add(group);

    // Real aspect ratio
    const ratio = rug.widthCm / rug.heightCm;
    const rugH = 2.45;
    const rugW = Math.min(2.6, Math.max(1.15, rugH * ratio));

    const segX = 28;
    const segY = 36;
    const geo = new THREE.PlaneGeometry(rugW, rugH, segX, segY);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const normY = (y + rugH / 2) / rugH;
      const hangWave = Math.sin(x * 3.1) * 0.016 * (1 - normY) + Math.sin(normY * Math.PI) * 0.012;
      pos.setZ(i, hangWave);
    }
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.9,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });
    const rugMesh = new THREE.Mesh(geo, mat);
    group.add(rugMesh);

    // Subtle backing plane thickness feel + brass hanging rod
    const rodGeo = new THREE.CylinderGeometry(0.024, 0.024, rugW + 0.24, 24);
    rodGeo.rotateZ(Math.PI / 2);
    const rodMat = new THREE.MeshStandardMaterial({
      color: 0xc5a264,
      metalness: 0.85,
      roughness: 0.28,
    });
    const rod = new THREE.Mesh(rodGeo, rodMat);
    rod.position.set(0, rugH / 2 + 0.03, 0.01);
    group.add(rod);

    // Subtle shadow disc underneath for flat posture
    const floorGeo = new THREE.PlaneGeometry(8, 8);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0xe6dfd2,
      roughness: 0.95,
      transparent: true,
      opacity: 0.0,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.position.y = -0.06;
    scene.add(floor);

    let disposed = false;
    let bumpTex: THREE.CanvasTexture | null = null;
    const loader = new THREE.TextureLoader();
    const mapTex = loader.load(rug.image, (t) => {
      if (disposed) return;
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      mat.map = t;
      if (t.image instanceof HTMLImageElement) {
        bumpTex = createWoolBumpTexture(t.image);
        mat.bumpMap = bumpTex;
        mat.bumpScale = rug.category === 'kilim' ? 0.015 : 0.028;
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
      stateRef.current.pitch = Math.max(-0.9, Math.min(1.15, stateRef.current.pitch + dy * 0.007));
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
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const st = stateRef.current;
      const isNight = st.tourMode === 'night';
      scene.background = new THREE.Color(isNight ? 0x13110f : 0xeee8dc);
      ambLight.intensity = isNight ? 0.58 : 1.35;
      keyLight.intensity = isNight ? 2.8 : 1.95;
      keyLight.color.setHex(isNight ? 0xffdfb3 : 0xfff8ed);
      rimLight.intensity = isNight ? 0.5 : 0.65;

      const targetRotX = st.posture === 'flat' ? -Math.PI / 2 : 0;
      curRotX += (targetRotX - curRotX) * 0.1;
      group.rotation.x = curRotX;
      rod.visible = st.posture === 'hang';
      floorMat.opacity = st.posture === 'flat' ? 0.55 : 0;
      floorMat.color.setHex(isNight ? 0x1e1b17 : 0xded6c7);

      const rad = (st.lightAngle * Math.PI) / 180;
      keyLight.position.set(Math.sin(rad) * 4.2, 2.2 + Math.cos(rad) * 1.4, Math.cos(rad) * 3.8);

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
      floorGeo.dispose();
      mat.dispose();
      rodMat.dispose();
      floorMat.dispose();
      mapTex.dispose();
      bumpTex?.dispose();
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
