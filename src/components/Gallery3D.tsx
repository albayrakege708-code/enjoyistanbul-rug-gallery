import {
  Component,
  Suspense,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { useProgress } from '@react-three/drei';
import type { Locale, RoomItem, RugItem, TourMode } from '../types';
import { tLocale } from '../i18n';
import { GalleryScene, type GalleryCameraState } from '../three/GalleryScene';
import { getRugStandPoint } from '../three/roomConstants';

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

class CanvasErrorBoundary extends Component<
  { children: ReactNode; onError: () => void },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(err: unknown) {
    console.error('3D Canvas error:', err);
    this.props.onError();
  }
  render() {
    return this.state.hasError ? null : this.props.children;
  }
}

interface RoomLoadingOverlayProps {
  displayRoom: RoomItem | null;
  isRoomLoading: boolean;
  isFirstLoad: boolean;
  isTransition: boolean;
  locale: Locale;
  t: ReturnType<typeof tLocale>;
}

function RoomLoadingOverlay({
  displayRoom,
  isRoomLoading,
  isFirstLoad,
  isTransition,
  locale,
  t,
}: RoomLoadingOverlayProps) {
  const { active, progress } = useProgress();
  const progressId = useId();
  const [maxProgress, setMaxProgress] = useState(0);
  const [delayedShow, setDelayedShow] = useState(false);
  const roomKey = displayRoom?.id ?? null;

  useEffect(() => {
    setMaxProgress(0);
  }, [roomKey]);

  useEffect(() => {
    // Ignore stale progress=100 from prior loads when active is false
    if (!displayRoom || !isRoomLoading || !active) return;
    const clamped = Math.max(0, Math.min(100, Math.round(progress)));
    setMaxProgress((prev) => (clamped > prev ? clamped : prev));
  }, [displayRoom, isRoomLoading, active, progress]);

  useEffect(() => {
    if (!isRoomLoading) {
      setDelayedShow(false);
      return;
    }
    if (isFirstLoad || active) return;
    const timer = window.setTimeout(() => {
      setDelayedShow(true);
    }, 120);
    return () => window.clearTimeout(timer);
  }, [isRoomLoading, isFirstLoad, active]);

  const isVisible = Boolean(displayRoom);
  const showProgress =
    isVisible &&
    (isFirstLoad ? isRoomLoading || active : isRoomLoading && (active || delayedShow));
  const hasDeterminate = !isRoomLoading || active || maxProgress > 0;
  const displayPercent = !isRoomLoading ? 100 : maxProgress;
  const percentText = locale === 'tr' ? `%${displayPercent}` : `${displayPercent}%`;
  const eyebrowPrefix = isTransition ? t.transitionEntering : t.loadingRoom;

  return (
    <div
      className={`room-transition-veil ${isVisible ? 'is-active' : ''}`}
      aria-hidden={!isVisible}
    >
      {displayRoom && (
        <div className="room-transition-copy" role="status" aria-live="polite">
          <span id={progressId} className="room-transition-eyebrow">
            {eyebrowPrefix} · {displayRoom.code[locale]}
          </span>
          <span className="room-transition-title">{displayRoom.title[locale]}</span>
          {showProgress && (
            <div className="room-load-progress">
              <div className="room-load-meta">
                <span>{t.loadingAssets}</span>
                <span className="room-load-percent">{percentText}</span>
              </div>
              <progress
                className="room-load-bar"
                max={100}
                value={hasDeterminate ? displayPercent : undefined}
                aria-labelledby={progressId}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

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
  const canvasWrapRef = useRef<HTMLDivElement>(null);

  const [mode2D, setMode2D] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);
  const [nearRugId, setNearRugId] = useState<string | null>(null);
  const [nearPortalRoomId, setNearPortalRoomId] = useState<string | null>(null);
  const [isTouch, setIsTouch] = useState(false);
  const [transitionRoom, setTransitionRoom] = useState<RoomItem | null>(null);
  const [readyRoomId, setReadyRoomId] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [exposure, setExposure] = useState(1.0);
  const [isSoftwareGL, setIsSoftwareGL] = useState(false);
  const [highQuality, setHighQuality] = useState(() => {
    if (typeof window === 'undefined') return true;
    const coarse = window.matchMedia?.('(pointer: coarse)').matches;
    return !(coarse || window.innerWidth < 768);
  });

  const activeRoom = rooms.find((r) => r.id === activeRoomId) ?? rooms[0];
  const prevRoom = rooms.find((r) => r.id === activeRoom.prevRoomId) ?? rooms[0];
  const nextRoom = rooms.find((r) => r.id === activeRoom.nextRoomId) ?? rooms[0];
  const roomRugs = useMemo(
    () => rugs.filter((r) => r.roomId === activeRoom.id),
    [rugs, activeRoom.id]
  );

  const isRoomLoading = readyRoomId !== activeRoom.id;
  const displayRoom = transitionRoom ?? (isRoomLoading ? activeRoom : null);

  const controlsRef = useRef<GalleryCameraState>({
    x: 0,
    z: 4.5,
    yaw: 0,
    pitch: 0.02,
    keys: new Set<string>(),
    touchWalk: 0,
    glide: null,
    nearRugId: null,
    nearPortalRoomId: null,
  });

  const dragRef = useRef({ dragging: false, dragDist: 0, lastX: 0, lastY: 0 });
  const sceneReadyRef = useRef(false);
  const pendingFocusRef = useRef<string | null>(focusRugId);
  const onFocusHandledRef = useRef(onFocusHandled);
  const pausedRef = useRef(paused);
  const roomSwapTimerRef = useRef<number | null>(null);
  const transitionTimerRef = useRef<number | null>(null);
  const invalidateRef = useRef<(() => void) | null>(null);

  const registerInvalidate = useCallback((fn: () => void) => {
    invalidateRef.current = fn;
  }, []);

  pendingFocusRef.current = focusRugId;
  onFocusHandledRef.current = onFocusHandled;
  pausedRef.current = paused;

  useEffect(() => {
    setIsTouch(window.matchMedia('(pointer: coarse)').matches);
  }, []);

  useEffect(() => {
    return () => {
      if (roomSwapTimerRef.current) window.clearTimeout(roomSwapTimerRef.current);
      if (transitionTimerRef.current) window.clearTimeout(transitionTimerRef.current);
    };
  }, []);

  const glideToCoords = useCallback((tx: number, tz: number, tyaw: number, tpitch = 0.02) => {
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
      dur: 0.65,
    };
    invalidateRef.current?.();
  }, []);

  const glideToRug = useCallback(
    (rug: RugItem) => {
      const sp = getRugStandPoint(rug);
      glideToCoords(sp.x, sp.z, sp.yaw, 0.04);
    },
    [glideToCoords]
  );

  const resetView = useCallback(() => {
    glideToCoords(0, 4.5, 0, 0.02);
  }, [glideToCoords]);

  const triggerRoomChange = useCallback(
    (targetRoomId: string) => {
      if (targetRoomId === activeRoomId) return;
      const target = rooms.find((r) => r.id === targetRoomId);
      if (!target) return;
      setNearRugId(null);
      setNearPortalRoomId(null);
      controlsRef.current.nearRugId = null;
      controlsRef.current.nearPortalRoomId = null;
      sceneReadyRef.current = false;
      setTransitionRoom(target);
      if (roomSwapTimerRef.current) window.clearTimeout(roomSwapTimerRef.current);
      if (transitionTimerRef.current) window.clearTimeout(transitionTimerRef.current);
      roomSwapTimerRef.current = window.setTimeout(() => {
        roomSwapTimerRef.current = null;
        onChangeRoom(targetRoomId);
      }, 220);
      transitionTimerRef.current = window.setTimeout(() => {
        transitionTimerRef.current = null;
        setTransitionRoom(null);
      }, 650);
    },
    [activeRoomId, rooms, onChangeRoom]
  );

  // Reset camera threshold when changing rooms
  useEffect(() => {
    controlsRef.current.x = 0;
    controlsRef.current.z = 4.5;
    controlsRef.current.yaw = 0;
    controlsRef.current.pitch = 0.02;
    controlsRef.current.glide = null;
  }, [activeRoomId]);

  const handleRoomReady = useCallback(
    (loadedRoomId: string) => {
      sceneReadyRef.current = true;
      setReadyRoomId(loadedRoomId);
      const pendingId = pendingFocusRef.current;
      if (pendingId) {
        const targetRug = roomRugs.find((r) => r.id === pendingId);
        if (targetRug) {
          glideToRug(targetRug);
          onFocusHandledRef.current();
        }
      }
    },
    [roomRugs, glideToRug]
  );

  // Glide to focused rug when navigating from Rooms or Magazine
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
      glideToRug(rug);
      onFocusHandled();
    }
  }, [focusRugId, rugs, activeRoomId, mode2D, webglFailed, onChangeRoom, onFocusHandled, onInspectRug, glideToRug]);

  // Keyboard walking + interact shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (pausedRef.current) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        controlsRef.current.keys.add(k);
        controlsRef.current.glide = null;
        invalidateRef.current?.();
      } else if (k === 'e' || k === 'enter') {
        if (controlsRef.current.nearRugId) {
          onInspectRug(controlsRef.current.nearRugId);
        } else if (controlsRef.current.nearPortalRoomId) {
          triggerRoomChange(controlsRef.current.nearPortalRoomId);
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      controlsRef.current.keys.delete(e.key.toLowerCase());
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [onInspectRug, triggerRoomChange]);

  // Drag-to-look pointer controls on canvas wrapper
  useEffect(() => {
    if (mode2D || webglFailed) return;
    const wrap = canvasWrapRef.current;
    if (!wrap) return;

    const onDown = (e: PointerEvent) => {
      dragRef.current.dragging = true;
      dragRef.current.dragDist = 0;
      dragRef.current.lastX = e.clientX;
      dragRef.current.lastY = e.clientY;
    };
    const onMove = (e: PointerEvent) => {
      if (!dragRef.current.dragging) return;
      const dx = e.clientX - dragRef.current.lastX;
      const dy = e.clientY - dragRef.current.lastY;
      dragRef.current.lastX = e.clientX;
      dragRef.current.lastY = e.clientY;
      dragRef.current.dragDist += Math.hypot(dx, dy);
      if (dragRef.current.dragDist > 4) {
        controlsRef.current.glide = null;
        controlsRef.current.yaw += dx * 0.0046;
        controlsRef.current.pitch = Math.max(
          -0.44,
          Math.min(0.48, controlsRef.current.pitch + dy * 0.0038)
        );
        invalidateRef.current?.();
      }
    };
    const onUp = () => {
      dragRef.current.dragging = false;
    };

    wrap.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      wrap.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [mode2D, webglFailed]);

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
      <div ref={canvasWrapRef} className="gallery-canvas-wrap">
        <CanvasErrorBoundary onError={() => setWebglFailed(true)}>
          <Canvas
            frameloop={paused ? 'never' : isSoftwareGL ? 'demand' : 'always'}
            shadows="percentage"
            dpr={[1, 2]}
            gl={{
              antialias: true,
              alpha: false,
              powerPreference: 'high-performance',
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: exposure,
              outputColorSpace: THREE.SRGBColorSpace,
            }}
            camera={{ fov: 54, near: 0.35, far: 32, position: [0, 1.7, 4.5] }}
            onCreated={({ gl }) => {
              gl.shadowMap.enabled = true;
              gl.shadowMap.type = THREE.PCFSoftShadowMap;
              gl.shadowMap.autoUpdate = false;
              gl.shadowMap.needsUpdate = true;
              gl.outputColorSpace = THREE.SRGBColorSpace;
              gl.toneMapping = THREE.ACESFilmicToneMapping;
              gl.toneMappingExposure = exposure;
              gl.setClearColor(0x000000, 0);
              try {
                const rawGl = gl.getContext();
                const dbg = rawGl.getExtension('WEBGL_debug_renderer_info');
                const rendererStr = dbg
                  ? String(rawGl.getParameter(dbg.UNMASKED_RENDERER_WEBGL))
                  : String(rawGl.getParameter(rawGl.RENDERER));
                if (/swiftshader|llvmpipe|mesa offscreen|software/i.test(rendererStr)) {
                  setIsSoftwareGL(true);
                }
              } catch {
                // Keep default hardware always-mode if extension unavailable
              }
              gl.domElement.addEventListener('webglcontextlost', (e) => {
                e.preventDefault();
                setWebglFailed(true);
              });
            }}
          >
            <Suspense fallback={null}>
              <GalleryScene
                room={activeRoom}
                prevRoom={prevRoom}
                nextRoom={nextRoom}
                roomRugs={roomRugs}
                locale={locale}
                tourMode={tourMode}
                exposure={exposure}
                highQuality={highQuality}
                paused={paused}
                controlsRef={controlsRef}
                onNearRug={setNearRugId}
                onNearPortal={setNearPortalRoomId}
                onClickRug={onInspectRug}
                onEnterPortal={triggerRoomChange}
                onRoomReady={handleRoomReady}
                onRegisterInvalidate={registerInvalidate}
              />
            </Suspense>
          </Canvas>
        </CanvasErrorBoundary>
      </div>

      {/* Architectural Room Transition Curtain & Loading Progress */}
      <RoomLoadingOverlay
        displayRoom={displayRoom}
        isRoomLoading={isRoomLoading}
        isFirstLoad={readyRoomId === null}
        isTransition={Boolean(transitionRoom)}
        locale={locale}
        t={t}
      />

      <div className="gallery-top-caption">
        <div className="gallery-caption-card">
          <p className="gallery-eyebrow">
            {activeRoom.code[locale]} · {activeRoom.title[locale]}
          </p>
          <p className="gallery-hint">{isTouch ? t.galleryHintTouch : t.galleryHint}</p>
        </div>
        <div className="gallery-quick-actions">
          <div className="gallery-settings-anchor">
            <button
              type="button"
              className="hud-ghost-btn"
              aria-expanded={settingsOpen}
              onClick={() => setSettingsOpen((o) => !o)}
            >
              {t.settingsToggle}
            </button>
            {settingsOpen && (
              <div className="gallery-settings-panel" role="group" aria-label={t.settingsToggle}>
                <label className="settings-row">
                  <span className="settings-row-head">
                    <span>{t.exposureLabel}</span>
                    <span>{exposure.toFixed(2)}</span>
                  </span>
                  <input
                    type="range"
                    className="museum-range"
                    min={0.9}
                    max={1.1}
                    step={0.02}
                    value={exposure}
                    onChange={(e) => {
                      setExposure(Number(e.target.value));
                      invalidateRef.current?.();
                    }}
                  />
                </label>

                <div className="settings-row">
                  <span className="settings-row-head">
                    <span>{t.qualityLabel}</span>
                  </span>
                  <div className="settings-quality-group">
                    <button
                      type="button"
                      className="settings-quality-btn"
                      aria-pressed={highQuality}
                      onClick={() => {
                        setHighQuality(true);
                        invalidateRef.current?.();
                      }}
                    >
                      {t.qualityHigh}
                    </button>
                    <button
                      type="button"
                      className="settings-quality-btn"
                      aria-pressed={!highQuality}
                      onClick={() => {
                        setHighQuality(false);
                        invalidateRef.current?.();
                      }}
                    >
                      {t.qualityBalanced}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          <button type="button" className="hud-ghost-btn" onClick={resetView}>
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
              onClick={() => glideToRug(rug)}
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
              invalidateRef.current?.();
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
              invalidateRef.current?.();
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
