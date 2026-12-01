import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { FormulaLang, SheetId } from '../types/workbook';

interface CalcMimarisiProps {
  formulaLang: FormulaLang;
  onToggleLang: (lang: FormulaLang) => void;
  onNavigateSheet: (sheet: SheetId) => void;
}

interface FormulaDocItem {
  id: string;
  sheet: SheetId;
  cell: string;
  title: string;
  formulaEN: string;
  formulaTR: string;
  purpose: string;
}

const FORMULA_DOCS: FormulaDocItem[] = [
  {
    id: 'f1',
    sheet: 'Satin_Alma_Hareketleri',
    cell: 'E2',
    title: 'Düşey Arama ve #YOK Hata Koruması (Malzeme Adı)',
    formulaEN:
      '=IF(D2="";"";IF(ISNA(VLOOKUP(D2;$Malzeme_Listesi.$A$2:$N$50;2;0));"HATA: Kod Bulunamadı";VLOOKUP(D2;$Malzeme_Listesi.$A$2:$N$50;2;0)))',
    formulaTR:
      '=EĞER(D2="";"";EĞER(EYOKSA(DÜŞEYARA(D2;$Malzeme_Listesi.$A$2:$N$50;2;0));"HATA: Kod Bulunamadı";DÜŞEYARA(D2;$Malzeme_Listesi.$A$2:$N$50;2;0)))',
    purpose:
      'OpenOffice Calc 4.1 sürümünde IFERROR yerleşik olmadığı için ISNA(VLOOKUP(...)) yapısı ile geçersiz malzeme kodu hatası kullanıcı dostu uyarıya dönüştürülür.',
  },
  {
    id: 'f2',
    sheet: 'Satin_Alma_Hareketleri',
    cell: 'K2',
    title: 'İşlem Türüne Göre İskontolu Ara Toplam',
    formulaEN: '=IF(C2="Sarf Çıkışı";0;IF(H2<=0;0;H2*I2*(1-J2)))',
    formulaTR: '=EĞER(C2="Sarf Çıkışı";0;EĞER(H2<=0;0;H2*I2*(1-J2)))',
    purpose:
      'Depodan projeye yapılan sarf çıkışlarında maliyeti sıfır tutar, yalnızca satın alma faturalarında iskonto düşülmüş net matrahı hesaplar.',
  },
  {
    id: 'f3',
    sheet: 'Satin_Alma_Hareketleri',
    cell: 'Q2',
    title: 'Çok Katmanlı Satır Doğrulama ve Hata Kontrolü',
    formulaEN:
      '=IF(ISNA(VLOOKUP(D2;$Malzeme_Listesi.$A$2:$N$50;1;0));"HATA: Geçersiz Kod";IF(H2<=0;"HATA: Miktar <= 0";IF(OR(J2<0;J2>0,5);"UYARI: İskonto Kontrolü";"Geçerli")))',
    formulaTR:
      '=EĞER(EYOKSA(DÜŞEYARA(D2;$Malzeme_Listesi.$A$2:$N$50;1;0));"HATA: Geçersiz Kod";EĞER(H2<=0;"HATA: Miktar <= 0";EĞER(YADA(J2<0;J2>0,5);"UYARI: İskonto Kontrolü";"Geçerli")))',
    purpose:
      'Yanlış girilen malzeme kodunu, sıfır/negatif miktarı ve %50 üzerindeki olağandışı iskontoları bütçe toplamlarına yansımadan önce yakalar.',
  },
  {
    id: 'f4',
    sheet: 'Malzeme_Listesi',
    cell: 'I2',
    title: 'Malzeme Bazlı Toplam Satın Alma Miktarı (SUMPRODUCT)',
    formulaEN:
      '=SUMPRODUCT(($Satin_Alma_Hareketleri.$D$2:$D$100=A2)*($Satin_Alma_Hareketleri.$C$2:$C$100="Satın Alma")*$Satin_Alma_Hareketleri.$H$2:$H$100)',
    formulaTR:
      '=TOPLA.ÇARPIM(($Satin_Alma_Hareketleri.$D$2:$D$100=A2)*($Satin_Alma_Hareketleri.$C$2:$C$100="Satın Alma")*$Satin_Alma_Hareketleri.$H$2:$H$100)',
    purpose:
      'OpenOffice Calc içerisinde çoklu koşul toplamı için en kararlı yöntemdir. Tek koşulda alternatif olarak =SUMIF($Satin_Alma_Hareketleri.$D$2:$D$100;A2;$Satin_Alma_Hareketleri.$N$2:$N$100) kullanılır.',
  },
  {
    id: 'f5',
    sheet: 'Malzeme_Listesi',
    cell: 'M2',
    title: 'Kritik Stok Eşik Kontrolü',
    formulaEN: '=IF(K2<=L2;"Kritik Stok";IF(K2<=L2*1,35;"Sınırda";"Yeterli"))',
    formulaTR: '=EĞER(K2<=L2;"Kritik Stok";EĞER(K2<=L2*1,35;"Sınırda";"Yeterli"))',
    purpose:
      'Mevcut stok kritik seviyenin altına düştüğünde veya %35 yakınlık bandına girdiğinde yeniden sipariş uyarısı üretir.',
  },
  {
    id: 'f6',
    sheet: 'Aylik_Butce_Karsilastirma',
    cell: 'D2',
    title: 'Dönem ve Kategori Kesişiminde Gerçekleşen Harcama',
    formulaEN:
      '=SUMPRODUCT(($Satin_Alma_Hareketleri.$P$2:$P$100=A2)*($Satin_Alma_Hareketleri.$F$2:$F$100=B2)*($Satin_Alma_Hareketleri.$C$2:$C$100="Satın Alma")*$Satin_Alma_Hareketleri.$N$2:$N$100)',
    formulaTR:
      '=TOPLA.ÇARPIM(($Satin_Alma_Hareketleri.$P$2:$P$100=A2)*($Satin_Alma_Hareketleri.$F$2:$F$100=B2)*($Satin_Alma_Hareketleri.$C$2:$C$100="Satın Alma")*$Satin_Alma_Hareketleri.$N$2:$N$100)',
    purpose:
      'Yardımcı birleştirilmiş anahtar sütun olmadan aynı ay ve kategorideki tüm KDV dahil satın almaları toplar.',
  },
  {
    id: 'f7',
    sheet: 'Aylik_Butce_Karsilastirma',
    cell: 'H2',
    title: 'Dönem / Kategori İşlem Adedi (COUNTIF Mantığı)',
    formulaEN:
      '=SUMPRODUCT(($Satin_Alma_Hareketleri.$P$2:$P$100=A2)*($Satin_Alma_Hareketleri.$F$2:$F$100=B2))',
    formulaTR:
      '=TOPLA.ÇARPIM(($Satin_Alma_Hareketleri.$P$2:$P$100=A2)*($Satin_Alma_Hareketleri.$F$2:$F$100=B2))',
    purpose:
      'İlgili ay ve kategoride kaç adet malzeme hareketi yapıldığını sayar. Tek ölçütlü sayımlarda =COUNTIF($Satin_Alma_Hareketleri.$F$2:$F$100;B2) kullanılır.',
  },
  {
    id: 'f8',
    sheet: 'Aylik_Butce_Karsilastirma',
    cell: 'I2',
    title: 'Üç Kademeli Bütçe Durum Etiketi',
    formulaEN:
      '=IF(C2<=0;"Limit Tanımsız";IF(G2>1;"Bütçe Aşımı";IF(G2>=0,8;"Dikkat (%80+)";"Bütçe İçi")))',
    formulaTR:
      '=EĞER(C2<=0;"Limit Tanımsız";EĞER(G2>1;"Bütçe Aşımı";EĞER(G2>=0,8;"Dikkat (%80+)";"Bütçe İçi")))',
    purpose:
      'Kullanım oranını (%80 ve %100 eşikleri) değerlendirerek koşullu biçimlendirme ile eşleşen metinsel durum etiketini üretir.',
  },
];

export function CalcMimarisi({
  formulaLang,
  onToggleLang,
  onNavigateSheet,
}: CalcMimarisiProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyFormula = (item: FormulaDocItem) => {
    const txt = formulaLang === 'EN' ? item.formulaEN : item.formulaTR;
    navigator.clipboard?.writeText(txt).then(() => {
      setCopiedId(item.id);
      setTimeout(() => setCopiedId(null), 1500);
    });
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header Context */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="max-w-3xl">
          <h2 className="text-base font-bold text-slate-900">
            OpenOffice Calc Çalışma Kitabı Mimarisi ve Teknik Kurgu
          </h2>
          <p className="text-xs text-slate-600 mt-1 leading-relaxed">
            Bilgisayar Programcılığı, Endüstriyel Otomasyon ve Görsel İletişim Tasarımı disiplinlerini
            birleştiren Enes Öztürk atölye operasyonu için kurgulanmış 4 sayfalı ilişkisel elektronik
            tablo yapısı. Tüm formüller Apache OpenOffice Calc ayırıcı standardı (<span className="font-mono">;</span>) ile uyumludur.
          </p>
        </div>

        <div className="flex items-center p-1 bg-slate-100 rounded-md border border-slate-200 shrink-0">
          <button
            type="button"
            onClick={() => onToggleLang('EN')}
            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
              formulaLang === 'EN' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            İngilizce Calc (EN)
          </button>
          <button
            type="button"
            onClick={() => onToggleLang('TR')}
            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
              formulaLang === 'TR' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            Türkçe Calc (TR)
          </button>
        </div>
      </div>

      {/* 1. Sheet Architecture */}
      <div className="bg-white border border-slate-200 rounded-lg p-5">
        <h3 className="text-sm font-semibold text-slate-900 mb-3">
          01. Dört Sayfalı Çalışma Kitabı Veri Akışı
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              sheet: 'Ozet_Panel' as SheetId,
              role: 'Yönetici Karar Ekranı',
              desc: 'KPI kartları, aylık bütçe/harcama grafiği, kategori dağılımı ve What-If maliyet simülasyonu.',
              links: 'Malzeme_Listesi & Aylik_Butce_Karsilastirma verilerini okur',
            },
            {
              sheet: 'Malzeme_Listesi' as SheetId,
              role: 'Ana Katalog & Stok Kartı',
              desc: 'A:N sütunları; SKU kodu, KDV hariç/dahil fiyat, başlangıç stok, kritik eşik ve net stok takibi.',
              links: 'Satin_Alma_Hareketleri sayfasından SUMPRODUCT/SUMIF ile beslenir',
            },
            {
              sheet: 'Satin_Alma_Hareketleri' as SheetId,
              role: 'Günlük İşlem Defteri',
              desc: 'A:Q sütunları; satın alma ve sarf çıkışları, iskonto/KDV hesabı ve satır bazlı hata denetimi.',
              links: 'Malzeme_Listesi üzerinden VLOOKUP (DÜŞEYARA) ile otomatik dolar',
            },
            {
              sheet: 'Aylik_Butce_Karsilastirma' as SheetId,
              role: 'Bütçe Kontrol Matrisi',
              desc: 'A:I sütunları; aylık kategori limitleri, gerçekleşen harcama, sapma %, kullanım oranı ve 3 kademeli uyarı.',
              links: 'Koşullu biçimlendirme ile sapmaları anlık renklendirir',
            },
          ].map((card) => (
            <div
              key={card.sheet}
              className="border border-slate-200 rounded-md p-3.5 flex flex-col justify-between gap-3 bg-slate-50/50"
            >
              <div>
                <div className="font-mono text-xs font-semibold text-blue-800">{card.sheet}</div>
                <div className="text-xs font-semibold text-slate-900 mt-0.5">{card.role}</div>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{card.desc}</p>
              </div>
              <div className="pt-2 border-t border-slate-200 flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-500">{card.links}</span>
                <button
                  type="button"
                  onClick={() => onNavigateSheet(card.sheet)}
                  className="text-xs font-medium text-blue-700 hover:text-blue-900 whitespace-nowrap shrink-0"
                >
                  Sayfayı Aç
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 2. Formula Catalog */}
      <div className="bg-white border border-slate-200 rounded-lg p-5">
        <h3 className="text-sm font-semibold text-slate-900 mb-3">
          02. Temel OpenOffice Calc Formül Kataloğu
        </h3>
        <div className="divide-y divide-slate-200">
          {FORMULA_DOCS.map((item) => {
            const formula = formulaLang === 'EN' ? item.formulaEN : item.formulaTR;
            return (
              <div key={item.id} className="py-3.5 first:pt-1 last:pb-1 flex flex-col gap-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-mono font-semibold text-slate-800">
                      {item.sheet}.{item.cell}
                    </span>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span className="font-semibold text-slate-900">{item.title}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyFormula(item)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded transition-colors whitespace-nowrap shrink-0"
                  >
                    {copiedId === item.id ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-600" />
                        <span className="text-emerald-700">Kopyalandı</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3 text-slate-500" />
                        <span>Formülü Kopyala</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="bg-slate-900 text-slate-100 rounded px-3 py-2 font-mono text-xs overflow-x-auto whitespace-nowrap">
                  {formula}
                </div>

                <p className="text-xs text-slate-600">{item.purpose}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. Conditional Formatting & Error Rules */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-3">
            03. Koşullu Biçimlendirme Kuralları (Biçim &gt; Koşullu Biçimlendirme)
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="text-left py-2 pr-2 font-medium">Hedef Aralık</th>
                  <th className="text-left py-2 px-2 font-medium">Koşul</th>
                  <th className="text-left py-2 pl-2 font-medium">Uygulanan Stil &amp; Anlam</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="py-2.5 pr-2 font-mono text-slate-700">G2:G16 (Kullanım %)</td>
                  <td className="py-2.5 px-2 font-mono text-slate-800">Hücre değeri &gt; 1</td>
                  <td className="py-2.5 pl-2 text-red-700 font-semibold">
                    Kırmızı Dolgu · Bütçe Aşımı
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-2 font-mono text-slate-700">G2:G16 (Kullanım %)</td>
                  <td className="py-2.5 px-2 font-mono text-slate-800">0,80 ile 1,00 arası</td>
                  <td className="py-2.5 pl-2 text-amber-700 font-semibold">
                    Kehribar Dolgu · Dikkat (%80+)
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-2 font-mono text-slate-700">G2:G16 (Kullanım %)</td>
                  <td className="py-2.5 px-2 font-mono text-slate-800">Hücre değeri &lt; 0,80</td>
                  <td className="py-2.5 pl-2 text-emerald-700 font-medium">
                    Yeşil Dolgu · Bütçe İçi
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-2 font-mono text-slate-700">Malzeme K2:K50</td>
                  <td className="py-2.5 px-2 font-mono text-slate-800">Formül: K2&lt;=L2</td>
                  <td className="py-2.5 pl-2 text-red-700 font-semibold">
                    Kırmızı Metin · Kritik Stok
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-2 font-mono text-slate-700">Hareket Q2:Q100</td>
                  <td className="py-2.5 px-2 font-mono text-slate-800">Formül: LEFT(Q2;4)="HATA"</td>
                  <td className="py-2.5 pl-2 text-red-700 font-semibold">
                    Kırmızı Uyarı · Kayıt Düzeltilmeli
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-3">
            04. Veri Geçerliliği (Data Validity) ve Yönetici Grafikleri
          </h3>
          <div className="flex flex-col gap-3 text-xs text-slate-600 leading-relaxed">
            <div className="border border-slate-200 rounded p-3 bg-slate-50">
              <div className="font-semibold text-slate-900 mb-1">
                Veri &gt; Geçerlilik (Data Validity) Korumaları
              </div>
              <ul className="list-disc pl-4 space-y-1">
                <li>
                  <span className="font-mono text-slate-800">Satin_Alma_Hareketleri.D2:D100</span>:
                  Hücre Aralığı → <span className="font-mono">$Malzeme_Listesi.$A$2:$A$50</span>{' '}
                  ile yalnızca kayıtlı SKU seçimine izin verilir.
                </li>
                <li>
                  <span className="font-mono text-slate-800">Satin_Alma_Hareketleri.H2:H100</span>:
                  Tam Sayı &gt; 0 kuralı ile negatif/sıfır giriş engellenir.
                </li>
                <li>
                  <span className="font-mono text-slate-800">Satin_Alma_Hareketleri.J2:J100</span>:
                  Ondalık 0 ile 0,50 arası iskonto sınırı uygulanır.
                </li>
              </ul>
            </div>

            <div className="border border-slate-200 rounded p-3 bg-slate-50">
              <div className="font-semibold text-slate-900 mb-1">
                Ozet_Panel Yönetici Grafik Kurulumu
              </div>
              <ul className="list-disc pl-4 space-y-1">
                <li>
                  <strong>Sütun Grafiği (Aylık Sapma):</strong> X ekseni Dönem, Y serileri Planlanan
                  Limit ve Gerçekleşen Harcama.
                </li>
                <li>
                  <strong>Yatay Çubuk Grafik (Kategori Dağılımı):</strong> 5 ana operasyon
                  kategorisinin toplam bütçe tüketim sıralaması.
                </li>
                <li>
                  <strong>Yığılmış Çubuk Grafik (Vergi &amp; İskonto):</strong> Net matrah, ödenen
                  KDV yükü ve kazanılan tedarikçi iskontosu karşılaştırması.
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
