<div align="center">

<img src="docs/01-kapak.png" alt="ATÖLYE BÜTÇE VE MALZEME TAKİP SİSTEMİ — Enes Öztürk elmas imzalı kapak" width="100%">

# ATÖLYE BÜTÇE VE MALZEME TAKİP SİSTEMİ

**OpenOffice Calc mimarisiyle kurgulanmış beş sayfalı atölye çalışma kitabı: malzeme kataloğu, satın alma hareketleri, KDV/iskonto, stok ve aylık bütçe sapması.**

[![Doğrulama](https://img.shields.io/badge/Do%C4%9Frulama-lint%20%2B%20build%20ge%C3%A7ti-2EA043?style=for-the-badge)](https://github.com/EnesBinMalik/atolye-butce-malzeme-takip-sistemi)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white&style=for-the-badge)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6-3178C6?logo=typescript&logoColor=white&style=for-the-badge)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white&style=for-the-badge)](https://vite.dev/)

[![Elmas İmzalı](https://img.shields.io/badge/Elmas%20%C4%B0mzal%C4%B1-Enes%20%C3%96zt%C3%BCrk-D4AF37?style=for-the-badge&logo=diamond&logoColor=white)](https://github.com/EnesBinMalik)
[![Premium](https://img.shields.io/badge/Premium-Elmas%20Seri-F43F5E?style=for-the-badge)](https://github.com/EnesBinMalik/atolye-butce-malzeme-takip-sistemi)
[![Durum](https://img.shields.io/badge/Durum-Tamamland%C4%B1-2EA043?style=for-the-badge)](https://github.com/EnesBinMalik/atolye-butce-malzeme-takip-sistemi)
[![Lisans](https://img.shields.io/badge/Lisans-T%C3%BCm%20Haklar%20Sakl%C4%B1%C4%9F%C4%B1-6E7681?style=for-the-badge)](https://github.com/EnesBinMalik/atolye-butce-malzeme-takip-sistemi)

<img src="docs/rozet-enes-ozturk.png" alt="Enes Öztürk beş kare yörüngeli elmas tamamlama rozeti" width="100%">

</div>

---

## Hakkında

**Atölye Bütçe ve Malzeme Takip Sistemi**, bir üretim atölyesinin malzeme maliyetlerini, stok durumunu ve aylık bütçe sapmasını tek bir çalışma kitabı metaforunda toplar. Beş sekme — `Ozet_Panel`, `Malzeme_Listesi`, `Satin_Alma_Hareketleri`, `Aylik_Butce_Karsilastirma` ve `Calc_Mimarisi` — sırasıyla yönetici özeti, katalog, hareket defteri, bütçe matrisi ve formül rehberi olarak çalışır.

Hesaplama katmanı saf bir `evaluateWorkbook` fonksiyonudur: hareketlerden malzeme tüketimi ve maliyeti, malzemelerden stok durumu, bütçe satırlarından sapma ve kullanım oranları türetilir. Satın alma hareketlerinde brüt tutar, iskonto, net matrah ve KDV ayrı ayrı hesaplanır; sarf çıkışları maliyete girdiğinde stok azaltır. What-If simülatörü ana kayıtları bozmadan fiyat, iskonto ve KDV senaryolarını yeniden değerlendirir.

> Bu uygulamanın tasarımı, mimarisi ve elmas mührü **Enes Öztürk**'e aittir.

---

## Öne çıkan yetenekler

| Yetenek | Teknik karşılık |
| --- | --- |
| **Beş çalışma sayfası** | Özet panel, malzeme listesi, hareketler, bütçe matrisi ve Calc mimarisi. |
| **14 malzeme** | SKU, kategori, birim fiyat, KDV oranı, başlangıç ve kritik stok eşiği. |
| **20 hareket** | 15 satın alma ve 5 sarf çıkışı; Ekim–Aralık 2026. |
| **KDV ve iskonto** | Net matrah ₺46.374,30, KDV ₺9.136,86, iskonto tasarrufu ₺3.585,70. |
| **Bütçe matrisi** | 3 dönem × 5 kategori = 15 satır; sapma, kullanım ve durum rozetleri. |
| **Stok uyarıları** | 4 kritik stok, 10 yeterli; stok değeri ₺72.335,00. |
| **DÜŞEYARA hata testi** | Geçersiz malzeme kodu için `#YOK` satırı ve formül hata sayacı. |
| **What-If simülatörü** | Fiyat −20…+40, ek iskonto 0…15, KDV mevcut/%10/%20. |
| **Formül çubuğu** | Hücre adresi, EN/TR formül dili ve panoya kopyalama. |
| **El yazım grafikler** | Aylık bütçe, kategori doluluğu ve KDV/iskonto şeritleri. |
| **Kalıcılık** | `enes_ozturk_calc_workbook_v1` anahtarlı `localStorage` ve sıfırlama düğmesi. |
| **EÖ elmas mührü** | Beş farklı gerçek kare ve projeye özel elmas tamamlama rozeti. |

---

## Veri ve sayfa modeli

| Varlık / sayfa | Öğe | Anahtar / aralık | Açıklama |
| --- | --- | --- | --- |
| ``INITIAL_MATERIALS`` | 14 | A–N | Malzeme kodu, ad, kategori, fiyat, KDV, stok ve türetilen alanlar. |
| ``INITIAL_TRANSACTIONS`` | 20 | A–Q | H-001…H-020; tarih, tür, kod, miktar, iskonto, tutarlar, hata durumu. |
| ``INITIAL_BUDGETS`` | 15 | A–I | Dönem × kategori; planlanan limit ve türetilen sapma alanları. |
| ``PERIODS`` | 3 | 2026-10…12 | Ekim, Kasım ve Aralık 2026. |
| ``CATEGORIES`` | 5 | — | Otomasyon, mekanik, sarf, baskı, etkinlik/lojistik. |

---

## Hesaplama ve uygulama katmanı

| Katman | Uygulama |
| --- | --- |
| **1. Hareket adımı** | Kod büyük harfe çevrilir; bilinmeyen kod, geçersiz miktar ve iskonto aralığı uyarı üretir. |
| **2. Malzeme adımı** | Alınan/sarf edilen miktarlar; `currentStock = initial + purchase − consumption`. |
| **3. Bütçe adımı** | Dönem × kategori için gerçekleşen, kalan, sapma ve kullanım oranı. |
| **4. Özet adımı** | Aylık ve kategori toplamları, net/kdv/iskonto kırılımı. |
| **5. Biçimlendirme** | `formatTRY` ve `formatPct`, tr-TR yerel ayarıyla ₺ ve virgüllü yüzde. |
| **Senaryo** | Ana dizileri bozmadan `evaluateWorkbook` yeniden çağrılır; etkin iskonto 0…0,65 aralığına kırpılır. |
| **Hücre bilgisi** | `buildCellInfo` EN/TR formül metinleri üretir; hesapları yürütmez. |

---

## Görsel seti — beş ayrı gerçek arayüz karesi

Aşağıdaki kapaklar, çalışan uygulamanın farklı ekran durumlarından alınmış **beş ayrı gerçek kareyi** gösterir. Her kare farklı bir görsel kompozisyonla işlenmiştir; aynı kare iki kapakta tekrar kullanılmaz.

### 1. Özet panel

`docs/01-kapak.png` — Dört KPI kartı, üç grafik, what-if simülatörü ve bütçe uyarıları.

<img src="docs/01-kapak.png" alt="ATÖLYE BÜTÇE VE MALZEME TAKİP SİSTEMİ — Özet panel, Enes Öztürk elmas imzalı gerçek arayüz karesi" width="100%">

### 2. Malzeme listesi

`docs/02-kapak.png` — A–N ızgarası, filtreler ve `Kataloğa Yeni Malzeme Tanımla` formu.

<img src="docs/02-kapak.png" alt="ATÖLYE BÜTÇE VE MALZEME TAKİP SİSTEMİ — Malzeme listesi, Enes Öztürk elmas imzalı gerçek arayüz karesi" width="100%">

### 3. Satın alma hareketleri

`docs/03-kapak.png` — `Hata Kontrolünü Test Et` sonrası `#YOK` satırı ve formül hatası sayacı.

<img src="docs/03-kapak.png" alt="ATÖLYE BÜTÇE VE MALZEME TAKİP SİSTEMİ — Satın alma hareketleri, Enes Öztürk elmas imzalı gerçek arayüz karesi" width="100%">

### 4. Aylık bütçe karşılaştırma

`docs/04-kapak.png` — 15 satırlık matris, durum rozetleri ve doluluk çubukları.

<img src="docs/04-kapak.png" alt="ATÖLYE BÜTÇE VE MALZEME TAKİP SİSTEMİ — Aylık bütçe karşılaştırma, Enes Öztürk elmas imzalı gerçek arayüz karesi" width="100%">

### 5. Calc mimarisi

`docs/05-kapak.png` — Türkçe formül kataloğu, koşullu biçimlendirme ve veri geçerliliği kuralları.

<img src="docs/05-kapak.png" alt="ATÖLYE BÜTÇE VE MALZEME TAKİP SİSTEMİ — Calc mimarisi, Enes Öztürk elmas imzalı gerçek arayüz karesi" width="100%">

---

## Kurulum

**Gereksinimler:** Node.js 20+ ve modern bir tarayıcı.

```bash
git clone https://github.com/EnesBinMalik/atolye-butce-malzeme-takip-sistemi.git
cd atolye-butce-malzeme-takip-sistemi
npm install
npm run dev
```

`npm install` sonrası `npm run dev` uygulamayı `http://localhost:3000` adresinde açar. `Verileri Sıfırla` düğmesi tüm tabloyu başlangıç verilerine döndürür; tarayıcı `localStorage` değerini temizlemek de aynı sonucu verir. `.env.example` yalnızca kaynak şablondan kalan isteğe bağlı dosyadır; uygulamanın çalışması için API anahtarı gerekmez.

Diğer komutlar:

```bash
npm run lint      # TypeScript tip kontrolü (tsc --noEmit)
npm run build     # Üretim derlemesi (dist/)
npm run preview   # Derlemeyi yerelde önizle
```

---

## Teknik mimari

```text
Enes Öztürk / Atölye Bütçe Sistemi
        │
        ▼
[ React 19 + TypeScript + Vite 8 ] ─► App.tsx ─► 5 sekme
        │
        ├──► initialData ─► 14 malzeme · 20 hareket · 15 bütçe
        ├──► calcEngine ─► hareket ─► malzeme ─► bütçe ─► özet
        ├──► OzetPanel ──► KPI ─► grafikler ─► what-if senaryosu
        ├──► Malzeme/Hareket/Bütçe ─► düzenlenebilir A:N / A:Q / A:I ızgaralar
        └──► FormulaBar ──► EN/TR formül metni ─► panoya kopyalama
```

### Kaynak dosya haritası

```text
src/App.tsx                      Beş sayfalık durum makinesi, kalıcılık ve sıfırlama
src/types/workbook.ts            SheetId, formül dili ve hesaplanmış tipler
src/data/initialData.ts          14 malzeme · 20 hareket · 15 bütçe satırı
src/utils/calcEngine.ts          Beş adımlı hesaplama hattı ve biçimlendiriciler
src/components/OzetPanel.tsx     KPI'lar, dönem seçimi, simülatör ve uyarılar
src/components/MalzemeListesi.tsx A:N ızgarası, filtreler ve ekleme formu
src/components/SatinAlmaHareketleri.tsx A:Q defteri ve hata testi
src/components/AylikButceKarsilastirma.tsx A:I matris ve durum filtresi
src/components/CalcMimarisi.tsx  Formül ve kural rehberi
src/components/Charts.tsx        El yazım SVG/CSS grafikler
src/components/FormulaBar.tsx    Hücre bilgisi, EN/TR geçişi ve kopyalama
```

---

## Dürüstlük notları

Aşağıdaki sınırlar bilinçli olarak belirtilmiştir; proje tanıtımında abartılı iddia kullanılmaz:

1. Depoda gerçek `.ods` dosyası veya OpenOffice Calc çalışma zamanı yoktur; formül metinleri belgedir, sayıları TypeScript üretir.
2. `.env.example` ve eski şablonda Gemini anahtarından bahsedilir; kaynak kodda AI çağrısı veya sunucu yoktur.
3. Arka uç, veritabanı, kimlik doğrulama ve çok kullanıcılı senkronizasyon yoktur; kalıcılık yalnızca `localStorage`'tadır.
4. Arayüzde beş sekme vardır; mimari metnindeki 'dört sayfa' ifadesi özet panel dışındaki operasyon sayfalarını anlatır.
5. `İşlem` sayacı sarf çıkışlarını da içerir; satın alma adedi olarak okunmamalıdır.
6. Üçüncü grafik yalnızca net tutar ve KDV segmentlerini çizer; iskonto tasarrufu ayrı bir kartta gösterilir.

---

## Doğrulama

`npm run lint` ve `npm run build` bu depoda başarıyla çalıştırıldı: **Doğrulama: lint + build geçti** — TypeScript 0 hata, Vite üretim derlemesi 0 hata.

Beş ham kare çalışan uygulamadan alındı; tüm kare çiftleri arasında belirgin piksel farkı ölçüldü ve tarayıcı `pageerror` sayısı **0** oldu. Altı PNG `PIL.verify()` ile doğrulandı; kapak ve rozet metinleri OCR ile kontrol edildi. Depoda gizli anahtar, yabancı üretim dosyası veya GitHub Actions iş akışı yoktur.

---

## İmza

<div align="center">

[![Geliştirici](https://img.shields.io/badge/Geli%C5%9Ftirici-Enes%20%C3%96zt%C3%BCrk-D4AF37?style=for-the-badge&logo=github&logoColor=white)](https://github.com/EnesBinMalik)
[![Elmas İmza](https://img.shields.io/badge/Elmas%20%C4%B0mza-Enes%20%C3%96zt%C3%BCrk-F43F5E?style=for-the-badge&logo=diamond&logoColor=white)](https://github.com/EnesBinMalik)

**Bu kod, beş görsel ve elmas tamamlama rozeti Enes Öztürk'ün kişisel imzasını taşır.**

© 2026 Enes Öztürk — Tüm hakları saklıdır.

</div>
