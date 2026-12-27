// Living luxury editorial magazine data: Curator Letter, 5 Golden Rules,
// Interactive Root-Dye Atlas, Visual Motif Lexicon, and 4 rich essays.

export const CURATOR_LETTER = {
  eyebrow: { tr: 'Sayı 01 · Küratörün Mektubu', en: 'Issue 01 · Curator’s Letter' },
  title: {
    tr: 'Her Düğüm Bir Şehrin, Bir Evin ve Bir Sabrın Hafızasıdır',
    en: 'Every Knot Holds the Memory of a Region, a Home, and Quiet Patience',
  },
  image: '/editorial/sirkeci-salon.jpg',
  paragraphs: {
    tr: [
      'Sirkeci’deki Ebusuud Caddesi’nde, kapımızı her sabah açtığımızda burnumuza önce asırlık yünün ve sıcak çayın kokusu gelir. Yıllardır dünyanın dört bir yanından gelen misafirlerimizle aynı anı yaşıyoruz: Bir halının önüne çömelip parmaklarını düğümlerin arasında gezdirdiklerinde yüzlerindeki ifade değişiyor; o an bir eşyaya değil, altmış yıl önce bir köy evinde konuşulmadan yazılmış bir hikâyeye baktıklarını anlıyorlar.',
      'Bu dijital sergiyi kurarken klasik bir mağaza rafı yapmak istemedik. Çünkü gerçek bir Anadolu halısı, ancak kendi ışığında, kemerli taş bir mahzenin sıcaklığında ya da bir saray kubbesinin sessizliğinde nefes alır. Dört ayrı odayı — Yörük tuğla kemerlerinden Kapalıçarşı bedestenine, antik kilim tonozundan Sirkeci kervansarayına — bu yüzden tek tek kurguladık.',
      'Yavaşça yürüyün, fenerlerin ışığında renklerin nasıl olgunlaştığına bakın ve aklınıza takılan her şeyi ister Küratöre ister doğrudan bana sorun. Kapımız ve çayımız Sirkeci’de her zaman hazır.',
    ],
    en: [
      'Every morning when we unlock our doors on Ebusuud Street in Sirkeci, the air welcomes us with the quiet scent of aged wool and brewing tea. Year after year, we watch the same moment unfold with travelers from around the world: the instant their fingers trace a hand-tied knot, they realize they are looking not at merchandise, but at a silent letter written sixty years ago on a village loom.',
      'We refused to build an ordinary shopping grid here. An authentic Anatolian carpet only breathes when framed by proper light—beneath warm brick arches, under a domed bazaar vault, or beside hammered copper and glowing mosaic lanterns. That is why we shaped four distinct regional chambers, each honoring its pieces’ true architectural soul.',
      'Walk slowly, notice how natural pigments transform between Day Tour and Night Tour, and ask either our Curator or me personally whenever a piece speaks to you. Our doors—and a warm glass of tea—are always waiting in Sirkeci.',
    ],
  },
  signature: 'Hakan Albayrak',
  signatureRole: {
    tr: 'Kurucu & Küratör · Enjoy Istanbul, Sirkeci',
    en: 'Founder & Curator · Enjoy Istanbul, Sirkeci',
  },
  goldenRulesHeading: {
    tr: 'El Dokuma Halı Seçerken 5 Altın Kural',
    en: 'Five Golden Rules for Choosing a Handwoven Rug',
  },
  goldenRules: [
    {
      num: '01',
      title: { tr: 'Önce Arka Yüzüne Bakın', en: 'Always Read the Back First' },
      body: {
        tr: 'Hakiki el düğümü arka yüzde ön yüz kadar net okunur; makine dokumasının aksine hafif insan izi ve doğal düzensizlik taşır.',
        en: 'A true hand-knotted carpet mirrors its pattern crisply on the reverse, showing organic human rhythm rather than rigid factory rows.',
      },
      rugId: 'reyhanli-090144',
    },
    {
      num: '02',
      title: { tr: 'Işığın Yönünü Hesaba Katın', en: 'Judge Color in Moving Light' },
      body: {
        tr: 'Kök boyalı yün halılar sabah güneşinde ve akşam fener ışığında bambaşka parlar. Galerimizde Gündüz / Gece Turu’nu deneyin.',
        en: 'Naturally dyed wool glows entirely differently in cool daylight versus warm amber evening light—always test both moods.',
      },
      rugId: 'dosemealti-261002',
    },
    {
      num: '03',
      title: { tr: 'Küçük Abrash Kusur Değil, İmzadır', en: 'Embrace Natural Abrash' },
      body: {
        tr: 'Zemin rengindeki hafif yatay ton geçişleri, yünlerin küçük doğal kazanlarda ayrı partiler hâlinde boyandığının kanıtıdır.',
        en: 'Subtle horizontal tone shifts across a field prove small-batch hearth dyeing and authentic artisanal provenance.',
      },
      rugId: 'kars-220185',
    },
    {
      num: '04',
      title: { tr: 'Ölçüyü Mobilyayla Nefes Alacak Gibi Seçin', en: 'Let Proportions Anchor the Room' },
      body: {
        tr: 'Halı tüm odayı duvar dibine kadar kapatmamalı; çevresinde taş ya da ahşap zemin görünür kalarak eseri çerçevelemelidir.',
        en: 'Leave breathing room of stone or timber around every edge so the carpet frames seating like a living architectural canvas.',
      },
      rugId: 'kayseri-260090',
    },
    {
      num: '05',
      title: { tr: 'Hikâyesi Olan Tek Parçayı Seçin', en: 'Choose the Piece That Speaks Back' },
      body: {
        tr: 'Her el dokuma halı dünyada tektir. Evinizde on yıllarca kalacak olan parça, en pahalı değil size huzur veren motifin taşıyıcısıdır.',
        en: 'Every authentic rug is one of a kind. The finest heirloom for your home is always the story whose colors and symbols calm you daily.',
      },
      rugId: 'tulu-160145',
    },
  ],
};

export const DYE_ATLAS = [
  {
    id: 'madder',
    hex: '#842022',
    name: { tr: 'Kök Boya Kırmızısı', en: 'Madder Root Crimson' },
    latin: 'Rubia tinctorum',
    source: { tr: 'Kurutulmuş kök boya bitkisi & şap mordanı', en: 'Dried madder root & natural alum mordant' },
    story: {
      tr: 'Anadolu halıcılığının kalbi sayılan kök boya bitkisi, kaynatma süresine ve suyun kireç oranına göre parlak kiremit renginden derin yakut vişnesine kadar onlarca asil ton verir.',
      en: 'The soul of Anatolian color: depending on water minerals and simmering hours, dried madder roots yield everything from sun-baked terracotta to deep velvet ruby.',
    },
    rugIds: ['dosemealti-261002', 'malatya-250758', 'reyhanli-090144', 'mamluk-mmk0032'],
  },
  {
    id: 'indigo',
    hex: '#1D2C44',
    name: { tr: 'Çivit / Gece Laciverti', en: 'Fermented Indigo' },
    latin: 'Indigofera tinctoria',
    source: { tr: 'Oksijenle olgunlaşan doğal çivit küpleri', en: 'Fermented indigo vat oxidized in open air' },
    story: {
      tr: 'Yünler küpten sarı-yeşil çıkar; gün ışığı ve hava ile buluştuğu saniyelerde gözümüzün önünde derin bir gece lacivertine dönüşür. Yağcıbedir ve Memlük halılarının asil zeminidir.',
      en: 'Wool lifts from the indigo vat pale chartreuse, then blooms magically into midnight sapphire before your eyes the moment it touches oxygen.',
    },
    rugIds: ['yagcibedir-260551', 'mamluk-mmk0032', 'milas-260241', 'reyhanli-090144'],
  },
  {
    id: 'walnut',
    hex: '#5D402E',
    name: { tr: 'Ceviz Kabuğu & Nar', en: 'Walnut Husk & Pomegranate' },
    latin: 'Juglans regia · Punica granatum',
    source: { tr: 'Dış ceviz kabuğu, nar kabuğu & demir sülfat', en: 'Green walnut hulls, pomegranate rinds & iron' },
    story: {
      tr: 'Ceviz kabuğu hem sıcak kestane kahvelerini verir hem de içerdiği doğal tanen sayesinde güve oluşumuna karşı lifleri koruyan kadim bir kalkan oluşturur.',
      en: 'Rich in natural tannins, walnut husks deliver warm chestnut earth tones while naturally fortifying wool fibers against age and moths.',
    },
    rugIds: ['fethiye-030514', 'kayseri-260090', 'milas-260241'],
  },
  {
    id: 'saffron',
    hex: '#C4963D',
    name: { tr: 'Safran & Muhabbet Çiçeği', en: 'Weld & Saffron Ochre' },
    latin: 'Reseda luteola · Crocus sativus',
    source: { tr: 'Kurutulmuş sarı kır çiçekleri ve soğan kabuğu', en: 'Wild yellow blossoms, weld & onion skins' },
    story: {
      tr: 'Koyu kırmızı ve lacivert alanları içeriden aydınlatan sıcak altın ve saman sarıları, bordür yıldızlarına ve madalyon çekirdeklerine güneş ışığı taşır.',
      en: 'Luminous gold and ochre highlights act like trapped sunlight inside dark borders and radiating medallion cores.',
    },
    rugIds: ['mamluk-mmk0032', 'reyhanli-090144', 'malatya-250758'],
  },
  {
    id: 'undyed',
    hex: '#6E655D',
    name: { tr: 'Boyasız Yayla Yünü', en: 'Undyed Highland Fleece' },
    latin: 'Ovis aries · Karaman / Dağlıç',
    source: { tr: 'Kırkım sonrası doğal boz, fildişi ve espresso yünler', en: 'Unbleached ivory, ash-taupe & espresso fleece' },
    story: {
      tr: 'Hiçbir boya kazanına girmeyen doğal koyun yünü, kendi lanolin yağını koruduğu için lekelere karşı olağanüstü dirençlidir ve Kars ile Tülü dokumalarında zamansız bir sakinlik sunar.',
      en: 'Spun straight from highland flocks with zero pigment baths, natural fleece keeps its protective lanolin intact—yielding the quiet sculptural calm of Tülü and Kars pieces.',
    },
    rugIds: ['tulu-160145', 'kars-220185', 'kayseri-260090'],
  },
];

export const MOTIF_LEXICON = [
  {
    id: 'elibelinde',
    svgKey: 'elibelinde',
    name: { tr: 'Elibelinde', en: 'Eli Belinde' },
    archetype: { tr: 'Annelik & Bereket', en: 'Motherhood & Fertility' },
    meaning: {
      tr: 'İki elini beline koymuş kadın silüeti; Anadolu’nun en eski doğurganlık, bolluk ve aile koruyuculuğu sembolüdür.',
      en: 'The iconic hands-on-hips female silhouette—Anatolia’s oldest blessing for abundance, nurture, and family continuity.',
    },
    rugId: 'fethiye-030514',
  },
  {
    id: 'kocboynuzu',
    svgKey: 'kocboynuzu',
    name: { tr: 'Koçboynuzu', en: 'Ram’s Horn' },
    archetype: { tr: 'Güç & Cesaret', en: 'Strength & Vitality' },
    meaning: {
      tr: 'Kıvrımlı iki boynuz motifi; üretkenliği, yiğitliği ve zorluklar karşısında sağlam duran soyu temsil eder.',
      en: 'Coiled twin horns symbolizing courage, heroic spirit, and an enduring, resilient lineage.',
    },
    rugId: 'yagcibedir-260551',
  },
  {
    id: 'goz',
    svgKey: 'goz',
    name: { tr: 'Göz & Muska', en: 'Eye & Amulet' },
    archetype: { tr: 'Nazardan Korunma', en: 'Evil-Eye Shield' },
    meaning: {
      tr: 'İç içe geçen üçgen ve eşkenar dörtgenler, evin huzurunu ve sıcaklığını kem bakışlardan sakınmak için dokunur.',
      en: 'Nested triangles and stepped lozenges woven as quiet protective wards over the hearth and household.',
    },
    rugId: 'milas-260241',
  },
  {
    id: 'yasamagaci',
    svgKey: 'yasamagaci',
    name: { tr: 'Yaşam Ağacı', en: 'Tree of Life' },
    archetype: { tr: 'Uzun Ömür & Yenilenme', en: 'Renewal & Eternity' },
    meaning: {
      tr: 'Kökleriyle toprağa, dallarıyla göğe uzanan stilize ağaç; kuşaklar boyu süren sağlığı ve umudu müjdeler.',
      en: 'Connecting earth to sky in poised diamond branches, the tree emblem evokes enduring vitality and spring’s return.',
    },
    rugId: 'kars-220185',
  },
  {
    id: 'yildiz',
    svgKey: 'yildiz',
    name: { tr: 'Sekiz Köşeli Yıldız', en: 'Eight-Pointed Star' },
    archetype: { tr: 'Gök Kubbe & Şans', en: 'Cosmos & Good Fortune' },
    meaning: {
      tr: 'Selçuklu’dan Osmanlı saray halılarına kadar uzanan bu kutsal geometri, ışığı, bereketi ve evrensel dengeyi anlatır.',
      en: 'Carried from Seljuk stonework into court carpets, the eight-pointed star celebrates cosmic order and auspicious fortune.',
    },
    rugId: 'mamluk-mmk0032',
  },
  {
    id: 'ejder',
    svgKey: 'ejder',
    name: { tr: 'Ejder & S-Çengeli', en: 'Dragon & S-Hook' },
    archetype: { tr: 'Su & Sonsuz Döngü', en: 'Water & Continuity' },
    meaning: {
      tr: 'Diyagonal krem şeritler boyunca kıvrılan S-biçimli çengeller, bahar yağmurlarını ve kesintisiz yaşam döngüsünü simgeler.',
      en: 'Crisp ivory S-hooks winding along tribal borders recall storm-bearing dragons, flowing springs, and cyclical renewal.',
    },
    rugId: 'reyhanli-090144',
  },
];

export const ARTICLES = [
  {
    id: 'anadolu-motiflerinin-gizli-dili',
    slug: 'anadolu-motiflerinin-gizli-dili',
    category: { tr: 'Motif & Sembolizm', en: 'Motifs & Symbolism' },
    title: {
      tr: 'Anadolu Halı Motiflerinin Gizli Dili',
      en: 'The Hidden Language of Anatolian Rug Motifs',
    },
    dek: {
      tr: 'Bir kilim ya da halıya yakından baktığınızda yalnızca renk ve geometri değil; düğümlerle yazılmış bir dua, koruma isteği ve yaşam hikâyesi okursunuz.',
      en: 'Look closely at a handwoven Anatolian rug and you read far more than color and geometry—each knot preserves a woven prayer, a wish for protection, and a family history.',
    },
    readingMinutes: 5,
    coverImage: '/editorial/weaving-loom.jpg',
    pullQuote: {
      tr: '“Anadolu’da her kadın dokuduğu halıya söyleyemediği sözleri, özlemlerini ve dualarını düğümler.”',
      en: '“Across Anatolia, every weaver knotted into wool the blessings, longings, and stories words alone could not hold.”',
    },
    sections: [
      {
        heading: { tr: 'Neden Geometrik Biçimler?', en: 'Why Geometric Language?' },
        paragraphs: {
          tr: [
            'Dikey ve yatay ipliklerin kesişiminde doğan her motif, tezgâhın ritmik matematiğine uyar. Bu yüzden bir kuş, bir çiçek ya da insan eli; kıvrımlı bir resim olarak değil, keskin basamaklar ve dengeli elmaslar hâlinde soyutlanır.',
            'Milas’tan Reyhanlı’ya uzanan dokuma coğrafyasında bu semboller yüzyıllar boyu yazıdan önce gelen bir görsel alfabe işlevi görmüştür. Bir dokumanın kenarındaki çentikler ya da merkezdeki sekizgen madalyon, o köyün imzasıdır.',
          ],
          en: [
            'Born from the perpendicular meeting of warp and weft, woven symbols obey the disciplined rhythm of the loom. A soaring bird, a flowering branch, or a protective hand distills into crisp steps, hooks, and poised diamonds.',
            'From Milas to Reyhanlı, these emblems functioned for centuries as a living visual alphabet. The serrated edge of a border or the proportion of a central medallion reveals the village and lineage of its maker.',
          ],
        },
      },
      {
        heading: {
          tr: 'Galerideki Odalarda Gözünüzle Arayacağınız İzler',
          en: 'Symbols to Seek Across Our Four Rooms',
        },
        paragraphs: {
          tr: [
            'Göz ve Muska (Nazarlık): Açık krem zeminlerin ortasında veya madalyonların tam kalbinde yer alır. Amaç, evin huzurunu kem bakışlardan sakınmaktır.',
            'Koçboynuzu & Eli Belinde: Gücü, üretkenliği ve aile soyunun devamlılığını anlatan bu ikiz semboller, Yağcıbedir’in alt eteğinde ve Döşemealtı bordürlerinde kolayca seçilebilir.',
            'Yaşam Ağacı & Kuşlar: Kökleriyle toprağa, dallarıyla göğe uzanan stilize ağaçlar uzun ömrü temsil eder. Malatya yolluğundaki çeyrek madalyonlar ve Kars kilimindeki sütunlar bu mirası yaşatır.',
          ],
          en: [
            'Eye & Amulet (Muska): Triangles and small stepped lozenges placed inside open fields or medallion centers stand guard over the household, deflecting envious glances.',
            'Ram’s Horn & Eli Belinde: Invoking strength, vitality, and family continuity, these coiled horns and arms-akimbo silhouettes appear frequently along Yağcıbedir ends and Döşemealtı borders.',
            'Tree of Life & Birds: Anchored in earth and reaching skyward, stylized trees—like the striking columns on our Kars kilim and Malatya’s quartered stars—symbolize enduring renewal.',
          ],
        },
      },
    ],
    linkedRugIds: ['milas-260241', 'dosemealti-261002', 'reyhanli-090144', 'malatya-250758'],
  },
  {
    id: 'kok-boyadan-tezgaha-ege-akdeniz',
    slug: 'kok-boyadan-tezgaha-ege-akdeniz',
    category: { tr: 'Bölgesel Tarih & Boya', en: 'Regional History & Dyes' },
    title: {
      tr: 'Kök Boyadan Tezgâha: Milas, Döşemealtı ve Yağcıbedir',
      en: 'From Root Dye to Loom: Milas, Döşemealtı & Yağcıbedir',
    },
    dek: {
      tr: 'Batı ve Güney Anadolu’nun üç büyük Yörük dokuma merkezi, aynı Türk çift düğümünü kullanıp bambaşka karakterler yaratmayı nasıl başardı?',
      en: 'How did three renowned Yörük weaving traditions share the exact same Turkish double knot yet forge dramatically different visual worlds?',
    },
    readingMinutes: 6,
    coverImage: '/editorial/root-dyes.jpg',
    pullQuote: {
      tr: '“Hakiki bir kök boya halısı solmaz; güneş gördükçe ve yıllandıkça birbirine yaslanıp olgunlaşır.”',
      en: '“A genuine natural-dyed carpet does not fade—it ripens, mellowing with decades of daylight and quiet footsteps.”',
    },
    sections: [
      {
        heading: { tr: 'Toprağın Renk Reçetesi', en: 'Color Written by the Landscape' },
        paragraphs: {
          tr: [
            'Kök boyacılıkta her renk çevredeki bitki örtüsünden doğar: kök boya bitkisi (rubia tinctorum) yakut kırmızıları ve pişmiş toprak tonlarını; ceviz kabuğu sıcak kestaneyi; papatya ve muhabbet çiçeği yumuşak sarıları; çivit ise gece lacivertini verir.',
            'Ege’nin ılık ışığıyla yoğrulan Milas halıları daha dingin kiremit ve adaçayı tonlarına yönelirken, Toros dağlarının keskin iklimindeki Döşemealtı derin bordo ve kömür kontrastlarını sever.',
          ],
          en: [
            'Natural dye palettes mirror their terrain: madder root yields glowing crimson and terracotta; walnut husks produce warm chestnut; chamomile and weld bring soft ochre; and fermented indigo deepens into midnight blue.',
            'Bathed in soft Aegean light, Milas pieces favor restrained terracotta and sage, while high-altitude Döşemealtı carpets embrace bold madder reds anchored by dark charcoal medallions.',
          ],
        },
      },
      {
        heading: { tr: 'Türk (Gördes) Çift Düğümünün Gücü', en: 'The Resilience of the Turkish Double Knot' },
        paragraphs: {
          tr: [
            'Bu üç bölgenin ortak mühendislik mirası simetrik Gördes düğümüdür. İpliğin iki çözgü teline birden sarılması, her ilmeğe olağanüstü bir mukavemet kazandırır. Bu nedenle 60 yaşındaki bir Milas ya da Yağcıbedir halısı hâlâ günlük yaşama gönül rahatlığıyla eşlik edebilir.',
          ],
          en: [
            'All three regions share the symmetrical Ghiordes (Turkish) double knot, looping the wool yarn completely around two adjacent warp threads. That structural integrity explains why a 60-year-old Milas or Yağcıbedir rug still thrives in daily living today.',
          ],
        },
      },
    ],
    linkedRugIds: ['milas-260241', 'dosemealti-261002', 'yagcibedir-260551'],
  },
  {
    id: 'memluk-halilari-ve-dogu-mirasi',
    slug: 'memluk-halilari-ve-dogu-mirasi',
    category: { tr: 'Sanat Tarihi', en: 'Art History' },
    title: {
      tr: 'Memlük Halıları ve İpek Yolu Atölye Geleneği',
      en: 'Mamluk Carpets & the Silk Road Workshop Heritage',
    },
    dek: {
      tr: 'Kahire saraylarından Rönesans tablolarına uzanan geometrik yıldız mucizesi ve Kayseri atölyelerinin mimari disiplini.',
      en: 'From 15th-century Cairo courts to Venetian Renaissance paintings—paired with the geometric poise of Central Anatolian workshops.',
    },
    readingMinutes: 5,
    coverImage: '/editorial/cover-atelier.jpg',
    pullQuote: {
      tr: '“Memlük halısında göz önce merkezi bir mücevhere takılır, sonra yüzlerce küçük yıldıza dağılarak zamanı unutur.”',
      en: '“In a Mamluk carpet, the eye lands on a central jewel, then drifts outward through radiating stars until geometry becomes stillness.”',
    },
    sections: [
      {
        heading: { tr: 'Venedik Saraylarından Sirkeci’ye', en: 'From Venetian Palazzos to Sirkeci' },
        paragraphs: {
          tr: [
            '15. yüzyıl sonunda Kahire’de dokunmaya başlayan Memlük halıları, kısa sürede Akdeniz ticaret ağının en değerli lüks nesnelerinden biri oldu. Venedikli ressamların masa örtüsü gibi resmettiği bu halılar, aslında yüksek matematiksel simetrileriyle birer gök kubbe tasviridir.',
            'Kırmızı, gece mavisi ve yumuşak adaçayı yeşilinin dengeli buluşması, günümüzün sade taş ve ahşap mimarisinde de çarpıcı bir odak noktası yaratır.',
          ],
          en: [
            'First woven in late-15th-century Cairo, Mamluk carpets swiftly became prized treasures along Mediterranean trade routes, appearing in Venetian portraits draped richly across tables and balconies.',
            'Their glowing balance of crimson, sapphire-indigo, and mossy sage translates effortlessly into contemporary architecture—bridging antique scholarly geometry with modern serenity.',
          ],
        },
      },
      {
        heading: { tr: 'Atölye Simetrisinde Kayseri Ekolü', en: 'Architectural Precision in Kayseri' },
        paragraphs: {
          tr: [
            'Tıpkı Memlük saray geleneği gibi Kayseri atölyeleri de ölçülü planlar, dengeli tekrarlar ve uzun ömürlü pamuk çözgü kullanımıyla ayrışır. Çok renkli gül madalyonlarının sakin fildişi zemine dağıldığı büyük salon halıları, mekânı boğmadan zenginleştirir.',
          ],
          en: [
            'Like historic court workshops, Kayseri relies on disciplined cartoons, repeatable rhythm, and stable cotton foundations. Its ivory all-over gül carpets enrich large rooms quietly without overwhelming furniture lines.',
          ],
        },
      },
    ],
    linkedRugIds: ['mamluk-mmk0032', 'kayseri-260090'],
  },
  {
    id: 'el-dokuma-hali-ve-kilim-bakimi',
    slug: 'el-dokuma-hali-ve-kilim-bakimi',
    category: { tr: 'Koruma & Bakım', en: 'Care & Conservation' },
    title: {
      tr: 'El Dokuma Halı, Kilim ve Tülü Bakım Rehberi',
      en: 'Conserving Handwoven Carpets, Kilims & Tülü',
    },
    dek: {
      tr: 'Yün halılarınızın, düz dokuma kilimlerinizin ve boyasız uzun havlı Tülü parçalarınızın kuşaklar boyu yaşaması için temel kurallar.',
      en: 'Quiet conservation rituals practiced by collectors to help your knotted rugs, antique kilims, and long-pile Tülü endure for generations.',
    },
    readingMinutes: 4,
    coverImage: '/rugs/tulu-detail.webp',
    pullQuote: {
      tr: '“İyi bir el dokuma halı eskimedikçe güzelleşir; tek ihtiyacı nefes alan bir zemin ve ölçülü ışıktır.”',
      en: '“A fine handwoven rug only grows richer with age—what it asks for most is breathable ground and measured light.”',
    },
    sections: [
      {
        heading: { tr: 'Günlük Ritüel & Işık Dengesi', en: 'Daily Care & Measured Light' },
        paragraphs: {
          tr: [
            'Düğüm halıları ve uzun havlı Tülü parçalarını her zaman dönen fırçasız süpürge ucuyla ve hav yönünde nazikçe temizleyin. İlikli düz dokuma kilimlerde ise kenar saçaklarını içine çekmeyecek düşük emiş gücü kullanın.',
            'Halınızın tek bir köşesi sürekli doğrudan öğle güneşi alıyorsa altı ayda bir 180 derece çevirin; böylece doğal kök boyalar zamanla homojen ve asil bir yumuşaklık kazanır.',
          ],
          en: [
            'Always vacuum knotted rugs and long-pile Tülü pieces with a flat attachment—never a rotating beater bar—moving gently with the direction of the pile. For slit-tapestry kilims, reduce suction and step away from delicate fringes.',
            'Rotate pieces 180° every six months if sunlight grazes one edge, allowing organic vegetable dyes to mellow evenly across the whole textile.',
          ],
        },
      },
      {
        heading: { tr: 'Leke Müdahalesi & Saklama', en: 'Spills & Long-Term Storage' },
        paragraphs: {
          tr: [
            'Sıvı döküldüğünde asla sertçe ovalamayın; beyaz, boyasız bir pamuk bezle bastırarak sıvıyı emdirin. Kimyasal halı şampuanları yünün doğal lanolinini bozacağı için birkaç yılda bir yalnızca uzman el halısı temizleyicisine başvurun.',
            'Uzun süreli saklama gerekiyorsa halınızı asla kare şeklinde katlamayın; nefes alan pamuklu kılıf içinde rulo yaparak kuru bir yerde muhafaza edin.',
          ],
          en: [
            'Blot liquid spills immediately with a clean, undyed cotton cloth—never scrub. Avoid harsh supermarket detergents that strip wool’s protective lanolin; trust specialist handwoven-rug washers every few years.',
            'When storing, roll loosely along the grain inside breathable cotton cloth rather than creasing into flat folds.',
          ],
        },
      },
    ],
    linkedRugIds: ['fethiye-030514', 'kars-220185', 'tulu-160145'],
  },
];

export function getArticleById(id) {
  return ARTICLES.find((a) => a.id === id || a.slug === id) ?? null;
}
