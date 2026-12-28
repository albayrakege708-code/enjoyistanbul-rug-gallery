import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import type { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  Bloom,
  BrightnessContrast,
  EffectComposer,
  HueSaturation,
  SMAA,
  SSAO,
  ToneMapping,
  Vignette,
} from '@react-three/postprocessing';
import { BlendFunction, ToneMappingMode } from 'postprocessing';
import type { Locale, RoomItem, RugItem, TourMode } from '../types';
import {
  configureRoomGLTFLoader,
  DRACO_DECODER_PATH,
  getRoomGLBUrl,
  loadGalleryEnvironmentHDR,
  loadLightmapKTX2,
  loadPBRSet,
  preloadRoomAssets,
  type LoadedPBRSet,
} from './assetLoaders';
import {
  getRugBayZ,
  getRugStandPoint,
  ROOM_HALF_L,
  ROOM_HALF_W,
  ROOM_PBR_RECIPES,
  ROOM_PRIM_SLOTS,
} from './roomConstants';
import { HangingRug } from './HangingRug';
import { RoomProps } from './RoomProps';
import { SanitizeNaN } from './SanitizeNaNPass';

const EYE_HEIGHT = 1.7;

export interface GalleryCameraState {
  x: number;
  z: number;
  yaw: number;
  pitch: number;
  keys: Set<string>;
  touchWalk: number;
  glide: null | {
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
  };
  nearRugId: string | null;
  nearPortalRoomId: string | null;
}

interface GallerySceneProps {
  room: RoomItem;
  prevRoom: RoomItem;
  nextRoom: RoomItem;
  roomRugs: RugItem[];
  locale: Locale;
  tourMode: TourMode;
  exposure: number;
  highQuality: boolean;
  paused: boolean;
  controlsRef: React.MutableRefObject<GalleryCameraState>;
  onNearRug: (rugId: string | null) => void;
  onNearPortal: (roomId: string | null) => void;
  onClickRug: (rugId: string) => void;
  onEnterPortal: (roomId: string) => void;
  onRoomReady: (roomId: string) => void;
  onRegisterInvalidate?: (fn: () => void) => void;
}

interface RoomGLBLoaderProps {
  roomId: string;
  url: string;
  gl: THREE.WebGLRenderer;
  onLoaded: (roomId: string, scene: THREE.Group) => void;
}

function RoomGLBLoader({ roomId, url, gl, onLoaded }: RoomGLBLoaderProps) {
  const gltf = useGLTF(url, DRACO_DECODER_PATH, false, (loader) => {
    configureRoomGLTFLoader(gl, loader as unknown as GLTFLoader);
  });

  useEffect(() => {
    onLoaded(roomId, gltf.scene);
  }, [roomId, gltf.scene, onLoaded]);

  return null;
}

export function GalleryScene({
  room,
  prevRoom,
  nextRoom,
  roomRugs,
  locale,
  tourMode,
  exposure,
  highQuality,
  paused,
  controlsRef,
  onNearRug,
  onNearPortal,
  onClickRug,
  onEnterPortal,
  onRoomReady,
  onRegisterInvalidate,
}: GallerySceneProps) {
  const { gl, scene, camera, invalidate, size } = useThree();
  const isNight = tourMode === 'night';
  const recipe = ROOM_PBR_RECIPES[room.architectureStyle];

  const [roomRoot, setRoomRoot] = useState<THREE.Object3D | null>(null);
  const [floorPBR, setFloorPBR] = useState<LoadedPBRSet | null>(null);
  const [walnutPBR, setWalnutPBR] = useState<LoadedPBRSet | null>(null);
  const [loadedGLB, setLoadedGLB] = useState<{ roomId: string; scene: THREE.Group } | null>(null);
  const [roomTextures, setRoomTextures] = useState<{
    roomId: string;
    wallSet: LoadedPBRSet;
    pierSet: LoadedPBRSet;
    floorSet: LoadedPBRSet;
    woodSet: LoadedPBRSet;
    lmTex: THREE.CompressedTexture;
  } | null>(null);
  const materialsRef = useRef<THREE.MeshStandardMaterial[]>([]);
  const lightmapTexRef = useRef<THREE.CompressedTexture | null>(null);
  const loadedLightmapKeyRef = useRef<string | null>(null);
  const onRoomReadyRef = useRef(onRoomReady);
  onRoomReadyRef.current = onRoomReady;
  const tourModeRef = useRef(tourMode);
  tourModeRef.current = tourMode;
  const prevCamRef = useRef({ x: 0, z: 4.5, yaw: 0, pitch: 0.02 });
  const settleFramesRef = useRef(0);

  const roomGlbUrl = useMemo(() => getRoomGLBUrl(room.id), [room.id]);
  const handleGLBLoaded = useCallback((roomId: string, glbScene: THREE.Group) => {
    setLoadedGLB({ roomId, scene: glbScene });
  }, []);

  useEffect(() => {
    onRegisterInvalidate?.(invalidate);
  }, [invalidate, onRegisterInvalidate]);

  // Sync physical renderer exposure (0.9 - 1.1)
  useEffect(() => {
    gl.toneMappingExposure = exposure;
  }, [gl, exposure]);

  // Subtle HDRI environment map (background NOT shown)
  useEffect(() => {
    let active = true;
    loadGalleryEnvironmentHDR(gl, '/env/museum_of_ethnography_1k.hdr')
      .then((envTex) => {
        if (!active) return;
        scene.environment = envTex;
        invalidate();
      })
      .catch((err) => console.error('HDRI load failed:', err));
    return () => {
      active = false;
    };
  }, [gl, scene, invalidate]);

  useEffect(() => {
    scene.environmentIntensity = isNight ? 0.55 : 0.75;
  }, [scene, isNight]);

  // Subtle dark/warm canvas clear behind portals (no harsh heavy interior FogExp2 washing contrast)
  useEffect(() => {
    scene.background = new THREE.Color(isNight ? '#110d0a' : '#e9e1d4');
    scene.fog = new THREE.FogExp2(isNight ? '#110d0a' : '#e9e1d4', isNight ? 0.008 : 0.005);
  }, [scene, isNight]);

  // Effect A: Load KTX2 PBR sets (wall, pier, floor, walnut) + initial UV2 baked lightmap in parallel with RoomGLBLoader
  useEffect(() => {
    let cancelled = false;
    const ownedTextures: Array<{ dispose: () => void }> = [];
    const initialTourMode = tourModeRef.current;

    // Clear previous room/floor immediately so Reflector & EffectComposer never bind disposed textures
    setRoomRoot(null);
    setFloorPBR(null);
    setRoomTextures(null);

    const loadTextures = async () => {
      try {
        const [wallSet, pierSet, floorSet, woodSet, lmTex] = await Promise.all([
          loadPBRSet(gl, recipe.wall, 1, 1),
          loadPBRSet(gl, recipe.pier, 1, 1),
          loadPBRSet(gl, recipe.floor, recipe.floorRepeat[0], recipe.floorRepeat[1]),
          loadPBRSet(gl, 'american_walnut_veneer', 1, 1),
          loadLightmapKTX2(gl, `/models/lightmaps/room-${room.id}-${initialTourMode}.ktx2`),
        ]);

        if (cancelled) {
          wallSet.dispose();
          pierSet.dispose();
          floorSet.dispose();
          woodSet.dispose();
          lmTex.dispose();
          return;
        }

        ownedTextures.push(wallSet, pierSet, floorSet, woodSet);
        lightmapTexRef.current = lmTex;
        loadedLightmapKeyRef.current = `${room.id}:${initialTourMode}`;
        setRoomTextures({ roomId: room.id, wallSet, pierSet, floorSet, woodSet, lmTex });
      } catch (err) {
        console.error(`Failed loading textures for room ${room.id}:`, err);
      }
    };

    void loadTextures();
    return () => {
      cancelled = true;
      materialsRef.current = [];
      lightmapTexRef.current?.dispose();
      lightmapTexRef.current = null;
      loadedLightmapKeyRef.current = null;
      ownedTextures.forEach((d) => d.dispose());
    };
  }, [gl, room.id, recipe]);

  // Effect B: Clone GLB scene, bind PBR + baked lightmap materials, and seal lunette gaps once both GLB and textures are ready
  useEffect(() => {
    if (!loadedGLB || loadedGLB.roomId !== room.id || !roomTextures || roomTextures.roomId !== room.id) {
      return;
    }

    const toDispose: Array<{ dispose: () => void }> = [];
    const { wallSet, pierSet, floorSet, woodSet } = roomTextures;
    const lmTex = lightmapTexRef.current ?? roomTextures.lmTex;
    const nightNow = tourModeRef.current === 'night';
    const cloned = loadedGLB.scene.clone(true);
    const boundMats: THREE.MeshStandardMaterial[] = [];

    const makeBoundArchMat = (
      pbr: LoadedPBRSet,
      tint: string,
      roughness: number,
      normalScale: number
    ) => {
      const mat = new THREE.MeshStandardMaterial({
        color: tint,
        map: pbr.map,
        normalMap: pbr.normalMap,
        normalScale: new THREE.Vector2(normalScale, normalScale),
        // Omit armMap aoMap here because Cycles UV2 lightMap already includes full raytraced AO
        roughnessMap: pbr.armMap,
        roughness,
        metalness: 0.0,
        lightMap: lmTex,
        lightMapIntensity: nightNow ? 3.0 : 4.6,
      });
      boundMats.push(mat);
      toDispose.push(mat);
      return mat;
    };

    const matWall = makeBoundArchMat(wallSet, recipe.wallTint, 1.0, recipe.wallNormalScale);
    const matVault = new THREE.MeshStandardMaterial({
      color: '#fcf5ec',
      map: wallSet.map,
      normalMap: wallSet.normalMap,
      normalScale: new THREE.Vector2(
        recipe.wallNormalScale * 0.22,
        recipe.wallNormalScale * 0.22
      ),
      roughness: 0.92,
      metalness: 0.0,
      lightMap: lmTex,
      lightMapIntensity: nightNow ? 3.8 : 5.2,
    });
    boundMats.push(matVault);
    toDispose.push(matVault);
    const matPier = makeBoundArchMat(pierSet, recipe.pierTint, 1.0, 1.1);
    const matWood = makeBoundArchMat(woodSet, '#d4bc9e', 0.88, 0.85);
    const matBrass = new THREE.MeshStandardMaterial({
      color: '#d4ac62',
      metalness: 1.0,
      roughness: 0.3,
    });
    const matBronze = new THREE.MeshStandardMaterial({
      color: '#2a221c',
      metalness: 1.0,
      roughness: 0.36,
    });
    toDispose.push(matBrass, matBronze);

    let meshIdx = 0;
    const slotOrder = ROOM_PRIM_SLOTS[room.id] ?? [];
    cloned.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      if (!obj.geometry.attributes.uv1 && obj.geometry.attributes.uv) {
        obj.geometry.setAttribute('uv1', obj.geometry.attributes.uv.clone());
      }
      obj.receiveShadow = true;
      const origName = Array.isArray(obj.material)
        ? obj.material[0]?.name ?? ''
        : obj.material?.name ?? '';

      let slot: 'wall' | 'pier' | 'vault' | 'wood' | 'brass' | 'bronze';
      if (origName.includes('mat_wall')) slot = 'wall';
      else if (origName.includes('mat_vault')) slot = 'vault';
      else if (origName.includes('mat_pier')) slot = 'pier';
      else if (origName.includes('mat_wood')) slot = 'wood';
      else if (origName.includes('mat_brass')) slot = 'brass';
      else if (origName.includes('mat_bronze')) slot = 'bronze';
      else slot = slotOrder[meshIdx] ?? 'pier';
      meshIdx += 1;

      if (slot === 'wall') {
        obj.material = matWall;
      } else if (slot === 'vault') {
        obj.material = matVault;
      } else if (slot === 'pier') {
        obj.material = matPier;
        obj.castShadow = true;
      } else if (slot === 'wood') {
        obj.material = matWood;
        obj.castShadow = true;
      } else if (slot === 'brass') {
        obj.material = matBrass;
      } else {
        obj.material = matBronze;
      }
    });

    // Seal the upper lunette gap between flat north/south end walls (y=6.1) and barrel vault apex (y=7.1)
    if (
      room.architectureStyle === 'brick-mezzanine' ||
      room.architectureStyle === 'roman-vault'
    ) {
      const lunetteGeo = new THREE.PlaneGeometry(ROOM_HALF_W * 2, 1.6);
      const luv = lunetteGeo.attributes.uv;
      if (luv) {
        for (let i = 0; i < luv.count; i++) {
          luv.setXY(i, luv.getX(i) * 6.8, luv.getY(i) * 0.8);
        }
        luv.needsUpdate = true;
      }
      const lunetteMat = new THREE.MeshStandardMaterial({
        color: recipe.wallTint,
        map: wallSet.map,
        normalMap: wallSet.normalMap,
        normalScale: new THREE.Vector2(
          recipe.wallNormalScale * 0.5,
          recipe.wallNormalScale * 0.5
        ),
        roughness: 0.92,
        metalness: 0.0,
      });
      const northLunette = new THREE.Mesh(lunetteGeo, lunetteMat);
      northLunette.position.set(0, 6.6, -ROOM_HALF_L - 0.03);
      northLunette.receiveShadow = true;
      const southLunette = new THREE.Mesh(lunetteGeo, lunetteMat);
      southLunette.position.set(0, 6.6, ROOM_HALF_L + 0.03);
      southLunette.rotation.y = Math.PI;
      southLunette.receiveShadow = true;
      cloned.add(northLunette, southLunette);
      toDispose.push(lunetteGeo, lunetteMat);
    }

    materialsRef.current = boundMats;
    setFloorPBR(floorSet);
    setWalnutPBR(woodSet);
    setRoomRoot(cloned);
    onRoomReadyRef.current(room.id);

    return () => {
      materialsRef.current = [];
      toDispose.forEach((d) => d.dispose());
    };
  }, [room.id, room.architectureStyle, recipe, loadedGLB, roomTextures]);

  // Swap Cycles UV2 lightmap smoothly when toggling Gündüz Turu / Gece Turu
  useEffect(() => {
    const key = `${room.id}:${tourMode}`;
    if (loadedLightmapKeyRef.current === key) return;
    let cancelled = false;
    loadLightmapKTX2(gl, `/models/lightmaps/room-${room.id}-${tourMode}.ktx2`)
      .then((newLm) => {
        if (cancelled) {
          newLm.dispose();
          return;
        }
        const prev = lightmapTexRef.current;
        lightmapTexRef.current = newLm;
        loadedLightmapKeyRef.current = key;
        for (const m of materialsRef.current) {
          m.lightMap = newLm;
          m.lightMapIntensity = isNight ? 3.0 : 4.6;
          m.needsUpdate = true;
        }
        prev?.dispose();
        invalidate();
      })
      .catch((err) => console.error('Lightmap swap error:', err));
    return () => {
      cancelled = true;
    };
  }, [gl, room.id, tourMode, isNight, invalidate]);

  // Effect C: Preload the next room's Draco GLB and KTX2 textures silently once current room is ready
  useEffect(() => {
    if (!roomRoot || !nextRoom || nextRoom.id === room.id) return;
    let cancelPreload: (() => void) | null = null;
    let idleId: number | null = null;
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    const start = () => {
      cancelPreload = preloadRoomAssets(gl, nextRoom, tourMode);
    };
    const timer = window.setTimeout(() => {
      if (typeof win.requestIdleCallback === 'function') {
        idleId = win.requestIdleCallback(start, { timeout: 1200 });
      } else {
        start();
      }
    }, 450);
    return () => {
      window.clearTimeout(timer);
      if (idleId !== null && typeof win.cancelIdleCallback === 'function') {
        win.cancelIdleCallback(idleId);
      }
      cancelPreload?.();
    };
  }, [gl, room.id, roomRoot, nextRoom, tourMode]);

  // Bake static SpotLight shadows and settle demand frames cleanly after room geometry, textures, or viewport size updates
  useEffect(() => {
    settleFramesRef.current = 4;
    gl.shadowMap.needsUpdate = true;
    invalidate();
    const t1 = window.setTimeout(() => {
      gl.shadowMap.needsUpdate = true;
      invalidate();
    }, 140);
    const t2 = window.setTimeout(() => {
      gl.shadowMap.needsUpdate = true;
      invalidate();
    }, 500);
    const t3 = window.setTimeout(() => {
      gl.shadowMap.needsUpdate = true;
      invalidate();
    }, 1200);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [gl, invalidate, roomRoot, floorPBR, room.id, tourMode, exposure, highQuality, locale, size.width, size.height]);

  // Floor plane with UV2 copied for aoMap compatibility
  const floorGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(ROOM_HALF_W * 2, ROOM_HALF_L * 2);
    if (geo.attributes.uv) {
      geo.setAttribute('uv1', geo.attributes.uv.clone());
    }
    return geo;
  }, []);
  const floorNormalScale = useMemo(() => new THREE.Vector2(0.42, 0.42), []);
  useEffect(() => () => floorGeo.dispose(), [floorGeo]);

  // Initialize camera rotation order once
  useEffect(() => {
    camera.rotation.order = 'YXZ';
  }, [camera]);

  // Main walk, glide, and proximity loop
  useFrame((_state, delta) => {
    if (paused) return;
    const dt = Math.min(0.05, delta);
    const glideDt = Math.min(0.18, delta);
    const st = controlsRef.current;
    let glideFinished = false;

    if (st.glide) {
      st.glide.t += glideDt;
      const p = Math.min(1, st.glide.t / st.glide.dur);
      const ease = 1 - Math.pow(1 - p, 3);
      st.x = st.glide.sx + (st.glide.tx - st.glide.sx) * ease;
      st.z = st.glide.sz + (st.glide.tz - st.glide.sz) * ease;
      st.yaw = st.glide.syaw + (st.glide.tyaw - st.glide.syaw) * ease;
      st.pitch = st.glide.spitch + (st.glide.tpitch - st.glide.spitch) * ease;
      if (p >= 1) {
        st.glide = null;
        glideFinished = true;
      }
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
      if (Math.abs(nx) < 1.15 && nz > -2.1 && nz < 2.1) {
        if (Math.abs(st.x) >= 1.15) nx = st.x;
        else nz = st.z;
      }
      st.x = nx;
      st.z = nz;
    }

    camera.position.set(st.x, EYE_HEIGHT, st.z);
    camera.rotation.set(st.pitch, st.yaw, 0);

    // Track camera movement so demand-mode reflector & AO always flush 3 trailing frames
    const prev = prevCamRef.current;
    if (
      Math.abs(st.x - prev.x) > 1e-4 ||
      Math.abs(st.z - prev.z) > 1e-4 ||
      Math.abs(st.yaw - prev.yaw) > 1e-4 ||
      Math.abs(st.pitch - prev.pitch) > 1e-4
    ) {
      prev.x = st.x;
      prev.z = st.z;
      prev.yaw = st.yaw;
      prev.pitch = st.pitch;
      settleFramesRef.current = 3;
    }

    // Detect closest hanging rug
    let closestRugId: string | null = null;
    let closestDist = 3.6;
    for (const rug of roomRugs) {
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
      onNearRug(closestRugId);
    }

    // Detect portal archway proximity
    let closestPortal: string | null = null;
    if (!closestRugId) {
      const portals: Array<[string, number]> = [
        [nextRoom.id, -ROOM_HALF_L + 0.14],
        [prevRoom.id, ROOM_HALF_L - 0.14],
      ];
      for (const [pid, pz] of portals) {
        if (Math.hypot(st.x, st.z - pz) < 2.05) {
          closestPortal = pid;
          break;
        }
      }
    }
    if (closestPortal !== st.nearPortalRoomId) {
      st.nearPortalRoomId = closestPortal;
      onNearPortal(closestPortal);
    }

    if (
      st.glide !== null ||
      glideFinished ||
      st.keys.size > 0 ||
      st.touchWalk !== 0 ||
      settleFramesRef.current > 0
    ) {
      if (settleFramesRef.current > 0) settleFramesRef.current -= 1;
      invalidate();
    }
  });

  const handleFloorClick = (e: { point: THREE.Vector3; stopPropagation: () => void }) => {
    e.stopPropagation();
    const st = controlsRef.current;
    const tx = Math.max(-(ROOM_HALF_W - 1.9), Math.min(ROOM_HALF_W - 1.9, e.point.x));
    const tz = Math.max(-(ROOM_HALF_L - 1.6), Math.min(ROOM_HALF_L - 1.6, e.point.z));
    st.glide = {
      sx: st.x,
      sz: st.z,
      syaw: st.yaw,
      spitch: st.pitch,
      tx,
      tz,
      tyaw: st.yaw,
      tpitch: 0.02,
      t: 0,
      dur: 0.65,
    };
    invalidate();
  };

  const handleRugClick = (rugId: string) => {
    const rug = roomRugs.find((r) => r.id === rugId);
    if (!rug) return;
    const sp = getRugStandPoint(rug);
    const dist = Math.hypot(controlsRef.current.x - sp.x, controlsRef.current.z - sp.z);
    if (dist < 2.0) {
      onClickRug(rug.id);
    } else {
      const st = controlsRef.current;
      const deltaYaw = ((sp.yaw - st.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      st.glide = {
        sx: st.x,
        sz: st.z,
        syaw: st.yaw,
        spitch: st.pitch,
        tx: sp.x,
        tz: sp.z,
        tyaw: st.yaw + deltaYaw,
        tpitch: 0.04,
        t: 0,
        dur: 0.65,
      };
      invalidate();
    }
  };

  // Subtle brightness trim synced alongside gl.toneMappingExposure so 0.9-1.1 reads identically under EffectComposer
  const exposureBrightness = (exposure - 1.0) * 0.42;

  return (
    <>
      <Suspense fallback={null}>
        <RoomGLBLoader roomId={room.id} url={roomGlbUrl} gl={gl} onLoaded={handleGLBLoaded} />
      </Suspense>
      {/* Zero AmbientLight — warm bounce groundColor lifts downward-facing vaults alongside subtle cool sky fill */}
      <hemisphereLight
        args={['#dce8f8', isNight ? '#baa082' : '#e0d5c4', isNight ? 0.56 : 0.82]}
      />
      {/* Physically decaying non-shadow overhead ceiling wash lights (eliminates RectAreaLight LTC NaN risk) */}
      <pointLight
        position={[0, 4.7, -2.6]}
        color={isNight ? '#ffdfa8' : '#edf3fc'}
        intensity={isNight ? 18 : 34}
        distance={15}
        decay={2}
      />
      <pointLight
        position={[0, 4.7, 2.6]}
        color={isNight ? '#ffdfa8' : '#edf3fc'}
        intensity={isNight ? 18 : 34}
        distance={15}
        decay={2}
      />

      {/* Baked Draco architectural room shell (beveled piers, arches, vault, beams, portals) */}
      {roomRoot && <primitive object={roomRoot} />}

      {/* Physically based museum floor with HDRI envMap satin reflections & scanned 3-channel KTX2 maps */}
      <mesh
        geometry={floorGeo}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, 0]}
        receiveShadow
        onClick={handleFloorClick}
      >
        {floorPBR ? (
          <meshStandardMaterial
            key={`floor-${room.id}-${tourMode}`}
            color={isNight ? recipe.floorTintNight : recipe.floorTintDay}
            map={floorPBR.map}
            normalMap={floorPBR.normalMap}
            normalScale={floorNormalScale}
            roughness={recipe.floorRoughness}
            metalness={0.08}
            envMapIntensity={1.45}
            emissive={isNight ? '#ffdcb8' : '#f4eee6'}
            emissiveMap={floorPBR.map}
            emissiveIntensity={isNight ? recipe.floorEmissiveNight : recipe.floorEmissiveDay}
          />
        ) : (
          <meshStandardMaterial color={isNight ? '#1b1511' : '#d6cdc0'} roughness={0.85} />
        )}
      </mesh>

      {/* Hanging rugs with MeshPhysicalMaterial sheen, Sobel normal/roughness & dynamic oval SpotLights */}
      {roomRugs.map((rug) => (
        <HangingRug
          key={rug.id}
          rug={rug}
          locale={locale}
          tourMode={tourMode}
          highQuality={highQuality}
          onSelectRug={handleRugClick}
        />
      ))}

      {/* Enjoy Istanbul shop artifacts, ContactShadows & interactive beveled portal plaques */}
      <RoomProps
        room={room}
        prevRoom={prevRoom}
        nextRoom={nextRoom}
        walnutPBR={walnutPBR}
        locale={locale}
        tourMode={tourMode}
        roomReady={Boolean(roomRoot)}
        onEnterPortal={onEnterPortal}
      />

      {/* Cinematic, restrained HDR post-processing guarded by leading NaN/Inf sanitize pass */}
      {highQuality && roomRoot && floorPBR && (
        <EffectComposer
          key={`composer-${room.id}-${size.width}x${size.height}`}
          multisampling={0}
          enableNormalPass
          stencilBuffer={false}
          frameBufferType={THREE.HalfFloatType}
        >
          <SanitizeNaN />
          <SSAO
            blendFunction={BlendFunction.MULTIPLY}
            resolutionScale={0.5}
            samples={16}
            rings={7}
            radius={0.06}
            bias={0.055}
            intensity={1.0}
            luminanceInfluence={0.75}
            worldDistanceThreshold={18}
            worldDistanceFalloff={4}
            worldProximityThreshold={0.65}
            worldProximityFalloff={0.3}
            color="#120d09"
          />
          <Bloom
            mipmapBlur
            luminanceThreshold={0.92}
            luminanceSmoothing={0.05}
            intensity={0.28}
          />
          <BrightnessContrast brightness={exposureBrightness} contrast={0.05} />
          <HueSaturation saturation={-0.05} />
          <Vignette offset={0.26} darkness={0.34} />
          <SMAA />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        </EffectComposer>
      )}
    </>
  );
}
