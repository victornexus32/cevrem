// Canlı işletme paneli: işletme kurma, yasal bilgi, sipariş, menü, kampanya, QR okutma, reklam, vitrin.
import React, { useEffect, useRef, useState } from 'react';
import { sb } from '../supabase.js';
import { useApp } from '../store.jsx';
import { Ikon, Ust, Rozet, Bos } from '../ui.jsx';
import { Pic } from '../art.jsx';
import { IL, ilceler } from '../data/iller.js';
import { para } from '../data/ornek.js';
import { artOf, fotoYukle, siparisCevir, DURUM_SIRA } from '../canli.js';
import { DURUMLAR } from './Isletme.jsx';
import { fotoKucult } from './Sosyal.jsx';
import { yerel } from './Panel.jsx';
import { ReklamPanel } from './Reklam.jsx';
import { KonumSec } from './Harita.jsx';

export const KATEGORILER = {
  sofra: ['Kebap', 'Pide', 'Pizza', 'Burger', 'Balık', 'Kahvaltı', 'Tatlı', 'Pastane', 'Fırın', 'Ev yemekleri', 'Döner', 'Diğer'],
  mekan: ['Kafe', 'Okey salonu', 'Çay bahçesi', 'Nargile', 'Restoran', 'Diğer'],
  firma: ['Kuaför', 'Berber', 'Kasap', 'Terzi', 'Çiçekçi', 'Giyim', 'Kuyumcu', 'Kırtasiye', 'Market', 'Oto servis', 'Diğer'],
  usta: ['Elektrikçi', 'Tesisatçı', 'Boyacı', 'Klima servisi', 'Çilingir', 'Marangoz', 'Diğer']
};
const TUR_AD = { sofra: 'Sofra (yemek, sipariş alır)', mekan: 'Mekan (kafe, okey, çay bahçesi)', firma: 'Firma (kuaför, kasap, terzi...)', usta: 'Usta (ev hizmeti)' };
const DURUM_AD = { bekliyor: ['Onay bekliyor', '#ffc94d'], onayli: ['Yayında', 'var(--ok)'], red: ['Reddedildi', 'var(--bad)'], askida: ['Askıda', 'var(--bad)'] };

const cevir = (b) => ({ ...b, ad: b.name, durum: b.status, art: artOf(b.category), foto: b.logo_url });

export function PanelCanli({ sekme }) {
  const { uid, profil, isletmelerim, profilYukle, git, durum } = useApp();
  const [bid, setBid] = useState(null);
  const [t, setT] = useState(sekme || 'ozet');
  const [yeni, setYeni] = useState(false);
  if (!uid) return (<div><Ust baslik="İşletme paneli" /><Bos ikon="Store" baslik="Önce giriş yap" metin="İşletmeni ya da ustalık hizmetini eklemek için hesabınla giriş yap." /><div className="pad"><button className="btn tam" onClick={() => git('giris')}>Giriş yap</button></div></div>);
  const liste = isletmelerim.map(cevir);
  if (!liste.length || yeni) return <BizKur ilk={!liste.length} kapat={() => setYeni(false)} bitti={async (id) => { await profilYukle(); setBid(id); setYeni(false); setT('yasal'); }} rol={profil?.role} />;
  const b = liste.find((x) => x.id === bid) || liste[0];
  const sekmeler = [['ozet', 'Özet', 'LayoutDashboard'], ...(b.tur === 'sofra' ? [['siparis', 'Siparişler', 'ClipboardList']] : []), ...(b.tur !== 'usta' ? [['menu', b.tur === 'sofra' ? 'Menü' : 'Hizmetler', 'BookOpen'], ['kampanya', 'Kampanya', 'TicketPercent']] : []), ['reklam', 'Reklam ver', 'Megaphone'], ['vitrin', 'Vitrin', 'Store'], ['yasal', 'Yasal bilgi', 'FileText']];
  const [dAd, dRenk] = DURUM_AD[b.durum] || ['Onay bekliyor', '#ffc94d'];
  return (
    <div>
      <Ust baslik="İşletme paneli" alt={b.ad} />
      <div className="pad row" style={{ paddingTop: 10, gap: 8 }}>
        {liste.length > 1 ? <select value={b.id} onChange={(e) => setBid(e.target.value)} className="grow">{liste.map((x) => <option key={x.id} value={x.id}>{x.ad} · {IL[x.il]?.ad}</option>)}</select> : <b className="grow">{b.ad} <span className="kucuk mut">· {IL[b.il]?.ad}</span></b>}
        <Rozet renk={dRenk}>{dAd}</Rozet>
        <button className="btn ikinci kucuk" onClick={() => setYeni(true)} aria-label="Yeni işletme ekle"><Ikon ad="Plus" size={16} /></button>
      </div>
      {b.durum !== 'onayli' && <div className="uyari" style={{ margin: '10px 16px 0' }}>{b.durum === 'red' || b.durum === 'askida' ? <>Bu kayıt yayında değil.{b.status_note ? ' Not: ' + b.status_note : ''} Bilgileri düzeltip kaydedersen yeniden incelenir.</> : <>İşletmen incelemede. Yasal bilgilerini eksiksiz girdiğinde yönetim onaylar, sonra {IL[b.il]?.ad} ekranında görünür.</>}</div>}
      {durum && !durum.commerce && <div className="uyari" style={{ margin: '10px 16px 0' }}>Sipariş sistemi henüz açılmadı. Vitrinin hazırlanabilir, sipariş alma açılınca sana haber veririz.</div>}
      <div className="hs ciplar" style={{ paddingTop: 12 }}>{sekmeler.map(([v, l, ik]) => <button key={v} className={'cip' + (t === v ? ' on' : '')} onClick={() => setT(v)} style={{ display: 'flex', gap: 6, alignItems: 'center' }}><Ikon ad={ik} size={15} />{l}</button>)}</div>
      {t === 'ozet' && <Ozet b={b} />}
      {t === 'siparis' && <Siparisler b={b} />}
      {t === 'menu' && <Menu b={b} />}
      {t === 'kampanya' && <Kampanya b={b} />}
      {t === 'reklam' && <div className="pad" style={{ paddingTop: 14 }}><ReklamPanel b={b} /></div>}
      {t === 'vitrin' && <Vitrin b={b} />}
      {t === 'yasal' && <Yasal b={b} />}
    </div>
  );
}

function BizKur({ ilk, kapat, bitti, rol }) {
  const { s, uid, say, islemHata } = useApp();
  const [f, setF] = useState({ tur: 'sofra', kategori: 'Kebap', ad: '', il: s.il, ilce: '', adres: '', tel: '', saat: '09:00 - 22:00', delivers: true, pickup: true, min: 150, ucret: 0, lat: null, lng: null });
  const [yuk, setYuk] = useState(false);
  const d = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const kaydet = async () => {
    if (f.ad.trim().length < 2) return say('İşletme adı gerekli');
    if (!/^0?\d{10}$/.test(f.tel.replace(/\D/g, ''))) return say('Geçerli bir telefon gir');
    setYuk(true);
    try {
      if (rol !== 'business') { const { error } = await sb.from('profiles').update({ role: 'business' }).eq('id', uid); if (error) throw error; }
      const { data, error } = await sb.from('businesses').insert({ owner_id: uid, name: f.ad.trim(), tur: f.tur, category: f.kategori, il: f.il, ilce: f.ilce || null, address: f.adres.trim(), phone: f.tel.trim(), hours: f.saat, delivers: f.tur === 'sofra' && f.delivers, pickup: f.tur === 'sofra' && f.pickup, showcase_only: f.tur !== 'sofra', min_basket: +f.min || 0, delivery_fee: +f.ucret || 0, lat: f.lat, lng: f.lng }).select('id').single();
      if (error) throw error;
      say('Kaydın oluşturuldu. Şimdi yasal bilgilerini gir.');
      bitti(data.id);
    } catch (e) { say(hataMetni(e)); } finally { setYuk(false); }
  };
  return (<div>
    <Ust baslik={ilk ? 'İşletmeni ekle' : 'Yeni işletme'} alt="Vitrin açmak ücretsiz" geri={ilk ? undefined : kapat} />
    <div className="form">
      <label>Ne ekliyorsun?<select value={f.tur} onChange={(e) => setF({ ...f, tur: e.target.value, kategori: KATEGORILER[e.target.value][0] })}>{Object.entries(TUR_AD).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
      <label>Kategori<select value={f.kategori} onChange={d('kategori')}>{KATEGORILER[f.tur].map((k) => <option key={k}>{k}</option>)}</select></label>
      <label>{f.tur === 'usta' ? 'Adın ya da firma adın' : 'İşletme adı'}<input value={f.ad} maxLength={60} onChange={d('ad')} /></label>
      <label>İl<select value={f.il} onChange={d('il')}>{Object.values(IL).sort((a, b) => a.ad.localeCompare(b.ad, 'tr')).map((i) => <option key={i.kod} value={i.kod}>{i.ad}</option>)}</select></label>
      <label>İlçe{ilceler(f.il).length ? <select value={f.ilce} onChange={d('ilce')}><option value="">Seç</option>{ilceler(f.il).map((x) => <option key={x}>{x}</option>)}</select> : <input value={f.ilce} onChange={d('ilce')} />}</label>
      {f.tur !== 'usta' && <label>Açık adres<input value={f.adres} onChange={d('adres')} /></label>}
      {f.tur !== 'usta' && <KonumSec il={f.il} lat={f.lat} lng={f.lng} degisti={(p) => setF({ ...f, ...p })} />}
      <label>Telefon<input inputMode="tel" value={f.tel} onChange={d('tel')} placeholder="05xx xxx xx xx" /></label>
      <label>Çalışma saatleri<input value={f.saat} onChange={d('saat')} /></label>
      {f.tur === 'sofra' && <>
        <label className="row"><input type="checkbox" checked={f.delivers} onChange={d('delivers')} style={{ width: 'auto' }} /> Adrese teslim ediyorum</label>
        <label className="row"><input type="checkbox" checked={f.pickup} onChange={d('pickup')} style={{ width: 'auto' }} /> Gel al yapılabilir</label>
        <div className="row" style={{ gap: 10 }}><label className="grow">En az sepet (TL)<input type="number" value={f.min} onChange={d('min')} /></label><label className="grow">Teslim ücreti (TL)<input type="number" value={f.ucret} onChange={d('ucret')} /></label></div>
      </>}
      <div className="kart kart-p kucuk mut">Vitrin açmak ve sipariş almak ücretsizdir. Kaydın, yasal bilgilerin girildikten sonra yönetim tarafından incelenir ve onaylanınca seçtiğin ilin ekranında görünür.</div>
      <button className="btn tam" disabled={yuk} onClick={kaydet}>{yuk ? 'Kaydediliyor…' : 'Kaydet ve devam et'}</button>
    </div>
  </div>);
}

export const hataMetni = (e) => {
  const m = String(e?.message || e || '');
  if (/commerce|ticaret|platform/i.test(m)) return 'İşletme kaydı henüz açılmadı. Kısa süre içinde açılacak.';
  if (/row-level|policy|permission/i.test(m)) return 'Bu işlem için yetkin yok.';
  if (/uygunsuz|moderat|bad_text/i.test(m)) return 'Metinde uygun olmayan ifade var.';
  return m.length < 140 && m ? m : 'Bir sorun oluştu, tekrar dene.';
};

function Ozet({ b }) {
  const [v, setV] = useState(null);
  useEffect(() => {
    const bugun = new Date(); bugun.setHours(0, 0, 0, 0);
    Promise.all([
      sb.from('orders').select('total,status', { count: 'exact' }).eq('business_id', b.id).gte('created_at', bugun.toISOString()),
      sb.from('follows').select('follower_id', { count: 'exact', head: true }).eq('followee_id', b.owner_id),
      sb.from('products').select('id', { count: 'exact', head: true }).eq('business_id', b.id),
      sb.from('kampanyalar').select('id', { count: 'exact', head: true }).eq('business_id', b.id).eq('aktif', true)
    ]).then(([o, f, p, k]) => setV({ sip: o.count || 0, ciro: (o.data || []).filter((x) => x.status !== 'iptal').reduce((a, x) => a + Number(x.total), 0), takip: f.count || 0, urun: p.count || 0, kamp: k.count || 0 }));
  }, [b.id, b.owner_id]);
  if (!v) return <p className="pad mut">Yükleniyor…</p>;
  return (<>
    <div className="kpi">
      <div><small>Bugün sipariş</small><b>{v.sip}</b></div>
      <div><small>Bugün ciro</small><b>{para(v.ciro)}</b><em>komisyon yok</em></div>
      <div><small>Takipçi</small><b>{v.takip}</b></div>
      <div><small>{b.tur === 'sofra' ? 'Menüde ürün' : 'Hizmet'}</small><b>{v.urun}</b></div>
    </div>
    <div className="liste" style={{ marginTop: 12 }}>
      {!v.urun && b.tur !== 'usta' && <div className="satir"><Ikon ad="BookOpen" /><div className="grow"><b>{b.tur === 'sofra' ? 'Menünü ekle' : 'Hizmetlerini ekle'}</b><div className="m">Müşteriler vitrinde fiyatları görür.</div></div></div>}
      {!b.logo_url && <div className="satir"><Ikon ad="ImagePlus" /><div className="grow"><b>Vitrin fotoğrafı ekle</b><div className="m">Fotoğraflı vitrinler daha çok ilgi görür.</div></div></div>}
      {!v.kamp && b.tur !== 'usta' && <div className="satir"><Ikon ad="TicketPercent" /><div className="grow"><b>Ücretsiz kampanya aç</b><div className="m">QR kupon ya da damga kartı.</div></div></div>}
    </div>
  </>);
}

function Siparisler({ b }) {
  const { islem } = useApp();
  const [l, setL] = useState(null);
  const yukle = () => sb.from('orders').select('*').eq('business_id', b.id).order('created_at', { ascending: false }).limit(60).then(({ data }) => setL(data || []));
  useEffect(() => { yukle(); const t = setInterval(yukle, 15000); return () => clearInterval(t); }, [b.id]); // eslint-disable-line
  if (!l) return <p className="pad mut">Yükleniyor…</p>;
  const ac = l.filter((x) => !['tamam', 'iptal'].includes(x.status)); const kapali = l.filter((x) => ['tamam', 'iptal'].includes(x.status));
  const kart = (o) => { const x = siparisCevir(o); const d = o.status === 'iptal' ? -1 : x.durum; return (
    <div key={o.id} className="kart kart-p col">
      <div className="row"><b className="grow">#{o.order_no}</b><Rozet renk={d === 3 ? 'var(--ok)' : d < 0 ? 'var(--bad)' : 'var(--acc)'}>{d < 0 ? 'İptal' : DURUMLAR[d][0]}</Rozet></div>
      <div className="kucuk">{x.kalem.map((k) => `${k.adet}× ${k.ad}`).join(', ')}</div>
      <div className="kucuk mut">{o.mode === 'gelal' ? 'Gel al' : o.address} · {o.contact_phone && <a href={'tel:' + o.contact_phone} style={{ color: 'var(--acc)' }}>{o.contact_phone}</a>} · kapıda {o.pay === 'nakit' ? 'nakit' : 'kart'}{o.note && ' · Not: ' + o.note}</div>
      <div className="row"><b className="grow">{para(o.total)}</b>
        {d >= 0 && d < 3 && <button className="btn kucuk" onClick={async () => { await islem.siparisDurum(o, DURUM_SIRA[d + 1]); yukle(); }}>{DURUMLAR[d + 1][0]}</button>}
        {d === 0 && <button className="btn ikinci kucuk" onClick={async () => { await islem.siparisDurum(o, 'iptal'); yukle(); }}>Reddet</button>}
      </div>
    </div>); };
  return (<div className="liste">
    {!l.length && <Bos ikon="ClipboardList" baslik="Henüz sipariş yok" metin="Yeni siparişler burada görünür. Sayfa kendini 15 saniyede bir yeniler." />}
    {ac.map(kart)}
    {kapali.length > 0 && <div className="bolge-b">Geçmiş</div>}
    {kapali.slice(0, 20).map(kart)}
  </div>);
}

function Menu({ b }) {
  const { say } = useApp();
  const [l, setL] = useState(null); const [f, setF] = useState(null);
  const yukle = () => sb.from('products').select('*').eq('business_id', b.id).order('section').order('sort').then(({ data }) => setL(data || []));
  useEffect(() => { yukle(); }, [b.id]); // eslint-disable-line
  const kaydet = async () => {
    if (!f.name?.trim()) return say('Ad gerekli');
    const satir = { business_id: b.id, name: f.name.trim(), section: f.section?.trim() || (b.tur === 'sofra' ? 'Menü' : 'Hizmetler'), description: f.description || null, price: +f.price || 0, active: f.active !== false };
    const r = f.id ? await sb.from('products').update(satir).eq('id', f.id) : await sb.from('products').insert(satir);
    if (r.error) return say(hataMetni(r.error));
    say('Kaydedildi'); setF(null); yukle();
  };
  const sil = async (p) => { const r = await sb.from('products').delete().eq('id', p.id); if (r.error) return say(hataMetni(r.error)); yukle(); };
  const ac = async (p) => { await sb.from('products').update({ active: !p.active }).eq('id', p.id); yukle(); };
  if (!l) return <p className="pad mut">Yükleniyor…</p>;
  if (f) return (<div className="form">
    <label>Ad<input value={f.name || ''} maxLength={60} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
    <label>Bölüm<input value={f.section || ''} placeholder={b.tur === 'sofra' ? 'Ör. Kebaplar' : 'Ör. Saç'} onChange={(e) => setF({ ...f, section: e.target.value })} /></label>
    <label>Açıklama<input value={f.description || ''} maxLength={140} onChange={(e) => setF({ ...f, description: e.target.value })} /></label>
    <label>Fiyat (TL)<input type="number" value={f.price ?? ''} onChange={(e) => setF({ ...f, price: e.target.value })} /></label>
    <div className="row" style={{ gap: 10 }}><button className="btn ikinci grow" onClick={() => setF(null)}>Vazgeç</button><button className="btn grow" onClick={kaydet}>Kaydet</button></div>
  </div>);
  return (<div className="pad">
    {!l.length && <Bos ikon="BookOpen" baslik="Liste boş" metin="İlk ürününü ya da hizmetini ekle." />}
    {l.map((m) => (
      <div key={m.id} className="urun"><div className="grow" onClick={() => setF(m)}><b>{m.name}</b><div className="kucuk mut">{m.section} · {para(m.price)}</div></div>
        <span className="kucuk mut">{m.active ? 'Satışta' : 'Kapalı'}</span>
        <button className={'anahtar' + (m.active ? ' on' : '')} aria-label="Satış durumu" onClick={() => ac(m)} />
        <button className="ikon-b" aria-label="Sil" onClick={() => sil(m)}><Ikon ad="Trash2" size={16} /></button></div>))}
    <button className="btn ikinci tam" style={{ marginTop: 14 }} onClick={() => setF({})}><Ikon ad="Plus" size={16} />Ekle</button>
  </div>);
}

function Kampanya({ b }) {
  const { islem, say } = useApp();
  const [l, setL] = useState([]); const [tara, setTara] = useState(false);
  const ay = new Date(); ay.setMonth(ay.getMonth() + 1);
  const [f, setF] = useState({ tip: 'kupon', oran: 20, damga: 8, baslik: '', son: yerel(ay) });
  const yukle = () => sb.from('kampanyalar').select('*').eq('business_id', b.id).order('created_at', { ascending: false }).then(({ data }) => setL(data || []));
  useEffect(() => { yukle(); }, [b.id]); // eslint-disable-line
  const yayinla = async () => {
    if (b.durum !== 'onayli') return say('Kampanya için işletmenin onaylanması gerekiyor');
    const baslik = f.baslik.trim() || (f.tip === 'kupon' ? `%${f.oran} indirim` : `${f.damga}. ürün bizden`);
    if (await islem.kampanyaOlustur({ ...f, baslik, bid: b.id })) { setF({ ...f, baslik: '' }); yukle(); }
  };
  const kapat = async (k) => { await sb.from('kampanyalar').update({ aktif: !k.aktif }).eq('id', k.id); yukle(); };
  return (<div>
    <div className="pad" style={{ paddingTop: 12 }}><button className="btn tam" onClick={() => setTara(true)}><Ikon ad="ScanLine" size={18} />Müşterinin kodunu okut</button></div>
    {tara && <Tarayici kapat={() => setTara(false)} />}
    <div className="form">
      <div className="sekmeli" style={{ margin: 0 }}>{[['kupon', 'QR kupon'], ['damga', 'Damga kartı']].map(([v, t]) => <button key={v} className={f.tip === v ? 'on' : ''} onClick={() => setF({ ...f, tip: v })}>{t}</button>)}</div>
      {f.tip === 'kupon' ? <label>İndirim oranı: %{f.oran}<input type="range" min="5" max="70" step="5" value={f.oran} onChange={(e) => setF({ ...f, oran: +e.target.value })} style={{ padding: 0 }} /></label>
        : <label>Kaç damgada bir bedava: {f.damga}<input type="range" min="4" max="12" value={f.damga} onChange={(e) => setF({ ...f, damga: +e.target.value })} style={{ padding: 0 }} /></label>}
      <label>Başlık<input value={f.baslik} maxLength={50} onChange={(e) => setF({ ...f, baslik: e.target.value })} placeholder={f.tip === 'kupon' ? `%${f.oran} indirim` : `${f.damga}. kahve bizden`} /></label>
      <label>Son gün<input type="date" value={f.son} onChange={(e) => setF({ ...f, son: e.target.value })} /></label>
      <div className="kart kart-p kucuk mut">Kampanya açmak ücretsizdir. Müşteri uygulamada 30 saniyede bir değişen kodunu gösterir, sen yukarıdaki düğmeyle okutursun. Her kupon bir kez kullanılır.</div>
      <button className="btn tam" onClick={yayinla}>Yayınla</button>
    </div>
    {l.length > 0 && <><div className="bolge-b">Kampanyalarım</div><div className="liste">{l.map((k) => (
      <div key={k.id} className="satir"><Ikon ad={k.tip === 'kupon' ? 'TicketPercent' : 'Stamp'} /><div className="grow"><b>{k.baslik}</b><div className="m">Son gün {k.son}</div></div><button className={'anahtar' + (k.aktif ? ' on' : '')} aria-label="Kampanya açık" onClick={() => kapat(k)} /></div>))}</div></>}
  </div>);
}

function Tarayici({ kapat }) {
  const { islem } = useApp();
  const v = useRef(null); const [kod, setKod] = useState(''); const [sonuc, setSonuc] = useState(null); const [kameraYok, setKameraYok] = useState(false);
  const okut = async (k) => { const r = await islem.qrOkut(k); if (r) setSonuc(r); };
  useEffect(() => {
    let akis, dur = false;
    (async () => {
      try {
        if (!('BarcodeDetector' in window)) throw new Error('yok');
        akis = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        v.current.srcObject = akis; await v.current.play();
        const det = new window.BarcodeDetector({ formats: ['qr_code'] });
        const dongu = async () => { if (dur) return; try { const r = await det.detect(v.current); if (r[0]) { dur = true; akis.getTracks().forEach((t) => t.stop()); return okut(r[0].rawValue); } } catch {} setTimeout(dongu, 350); };
        dongu();
      } catch { setKameraYok(true); }
    })();
    return () => { dur = true; akis?.getTracks().forEach((t) => t.stop()); };
  }, []); // eslint-disable-line
  return (<div className="kart kart-p col" style={{ margin: '12px 16px 0' }}>
    {sonuc ? (<>
      <b style={{ color: 'var(--ok)' }}><Ikon ad="Check" size={18} /> {sonuc.mesaj || (sonuc.tip === 'kupon' ? 'Kupon geçerli' : 'Damga eklendi')}</b>
      {sonuc.baslik && <div>{sonuc.baslik}</div>}
      {sonuc.damga != null && <div className="kucuk mut">Damga: {sonuc.damga}{sonuc.hedef ? ' / ' + sonuc.hedef : ''}{sonuc.bedava ? ' · Bu alışveriş bedava' : ''}</div>}
      <button className="btn ikinci tam" onClick={kapat}>Tamam</button>
    </>) : (<>
      {!kameraYok ? <video ref={v} playsInline muted style={{ width: '100%', borderRadius: 14, background: '#000', aspectRatio: '1' }} /> : <p className="kucuk mut">Bu cihazda kamera ile okutma açılamadı. Müşterinin ekranındaki kodun altındaki yazıyı gir.</p>}
      <div className="row" style={{ gap: 8 }}><input className="grow" value={kod} onChange={(e) => setKod(e.target.value)} placeholder="Kodu elle gir" /><button className="btn kucuk" onClick={() => kod.trim() && okut(kod)}>Onayla</button></div>
      <button className="btn ikinci tam" onClick={kapat}>Kapat</button>
    </>)}
  </div>);
}

function Vitrin({ b }) {
  const { uid, say, profilYukle } = useApp();
  const [f, setF] = useState({ name: b.name, tagline: b.tagline || '', about: b.about || '', phone: b.phone || '', address: b.address || '', hours: b.hours || '', ilce: b.ilce || '', delivers: !!b.delivers, pickup: !!b.pickup, min_basket: b.min_basket || 0, delivery_fee: b.delivery_fee || 0, lat: b.lat ?? null, lng: b.lng ?? null });
  const [foto, setFoto] = useState(null); const [yuk, setYuk] = useState(false);
  const d = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const kaydet = async () => {
    setYuk(true);
    try {
      const logo = foto ? await fotoYukle(foto, uid) : b.logo_url;
      const { error } = await sb.from('businesses').update({ ...f, name: f.name.trim(), min_basket: +f.min_basket || 0, delivery_fee: +f.delivery_fee || 0, logo_url: logo }).eq('id', b.id);
      if (error) throw error; say('Kaydedildi'); setFoto(null); profilYukle();
    } catch (e) { say(hataMetni(e)); } finally { setYuk(false); }
  };
  return (<div className="form">
    <label className="foto-sec" style={{ aspectRatio: '16/8' }}>{foto || b.logo_url ? <img src={foto || b.logo_url} alt="" /> : <span className="col" style={{ alignItems: 'center' }}><Ikon ad="ImagePlus" size={28} />Vitrin fotoğrafı</span>}<input type="file" accept="image/*" onChange={async (e) => e.target.files[0] && setFoto(await fotoKucult(e.target.files[0], 1280))} /></label>
    <label>Ad<input value={f.name} onChange={d('name')} /></label>
    <label>Kısa tanıtım<input value={f.tagline} maxLength={80} onChange={d('tagline')} /></label>
    <label>Hakkında<textarea rows={3} value={f.about} onChange={d('about')} /></label>
    <label>Telefon<input value={f.phone} onChange={d('phone')} /></label>
    <label>Adres<input value={f.address} onChange={d('address')} /></label>
    {b.tur !== 'usta' && <KonumSec il={b.il} lat={f.lat} lng={f.lng} degisti={(p) => setF({ ...f, ...p })} />}
    <label>Çalışma saatleri<input value={f.hours} onChange={d('hours')} /></label>
    {b.tur === 'sofra' && <>
      <label className="row"><input type="checkbox" checked={f.delivers} onChange={d('delivers')} style={{ width: 'auto' }} /> Adrese teslim</label>
      <label className="row"><input type="checkbox" checked={f.pickup} onChange={d('pickup')} style={{ width: 'auto' }} /> Gel al</label>
      <div className="row" style={{ gap: 10 }}><label className="grow">En az sepet<input type="number" value={f.min_basket} onChange={d('min_basket')} /></label><label className="grow">Teslim ücreti<input type="number" value={f.delivery_fee} onChange={d('delivery_fee')} /></label></div>
    </>}
    <div className="kart kart-p kucuk mut">Vitrin açmak ve sipariş almak ücretsizdir. Uygulamada ücretli olan yalnızca reklam panoları ve öne çıkarmadır.</div>
    <button className="btn tam" disabled={yuk} onClick={kaydet}>{yuk ? 'Kaydediliyor…' : 'Kaydet'}</button>
  </div>);
}

function Yasal({ b }) {
  const { say, platform, profilYukle } = useApp();
  const [f, setF] = useState(null); const [yuk, setYuk] = useState(false);
  useEffect(() => { sb.from('business_legal').select('*').eq('business_id', b.id).maybeSingle().then(({ data }) => setF(data || { kind: 'esnaf', legal_name: '', tax_no: '', tax_office: '', mersis: '', address: b.address || '', email: '', phone: b.phone || '', kep: '' })); }, [b.id]); // eslint-disable-line
  if (!f) return <p className="pad mut">Yükleniyor…</p>;
  const d = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const kaydet = async () => {
    const vn = f.tax_no.replace(/\D/g, '');
    if (f.legal_name.trim().length < 3) return say('Ticari unvan ya da ad soyad gerekli');
    if (!(vn.length === 10 || vn.length === 11)) return say('Vergi no 10, TC kimlikli esnafta 11 hane olmalı');
    if (!f.tax_office.trim() || !f.address.trim() || !/\S+@\S+\.\S+/.test(f.email) || f.phone.replace(/\D/g, '').length < 10) return say('Tüm zorunlu alanları doldur');
    setYuk(true);
    const { error } = await sb.from('business_legal').upsert({ business_id: b.id, kind: f.kind, legal_name: f.legal_name.trim(), tax_no: vn, tax_office: f.tax_office.trim(), mersis: f.mersis || null, address: f.address.trim(), email: f.email.trim(), phone: f.phone.trim(), kep: f.kep || null, agreement_version: platform?.terms_version || '2026-12', agreement_at: new Date().toISOString(), updated_at: new Date().toISOString() });
    setYuk(false);
    if (error) return say(hataMetni(error));
    say('Bilgiler kaydedildi. Yönetim incelemesinden sonra yayına alınır.'); profilYukle();
  };
  return (<div className="form">
    <div className="kart kart-p kucuk mut">Bu bilgiler yalnızca sipariş veren müşteriye satıcı bilgisi olarak ve yönetime gösterilir. Mesafeli satış kuralları gereği zorunludur.</div>
    <div className="sekmeli" style={{ margin: 0 }}>{[['esnaf', 'Şahıs / esnaf'], ['sirket', 'Şirket']].map(([v, t]) => <button key={v} className={f.kind === v ? 'on' : ''} onClick={() => setF({ ...f, kind: v })}>{t}</button>)}</div>
    <label>{f.kind === 'sirket' ? 'Ticari unvan' : 'Ad soyad'}<input value={f.legal_name} onChange={d('legal_name')} /></label>
    <label>{f.kind === 'sirket' ? 'Vergi no' : 'Vergi no ya da TC kimlik no'}<input inputMode="numeric" value={f.tax_no} onChange={d('tax_no')} /></label>
    <label>Vergi dairesi<input value={f.tax_office} onChange={d('tax_office')} /></label>
    {f.kind === 'sirket' && <label>MERSİS no (varsa)<input value={f.mersis || ''} onChange={d('mersis')} /></label>}
    <label>Yasal adres<input value={f.address} onChange={d('address')} /></label>
    <label>E-posta<input type="email" value={f.email} onChange={d('email')} /></label>
    <label>Telefon<input value={f.phone} onChange={d('phone')} /></label>
    <label>KEP adresi (varsa)<input value={f.kep || ''} onChange={d('kep')} /></label>
    <p className="kucuk mut">Kaydederek <a href="#yasal-aracilik" style={{ color: 'var(--acc)' }}>İşletme aracılık sözleşmesi</a>'ni kabul etmiş olursun. Bilgiler değişirse kayıt yeniden incelenir.</p>
    <button className="btn tam" disabled={yuk} onClick={kaydet}>{yuk ? 'Kaydediliyor…' : 'Kaydet'}</button>
  </div>);
}
