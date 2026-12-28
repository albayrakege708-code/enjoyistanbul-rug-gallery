# Blender Cycles Lightmap, Draco GLB & KTX2 Pipeline

Bu rehber, **Enjoy Istanbul** 3D Halı Sanat Galerisi’ndeki 4 tarihi odanın Blender Cycles ile önceden pişirilmiş (baked) ışık haritaları (**UV2 Lightmap**), **Draco sıkıştırmalı GLB** modelleri ve **KTX2 (Basis Universal)** dokularıyla nasıl üretildiğini ve yeniden üretileceğini adım adım belgeler.

## 1. Mimari ve Geometri Hazırlığı
- **Birimler:** Metrik (`1 unit = 1 m`), glTF `Y-up` dönüşümü için `scripts/bake_gallery.py` içinde `g2b(x, y, z) = (x, -z, y)` yardımcı fonksiyonu kullanılır.
- **Oda Ölçüleri:** Genişlik `13.6 m` (`X: -6.8..+6.8`), uzunluk `16.4 m` (`Z: -8.2..+8.2`), tavan yüksekliği `5.8 m` (`Y: 0..5.8`).
- **Keskin Köşe Yasağı (Bevel):** Her sütun, kaide, başlık, süpürgelik, kemer halkası, tavan kirişi, podyum, boya tezgâhı ve portal çerçevesi `Bevel` değiştiricisi (`width = 0.015–0.022 m`, `segments = 2–3`, `limit_method = ANGLE`) ile yumuşatılmıştır.
- **Katı Duvar Kalınlığı:** Işık sızıntısını önlemek için tüm duvarlar `0.45 m`, tonoz ve kubbeler `Solidify` ile `0.28–0.30 m` et kalınlığında modellenir.

## 2. Çift UV Kanalı (UV1 & UV2)
- **UV1 (`UVMap` → `TEXCOORD_0`):** Dünya koordinatlı metrik kutu projeksiyonu (`tile_meters = 2.0 m`). Bu sayede `16.4 m` yan duvarlar ile `13.6 m` uç duvarlarda tuğla/taş ölçeği birebir aynı kalır, asla esnemez.
- **UV2 (`UVMap_Light` → `TEXCOORD_1`):** Tüm statik oda mimarisi tek bir çok-malzemeli mesh (`Room_<id>`) altında birleştirilir ve `uv.lightmap_pack` (`margin_div = 0.14`, `1024×1024`) ile çakışmasız tek bir ışık haritası atlasına açılır.

## 3. Cycles Aydınlatma & Bake Ayarları
- **Render Motoru:** `CYCLES` (CPU, `use_adaptive_sampling = True`)
- **Örnekleme & Gürültü Giderme:** `40 spp`, `OPENIMAGEDENOISE`, `max_bounces = 4`, `diffuse_bounces = 3`, `glossy_bounces = 1`.
- **Bake Geçişleri:**
  1. `AO` (ortak, `distance = 1.25 m`): Köşe, niş ve sütun diplerinde yumuşak temas gölgesi.
  2. `DIFFUSE` (`pass_filter = {'DIRECT', 'INDIRECT'}`, renk/albedo hariç):
     - **Gündüz (`day`):** Soğuk müze tavan ışıkları (`AREA`, 6000K) + yumuşak duvar yıkama.
     - **Gece (`night`):** Sıcak Osmanlı fener/avize dolgu ışıkları (`POINT`, 2800K). Dinamik eser spotları Three.js’te gerçek zamanlı bırakılır.
- **Birleştirme & Renk Uzayı:** `combined = gi * (0.60 + 0.40 * ao)` formülü uygulanır, yumuşak Reinhard omuzu ile yüksek tonlar korunur ve `sRGB` PNG olarak `assets_src/lightmaps/` klasörüne kaydedilir.

## 4. Yeniden Çalıştırma Komutları

```bash
# 1. Poly Haven PBR dokularını KTX2 (Basis) formatına çevir
bash scripts/encode_ktx2.sh

# 2. Blender 4.0 ile 4 odayı bake et ve GLB olarak dışa aktar
# (Ubuntu Blender paketi için python3-numpy gerekir; Cycles 28 spp + OpenImageDenoise)
blender --background --python-exit-code 1 --python scripts/bake_gallery.py

# 3. GLB dosyalarını Google Draco (edgebreaker) ile sıkıştır
for glb in public/models/room-*.glb; do
  npx gltf-transform draco "$glb" "${glb}.tmp" --method edgebreaker
  mv "${glb}.tmp" "$glb"
done

# 4. Lightmap PNG dosyalarını KTX2 (UASTC sRGB) olarak sıkıştır
for f in assets_src/lightmaps/room-*.png; do
  base="$(basename "$f" .png)"
  LD_LIBRARY_PATH=/tmp/ktx-tools/usr/lib:/tmp/ktx-tools/usr/lib/x86_64-linux-gnu \
    /tmp/ktx-tools/usr/bin/toktx --t2 --encode uastc --uastc_quality 2 --zcmp 18 \
    --genmipmap --assign_oetf srgb "public/models/lightmaps/${base}.ktx2" "$f"
done
```

## 5. Draco GLB & KTX2 Sıkıştırma Ayarları
- **GLB Dışa Aktarma:** Blender `export_format='GLB'`, `export_materials='PLACEHOLDER'`, `export_yup=True`, ardından `npx gltf-transform draco --method edgebreaker` (Ubuntu Blender paketinde `libextern_draco.so` bulunmadığından ayrı Draco sıkıştırma adımı uygulanır).
- **Albedo (`*_diff.ktx2`):** `UASTC`, `--uastc_quality 1`, `--zcmp 18`, `--genmipmap`, `--assign_oetf srgb` (zemin ve taş duvarlarda ETC1S/ETC2 iki-ton posterizasyonunu önlemek için tüm PBR haritalarında UASTC + Zstd kullanılır).
- **Normal (`*_nor.ktx2`):** `UASTC`, `--uastc_quality 2`, `--zcmp 18`, `--assign_oetf linear` (Three.js `MeshStandardMaterial` 3 kanallı `(X, Y, Z)` normal haritası beklediğinden `RRRG` swizzle yapan `--normal_mode` kullanılmaz).
- **ARM (`*_arm.ktx2` — R: AO, G: Roughness, B: Metalness):** `UASTC`, `--uastc_quality 1`, `--zcmp 18`, `--assign_oetf linear`.
- **Lightmap (`room-*-{day,night}.ktx2`):** `UASTC`, `--uastc_quality 2`, `--zcmp 18`, `--assign_oetf srgb`.

## 6. Three.js / React Three Fiber Bağlantısı
- `src/three/assetLoaders.ts` içindeki `KTX2Loader` ve `DRACOLoader`, `/transcoders/basis/` ve `/transcoders/draco/` yerel WASM çözücülerini kullanır.
- Her PBR materyalinde:
  - `map`: `SRGBColorSpace`
  - `normalMap`, `roughnessMap`, `metalnessMap`, `aoMap`: `NoColorSpace` (Linear)
  - `lightMap`: `UV2` (`tex.channel = 1`), `flipY = false`, `lightMapIntensity` Gündüz/Gece moduna göre `4.8 / 3.2` (Three.js r155+ `1/π` fiziksel ışıma telafisiyle).
  - Tüm dokularda `anisotropy = renderer.capabilities.getMaxAnisotropy()`.
- Geçici bake zemini GLB dışına alınır; R3F tarafında gerçek düzlemsel yansıma için `MeshReflectorMaterial` kullanılır.
