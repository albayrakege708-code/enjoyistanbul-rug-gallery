#!/usr/bin/env bash
set -euo pipefail

TOKTX="${TOKTX_BIN:-/tmp/ktx-tools/usr/bin/toktx}"
export LD_LIBRARY_PATH="/tmp/ktx-tools/usr/lib:/tmp/ktx-tools/usr/lib/x86_64-linux-gnu:${LD_LIBRARY_PATH:-}"

SRC_DIR="assets_src/pbr"
OUT_DIR="public/textures/pbr"
mkdir -p "$OUT_DIR"

SETS=(
  castle_brick_02_red
  brick_villa_floor
  large_sandstone_blocks
  marble_tiles
  byzantine_stone_wall
  concrete_floor_02
  clay_plaster
  herringbone_parquet
  american_walnut_veneer
)

for name in "${SETS[@]}"; do
  echo "Encoding KTX2 set: $name"
  # Albedo / BaseColor -> UASTC sRGB + Zstd (avoids ETC1S/ETC2 2-tone posterization on floors & stone walls)
  "$TOKTX" --t2 --encode uastc --uastc_quality 1 --zcmp 18 --genmipmap --assign_oetf srgb \
    "$OUT_DIR/${name}_diff.ktx2" "$SRC_DIR/$name/${name}_diff.jpg"

  # OpenGL Tangent-Space Normal (3-channel RGB=X,Y,Z) -> UASTC linear (do NOT use --normal_mode, which swizzles to RRRG)
  "$TOKTX" --t2 --encode uastc --uastc_quality 2 --zcmp 18 --genmipmap --assign_oetf linear \
    "$OUT_DIR/${name}_nor.ktx2" "$SRC_DIR/$name/${name}_nor.jpg"

  # Packed ARM (R=AO, G=Roughness, B=Metalness) -> UASTC linear
  "$TOKTX" --t2 --encode uastc --uastc_quality 1 --zcmp 18 --genmipmap --assign_oetf linear \
    "$OUT_DIR/${name}_arm.ktx2" "$SRC_DIR/$name/${name}_arm.jpg"
done

echo "Done encoding PBR KTX2 textures:"
du -sh "$OUT_DIR"
