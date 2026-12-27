import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { Locale, RoomItem, RugItem, TourMode } from '../types';
import { tLocale } from '../i18n';
import {
  buildRoomScene,
  getRugBayZ,
  getRugStandPoint,
  ROOM_HALF_L,
  ROOM_HALF_W,
  type BuiltRoom,
} from '../three/roomBuilder';

interface Props {
  rooms: RoomItem[];
  activeRoomId: string;
  onChangeRoom: (roomId: string) => void;
  rugs: RugItem[];
  locale: Locale;
  tourMode: TourMode;
  focusRugId: string | null;
  paused: boolean;
  onFocusHandled: () => void;
  onInspectRug: (rugId: string) => void;
}

const EYE_HEIGHT = 1.7;

export function Gallery3D({
  rooms,
  activeRoomId,
  onChangeRoom,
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
  const [nearPortalRoomId, setNearPortalRoomId] = useState<string | null>(null);
  const [isTouch, setIsTouch] = useState(false);
  const [transitionRoom, setTransitionRoom] = useState<RoomItem | null>(null);

  const activeRoom = rooms.find((r) => r.id === activeRoomId) ?? rooms[0];
  const roomRugs = rugs.filter((r) => r.roomId === activeRoom.id);

  const controlsRef = useRef({
    x: 0,
    z: 4.5,
    yaw: 0, // 0 faces -Z toward north archway
    pitch: 0.02,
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
    tourMode: 'night' as TourMode,
    nearRugId: null as string | null,
    nearPortalRoomId: null as string | null,
    onInspectRug,
    onEnterPortal: (_roomId: string) => {},
  });

  const transitionTimerRef = useRef<number | null>(null);

  const triggerRoomChange = useCallback(
    (targetRoomId: string) => {
      if (targetRoomId === activeRoomId) return;
      const target = rooms.find((r) => r.id === targetRoomId);
      if (!target) return;
      setNearRugId(null);
      setNearPortalRoomId(null);
      controlsRef.current.nearRugId = null;
      controlsRef.current.nearPortalRoomId = null;
      setTransitionRoom(target);
      if (transitionTimerRef.current) window.clearTimeout(transitionTimerRef.current);
      window.setTimeout(() => {
        onChangeRoom(targetRoomId);
      }, 220);
      transitionTimerRef.current = window.setTimeout(() => {
        setTransitionRoom(null);
      }, 620);
    },
    [activeRoomId, rooms, onChangeRoom]
  );

  useEffect(() => {
    return () => {
      if (transitionTimerRef.current) window.clearTimeout(transitionTimerRef.current);
    };
  }, []);

  controlsRef.current.paused = paused;
  controlsRef.current.locale = locale;
  controlsRef.current.tourMode = tourMode;
  controlsRef.current.onInspectRug = onInspectRug;
  controlsRef.current.onEnterPortal = triggerRoomChange;

  const glideToRugRef = useRef<(rug: RugItem) => void>(() => {});
  const resetViewRef = useRef<() => void>(() => {});
  const builtRoomRef = useRef<BuiltRoom | null>(null);
  const sceneReadyRef = useRef(false);
  const pendingFocusRef = useRef<string | null>(focusRugId);
  const onFocusHandledRef = useRef(onFocusHandled);
  pendingFocusRef.current = focusRugId;
  onFocusHandledRef.current = onFocusHandled;

  // Persistent renderer / scene / camera refs so WebGL context stays alive across room transitions
  const engineRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    fog: THREE.FogExp2;
    pmrem: THREE.PMREMGenerator;
    envRT: THREE.WebGLRenderTarget;
  } | null>(null);

  useEffect(() => {
    setIsTouch(window.matchMedia('(pointer: coarse)').matches);
  }, []);

  // Glide to focused rug inside its room (waits for scene ready)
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
    if (rug.roomId !== activeRoomId) {
      onChangeRoom(rug.roomId);
      return;
    }
    if (sceneReadyRef.current) {
      glideToRugRef.current(rug);
      onFocusHandled();
    }
  }, [focusRugId, rugs, activeRoomId, mode2D, webglFailed, onChangeRoom, onFocusHandled, onInspectRug]);

  // Refresh placard & portal sign textures when locale or tour mode changes
  useEffect(() => {
    builtRoomRef.current?.updateTheme(tourMode, locale);
  }, [locale, tourMode]);

  // Initialize persistent WebGL renderer & animation loop once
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
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const fog = new THREE.FogExp2(0x140f0c, 0.032);
    scene.fog = fog;
    scene.background = new THREE.Color(0x140f0c);

    // Subtle procedural IBL reflections for brass rods, chandeliers, copper tray, Iznik glazes & marble
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new RoomEnvironment();
    const envRT = pmrem.fromScene(envScene, 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.45;
    envScene.dispose();

    const camera = new THREE.PerspectiveCamera(56, 1, 0.1, 60);
    camera.rotation.order = 'YXZ';

    engineRef.current = { renderer, scene, camera, fog, pmrem, envRT };

    const startGlide = (tx: number, tz: number, tyaw: number, tpitch = 0.02) => {
      const st = controlsRef.current;
      const deltaYaw = ((tyaw - st.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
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
        dur: 0.9,
      };
    };

    glideToRugRef.current = (rug: RugItem) => {
      const sp = getRugStandPoint(rug);
      startGlide(sp.x, sp.z, sp.yaw, 0.04);
    };
    resetViewRef.current = () => {
      startGlide(0, 4.5, 0, 0.02);
    };

    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();

    function handleClickAt(clientX: number, clientY: number) {
      const built = builtRoomRef.current;
      if (!built) return;
      const rect = renderer.domElement.getBoundingClientRect();
      ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ndc, camera);

      // Check portal archways first
      const portalHits = raycaster.intersectObjects(
        built.group.children.flatMap((ch) => [ch, ...ch.children]),
        false
      );
      for (const hit of portalHits) {
        const portalRoomId = hit.object.userData?.portalRoomId as string | undefined;
        if (portalRoomId) {
          controlsRef.current.onEnterPortal(portalRoomId);
          return;
        }
      }

      // Check hanging rugs & placards
      const rugHits = raycaster.intersectObjects(built.rugHitMeshes, false);
      if (rugHits.length > 0) {
        const rugId = rugHits[0].object.userData?.rugId as string | undefined;
        const rug = rugs.find((r) => r.id === rugId);
        if (rug) {
          const sp = getRugStandPoint(rug);
          const dist = Math.hypot(controlsRef.current.x - sp.x, controlsRef.current.z - sp.z);
          if (dist < 2.0) {
            controlsRef.current.onInspectRug(rug.id);
          } else {
            glideToRugRef.current(rug);
          }
          return;
        }
      }

      // Floor click-to-walk glide
      const floorHits = raycaster.intersectObject(built.floorMesh, false);
      if (floorHits.length > 0) {
        const pt = floorHits[0].point;
        const tx = Math.max(-(ROOM_HALF_W - 1.9), Math.min(ROOM_HALF_W - 1.9, pt.x));
        const tz = Math.max(-(ROOM_HALF_L - 1.6), Math.min(ROOM_HALF_L - 1.6, pt.z));
        startGlide(tx, tz, controlsRef.current.yaw, 0.02);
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
        controlsRef.current.yaw += dx * 0.0046;
        controlsRef.current.pitch = Math.max(
          -0.44,
          Math.min(0.48, controlsRef.current.pitch + dy * 0.0038)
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
      } else if (k === 'e' || k === 'enter') {
        if (controlsRef.current.nearRugId) {
          controlsRef.current.onInspectRug(controlsRef.current.nearRugId);
        } else if (controlsRef.current.nearPortalRoomId) {
          controlsRef.current.onEnterPortal(controlsRef.current.nearPortalRoomId);
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      controlsRef.current.keys.delete(e.key.toLowerCase());
    };

    // Modern Web Guidance background suspension
    let rafId = 0;
    let running = false;
    let lastTs = performance.now();
    let elapsed = 0;
    let nightBlend = controlsRef.current.tourMode === 'night' ? 1 : 0;

    const dayBg = new THREE.Color(0xefe6d6);
    const nightBg = new THREE.Color(0x130e0b);

    const frame = (ts: number) => {
      if (!running) return;
      rafId = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      elapsed += dt;

      const st = controlsRef.current;
      const targetNight = st.tourMode === 'night' ? 1 : 0;
      nightBlend += (targetNight - nightBlend) * Math.min(1, dt * 4.5);

      const curBg = dayBg.clone().lerp(nightBg, nightBlend);
      scene.background = curBg;
      fog.color.copy(curBg);
      fog.density = 0.018 + nightBlend * 0.022;
      scene.environmentIntensity = 0.65 - nightBlend * 0.34;
      renderer.toneMappingExposure = 1.12 - nightBlend * 0.1;

      const built = builtRoomRef.current;
      if (built) {
        built.updateAtmosphere(nightBlend, elapsed);
      }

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

      const forward =
        (st.keys.has('w') || st.keys.has('arrowup') ? 1 : 0) -
        (st.keys.has('s') || st.keys.has('arrowdown') ? 1 : 0) +
        st.touchWalk;
      const strafe =
        (st.keys.has('d') || st.keys.has('arrowright') ? 1 : 0) -
        (st.keys.has('a') || st.keys.has('arrowleft') ? 1 : 0);

      if (forward !== 0 || strafe !== 0) {
        const speed = 4.4 * dt;
        const sinY = Math.sin(st.yaw);
        const cosY = Math.cos(st.yaw);
        let nx = st.x + (-sinY * forward + cosY * strafe) * speed;
        let nz = st.z + (-cosY * forward - sinY * strafe) * speed;
        nx = Math.max(-(ROOM_HALF_W - 1.75), Math.min(ROOM_HALF_W - 1.75, nx));
        nz = Math.max(-(ROOM_HALF_L - 1.35), Math.min(ROOM_HALF_L - 1.35, nz));
        // Gentle central sedir / podium avoidance
        if (Math.abs(nx) < 1.15 && nz > -2.1 && nz < 2.1) {
          if (Math.abs(st.x) >= 1.15) nx = st.x;
          else nz = st.z;
        }
        st.x = nx;
        st.z = nz;
      }

      camera.position.set(st.x, EYE_HEIGHT, st.z);
      camera.rotation.set(st.pitch, st.yaw, 0);

      // Detect nearest rug or portal archway inside current room
      if (built) {
        let closestRugId: string | null = null;
        let closestDist = 3.6;
        for (const placard of built.placardEntries) {
          const rug = placard.rug;
          const isLeft = rug.roomSlot.wall === 'left';
          const rx = isLeft ? -ROOM_HALF_W + 1.1 : ROOM_HALF_W - 1.1;
          const rz = getRugBayZ(rug);
          const d = Math.hypot(st.x - rx, st.z - rz);
          if (d < closestDist) {
            closestDist = d;
            closestRugId = rug.id;
          }
        }
        if (closestRugId !== st.nearRugId) {
          st.nearRugId = closestRugId;
          setNearRugId(closestRugId);
        }

        let closestPortalId: string | null = null;
        if (!closestRugId) {
          for (const pe of built.portalEntries) {
            const d = Math.hypot(st.x - pe.position.x, st.z - pe.position.z);
            if (d < 2.05) {
              closestPortalId = pe.targetRoomId;
              break;
            }
          }
        }
        if (closestPortalId !== st.nearPortalRoomId) {
          st.nearPortalRoomId = closestPortalId;
          setNearPortalRoomId(closestPortalId);
        }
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

      if (builtRoomRef.current) {
        scene.remove(builtRoomRef.current.group);
        builtRoomRef.current.dispose();
        builtRoomRef.current = null;
      }
      envRT.dispose();
      pmrem.dispose();
      renderer.dispose();
      engineRef.current = null;
      if (dom.parentNode === host) host.removeChild(dom);
    };
    // Rebuild renderer only when toggling 2D/3D fallback
  }, [rugs, mode2D, webglFailed]);

  // Swap architectural 3D room cleanly inside the persistent renderer
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine || mode2D || webglFailed) return;

    const prevRoomObj = rooms.find((r) => r.id === activeRoom.prevRoomId) ?? rooms[0];
    const nextRoomObj = rooms.find((r) => r.id === activeRoom.nextRoomId) ?? rooms[0];

    if (builtRoomRef.current) {
      engine.scene.remove(builtRoomRef.current.group);
      builtRoomRef.current.dispose();
      builtRoomRef.current = null;
    }

    const built = buildRoomScene({
      room: activeRoom,
      roomRugs,
      prevRoom: prevRoomObj,
      nextRoom: nextRoomObj,
      locale: controlsRef.current.locale,
      tourMode: controlsRef.current.tourMode,
      maxAnisotropy: engine.renderer.capabilities.getMaxAnisotropy(),
    });
    engine.scene.add(built.group);
    builtRoomRef.current = built;

    // Reset spawn smoothly to room threshold overlooking rugs & central artifact
    controlsRef.current.x = 0;
    controlsRef.current.z = 4.5;
    controlsRef.current.yaw = 0;
    controlsRef.current.pitch = 0.02;
    controlsRef.current.glide = null;

    sceneReadyRef.current = true;
    const pendingId = pendingFocusRef.current;
    if (pendingId) {
      const targetRug = roomRugs.find((r) => r.id === pendingId);
      if (targetRug) {
        glideToRugRef.current(targetRug);
        onFocusHandledRef.current();
      }
    }
  }, [activeRoomId, rooms, rugs, mode2D, webglFailed]);

  const nearRug = roomRugs.find((r) => r.id === nearRugId) ?? null;
  const nearPortalRoom = rooms.find((r) => r.id === nearPortalRoomId) ?? null;

  if (mode2D || webglFailed) {
    return (
      <section className="corridor-2d" aria-label={t.roomsTitle}>
        <div className="corridor-banner">
          <div>
            <p className="gallery-eyebrow">{t.roomsEyebrow}</p>
            <h1>Enjoy Istanbul</h1>
            {webglFailed && (
              <p className="gallery-hint" style={{ marginTop: '0.5rem' }}>
                {t.fallbackNote}
              </p>
            )}
          </div>
          {!webglFailed && (
            <button type="button" className="hud-ghost-btn" onClick={() => setMode2D(false)}>
              {t.switchTo3D}
            </button>
          )}
        </div>

        {rooms.map((room) => {
          const rList = rugs.filter((r) => r.roomId === room.id);
          return (
            <div key={room.id} className="corridor-room-block">
              <div className="corridor-wing-header">
                <h2 className="corridor-wing-title">
                  {room.code[locale]} · {room.title[locale]}
                </h2>
                <p className="corridor-wing-sub">{room.subtitle[locale]}</p>
              </div>
              <div className="corridor-wall-grid">
                {rList.map((rug) => (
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
            </div>
          );
        })}
      </section>
    );
  }

  return (
    <section ref={stageRef} className="gallery-stage" aria-label={activeRoom.title[locale]}>
      <div ref={canvasHostRef} className="gallery-canvas-wrap" />

      {/* Architectural Room Transition Curtain */}
      <div
        className={`room-transition-veil ${transitionRoom ? 'is-active' : ''}`}
        aria-hidden={!transitionRoom}
      >
        {transitionRoom && (
          <div className="room-transition-copy">
            <span className="room-transition-eyebrow">
              {t.transitionEntering} · {transitionRoom.code[locale]}
            </span>
            <span className="room-transition-title">{transitionRoom.title[locale]}</span>
          </div>
        )}
      </div>

      <div className="gallery-top-caption">
        <div className="gallery-caption-card">
          <p className="gallery-eyebrow">
            {activeRoom.code[locale]} · {activeRoom.title[locale]}
          </p>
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

      {!nearRug && nearPortalRoom && !paused && (
        <div
          className="proximity-prompt portal-prompt"
          role="region"
          aria-label={nearPortalRoom.title[locale]}
        >
          <div className="proximity-meta">
            <span className="proximity-region">
              {t.portalHint} · {nearPortalRoom.code[locale]}
            </span>
            <span className="proximity-title">{nearPortalRoom.title[locale]}</span>
          </div>
          <button
            type="button"
            className="btn-primary-brass"
            onClick={() => triggerRoomChange(nearPortalRoom.id)}
          >
            {t.enterPortalCta(nearPortalRoom.code[locale])} →
          </button>
        </div>
      )}

      <div className="gallery-dock">
        <div className="dock-wing-list" role="navigation" aria-label="Rooms and rugs">
          {rooms.map((rm) => (
            <button
              key={rm.id}
              type="button"
              className="dock-room-btn"
              aria-current={rm.id === activeRoom.id ? 'true' : undefined}
              onClick={() => triggerRoomChange(rm.id)}
            >
              {rm.code[locale]}
            </button>
          ))}
          <span className="dock-divider" aria-hidden="true" />
          {roomRugs.map((rug, i) => (
            <button
              key={rug.id}
              type="button"
              className="dock-item"
              aria-current={nearRugId === rug.id ? 'true' : undefined}
              onClick={() => glideToRugRef.current(rug)}
            >
              <span className="dock-num">0{i + 1}</span>
              <span>
                {rug.id === 'reyhanli-090144'
                  ? 'Reyhanlı'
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
