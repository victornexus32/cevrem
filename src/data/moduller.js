// Uygulamadaki modüller. Yönetim panelinden her il için açılıp kapatılır, sıralanır ve yeniden adlandırılır.
export const MODULLER = [
  { id: 'sofra', ad: 'Sofra', ikon: 'UtensilsCrossed', renk: '#ff8a3d', grup: 'Ticaret', rozet: 'Komisyonsuz', aciklama: 'Yemek siparişi, kapıda ödeme' },
  { id: 'mekan', ad: 'Mekanlar', ikon: 'Coffee', renk: '#e0a96d', grup: 'Eğlence', aciklama: 'Kafe, okey salonu, çay bahçesi' },
  { id: 'firma', ad: 'Firmalar', ikon: 'Store', renk: '#5ec2ff', grup: 'Rehber', rozet: 'Rehber', aciklama: 'Kuaför, kasap, terzi ve tüm esnaf' },
  { id: 'harita', ad: 'Harita', ikon: 'Map', renk: '#4dabf7', grup: 'Rehber', rozet: '3B', aciklama: 'İlin 3 boyutlu haritası ve işletmeler' },
  { id: 'kampanya', ad: 'Kampanyalar', ikon: 'TicketPercent', renk: '#ff5c7a', grup: 'Ticaret', rozet: 'Fırsat', aciklama: 'QR kupon ve dijital damga kartı' },
  { id: 'kariyer', ad: 'Kariyer', ikon: 'BriefcaseBusiness', renk: '#7c8cff', grup: 'Ticaret', rozet: 'Kariyer', aciklama: 'İş ilanları ve başvuru' },
  { id: 'etkinlik', ad: 'Etkinlikler', ikon: 'Ticket', renk: '#c77dff', grup: 'Eğlence', rozet: 'Yeni', aciklama: 'Konser, tiyatro, festival' },
  { id: 'haber', ad: 'Haberler', ikon: 'Newspaper', renk: '#4dd4ac', grup: 'Rehber', rozet: 'Sıcak', aciklama: 'İlin haberleri, kaynağına bağlantılı' },
  { id: 'eczane', ad: 'Nöbetçi Eczane', ikon: 'Cross', renk: '#2ee59d', grup: 'Kamu', aciklama: 'Bu gecenin nöbetçi eczaneleri' },
  { id: 'pazar', ad: 'Pazar', ikon: 'ShoppingBasket', renk: '#ffd166', grup: 'Ticaret', rozet: 'Pazar', aciklama: 'İkinci el al, sat' },
  { id: 'usta', ad: 'Usta', ikon: 'Wrench', renk: '#f4a261', grup: 'Ticaret', rozet: 'Hizmet', aciklama: 'Elektrikçi, tesisatçı, boyacı' },
  { id: 'kurum', ad: 'Kurumlar', ikon: 'Landmark', renk: '#8ecae6', grup: 'Kamu', aciklama: 'Belediye birimleri ve resmi kurumlar' },
  { id: 'ulasim', ad: 'Ulaşım', ikon: 'Bus', renk: '#48cae4', grup: 'Kamu', aciklama: 'Otobüs, dolmuş, raylı sistem, vapur hatları ve saatleri' },
  { id: 'kan', ad: 'Kan Bağışı', ikon: 'Droplet', renk: '#ff4d4d', grup: 'Kamu', aciklama: 'Acil kan çağrıları' },
  { id: 'gezi', ad: 'Gezilecek', ikon: 'Mountain', renk: '#90be6d', grup: 'Rehber', aciklama: 'Gezilecek yerler' },
  { id: 'kayip', ad: 'Kayıp / Bulundu', ikon: 'SearchCheck', renk: '#ffb4a2', grup: 'Sosyal', aciklama: 'Kayıp eşya ve hayvanlar' },
  { id: 'anket', ad: 'Anketler', ikon: 'ChartBar', renk: '#b8c0ff', grup: 'Sosyal', aciklama: 'İlin nabzı' }
];
export const MODUL = Object.fromEntries(MODULLER.map((m) => [m.id, m]));
export const ANASAYFA_KISAYOL = 14; // ana sayfada gösterilen kısayol sayısı (+ Tümü)

// Uygulamanın tek gelir kaynağı: her ilde ayrı satılan reklam panoları ve öne çıkarma.
export const PANO_PAKETLERI = [
  { gun: 1, fiyat: 1499 },
  { gun: 3, fiyat: 3999 },
  { gun: 7, fiyat: 8499 }
];
// Ana ekranın en büyük reklamı: her ilde tek yer, haftalık satılır.
export const ANA_PANO = { ad: 'Ana ekran panosu', gun: 7, fiyat: 49900 };
export const PANO_KAPASITE = 5; // bir ilde aynı gün yayında olabilecek en fazla pano (yönetimden değişir)
export const ONE_CIKARMA_FIYAT = null; // fiyat henüz belirlenmedi; yönetim panelinden girilir

// Ülke genelinde geçerli resmi kısa numaralar
export const ACIL_NUMARALAR = [
  ['112', 'Acil çağrı', 'Ambulans, itfaiye, polis, jandarma'],
  ['153', 'Belediye çağrı merkezi', 'Belediye hizmetleri, Beyaz Masa'],
  ['177', 'Orman yangını ihbar', 'Orman Genel Müdürlüğü'],
  ['185', 'Su arızası', 'Belediye su ve kanalizasyon'],
  ['186', 'Elektrik arızası', 'Dağıtım şirketi'],
  ['187', 'Doğalgaz acil', 'Dağıtım şirketi'],
  ['122', 'AFAD', 'Afet ve acil durum'],
  ['158', 'Sahil Güvenlik', 'Denizde acil durum'],
  ['184', 'Sağlık danışma (SABİM)', 'Sağlık Bakanlığı'],
  ['183', 'Sosyal destek', 'Aile ve Sosyal Hizmetler']
];
