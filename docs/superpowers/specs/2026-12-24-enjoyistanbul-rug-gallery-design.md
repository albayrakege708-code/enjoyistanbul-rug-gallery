# Enjoy Istanbul — 3D Halı Sanat Galerisi & Editoryal Blog Tasarım Belgesi

**Tarih:** 2026-12-24
**Marka:** Enjoy Istanbul (Hakan Albayrak) — Ebusuud Cd No:1, Sirkeci, Fatih, 34110 İstanbul, Türkiye
**İletişim:** WhatsApp `+90 536 262 1799` · `info@enjoyistanbul.com` · `https://www.enjoyistanbul.com`
**Hedef:** Minimal ve lüks, çift dilli (TR/EN) 3D asılı halı sanat galerisi, interaktif halı inceleme stüdyosu, editoryal blog ve hibrit Halı Küratörü.

## Amaç ve Vizyon

Sirkeci'deki Enjoy Istanbul mağazasının el dokuma halı ve kilimlerini klasik bir e-ticaret ızgarası yerine, ziyaretçinin gerçek bir sanat galerisinde dolaşır gibi keşfedeceği dijital bir müze deneyimine taşımak. Her halı duvarlarda pirinç askılarla asılı sergilenir; ziyaretçi yanına yürüyüp veya tıklayarak süzülüp etkileşime girdiğinde dokuyu büyüteçle inceler, motiflerin anlamlarını keşfeder, 3D açıdan ve minimalist oda ortamlarında görür, tarihçesini okur, Halı Küratörü'ne soru sorar ve tatmin olmazsa doğrudan Hakan Bey'e WhatsApp veya e-posta üzerinden ulaşır.

## Kapsam ve Hedefler

- **Üyelik duvarı yok:** Ziyaretçi doğrudan 3D galeriye adım atar.
- **Gündüz Turu / Gece Turu:** Üst menüden her an değiştirilebilir; hem arayüz renklerini hem 3D galerinin mimari malzemelerini ve aydınlatmasını (traverten gün ışığı ↔ antrasit duvar + sıcak müze spot ışıkları) değiştirir.
- **Çift Dilli (TR / EN):** Varsayılan `tr`, üst menüden anında `en` geçişi, `localStorage` kalıcılığı.
- **3D Sanat Galerisi:**
  - İki kanatlı müze koridorunda 8 gerçek Enjoy Istanbul halı/kilimi (4 Anadolu düğüm halısı, 4 kilim & Doğu mirası).
  - Serbest yürüyüş (`WASD` / ok tuşları + fare/dokunma bakış açısı) ve tıklayarak süzülme (halı, zemin veya alt dizin şeridi).
  - WebGL desteklemeyen cihazlar için otomatik 2D Müze Koridoru yedeği.
- **İnteraktif Halı Stüdyosu (`<dialog>`):**
  - **Doku & Motif Modu:** 2.8× optik büyüteç + gerçek motiflere hizalı tıklanabilir bilgi noktaları.
  - **3D İnceleme Modu:** Etkileşimli tekil 3D halı sahnesi, asılı/yerde görünüm ve ışık açısı kaydırıcısı.
  - **Oda Önizlemesi Modu:** 3 minimalist lüks oda ortamında gerçek oranlı perspektif yerleştirme, ölçek/konum/döndürme kontrolleri.
  - **Künye & Satın Alma:** Doğrulanmış `enjoyistanbul.com` ürün bağlantısı.
- **Hibrit Halı Küratörü:** İncelenen halının künyesine, motiflerine, bakım ve oda tavsiyelerine hakim TR/EN sohbet asistanı (ücretsiz katmanda yerel uzman küratör motoru; `GEMINI_API_KEY` tanımlandığında otomatik canlı Gemini yükseltmesi) + her yanıtın altında halı kodu ve soruyu içeren doğrudan Hakan Bey WhatsApp/e-posta yönlendirmesi.
- **Editoryal Blog & Galeri Köprüsü:** 4 kapsamlı TR/EN yazı; her yazıda ilgili halının yanına götüren "3D Galeride Bu Halının Yanına Git" bağlantısı.

## Kapsam Dışı (İlk Sürüm)

- Yönetim paneli (admin CMS) ve yeni halı yükleme arayüzü.
- Sepet / ödeme alma (satın alma doğrudan `enjoyistanbul.com` ve WhatsApp üzerinden gerçekleşir).
- Kullanıcı hesapları / giriş sistemi.

## Değerlendirilen Yaklaşımlar

1. **Canlı Yayınlanan Tam Platform (Seçilen):** Google Cloud Starter Tier / Cloud Run üzerinde canlı web adresi ve sunucu tarafı küratör katmanı ile yayınlanan tam uygulama. İleride özel alan adı ve yönetim paneli eklemeye hazır.
2. **Yayınlamaya Hazır Yerel Kod:** Aynı uygulama bulut yayını olmadan teslim edilir; canlı adres oluşmaz.
3. **Sunucusuz Statik Galeri:** Sıfır sunucu maliyeti ancak gerçek yapay zeka yükseltme katmanı olmadan.

## Sergilenen 8 Gerçek Parça

- **Anadolu Düğüm Halıları Kanadı (Sol Duvar):** Milas `#260241`, Döşemealtı `#261002`, Yağcıbedir `#260551`, Kayseri `#260090`
- **Kilim & Doğu Mirası Kanadı (Sağ Duvar):** Mamluk `#MMK0032`, Antik Reyhanlı Kilimi `#090144`, Fethiye Kilimi `#030514`, Kars Kilimi `#220185`

## Uygulama Kararları

- Orijinal ürün fotoğrafları güvenle `public/rugs/` içine paketlenir (dış bağlantı kırılmalarına karşı sıfır risk, hızlı WebGL dokusu).
- Minimal oda önizleme sahneleri `public/rooms/` içinde 3 özgün yüksek kaliteli mimari görselle sunulur.
- Arka plandaki 3D WebGL döngüsü sekme gizlendiğinde, galeri görünüm dışındayken veya stüdyo penceresi açıkken duraklatılır.
