// Bilingual editorial blog essays bridged directly to pieces hanging in the 3D gallery.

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
    coverImage: '/rugs/reyhanli.webp',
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
          tr: 'En Sık Karşılaşılan Dört Arketip',
          en: 'Four Enduring Archetypes to Spot in the Gallery',
        },
        paragraphs: {
          tr: [
            'Göz ve Muska (Nazarlık): Üçgen ya da eşkenar dörtgen biçimindeki göz motifleri, özellikle açık krem zeminlerin ortasında veya madalyonların tam kalbinde yer alır. Amaç, evin huzurunu kem bakışlardan sakınmaktır.',
            'Koçboynuzu & Eli Belinde: Gücü, üretkenliği ve aile soyunun devamlılığını anlatan bu ikiz semboller, Anadolu halıcılığında en köklü bereket işaretleridir. Yağcıbedir’in alt eteğinde ve Döşemealtı bordürlerinde kolayca seçilebilir.',
            'Yaşam Ağacı & Kuşlar: Kökleriyle toprağa, dallarıyla göğe uzanan stilize ağaçlar uzun ömrü temsil eder. Aralarına gizlenmiş minik kuşlar ise güzel haberlerin ve sevginin müjdecisidir.',
          ],
          en: [
            'Eye & Amulet (Muska): Triangles and small stepped lozenges placed inside open fields or medallion centers stand guard over the household, deflecting envious glances.',
            'Ram’s Horn & Eli Belinde: Invoking strength, vitality, and family continuity, these coiled horns and arms-akimbo silhouettes appear frequently along Yağcıbedir ends and Döşemealtı borders.',
            'Tree of Life & Birds: Anchored in earth and reaching skyward, stylized trees—like the striking columns on our Kars kilim—symbolize renewal. Hidden birds signal awaited tidings and devotion.',
          ],
        },
      },
    ],
    linkedRugIds: ['milas-260241', 'dosemealti-261002', 'reyhanli-090144'],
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
    coverImage: '/rugs/dosemealti.webp',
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
    coverImage: '/rugs/mamluk.webp',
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
      tr: 'El Dokuma Halı ve Antik Kilim Bakım Rehberi',
      en: 'Conserving Handwoven Carpets & Antique Kilims',
    },
    dek: {
      tr: 'Yün halılarınızın ve düz dokuma kilimlerinizin bir sonraki kuşağa ilk günkü zarafetiyle ulaşması için dört temel kural.',
      en: 'Four quiet rituals practiced by museum conservators to help your handwoven rugs and flat-weave kilims endure for generations.',
    },
    readingMinutes: 4,
    coverImage: '/rugs/kars.webp',
    pullQuote: {
      tr: '“İyi bir el dokuma halı eskimedikçe güzelleşir; tek ihtiyacı nefes alan bir zemin ve ölçülü ışıktır.”',
      en: '“A fine handwoven rug only grows richer with age—what it asks for most is breathable ground and measured light.”',
    },
    sections: [
      {
        heading: { tr: 'Günlük Ritüel & Işık Dengesi', en: 'Daily Care & Measured Light' },
        paragraphs: {
          tr: [
            'Düğüm halıları her zaman dönen fırçasız süpürge ucuyla ve hav yönünde nazikçe temizleyin. İlikli düz dokuma kilimlerde ise kenar saçaklarını içine çekmeyecek düşük emiş gücü kullanın.',
            'Halınızın tek bir köşesi sürekli doğrudan öğle güneşi alıyorsa altı ayda bir 180 derece çevirin; böylece doğal kök boyalar zamanla homojen ve asil bir yumuşaklık kazanır.',
          ],
          en: [
            'Always vacuum knotted rugs with a flat attachment—never a rotating beater bar—moving gently with the direction of the pile. For slit-tapestry kilims, reduce suction and step away from delicate fringes.',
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
    linkedRugIds: ['fethiye-030514', 'kars-220185', 'reyhanli-090144'],
  },
];

export function getArticleById(id) {
  return ARTICLES.find((a) => a.id === id || a.slug === id) ?? null;
}
