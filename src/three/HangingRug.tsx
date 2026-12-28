import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import type { Locale, RugItem, TourMode } from '../types';
import { getRugBayZ, ROOM_HALF_W } from './roomConstants';
import { createBrassPlacardTexture, createRugWeaveMaps } from './textures';

interface HangingRugProps {
  rug: RugItem;
  locale: Locale;
  tourMode: TourMode;
  highQuality: boolean;
  onSelectRug: (rugId: string) => void;
}

export function HangingRug({ rug, locale, tourMode, highQuality: _highQuality, onSelectRug }: HangingRugProps) {
  const { gl, invalidate } = useThree();
  const isNight = tourMode === 'night';
  const isLeft = rug.roomSlot.wall === 'left';
  const wallX = isLeft ? -ROOM_HALF_W : ROOM_HALF_W;
  const inward = isLeft ? 1 : -1;
  const z = getRugBayZ(rug);

  const aspect = rug.widthCm / rug.heightCm;
  const rugH = rug.heightCm >= 260 ? 2.75 : 2.38;
  const rugW = Math.min(2.45, Math.max(1.2, rugH * aspect));
  const centerY = 2.16;

  const [rugMaps, setRugMaps] = useState<{
    map: THREE.Texture;
    normalMap: THREE.CanvasTexture;
    roughnessMap: THREE.CanvasTexture;
  } | null>(null);

  const spotRef = useRef<THREE.SpotLight>(null);
  const targetRef = useRef<THREE.Object3D>(null);
  const fixtureRef = useRef<THREE.Mesh>(null);

  const maxAniso = gl.capabilities.getMaxAnisotropy();
  const normalScale = useMemo(
    () =>
      new THREE.Vector2(
        rug.category === 'kilim' ? 0.85 : 1.25,
        rug.category === 'kilim' ? 0.85 : 1.25
      ),
    [rug.category]
  );

  // Load real rug albedo (sRGB + maxAnisotropy) + generate 512px Sobel linear normal & roughness maps
  useEffect(() => {
    let cancelled = false;
    let disposeWeave: (() => void) | null = null;
    setRugMaps(null);
    const loader = new THREE.TextureLoader();
    const tex = loader.load(rug.image, (loaded) => {
      if (cancelled) return;
      loaded.colorSpace = THREE.SRGBColorSpace;
      loaded.anisotropy = maxAniso;
      loaded.needsUpdate = true;

      if (loaded.image instanceof HTMLImageElement) {
        const weave = createRugWeaveMaps(loaded.image, maxAniso, rug.category === 'kilim');
        disposeWeave = weave.dispose;
        setRugMaps({
          map: loaded,
          normalMap: weave.normalMap,
          roughnessMap: weave.roughnessMap,
        });
      }
    });
    return () => {
      cancelled = true;
      tex.dispose();
      disposeWeave?.();
    };
  }, [rug.image, rug.category, maxAniso]);

  // Trigger shadow update & frame render only AFTER React commits the newly keyed material
  useEffect(() => {
    if (!rugMaps) return;
    gl.shadowMap.needsUpdate = true;
    invalidate();
  }, [rugMaps, gl, invalidate]);

  // Sculpted gravity-draped rug surface with solid backing thickness
  const rugGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(rugW, rugH, 24, 32);
    const rp = geo.attributes.position;
    for (let i = 0; i < rp.count; i++) {
      const px = rp.getX(i);
      const py = rp.getY(i);
      const normY = (py + rugH / 2) / rugH;
      const drape = Math.sin(px * 3.1) * 0.015 * (1 - normY) + Math.sin(normY * Math.PI) * 0.011;
      rp.setZ(i, drape);
    }
    geo.computeVertexNormals();
    return geo;
  }, [rugW, rugH]);

  useEffect(() => () => rugGeo.dispose(), [rugGeo]);

  // Lit museum wall placard texture (max anisotropy, SRGB albedo)
  const placardTex = useMemo(
    () => createBrassPlacardTexture(rug, locale, isNight, maxAniso),
    [rug, locale, isNight, maxAniso]
  );
  useEffect(() => () => placardTex.dispose(), [placardTex]);

  // Attach SpotLight target cleanly and orient track spotlight housing
  useEffect(() => {
    if (spotRef.current && targetRef.current) {
      spotRef.current.target = targetRef.current;
      spotRef.current.target.updateMatrixWorld();
    }
    if (fixtureRef.current && targetRef.current) {
      fixtureRef.current.lookAt(targetRef.current.position);
      fixtureRef.current.rotateX(Math.PI / 2);
    }
  }, [z, wallX, inward, centerY]);

  const spotPos: [number, number, number] = [wallX + inward * 2.15, 4.68, z];
  const targetPos: [number, number, number] = [wallX + inward * 0.16, centerY, z];
  const placardOffset: [number, number, number] =
    rugW <= 1.44 ? [isLeft ? -1.1 : 1.1, -0.52, -0.02] : [0, -rugH / 2 - 0.24, 0.03];

  const handleClick = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    onSelectRug(rug.id);
  };

  return (
    <group>
      {/* Dynamic museum warm white spotlight (~3200K, #ffd9b0, angle 0.42, penumbra 0.82, decay 2) */}
      <object3D ref={targetRef} position={targetPos} />
      <spotLight
        ref={spotRef}
        position={spotPos}
        color="#ffd9b0"
        intensity={isNight ? 46 : 32}
        angle={0.44}
        penumbra={0.82}
        decay={2}
        distance={9.5}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0003}
        shadow-normalBias={0.025}
        shadow-radius={4}
      />

      {/* Beveled track-rail spotlight housing & subtle glowing lens */}
      <mesh ref={fixtureRef} position={spotPos} castShadow>
        <cylinderGeometry args={[0.055, 0.075, 0.22, 16]} />
        <meshStandardMaterial color="#1f1a16" metalness={1} roughness={0.36} />
      </mesh>

      {/* Hanging rug assembly inside recessed bay */}
      <group
        position={[wallX + inward * 0.16, centerY, z]}
        rotation={[0, isLeft ? Math.PI / 2 : -Math.PI / 2, 0]}
      >
        {/* Sculpted hand-knotted wool mesh with physical sheen & linear Sobel weave maps */}
        <mesh
          geometry={rugGeo}
          castShadow
          receiveShadow
          userData={{ rugId: rug.id }}
          onClick={handleClick}
        >
          <meshPhysicalMaterial
            key={rugMaps ? `${rug.id}-loaded` : `${rug.id}-loading`}
            map={rugMaps?.map ?? null}
            normalMap={rugMaps?.normalMap ?? null}
            normalScale={normalScale}
            roughnessMap={rugMaps?.roughnessMap ?? null}
            roughness={0.9}
            metalness={0.0}
            sheen={0.5}
            sheenRoughness={0.72}
            sheenColor="#f3e5cf"
            color={rugMaps ? '#ffffff' : '#6e5e4e'}
          />
        </mesh>

        {/* Backing thickness board behind rug so side angles look substantial */}
        <mesh position={[0, 0, -0.012]} castShadow receiveShadow>
          <planeGeometry args={[rugW, rugH]} />
          <meshStandardMaterial color="#2c241e" roughness={0.96} side={THREE.BackSide} />
        </mesh>

        {/* Brushed brass hanging rod (metalness 1, roughness 0.32) */}
        <mesh position={[0, rugH / 2 + 0.05, 0.005]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.026, 0.026, rugW + 0.36, 20]} />
          <meshStandardMaterial color="#cca35c" metalness={1} roughness={0.32} />
        </mesh>

        {/* Finials */}
        {[-1, 1].map((dir) => (
          <group key={dir}>
            <mesh position={[dir * (rugW / 2 + 0.18), rugH / 2 + 0.05, 0.005]} castShadow>
              <sphereGeometry args={[0.044, 18, 16]} />
              <meshStandardMaterial color="#cca35c" metalness={1} roughness={0.3} />
            </mesh>
            {/* Beveled wall mounting brackets (zero sharp corners) */}
            <RoundedBox
              args={[0.038, 0.048, 0.19]}
              radius={0.008}
              smoothness={2}
              position={[dir * (rugW / 2 + 0.02), rugH / 2 + 0.05, -0.075]}
              castShadow
            >
              <meshStandardMaterial color="#b9904c" metalness={1} roughness={0.36} />
            </RoundedBox>
          </group>
        ))}

        {/* Lit museum wall placard on beveled bronze backing */}
        <group position={placardOffset} onClick={handleClick}>
          <RoundedBox args={[0.78, 0.38, 0.026]} radius={0.006} smoothness={2} position={[0, 0, -0.015]} castShadow receiveShadow>
            <meshStandardMaterial color="#2a221b" metalness={0.85} roughness={0.38} />
          </RoundedBox>
          <mesh position={[0, 0, 0.001]} receiveShadow userData={{ rugId: rug.id }}>
            <planeGeometry args={[0.75, 0.355]} />
            <meshStandardMaterial
              map={placardTex}
              emissiveMap={placardTex}
              emissive="#efe3ce"
              emissiveIntensity={isNight ? 0.18 : 0.04}
              roughness={0.94}
              metalness={0.0}
              envMapIntensity={0.25}
            />
          </mesh>
        </group>
      </group>
    </group>
  );
}
