# Çevrem: yayın öncesi uyum listesi (22 Aralık 2026)

Bu liste hukuki görüş değildir. Yayından önce bir avukata okutulmalıdır.

## Uygulamada karşılananlar
| Şart | Nerede |
|---|---|
| Uygulama içinden ve web'den hesap silme (Google Play, App Store 5.1.1(v)) | Ayarlar > Hesabımı sil, `#/hesap-sil`, `hesap-sil` fonksiyonu |
| Koşullar ve KVKK metni için ayrı beyan (KVKK Kurulu 2026/347) | `Consent.jsx`, onaylar `user_consents` tablosunda sürüm ve tarihle |
| İçerik filtresi, şikâyet, engelleme, iletişim (App Store 1.2, Play UGC) | `Report.jsx`, `is_bad_text`, Yönetim ekranı |
| Çocuk güvenliği standartları sayfası (Play) | `#/yasal/cocuk` |
| Konum izni isteğe bağlı, elle yer seçme, arka plan konumu yok | `geo.js`, Keşfet |
| Satıcı doğrulama ve tanıtıcı bilgiler (ETAHS Yön. m. 6) | Panel > Yasal bilgiler, vitrinde Satıcı bilgileri |
| Ön bilgilendirme, sözleşme, cayma ve şikâyet sistemi, 3 yıl kayıt | Sipariş özeti, Sipariş takibi |
| Alkol, tütün, ilaç vb. engeli, eczanelerde satış yok | `check_product` |
| Uygulama içinde dijital paket satışı yok | Panel > Paketim |
| Android 16 (API 36) hedefi, iOS gizlilik bildirimi | `android/`, `ios/` |

## Yayından önce tamamlanması gerekenler
1. **Yaş doğrulama (en büyük risk).** 5651 ek m. 4/7 ve RG 33396 yönetmeliği, sosyal ağ sağlayıcıdan e-Devlet yaş doğrulama belirteci istiyor. Uygulamada yalnızca 18+ beyanı var; bu şartı karşılamaz. Belirteç bağlanana kadar güvenli yol sosyal bölümü kapatmaktır.
2. **Vergi kaydı ve künye.** Yönetim > Künye doldurulmadan kayıt ve sipariş herkese açılmaz.
3. **Yurt dışı aktarım.** Veriler Frankfurt'ta. Supabase ile KVKK standart sözleşmesi imzalanıp süresinde Kuruma bildirilmeli. KVKK metnindeki ilgili cümle ancak bundan sonra doğru olur.
4. **ETBİS kaydı**, yer sağlayıcı bildirimi ve VERBİS yükümlülüğünün kontrolü.
5. **Sipariş bildirimi:** ETAHS Yön. m. 9, uygulama içi bildirime ek olarak e-posta, SMS veya aramadan birini de istiyor. E-posta servisi bağlanınca eklenecek.
6. Supabase: kendi e-posta servisi (SMTP), site ve yönlendirme adresleri, sızdırılmış şifre koruması.
7. Şikâyetler her gün Yönetim ekranından incelenmeli.
8. Paket satışı başlarsa Google Play Billing ve Apple IAP bağlanmalı.
9. Süresi dolan verileri silen `temizlik` fonksiyonu hazır; her gün çalışması için zamanlayıcı kurulmalı.
