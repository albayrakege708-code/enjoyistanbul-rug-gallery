# Enjoy Istanbul · 3D Halı Sanat Galerisi

Sirkeci'de bulunan **Enjoy Istanbul** (Hakan Albayrak — [enjoyistanbul.com](https://www.enjoyistanbul.com)) koleksiyonundaki el dokuma Türk halı ve kilimleri için hazırlanmış **minimal ve lüks 3D yürüyüş sanat galerisi**, interaktif motif/büyüteç inceleme stüdyosu, yapay zekâ destekli Küratör sohbeti ve editoryal dergi uygulaması.

- **Canlı Demo:** https://enjoyistanbul-rug-gallery-b2ikti2ulq-nw.a.run.app
- **Konum:** Ebusuud Cd No:1, Sirkeci, Fatih, 34110 İstanbul
- **İletişim:** `info@enjoyistanbul.com` · WhatsApp `+90 536 262 1799`

## Özellikler

- **4 Yöresel & Tarihî Galeri Odası**
  - **ODA I — Sirkeci Taş Mahzeni**
  - **ODA II — Uşak & Saray Salonu**
  - **ODA III — Göçebe & Kilim Odası**
  - **ODA IV — Boğaz Koleksiyon Salonu**
- **Gündüz Turu / Gece Turu:** Ziyaretçinin dilediği an değiştirebildiği aydınlık gündüz ve dramatik spot ışıklı gece galerisi modları.
- **Fiziksel Olarak Doğru 3D Sahne (PBR)**
  - Three.js + React Three Fiber (`@react-three/fiber`, `@react-three/drei`, `@react-three/postprocessing`)
  - Blender Cycles ile **UV2 baked lightmap** içeren **Draco sıkıştırmalı GLB** mimari modeller
  - **KTX2 (UASTC)** 3 kanallı lineer normal haritaları ve sRGB albedo dokuları
  - PMREM tabanlı iç mekân **HDRI** aydınlatma (`public/env/museum_of_ethnography_1k.hdr`)
  - `MeshStandardMaterial` HDRI yansımalı zeminler ve şeffaflık düzeltmeli `ContactShadows`
  - Post-processing zinciri: `SanitizeNaNPass` (`NaN`/`Inf` temizleme), `SSAO`, `Bloom`, `SMAA`, hafif `Vignette` ve renk düzeltme (`Yüksek · AO + Bloom` / `Dengeli · Mobil` kalite geçişi)
  - Önbellek tutarlılığı için varlık sürümleme (`?v=v3.10`) ve `index.html` için `no-cache`
- **İnteraktif Halı İnceleme:** Asılı halıların yanına yaklaşıp etkileşime girme, büyüteç & motif keşfi, hikâye/tarih bilgisi, ürün bağlantısı ve oda önizleme.
- **Küratör Sohbeti & Doğrudan İletişim:** `@google/genai` (Gemini) destekli Küratör yanıtları; API anahtarı tanımlı olmadığında yerel bilgi tabanı yedeği ve memnun kalınmadığında WhatsApp üzerinden doğrudan iletişim.
- **Editoryal Dergi / Blog:** Küratör notları, dokuma tekniği ve kök boya hikâyeleriyle zenginleştirilmiş dergi bölümü.

## Teknoloji Yığını

- **Frontend:** React 19, TypeScript, Vite 6
- **3D & Render:** Three.js `0.175`, `@react-three/fiber` `9`, `@react-three/drei` `10`, `@react-three/postprocessing` `3`, `postprocessing` `6`
- **Backend / Sunucu:** Node.js + Express 5 ([`server.js`](server.js))
- **Yapay Zekâ:** `@google/genai`
- **3D Varlık Araçları:** `@gltf-transform/cli`, Basis/KTX2 (`toktx`), Blender Cycles lightmap hattı

## Proje Yapısı

```text
├── docs/                  # Blender UV2 lightmap ve doku hattı dokümantasyonu
├── public/
│   ├── env/               # Galeri iç mekân HDRI ortam haritası
│   ├── models/            # Draco sıkıştırmalı GLB oda ve obje modelleri
│   ├── rugs/              # Halı görselleri
│   └── textures/          # KTX2 PBR dokular ve baked lightmap'ler
├── scripts/               # KTX2 sıkıştırma (encode_ktx2.sh) vb. yardımcı betikler
├── shared/                # İstemci ve sunucu ortak veri/tipleri
├── src/
│   ├── components/        # Galeri UI, büyüteç, Küratör, blog ve 3D Canvas bileşenleri
│   ├── styles/            # Tasarım token'ları ve stiller
│   └── three/             # 3D sahne, ışık, shader, NaN filtresi ve yükleyiciler
├── tests/                 # Node test runner birim testleri
├── server.js              # Üretim statik sunucusu ve Küratör API uçları
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## Yerel Kurulum ve Çalıştırma

```bash
npm install
npm run dev      # Vite geliştirme sunucusu
npm run build    # Üretim derlemesi (dist/)
npm test         # Birim testleri (tests/*.test.mjs)
npm start        # Üretim sunucusu (node server.js)
```

### İsteğe Bağlı Ortam Değişkeni

Canlı Gemini Küratör yanıtlarını etkinleştirmek için sunucu ortamında `GEMINI_API_KEY` tanımlanabilir. Tanımlı olmadığında Küratör otomatik olarak yerleşik yerel bilgi tabanı ile yanıt vermeye devam eder.

## 3D Doku ve Lightmap Hattı

- Blender Cycles lightmap bake ve UV2 dışa aktarım ayarları: [`docs/blender-lightmap-pipeline.md`](docs/blender-lightmap-pipeline.md)
- KTX2 (UASTC, `--normal_mode` olmadan 3 kanallı lineer normal) kodlama betiği: [`scripts/encode_ktx2.sh`](scripts/encode_ktx2.sh)
