import * as THREE from 'three';
import { useGLTF } from '@react-three/drei';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import type { RoomItem, TourMode } from '../types';
import { ROOM_PBR_RECIPES } from './roomConstants';

let ktx2Loader: KTX2Loader | null = null;
let dracoLoader: DRACOLoader | null = null;
let gltfLoader: GLTFLoader | null = null;
let detectedFor: THREE.WebGLRenderer | null = null;

// Dedicated silent manager so background room preloads do not drive foreground useProgress()
const bgLoadingManager = new THREE.LoadingManager();
let bgKtx2Loader: KTX2Loader | null = null;
let bgDetectedFor: THREE.WebGLRenderer | null = null;
const preloadedGlbUrls = new Set<string>();

const ASSET_VERSION = 'v3.10';
export const DRACO_DECODER_PATH = '/transcoders/draco/';

function withVersion(url: string): string {
  return url.includes('?') ? `${url}&v=${ASSET_VERSION}` : `${url}?v=${ASSET_VERSION}`;
}

export function getRoomGLBUrl(roomId: string): string {
  return withVersion(`/models/room-${roomId}.glb`);
}

export function getRoomLightmapUrl(roomId: string, tourMode: TourMode): string {
  return withVersion(`/models/lightmaps/room-${roomId}-${tourMode}.ktx2`);
}

const ktx2Cache = new Map<string, Promise<THREE.CompressedTexture>>();
const gltfCache = new Map<string, Promise<GLTF>>();
const hdrCache = new Map<string, Promise<THREE.Texture>>();

export function ensureLoaders(gl: THREE.WebGLRenderer) {
  if (!ktx2Loader) {
    ktx2Loader = new KTX2Loader();
    ktx2Loader.setTranscoderPath('/transcoders/basis/');
  }
  if (detectedFor !== gl) {
    ktx2Loader.detectSupport(gl);
    detectedFor = gl;
  }
  if (!dracoLoader) {
    dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath(DRACO_DECODER_PATH);
  }
  if (!gltfLoader) {
    gltfLoader = new GLTFLoader();
    gltfLoader.setDRACOLoader(dracoLoader);
    gltfLoader.setKTX2Loader(ktx2Loader);
  }
  return { ktx2Loader, gltfLoader };
}

function ensureBackgroundKTX2Loader(gl: THREE.WebGLRenderer): KTX2Loader {
  if (!bgKtx2Loader) {
    bgKtx2Loader = new KTX2Loader(bgLoadingManager);
    bgKtx2Loader.setTranscoderPath('/transcoders/basis/');
    bgKtx2Loader.setWorkerLimit(1);
  }
  if (bgDetectedFor !== gl) {
    bgKtx2Loader.detectSupport(gl);
    bgDetectedFor = gl;
  }
  return bgKtx2Loader;
}

export function configureRoomGLTFLoader(gl: THREE.WebGLRenderer, loader: GLTFLoader): void {
  const { ktx2Loader: ktx2 } = ensureLoaders(gl);
  loader.setKTX2Loader(ktx2);
}

export function loadKTX2Texture(
  gl: THREE.WebGLRenderer,
  url: string,
  opts: {
    isColor: boolean;
    repeatX?: number;
    repeatY?: number;
    channel?: number;
    flipY?: boolean;
    wrap?: boolean;
  }
): Promise<THREE.CompressedTexture> {
  const { ktx2Loader: loader } = ensureLoaders(gl);
  let basePromise = ktx2Cache.get(url);
  if (!basePromise) {
    basePromise = loader.loadAsync(url);
    ktx2Cache.set(url, basePromise);
    basePromise.catch(() => {
      if (ktx2Cache.get(url) === basePromise) ktx2Cache.delete(url);
    });
  }
  return basePromise.then((source) => {
    const tex = source.clone();
    tex.colorSpace = opts.isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.anisotropy = gl.capabilities.getMaxAnisotropy();
    if (opts.wrap !== false) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
    } else {
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
    }
    if (opts.repeatX !== undefined || opts.repeatY !== undefined) {
      tex.repeat.set(opts.repeatX ?? 1, opts.repeatY ?? 1);
    }
    if (opts.channel !== undefined) {
      tex.channel = opts.channel;
    }
    if (opts.flipY !== undefined) {
      tex.flipY = opts.flipY;
    }
    tex.needsUpdate = true;
    return tex;
  });
}

export interface LoadedPBRSet {
  map: THREE.CompressedTexture;
  normalMap: THREE.CompressedTexture;
  armMap: THREE.CompressedTexture;
  dispose: () => void;
}

/** Loads Basis Universal KTX2 albedo (sRGB), normal (linear), and packed ARM (linear). */
export async function loadPBRSet(
  gl: THREE.WebGLRenderer,
  baseName: string,
  repeatX = 1,
  repeatY = 1
): Promise<LoadedPBRSet> {
  const [map, normalMap, armMap] = await Promise.all([
    loadKTX2Texture(gl, withVersion(`/textures/pbr/${baseName}_diff.ktx2`), { isColor: true, repeatX, repeatY }),
    loadKTX2Texture(gl, withVersion(`/textures/pbr/${baseName}_nor.ktx2`), { isColor: false, repeatX, repeatY }),
    loadKTX2Texture(gl, withVersion(`/textures/pbr/${baseName}_arm.ktx2`), { isColor: false, repeatX, repeatY }),
  ]);
  return {
    map,
    normalMap,
    armMap,
    dispose: () => {
      map.dispose();
      normalMap.dispose();
      armMap.dispose();
    },
  };
}

/** Loads Cycles-baked UV2 lightmap encoded as KTX2 sRGB (hardware decodes linear smoothly). */
export function loadLightmapKTX2(
  gl: THREE.WebGLRenderer,
  url: string
): Promise<THREE.CompressedTexture> {
  return loadKTX2Texture(gl, withVersion(url), {
    isColor: true,
    channel: 1,
    flipY: false,
    wrap: false,
  });
}

/** Loads a Draco-compressed architectural room GLB. */
export function loadDracoGLB(gl: THREE.WebGLRenderer, url: string): Promise<GLTF> {
  const { gltfLoader: loader } = ensureLoaders(gl);
  const versioned = withVersion(url);
  let p = gltfCache.get(versioned);
  if (!p) {
    p = loader.loadAsync(versioned);
    gltfCache.set(versioned, p);
    p.catch(() => {
      if (gltfCache.get(versioned) === p) gltfCache.delete(versioned);
    });
  }
  return p;
}

/** Preloads the next room's Draco GLB and KTX2 PBR + lightmap textures silently in the background. */
export function preloadRoomAssets(
  gl: THREE.WebGLRenderer,
  room: RoomItem,
  tourMode: TourMode
): () => void {
  const glbUrl = getRoomGLBUrl(room.id);
  if (!preloadedGlbUrls.has(glbUrl)) {
    preloadedGlbUrls.add(glbUrl);
    useGLTF.preload(glbUrl, DRACO_DECODER_PATH, false, (loader) => {
      const gltf = loader as unknown as GLTFLoader;
      gltf.manager = bgLoadingManager;
      gltf.setKTX2Loader(ensureBackgroundKTX2Loader(gl));
    });
  }

  const recipe = ROOM_PBR_RECIPES[room.architectureStyle];
  const baseNames = new Set([recipe.wall, recipe.pier, recipe.floor]);
  const ktx2Urls: string[] = [];
  for (const base of baseNames) {
    ktx2Urls.push(
      withVersion(`/textures/pbr/${base}_diff.ktx2`),
      withVersion(`/textures/pbr/${base}_nor.ktx2`),
      withVersion(`/textures/pbr/${base}_arm.ktx2`)
    );
  }
  ktx2Urls.push(getRoomLightmapUrl(room.id, tourMode));

  let cancelled = false;
  void (async () => {
    const bgLoader = ensureBackgroundKTX2Loader(gl);
    for (const versionedUrl of ktx2Urls) {
      if (cancelled) break;
      if (ktx2Cache.has(versionedUrl)) continue;
      const p = bgLoader.loadAsync(versionedUrl);
      ktx2Cache.set(versionedUrl, p);
      p.catch(() => {
        if (ktx2Cache.get(versionedUrl) === p) ktx2Cache.delete(versionedUrl);
      });
      await p.catch(() => null);
    }
  })();

  return () => {
    cancelled = true;
  };
}

/** Loads a CC0 Poly Haven HDRI and converts it to a PMREM environment map once. */
export function loadGalleryEnvironmentHDR(
  gl: THREE.WebGLRenderer,
  url = '/env/museum_of_ethnography_1k.hdr'
): Promise<THREE.Texture> {
  let p = hdrCache.get(url);
  if (!p) {
    p = new RGBELoader().loadAsync(url).then((hdr) => {
      hdr.mapping = THREE.EquirectangularReflectionMapping;
      const pmrem = new THREE.PMREMGenerator(gl);
      pmrem.compileEquirectangularShader();
      const rt = pmrem.fromEquirectangular(hdr);
      hdr.dispose();
      pmrem.dispose();
      return rt.texture;
    });
    hdrCache.set(url, p);
  }
  return p;
}
