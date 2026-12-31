// Yasal metinler. `p` = platform_info satırı (uygulamanın sahibi). Sürüm değişirse kullanıcıdan yeniden onay istenir.
export const WEB = 'https://victornexus32.github.io/cevrem/';
const v = (x) => (x && String(x).trim()) || '[henüz girilmedi]';

const owner = (p) => [
  `Ad / Unvan: ${v(p?.owner_name)}`,
  `Vergi dairesi ve no: ${v(p?.tax_office)} / ${v(p?.tax_no)}`,
  ...(p?.mersis ? [`MERSİS: ${p.mersis}`] : []),
  `Adres: ${v(p?.address)}`,
  `E-posta: ${v(p?.email)}`,
  `Telefon: ${v(p?.phone)}`,
  ...(p?.kep ? [`KEP: ${p.kep}`] : [])
];

export const DOCS = {
  kosullar: {
    title: 'Kullanım koşulları',
    body: (p) => [
      ['h', '1. Çevrem nedir?'],
      ['p', 'Çevrem, Türkiye\'nin 81 ilinin her biri için ayrı bir şehir ekranı sunan bir uygulamadır. Seçtiğin ildeki işletmeleri, kampanyaları, nöbetçi eczaneleri, etkinlikleri, ilanları ve haber başlıklarını gösterir; işletmelere sanal vitrin sunar ve müşterinin işletmeye sipariş iletmesine aracılık eder. Kullanıcılar fotoğraf ve hikâye paylaşabilir, yorum yapabilir, check-in yapabilir ve mesajlaşabilir; video paylaşılamaz. Hizmeti sunan:'],
      ['ul', owner(p)],
      ['h', '2. Kimler kullanabilir?'],
      ['p', 'Hesap açmak için 18 yaşını doldurmuş olman gerekir. 18 yaşından küçük olduğu anlaşılan hesaplar kapatılır. Hesap açmadan il ekranlarına ve vitrinlere bakabilirsin.'],
      ['h', '3. Satıcı biz değiliz'],
      ['p', 'Ürün ve hizmetleri satan, hazırlayan, teslim eden ve faturasını düzenleyen işletmedir. Satış sözleşmesi seninle işletme arasında kurulur. Çevrem aracı hizmet sağlayıcıdır; mevzuatın aracıya yüklediği sorumluluklar saklıdır. Tüketici olarak kanundan doğan haklarını bu koşullar sınırlamaz.'],
      ['h', '4. İçerik kuralları'],
      ['p', 'Topluluk kuralları bu koşulların parçasıdır. Hakaret, tehdit, taciz, cinsel içerik, nefret söylemi, yasa dışı ürün ve başkasının özel bilgisini paylaşmaya izin verilmez. Kurala aykırı içerik kaldırılır, hesap askıya alınabilir veya kapatılabilir. Bu içerik ve kişilere karşı hoşgörümüz yoktur.'],
      ['h', '5. İçeriğin sana aittir'],
      ['p', 'Paylaştığın yazı ve fotoğrafların hakları sende kalır. Bize, bu içeriği yalnızca uygulamada göstermek için gereken, ücretsiz ve içeriği sildiğinde biten bir kullanım izni verirsin. Fotoğrafta başkası varsa onun izni olmalıdır.'],
      ['h', '6. Şikâyet ve engelleme'],
      ['p', 'Her paylaşım, yorum, hikâye, mesaj, profil, ürün ve vitrinde "Şikâyet et" seçeneği vardır. Şikâyetleri 24 saat içinde incelemeyi hedefleriz. İstediğin kişiyi engelleyebilirsin.'],
      ['h', '7. Ücret'],
      ['p', 'Müşteri hesabı ücretsizdir. İşletme hesaplarının koşulları İşletme aracılık sözleşmesinde yazar.'],
      ['h', '8. Hesabını kapatma'],
      ['p', 'Ayarlar > Hesabımı sil adımından hesabını istediğin an kalıcı olarak silebilirsin.'],
      ['h', '9. Değişiklik ve uyuşmazlık'],
      ['p', 'Koşullar önemli ölçüde değişirse uygulamada yeniden onayını isteriz. Türk hukuku uygulanır. Tüketiciler, yasal parasal sınırlara göre yerleşim yerlerindeki veya işlemin yapıldığı yerdeki tüketici hakem heyetine ya da tüketici mahkemesine başvurabilir.']
    ]
  },
  kvkk: {
    title: 'KVKK aydınlatma metni',
    body: (p) => [
      ['p', '6698 sayılı Kişisel Verilerin Korunması Kanunu\'nun 10. maddesi gereği seni bilgilendiriyoruz. Bu metin bir sözleşme ya da rıza metni değildir.'],
      ['h', 'Veri sorumlusu'], ['ul', owner(p)],
      ['h', 'Hangi veriyi, neden ve hangi hukuki sebeple işliyoruz?'],
      ['ul', [
        'Ad, e-posta, şifrenin geri döndürülemez özeti, hesap türü, 18 yaş beyanı: hesabını açmak ve korumak için (m. 5/2-c, sözleşmenin kurulması ve ifası).',
        'Sipariş içeriği, teslimat adresi, telefon, not: siparişini seçtiğin işletmeye iletmek için (m. 5/2-c). Sipariş kayıtlarının saklanması için (m. 5/2-ç, hukuki yükümlülük).',
        'Paylaşım, fotoğraf, yorum, hikâye, ilan, beğeni, takip ve seçtiğin il: senin isteğinle yayımlamak ve sana o ilin ekranını göstermek için (m. 5/2-c).',
        'İş başvurusunda ad ve telefon, kan bağışı gönüllülüğünde telefon: yalnızca senin isteğinle ilan sahibine ya da kan çağrısını açan kuruma iletmek için (m. 5/2-c).',
        'Kampanya kullanımı (kupon ve damga): işletmenin kampanyayı uygulayabilmesi için (m. 5/2-c).',
        'Mesajlar: karşı tarafa iletmek ve şikâyet hâlinde incelemek için (m. 5/2-c ve 5/2-f, meşru menfaat).',
        'İşletmeler için unvan, vergi no, vergi dairesi, adres, telefon, e-posta, varsa MERSİS ve KEP: satıcıyı doğrulamak ve alıcıya göstermek için (m. 5/2-ç).',
        'Onay kayıtları, şikâyet ve destek başvuruları, IP adresi ile bağlantı kayıtları: güvenlik, ispat ve yasal talepler için (m. 5/2-ç, 5/2-e ve 5/2-f).'
      ]],
      ['p', 'Reklam amaçlı profil çıkarmıyoruz, verini satmıyoruz, reklam ya da izleme yazılımı kullanmıyoruz. Sağlık, din gibi özel nitelikli veri istemiyoruz; lütfen paylaşma.'],
      ['h', 'Nasıl topluyoruz?'], ['p', 'Verileri, uygulamadaki formlardan ve kullanımın sırasında elektronik ortamda, otomatik yolla topluyoruz.'],
      ['h', 'Kimlere aktarıyoruz?'],
      ['ul', [
        'Sipariş verdiğin işletmeye: ad, sipariş, adres ve telefon.',
        'Barındırma hizmeti sağlayan Supabase\'e: uygulamanın bütün verileri Almanya\'nın Frankfurt kentindeki sunucularda tutulur. Bu bir yurt dışı aktarımdır ve Kanun\'un 9. maddesindeki uygun güvencelere dayanır.',
        'Web sürümünü barındıran GitHub\'a: bağlantı sırasında IP adresin.',
        'Harita görüntülerini sağlayan OpenFreeMap\'e: haritayı açtığında IP adresin ve baktığın bölge. Konumun alınmaz.',
        'İşletmelerin reklam ve öne çıkarma ödemelerini alan PayTR\'ye: yalnızca ödeme yapan işletmenin adı, telefonu, adresi, e-postası ve tutar. Kart bilgisi doğrudan PayTR\'ye girilir.',
        'Kanunen yetkili kurumlara: yalnızca usulüne uygun talep hâlinde.'
      ]],
      ['h', 'Ne kadar saklıyoruz?'],
      ['ul', [
        'Hesap ve içerik: hesabını silene kadar.',
        'Hikâyeler: yayından kalktıktan 7 gün sonra silinir.',
        'Sipariş kayıtları: 3 yıl. Hesabını silersen adres, telefon, not ve hesabınla bağlantısı hemen silinir; geriye kişisel bilgi içermeyen tutar ve ürün kaydı kalır.',
        'Sonuçlanan şikâyet ve destek kayıtları: 2 yıl.'
      ]],
      ['h', 'Haklarımın kullanımı'],
      ['p', 'Kanun\'un 11. maddesindeki haklarını kullanabilirsin. Verilerini Ayarlar > Verilerimi indir ile alabilir, Ayarlar > Hesabımı sil ile silebilirsin. Diğer başvurular için Bize ulaş formunda "KVKK başvurusu" konusunu seç. Başvurunu en geç 30 gün içinde ücretsiz yanıtlarız. Yanıttan memnun kalmazsan Kişisel Verileri Koruma Kurulu\'na şikâyet edebilirsin.']
    ]
  },
  gizlilik: {
    title: 'Gizlilik politikası',
    body: (p) => [
      ['p', 'Bu politika Çevrem\'in Android, iOS ve web sürümleri için geçerlidir. Ayrıntılı hukuki sebepler KVKK aydınlatma metnindedir.'],
      ['h', 'Topladığımız veriler'],
      ['ul', ['Hesap: ad, e-posta.', 'Senin paylaştıkların: yazı, fotoğraf, hikâye, yorum, mesaj, ilan.', 'Sipariş: ürünler, adres, telefon, not.', 'Seçtiğin il, başvuru ve kan bağışı için verdiğin telefon, kampanya kullanımın.', 'Teknik kayıtlar: IP adresi, hata ve güvenlik kayıtları.']],
      ['h', 'Yapmadıklarımız'],
      ['ul', ['Reklam kimliği toplamıyoruz, seni başka uygulama ve sitelerde izlemiyoruz. Uygulamadaki reklam panoları yerel işletmelerindir, o ili seçen herkese aynı gösterilir ve senin verine göre seçilmez.', 'Verini satmıyoruz.', 'Konumuna, rehberine ve mikrofonuna erişmiyoruz.', 'Kart bilgisi istemiyoruz.']],
      ['h', 'İzinler'],
      ['ul', ['Fotoğraflar: yalnızca sen fotoğraf eklemek istediğinde, seçtiğin fotoğraf.', 'Kamera: yalnızca işletme panelinde müşterinin kampanya kodunu okutmak için.', 'İzinleri telefonunun ayarlarından istediğin an kapatabilirsin.']],
      ['h', 'Paylaşım ve güvenlik'],
      ['p', 'Paylaşımların, yorumların, adın ve profil fotoğrafın herkese açıktır. Mesajları yalnızca sen ve karşı taraf görür; şikâyet edilen mesaj inceleme için yetkili kişiye açılır. Veriler aktarımda şifrelenir, Supabase üzerinde Frankfurt\'ta saklanır. Aldığımız hizmet sağlayıcılar veriyi yalnızca bu hizmet için kullanır.'],
      ['h', 'Cihazında saklananlar'],
      ['p', 'Çerez kullanmıyoruz. Oturumun, sepetin ve seçtiğin il gibi uygulamanın çalışması için gerekli tercihler cihazının yerel depolamasında tutulur. İzleme amaçlı kayıt yoktur.'],
      ['h', 'Silme ve indirme'],
      ['p', `Uygulamada Ayarlar > Hesabımı sil ya da web üzerinden ${WEB}#/hesap-sil adresinden hesabını silebilirsin. Verilerini Ayarlar > Verilerimi indir ile alabilirsin. Saklama süreleri KVKK aydınlatma metnindedir.`],
      ['h', 'Yaş sınırı'], ['p', 'Hesaplar 18 yaş ve üzeri içindir. 18 yaşından küçüklerden bilerek veri toplamayız; fark edersek hesabı sileriz.'],
      ['h', 'İletişim'], ['ul', owner(p)], ['p', 'Uygulama içinden Bize ulaş formunu da kullanabilirsin.']
    ]
  },
  topluluk: {
    title: 'Topluluk kuralları',
    body: () => [
      ['p', 'Çevrem\'de komşularınla ve esnafla aynı yerdesin. Kurallar kısa:'],
      ['h', 'İzin verilmez'],
      ['ul', ['Hakaret, tehdit, taciz, ısrarlı takip, sarkıntılık.', 'Cinsel içerik ve çıplaklık.', 'Şiddet, nefret söylemi, terör propagandası.', 'Başkasının telefonunu, adresini, fotoğrafını izinsiz paylaşmak veya istemek.', 'Alkol, tütün, elektronik sigara, ilaç, silah, bahis, uyuşturucu ve taklit ürün.', 'Sahte işletme, sahte yorum, dolandırıcılık, spam.', 'Başkasının markasını, fotoğrafını veya eserini izinsiz kullanmak.']],
      ['h', 'Ne yapıyoruz?'],
      ['ul', ['Uygunsuz kelimeler gönderilmeden önce otomatik engellenir.', 'Üç farklı kişinin şikâyet ettiği içerik incelenene kadar gizlenir. Çocuk güvenliğiyle ilgili şikâyette içerik hemen gizlenir.', 'Şikâyetleri 24 saat içinde incelemeyi hedefleriz. Kural ihlalinde içerik kaldırılır, hesap askıya alınır.', 'Karara Bize ulaş formundan itiraz edebilirsin; itirazı bir insan inceler.']]
    ]
  },
  cocuk: {
    title: 'Çocuk güvenliği standartları',
    body: () => [
      ['p', 'Çevrem 18 yaş ve üzeri içindir. Çocukların cinsel istismarı ve sömürüsü (ÇCİS) kesinlikle yasaktır.'],
      ['ul', ['Çocukları cinselleştiren her tür yazı, görsel, bağlantı ve mesaj yasaktır; çocuğa yönelik cinsel amaçlı iletişim kurma ve şantaj da bu kapsamdadır.', 'Her içerik ve mesajda "Şikâyet et > Çocuk güvenliği" seçeneği vardır. Bu şikâyette paylaşım hemen gizlenir ve öncelikli incelenir.', 'Doğrulanan durumda içerik kaldırılır, hesap kapatılır ve yetkili makamlara bildirilir.', 'Acil tehlikede 112\'yi ara. İnternetteki yasa dışı içeriği ihbarweb.org.tr üzerinden de bildirebilirsin.']],
      ['p', 'Çocuk güvenliği konusunda bize Bize ulaş formundan ("Uygunsuz içerik" konusu) ulaşabilirsin.']
    ]
  },
  aracilik: {
    title: 'İşletme aracılık sözleşmesi',
    body: (p) => [
      ['p', 'Bu sözleşme, Çevrem\'de vitrin açan işletme ile aşağıdaki hizmet sağlayıcı arasındadır:'], ['ul', owner(p)],
      ['h', '1. Hizmet'], ['p', 'Çevrem işletmeye sanal vitrin, ürün listesi, ilin haritasında işletmenin kendi işaretlediği yerde görünürlük, sipariş iletimi ve mesajlaşma sunar. Çevrem ürünün satıcısı değildir ve satış bedelini tahsil etmez; ödemeyi müşteriden işletme alır.'],
      ['h', '2. Ücret'], ['p', 'Vitrin açmak, ürün listelemek, kampanya oluşturmak ve sipariş almak ücretsizdir; siparişten komisyon alınmaz. Ücretli hizmetler yalnızca reklam panosu ve öne çıkarmadır. Reklam panosu günlük satılır; o gün reklam alan işletmeler ana ekrandaki büyük panoda ve diğer ekranlardaki şeritte sırayla gösterilir. Öne çıkarma haftalık ya da aylık satılır ve yalnızca işletmenin kendi bölümünde geçerlidir. Her ikisi de yalnızca satın alındığı ilde geçerlidir; bedeli, günleri ve süresi ödemeden önce gösterilir. Kart ödemesi lisanslı ödeme kuruluşu PayTR üzerinden alınır, kart bilgisi Çevrem\'e gelmez. Seçilen günler ödeme için kısa süre ayrılır, ödeme yapılmazsa kendiliğinden boşalır. Yayına alınmayan reklamın bedeli iade edilir. Hiçbir hizmet kendiliğinden yenilenmez.'],
      ['h', '3. İşletmenin yükümlülükleri'],
      ['ul', ['Gerçek ve güncel ad/unvan, vergi no, adres, telefon ve e-posta bildirmek. Bilgiler belge ya da resmî sistemlerden doğrulanır ve yılda en az bir kez kontrol edilir. Doğrulanmayan işletme yayına alınmaz.', 'Gereken ruhsat, izin ve kayıtlara (vergi, gıda işletmesi, ETBİS gibi) sahip olmak.', 'Fiyatı vergiler dâhil ve doğru yazmak; indirimde mevzuata uymak.', 'Fatura veya fişi düzenlemek, siparişi zamanında teslim etmek, cayma ve iade taleplerini yasal sürede sonuçlandırmak.', 'Müşteri bilgisini yalnızca siparişi yerine getirmek için kullanmak, pazarlama için kullanmamak ve KVKK\'ya uymak.', 'Alkol, tütün, ilaç, silah, bahis, taklit ve satışı yasak diğer ürünleri listelememek. Eczaneler ürün listeleyemez ve sipariş alamaz.']],
      ['h', '4. Sıralama ve reklam'], ['p', 'Sonuçlar önce öne çıkarma satın almış işletmelere, sonra seçilen ildeki diğer işletmeler ada göre sıralanır. Öne çıkan işletmeler ve reklam panoları "Öne çıkan" ya da "Reklam" etiketiyle açıkça gösterilir. Sıralamayı etkileyen başka bir ücretli unsur yoktur.'],
      ['h', '5. Fikrî haklar ve hukuka aykırı içerik'], ['p', 'Hak sahibinin belgeli şikâyetinde ürün en geç 48 saat içinde yayından kaldırılır ve sana bildirilir. Belgeli itirazında haklılığın açıksa ürün 24 saat içinde yeniden yayımlanır. Hukuka aykırı olduğu öğrenilen içerik en geç 48 saat içinde kaldırılır.'],
      ['h', '6. Kısıtlama, askıya alma ve fesih'], ['p', 'Nedenler: yanlış kimlik bilgisi, yasak ürün, siparişleri sürekli yerine getirmeme, topluluk kurallarını ağır veya tekrarlı ihlal, yasal zorunluluk. Acil ve ağır durumlar dışında önce gerekçeli açıklama istenir ve en az 3 iş günü verilir; karar 7 iş günü içinde bildirilir. Sen de sözleşmeyi istediğin an, hesabını silerek ücretsiz sona erdirebilirsin.'],
      ['h', '7. Veriye erişim ve iletişim'], ['p', 'Sözleşme uygulamada Ayarlar > Yasal metinler bölümünde saklanır. Verilerini hesabını silmeden önce indirebilirsin. Başvuruların Bize ulaş formundan alınır ve en geç 15 gün içinde sonuçlandırılır.'],
      ['h', '8. Değişiklik'], ['p', 'Değişiklikler en az 15 gün, işletmeyi ağır etkileyen değişiklikler en az 30 gün önce uygulama içinden ve e-postayla bildirilir.']
    ]
  },
  rehber: {
    title: 'İşlem rehberi',
    body: () => [
      ['h', 'Sipariş nasıl verilir?'],
      ['ul', ['Vitrinden ürün ekle ve "Sepete git"e dokun.', 'Teslimat ve ödeme şeklini seç, ürünleri ve toplam tutarı kontrol et. Hatalıysa geri dönüp düzeltebilirsin.', 'Ön bilgilendirme formunu ve mesafeli satış sözleşmesini oku, onayla.', '"Siparişi onayla" düğmesine bastığında ödeme yükümlülüğü doğar ve sipariş işletmeye iletilir.', 'Siparişin alındığı uygulamada hemen gösterilir. Sözleşmene Siparişlerim bölümünden her zaman ulaşabilirsin.']],
      ['h', 'İptal, cayma ve iade'], ['p', 'İşletme hazırlamaya başlamadan siparişi uygulamadan iptal edebilirsin. Cayma hakkı olan ürünlerde teslimden itibaren 14 gün içinde Sipariş takibi > Cayma, iade veya şikâyet bölümünden talebini gönderebilirsin.'],
      ['h', 'Sonuçlar nasıl sıralanır?'], ['p', 'Önce "Öne çıkan" etiketli işletmeler, sonra seçtiğin ildeki diğer işletmeler ada göre gösterilir. "Öne çıkan" ve "Reklam" etiketleri ücretli tanıtımdır.'],
      ['h', 'Uyuşmazlık'], ['p', 'Önce işletmeye, çözülmezse Bize ulaş formundan bize yaz. Tüketici hakem heyetine e-Devlet üzerinden de başvurabilirsin.']
    ]
  }
};
export const DOC_ORDER = ['kosullar', 'kvkk', 'gizlilik', 'topluluk', 'cocuk', 'rehber', 'aracilik'];

const tl = (n) => Number(n || 0).toLocaleString('tr-TR', { minimumFractionDigits: 2 }) + ' TL';

// Ön bilgilendirme formu + mesafeli satış sözleşmesi (Mesafeli Sözleşmeler Yönetmeliği m. 5)
export function salesDoc({ seller = {}, items = [], fee = 0, total = 0, mode, pay, address, buyer, phone, date, food }) {
  return [
    ['h', 'Satıcı'],
    ['ul', [`${seller.name || ''} (${v(seller.legal_name)})`, `Vergi dairesi ve no: ${v(seller.tax_office)} / ${v(seller.tax_no)}`, ...(seller.mersis ? [`MERSİS: ${seller.mersis}`] : []), `Adres: ${v(seller.address)}`, `Telefon: ${v(seller.phone)} · E-posta: ${v(seller.email)}`]],
    ['p', 'Çevrem aracı hizmet sağlayıcıdır, satıcı değildir.'],
    ['h', 'Alıcı'], ['ul', [buyer || '', ...(phone ? ['Telefon: ' + phone] : []), ...(mode === 'adres' ? ['Teslimat adresi: ' + (address || '-')] : ['Teslim: işletmeden gel-al'])]],
    ['h', 'Ürünler ve toplam bedel (vergiler dâhil)'],
    ['ul', [...items.map((x) => `${x.qty} × ${x.name}: ${tl(x.qty * x.price)}`), ...(fee > 0 ? [`Teslimat ücreti: ${tl(fee)}`] : []), `Toplam: ${tl(total)}`]],
    ['h', 'Ödeme ve teslimat'],
    ['p', `Ödeme: ${pay === 'kapikart' ? 'teslimatta kartla' : 'teslimatta nakit'}, doğrudan satıcıya. Yiyecek siparişleri aynı gün, diğer ürünler satıcının bildirdiği sürede ve en geç 30 gün içinde teslim edilir. Süresinde teslim edilmezse sözleşmeyi feshedebilirsin.`],
    ['h', 'Cayma hakkı'],
    ['p', (food ? 'Bu işletme yiyecek satıyor. ' : '') + 'Çabuk bozulan veya son kullanma tarihi geçebilecek ürünlerde (hazır yemek, taze gıda gibi), kişiye özel hazırlanan ürünlerde ve ambalajı açılınca iadesi sağlık açısından uygun olmayan ürünlerde cayma hakkı yoktur.'],
    ['p', 'Diğer ürünlerde teslimden itibaren 14 gün içinde, gerekçe göstermeden ve ceza ödemeden cayabilirsin. Bildirimi Sipariş takibi ekranındaki formdan veya satıcının e-postasına yazarak yaparsın. Ürünü bildirimden sonra 14 gün içinde geri verirsin; ürünü satıcıya elden teslim edebilirsin, satıcı seçtiği taşıyıcıyla alırsa iade masrafı satıcıya aittir. Ödediğin bedel, teslimat ücreti dâhil, bildiriminden itibaren 14 gün içinde iade edilir.'],
    ['h', 'Ayıplı ürün ve şikâyet'],
    ['p', 'Ayıplı üründe iade, değişim, onarım veya indirim isteme hakkın vardır. Şikâyetini satıcıya veya Çevrem\'e iletebilir; yerleşim yerindeki ya da işlemin yapıldığı yerdeki tüketici hakem heyetine veya tüketici mahkemesine başvurabilirsin.'],
    ['p', 'Tarih: ' + new Date(date || Date.now()).toLocaleString('tr-TR')]
  ];
}
