// Türkiye'nin 81 ili: plaka, ad, bölge, il merkezinin yaklaşık konumu
const RAW = `01|Adana|Akdeniz|37.00|35.32
02|Adıyaman|Güneydoğu Anadolu|37.76|38.28
03|Afyonkarahisar|Ege|38.76|30.54
04|Ağrı|Doğu Anadolu|39.72|43.05
05|Amasya|Karadeniz|40.65|35.83
06|Ankara|İç Anadolu|39.93|32.86
07|Antalya|Akdeniz|36.89|30.71
08|Artvin|Karadeniz|41.18|41.82
09|Aydın|Ege|37.85|27.85
10|Balıkesir|Marmara|39.65|27.88
11|Bilecik|Marmara|40.14|29.98
12|Bingöl|Doğu Anadolu|38.88|40.50
13|Bitlis|Doğu Anadolu|38.40|42.11
14|Bolu|Karadeniz|40.74|31.61
15|Burdur|Akdeniz|37.72|30.29
16|Bursa|Marmara|40.19|29.06
17|Çanakkale|Marmara|40.15|26.41
18|Çankırı|İç Anadolu|40.60|33.62
19|Çorum|Karadeniz|40.55|34.95
20|Denizli|Ege|37.78|29.09
21|Diyarbakır|Güneydoğu Anadolu|37.91|40.24
22|Edirne|Marmara|41.68|26.56
23|Elazığ|Doğu Anadolu|38.67|39.22
24|Erzincan|Doğu Anadolu|39.75|39.49
25|Erzurum|Doğu Anadolu|39.90|41.27
26|Eskişehir|İç Anadolu|39.78|30.52
27|Gaziantep|Güneydoğu Anadolu|37.07|37.38
28|Giresun|Karadeniz|40.91|38.39
29|Gümüşhane|Karadeniz|40.46|39.48
30|Hakkari|Doğu Anadolu|37.58|43.74
31|Hatay|Akdeniz|36.20|36.16
32|Isparta|Akdeniz|37.76|30.55
33|Mersin|Akdeniz|36.81|34.64
34|İstanbul|Marmara|41.01|28.98
35|İzmir|Ege|38.42|27.14
36|Kars|Doğu Anadolu|40.60|43.10
37|Kastamonu|Karadeniz|41.38|33.78
38|Kayseri|İç Anadolu|38.73|35.48
39|Kırklareli|Marmara|41.73|27.22
40|Kırşehir|İç Anadolu|39.15|34.16
41|Kocaeli|Marmara|40.77|29.92
42|Konya|İç Anadolu|37.87|32.48
43|Kütahya|Ege|39.42|29.98
44|Malatya|Doğu Anadolu|38.35|38.31
45|Manisa|Ege|38.61|27.43
46|Kahramanmaraş|Akdeniz|37.58|36.94
47|Mardin|Güneydoğu Anadolu|37.31|40.74
48|Muğla|Ege|37.22|28.36
49|Muş|Doğu Anadolu|38.75|41.51
50|Nevşehir|İç Anadolu|38.62|34.71
51|Niğde|İç Anadolu|37.97|34.68
52|Ordu|Karadeniz|40.98|37.88
53|Rize|Karadeniz|41.02|40.52
54|Sakarya|Marmara|40.69|30.44
55|Samsun|Karadeniz|41.29|36.33
56|Siirt|Güneydoğu Anadolu|37.93|41.94
57|Sinop|Karadeniz|42.03|35.15
58|Sivas|İç Anadolu|39.75|37.02
59|Tekirdağ|Marmara|40.98|27.51
60|Tokat|Karadeniz|40.31|36.55
61|Trabzon|Karadeniz|41.00|39.72
62|Tunceli|Doğu Anadolu|39.11|39.55
63|Şanlıurfa|Güneydoğu Anadolu|37.16|38.79
64|Uşak|Ege|38.68|29.41
65|Van|Doğu Anadolu|38.50|43.38
66|Yozgat|İç Anadolu|39.82|34.81
67|Zonguldak|Karadeniz|41.46|31.80
68|Aksaray|İç Anadolu|38.37|34.03
69|Bayburt|Karadeniz|40.26|40.23
70|Karaman|İç Anadolu|37.18|33.22
71|Kırıkkale|İç Anadolu|39.85|33.51
72|Batman|Güneydoğu Anadolu|37.88|41.13
73|Şırnak|Güneydoğu Anadolu|37.52|42.46
74|Bartın|Karadeniz|41.63|32.34
75|Ardahan|Doğu Anadolu|41.11|42.70
76|Iğdır|Doğu Anadolu|39.92|44.04
77|Yalova|Marmara|40.66|29.27
78|Karabük|Karadeniz|41.20|32.62
79|Kilis|Güneydoğu Anadolu|36.72|37.12
80|Osmaniye|Akdeniz|37.07|36.25
81|Düzce|Karadeniz|40.84|31.16`;

export const ILLER = RAW.split('\n').map((l) => {
  const [kod, ad, bolge, lat, lng] = l.split('|');
  return { kod, ad, bolge, lat: +lat, lng: +lng };
});
export const IL = Object.fromEntries(ILLER.map((i) => [i.kod, i]));
export const BOLGELER = ['Marmara', 'Ege', 'Akdeniz', 'İç Anadolu', 'Karadeniz', 'Doğu Anadolu', 'Güneydoğu Anadolu'];

// Bilinen ilçeler; listede olmayan illerde "Merkez" ve örnek ilçeler kullanılır
export const ILCELER = {
  '07': ['Muratpaşa', 'Konyaaltı', 'Kepez', 'Alanya', 'Manavgat', 'Kemer', 'Serik', 'Kaş'],
  '32': ['Merkez', 'Eğirdir', 'Yalvaç', 'Şarkikaraağaç', 'Keçiborlu', 'Senirkent', 'Gelendost'],
  '34': ['Kadıköy', 'Beşiktaş', 'Üsküdar', 'Fatih', 'Şişli', 'Bakırköy', 'Ataşehir', 'Beylikdüzü'],
  '06': ['Çankaya', 'Keçiören', 'Yenimahalle', 'Mamak', 'Etimesgut', 'Sincan', 'Altındağ'],
  '35': ['Konak', 'Karşıyaka', 'Bornova', 'Buca', 'Bayraklı', 'Çiğli', 'Karabağlar'],
  '16': ['Osmangazi', 'Nilüfer', 'Yıldırım', 'Mudanya', 'İnegöl', 'Gemlik'],
  '42': ['Selçuklu', 'Meram', 'Karatay', 'Ereğli', 'Akşehir'],
  '01': ['Seyhan', 'Çukurova', 'Yüreğir', 'Sarıçam', 'Ceyhan'],
  '15': ['Merkez', 'Bucak', 'Gölhisar', 'Yeşilova', 'Tefenni']
};
export const ilceler = (kod) => ILCELER[kod] || ['Merkez'];

// Türkiye kıyı çizgisinin kaba hattı (boylam, enlem) — yönetim haritası için
export const TR_OUTLINE = [
  [26.0, 41.7], [27.4, 42.05], [28.0, 41.95], [29.0, 41.25], [30.5, 41.2], [31.5, 41.35], [32.5, 41.85], [33.5, 42.0], [35.0, 42.1],
  [35.6, 41.7], [36.3, 41.4], [37.0, 41.15], [38.5, 40.95], [40.0, 41.0], [41.5, 41.5], [42.8, 41.55], [43.5, 41.1], [43.7, 40.7],
  [44.8, 39.7], [44.3, 39.0], [44.25, 37.9], [44.2, 37.3], [43.0, 37.35], [42.3, 37.15], [41.0, 37.1], [40.0, 36.8], [38.5, 36.8],
  [37.0, 36.65], [36.6, 36.2], [36.0, 35.85], [35.9, 36.4], [35.5, 36.6], [34.5, 36.8], [33.5, 36.15], [32.5, 36.1], [31.5, 36.6],
  [30.6, 36.8], [30.4, 36.25], [29.6, 36.15], [28.5, 36.6], [27.5, 36.7], [27.3, 37.3], [26.4, 38.3], [26.8, 39.0], [26.1, 39.5],
  [26.2, 40.0], [26.6, 40.4], [26.0, 40.75]
];

// "Isparta'da", "İzmir'de", "Kars'ta" gibi bulunma eki
export function ilde(ad) {
  const s = ad.toLocaleLowerCase('tr');
  const sesli = [...s].reverse().find((c) => 'aeıioöuü'.includes(c)) || 'a';
  const v = 'eiöü'.includes(sesli) ? 'e' : 'a';
  const sert = 'çfhkpsşt'.includes(s[s.length - 1]);
  return `${ad}'${sert ? 't' : 'd'}${v}`;
}
export function ilden(ad) { return ilde(ad).replace(/'([dt])([ae])$/, (_, k, v) => `'${k}${v}n`); }
