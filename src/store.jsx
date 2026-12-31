import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { ornekIl } from './data/ornek.js';
import { MODULLER, PANO_PAKETLERI, PANO_KAPASITE, ONE_CIKARMA_FIYAT, ANA_PANO } from './data/moduller.js';
import { DEMO, ilVerisi, benimVerim, fotoYukle, DURUM_SIRA } from './canli.js';
import { sb } from './supabase.js';
import { errText } from './lib.js';

// Uygulama durumu. Önizlemede (DEMO) her şey telefonda saklanır; canlı sürümde Supabase kullanılır.
const KEY = DEMO ? 'cevrem2' : 'cevrem2-canli';
const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

const BOS = {
  il: null, ben: { ad: 'Sen', kadi: 'sen', bio: '' }, ilGecmisi: [],
  postlar: [], hikayeler: [], begeni: {}, takip: {}, yorumlar: {}, mesajlar: {},
  sepet: { bid: null, kalem: {} }, siparisler: [], damga: {}, kuponlar: {}, oylar: {}, kanKatil: {}, ilanlar: [], basvurular: {},
  ayar: {}, panolar: {}, sikayetler: null, okundu: {}
};
function oku() { try { return { ...BOS, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { ...BOS }; } }
export function varsayilanModuller() { return MODULLER.map((m) => ({ id: m.id, acik: true, ad: m.ad })); }

export function AppProvider({ children }) {
  const [s, setS] = useState(oku);
  const [yigin, setYigin] = useState(() => [{ r: baslangicEkrani() }]);
  const [toast, setToast] = useState('');
  const [oturum, setOturum] = useState(null); const [hazir, setHazir] = useState(DEMO);
  const [profil, setProfil] = useState(null); const [durum, setDurum] = useState(null); const [platform, setPlatform] = useState(null);
  const [canliVeri, setCanliVeri] = useState(null); const [benim, setBenim] = useState({}); const [yukleniyor, setYukleniyor] = useState(false);
  const tt = useRef();
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* yer yok */ } }, [s]);
  const set = useCallback((f) => setS((o) => ({ ...o, ...(typeof f === 'function' ? f(o) : f) })), []);
  const say = useCallback((t) => { setToast(t); clearTimeout(tt.current); tt.current = setTimeout(() => setToast(''), 3200); }, []);
  const git = useCallback((r, p = {}) => { setYigin((y) => [...y, { r, ...p }]); window.scrollTo(0, 0); }, []);
  const sekme = useCallback((r) => { setYigin([{ r }]); window.scrollTo(0, 0); }, []);
  const geri = useCallback(() => { setYigin((y) => (y.length > 1 ? y.slice(0, -1) : y)); }, []);
  window.__git = git; window.__sekme = sekme;
  // Android geri tuşu: önce açık sayfayı kapatır, ana ekrandaysa uygulamayı arka plana alır
  const yiginRef = useRef(yigin); yiginRef.current = yigin;
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const h = CapApp.addListener('backButton', () => { const hv = document.querySelector('.hv .hv-u .ib'); if (hv) { hv.click(); return; } if (document.querySelector('.sheet-bg')) { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); return; } if (yiginRef.current.length > 1) setYigin((y) => y.slice(0, -1)); else CapApp.minimizeApp(); });
    return () => { h.then((x) => x.remove()); };
  }, []);

  // --- oturum (canlı) ---
  const uid = oturum?.user?.id;
  useEffect(() => {
    if (DEMO) return;
    sb.auth.getSession().then(({ data }) => { setOturum(data.session); setHazir(true); });
    const { data } = sb.auth.onAuthStateChange((e, ses) => { setOturum((o) => (o?.access_token === ses?.access_token ? o : ses)); if (e === 'PASSWORD_RECOVERY') setYigin([{ r: 'yeni-sifre' }]); });
    sb.from('platform_info').select('*').maybeSingle().then(({ data: p }) => p && setPlatform(p));
    return () => data.subscription.unsubscribe();
  }, []);
  const profilYukle = useCallback(async () => {
    if (DEMO || !uid) { setProfil(null); setDurum(null); setBenim({}); return; }
    const [{ data: p }, { data: st }, b] = await Promise.all([sb.from('profiles').select('*').eq('id', uid).maybeSingle(), sb.rpc('my_status'), benimVerim(uid)]);
    setProfil(p); setDurum(st); setBenim(b);
    if (p?.il && !s.il) set({ il: p.il });
  }, [uid]); // eslint-disable-line
  useEffect(() => { profilYukle(); }, [profilYukle]);

  // --- il verisi ---
  const yenile = useCallback(async () => {
    if (DEMO || !s.il) return;
    setYukleniyor(true);
    try { setCanliVeri(await ilVerisi(s.il, uid)); } catch (e) { say('Bağlantı sorunu: ' + errText(e)); }
    setYukleniyor(false);
  }, [s.il, uid, say]);
  useEffect(() => { setCanliVeri(null); yenile(); }, [s.il, uid]); // eslint-disable-line

  const demoVeri = useMemo(() => (DEMO && s.il ? ornekIl(s.il) : null), [s.il]);
  // Yönetici "Örnek reklamları göster" derse yalnızca kendi telefonunda örnek reklam ve öne çıkan işletmeler eklenir.
  // Veritabanına hiçbir şey yazılmaz; hepsi "Örnek" etiketlidir.
  const ornekKatman = useMemo(() => (!DEMO && s.ornekReklam && s.il ? ornekIl(s.il) : null), [s.ornekReklam, s.il]);
  const veri = DEMO ? demoVeri : ornekKatman && canliVeri ? {
    ...canliVeri,
    reklamlar: [...ornekKatman.reklamlar.map((r) => ({ ...r, ornek: true })), ...(canliVeri.reklamlar || [])],
    isletmeler: [...canliVeri.isletmeler, ...ornekKatman.isletmeler.map((b) => ({ ...b, ornek: true }))],
    ustalar: [...canliVeri.ustalar, ...ornekKatman.ustalar.map((u) => ({ ...u, ornek: true }))]
  } : canliVeri;

  // --- il ayarları ---
  const ayar = DEMO ? ((s.il && s.ayar[s.il]) || {}) : { moduller: canliVeri?.ayar?.moduller, pano: canliVeri?.ayar?.pano, kapasite: canliVeri?.ayar?.kapasite, oneFiyat: canliVeri?.ayar?.one_fiyat, anaPano: canliVeri?.ayar?.ana_pano };
  const moduller = useMemo(() => {
    const kayit = ayar.moduller; if (!kayit) return varsayilanModuller();
    const ids = new Set(kayit.map((m) => m.id));
    return [...kayit.filter((m) => MODULLER.some((x) => x.id === m.id)), ...varsayilanModuller().filter((m) => !ids.has(m.id))];
  }, [ayar.moduller]);
  const paketler = PANO_PAKETLERI.map((p) => ({ ...p, fiyat: Number(ayar.pano?.[p.gun] ?? p.fiyat) }));
  const kapasite = ayar.kapasite ?? PANO_KAPASITE;
  const oneFiyat = ayar.oneFiyat ?? ONE_CIKARMA_FIYAT;
  const anaPano = { ...ANA_PANO, fiyat: Number(ayar.anaPano ?? ANA_PANO.fiyat) };

  const ilSec = useCallback((kod) => {
    set((o) => ({ il: kod, ilGecmisi: [kod, ...o.ilGecmisi.filter((k) => k !== kod)].slice(0, 4), sepet: { bid: null, kalem: {} } }));
    if (!DEMO && uid) sb.from('profiles').update({ il: kod }).eq('id', uid).then(() => {});
    setYigin([{ r: 'ana' }]); window.scrollTo(0, 0);
  }, [set, uid]);

  const isletme = useCallback((id) => veri?.isletmeler.find((b) => b.id === id) || veri?.ustalar?.find((b) => b.id === id), [veri]);
  const benKisi = DEMO ? { id: 'ben', ...s.ben, renk: '#ff8a3d' } : profil ? { id: profil.id, ad: profil.full_name, kadi: profil.username || 'kullanici', bio: profil.bio || '', renk: profil.avatar_color || '#ff8a3d', foto: profil.avatar_url } : { id: 'ben', ad: 'Misafir', kadi: 'misafir', renk: '#5d6478' };
  const kullanici = useCallback((id) => (id === 'ben' || (uid && id === uid) ? benKisi : veri?.kullanicilar.find((u) => u.id === id)), [veri, benKisi, uid]);

  // ekranların okuduğu durum: canlıda kişisel bilgiler sunucudan gelir
  const sv = DEMO ? s : { ...s, ...benim, begeni: { ...(canliVeri?.benimBegeni || {}), ...(s.begeniYerel || {}) }, postlar: [], hikayeler: [], ilanlar: [], siparisler: benim.siparisler || [], panolar: { [s.il]: (canliVeri?.panolarHepsi || []).map((p) => ({ id: p.id, bid: p.business_id, baslik: p.baslik, foto: p.image_url, baslangic: p.baslangic, gun: p.gun, ana: p.ana, tutar: Number(p.tutar), durum: p.durum })) }, ben: benKisi, benId: uid };

  const girisGerek = useCallback((neden) => { if (DEMO || oturum) return false; say(neden || 'Bunun için giriş yapmalısın.'); git('giris'); return true; }, [oturum, say, git]);
  const dene = useCallback(async (f, basari) => { try { const r = await f(); if (basari) say(basari); return r ?? true; } catch (e) { say(errText(e)); return false; } }, [say]);
  const chk = (r) => { if (r?.error) throw r.error; return r?.data; };

  const islem = useMemo(() => ({
    async begen(p) {
      if (DEMO) return set((o) => ({ begeni: { ...o.begeni, [p.id]: !o.begeni[p.id] } }));
      if (girisGerek()) return;
      const var_ = sv.begeni[p.id];
      set((o) => ({ begeniYerel: { ...(o.begeniYerel || {}), [p.id]: !var_ } }));
      await dene(async () => chk(var_ ? await sb.from('likes').delete().eq('post_id', p.id).eq('user_id', uid) : await sb.from('likes').insert({ post_id: p.id, user_id: uid })));
    },
    async yorum(p, metin) {
      if (DEMO) return set((o) => ({ yorumlar: { ...o.yorumlar, [p.id]: [...(o.yorumlar[p.id] || []), { uid: 'ben', m: metin }] } }));
      if (girisGerek()) return false;
      return dene(async () => chk(await sb.from('comments').insert({ post_id: p.id, author_id: uid, display_name: benKisi.ad, text: metin })));
    },
    async yorumlar(p) { if (DEMO) return null; const { data } = await sb.from('comments').select('author_id,display_name,text,created_at').eq('post_id', p.id).eq('hidden', false).order('created_at'); return (data || []).map((c) => ({ uid: c.author_id, ad: c.display_name, m: c.text })); },
    async takip(kisiId) {
      if (DEMO) return set((o) => ({ takip: { ...o.takip, [kisiId]: !o.takip[kisiId] } }));
      if (girisGerek()) return;
      const var_ = benim.takip?.[kisiId];
      await dene(async () => chk(var_ ? await sb.from('follows').delete().eq('follower_id', uid).eq('followee_id', kisiId) : await sb.from('follows').insert({ follower_id: uid, followee_id: kisiId })));
      setBenim((b) => ({ ...b, takip: { ...b.takip, [kisiId]: !var_ } }));
    },
    async paylas(x) {
      if (DEMO) return true;
      if (girisGerek()) return false;
      return dene(async () => {
        const foto = x.foto ? await fotoYukle(x.foto, uid) : null;
        if (x.tur === 'gonderi') chk(await sb.from('posts').insert({ author_id: uid, kind: x.isletme ? 'checkin' : 'post', business_id: x.isletme || null, display_name: benKisi.ad, text: x.metin || '', image_url: foto, il: s.il }));
        else if (x.tur === 'hikaye') chk(await sb.from('stories').insert({ author_id: uid, display_name: benKisi.ad, text: x.metin || '', image_url: foto, il: s.il }));
        else chk(await sb.from('ilanlar').insert({ il: s.il, tur: x.tur, baslik: x.metin, aciklama: x.ek || null, fiyat: x.tur === 'pazar' ? Number(x.fiyat) || 0 : null, maas: x.tur === 'kariyer' && x.fiyat ? '₺' + Number(x.fiyat).toLocaleString('tr-TR') : null, firma: x.tur === 'kariyer' ? x.ek || null : null, durum: x.tur === 'kayip' ? x.durum : null, image_url: foto, ilce: x.ilce || null }));
        await yenile(); return true;
      });
    },
    async postSil(p) { if (DEMO) return set((o) => ({ postlar: o.postlar.filter((x) => x.id !== p.id) })); await dene(async () => chk(await sb.from('posts').delete().eq('id', p.id)), 'Paylaşım silindi'); yenile(); },
    async sikayet(tur, id, ozet, neden = 'diger') {
      if (DEMO) return set((o) => ({ gizli: { ...(o.gizli || {}), [id]: 1 }, sikayetler: [...(o.sikayetler || []), { id: 'R' + Date.now(), il: o.il, tur, hedef: id, ozet, neden: 'Uygunsuz içerik', t: Date.now() }] }));
      if (girisGerek()) return;
      set((o) => ({ gizli: { ...(o.gizli || {}), [id]: 1 } }));
      await dene(async () => chk(await sb.from('reports').insert({ reporter_id: uid, target_type: tur, target_id: id, reason: neden })));
    },
    async engelle(kisiId) { if (DEMO) return true; if (girisGerek()) return; await dene(async () => chk(await sb.from('blocks').insert({ blocker_id: uid, blocked_id: kisiId })), 'Engellendi. Birbirinizin içeriğini görmez, mesajlaşamazsınız.'); yenile(); },
    async siparis(x) {
      if (DEMO) { const sip = { id: 'S' + Date.now().toString(36).toUpperCase(), il: s.il, t: Date.now(), durum: 0, ...x }; set((o) => ({ siparisler: [sip, ...o.siparisler], sepet: { bid: null, kalem: {} }, adres: x.adres, tel: x.tel })); return sip.id; }
      if (girisGerek()) return null;
      return dene(async () => {
        const d = chk(await sb.from('orders').insert({ business_id: x.bid, items: x.urunler.map((u) => ({ product_id: u.id, qty: u.adet, price: u.fiyat })), mode: x.mod || 'adres', pay: x.odeme === 'nakit' ? 'nakit' : 'kapikart', address: x.adres, note: x.not || '', contact_phone: x.tel, contract_version: platform?.terms_version || '2026-12' }).select('id').single());
        set({ sepet: { bid: null, kalem: {} }, adres: x.adres, tel: x.tel }); await profilYukle(); return d.id;
      });
    },
    async siparisDurum(sip, yeni) { return dene(async () => chk(await sb.from('orders').update({ status: yeni }).eq('id', sip.id)), yeni === 'iptal' ? 'Sipariş reddedildi' : 'Durum güncellendi'); },
    async oy(a, i) { if (DEMO) return set((o) => ({ oylar: { ...o.oylar, [a.id]: i } })); if (girisGerek()) return; await dene(async () => chk(await sb.from('anket_oylari').insert({ anket_id: a.id, user_id: uid, secim: i }))); await profilYukle(); yenile(); },
    async kanKatil(k, tel) {
      if (DEMO) return set((o) => ({ kanKatil: { ...o.kanKatil, [k.id]: !o.kanKatil[k.id] } }));
      if (girisGerek()) return;
      const var_ = benim.kanKatil?.[k.id];
      await dene(async () => chk(var_ ? await sb.from('kan_gonullu').delete().eq('cagri_id', k.id).eq('user_id', uid) : await sb.from('kan_gonullu').insert({ cagri_id: k.id, user_id: uid, telefon: tel })), var_ ? 'Gönüllülüğün geri alındı' : 'Teşekkürler. Hastane seni arayacak.');
      await profilYukle(); yenile();
    },
    async basvur(x, f) { if (DEMO) return set((o) => ({ basvurular: { ...o.basvurular, [x.id]: Date.now() } })); if (girisGerek()) return; await dene(async () => chk(await sb.from('basvurular').insert({ ilan_id: x.id, user_id: uid, ad: f.ad, telefon: f.tel, notu: f.not })), 'Başvurun iletildi'); profilYukle(); },
    async profilKaydet(f) { if (DEMO) return set({ ben: f }); await dene(async () => chk(await sb.from('profiles').update({ full_name: f.ad, username: f.kadi || null, bio: f.bio }).eq('id', uid)), 'Kaydedildi'); profilYukle(); },
    async panoTalep(x) {
      if (DEMO) { const p = { id: 'P' + Date.now().toString(36).toUpperCase(), durum: 'onay', t: Date.now(), ...x }; set((o) => ({ panolar: { ...o.panolar, [o.il]: [...(o.panolar[o.il] || []), p] } })); return true; }
      return dene(async () => { const foto = x.foto ? await fotoYukle(x.foto, uid) : null; chk(await sb.rpc('pano_talep', { p_business: x.bid, p_baslik: x.baslik, p_image: foto, p_bas: x.baslangic, p_gun: x.gun, p_ana: !!x.ana })); await yenile(); return true; });
    },
    async panoKarar(p, d, il) {
      if (DEMO) return set((o) => ({ panolar: { ...o.panolar, [il]: o.panolar[il].map((x) => (x.id === p.id ? { ...x, durum: d } : x)) } }));
      await dene(async () => chk(await sb.rpc('pano_karar', { p_id: p.id, p_durum: d })), d === 'yayinda' ? 'Reklam yayına alındı' : 'Durum güncellendi'); yenile();
    },
    async ilAyar(iller, patch) {
      if (DEMO) return set((o) => { const a = { ...o.ayar }; iller.forEach((k) => { a[k] = { ...(a[k] || {}), ...patch }; }); return { ayar: a }; });
      const satir = (k) => ({ il: k, ...(patch.moduller ? { moduller: patch.moduller } : {}), ...(patch.pano ? { pano: patch.pano } : {}), ...(patch.anaPano != null ? { ana_pano: patch.anaPano } : {}), ...(patch.kapasite != null ? { kapasite: patch.kapasite } : {}), ...(patch.reklam ? { reklam: patch.reklam } : {}), ...('oneFiyat' in patch ? { one_fiyat: patch.oneFiyat } : {}), updated_at: new Date().toISOString() });
      const ok = await dene(async () => chk(await sb.from('il_ayar').upsert(iller.map(satir))));
      yenile(); return ok;
    },
    async kampanyaOlustur(x) { if (DEMO) return true; return dene(async () => chk(await sb.from('kampanyalar').insert({ il: s.il, business_id: x.bid, tip: x.tip, oran: x.tip === 'kupon' ? x.oran : null, damga_sayi: x.tip === 'damga' ? x.damga : null, baslik: x.baslik, son: x.son })), 'Kampanya yayına alındı'); },
    async qrKod(k) { if (DEMO) return `CVRM-${k.id}-${Math.floor(Date.now() / 30000)}`; if (!uid) return null; const { data } = await sb.rpc('kampanya_qr', { p_kampanya: k.id }); return data; },
    async qrOkut(kod) { return dene(async () => chk(await sb.rpc('kampanya_okut', { p_kod: kod.trim() }))); },
    async mesajAc(kisiId) { if (DEMO) return 'demo-' + kisiId; if (girisGerek()) return null; return dene(async () => chk(await sb.rpc('open_conversation', { other: kisiId }))); },
    yenile, profilYukle
  }), [s, sv, uid, benim, benKisi, platform, girisGerek, dene, set, yenile, profilYukle]); // eslint-disable-line

  const cikis = useCallback(async () => { await sb.auth.signOut({ scope: 'local' }); say('Çıkış yapıldı'); setYigin([{ r: 'ana' }]); }, [say]);

  const ctx = { s: sv, set, veri, yukleniyor, moduller, ayar, paketler, kapasite, oneFiyat, anaPano, ekran: yigin[yigin.length - 1], derinlik: yigin.length, git, geri, sekme, ilSec, say, toast, isletme, kullanici,
    demo: DEMO, oturum, uid, profil, durum, platform, setPlatform, islem, girisGerek, cikis, hazir, benim, isletmelerim: benim.isletmelerim || [], yonetici: DEMO || !!durum?.admin };
  return <Ctx.Provider value={ctx}>{children}</Ctx.Provider>;
}

// web bağlantılarıyla açılan sayfalar: #yasal-kvkk, #hesap-sil, #giris
function baslangicEkrani() {
  const h = (typeof location !== 'undefined' ? location.hash : '').replace(/^#\/?/, '');
  if (h.startsWith('yasal')) return 'yasal:' + (h.split(/[-/]/)[1] || 'kosullar');
  if (h === 'hesap-sil' || h === 'giris') return h;
  return 'ana';
}
export { DURUM_SIRA };
