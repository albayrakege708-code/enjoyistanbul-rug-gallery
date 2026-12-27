import type { RoomArchitectureStyle, RugItem } from '../types';

export const ROOM_HALF_W = 6.8;
export const ROOM_HALF_L = 8.2;
export const ROOM_HEIGHT = 5.8;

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

export type RoomMaterialSlot = 'wall' | 'pier' | 'vault' | 'wood' | 'brass' | 'bronze';

export const ROOM_PRIM_SLOTS: Record<string, RoomMaterialSlot[]> = {
  'yoruk-chamber': ['wall', 'pier', 'vault', 'wood', 'bronze'],
  'palace-salon': ['wall', 'pier', 'vault', 'brass', 'bronze'],
  'kilim-vault': ['wall', 'pier', 'vault', 'bronze'],
  'highland-han': ['wall', 'pier', 'wood', 'bronze'],
};

export interface RoomPBRRecipe {
  wall: string;
  pier: string;
  floor: string;
  floorRepeat: [number, number];
  floorRoughness: number;
  floorReflectStrength: number;
  floorMirror: number;
  useFloorRoughnessMap: boolean;
  floorTintNight: string;
  floorTintDay: string;
  floorEmissiveNight: number;
  floorEmissiveDay: number;
  wallTint: string;
  pierTint: string;
  wallNormalScale: number;
}

export const ROOM_PBR_RECIPES: Record<RoomArchitectureStyle, RoomPBRRecipe> = {
  'brick-mezzanine': {
    wall: 'castle_brick_02_red',
    pier: 'byzantine_stone_wall',
    floor: 'brick_villa_floor',
    floorRepeat: [4.5, 5.5],
    floorRoughness: 0.74,
    floorReflectStrength: 0.85,
    floorMirror: 0.14,
    useFloorRoughnessMap: true,
    floorTintNight: '#fff6ee',
    floorTintDay: '#ffffff',
    floorEmissiveNight: 0.24,
    floorEmissiveDay: 0.36,
    wallTint: '#f5e4d6',
    pierTint: '#efe5d8',
    wallNormalScale: 1.0,
  },
  'bedesten-dome': {
    wall: 'large_sandstone_blocks',
    pier: 'large_sandstone_blocks',
    floor: 'marble_tiles',
    floorRepeat: [3.5, 4.2],
    floorRoughness: 0.62,
    floorReflectStrength: 0.95,
    floorMirror: 0.26,
    useFloorRoughnessMap: true,
    floorTintNight: '#f4ede4',
    floorTintDay: '#ffffff',
    floorEmissiveNight: 0.16,
    floorEmissiveDay: 0.26,
    wallTint: '#f7f1e6',
    pierTint: '#f0e8dc',
    wallNormalScale: 0.95,
  },
  'roman-vault': {
    wall: 'byzantine_stone_wall',
    pier: 'castle_brick_02_red',
    floor: 'concrete_floor_02',
    floorRepeat: [4.5, 5.5],
    floorRoughness: 0.72,
    floorReflectStrength: 0.82,
    floorMirror: 0.18,
    useFloorRoughnessMap: true,
    floorTintNight: '#eee7de',
    floorTintDay: '#faf6f0',
    floorEmissiveNight: 0.18,
    floorEmissiveDay: 0.28,
    wallTint: '#f2e9de',
    pierTint: '#f2ddd0',
    wallNormalScale: 0.9,
  },
  'han-atelier': {
    wall: 'clay_plaster',
    pier: 'large_sandstone_blocks',
    floor: 'herringbone_parquet',
    floorRepeat: [6, 7],
    floorRoughness: 0.68,
    floorReflectStrength: 0.86,
    floorMirror: 0.2,
    useFloorRoughnessMap: false,
    floorTintNight: '#f6eadb',
    floorTintDay: '#fff8ef',
    floorEmissiveNight: 0.18,
    floorEmissiveDay: 0.28,
    wallTint: '#f5ece0',
    pierTint: '#efe6da',
    wallNormalScale: 0.55,
  },
};
