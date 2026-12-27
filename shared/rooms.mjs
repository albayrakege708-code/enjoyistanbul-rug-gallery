// Four distinct regional architectural chambers inspired by Sultanahmet brick vaults
// (Feshane Rugs aesthetic) and historic Kapalıçarşı bedestens & hans.

export const ROOMS = [
  {
    id: 'yoruk-chamber',
    order: 1,
    code: { tr: 'ODA I', en: 'ROOM I' },
    architectureStyle: 'brick-mezzanine',
    title: {
      tr: 'Anadolu Yörük Düğüm Odası',
      en: 'Anatolian Yörük Knotted Chamber',
    },
    subtitle: {
      tr: 'Tarihi tuğla kemerler, asma kat korkuluğu ve sıcak kehribar duvar yıkama ışığı',
      en: 'Historic terracotta brick arches, timber mezzanine & warm amber wall-wash glow',
    },
    architectureNote: {
      tr: 'Sultanahmet’in tarihi tuğla kemer dokusundan ilham alan bu ilk oda, ceviz kirişli tonozu, üst asma kat korkuluğu ve nişlerdeki rulo halı yığınlarıyla Ege ve Akdeniz Yörüklerinin çift düğümlü mirasını sıcak bir atmosferde ağırlar.',
      en: 'Inspired by Sultanahmet’s historic masonry galleries, this opening chamber frames double-knotted Aegean and Mediterranean Yörük carpets beneath terracotta brick barrel arches, walnut tie-beams, a mezzanine balcony, and alcove stacks of rolled wool.',
    },
    lightingNote: {
      tr: 'El işi delikli pirinç fenerler ve yönlendirilmiş sıcak müze spotları kök boya kiremit ve vişne tonlarını öne çıkarır.',
      en: 'Pierced-brass lanterns and angled warm spotlights awaken the madder-red and terracotta depth of every knot.',
    },
    coverImage: '/editorial/cover-atelier.jpg',
    prevRoomId: 'highland-han',
    nextRoomId: 'palace-salon',
    rugIds: ['milas-260241', 'dosemealti-261002', 'yagcibedir-260551'],
    ambientPalette: ['#4A291F', '#8E5A36', '#D2AE6D', '#1A130F'],
    artifacts: [
      {
        name: { tr: 'Antep Bakır & Pirinç Nar Objeleri', en: 'Antep Copper & Brass Pomegranates' },
        url: 'https://www.enjoyistanbul.com/turkish-copper-brass',
      },
      {
        name: { tr: 'El Dokuma Kilim Yastıklar', en: 'Handwoven Kilim Pillows' },
        url: 'https://www.enjoyistanbul.com/turkish-pillows',
      },
      {
        name: { tr: 'İznik Çini Vazolar & Tabaklar', en: 'Iznik Ceramic Vases & Plates' },
        url: 'https://www.enjoyistanbul.com/turkish-ceramics',
      },
    ],
  },
  {
    id: 'palace-salon',
    order: 2,
    code: { tr: 'ODA II', en: 'ROOM II' },
    architectureStyle: 'bedesten-dome',
    title: {
      tr: 'Saray & Atölye Salonu',
      en: 'Palace & Bedesten Salon',
    },
    subtitle: {
      tr: 'Kapalıçarşı bedesten taş kubbesi, mermer kakma zemin ve sedefli salon masası',
      en: 'Grand Bazaar cut-stone dome, marble-inlaid floor & mother-of-pearl salon table',
    },
    architectureNote: {
      tr: 'Kapalıçarşı’nın 15. yüzyıl bedesten salonlarından esinlenen yüksek kesme taş ayaklar ve boyalı kubbe tonozu, Kahire Memlük geleneği ile Kayseri atölye disiplininin geometrik kusursuzluğunu sergiler. Odanın merkezindeki alçak podyumda büyük bir sergi halısı yer alır.',
      en: 'Echoing the vaulted stone piers of Istanbul’s 15th-century Grand Bazaar bedestens, this domed hall elevates Mamluk court geometry and Kayseri workshop symmetry over polished marble-inlaid stone with a central low showcase podium.',
    },
    lightingNote: {
      tr: 'Kubbe ortasındaki okulus ışığı ve sarkıt pirinç Osmanlı avizesi, cilalı mermer ve altın-lacivert düğümlerde saray parlaklığı yaratır.',
      en: 'A luminous dome oculus pairs with a tiered pierced-brass Ottoman chandelier to bathe sapphire and crimson knots in stately radiance.',
    },
    coverImage: '/editorial/sirkeci-salon.jpg',
    prevRoomId: 'yoruk-chamber',
    nextRoomId: 'kilim-vault',
    rugIds: ['mamluk-mmk0032', 'kayseri-260090'],
    ambientPalette: ['#7A684E', '#B89B63', '#233252', '#1C1712'],
    artifacts: [
      {
        name: { tr: 'Ceviz & Sedef Kakma Tavla / Satranç Masası', en: 'Walnut & Mother-of-Pearl Game Table' },
        url: 'https://www.enjoyistanbul.com/handcrafted-game-sets',
      },
      {
        name: { tr: 'Osmanlı Pirinç Avize & Fenerler', en: 'Ottoman Brass Chandeliers' },
        url: 'https://www.enjoyistanbul.com/turkish-lamps',
      },
      {
        name: { tr: 'Sedef İşleme Mücevher Kutuları', en: 'Mother-of-Pearl Keepsake Boxes' },
        url: 'https://www.enjoyistanbul.com/mother-of-pearl-crafts',
      },
    ],
  },
  {
    id: 'kilim-vault',
    order: 3,
    code: { tr: 'ODA III', en: 'ROOM III' },
    architectureStyle: 'roman-vault',
    title: {
      tr: 'Antik & Göçebe Kilim Tonozu',
      en: 'Antique & Tribal Kilim Vault',
    },
    subtitle: {
      tr: 'Almaşık taş-tuğla Roma kemer mahzeni, dikey dokuma tezgâhı ve kök boya yün çileleri',
      en: 'Alternating stone-and-brick Roman vault, upright wooden loom & natural dye skeins',
    },
    architectureNote: {
      tr: 'Tarihi Yarımada’nın 5. yüzyıl taş ve tuğla almaşık mahzen dokusunu yaşatan bu tonozlu oda, düz dokuma kilimlerin çift yüzlü hafifliğini derin gölgeli kemer nişleri içinde sunar. Kenardaki atölye köşesinde ahşap dokuma tezgâhı ve doğal kök boya çileleri yer alır.',
      en: 'Channeling the Historic Peninsula’s ancient opus-mixtum Roman stone-and-brick arches, this dramatic vaulted alcove stages antique flat-weave kilims alongside a working upright wooden loom and natural vegetable-dye pigment bowls.',
    },
    lightingNote: {
      tr: 'Yüksek kontrastlı galeri projektörleri, ilikli düz dokuma (slit-tapestry) yarıklarında ve doğal iplik dokusunda dramatik kabartma etkisi oluşturur.',
      en: 'Dramatic chiaroscuro spotlighting rakes across slit-tapestry textures and organic abrash dye shifts.',
    },
    coverImage: '/editorial/weaving-loom.jpg',
    prevRoomId: 'palace-salon',
    nextRoomId: 'highland-han',
    rugIds: ['reyhanli-090144', 'fethiye-030514'],
    ambientPalette: ['#5C2420', '#967751', '#2B221C', '#120E0B'],
    artifacts: [
      {
        name: { tr: 'Antik & Yörük Kilim Koleksiyonu', en: 'Antique & Tribal Kilim Archive' },
        url: 'https://www.enjoyistanbul.com/kilim-rugs',
      },
      {
        name: { tr: 'Suzani İşleme Tekstiller', en: 'Suzani Embroidered Textiles' },
        url: 'https://www.enjoyistanbul.com/suzani-embroidery',
      },
      {
        name: { tr: 'Osmanlı Hat & Minyatürleri', en: 'Ottoman Calligraphy & Miniatures' },
        url: 'https://www.enjoyistanbul.com/ottoman-calligraphy',
      },
    ],
  },
  {
    id: 'highland-han',
    order: 4,
    code: { tr: 'ODA IV', en: 'ROOM IV' },
    architectureStyle: 'han-atelier',
    title: {
      tr: 'Doğu Yaylası & Kervansaray Odası',
      en: 'Highland & Caravanserai Atelier',
    },
    subtitle: {
      tr: 'Koyu ceviz tavan kirişleri, mozaik cam fener kümesi, bakır çay tepsisi ve kilimli sedir',
      en: 'Smoked-walnut beams, Turkish mosaic lantern cluster, copper tea tray & kilim sedir',
    },
    architectureNote: {
      tr: 'Sirkeci hanlarının asırlık ceviz kirişli kervansaray salonlarından doğan bu son oda; Kars, Malatya ve yüksek havlı Anadolu Tülü dokumalarını el yapımı mozaik fenerlerin sıcak ışıltısı, oyma sedir, kilim yastıklar ve bakır çay tepsisi eşliğinde buluşturur.',
      en: 'Evoking Sirkeci’s centuries-old merchant hans beneath smoked-walnut rafters, this final sanctuary gathers highland Kars, crimson Malatya, and shaggy Anatolian Tülü rugs beside glowing mosaic glass lanterns, kilim-dressed seating, and hammered copper tea service.',
    },
    lightingNote: {
      tr: 'Çok küreli Türk mozaik cam avize ve niş duvar aplikleri, koyu ahşap ve espresso yün tonlarını kehribar bir sıcaklıkla sarar.',
      en: 'Multi-globe Turkish mosaic glass lanterns cast warm amber jewels across dark walnut timber and undyed highland wool.',
    },
    coverImage: '/editorial/root-dyes.jpg',
    prevRoomId: 'kilim-vault',
    nextRoomId: 'yoruk-chamber',
    rugIds: ['kars-220185', 'malatya-250758', 'tulu-160145'],
    ambientPalette: ['#3A281E', '#8F4D2F', '#D49A52', '#17110D'],
    artifacts: [
      {
        name: { tr: 'Türk Mozaik Cam Lambalar', en: 'Turkish Mosaic Glass Lamps' },
        url: 'https://www.enjoyistanbul.com/turkish-lamps',
      },
      {
        name: { tr: 'Türk Çayı, Kahve & Bakır Takımlar', en: 'Turkish Tea, Coffee & Copper Sets' },
        url: 'https://www.enjoyistanbul.com/turkish-copper-brass',
      },
      {
        name: { tr: 'Tülü & Uzun Havlı Koleksiyon', en: 'Tülü & Shaggy Pile Collection' },
        url: 'https://www.enjoyistanbul.com/carpet',
      },
    ],
  },
];

export function getRoomById(id) {
  return ROOMS.find((r) => r.id === id) ?? null;
}
