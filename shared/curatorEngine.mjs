import { GoogleGenAI } from '@google/genai';
import { RUGS, STORE_INFO, getRugById } from './rugs.mjs';

export function buildEscalationLinks({ rug, locale = 'tr', question = '' }) {
  const isEn = locale === 'en';
  const safeQ = String(question || '').trim().slice(0, 280);
  const rugLabel = rug
    ? `${isEn ? rug.title.en : rug.title.tr} (#${rug.sku}, ${rug.sizeLabel})`
    : isEn
      ? 'Enjoy Istanbul Rug Collection'
      : 'Enjoy Istanbul Halı Koleksiyonu';

  const summaryText = isEn
    ? safeQ
      ? `Hello Hakan Bey, I was exploring ${rugLabel} on the Enjoy Istanbul Gallery. My question: "${safeQ}"`
      : `Hello Hakan Bey, I would like personal advice about ${rugLabel}.`
    : safeQ
      ? `Merhaba Hakan Bey, Enjoy Istanbul Halı Galerisi’nde ${rugLabel} parçasını inceliyordum. Şu konuda bilginizi rica edebilir miyim: "${safeQ}"`
      : `Merhaba Hakan Bey, ${rugLabel} hakkında birebir bilgi almak istiyorum.`;

  const subject = isEn
    ? `Inquiry: ${rugLabel}`
    : `Halı Danışmanlığı: ${rugLabel}`;

  return {
    whatsappUrl: `https://wa.me/${STORE_INFO.whatsappNumber}?text=${encodeURIComponent(summaryText)}`,
    emailUrl: `mailto:${STORE_INFO.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(summaryText)}`,
    summaryText,
  };
}

function getQuickFollowUps(rug, locale) {
  const isEn = locale === 'en';
  if (!rug) {
    return isEn
      ? [
          'Which rug suits a minimalist travertine salon?',
          'What is the difference between a carpet and a kilim?',
          'How can I visit the Sirkeci gallery?',
        ]
      : [
          'Traverten zeminli sade bir salona hangi halı uyar?',
          'Düğüm halı ile kilim arasındaki fark nedir?',
          'Sirkeci’deki mağazanızı nasıl ziyaret edebilirim?',
        ];
  }
  return isEn
    ? [
        'What do the motifs on this piece mean?',
        'Would this suit a bright minimalist room?',
        'How should I care for and clean it?',
      ]
    : [
        'Bu halıdaki motifler ne anlama geliyor?',
        'Aydınlık, minimalist bir odaya uyar mı?',
        'Bakımı ve temizliği nasıl yapılmalı?',
      ];
}

function detectIntents(text) {
  const q = text.toLocaleLowerCase('tr-TR');
  const intents = new Set();

  if (/(motif|desen|sembol|anlam|yıldız|göbek|madalyon|kuş|ağaç|boynuz|nazar|symbol|pattern|meaning|star|bird|tree|horn|diamond|abrash|medallion)/.test(q)) {
    intents.add('motif');
  }
  if (/(tarih|yöre|köken|nereden|eski|yaş|dönem|hikaye|hikâye|history|origin|region|where|age|old|vintage|antique|era|story|made)/.test(q)) {
    intents.add('history');
  }
  if (/(bakım|temiz|yıka|güneş|leke|rulo|sakla|süpür|care|clean|wash|sun|stain|store|roll|vacuum|protect)/.test(q)) {
    intents.add('care');
  }
  if (/(oda|salon|parke|zemin|renk|uyar|uyum|mobilya|ölçü|boyut|büyük|küçük|en|boy|room|living|floor|wood|oak|walnut|travertine|color|match|size|dimension|cm|ft|fit)/.test(q)) {
    intents.add('room');
  }
  if (/(yün|ipek|pamuk|düğüm|dokuma|boya|kök|malzeme|material|wool|cotton|knot|weave|dye|natural|reversible|flat)/.test(q)) {
    intents.add('craft');
  }
  if (/(fiyat|ücret|indirim|kargo|gönderim|ödeme|rezerve|satın|sipariş|gümrük|sertifika|orijinal|price|cost|discount|shipping|ship|deliver|pay|reserve|buy|order|customs|authentic|certificate)/.test(q)) {
    intents.add('commerce');
  }
  if (/(karşılaştır|benzer|başka|fark|diğer|öneri|compare|similar|other|difference|recommend|kilim|carpet)/.test(q)) {
    intents.add('compare');
  }
  if (/(sirkeci|mağaza|dükkan|adres|ziyaret|hakan|telefon|whatsapp|iletişim|nerede|saat|shop|store|address|visit|contact|hours|location)/.test(q)) {
    intents.add('store');
  }
  if (/(yetmedi|yetersiz|anlamadım|insan|gerçek kişi|tatmin|yardım etmedi|not enough|human|real person|speak to|talk to|unsatisfied|not helpful|still have)/.test(q)) {
    intents.add('escalate');
  }

  return intents;
}

function buildLocalCuratorReply({ rug, locale, message }) {
  const isEn = locale === 'en';
  const intents = detectIntents(message);
  const parts = [];
  let shouldHighlightEscalation = false;

  if (intents.has('escalate')) {
    shouldHighlightEscalation = true;
    parts.push(
      isEn
        ? `Of course — for nuanced questions or personal recommendations, Hakan Albayrak himself is always happy to help directly from our Sirkeci gallery.`
        : `Elbette — daha ayrıntılı, size özel bir değerlendirme için Hakan Albayrak Sirkeci mağazamızdan doğrudan yardımcı olmaktan memnuniyet duyar.`
    );
  }

  if (!rug) {
    if (intents.has('compare')) {
      parts.push(
        isEn
          ? `Our gallery spans four regional chambers: Room I — Anatolian Yörük Knotted Chamber (Milas, Döşemealtı, Yağcıbedir), Room II — Palace & Bedesten Salon (Mamluk, Kayseri), Room III — Antique & Tribal Kilim Vault (Reyhanlı, Fethiye), and Room IV — Highland & Caravanserai Atelier (Kars, Malatya, Tülü).`
          : `Galerimiz dört ayrı yöresel odadan oluşur: Oda I — Anadolu Yörük Düğüm Odası (Milas, Döşemealtı, Yağcıbedir), Oda II — Saray & Atölye Salonu (Memlük, Kayseri), Oda III — Antik & Göçebe Kilim Tonozu (Reyhanlı, Fethiye) ve Oda IV — Doğu Yaylası & Kervansaray Odası (Kars, Malatya, Tülü).`
      );
    }
    if (intents.has('room')) {
      parts.push(
        isEn
          ? `For light travertine or pale oak rooms, the calm ivory Kayseri (#260090), sunlit Milas (#260241), sculptural undyed Tülü (#160145), or earthy Fethiye kilim (#030514) harmonize effortlessly. For dramatic contrast, the midnight-indigo Yağcıbedir (#260551), crimson Malatya (#250758), or espresso Kars kilim (#220185) anchor the room like sculpture.`
          : `Açık traverten veya soluk meşe zeminlerde dingin Kayseri (#260090), sıcak kiremitli Milas (#260241), boyasız uzun havlı Tülü (#160145) ve Fethiye kilimi (#030514) kusursuz uyum sağlar. Daha dramatik bir kontrast ararsanız gece laciverti Yağcıbedir (#260551), kök kızıl Malatya (#250758) ya da koyu espresso Kars kilimi (#220185) mekâna heykelsi bir odak katar.`
      );
    }
    if (intents.has('store')) {
      parts.push(
        isEn
          ? `You can visit Hakan Albayrak and our team in Sirkeci at ${STORE_INFO.address}, or reach us anytime via WhatsApp (${STORE_INFO.whatsappDisplay}) and ${STORE_INFO.email}.`
          : `Hakan Albayrak ve ekibimizi ${STORE_INFO.address} adresindeki mağazamızda ziyaret edebilir ya da WhatsApp (${STORE_INFO.whatsappDisplay}) ve ${STORE_INFO.email} üzerinden dilediğiniz an ulaşabilirsiniz.`
      );
    }
    if (intents.has('commerce')) {
      shouldHighlightEscalation = true;
      parts.push(
        isEn
          ? `Every rug and kilim in this gallery is a verified, unique piece from enjoyistanbul.com with worldwide express shipping (FedEx/UPS/DHL). For custom quotes, reservations, or multiple-piece inquiries, Hakan Bey can respond directly on WhatsApp.`
          : `Galerideki her halı ve kilim enjoyistanbul.com üzerinde yer alan tek parça, özgün eserlerdir; dünya geneline hızlı kargo (FedEx/UPS/DHL) ile gönderilir. Özel fiyat, rezervasyon veya yurtdışı teslimat süresi için Hakan Bey’e doğrudan WhatsApp’tan yazabilirsiniz.`
      );
    }
    if (parts.length === 0) {
      parts.push(
        isEn
          ? `Welcome to the Enjoy Istanbul Rug Archive. Walk up to any hanging rug on the gallery walls to explore its loupe detail, clickable motifs, room preview, and history — or ask me about choosing between Anatolian knotted carpets and flat-weave kilims.`
          : `Enjoy Istanbul Halı Galerisi’ne hoş geldiniz. Duvarda asılı herhangi bir halının yanına gidip büyüteç, tıklanabilir motifler, 3D açı ve oda önizlemesini açabilir; ya da Anadolu düğüm halıları ile kilimler arasında seçim yapmak için bana dilediğinizi sorabilirsiniz.`
      );
    }
    return { reply: parts.join('\n\n'), shouldHighlightEscalation };
  }

  // Rug-specific curated responses
  const title = isEn ? rug.title.en : rug.title.tr;
  const region = isEn ? rug.region.en : rug.region.tr;
  const era = isEn ? rug.era.en : rug.era.tr;
  const weave = isEn ? rug.weaveType.en : rug.weaveType.tr;
  const material = isEn ? rug.material.en : rug.material.tr;
  const dyes = isEn ? rug.dyes.en : rug.dyes.tr;
  const care = isEn ? rug.careTips.en : rug.careTips.tr;
  const room = isEn ? rug.roomAdvice.en : rug.roomAdvice.tr;

  if (intents.has('motif')) {
    const motifLines = rug.motifs
      .map((m) =>
        isEn
          ? `• **${m.name.en}** (${m.symbol.en}): ${m.meaning.en}`
          : `• **${m.name.tr}** (${m.symbol.tr}): ${m.meaning.tr}`
      )
      .join('\n');
    parts.push(
      isEn
        ? `Each visible emblem on the **${title}** (#${rug.sku}) carries traditional meaning:\n${motifLines}\n\nYou can also tap the numbered pins directly on the rug in **Texture & Motifs** mode to locate them visually.`
        : `**${title}** (#${rug.sku}) üzerindeki başlıca motifler şu anlamları taşır:\n${motifLines}\n\nBu noktaları görsel üzerinde görmek için **Doku & Motifler** sekmesindeki numaralı iğnelere dokunabilirsiniz.`
    );
  }

  if (intents.has('history')) {
    const s = isEn ? rug.story.en[0] : rug.story.tr[0];
    parts.push(
      isEn
        ? `**Provenance (${region} · ${era}):** ${s}`
        : `**Köken & Dönem (${region} · ${era}):** ${s}`
    );
  }

  if (intents.has('craft')) {
    parts.push(
      isEn
        ? `This piece is crafted using **${weave}**, woven from **${material}** (${rug.knotDensity.en}). Its color harmony reflects **${dyes}**.`
        : `Bu parça **${weave}** tekniğiyle, **${material}** kullanılarak dokunmuştur (${rug.knotDensity.tr}). Renk dünyası: **${dyes}**.`
    );
  }

  if (intents.has('room')) {
    parts.push(
      isEn
        ? `**Scale & Room Pairing (${rug.sizeLabel}):** ${room} Try the **Room Preview** tab to position this piece to scale over travertine, walnut, or pale oak floors.`
        : `**Ölçü & Oda Uyumu (${rug.sizeLabel}):** ${room} **Oda Önizlemesi** sekmesinde bu halıyı traverten, ceviz parke veya açık meşe zemin üzerinde ölçekli olarak deneyebilirsiniz.`
    );
  }

  if (intents.has('care')) {
    parts.push(isEn ? `**Conservation & Care:** ${care}` : `**Bakım & Koruma:** ${care}`);
  }

  if (intents.has('compare')) {
    const peers = RUGS.filter((r) => r.id !== rug.id && r.wing === rug.wing)
      .slice(0, 2)
      .map((r) => `${isEn ? r.title.en : r.title.tr} (#${r.sku}, ${r.sizeLabel})`)
      .join(isEn ? ' and ' : ' ve ');
    parts.push(
      isEn
        ? `Within the same gallery wing, you might compare this piece with ${peers}.`
        : `Aynı galeri kanadında bu parçayı ${peers} ile karşılaştırmanızı öneririm.`
    );
  }

  if (intents.has('commerce')) {
    shouldHighlightEscalation = true;
    parts.push(
      isEn
        ? `The listed gallery price for **${title}** (#${rug.sku}) is **$${rug.priceUsd.toLocaleString('en-US')} USD** (one-of-a-kind, complimentary worldwide shipping via enjoyistanbul.com). For customs, room-photo matching, or reserving this unique piece, Hakan Bey can assist you directly below.`
        : `**${title}** (#${rug.sku}) tek parça olup enjoyistanbul.com üzerindeki liste fiyatı **$${rug.priceUsd.toLocaleString('en-US')} USD**’dir (ücretsiz uluslararası kargo). Türkiye içi teslimat, özel iskonto, kendi odanızın fotoğrafıyla değerlendirme veya rezervasyon için aşağıdaki düğmeden doğrudan Hakan Bey’e ulaşabilirsiniz.`
    );
  }

  if (intents.has('store')) {
    shouldHighlightEscalation = true;
    parts.push(
      isEn
        ? `You can inspect this piece in person with Hakan Albayrak at **${STORE_INFO.address}**, or confirm it is on display via WhatsApp (**${STORE_INFO.whatsappDisplay}**) before visiting.`
        : `Bu parçayı **${STORE_INFO.address}** adresindeki mağazamızda Hakan Albayrak eşliğinde yakından görebilirsiniz; gelmeden önce WhatsApp (**${STORE_INFO.whatsappDisplay}**) üzerinden sergide olup olmadığını teyit etmenizi öneririm.`
    );
  }

  if (parts.length === 0) {
    parts.push(
      isEn
        ? `**${title}** (#${rug.sku}) originates from **${region}** (${era}), measures **${rug.sizeLabel}**, and is woven using **${weave}** with **${material}**.\n\n${rug.story.en[1]}\n\nFeel free to ask about its **motifs**, **room pairing**, **care**, or **shipping** — or reach Hakan Bey directly if you need bespoke advice.`
        : `**${title}** (#${rug.sku}), **${region}** yöresine ait (${era}), **${rug.sizeLabel}** ölçüsünde ve **${weave}** tekniğiyle **${material}** kullanılarak dokunmuş seçkin bir parçadır.\n\n${rug.story.tr[1]}\n\nDilerseniz **motif anlamları**, **oda uyumu**, **bakım** veya **satın alma/kargo** hakkında sorabilir ya da daha özel sorularınız için doğrudan Hakan Bey’e ulaşabilirsiniz.`
    );
  }

  return { reply: parts.join('\n\n'), shouldHighlightEscalation };
}

export async function answerCuratorQuestion({
  rugId = null,
  locale = 'tr',
  message = '',
  history = [],
}) {
  const safeLocale = locale === 'en' ? 'en' : 'tr';
  const safeMessage = String(message || '').trim().slice(0, 600);
  const rug = rugId ? getRugById(rugId) : null;
  const escalation = buildEscalationLinks({
    rug,
    locale: safeLocale,
    question: safeMessage,
  });
  const suggestedFollowUps = getQuickFollowUps(rug, safeLocale);

  // Optional live Gemini upgrade when GEMINI_API_KEY is configured in environment
  const apiKey = process.env.GEMINI_API_KEY;
  if (apiKey) {
    try {
      const ai = new GoogleGenAI({ apiKey });
      const activeDossier = rug
        ? JSON.stringify({
            sku: rug.sku,
            title: rug.title,
            region: rug.region,
            era: rug.era,
            sizeLabel: rug.sizeLabel,
            priceUsd: rug.priceUsd,
            weaveType: rug.weaveType,
            material: rug.material,
            dyes: rug.dyes,
            story: rug.story,
            careTips: rug.careTips,
            roomAdvice: rug.roomAdvice,
            motifs: rug.motifs.map((m) => ({
              name: m.name,
              symbol: m.symbol,
              meaning: m.meaning,
            })),
            productUrl: rug.productUrl,
          })
        : 'Visitor is browsing the main gallery hall (no single rug selected).';

      const systemInstruction = `You are the senior museum rug curator for Enjoy Istanbul (owned by Hakan Albayrak, located at ${STORE_INFO.address}, WhatsApp ${STORE_INFO.whatsappDisplay}, email ${STORE_INFO.email}). Respond warmly, concisely, and with quiet scholarly luxury strictly in ${safeLocale === 'en' ? 'English' : 'Turkish'}. Ground every factual detail in the active rug dossier below; never invent prices, SKUs, or provenance. If the visitor asks for discounts, bespoke sizing, shipping quotes, reservations, or appears unsatisfied, encourage them to reach Hakan Bey directly via WhatsApp.\n\nACTIVE RUG:\n${activeDossier}`;

      const contents = [
        ...history
          .slice(-6)
          .filter((h) => h && typeof h.text === 'string' && h.text.trim())
          .map((h) => ({
            role: h.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: h.text.slice(0, 400) }],
          })),
        { role: 'user', parts: [{ text: safeMessage }] },
      ];

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents,
        config: { systemInstruction, temperature: 0.4, maxOutputTokens: 450 },
      });
      const text = response?.text?.trim();
      if (text) {
        const intents = detectIntents(safeMessage);
        return {
          reply: text,
          suggestedFollowUps,
          shouldHighlightEscalation:
            intents.has('commerce') || intents.has('escalate') || intents.has('store'),
          escalation,
          mode: 'gemini',
        };
      }
    } catch {
      // Gracefully fall back to the curated local knowledge engine below.
    }
  }

  const local = buildLocalCuratorReply({
    rug,
    locale: safeLocale,
    message: safeMessage,
  });

  return {
    reply: local.reply,
    suggestedFollowUps,
    shouldHighlightEscalation: local.shouldHighlightEscalation,
    escalation,
    mode: 'curator',
  };
}
