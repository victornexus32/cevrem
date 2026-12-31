// Önizleme için her ile özel ÖRNEK içerik üretir. Gerçek veri geldiğinde bu dosya kullanılmaz.
import { IL, ilceler, ilde } from './iller.js';

function rng(seed) { let s = 0; for (const c of String(seed)) s = (s * 31 + c.charCodeAt(0)) >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const pick = (r, a) => a[Math.floor(r() * a.length)];
const price = (r, a, b, step = 5) => Math.round((a + r() * (b - a)) / step) * step;

const ON = ['Lezzet', 'Bereket', 'Çınar', 'Yıldız', 'Saray', 'Köşk', 'Ulu', 'Has', 'Nar', 'Defne', 'Asma', 'Kervan', 'Çamlık', 'Pınar', 'Gülbahçe', 'Dostlar', 'Meydan', 'Şehir', 'Köprübaşı', 'Kardeşler'];
const AD = ['Ayşe', 'Mehmet', 'Elif', 'Can', 'Zeynep', 'Burak', 'Selin', 'Emre', 'Deniz', 'Kerem', 'Ece', 'Mert', 'Büşra', 'Onur', 'Gizem', 'Hakan', 'Merve', 'Serkan'];
const SOYAD = ['Yılmaz', 'Kaya', 'Demir', 'Şahin', 'Çelik', 'Yıldız', 'Aydın', 'Öztürk', 'Arslan', 'Doğan', 'Kılıç', 'Aslan', 'Koç', 'Kurt'];
const MAH = ['Cumhuriyet', 'Atatürk', 'Yenimahalle', 'Fatih', 'Hürriyet', 'İstiklal', 'Gazi', 'Bahçelievler', 'Yıldırım', 'Kurtuluş', 'Zafer', 'Esentepe'];

const SOFRA = [
  ['Ocakbaşı', 'kebap', 'Kebap', [['Adana Kebap', 'Közlenmiş biber, domates, lavaş'], ['Kuzu Şiş', 'Pilav ve salata ile'], ['Ali Nazik', 'Közlenmiş patlıcan, yoğurt'], ['Ayran', '300 ml']]],
  ['Pide & Lahmacun', 'firin', 'Pide', [['Kıymalı Pide', 'Taş fırında'], ['Kaşarlı Pide', 'Bol kaşar'], ['Lahmacun', 'Limon ve yeşillik'], ['Şalgam', '330 ml']]],
  ['Balıkevi', 'balik', 'Balık', [['Levrek Izgara', 'Roka ve soğan'], ['Hamsi Tava', 'Mevsiminde'], ['Balık Ekmek', 'Günün balığı'], ['Deniz Börülcesi', 'Zeytinyağlı']]],
  ['Taş Fırın Pizza', 'pizza', 'Pizza', [['Margarita', 'Domates, mozzarella, fesleğen'], ['Karışık Pizza', 'Sucuk, mantar, biber'], ['Sucuklu Pizza', 'Kasap sucuğu'], ['Limonata', 'Ev yapımı']]],
  ['Fırın & Pastane', 'tatli', 'Tatlı', [['Frambuazlı Pasta', 'Dilim'], ['Profiterol', 'Bol çikolata'], ['Simit', 'Günlük'], ['Sütlaç', 'Fırında']]],
  ['Burger', 'burger', 'Burger', [['Klasik Burger', '150 g köfte, cheddar'], ['Tavuk Burger', 'Çıtır tavuk'], ['Patates', 'Büyük boy'], ['Milkshake', 'Çilekli']]],
  ['Kahvaltı Evi', 'kahvalti', 'Kahvaltı', [['Serpme Kahvaltı (2 kişilik)', 'Yöresel peynirler, reçeller'], ['Menemen', 'Tereyağlı'], ['Gözleme', 'Peynirli'], ['Demlik Çay', 'Sınırsız']]]
];
const MEKAN = [['Kahve', 'kahve', 'Kafe'], ['Kıraathanesi', 'okey', 'Okey salonu'], ['Çay Bahçesi', 'bahce', 'Çay bahçesi'], ['Kitap & Kahve', 'kitap', 'Kafe'], ['Cafe & Bistro', 'kafe', 'Kafe']];
const FIRMA = [['Kuaför', 'kuafor', 'Kuaför', [['Saç kesimi', 250], ['Sakal tıraşı', 150], ['Fön', 200]]], ['Kasap', 'kasap', 'Kasap', [['Dana kıyma (kg)', 650], ['Kuzu pirzola (kg)', 900], ['Tavuk but (kg)', 180]]], ['Terzi', 'terzi', 'Terzi', [['Paça kısaltma', 150], ['Fermuar değişimi', 120], ['Takım elbise dikimi', 6500]]], ['Çiçekçilik', 'gul', 'Çiçekçi', [['Gül buketi', 450], ['Saksı orkide', 750]]], ['Giyim', 'giyim', 'Giyim', [['Kışlık mont', 1800], ['Kazak', 650]]], ['Kuyumcu', 'taki', 'Takı', [['Gümüş yüzük', 850], ['Kolye', 1400]]], ['Kırtasiye', 'kitap', 'Kırtasiye', [['Defter seti', 120], ['Kalem seti', 90]]], ['Market', 'dukkan', 'Market', [['Süt 1 L', 40], ['Ekmek', 15]]]];

export function ornekIl(kod) {
  const r = rng('cevrem-' + kod);
  const il = IL[kod]; const ad = il?.ad || 'Şehir';
  const ilce = ilceler(kod);
  const kisi = () => pick(r, AD) + ' ' + pick(r, SOYAD);
  const mah = () => pick(r, MAH) + ' Mah.';
  const tel = (i) => `0 (${200 + (Number(kod) % 300)}) 000 ${String(10 + i).padStart(2, '0')} ${String(30 + i * 3).slice(-2)}`;
  const isletmeler = [];
  SOFRA.forEach(([tur, art, kat, menu], i) => {
    const on = ON[(i * 3 + Number(kod)) % ON.length];
    isletmeler.push({ id: `${kod}-s${i}`, tur: 'sofra', ad: `${on} ${tur}`, art, kategori: kat, puan: (4.1 + r() * 0.8).toFixed(1), yorum: Math.floor(40 + r() * 600), mesafe: (0.3 + r() * 4).toFixed(1), ilce: pick(r, ilce), adres: `${mah()} ${Math.floor(1 + r() * 90)}. Sok. No: ${Math.floor(1 + r() * 40)}`, saat: '10:00 - 23:00', acik: r() > 0.15, teslimat: r() > 0.2, sure: `${price(r, 20, 45)} dk`, min: price(r, 100, 250, 50), sponsor: i === 0,
      menu: menu.map(([m, a], j) => ({ id: `${kod}-s${i}-m${j}`, ad: m, aciklama: a, fiyat: price(r, j === 3 ? 25 : 120, j === 3 ? 60 : 480) })), tel: tel(i) });
  });
  MEKAN.forEach(([tur, art, kat], i) => {
    const on = ON[(i * 5 + Number(kod) + 7) % ON.length];
    isletmeler.push({ id: `${kod}-m${i}`, tur: 'mekan', ad: `${on} ${tur}`, art, kategori: kat, puan: (4.0 + r() * 0.9).toFixed(1), yorum: Math.floor(20 + r() * 300), mesafe: (0.2 + r() * 5).toFixed(1), ilce: pick(r, ilce), adres: `${mah()} No: ${Math.floor(1 + r() * 60)}`, saat: '08:00 - 00:00', acik: true, sponsor: i === 1,
      ozellik: pick(r, [['Okey masası', 'Bahçe', 'Wi-Fi'], ['Canlı müzik', 'Tatlı', 'Wi-Fi'], ['Semaver çay', 'Aile bahçesi'], ['Kitap köşesi', 'Sessiz alan', 'Priz']]), tel: tel(i + 10),
      menu: [['Çay', 15], ['Türk Kahvesi', 60], ['Filtre Kahve', 75], ['Tost', 110]].map(([m, f], j) => ({ id: `${kod}-m${i}-${j}`, ad: m, fiyat: f + price(r, 0, 20) })) });
  });
  FIRMA.forEach(([tur, art, kat, hiz], i) => {
    const on = ON[(i * 7 + Number(kod) + 3) % ON.length];
    isletmeler.push({ id: `${kod}-f${i}`, tur: 'firma', ad: `${on} ${tur}`, art, kategori: kat, puan: (4.2 + r() * 0.7).toFixed(1), yorum: Math.floor(10 + r() * 200), mesafe: (0.2 + r() * 5).toFixed(1), ilce: pick(r, ilce), adres: `${mah()} No: ${Math.floor(1 + r() * 60)}`, saat: '09:00 - 20:00', acik: r() > 0.2, sponsor: i === 0, tel: tel(i + 20),
      menu: hiz.map(([m, f], j) => ({ id: `${kod}-f${i}-${j}`, ad: m, fiyat: f })) });
  });
  const kampanyalar = isletmeler.filter((_, i) => i % 2 === 0).slice(0, 10).map((b, i) => ({
    id: `${kod}-k${i}`, bid: b.id, oran: [10, 15, 20, 25, 30, 40, 50][i % 7], tip: i % 3 === 1 ? 'damga' : 'kupon', damga: 8 + (i % 3) * 2,
    baslik: i % 3 === 1 ? `${8 + (i % 3) * 2} alana 1 bedava` : `%${[10, 15, 20, 25, 30, 40, 50][i % 7]} indirim`, son: gunSonra(3 + i * 2), art: b.art }));

  const eczaneler = Array.from({ length: 8 }, (_, i) => ({ id: `${kod}-e${i}`, ad: `${ON[(i * 3 + 5) % ON.length]} Eczanesi`, ilce: ilce[i % ilce.length], adres: `${mah()} ${pick(r, ['Gazi Cad.', 'İnönü Cad.', 'Atatürk Blv.', 'Mimar Sinan Cad.'])} No: ${Math.floor(1 + r() * 120)}`, tel: tel(i + 40), mesafe: (0.4 + r() * 6).toFixed(1) }));

  const ET = [['konser', 'Konser', 'Akustik Gece', 'Kültür Merkezi'], ['tiyatro', 'Tiyatro', 'Komedi Oyunu: Komşular', 'Şehir Tiyatrosu Sahnesi'], ['festival', 'Festival', 'Kış Fenerleri Festivali', 'Şehir Meydanı'], ['konser', 'Konser', 'Halk Müziği Akşamı', 'Açıkhava Tiyatrosu'], ['kitap', 'Söyleşi', 'Yazar Buluşması', 'İl Halk Kütüphanesi'], ['bahce', 'Atölye', 'Çocuklar için Doğa Atölyesi', 'Şehir Parkı']];
  const etkinlikler = ET.map(([art, tur, ad2, yer], i) => ({ id: `${kod}-t${i}`, art, tur, ad: ad2, yer, tarih: gunSonra(i * 2 + 1), saat: ['20:00', '20:30', '18:00', '21:00', '15:00', '11:00'][i], fiyat: i % 3 === 2 ? 0 : price(r, 100, 450, 50) }));

  const H = [['haber', `${ilde(ad)} yeni bisiklet yolu için çalışma başladı`, 'Belediye'], ['liman', `${ad} merkezde hafta sonu tarihi çarşı yeniden açılıyor`, 'Kültür'], ['otobus', `${ilde(ad)} iki otobüs hattının güzergâhı değişti`, 'Ulaşım'], ['gul', `${ad} esnafından ihtiyaç sahibi ailelere destek`, 'Yaşam'], ['konser', `${ad} Kültür Merkezi kış programını açıkladı`, 'Kültür'], ['gol', `${ilde(ad)} hafta sonu hava güneşli ve soğuk olacak`, 'Hava']];
  const haberler = H.map(([art, baslik, kat], i) => ({ id: `${kod}-h${i}`, art, baslik, kategori: kat, kaynak: 'Örnek Yerel Haber', dk: 15 + i * 47, ozet: 'Haberin kısa özeti burada görünür. Tamamı kaynağın kendi sitesinde açılır.' }));

  const PZ = [['telefon', 'Az kullanılmış akıllı telefon, kutulu', 8500], ['bisiklet', '26 jant dağ bisikleti', 4200], ['koltuk', 'Üçlü kanepe, temiz', 6000], ['kitap', 'Üniversite hazırlık kitap seti', 750], ['giyim', 'Kışlık mont, L beden', 900], ['ofis', 'Laptop, 16 GB RAM', 15500]];
  const pazar = PZ.map(([art, baslik, f], i) => ({ id: `${kod}-p${i}`, art, baslik, fiyat: f, ilce: pick(r, ilce), satici: kisi(), gun: i }));

  const IS = [['Garson', 'Tam zamanlı', 'Restoran'], ['Kasiyer', 'Yarı zamanlı', 'Market'], ['Muhasebe elemanı', 'Tam zamanlı', 'Ofis'], ['Kurye', 'Esnek', 'Sofra işletmesi'], ['Satış danışmanı', 'Tam zamanlı', 'Mağaza'], ['Kuaför kalfası', 'Tam zamanlı', 'Kuaför']];
  const kariyer = IS.map(([poz, tip, yer], i) => ({ id: `${kod}-i${i}`, pozisyon: poz, tip, firma: `${ON[(i * 4 + 2) % ON.length]} ${yer}`, ilce: pick(r, ilce), maas: i % 2 ? 'Görüşülür' : `₺${price(r, 22, 32, 1)}.000+`, gun: i, art: ['kebap', 'dukkan', 'ofis', 'otobus', 'giyim', 'kuafor'][i] }));

  const US = [['Elektrikçi', 'Zap'], ['Tesisatçı', 'Droplets'], ['Boyacı', 'PaintRoller'], ['Klima servisi', 'AirVent'], ['Çilingir', 'KeyRound'], ['Marangoz', 'Hammer']];
  const ustalar = US.flatMap(([alan, ikon], i) => [0, 1].map((k) => ({ id: `${kod}-u${i}${k}`, alan, ikon, ad: kisi(), puan: (4.3 + r() * 0.6).toFixed(1), is: Math.floor(10 + r() * 200), ilce: pick(r, ilce), tel: tel(i * 2 + k + 60) })));

  const kayip = [['kedi', 'Tekir kedimiz kayboldu', 'Kayıp', 'Boynunda kırmızı tasma var'], ['kopek', 'Golden cinsi köpek bulundu', 'Bulundu', 'Sahibini arıyoruz'], ['dukkan', 'Kahverengi cüzdan kayıp', 'Kayıp', 'İçinde kimlik var'], ['telefon', 'Parkta telefon bulundu', 'Bulundu', 'Muhtarlığa teslim edildi']].map(([art, baslik, durum, not], i) => ({ id: `${kod}-y${i}`, art, baslik, durum, not, yer: mah(), gun: i, kisi: kisi() }));

  const kan = [['A Rh+', 'Acil', 3], ['0 Rh-', 'Çok acil', 2], ['B Rh+', 'Normal', 5]].map(([g, a, u], i) => ({ id: `${kod}-b${i}`, grup: g, aciliyet: a, unite: u, hastane: `${ad} ${['Şehir Hastanesi', 'Devlet Hastanesi', 'Eğitim ve Araştırma Hastanesi'][i]}`, saat: 1 + i * 3, katilan: Math.floor(r() * 4) }));

  const anketler = [
    { id: `${kod}-a0`, soru: `${ilde(ad)} en çok neyin iyileşmesini istersin?`, secenek: [['Ulaşım', 120], ['Parklar', 80], ['Yollar', 96], ['Kültür etkinlikleri', 54]] },
    { id: `${kod}-a1`, soru: 'Hafta sonu kahvaltısı: serpme mi, simit-çay mı?', secenek: [['Serpme', 210], ['Simit ve çay', 188], ['Evde', 64]] }
  ];

  const hatlar = [['1', 'Merkez - Otogar'], ['5', 'Üniversite - Çarşı'], ['12', 'Hastane - Merkez'], ['24', 'Sanayi - Merkez']].map(([no, h], i) => ({ id: `${kod}-o${i}`, no, ad: h, duraklar: h.split(' - ').flatMap((d, j) => (j === 0 ? [d, `${pick(r, MAH)} Durağı`, 'Hükümet Konağı'] : [`${pick(r, MAH)} Durağı`, d])), seferler: ['06:30', '07:00', '07:30', '08:15', '09:00', '10:00', '12:00', '14:00', '16:30', '17:30', '18:30', '20:00', '22:00'].filter((_, j) => (j + i) % (i + 1) === 0 || j % 2 === 0) }));

  const kurumlar = [
    { grup: 'Valilik ve kaymakamlıklar', liste: [`${ad} Valiliği`, 'İl Afet ve Acil Durum Müdürlüğü (AFAD)', 'İl Sağlık Müdürlüğü', 'İl Millî Eğitim Müdürlüğü'] },
    { grup: 'Belediye birimleri', liste: [`${ad} Belediyesi santral`, 'Fen İşleri Müdürlüğü', 'Su ve Kanalizasyon İşleri', 'Zabıta Müdürlüğü', 'İtfaiye Müdürlüğü', 'Temizlik İşleri', 'Park ve Bahçeler'] },
    { grup: 'Diğer kurumlar', liste: ['Orman Bölge / İşletme Müdürlüğü', 'Karayolları Bölge Müdürlüğü', 'Tapu Müdürlüğü', 'SGK İl Müdürlüğü', 'Nüfus Müdürlüğü'] }
  ];

  const gezi = (GEZI[kod] || [['Tarihi çarşı', 'liman'], ['Şehir parkı', 'bahce'], ['Kent müzesi', 'kitap'], ['Seyir terası', 'gece']]).map(([a2, art], i) => ({ id: `${kod}-g${i}`, ad: a2, art, puan: (4.3 + r() * 0.6).toFixed(1) }));

  const kullanicilar = Array.from({ length: 8 }, (_, i) => { const k = kisi(); return { id: `${kod}-k${i}`, ad: k, kadi: k.toLowerCase().replace(/ /g, '.').replace(/[çğıöşü]/g, (c) => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' })[c]), renk: ['#ff8a3d', '#5ec2ff', '#c77dff', '#4dd4ac', '#ff5c7a', '#ffd166', '#90be6d', '#b8c0ff'][i] }; });
  const POST = [['liman', `Akşam yürüyüşü, ${ad} bu saatte çok güzel`], ['kahve', 'Günün ilk kahvesi'], ['kahvalti', 'Pazar kahvaltısı tamam'], ['gol', 'Hafta sonu kaçamağı'], ['gece', 'Şehrin ışıkları'], ['gul', 'Bahçede ilk çiçekler'], ['festival', 'Meydanda fener şenliği vardı'], ['pizza', 'Sonunda denedik, tavsiye ederim'], ['kitap', 'Yeni kitap köşemiz']];
  const postlar = POST.map(([art, metin], i) => ({ id: `${kod}-ps${i}`, uid: kullanicilar[i % 8].id, art, metin, begeni: Math.floor(12 + r() * 400), yorum: Math.floor(r() * 40), dk: 20 + i * 95, isletme: i === 7 ? isletmeler[3].id : null }));
  const hikayeler = [
    ...kullanicilar.slice(0, 5).map((u, i) => ({ id: `${kod}-hk${i}`, uid: u.id, art: pick(r, ['liman', 'kahve', 'gece', 'gol', 'bahce', 'kahvalti']), metin: '' })),
    { id: `${kod}-hkr`, bid: isletmeler[0].id, art: isletmeler[0].art, metin: 'Bu hafta tüm kebaplarda %15 indirim' },
    { id: `${kod}-hkb`, bid: isletmeler[8].id, art: isletmeler[8].art, metin: 'Okey turnuvası cuma 20:00' }
  ];
  const afisler = [
    { id: `${kod}-af0`, pano: true, bid: isletmeler[4].id, art: 'tatli', baslik: `${isletmeler[4].ad}: tüm pastalarda %20`, alt: 'Kupon kodu uygulamada' },
    { id: `${kod}-af1`, haber: haberler[1].id, art: 'liman', baslik: haberler[1].baslik, alt: 'Haber' },
    { id: `${kod}-af2`, etkinlik: etkinlikler[2].id, art: 'festival', baslik: etkinlikler[2].ad, alt: 'Etkinlik · ücretsiz' }
  ];
  const anaPano = { bid: isletmeler[7].id, art: 'kahvalti', baslik: `Serpme kahvaltı hafta sonu ${ilde(ad)}`, alt: isletmeler[7].ad, ornek: true };
  // örnek reklamlar: büyük panoda ve şeritte 15 saniyede bir döner
  const reklamlar = [[7, `Serpme kahvaltı hafta sonu ${ilde(ad)}`], [4, 'Tüm pastalarda %20 indirim'], [0, 'Öğle menüsü 199 TL'], [9, 'Yeni sezon saç bakımı']].filter(([i]) => isletmeler[i]).map(([i, baslik]) => ({ id: `${kod}-rk${i}`, bid: isletmeler[i].id, ad: isletmeler[i].ad, art: isletmeler[i].art, baslik, ornek: true }));
  isletmeler.forEach((b, i) => { if (i % 6 === 1) b.sponsor = true; });
  ustalar.forEach((u, i) => { if (i === 0) u.sponsor = true; });
  return { reklamlar, anaPano, isletmeler, kampanyalar, eczaneler, etkinlikler, haberler, pazar, kariyer, ustalar, kayip, kan, anketler, hatlar, kurumlar, gezi, kullanicilar, postlar, hikayeler, afisler };
}

const GEZI = {
  '32': [['Eğirdir Gölü', 'gol'], ['Gül bahçeleri', 'gul'], ['Kızıldağ Millî Parkı', 'bahce'], ['Yalvaç Antiokheia Ören Yeri', 'liman']],
  '07': [['Kaleiçi', 'liman'], ['Düden Şelalesi', 'gol'], ['Konyaaltı Sahili', 'liman'], ['Olimpos', 'bahce']],
  '34': [['Galata Kulesi', 'gece'], ['Kapalıçarşı', 'dukkan'], ['Boğaz kıyısı', 'liman'], ['Belgrad Ormanı', 'bahce']]
};

export function gunSonra(n) { const d = new Date(); d.setDate(d.getDate() + n); return d; }
export const tarihYaz = (d) => new Date(d).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'short' });
export const sureYaz = (dk) => (dk < 60 ? `${dk} dk` : dk < 1440 ? `${Math.floor(dk / 60)} sa` : `${Math.floor(dk / 1440)} g`);
export const para = (n) => '₺' + Number(n || 0).toLocaleString('tr-TR');
