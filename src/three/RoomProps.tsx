import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';
import { ContactShadows, RoundedBox } from '@react-three/drei';
import type { Locale, RoomItem, TourMode } from '../types';
import type { LoadedPBRSet } from './assetLoaders';
import { ROOM_HALF_L, ROOM_HALF_W } from './roomConstants';
import {
  createIznikCeramicTexture,
  createMosaicGlassTexture,
  createPortalDepthTexture,
  createPortalSignTexture,
  loadCroppedRugTexture,
  type LoadedPropFabric,
  type PropFabricCrop,
} from './textures';

type PropFabricKey = 'kilimA' | 'kilimB' | 'rolled' | 'loom';

const PROP_FABRIC_CROPS: Record<PropFabricKey, PropFabricCrop> = {
  kilimA: { url: '/rugs/malatya-detail.webp', repeat: [0.76, 0.76], offset: [0.12, 0.12], isKilim: true },
  kilimB: { url: '/rugs/reyhanli-detail.webp', repeat: [0.72, 0.72], offset: [0.14, 0.14], isKilim: true },
  rolled: { url: '/rugs/fethiye-detail.webp', repeat: [0.74, 0.74], offset: [0.13, 0.13], isKilim: true },
  loom: { url: '/rugs/yagcibedir-detail.webp', repeat: [0.8, 0.58], offset: [0.1, 0.21], isKilim: false },
};

interface RoomPropsProps {
  room: RoomItem;
  prevRoom: RoomItem;
  nextRoom: RoomItem;
  walnutPBR: LoadedPBRSet | null;
  locale: Locale;
  tourMode: TourMode;
  roomReady?: boolean;
  onEnterPortal: (roomId: string) => void;
}

export function RoomProps({
  room,
  prevRoom,
  nextRoom,
  walnutPBR,
  locale,
  tourMode,
  roomReady = true,
  onEnterPortal,
}: RoomPropsProps) {
  const { gl, invalidate } = useThree();
  const isNight = tourMode === 'night';
  const style = room.architectureStyle;
  const maxAniso = gl.capabilities.getMaxAnisotropy();

  const textures = useMemo(() => {
    const iznik = createIznikCeramicTexture(maxAniso);
    const mosaicAmber = createMosaicGlassTexture('amber', maxAniso);
    const mosaicRuby = createMosaicGlassTexture('ruby', maxAniso);
    const mosaicTurq = createMosaicGlassTexture('turquoise', maxAniso);
    return { iznik, mosaicAmber, mosaicRuby, mosaicTurq };
  }, [maxAniso]);

  useEffect(() => {
    return () => {
      textures.iznik.dispose();
      textures.mosaicAmber.dispose();
      textures.mosaicRuby.dispose();
      textures.mosaicTurq.dispose();
    };
  }, [textures]);

  const [fabrics, setFabrics] = useState<Partial<Record<PropFabricKey, LoadedPropFabric>>>({});

  useEffect(() => {
    setFabrics({});
    const disposers = (Object.entries(PROP_FABRIC_CROPS) as Array<[PropFabricKey, PropFabricCrop]>).map(
      ([key, crop]) =>
        loadCroppedRugTexture(crop, maxAniso, (fabric) => {
          setFabrics((prev) => ({ ...prev, [key]: fabric }));
        })
    );
    return () => {
      disposers.forEach((dispose) => dispose());
    };
  }, [maxAniso]);

  useEffect(() => {
    if (Object.keys(fabrics).length > 0) invalidate();
  }, [fabrics, invalidate]);

  const northSignTex = useMemo(
    () => createPortalSignTexture(nextRoom, '↑', locale, isNight, maxAniso),
    [nextRoom, locale, isNight, maxAniso]
  );
  const southSignTex = useMemo(
    () => createPortalSignTexture(prevRoom, '↓', locale, isNight, maxAniso),
    [prevRoom, locale, isNight, maxAniso]
  );
  const portalDepthTex = useMemo(
    () => createPortalDepthTexture(isNight, maxAniso),
    [isNight, maxAniso]
  );
  useEffect(() => () => northSignTex.dispose(), [northSignTex]);
  useEffect(() => () => southSignTex.dispose(), [southSignTex]);
  useEffect(() => () => portalDepthTex.dispose(), [portalDepthTex]);

  // Lathe geometry for Iznik ceramic vases
  const vaseGeo = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.01, 0),
      new THREE.Vector2(0.11, 0),
      new THREE.Vector2(0.19, 0.18),
      new THREE.Vector2(0.17, 0.38),
      new THREE.Vector2(0.075, 0.56),
      new THREE.Vector2(0.115, 0.68),
    ];
    return new THREE.LatheGeometry(pts, 28);
  }, []);
  useEffect(() => () => vaseGeo.dispose(), [vaseGeo]);

  const walnutProps = {
    map: walnutPBR?.map ?? null,
    normalMap: walnutPBR?.normalMap ?? null,
    aoMap: walnutPBR?.armMap ?? null,
    roughnessMap: walnutPBR?.armMap ?? null,
    metalnessMap: walnutPBR?.armMap ?? null,
    roughness: 0.72,
    metalness: 0.0,
    color: walnutPBR ? '#b89b82' : '#4a3222',
  };

  const renderRolledRack = (x: number, z: number, rotY: number) => {
    const rolls: Array<[number, number, PropFabricKey]> = [
      [-0.45, 0.1, 'kilimA'],
      [-0.18, -0.08, 'kilimB'],
      [0.08, 0.12, 'rolled'],
      [0.34, -0.04, 'loom'],
      [0.54, 0.08, 'kilimB'],
    ];
    return (
      <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
        <RoundedBox args={[1.42, 0.14, 0.66]} radius={0.018} smoothness={3} position={[0, 0.07, 0]} castShadow receiveShadow>
          <meshStandardMaterial {...walnutProps} />
        </RoundedBox>
        {rolls.map(([ox, oz, key], i) => {
          const fab = fabrics[key];
          return (
            <mesh
              key={i}
              position={[ox, 1.0 + (i % 2) * 0.12, oz]}
              rotation={[0, 0, (i - 2) * 0.035]}
              castShadow
              receiveShadow
            >
              <cylinderGeometry args={[0.115, 0.115, 1.85, 20]} />
              <meshPhysicalMaterial
                key={fab ? `${key}-roll-${i}-loaded` : `${key}-roll-${i}-loading`}
                map={fab?.map ?? null}
                normalMap={fab?.normalMap ?? null}
                roughnessMap={fab?.roughnessMap ?? null}
                color={fab ? '#ffffff' : '#6d3528'}
                roughness={0.92}
                sheen={0.35}
                sheenRoughness={0.8}
                sheenColor="#eadbc4"
              />
            </mesh>
          );
        })}
      </group>
    );
  };

  const renderSedir = (x: number, z: number, length = 2.8) => (
    <group position={[x, 0, z]}>
      {/* Beveled walnut base frame */}
      <RoundedBox args={[0.96, 0.42, length]} radius={0.02} smoothness={3} position={[0, 0.21, 0]} castShadow receiveShadow>
        <meshStandardMaterial {...walnutProps} />
      </RoundedBox>
      {/* Rounded kilim seat cushion */}
      <RoundedBox args={[0.9, 0.14, length - 0.08]} radius={0.045} smoothness={3} position={[0, 0.48, 0]} castShadow receiveShadow>
        <meshPhysicalMaterial
          key={fabrics.kilimA ? 'sedir-seat-loaded' : 'sedir-seat-loading'}
          map={fabrics.kilimA?.map ?? null}
          normalMap={fabrics.kilimA?.normalMap ?? null}
          roughnessMap={fabrics.kilimA?.roughnessMap ?? null}
          color={fabrics.kilimA ? '#ffffff' : '#6d3528'}
          roughness={0.9}
          sheen={0.42}
          sheenRoughness={0.78}
          sheenColor="#f0dfc8"
        />
      </RoundedBox>
      {/* Soft rounded kilim throw pillows (no sharp boxes) */}
      {[-length * 0.33, 0, length * 0.33].map((pz, i) => {
        const fabKey: PropFabricKey = Math.abs(pz) > 0.1 ? 'kilimB' : 'kilimA';
        const fab = fabrics[fabKey];
        return (
          <RoundedBox
            key={i}
            args={[0.24, 0.38, 0.5]}
            radius={0.075}
            smoothness={4}
            position={[-0.27, 0.7, pz]}
            rotation={[0, 0, 0.18]}
            castShadow
            receiveShadow
          >
            <meshPhysicalMaterial
              key={fab ? `${fabKey}-pillow-${i}-loaded` : `${fabKey}-pillow-${i}-loading`}
              map={fab?.map ?? null}
              normalMap={fab?.normalMap ?? null}
              roughnessMap={fab?.roughnessMap ?? null}
              color={fab ? '#ffffff' : '#6d3528'}
              roughness={0.92}
              sheen={0.45}
              sheenRoughness={0.78}
              sheenColor="#f2e4ce"
            />
          </RoundedBox>
        );
      })}
    </group>
  );

  const renderBrassPomegranate = (x: number, y: number, z: number, scale = 1) => (
    <group position={[x, y, z]} scale={scale}>
      <mesh position={[0, 0.11, 0]} castShadow>
        <sphereGeometry args={[0.11, 24, 20]} />
        <meshStandardMaterial color="#cca258" metalness={1} roughness={0.28} />
      </mesh>
      <mesh position={[0, 0.23, 0]} castShadow>
        <coneGeometry args={[0.045, 0.07, 8]} />
        <meshStandardMaterial color="#cca258" metalness={1} roughness={0.32} />
      </mesh>
    </group>
  );

  const renderIznikVase = (x: number, y: number, z: number, scale = 1) => (
    <mesh geometry={vaseGeo} position={[x, y, z]} scale={scale} castShadow receiveShadow>
      <meshPhysicalMaterial
        map={textures.iznik}
        roughness={0.18}
        metalness={0.02}
        clearcoat={0.88}
        clearcoatRoughness={0.08}
      />
    </mesh>
  );

  const renderMosaicCluster = (x: number, y: number, z: number, globes = 5) => {
    const texList = [textures.mosaicAmber, textures.mosaicRuby, textures.mosaicTurq];
    return (
      <group position={[x, y, z]}>
        <mesh position={[0, 0.7, 0]}>
          <cylinderGeometry args={[0.015, 0.015, 1.4, 8]} />
          <meshStandardMaterial color="#cca35c" metalness={1} roughness={0.34} />
        </mesh>
        <mesh position={[0, 0.12, 0]} castShadow>
          <coneGeometry args={[0.32, 0.18, 18]} />
          <meshStandardMaterial color="#b58d4b" metalness={1} roughness={0.36} />
        </mesh>
        {Array.from({ length: globes }).map((_, i) => {
          const a = (i / globes) * Math.PI * 2;
          const r = i === 0 ? 0 : 0.28;
          const drop = i === 0 ? -0.92 : -0.45 - (i % 2) * 0.22;
          const gTex = texList[i % texList.length];
          return (
            <group key={i}>
              <mesh position={[Math.cos(a) * r, drop / 2, Math.sin(a) * r]}>
                <cylinderGeometry args={[0.008, 0.008, Math.abs(drop), 6]} />
                <meshStandardMaterial color="#c49a55" metalness={1} roughness={0.36} />
              </mesh>
              <mesh position={[Math.cos(a) * r, drop, Math.sin(a) * r]}>
                <sphereGeometry args={[0.145, 22, 18]} />
                <meshPhysicalMaterial
                  map={gTex}
                  emissiveMap={gTex}
                  emissive="#ffcf88"
                  emissiveIntensity={isNight ? 1.85 : 0.45}
                  roughness={0.22}
                  clearcoat={0.65}
                  toneMapped={false}
                />
              </mesh>
            </group>
          );
        })}
      </group>
    );
  };

  const renderPortalSignAndHit = (
    direction: 'north' | 'south',
    targetRoom: RoomItem,
    signTex: THREE.CanvasTexture
  ) => {
    const z = direction === 'north' ? -ROOM_HALF_L + 0.14 : ROOM_HALF_L - 0.14;
    const rotY = direction === 'north' ? 0 : Math.PI;
    const onPortalClick = (e: { stopPropagation: () => void }) => {
      e.stopPropagation();
      onEnterPortal(targetRoom.id);
    };
    return (
      <group position={[0, 0, z]} rotation={[0, rotY, 0]}>
        {/* Recessed doorway panel with architectural corridor depth texture */}
        <mesh position={[0, 1.66, 0.002]} userData={{ portalRoomId: targetRoom.id }} onClick={onPortalClick}>
          <planeGeometry args={[2.32, 3.3]} />
          <meshStandardMaterial
            map={portalDepthTex}
            emissiveMap={portalDepthTex}
            emissive="#ffdfa8"
            emissiveIntensity={isNight ? 0.7 : 0.55}
            roughness={0.85}
          />
        </mesh>

        {/* 15 cm deep walnut doorway casing & brushed-bronze threshold */}
        <RoundedBox args={[0.12, 3.3, 0.15]} radius={0.012} smoothness={2} position={[-1.21, 1.65, 0.075]} castShadow receiveShadow>
          <meshStandardMaterial {...walnutProps} />
        </RoundedBox>
        <RoundedBox args={[0.12, 3.3, 0.15]} radius={0.012} smoothness={2} position={[1.21, 1.65, 0.075]} castShadow receiveShadow>
          <meshStandardMaterial {...walnutProps} />
        </RoundedBox>
        <RoundedBox args={[2.54, 0.14, 0.15]} radius={0.012} smoothness={2} position={[0, 3.37, 0.075]} castShadow receiveShadow>
          <meshStandardMaterial {...walnutProps} />
        </RoundedBox>
        <RoundedBox args={[2.3, 0.022, 0.15]} radius={0.005} smoothness={2} position={[0, 0.011, 0.075]} receiveShadow>
          <meshStandardMaterial color="#8f7245" metalness={0.85} roughness={0.35} />
        </RoundedBox>

        {/* Beveled bronze portal sign lintel with subtle museum backlighting */}
        <group position={[0, 5.06, 0.2]} onClick={onPortalClick}>
          <RoundedBox args={[2.82, 0.74, 0.05]} radius={0.015} smoothness={2} position={[0, 0, -0.03]} castShadow>
            <meshStandardMaterial color="#251d16" metalness={0.9} roughness={0.38} />
          </RoundedBox>
          <mesh position={[0, 0, 0.002]} userData={{ portalRoomId: targetRoom.id }}>
            <planeGeometry args={[2.74, 0.67]} />
            <meshStandardMaterial
              map={signTex}
              emissiveMap={signTex}
              emissive="#f4e6cf"
              emissiveIntensity={isNight ? 0.42 : 0.18}
              roughness={0.55}
              metalness={0.14}
            />
          </mesh>
        </group>
      </group>
    );
  };

  return (
    <group>
      {/* Grounding ContactShadows under pedestals, sedirs, vases, racks & tables */}
      {roomReady && (
        <ContactShadows
          key={room.id}
          position={[0, 0.005, 0]}
          opacity={isNight ? 0.42 : 0.30}
          scale={12.2}
          blur={2.4}
          far={0.95}
          resolution={256}
          frames={2}
          color="#0e0a07"
        />
      )}

      {/* Interactive North & South Chamber Portals */}
      {renderPortalSignAndHit('north', nextRoom, northSignTex)}
      {renderPortalSignAndHit('south', prevRoom, southSignTex)}

      {style === 'brick-mezzanine' && (
        <group>
          {renderRolledRack(ROOM_HALF_W - 1.15, 3.6, -Math.PI / 2)}
          {renderRolledRack(ROOM_HALF_W - 1.15, -3.6, -Math.PI / 2)}
          {renderSedir(0, 0.2, 3.0)}
          {/* Iznik vase & brass pomegranates sitting cleanly atop the Blender beveled walnut pedestal at (4.5, 0.72, 1.8) */}
          {renderIznikVase(4.5, 0.72, 1.8, 0.95)}
          {renderBrassPomegranate(4.28, 0.72, 1.98, 0.85)}
          {renderBrassPomegranate(4.72, 0.72, 1.65, 0.65)}
          {/* Draped kilim runners on flanking mezzanine balconies */}
          {[-1, 1].map((side) => {
            const fabKey: PropFabricKey = side === -1 ? 'kilimA' : 'kilimB';
            const fab = fabrics[fabKey];
            return (
              <mesh
                key={side}
                position={[side * 4.15, 3.7, ROOM_HALF_L - 2.18]}
                rotation={[0, Math.PI, 0]}
                castShadow
              >
                <planeGeometry args={[1.42, 1.52]} />
                <meshPhysicalMaterial
                  key={fab ? `${fabKey}-runner-${side}-loaded` : `${fabKey}-runner-${side}-loading`}
                  map={fab?.map ?? null}
                  normalMap={fab?.normalMap ?? null}
                  roughnessMap={fab?.roughnessMap ?? null}
                  color={fab ? '#ffffff' : '#6d3528'}
                  roughness={0.92}
                  sheen={0.35}
                  side={THREE.DoubleSide}
                />
              </mesh>
            );
          })}
          {renderMosaicCluster(-2.2, 4.55, -1.8, 3)}
          {renderMosaicCluster(2.2, 4.55, 1.8, 3)}
        </group>
      )}

      {style === 'bedesten-dome' && (
        <group>
          {/* Brushed-brass architectural dome springline collar visible from spawn view */}
          <mesh position={[0, 4.35, -0.2]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[4.1, 0.065, 16, 48]} />
            <meshStandardMaterial color="#d6ad60" metalness={1} roughness={0.28} />
          </mesh>

          {/* Tiered brushed-brass Ottoman chandelier */}
          <group position={[0, 4.25, 0]}>
            <mesh position={[0, 1.4, 0]}>
              <cylinderGeometry args={[0.024, 0.024, 2.8, 12]} />
              <meshStandardMaterial color="#cca35c" metalness={1} roughness={0.32} />
            </mesh>
            <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
              <torusGeometry args={[1.15, 0.045, 14, 36]} />
              <meshStandardMaterial color="#cca35c" metalness={1} roughness={0.3} />
            </mesh>
            <mesh position={[0, 0.45, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <torusGeometry args={[0.68, 0.04, 14, 32]} />
              <meshStandardMaterial color="#cca35c" metalness={1} roughness={0.3} />
            </mesh>
            {Array.from({ length: 8 }).map((_, i) => {
              const a = (i / 8) * Math.PI * 2;
              return (
                <mesh key={i} position={[Math.cos(a) * 1.15, -0.05, Math.sin(a) * 1.15]}>
                  <sphereGeometry args={[0.095, 16, 12]} />
                  <meshStandardMaterial
                    color="#fff0cc"
                    emissive="#ffd18a"
                    emissiveIntensity={isNight ? 2.1 : 0.45}
                    roughness={0.18}
                    toneMapped={false}
                  />
                </mesh>
              );
            })}
          </group>

          {/* Glowing dome oculus sky cap */}
          <mesh position={[0, 7.12, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <circleGeometry args={[1.7, 36]} />
            <meshStandardMaterial
              color="#fff4e0"
              emissive={isNight ? '#ffdfa8' : '#e8f0ff'}
              emissiveIntensity={isNight ? 0.55 : 1.45}
              roughness={0.9}
              toneMapped={false}
            />
          </mesh>

          {/* Showcase carpet laid atop Blender beveled stone podium (y=0.15) */}
          <mesh position={[0, 0.156, -0.2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[2.72, 3.62]} />
            <meshPhysicalMaterial
              key={fabrics.kilimA ? 'podium-carpet-loaded' : 'podium-carpet-loading'}
              map={fabrics.kilimA?.map ?? null}
              normalMap={fabrics.kilimA?.normalMap ?? null}
              roughnessMap={fabrics.kilimA?.roughnessMap ?? null}
              color={fabrics.kilimA ? '#ffffff' : '#6d3528'}
              roughness={0.9}
              sheen={0.45}
              sheenRoughness={0.75}
            />
          </mesh>

          {/* Beveled walnut & mother-of-pearl game table */}
          <group position={[0, 0, -4.4]}>
            <mesh position={[0, 0.36, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.28, 0.42, 0.72, 12]} />
              <meshStandardMaterial {...walnutProps} />
            </mesh>
            <RoundedBox args={[0.96, 0.075, 0.96]} radius={0.015} smoothness={3} position={[0, 0.755, 0]} castShadow receiveShadow>
              <meshStandardMaterial {...walnutProps} />
            </RoundedBox>
            <RoundedBox args={[0.76, 0.012, 0.76]} radius={0.004} smoothness={2} position={[0, 0.796, 0]} receiveShadow>
              <meshPhysicalMaterial color="#e6dac4" roughness={0.26} metalness={0.18} clearcoat={0.62} clearcoatRoughness={0.14} />
            </RoundedBox>
          </group>
          {renderBrassPomegranate(0.32, 0.802, -4.18, 0.7)}
          {renderIznikVase(-4.6, 0, 3.6, 1.35)}
          {renderIznikVase(4.6, 0, 3.6, 1.35)}
        </group>
      )}

      {style === 'roman-vault' && (
        <group>
          {/* Beveled upright wooden carpet weaving loom with lit warp threads */}
          <group position={[-4.35, 0, 3.6]} rotation={[0, Math.PI / 3, 0]}>
            <RoundedBox args={[0.14, 2.55, 0.14]} radius={0.016} smoothness={2} position={[-0.85, 1.28, 0]} castShadow>
              <meshStandardMaterial {...walnutProps} />
            </RoundedBox>
            <RoundedBox args={[0.14, 2.55, 0.14]} radius={0.016} smoothness={2} position={[0.85, 1.28, 0]} castShadow>
              <meshStandardMaterial {...walnutProps} />
            </RoundedBox>
            <mesh position={[0, 2.38, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.06, 0.06, 1.95, 16]} />
              <meshStandardMaterial {...walnutProps} />
            </mesh>
            <mesh position={[0, 0.36, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.06, 0.06, 1.95, 16]} />
              <meshStandardMaterial {...walnutProps} />
            </mesh>
            <mesh position={[0, 0.96, 0.02]} castShadow>
              <planeGeometry args={[1.52, 1.1]} />
              <meshPhysicalMaterial
                key={fabrics.loom ? 'loom-fabric-loaded' : 'loom-fabric-loading'}
                map={fabrics.loom?.map ?? null}
                normalMap={fabrics.loom?.normalMap ?? null}
                roughnessMap={fabrics.loom?.roughnessMap ?? null}
                color={fabrics.loom ? '#ffffff' : '#6d3528'}
                roughness={0.92}
                sheen={0.35}
                side={THREE.DoubleSide}
              />
            </mesh>
            {Array.from({ length: 15 }).map((_, i) => (
              <mesh key={i} position={[-0.7 + i * 0.1, 1.38, 0]}>
                <cylinderGeometry args={[0.006, 0.006, 2.0, 6]} />
                <meshStandardMaterial color="#d8cab2" roughness={0.94} />
              </mesh>
            ))}
          </group>

          {/* 4 hammered copper pigment bowls resting atop Blender beveled stone dye ledge (y=0.78) */}
          {[0x842022, 0x1d2c44, 0xc4963d, 0x5d402e].map((col, i) => (
            <group key={col} position={[4.5, 0.78, 2.95 + i * 0.44]}>
              <mesh position={[0, 0.055, 0]} castShadow>
                <cylinderGeometry args={[0.14, 0.09, 0.11, 20]} />
                <meshStandardMaterial color="#ba6840" metalness={1} roughness={0.28} />
              </mesh>
              <mesh position={[0, 0.112, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <circleGeometry args={[0.124, 20]} />
                <meshStandardMaterial color={col} roughness={0.96} />
              </mesh>
            </group>
          ))}

          {renderRolledRack(4.6, -3.6, -Math.PI / 2)}
          {renderRolledRack(-4.6, -3.6, Math.PI / 2)}
          {renderSedir(0, 0.2, 2.6)}
        </group>
      )}

      {style === 'han-atelier' && (
        <group>
          {renderMosaicCluster(0, 4.75, 0, 6)}
          {renderSedir(0, 0.1, 2.8)}
          {/* Beveled walnut tea table + hammered copper tea tray & tulip glasses */}
          <RoundedBox args={[0.86, 0.42, 0.86]} radius={0.018} smoothness={3} position={[1.35, 0.21, 0.1]} castShadow receiveShadow>
            <meshStandardMaterial {...walnutProps} />
          </RoundedBox>
          <group position={[1.35, 0.432, 0.1]}>
            <mesh castShadow receiveShadow>
              <cylinderGeometry args={[0.32, 0.29, 0.025, 32]} />
              <meshStandardMaterial color="#bc6941" metalness={1} roughness={0.28} />
            </mesh>
            <mesh position={[-0.08, 0.1, -0.05]} castShadow>
              <sphereGeometry args={[0.09, 20, 16]} />
              <meshStandardMaterial color="#bc6941" metalness={1} roughness={0.26} />
            </mesh>
            <mesh position={[-0.08, 0.21, -0.05]} castShadow>
              <sphereGeometry args={[0.06, 18, 14]} />
              <meshStandardMaterial color="#cca35c" metalness={1} roughness={0.3} />
            </mesh>
            {[
              [0.11, 0.05],
              [0.08, -0.11],
              [0.19, -0.04],
            ].map(([gx, gz], i) => (
              <mesh key={i} position={[gx, 0.05, gz]} castShadow>
                <cylinderGeometry args={[0.028, 0.024, 0.075, 14]} />
                <meshPhysicalMaterial
                  color="#9e1d16"
                  roughness={0.08}
                  transmission={0.55}
                  thickness={0.08}
                  ior={1.48}
                />
              </mesh>
            ))}
          </group>
          {renderBrassPomegranate(1.35, 0.422, 0.42, 0.72)}
          {renderRolledRack(ROOM_HALF_W - 1.1, 3.6, -Math.PI / 2)}
          {[
            [ROOM_HALF_W - 0.12, 2.35, -3.6],
            [ROOM_HALF_W - 0.12, 1.65, -3.15],
          ].map(([px, py, pz], i) => (
            <mesh key={i} position={[px, py, pz]} rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.32, 0.26, 0.04, 28]} />
              <meshPhysicalMaterial
                map={textures.iznik}
                roughness={0.18}
                clearcoat={0.88}
                clearcoatRoughness={0.08}
              />
            </mesh>
          ))}
          {renderIznikVase(-4.6, 0, 0, 1.1)}
        </group>
      )}
    </group>
  );
}
