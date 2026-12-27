import * as THREE from 'three';
import type { Locale, RoomItem, RugItem, TourMode } from '../types';
import {
  createBrassPlacardTexture,
  createBrickPBR,
  createFabricTexture,
  createFloorPBR,
  createHanPlasterPBR,
  createIznikCeramicTexture,
  createLightBeamTexture,
  createLimestonePBR,
  createMosaicGlassTexture,
  createPortalSignTexture,
  createRomanArchPBR,
  createSoftDotTexture,
  createVaultCeilingPBR,
  createWoolBumpFromImage,
} from './textures';

export const ROOM_HALF_W = 6.8;
export const ROOM_HALF_L = 8.2;
export const ROOM_HEIGHT = 5.8;

export interface PortalEntry {
  targetRoomId: string;
  direction: 'north' | 'south';
  position: THREE.Vector3;
  hitMesh: THREE.Mesh;
  signMat: THREE.MeshBasicMaterial;
  signTex: THREE.CanvasTexture;
  targetRoom: RoomItem;
}

export interface PlacardEntry {
  rug: RugItem;
  mat: THREE.MeshBasicMaterial;
  tex: THREE.CanvasTexture;
}

export interface BuiltRoom {
  group: THREE.Group;
  rugHitMeshes: THREE.Mesh[];
  portalEntries: PortalEntry[];
  placardEntries: PlacardEntry[];
  floorMesh: THREE.Mesh;
  lights: {
    hemi: THREE.HemisphereLight;
    keyDir: THREE.DirectionalLight;
    rugSpots: THREE.SpotLight[];
    lanternPoints: THREE.PointLight[];
  };
  volumetricCones: THREE.MeshBasicMaterial[];
  dustPoints: THREE.Points;
  hangingLanterns: THREE.Object3D[];
  glowMats: THREE.MeshBasicMaterial[];
  updateTheme: (tourMode: TourMode, locale: Locale) => void;
  updateAtmosphere: (nightBlend: number, timeSec: number) => void;
  dispose: () => void;
}

function makeArchRingGeometry(
  innerR: number,
  outerR: number,
  depth: number,
  segments = 24
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outerR, 0, Math.PI, false);
  shape.lineTo(-innerR, 0);
  shape.absarc(0, 0, innerR, Math.PI, 0, true);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.02,
    bevelSegments: 2,
    curveSegments: segments,
  });
  geo.center();
  return geo;
}

export function getRugBayZ(rug: RugItem): number {
  const pos = rug.roomSlot.position;
  if (pos < -1.8) return -3.6;
  if (pos > 1.8) return 3.6;
  return 0.0;
}

export function getRugStandPoint(rug: RugItem) {
  const isLeft = rug.roomSlot.wall === 'left';
  return {
    x: isLeft ? -3.05 : 3.05,
    z: getRugBayZ(rug),
    yaw: isLeft ? Math.PI / 2 : -Math.PI / 2,
  };
}

export function buildRoomScene(opts: {
  room: RoomItem;
  roomRugs: RugItem[];
  prevRoom: RoomItem;
  nextRoom: RoomItem;
  locale: Locale;
  tourMode: TourMode;
  maxAnisotropy: number;
}): BuiltRoom {
  const { room, roomRugs, prevRoom, nextRoom, maxAnisotropy } = opts;
  const style = room.architectureStyle;

  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const rugHitMeshes: THREE.Mesh[] = [];
  const portalEntries: PortalEntry[] = [];
  const placardEntries: PlacardEntry[] = [];
  const volumetricCones: THREE.MeshBasicMaterial[] = [];
  const glowMats: THREE.MeshBasicMaterial[] = [];
  const hangingLanterns: THREE.Object3D[] = [];
  const rugSpots: THREE.SpotLight[] = [];
  const lanternPoints: THREE.PointLight[] = [];

  const track = <T extends { dispose: () => void }>(obj: T): T => {
    disposables.push(obj);
    return obj;
  };

  // --- Shared PBR Material Sets matched to regional architecture ---
  const wallPBR =
    style === 'brick-mezzanine'
      ? createBrickPBR(3.2, 1.8)
      : style === 'bedesten-dome'
        ? createLimestonePBR(2.8, 1.7)
        : style === 'roman-vault'
          ? createRomanArchPBR(2.6, 1.6)
          : createHanPlasterPBR(2.6, 1.5);
  disposables.push(wallPBR);

  const trimPBR =
    style === 'brick-mezzanine'
      ? createRomanArchPBR(1.2, 2.2)
      : style === 'bedesten-dome'
        ? createLimestonePBR(1.2, 2.0)
        : style === 'roman-vault'
          ? createBrickPBR(1.4, 2.4)
          : createLimestonePBR(1.0, 1.8);
  disposables.push(trimPBR);

  const floorStyle =
    style === 'brick-mezzanine'
      ? 'terracotta'
      : style === 'bedesten-dome'
        ? 'marble-inlay'
        : style === 'roman-vault'
          ? 'flagstone'
          : 'walnut';
  const floorPBR = createFloorPBR(floorStyle);
  disposables.push(floorPBR);

  const vaultStyle =
    style === 'brick-mezzanine'
      ? 'brick'
      : style === 'bedesten-dome'
        ? 'painted-dome'
        : style === 'roman-vault'
          ? 'stone-vault'
          : 'timber';
  const vaultPBR = createVaultCeilingPBR(vaultStyle);
  disposables.push(vaultPBR);

  const iznikTex = track(createIznikCeramicTexture());
  const mosaicAmberTex = track(createMosaicGlassTexture('amber'));
  const mosaicRubyTex = track(createMosaicGlassTexture('ruby'));
  const mosaicTurqTex = track(createMosaicGlassTexture('turquoise'));
  const kilimTexA = track(createFabricTexture('kilim-a'));
  const kilimTexB = track(createFabricTexture('kilim-b'));
  const rolledTex = track(createFabricTexture('rolled'));

  const wallMat = track(
    new THREE.MeshStandardMaterial({
      map: wallPBR.map,
      bumpMap: wallPBR.bumpMap,
      bumpScale: style === 'han-atelier' ? 0.025 : 0.055,
      roughnessMap: wallPBR.roughnessMap,
      roughness: 0.9,
      metalness: 0.02,
      color: style === 'han-atelier' ? 0xcab497 : 0xd8cec0,
    })
  );

  const pierMat = track(
    new THREE.MeshStandardMaterial({
      map: trimPBR.map,
      bumpMap: trimPBR.bumpMap,
      bumpScale: 0.06,
      roughnessMap: trimPBR.roughnessMap,
      roughness: 0.85,
      metalness: 0.04,
      color: 0xc2b29c,
    })
  );

  const floorMat = track(
    new THREE.MeshStandardMaterial({
      map: floorPBR.map,
      bumpMap: floorPBR.bumpMap,
      bumpScale: 0.03,
      roughnessMap: floorPBR.roughnessMap,
      roughness: floorStyle === 'marble-inlay' ? 0.28 : floorStyle === 'walnut' ? 0.52 : 0.78,
      metalness: floorStyle === 'marble-inlay' ? 0.14 : 0.04,
    })
  );

  const vaultMat = track(
    new THREE.MeshStandardMaterial({
      map: vaultPBR.map,
      bumpMap: vaultPBR.bumpMap,
      bumpScale: 0.05,
      roughness: 0.88,
      metalness: 0.04,
      side: THREE.DoubleSide,
    })
  );

  const walnutMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x3b2618,
      roughness: 0.62,
      metalness: 0.05,
    })
  );

  const brassMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xcda45e,
      metalness: 0.9,
      roughness: 0.22,
    })
  );

  const copperMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xb8663e,
      metalness: 0.88,
      roughness: 0.26,
    })
  );

  const bronzeMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x221d18,
      metalness: 0.78,
      roughness: 0.36,
    })
  );

  const iznikMat = track(
    new THREE.MeshStandardMaterial({
      map: iznikTex,
      roughness: 0.16,
      metalness: 0.08,
    })
  );

  const kilimMatA = track(new THREE.MeshStandardMaterial({ map: kilimTexA, roughness: 0.92 }));
  const kilimMatB = track(new THREE.MeshStandardMaterial({ map: kilimTexB, roughness: 0.92 }));
  const rolledMat = track(new THREE.MeshStandardMaterial({ map: rolledTex, roughness: 0.9 }));

  const roomW = ROOM_HALF_W * 2;
  const roomL = ROOM_HALF_L * 2;

  // --- Floor & Outer Shell ---
  const floorGeo = track(new THREE.PlaneGeometry(roomW, roomL));
  floorGeo.rotateX(-Math.PI / 2);
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.receiveShadow = true;
  group.add(floorMesh);

  // Side walls (recessed behind projecting piers & arch rings)
  const sideWallGeo = track(new THREE.PlaneGeometry(roomL, ROOM_HEIGHT));
  const leftWall = new THREE.Mesh(sideWallGeo, wallMat);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(-ROOM_HALF_W, ROOM_HEIGHT / 2, 0);
  leftWall.receiveShadow = true;
  group.add(leftWall);

  const rightWall = new THREE.Mesh(sideWallGeo, wallMat);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(ROOM_HALF_W, ROOM_HEIGHT / 2, 0);
  rightWall.receiveShadow = true;
  group.add(rightWall);

  // End walls (North = -Z, South = +Z)
  const endWallGeo = track(new THREE.PlaneGeometry(roomW, ROOM_HEIGHT));
  const northWall = new THREE.Mesh(endWallGeo, wallMat);
  northWall.position.set(0, ROOM_HEIGHT / 2, -ROOM_HALF_L);
  northWall.receiveShadow = true;
  group.add(northWall);

  const southWall = new THREE.Mesh(endWallGeo, wallMat);
  southWall.rotation.y = Math.PI;
  southWall.position.set(0, ROOM_HEIGHT / 2, ROOM_HALF_L);
  southWall.receiveShadow = true;
  group.add(southWall);

  // Stone baseboards
  const bbGeo = track(new THREE.BoxGeometry(0.18, 0.28, roomL));
  const bbL = new THREE.Mesh(bbGeo, pierMat);
  bbL.position.set(-ROOM_HALF_W + 0.09, 0.14, 0);
  const bbR = new THREE.Mesh(bbGeo, pierMat);
  bbR.position.set(ROOM_HALF_W - 0.09, 0.14, 0);
  group.add(bbL, bbR);

  // Projecting 3D stone/brick piers defining 3 true recessed bays along each wall
  const pierXs = [-ROOM_HALF_W + 0.3, ROOM_HALF_W - 0.3];
  const pierZs = [-5.4, -1.8, 1.8, 5.4];
  const pierBodyGeo = track(new THREE.BoxGeometry(0.6, ROOM_HEIGHT - 0.4, 0.56));
  const plinthGeo = track(new THREE.BoxGeometry(0.76, 0.38, 0.72));
  const capitalGeo = track(new THREE.BoxGeometry(0.8, 0.24, 0.76));

  for (const px of pierXs) {
    for (const pz of pierZs) {
      const pier = new THREE.Mesh(pierBodyGeo, pierMat);
      pier.position.set(px, (ROOM_HEIGHT - 0.4) / 2, pz);
      pier.castShadow = true;
      pier.receiveShadow = true;
      const plinth = new THREE.Mesh(plinthGeo, pierMat);
      plinth.position.set(px, 0.19, pz);
      const cap = new THREE.Mesh(capitalGeo, pierMat);
      cap.position.set(px, 3.86, pz);
      group.add(pier, plinth, cap);
    }
  }

  // Curved ExtrudeGeometry Arch Rings seated cleanly atop pier capitals
  const bayZs = [-3.6, 0.0, 3.6];
  const bayArchGeo = track(makeArchRingGeometry(1.48, 1.82, 0.56, 24));
  const bayLintelGeo = track(new THREE.BoxGeometry(0.62, 0.28, roomL));
  for (const side of [-1, 1]) {
    const xPos = side * (ROOM_HALF_W - 0.3);
    const lintel = new THREE.Mesh(bayLintelGeo, pierMat);
    lintel.position.set(xPos, ROOM_HEIGHT - 0.14, 0);
    group.add(lintel);

    for (const bz of bayZs) {
      const arch = new THREE.Mesh(bayArchGeo, pierMat);
      arch.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;
      arch.position.set(xPos, 4.89, bz);
      group.add(arch);
    }
  }

  // --- Ceiling & Vault Architecture per Room ---
  if (style === 'brick-mezzanine') {
    const vaultGeo = track(
      new THREE.CylinderGeometry(ROOM_HALF_W + 0.4, ROOM_HALF_W + 0.4, roomL, 28, 1, true, 0, Math.PI)
    );
    vaultGeo.rotateZ(Math.PI / 2);
    vaultGeo.rotateY(Math.PI / 2);
    const vault = new THREE.Mesh(vaultGeo, vaultMat);
    vault.position.set(0, 3.85, 0);
    vault.scale.set(1, 0.48, 1);
    group.add(vault);

    // Dark-walnut horizontal tie-beams across the brick vault apex (clear of portal signs)
    const beamGeo = track(new THREE.BoxGeometry(roomW - 0.6, 0.22, 0.22));
    for (const bz of pierZs) {
      const beam = new THREE.Mesh(beamGeo, walnutMat);
      beam.position.set(0, 5.62, bz);
      group.add(beam);
    }

    // Twin flanking timber mezzanine balconies framing the South Portal without blocking its sign
    const mezDeckGeo = track(new THREE.BoxGeometry(3.8, 0.24, 2.0));
    const railTopGeo = track(new THREE.BoxGeometry(3.8, 0.08, 0.08));
    const spindleGeo = track(new THREE.CylinderGeometry(0.02, 0.02, 0.88, 6));
    const drapeGeo = track(new THREE.PlaneGeometry(1.42, 1.52));

    for (const side of [-1, 1]) {
      const cx = side * 4.15;
      const mezDeck = new THREE.Mesh(mezDeckGeo, walnutMat);
      mezDeck.position.set(cx, 3.55, ROOM_HALF_L - 1.2);
      const railTop = new THREE.Mesh(railTopGeo, bronzeMat);
      railTop.position.set(cx, 4.44, ROOM_HALF_L - 2.12);
      group.add(mezDeck, railTop);

      for (let sx = -1.6; sx <= 1.6; sx += 0.46) {
        const sp = new THREE.Mesh(spindleGeo, bronzeMat);
        sp.position.set(cx + sx, 4.0, ROOM_HALF_L - 2.12);
        group.add(sp);
      }

      const drape = new THREE.Mesh(drapeGeo, side === -1 ? kilimMatA : kilimMatB);
      drape.rotation.y = Math.PI;
      drape.position.set(cx, 3.7, ROOM_HALF_L - 2.18);
      group.add(drape);
    }
  } else if (style === 'bedesten-dome') {
    // Coffered corner ceiling surround + grand central painted Ottoman dome
    const ringGeo = track(new THREE.PlaneGeometry(roomW, roomL));
    ringGeo.rotateX(Math.PI / 2);
    const flatCeil = new THREE.Mesh(ringGeo, pierMat);
    flatCeil.position.y = ROOM_HEIGHT - 0.1;
    group.add(flatCeil);

    const domeGeo = track(new THREE.SphereGeometry(5.6, 32, 20, 0, Math.PI * 2, 0, Math.PI / 2));
    const dome = new THREE.Mesh(domeGeo, vaultMat);
    dome.position.set(0, 4.1, 0);
    dome.scale.set(1, 0.62, 1.15);
    group.add(dome);

    // Glowing oculus ring at dome apex
    const oculusGeo = track(new THREE.CircleGeometry(1.55, 32));
    oculusGeo.rotateX(Math.PI / 2);
    const oculusMat = track(new THREE.MeshBasicMaterial({ color: 0xffefc9 }));
    glowMats.push(oculusMat);
    const oculus = new THREE.Mesh(oculusGeo, oculusMat);
    oculus.position.set(0, 7.42, 0);
    group.add(oculus);

    // Carved stone cornice molding around dome springline
    const corniceGeo = track(new THREE.TorusGeometry(5.5, 0.18, 12, 36));
    corniceGeo.rotateX(Math.PI / 2);
    const cornice = new THREE.Mesh(corniceGeo, brassMat);
    cornice.position.set(0, 5.55, 0);
    cornice.scale.set(1, 1.08, 1);
    group.add(cornice);
  } else if (style === 'roman-vault') {
    // Deep opus-mixtum Roman barrel vault with heavy stone ribs
    const vaultGeo = track(new THREE.CylinderGeometry(ROOM_HALF_W + 0.3, ROOM_HALF_W + 0.3, roomL, 28, 1, true, 0, Math.PI));
    vaultGeo.rotateZ(Math.PI / 2);
    vaultGeo.rotateY(Math.PI / 2);
    const vault = new THREE.Mesh(vaultGeo, vaultMat);
    vault.position.set(0, 3.65, 0);
    vault.scale.set(1, 0.52, 1);
    group.add(vault);

    const ribGeo = track(makeArchRingGeometry(ROOM_HALF_W - 0.55, ROOM_HALF_W - 0.05, 0.45, 28));
    for (const pz of pierZs) {
      const rib = new THREE.Mesh(ribGeo, pierMat);
      rib.position.set(0, 4.95, pz);
      rib.scale.set(1, 0.55, 1);
      group.add(rib);
    }
  } else {
    // Han Atelier: smoked-walnut plank ceiling with heavy rafters & carved corbels
    const ceilGeo = track(new THREE.PlaneGeometry(roomW, roomL));
    ceilGeo.rotateX(Math.PI / 2);
    const ceil = new THREE.Mesh(ceilGeo, vaultMat);
    ceil.position.y = ROOM_HEIGHT - 0.05;
    group.add(ceil);

    const rafterGeo = track(new THREE.BoxGeometry(roomW - 0.4, 0.34, 0.3));
    const corbelGeo = track(new THREE.BoxGeometry(0.95, 0.45, 0.24));
    for (let z = -6.0; z <= 6.0; z += 2.4) {
      const rafter = new THREE.Mesh(rafterGeo, walnutMat);
      rafter.position.set(0, ROOM_HEIGHT - 0.38, z);
      group.add(rafter);
      for (const side of [-1, 1]) {
        const corbel = new THREE.Mesh(corbelGeo, walnutMat);
        corbel.position.set(side * (ROOM_HALF_W - 0.8), ROOM_HEIGHT - 0.72, z);
        group.add(corbel);
      }
    }
  }

  // --- Lighting Rig (Budget: <= 8 total lights per room) ---
  const hemi = new THREE.HemisphereLight(0xffedd2, 0x3b2a1d, 0.65);
  group.add(hemi);

  const keyDir = new THREE.DirectionalLight(0xffe6c2, 0.45);
  keyDir.position.set(2.0, 7.5, 2.5);
  keyDir.castShadow = true;
  keyDir.shadow.mapSize.set(1024, 1024);
  keyDir.shadow.bias = -0.0008;
  group.add(keyDir);

  // Dark bronze track rails along both walls for rug spotlights
  const railGeo = track(new THREE.CylinderGeometry(0.035, 0.035, roomL - 2.6, 8));
  railGeo.rotateX(Math.PI / 2);
  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(railGeo, bronzeMat);
    rail.position.set(side * (ROOM_HALF_W - 2.15), 4.72, 0);
    group.add(rail);
  }

  // --- Helper builders for Enjoy Istanbul Decorative Props ---
  const addRolledRugRack = (x: number, z: number, rotY: number) => {
    const rack = new THREE.Group();
    rack.position.set(x, 0, z);
    rack.rotation.y = rotY;
    const baseGeo = track(new THREE.BoxGeometry(1.4, 0.14, 0.65));
    const base = new THREE.Mesh(baseGeo, walnutMat);
    base.position.y = 0.07;
    rack.add(base);
    const rollGeo = track(new THREE.CylinderGeometry(0.115, 0.115, 1.85, 14));
    const rollOffsets = [
      [-0.45, 0.1],
      [-0.18, -0.08],
      [0.08, 0.12],
      [0.34, -0.04],
      [0.54, 0.08],
    ];
    rollOffsets.forEach(([ox, oz], idx) => {
      const m = idx % 3 === 0 ? kilimMatA : idx % 3 === 1 ? kilimMatB : rolledMat;
      const roll = new THREE.Mesh(rollGeo, m);
      roll.position.set(ox, 1.0 + (idx % 2) * 0.12, oz);
      roll.rotation.z = (idx - 2) * 0.04;
      roll.castShadow = true;
      rack.add(roll);
    });
    group.add(rack);
  };

  const addSedirBench = (x: number, z: number, rotY: number, length = 2.6) => {
    const sedir = new THREE.Group();
    sedir.position.set(x, 0, z);
    sedir.rotation.y = rotY;
    const frameGeo = track(new THREE.BoxGeometry(0.95, 0.42, length));
    const frame = new THREE.Mesh(frameGeo, walnutMat);
    frame.position.y = 0.21;
    frame.castShadow = true;
    frame.receiveShadow = true;
    sedir.add(frame);

    const cushionGeo = track(new THREE.BoxGeometry(0.88, 0.12, length - 0.1));
    const cushion = new THREE.Mesh(cushionGeo, kilimMatA);
    cushion.position.y = 0.48;
    sedir.add(cushion);

    const pillowGeo = track(new THREE.BoxGeometry(0.24, 0.36, 0.48));
    for (const pz of [-length * 0.33, 0, length * 0.33]) {
      const p = new THREE.Mesh(pillowGeo, Math.abs(pz) > 0.1 ? kilimMatB : kilimMatA);
      p.position.set(-0.28, 0.68, pz);
      p.rotation.z = 0.18;
      sedir.add(p);
    }
    group.add(sedir);
  };

  const addBrassPomegranate = (x: number, y: number, z: number, scale = 1) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.scale.setScalar(scale);
    const body = new THREE.Mesh(track(new THREE.SphereGeometry(0.11, 16, 14)), brassMat);
    body.position.y = 0.11;
    const crown = new THREE.Mesh(track(new THREE.ConeGeometry(0.045, 0.07, 6)), brassMat);
    crown.position.y = 0.23;
    g.add(body, crown);
    group.add(g);
  };

  const addIznikVase = (x: number, y: number, z: number, scale = 1) => {
    const pts = [
      new THREE.Vector2(0.01, 0),
      new THREE.Vector2(0.11, 0),
      new THREE.Vector2(0.19, 0.18),
      new THREE.Vector2(0.17, 0.38),
      new THREE.Vector2(0.075, 0.56),
      new THREE.Vector2(0.115, 0.68),
    ];
    const vaseGeo = track(new THREE.LatheGeometry(pts, 20));
    const vase = new THREE.Mesh(vaseGeo, iznikMat);
    vase.position.set(x, y, z);
    vase.scale.setScalar(scale);
    vase.castShadow = true;
    group.add(vase);
  };

  const addCopperTeaTray = (x: number, y: number, z: number) => {
    const tray = new THREE.Group();
    tray.position.set(x, y, z);
    const disc = new THREE.Mesh(track(new THREE.CylinderGeometry(0.32, 0.29, 0.025, 24)), copperMat);
    tray.add(disc);
    // Double Turkish teapot (çaydanlık)
    const pot = new THREE.Mesh(track(new THREE.SphereGeometry(0.09, 14, 12)), copperMat);
    pot.position.set(-0.08, 0.1, -0.05);
    const topPot = new THREE.Mesh(track(new THREE.SphereGeometry(0.06, 14, 12)), brassMat);
    topPot.position.set(-0.08, 0.21, -0.05);
    tray.add(pot, topPot);
    // Tulip tea glasses with crimson tea
    const glassMat = track(
      new THREE.MeshStandardMaterial({ color: 0x9b2218, roughness: 0.15, metalness: 0.2 })
    );
    const glassGeo = track(new THREE.CylinderGeometry(0.028, 0.024, 0.075, 10));
    for (const [gx, gz] of [
      [0.11, 0.05],
      [0.08, -0.11],
      [0.19, -0.04],
    ]) {
      const g = new THREE.Mesh(glassGeo, glassMat);
      g.position.set(gx, 0.05, gz);
      tray.add(g);
    }
    group.add(tray);
  };

  const addMosaicLanternCluster = (x: number, y: number, z: number, globes = 5) => {
    const cluster = new THREE.Group();
    cluster.position.set(x, y, z);
    const chain = new THREE.Mesh(track(new THREE.CylinderGeometry(0.015, 0.015, 1.4, 6)), brassMat);
    chain.position.y = 0.7;
    cluster.add(chain);
    const cap = new THREE.Mesh(track(new THREE.ConeGeometry(0.32, 0.18, 12)), brassMat);
    cap.position.y = 0.12;
    cluster.add(cap);

    const mats = [mosaicAmberTex, mosaicRubyTex, mosaicTurqTex];
    for (let i = 0; i < globes; i++) {
      const angle = (i / globes) * Math.PI * 2;
      const r = i === 0 ? 0 : 0.28;
      const drop = i === 0 ? -0.92 : -0.45 - (i % 2) * 0.22;
      const cord = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.008, 0.008, Math.abs(drop), 5)),
        brassMat
      );
      cord.position.set(Math.cos(angle) * r, drop / 2, Math.sin(angle) * r);
      cluster.add(cord);

      const gMat = track(
        new THREE.MeshBasicMaterial({ map: mats[i % mats.length], color: 0xffe4b8 })
      );
      glowMats.push(gMat);
      const globe = new THREE.Mesh(track(new THREE.SphereGeometry(0.145, 16, 12)), gMat);
      globe.position.set(Math.cos(angle) * r, drop, Math.sin(angle) * r);
      cluster.add(globe);
    }
    group.add(cluster);
    hangingLanterns.push(cluster);
  };

  // --- Room-Specific Centerpieces & Enjoy Istanbul Artifacts ---
  if (style === 'brick-mezzanine') {
    addRolledRugRack(ROOM_HALF_W - 1.15, 3.6, -Math.PI / 2);
    addRolledRugRack(ROOM_HALF_W - 1.15, -3.6, -Math.PI / 2);
    addSedirBench(0, 0.2, 0, 3.0);
    // Low walnut pedestal with Iznik vase & brass pomegranates
    const ped = new THREE.Mesh(track(new THREE.BoxGeometry(0.75, 0.72, 0.75)), walnutMat);
    ped.position.set(4.5, 0.36, 1.8);
    group.add(ped);
    addIznikVase(4.5, 0.72, 1.8, 0.95);
    addBrassPomegranate(4.28, 0.72, 1.98, 0.85);
    addBrassPomegranate(4.72, 0.72, 1.65, 0.65);

    addMosaicLanternCluster(-2.2, 4.55, -1.8, 3);
    addMosaicLanternCluster(2.2, 4.55, 1.8, 3);

    const p1 = new THREE.PointLight(0xffb45c, 26, 14, 1.6);
    p1.position.set(-2.2, 3.8, -1.8);
    const p2 = new THREE.PointLight(0xffa94d, 24, 14, 1.6);
    p2.position.set(2.2, 3.8, 1.8);
    group.add(p1, p2);
    lanternPoints.push(p1, p2);
  } else if (style === 'bedesten-dome') {
    // Tiered pierced-brass Ottoman chandelier directly below the painted dome
    const chand = new THREE.Group();
    chand.position.set(0, 4.6, 0);
    const stem = new THREE.Mesh(track(new THREE.CylinderGeometry(0.025, 0.025, 2.8, 8)), brassMat);
    stem.position.y = 1.4;
    chand.add(stem);
    const ring1 = new THREE.Mesh(track(new THREE.TorusGeometry(1.15, 0.045, 8, 28)), brassMat);
    ring1.rotation.x = Math.PI / 2;
    const ring2 = new THREE.Mesh(track(new THREE.TorusGeometry(0.68, 0.04, 8, 24)), brassMat);
    ring2.rotation.x = Math.PI / 2;
    ring2.position.y = 0.45;
    chand.add(ring1, ring2);
    const lampMat = track(new THREE.MeshBasicMaterial({ color: 0xffdea0 }));
    glowMats.push(lampMat);
    const orbGeo = track(new THREE.SphereGeometry(0.095, 10, 8));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const orb = new THREE.Mesh(orbGeo, lampMat);
      orb.position.set(Math.cos(a) * 1.15, -0.04, Math.sin(a) * 1.15);
      chand.add(orb);
    }
    group.add(chand);
    hangingLanterns.push(chand);

    // Central low marble-edged showcase podium displaying a floor-laid carpet
    const pod = new THREE.Mesh(track(new THREE.BoxGeometry(3.2, 0.14, 4.2)), pierMat);
    pod.position.set(0, 0.07, -0.2);
    group.add(pod);
    const floorRug = new THREE.Mesh(track(new THREE.PlaneGeometry(2.7, 3.6)), kilimMatA);
    floorRug.rotation.x = -Math.PI / 2;
    floorRug.position.set(0, 0.145, -0.2);
    group.add(floorRug);

    // Carved walnut & mother-of-pearl backgammon/chess game table + chairs
    const tableGroup = new THREE.Group();
    tableGroup.position.set(0, 0, -4.4);
    const tBase = new THREE.Mesh(track(new THREE.CylinderGeometry(0.28, 0.42, 0.72, 8)), walnutMat);
    tBase.position.y = 0.36;
    const tTop = new THREE.Mesh(track(new THREE.BoxGeometry(0.95, 0.07, 0.95)), walnutMat);
    tTop.position.y = 0.75;
    const inlay = new THREE.Mesh(
      track(new THREE.PlaneGeometry(0.76, 0.76)),
      track(new THREE.MeshStandardMaterial({ color: 0xe6dac4, roughness: 0.25, metalness: 0.25 }))
    );
    inlay.rotation.x = -Math.PI / 2;
    inlay.position.y = 0.788;
    tableGroup.add(tBase, tTop, inlay);
    group.add(tableGroup);
    addBrassPomegranate(0.32, 0.785, -4.18, 0.7);
    addIznikVase(-4.6, 0, 3.6, 1.35);
    addIznikVase(4.6, 0, 3.6, 1.35);

    const p1 = new THREE.PointLight(0xffd088, 34, 16, 1.5);
    p1.position.set(0, 4.4, 0);
    const p2 = new THREE.PointLight(0xffe1ae, 20, 14, 1.6);
    p2.position.set(0, 2.2, -4.4);
    group.add(p1, p2);
    lanternPoints.push(p1, p2);
  } else if (style === 'roman-vault') {
    // 3D Upright Wooden Carpet Weaving Loom with warp strings & half-woven kilim
    const loom = new THREE.Group();
    loom.position.set(-4.35, 0, 3.6);
    loom.rotation.y = Math.PI / 3;
    const postGeo = track(new THREE.BoxGeometry(0.14, 2.55, 0.14));
    const lpL = new THREE.Mesh(postGeo, walnutMat);
    lpL.position.set(-0.85, 1.28, 0);
    const lpR = new THREE.Mesh(postGeo, walnutMat);
    lpR.position.set(0.85, 1.28, 0);
    const barGeo = track(new THREE.CylinderGeometry(0.06, 0.06, 1.95, 10));
    barGeo.rotateZ(Math.PI / 2);
    const topBar = new THREE.Mesh(barGeo, walnutMat);
    topBar.position.y = 2.38;
    const botBar = new THREE.Mesh(barGeo, walnutMat);
    botBar.position.y = 0.36;
    const halfKilim = new THREE.Mesh(track(new THREE.PlaneGeometry(1.52, 1.1)), kilimMatA);
    halfKilim.position.set(0, 0.96, 0.02);
    const warpMat = track(new THREE.MeshBasicMaterial({ color: 0xe2d5be }));
    const warpGeo = track(new THREE.CylinderGeometry(0.006, 0.006, 2.0, 4));
    for (let wx = -0.7; wx <= 0.7; wx += 0.1) {
      const w = new THREE.Mesh(warpGeo, warpMat);
      w.position.set(wx, 1.38, 0);
      loom.add(w);
    }
    loom.add(lpL, lpR, topBar, botBar, halfKilim);
    group.add(loom);

    // Stone dye ledge with 4 pigment bowls (madder, indigo, saffron, walnut)
    const ledge = new THREE.Mesh(track(new THREE.BoxGeometry(0.75, 0.78, 2.4)), pierMat);
    ledge.position.set(4.5, 0.39, 3.6);
    group.add(ledge);
    const bowlColors = [0x842022, 0x1d2c44, 0xc4963d, 0x5d402e];
    bowlColors.forEach((col, i) => {
      const bowl = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.14, 0.09, 0.11, 14)),
        copperMat
      );
      bowl.position.set(4.5, 0.84, 2.95 + i * 0.44);
      const pigment = new THREE.Mesh(
        track(new THREE.CircleGeometry(0.125, 14)),
        track(new THREE.MeshStandardMaterial({ color: col, roughness: 0.95 }))
      );
      pigment.rotation.x = -Math.PI / 2;
      pigment.position.set(4.5, 0.896, 2.95 + i * 0.44);
      group.add(bowl, pigment);
    });

    addRolledRugRack(4.6, -3.6, -Math.PI / 2);
    addRolledRugRack(-4.6, -3.6, Math.PI / 2);
    addSedirBench(0, 0.2, 0, 2.6);

    const p1 = new THREE.PointLight(0xffad55, 24, 14, 1.7);
    p1.position.set(-3.2, 3.2, 3.2);
    const p2 = new THREE.PointLight(0xffba6b, 22, 14, 1.7);
    p2.position.set(3.2, 3.2, -0.2);
    group.add(p1, p2);
    lanternPoints.push(p1, p2);
  } else {
    // Han Atelier: multi-globe mosaic glass lantern cluster + sedir + copper tea tray + Iznik plates
    addMosaicLanternCluster(0, 4.75, 0, 6);
    addSedirBench(0, 0.1, 0, 2.8);
    // Low walnut tea table beside sedir with hammered copper tea tray & tulip glasses
    const teaTable = new THREE.Mesh(track(new THREE.BoxGeometry(0.85, 0.42, 0.85)), walnutMat);
    teaTable.position.set(1.35, 0.21, 0.1);
    group.add(teaTable);
    addCopperTeaTray(1.35, 0.43, 0.1);

    // Rolled rug rack & decorative Iznik vases/plates in open East bays
    addRolledRugRack(ROOM_HALF_W - 1.1, 3.6, -Math.PI / 2);
    const plateGeo = track(new THREE.CylinderGeometry(0.32, 0.26, 0.04, 20));
    plateGeo.rotateZ(Math.PI / 2);
    const plate1 = new THREE.Mesh(plateGeo, iznikMat);
    plate1.position.set(ROOM_HALF_W - 0.12, 2.35, -3.6);
    const plate2 = new THREE.Mesh(plateGeo, iznikMat);
    plate2.position.set(ROOM_HALF_W - 0.12, 1.65, -3.15);
    group.add(plate1, plate2);
    addBrassPomegranate(1.35, 0.43, 0.42, 0.72);
    addIznikVase(-4.6, 0, 0, 1.1);

    const p1 = new THREE.PointLight(0xffa742, 30, 16, 1.5);
    p1.position.set(0, 3.9, 0);
    const p2 = new THREE.PointLight(0xffb866, 20, 14, 1.7);
    p2.position.set(3.4, 2.6, -3.6);
    group.add(p1, p2);
    lanternPoints.push(p1, p2);
  }

  // --- Hanging Rugs Inside Recessed Arched Bays ---
  const texLoader = new THREE.TextureLoader();

  roomRugs.forEach((rug) => {
    const isLeft = rug.roomSlot.wall === 'left';
    const wallX = isLeft ? -ROOM_HALF_W : ROOM_HALF_W;
    const inward = isLeft ? 1 : -1;
    const z = getRugBayZ(rug);

    const aspect = rug.widthCm / rug.heightCm;
    const rugH = rug.heightCm >= 260 ? 2.75 : 2.38;
    const rugW = Math.min(2.45, Math.max(1.2, rugH * aspect));
    const centerY = 2.16;

    const rugGroup = new THREE.Group();
    rugGroup.position.set(wallX + inward * 0.16, centerY, z);
    rugGroup.rotation.y = isLeft ? Math.PI / 2 : -Math.PI / 2;
    group.add(rugGroup);

    // Soft ambient shadow halo behind hanging rug
    const shadowMat = track(
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.36 })
    );
    const shadowPlane = new THREE.Mesh(
      track(new THREE.PlaneGeometry(rugW + 0.16, rugH + 0.16)),
      shadowMat
    );
    shadowPlane.position.set(0.03, -0.05, -0.08);
    rugGroup.add(shadowPlane);

    // Sculpted gravity-draped rug mesh
    const rugGeo = track(new THREE.PlaneGeometry(rugW, rugH, 18, 26));
    const rp = rugGeo.attributes.position;
    for (let i = 0; i < rp.count; i++) {
      const px = rp.getX(i);
      const py = rp.getY(i);
      const normY = (py + rugH / 2) / rugH;
      rp.setZ(i, Math.sin(px * 3.1) * 0.016 * (1 - normY) + Math.sin(normY * Math.PI) * 0.012);
    }
    rugGeo.computeVertexNormals();

    const rugMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.86,
        metalness: 0.02,
      })
    );
    const rugMesh = new THREE.Mesh(rugGeo, rugMat);
    rugMesh.userData = { rugId: rug.id };
    rugMesh.castShadow = true;
    rugGroup.add(rugMesh);
    rugHitMeshes.push(rugMesh);

    const loadedTex = texLoader.load(rug.image, (tx) => {
      tx.colorSpace = THREE.SRGBColorSpace;
      tx.anisotropy = Math.min(8, maxAnisotropy);
      rugMat.map = tx;
      if (tx.image instanceof HTMLImageElement) {
        const bump = createWoolBumpFromImage(tx.image);
        track(bump);
        rugMat.bumpMap = bump;
        rugMat.bumpScale = 0.028;
      }
      rugMat.needsUpdate = true;
    });
    track(loadedTex);

    // Brushed brass hanging rod, finials & wall brackets
    const rodGeo = track(new THREE.CylinderGeometry(0.028, 0.028, rugW + 0.36, 16));
    rodGeo.rotateZ(Math.PI / 2);
    const rod = new THREE.Mesh(rodGeo, brassMat);
    rod.position.set(0, rugH / 2 + 0.05, 0);
    rugGroup.add(rod);

    const capGeo = track(new THREE.SphereGeometry(0.044, 12, 12));
    const capL = new THREE.Mesh(capGeo, brassMat);
    capL.position.set(-(rugW / 2 + 0.18), rugH / 2 + 0.05, 0);
    const capR = new THREE.Mesh(capGeo, brassMat);
    capR.position.set(rugW / 2 + 0.18, rugH / 2 + 0.05, 0);
    rugGroup.add(capL, capR);

    const bracketGeo = track(new THREE.BoxGeometry(0.036, 0.045, 0.18));
    const bL = new THREE.Mesh(bracketGeo, brassMat);
    bL.position.set(-(rugW / 2 + 0.02), rugH / 2 + 0.05, -0.07);
    const bR = new THREE.Mesh(bracketGeo, brassMat);
    bR.position.set(rugW / 2 + 0.02, rugH / 2 + 0.05, -0.07);
    rugGroup.add(bL, bR);

    // Illuminated brass-framed museum wall placard (never clipped by projecting pilasters)
    const pTex = createBrassPlacardTexture(rug, opts.locale, opts.tourMode === 'night');
    const pMat = track(new THREE.MeshBasicMaterial({ map: pTex }));
    const pGeo = track(new THREE.PlaneGeometry(0.76, 0.36));
    const placard = new THREE.Mesh(pGeo, pMat);
    placard.userData = { rugId: rug.id };
    if (rugW <= 1.44) {
      // Narrow/medium rug: mount neatly beside rug cleanly inside the ±1.52m bay opening
      const sideX = isLeft ? -1.1 : 1.1;
      placard.position.set(sideX, -0.52, -0.02);
    } else {
      // Wide rug: center gracefully right beneath the rug inside the recessed bay
      placard.position.set(0, -rugH / 2 - 0.24, 0.03);
    }
    rugGroup.add(placard);
    rugHitMeshes.push(placard);
    placardEntries.push({ rug, mat: pMat, tex: pTex });

    // Dedicated warm museum pin-spotlight + soft volumetric haze cone
    const spot = new THREE.SpotLight(0xffe1b0, 16, 10, Math.PI / 4.8, 0.65, 1.35);
    spot.position.set(wallX + inward * 2.15, 4.68, z);
    spot.target.position.set(wallX + inward * 0.14, centerY, z);
    group.add(spot, spot.target);
    rugSpots.push(spot);

    // Subtle light fixture cylinder on track rail
    const fix = new THREE.Mesh(track(new THREE.CylinderGeometry(0.06, 0.08, 0.22, 10)), bronzeMat);
    fix.position.copy(spot.position);
    fix.lookAt(spot.target.position);
    fix.rotateX(Math.PI / 2);
    group.add(fix);

    // Soft feathered additive light beam cone (no hard polygon cutoffs)
    const beamTex = track(createLightBeamTexture());
    const coneMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xffd89e,
        alphaMap: beamTex,
        transparent: true,
        opacity: 0.035,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    volumetricCones.push(coneMat);
    const coneGeo = track(new THREE.ConeGeometry(1.1, 3.2, 24, 1, true));
    const cone = new THREE.Mesh(coneGeo, coneMat);
    cone.position.set(wallX + inward * 1.15, 3.38, z);
    cone.rotation.z = isLeft ? -0.58 : 0.58;
    group.add(cone);
  });

  // --- North (-Z -> nextRoom) & South (+Z -> prevRoom) Portal Archways ---
  const buildPortal = (direction: 'north' | 'south', targetRoom: RoomItem) => {
    const z = direction === 'north' ? -ROOM_HALF_L + 0.14 : ROOM_HALF_L - 0.14;
    const rotY = direction === 'north' ? 0 : Math.PI;
    const pg = new THREE.Group();
    pg.position.set(0, 0, z);
    pg.rotation.y = rotY;

    // Dark recessed doorway depth illuminated softly with warm brass glow
    const portalGlowMat = track(new THREE.MeshBasicMaterial({ color: 0x3b2616 }));
    glowMats.push(portalGlowMat);
    const portalPlane = new THREE.Mesh(track(new THREE.PlaneGeometry(2.35, 3.35)), portalGlowMat);
    portalPlane.position.set(0, 1.68, -0.02);
    portalPlane.userData = { portalRoomId: targetRoom.id };
    pg.add(portalPlane);

    // Golden threshold outline glow inside archway
    const thresholdMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xd2ae6d,
        transparent: true,
        opacity: 0.18,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    volumetricCones.push(thresholdMat);
    const halo = new THREE.Mesh(track(new THREE.PlaneGeometry(2.1, 3.0)), thresholdMat);
    halo.position.set(0, 1.55, 0.03);
    pg.add(halo);

    // Thick stone archway surround pillars & curved arch
    const colGeo = track(new THREE.BoxGeometry(0.46, 3.0, 0.42));
    const colL = new THREE.Mesh(colGeo, pierMat);
    colL.position.set(-1.38, 1.5, 0.12);
    const colR = new THREE.Mesh(colGeo, pierMat);
    colR.position.set(1.38, 1.5, 0.12);
    const pArch = new THREE.Mesh(track(makeArchRingGeometry(1.18, 1.64, 0.42, 24)), pierMat);
    pArch.position.set(0, 3.82, 0.12);
    pg.add(colL, colR, pArch);

    // Room sign lintel above portal arch crown
    const signTex = createPortalSignTexture(
      targetRoom,
      direction === 'north' ? '↑' : '↓',
      opts.locale,
      opts.tourMode === 'night'
    );
    const signMat = track(new THREE.MeshBasicMaterial({ map: signTex }));
    const signMesh = new THREE.Mesh(track(new THREE.PlaneGeometry(2.75, 0.68)), signMat);
    signMesh.position.set(0, 5.08, 0.18);
    signMesh.userData = { portalRoomId: targetRoom.id };
    pg.add(signMesh);

    group.add(pg);
    portalEntries.push({
      targetRoomId: targetRoom.id,
      direction,
      position: new THREE.Vector3(0, 1.6, z),
      hitMesh: portalPlane,
      signMat,
      signTex,
      targetRoom,
    });
  };

  buildPortal('north', nextRoom);
  buildPortal('south', prevRoom);

  // --- Drifting Golden Dust Motes (Soft Glowing Circular Sprites) ---
  const dustCount = 130;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * (roomW - 1.8);
    dustPos[i * 3 + 1] = 0.6 + Math.random() * 4.4;
    dustPos[i * 3 + 2] = (Math.random() - 0.5) * (roomL - 2.0);
  }
  const dustGeo = track(new THREE.BufferGeometry());
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dotTex = track(createSoftDotTexture());
  const dustMat = track(
    new THREE.PointsMaterial({
      color: 0xf6d591,
      map: dotTex,
      size: 0.085,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  group.add(dustPoints);

  const updateTheme = (tourMode: TourMode, locale: Locale) => {
    const isNight = tourMode === 'night';
    for (const p of placardEntries) {
      p.tex.dispose();
      p.tex = createBrassPlacardTexture(p.rug, locale, isNight);
      p.mat.map = p.tex;
      p.mat.needsUpdate = true;
    }
    for (const pe of portalEntries) {
      pe.signTex.dispose();
      pe.signTex = createPortalSignTexture(
        pe.targetRoom,
        pe.direction === 'north' ? '↑' : '↓',
        locale,
        isNight
      );
      pe.signMat.map = pe.signTex;
      pe.signMat.needsUpdate = true;
    }
  };

  const updateAtmosphere = (nightBlend: number, timeSec: number) => {
    // Rich moody historic han at night (nightBlend=1) vs warm sunlit Sultanahmet gallery by day (0)
    hemi.intensity = 1.45 - nightBlend * 0.96;
    hemi.color.setRGB(
      1.0,
      0.95 - nightBlend * 0.14,
      0.88 - nightBlend * 0.25
    );
    keyDir.intensity = 1.25 - nightBlend * 0.85;

    const spotPower = 4.5 + nightBlend * 22;
    for (const s of rugSpots) {
      s.intensity = spotPower;
    }
    const lanternPower = 8 + nightBlend * 26;
    const flicker = 1 + Math.sin(timeSec * 2.1) * 0.035;
    for (const lp of lanternPoints) {
      lp.intensity = lanternPower * flicker;
    }

    for (const cm of volumetricCones) {
      cm.opacity = 0.015 + nightBlend * 0.055;
    }

    dustMat.opacity = 0.18 + nightBlend * 0.34;
    dustPoints.position.y = Math.sin(timeSec * 0.35) * 0.12;
    dustPoints.rotation.y = timeSec * 0.018;

    // Gentle sway on suspended brass/mosaic lanterns
    hangingLanterns.forEach((l, i) => {
      l.rotation.z = Math.sin(timeSec * 0.55 + i * 1.4) * 0.012;
    });
  };

  return {
    group,
    rugHitMeshes,
    portalEntries,
    placardEntries,
    floorMesh,
    lights: { hemi, keyDir, rugSpots, lanternPoints },
    volumetricCones,
    dustPoints,
    hangingLanterns,
    glowMats,
    updateTheme,
    updateAtmosphere,
    dispose: () => {
      placardEntries.forEach((p) => p.tex.dispose());
      portalEntries.forEach((pe) => pe.signTex.dispose());
      disposables.forEach((d) => d.dispose());
    },
  };
}
