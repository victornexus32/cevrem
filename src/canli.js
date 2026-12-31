// Canlı sürüm: verileri Supabase'ten il il okur ve ekranların beklediği biçime çevirir.
import { sb } from './supabase.js';
import { MODUL } from './data/moduller.js';
import { ILLER } from './data/iller.js';

export const DEMO = import.meta.env.VITE_DEMO === '1';

const ART = { Kebap: 'kebap', Pide: 'firin', Fırın: 'firin', Balık: 'balik', Pizza: 'pizza', Tatlı: 'tatli', Pastane: 'tatli', Burger: 'burger', Kahvaltı: 'kahvalti', Kafe: 'kahve', 'Okey salonu': 'okey', 'Çay bahçesi': 'bahce', Kuaför: 'kuafor', Berber: 'kuafor', Kasap: 'kasap', Terzi: 'terzi', Çiçekçi: 'gul', Giyim: 'giyim', Takı: 'taki', Kuyumcu: 'taki', Kırtasiye: 'kitap', Kitap: 'kitap', Market: 'dukkan' };
export const artOf = (k) => ART[k] || 'dukkan';
const USTA_IKON = { Elektrikçi: 'Zap', Tesisatçı: 'Droplets', Boyacı: 'PaintRoller', 'Klima servisi': 'AirVent', Çilingir: 'KeyRound', Marangoz: 'Hammer' };
const ETK_ART = { Konser: 'konser', Tiyatro: 'tiyatro', Festival: 'festival', Atölye: 'bahce', Söyleşi: 'kitap' };
export const DURUM_SIRA = ['yeni', 'hazir', 'yolda', 'tamam'];
const dk = (t) => Math.max(1, Math.round((Date.now() - new Date(t).getTime()) / 60000));
export const nobetGunu = () => { const d = new Date(Date.now() + 3 * 3600e3); if (d.getUTCHours() < 8) d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10); };
const bugunTR = () => new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10);

export async function ilVerisi(il, uid) {
  const q = (p) => p.then((r) => { if (r.error) console.warn(r.error.message); return r.data || []; });
  const [biz, kamp, etk, hab, ilan, ecz, hat, kur, gez, ank, ankS, kan, kanS, post, hik, pano, ayar] = await Promise.all([
    q(sb.from('businesses').select('id,owner_id,name,category,tur,phone,address,ilce,hours,delivers,pickup,min_basket,delivery_fee,logo_url,banners,one_until,showcase_only').eq('il', il).eq('status', 'onayli').eq('hidden', false).limit(500)),
    q(sb.from('kampanyalar').select('*').eq('il', il).eq('aktif', true).gte('son', bugunTR()).order('created_at', { ascending: false }).limit(100)),
    q(sb.from('etkinlikler').select('*').eq('il', il).eq('hidden', false).gte('tarih', new Date(Date.now() - 6 * 3600e3).toISOString()).order('tarih').limit(60)),
    q(sb.from('haberler').select('*').eq('il', il).eq('gizli', false).order('yayin', { ascending: false }).limit(40)),
    q(sb.from('ilanlar').select('*').eq('il', il).order('created_at', { ascending: false }).limit(150)),
    q(sb.from('nobetci_eczaneler').select('*').eq('il', il).eq('tarih', nobetGunu())),
    q(sb.from('hatlar').select('*').eq('il', il).order('no').limit(5000)),
    q(sb.from('kurumlar').select('*').eq('il', il).order('sira')),
    q(sb.from('gezi').select('*').eq('il', il).order('sira')),
    q(sb.from('anketler').select('*').eq('il', il).eq('aktif', true).order('created_at', { ascending: false })),
    q(sb.rpc('anket_sonuc', { p_il: il })),
    q(sb.from('kan_cagrilari').select('*').eq('il', il).eq('aktif', true).order('created_at', { ascending: false })),
    q(sb.rpc('kan_sayilari', { p_il: il })),
    q(sb.from('posts').select('id,author_id,business_id,kind,display_name,text,image_url,created_at').eq('il', il).eq('hidden', false).order('created_at', { ascending: false }).limit(80)),
    q(sb.from('stories').select('id,author_id,business_id,display_name,text,image_url,created_at').eq('il', il).eq('hidden', false).gt('expires_at', new Date().toISOString()).order('created_at', { ascending: false }).limit(60)),
    q(sb.from('panolar').select('*').eq('il', il)),
    q(sb.from('il_ayar').select('*').eq('il', il).maybeSingle().then((r) => ({ data: r.data ? [r.data] : [] })))
  ]);
  const bizIds = biz.map((b) => b.id);
  const postIds = post.map((p) => p.id);
  const kisiIds = [...new Set([...post.map((p) => p.author_id), ...hik.map((h) => h.author_id), ...ilan.map((i) => i.author_id)])];
  const [urun, kisi, begeni, yorum] = await Promise.all([
    bizIds.length ? q(sb.from('products').select('id,business_id,section,name,description,price,active,sort').in('business_id', bizIds).eq('active', true).eq('hidden', false).order('sort')) : [],
    kisiIds.length ? q(sb.from('profiles').select('id,full_name,username,avatar_color,avatar_url').in('id', kisiIds)) : [],
    postIds.length ? q(sb.from('likes').select('post_id,user_id').in('post_id', postIds)) : [],
    postIds.length ? q(sb.from('comments').select('post_id').in('post_id', postIds).eq('hidden', false)) : []
  ]);
  const simdi = Date.now();
  const isletmeler = biz.filter((b) => b.tur !== 'usta').map((b) => ({
    id: b.id, sahip: b.owner_id, tur: b.tur, ad: b.name, kategori: b.category, art: artOf(b.category), foto: b.logo_url || b.banners?.[0]?.image || null,
    adres: b.address || '', ilce: b.ilce || '', saat: b.hours || '', tel: b.phone || '', acik: null, teslimat: b.delivers && !b.showcase_only, gelal: b.pickup,
    min: Number(b.min_basket) || 0, ucret: Number(b.delivery_fee) || 0, sponsor: !!(b.one_until && new Date(b.one_until).getTime() > simdi),
    menu: urun.filter((u) => u.business_id === b.id).map((u) => ({ id: u.id, ad: u.name, aciklama: u.description, fiyat: Number(u.price), bolum: u.section }))
  }));
  const bizAd = Object.fromEntries(biz.map((b) => [b.id, b]));
  const kullanicilar = kisi.map((k) => ({ id: k.id, ad: k.full_name, kadi: k.username || k.full_name?.toLocaleLowerCase('tr').replace(/\s+/g, '.'), renk: k.avatar_color || '#ff8a3d', foto: k.avatar_url }));
  const ad = (id) => kullanicilar.find((k) => k.id === id)?.ad || 'Kullanıcı';
  const sayac = (arr, k) => arr.reduce((m, x) => ((m[x[k]] = (m[x[k]] || 0) + 1), m), {});
  const bSay = sayac(begeni, 'post_id'), ySay = sayac(yorum, 'post_id');
  const yayinda = (p) => p.durum === 'yayinda' && p.baslangic <= bugunTR() && new Date(p.baslangic).getTime() + p.gun * 864e5 > simdi - 3 * 3600e3;
  const pAfis = pano.filter((p) => !p.ana && yayinda(p)).map((p) => ({ id: p.id, pano: true, bid: p.business_id, foto: p.image_url, art: artOf(bizAd[p.business_id]?.category), baslik: p.baslik, alt: bizAd[p.business_id]?.name || '' }));
  const ana = pano.find((p) => p.ana && yayinda(p));
  const etkinlikler = etk.map((e) => ({ id: e.id, art: ETK_ART[e.tur] || 'festival', foto: e.image_url, tur: e.tur, ad: e.baslik, yer: e.yer, tarih: e.tarih, saat: new Date(e.tarih).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' }), fiyat: Number(e.fiyat), aciklama: e.aciklama, link: e.kaynak_url, uid: e.author_id }));
  const haberler = hab.map((h) => ({ id: h.id, art: 'haber', baslik: h.baslik, kategori: h.kaynak, kaynak: h.kaynak, dk: dk(h.yayin), ozet: h.ozet, link: h.link }));
  const kurumGrup = [...new Set(kur.map((k) => k.grup))].map((g) => ({ grup: g, liste: kur.filter((k) => k.grup === g) }));
  return {
    canli: true, ayar: ayar[0] || null,
    isletmeler,
    ustalar: biz.filter((b) => b.tur === 'usta').map((b) => ({ id: b.id, sahip: b.owner_id, alan: b.category, ikon: USTA_IKON[b.category] || 'Wrench', ad: b.name, ilce: b.ilce || '', tel: b.phone || '' })),
    kampanyalar: kamp.filter((k) => bizAd[k.business_id]).map((k) => ({ id: k.id, bid: k.business_id, tip: k.tip, oran: k.oran, damga: k.damga_sayi, baslik: k.baslik, son: k.son, art: artOf(bizAd[k.business_id]?.category) })),
    eczaneler: ecz.map((e) => ({ id: e.id, ad: e.ad, ilce: e.ilce || '', adres: e.adres || '', tel: e.telefon || '', kaynak: e.kaynak_url })),
    etkinlikler, haberler,
    pazar: ilan.filter((i) => i.tur === 'pazar').map((i) => ({ id: i.id, uid: i.author_id, art: 'dukkan', foto: i.image_url, baslik: i.baslik, aciklama: i.aciklama, fiyat: Number(i.fiyat) || 0, ilce: i.ilce || '', satici: ad(i.author_id), gun: Math.floor(dk(i.created_at) / 1440) })),
    kariyer: ilan.filter((i) => i.tur === 'kariyer').map((i) => ({ id: i.id, uid: i.author_id, art: 'ofis', foto: i.image_url, pozisyon: i.baslik, aciklama: i.aciklama, firma: i.firma || ad(i.author_id), tip: i.calisma || 'Tam zamanlı', maas: i.maas || 'Görüşülür', ilce: i.ilce || '' })),
    kayip: ilan.filter((i) => i.tur === 'kayip').map((i) => ({ id: i.id, uid: i.author_id, art: 'kedi', foto: i.image_url, baslik: i.baslik, durum: i.durum || 'Kayıp', not: i.aciklama || '', yer: i.ilce || '', kisi: ad(i.author_id) })),
    kan: kan.map((k) => ({ id: k.id, grup: k.grup, aciliyet: k.aciliyet, unite: k.unite, hastane: k.hastane, saat: Math.max(1, Math.round(dk(k.created_at) / 60)), katilan: kanS.find((x) => x.cagri_id === k.id)?.n || 0 })),
    anketler: ank.map((a) => ({ id: a.id, soru: a.soru, secenek: (a.secenekler || []).map((s, i) => [s, ankS.find((x) => x.anket_id === a.id && x.secim === i)?.n || 0]) })),
    hatlar: hat.map((h) => ({ id: h.id, no: h.no, ad: h.ad, tur: h.tur || 'otobus', duraklar: h.duraklar || [], seferler: h.seferler || [], aralik: h.sefer_araligi, calisma: h.calisma, isletmeci: h.isletmeci, kaynakAd: h.kaynak, kaynak: h.kaynak_url, osm: !!h.osm })),
    kurumlar: kurumGrup,
    gezi: gez.map((g) => ({ id: g.id, ad: g.ad, tur: g.tur || 'Gezilecek yer', art: /Göl|Şelale|Plaj/.test(g.tur || '') ? 'gol' : 'liman', foto: g.image_url, aciklama: g.aciklama, kaynak: g.kaynak, kaynakUrl: g.kaynak_url, lat: g.lat, lng: g.lng })),
    kullanicilar,
    postlar: post.map((p) => ({ id: p.id, uid: p.author_id, foto: p.image_url, art: 'kahve', metin: p.text, begeni: bSay[p.id] || 0, yorum: ySay[p.id] || 0, t: new Date(p.created_at).getTime(), isletme: p.business_id })),
    hikayeler: hik.map((h) => ({ id: h.id, uid: h.author_id, bid: h.business_id, foto: h.image_url, art: 'gece', metin: h.text, t: new Date(h.created_at).getTime() })),
    afisler: [...pAfis, ...(haberler[0] ? [{ id: 'h-' + haberler[0].id, haber: haberler[0].id, art: 'haber', baslik: haberler[0].baslik, alt: 'Haber' }] : []), ...(etkinlikler[0] ? [{ id: 'e-' + etkinlikler[0].id, etkinlik: etkinlikler[0].id, art: etkinlikler[0].art, foto: etkinlikler[0].foto, baslik: etkinlikler[0].ad, alt: 'Etkinlik' }] : [])],
    anaPano: ana ? { bid: ana.business_id, foto: ana.image_url, art: artOf(bizAd[ana.business_id]?.category), baslik: ana.baslik, alt: bizAd[ana.business_id]?.name } : null,
    panolarHepsi: pano,
    benimBegeni: uid ? Object.fromEntries(begeni.filter((b) => b.user_id === uid).map((b) => [b.post_id, true])) : {}
  };
}

export async function benimVerim(uid) {
  if (!uid) return {};
  const q = (p) => p.then((r) => r.data || []);
  const [tk, ku, oy, kg, bv, sip, isl] = await Promise.all([
    q(sb.from('follows').select('followee_id').eq('follower_id', uid)),
    q(sb.from('kampanya_kullanim').select('*').eq('user_id', uid)),
    q(sb.from('anket_oylari').select('*').eq('user_id', uid)),
    q(sb.from('kan_gonullu').select('cagri_id').eq('user_id', uid)),
    q(sb.from('basvurular').select('ilan_id,created_at').eq('user_id', uid)),
    q(sb.from('orders').select('*').eq('customer_id', uid).order('created_at', { ascending: false }).limit(50)),
    q(sb.from('businesses').select('*').eq('owner_id', uid))
  ]);
  return {
    takip: Object.fromEntries(tk.map((x) => [x.followee_id, true])),
    damga: Object.fromEntries(ku.map((x) => [x.kampanya_id, x.damga])),
    kuponlar: Object.fromEntries(ku.filter((x) => x.kullanildi).map((x) => [x.kampanya_id, x.kullanildi])),
    oylar: Object.fromEntries(oy.map((x) => [x.anket_id, x.secim])),
    kanKatil: Object.fromEntries(kg.map((x) => [x.cagri_id, true])),
    basvurular: Object.fromEntries(bv.map((x) => [x.ilan_id, x.created_at])),
    siparisler: sip.map(siparisCevir),
    isletmelerim: isl
  };
}

export function siparisCevir(o) {
  return { id: o.id, no: o.order_no, canli: true, bid: o.business_id, kalem: (o.items || []).map((i) => ({ ad: i.name, adet: i.qty, fiyat: Number(i.price) })), toplam: Number(o.total), adres: o.address, tel: o.contact_phone, not: o.note, odeme: o.pay === 'nakit' ? 'nakit' : 'kart', t: new Date(o.created_at).getTime(), durum: Math.max(0, DURUM_SIRA.indexOf(o.status)), iptal: o.status === 'iptal', isletmeAd: o.seller?.name };
}

export async function fotoYukle(dataUrl, uid) {
  const blob = await (await fetch(dataUrl)).blob();
  const path = `${uid}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
  const { error } = await sb.storage.from('media').upload(path, blob, { contentType: 'image/jpeg' });
  if (error) throw error;
  return sb.storage.from('media').getPublicUrl(path).data.publicUrl;
}

export const tumIller = () => ILLER.map((i) => i.kod);
export const modulVar = (id) => !!MODUL[id];
