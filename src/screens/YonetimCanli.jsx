// Canlı yönetim paneli: her il ayrı yönetilir. Yalnızca yöneticiler açabilir (veritabanı da yetkiyi ayrıca denetler).
import React, { useEffect, useState } from 'react';
import { sb } from '../supabase.js';
import { useApp, varsayilanModuller } from '../store.jsx';
import { Ikon, Ust, Rozet, Bos } from '../ui.jsx';
import { Pic } from '../art.jsx';
import { MODUL, MODULLER, PANO_PAKETLERI, PANO_KAPASITE, ANA_PANO } from '../data/moduller.js';
import { ILLER, IL } from '../data/iller.js';
import { para, tarihYaz } from '../data/ornek.js';
import { DurumRozet, yerel } from './Panel.jsx';
import { hataMetni } from './PanelCanli.jsx';

const useYukle = (f, dep) => { const [v, setV] = useState(null); const yukle = () => f().then(setV); useEffect(() => { setV(null); yukle(); }, dep); return [v, yukle]; }; // eslint-disable-line
const q = (p) => p.then((r) => { if (r.error) console.warn(r.error.message); return r.data || []; });

export function YonetimCanli() {
  const { s, yonetici } = useApp();
  const [il, setIl] = useState(s.il);
  const [t, setT] = useState('genel');
  if (!yonetici) return (<div><Ust baslik="Yönetim" /><Bos ikon="Lock" baslik="Bu bölüm yalnızca yöneticilere açık" /></div>);
  const sek = [['genel', 'Genel', 'Map'], ['reklam', 'Reklamlar', 'Megaphone'], ['isletme', 'İşletmeler', 'Store'], ['moder', 'Şikâyetler', 'ShieldAlert'], ['icerik', 'İçerik', 'FilePlus'], ['haber', 'Haber kaynakları', 'Rss'], ['modul', 'Modüller', 'LayoutGrid'], ['fiyat', 'Fiyatlar', 'Tags'], ['gelir', 'Gelir', 'Wallet']];
  return (
    <div>
      <Ust baslik="Yönetim paneli" alt="Her il ayrı yönetilir" />
      <div className="pad" style={{ paddingTop: 10 }}>
        <select value={il} onChange={(e) => setIl(e.target.value)} aria-label="Yönetilen il">{ILLER.map((i) => <option key={i.kod} value={i.kod}>{i.kod} · {i.ad}</option>)}</select>
      </div>
      <div className="hs ciplar" style={{ paddingTop: 12 }}>{sek.map(([v, l, ik]) => <button key={v} className={'cip' + (t === v ? ' on' : '')} onClick={() => setT(v)} style={{ display: 'flex', gap: 6, alignItems: 'center' }}><Ikon ad={ik} size={15} />{l}</button>)}</div>
      {t === 'genel' && <Genel il={il} />}
      {t === 'reklam' && <Reklamlar il={il} />}
      {t === 'isletme' && <Isletmeler il={il} />}
      {t === 'moder' && <Sikayetler il={il} />}
      {t === 'icerik' && <Icerik il={il} />}
      {t === 'haber' && <Haber il={il} />}
      {t === 'modul' && <Moduller il={il} />}
      {t === 'fiyat' && <Fiyatlar il={il} />}
      {t === 'gelir' && <Gelir il={il} />}
    </div>
  );
}

function Genel({ il }) {
  const [v] = useYukle(async () => {
    const say = async (p) => (await p).count || 0;
    const bugun = yerel(new Date());
    const [k, b, bk, pano, sik] = await Promise.all([
      say(sb.from('profiles').select('id', { count: 'exact', head: true }).eq('il', il)),
      say(sb.from('businesses').select('id', { count: 'exact', head: true }).eq('il', il).eq('status', 'onayli')),
      say(sb.from('businesses').select('id', { count: 'exact', head: true }).eq('il', il).eq('status', 'bekliyor')),
      q(sb.from('panolar').select('durum,baslangic,gun,ana').eq('il', il)),
      q(sb.rpc('admin_reports_il', { p_il: il }))
    ]);
    const yayinda = pano.filter((p) => p.durum === 'yayinda' && !p.ana && p.baslangic <= bugun && bugun < yerel(new Date(new Date(p.baslangic).getTime() + p.gun * 864e5))).length;
    return { k, b, bk, yayinda, bekle: pano.filter((p) => ['odeme', 'onay'].includes(p.durum)).length, sik: sik.length };
  }, [il]);
  if (!v) return <p className="pad mut">Yükleniyor…</p>;
  return (<>
    <div className="kpi">
      <div><small>{IL[il].ad} · kullanıcı</small><b>{v.k.toLocaleString('tr-TR')}</b></div>
      <div><small>Yayında işletme</small><b>{v.b}</b><em>{v.bk} onay bekliyor</em></div>
      <div><small>Bugün yayında pano</small><b>{v.yayinda}</b><em>{v.bekle} talep bekliyor</em></div>
      <div><small>Açık şikâyet</small><b>{v.sik}</b><em>3'te otomatik gizleme</em></div>
    </div>
    <p className="kucuk mut pad" style={{ paddingTop: 10 }}>Rakamlar canlı veritabanından okunur.</p>
  </>);
}

function Reklamlar({ il }) {
  const { islem } = useApp();
  const [l, yukle] = useYukle(async () => {
    const p = await q(sb.from('panolar').select('*').eq('il', il).order('created_at', { ascending: false }).limit(100));
    const ids = [...new Set(p.map((x) => x.business_id))];
    const [b, y] = ids.length ? await Promise.all([q(sb.from('businesses').select('id,name,phone,owner_id').in('id', ids)), q(sb.from('business_legal').select('business_id,email,phone,legal_name').in('business_id', ids))]) : [[], []];
    return p.map((x) => ({ ...x, b: b.find((z) => z.id === x.business_id), y: y.find((z) => z.business_id === x.business_id) }));
  }, [il]);
  const karar = async (p, d) => { await islem.panoKarar(p, d, il); yukle(); };
  if (!l) return <p className="pad mut">Yükleniyor…</p>;
  return (<>
    <p className="pad kucuk mut" style={{ paddingBottom: 10 }}>Talep gelince işletmeyle iletişime geçip ödemeyi al. Ödeme alınınca "Ödendi, yayına al" ile yayına sok. Yayın tarihinde reklam kendiliğinden görünür, süre bitince kalkar.</p>
    {l.length ? <div className="liste">{l.map((p) => (
      <div key={p.id} className="kart kart-p col">
        <div className="row"><div className="satir-g" style={{ width: 56, height: 56 }}><Pic src={p.image_url} art="dukkan" /></div><div className="grow"><b>{p.baslik}</b><div className="kucuk mut">{p.b?.name} · {p.ana ? 'Ana ekran panosu' : 'Reklam panosu'}</div><div className="kucuk mut">{tarihYaz(p.baslangic)} · {p.gun} gün · {para(p.tutar)}</div></div><DurumRozet d={p.durum} /></div>
        {p.y && <div className="kucuk mut">{p.y.legal_name} · {p.y.phone} · {p.y.email}</div>}
        {['odeme', 'onay'].includes(p.durum) && <div className="row" style={{ gap: 8 }}><button className="btn yesil kucuk grow" onClick={() => karar(p, 'yayinda')}>Ödendi, yayına al</button><button className="btn ikinci kucuk grow" onClick={() => karar(p, 'red')}>Reddet</button></div>}
        {p.durum === 'yayinda' && <button className="btn ikinci kucuk" onClick={() => karar(p, 'iptal')}>Yayından kaldır</button>}
      </div>))}</div> : <Bos ikon="Megaphone" baslik="Bu ilde reklam talebi yok" />}
  </>);
}

function Isletmeler({ il }) {
  const { say } = useApp();
  const [l, yukle] = useYukle(async () => {
    const b = await q(sb.from('businesses').select('*').eq('il', il).order('created_at', { ascending: false }).limit(200));
    const y = b.length ? await q(sb.from('business_legal').select('*').in('business_id', b.map((x) => x.id))) : [];
    return b.map((x) => ({ ...x, y: y.find((z) => z.business_id === x.id) }));
  }, [il]);
  const [filtre, setFiltre] = useState('bekliyor');
  const durumYap = async (b, d) => { const not_ = d === 'red' ? prompt('Reddetme nedeni (işletme görecek)') || '' : ''; const { error } = await sb.rpc('admin_set_business', { p_id: b.id, p_status: d, p_note: not_ }); say(error ? hataMetni(error) : 'Güncellendi'); yukle(); };
  const one = async (b, gun) => { const { error } = await sb.rpc('admin_one_cikar', { p_id: b.id, p_gun: gun }); say(error ? hataMetni(error) : gun ? `${gun} gün öne çıkarıldı` : 'Öne çıkarma kaldırıldı'); yukle(); };
  if (!l) return <p className="pad mut">Yükleniyor…</p>;
  const g = l.filter((b) => filtre === 'hepsi' || b.status === filtre);
  return (<>
    <div className="hs ciplar">{[['bekliyor', 'Onay bekleyen'], ['onayli', 'Yayında'], ['red', 'Reddedilen'], ['hepsi', 'Hepsi']].map(([v, t]) => <button key={v} className={'cip' + (filtre === v ? ' on' : '')} onClick={() => setFiltre(v)}>{t} ({v === 'hepsi' ? l.length : l.filter((b) => b.status === v).length})</button>)}</div>
    {g.length ? <div className="liste">{g.map((b) => (
      <div key={b.id} className="kart kart-p col">
        <div className="row"><b className="grow">{b.name}</b><span className="kucuk mut">{MODUL[b.tur]?.ad || b.tur} · {b.category}</span></div>
        <div className="kucuk mut">{b.ilce ? b.ilce + ' · ' : ''}{b.address} · {b.phone}</div>
        {b.y ? <div className="kucuk">{b.y.kind === 'sirket' ? 'Şirket' : 'Şahıs'}: {b.y.legal_name} · VKN/TC {b.y.tax_no} · {b.y.tax_office} VD · {b.y.email}</div> : <div className="kucuk" style={{ color: 'var(--bad)' }}>Yasal bilgiler girilmemiş, onaylanamaz.</div>}
        {b.one_until && new Date(b.one_until) > new Date() && <div className="kucuk" style={{ color: '#5ec2ff' }}>Öne çıkan · {tarihYaz(b.one_until)} tarihine kadar</div>}
        <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
          {b.status !== 'onayli' && <button className="btn yesil kucuk" disabled={!b.y} onClick={() => durumYap(b, 'onayli')}>Onayla</button>}
          {b.status !== 'red' && <button className="btn ikinci kucuk" onClick={() => durumYap(b, 'red')}>Reddet</button>}
          {b.status === 'onayli' && <><button className="btn ikinci kucuk" onClick={() => one(b, 7)}>7 gün öne çıkar</button><button className="btn ikinci kucuk" onClick={() => one(b, 30)}>30 gün</button>{b.one_until && <button className="btn ikinci kucuk" onClick={() => one(b, 0)}>Kaldır</button>}</>}
        </div>
      </div>))}</div> : <Bos ikon="Store" baslik="Bu listede işletme yok" />}
  </>);
}

function Sikayetler({ il }) {
  const { say } = useApp();
  const [l, yukle] = useYukle(() => q(sb.rpc('admin_reports_il', { p_il: il })), [il]);
  const coz = async (x, kaldir, askiya) => { const { error } = await sb.rpc('admin_resolve', { p_report: x.id, p_remove: kaldir, p_suspend: askiya, p_note: '' }); say(error ? hataMetni(error) : 'Karar kaydedildi'); yukle(); };
  if (!l) return <p className="pad mut">Yükleniyor…</p>;
  return (<>
    <p className="pad kucuk mut" style={{ paddingBottom: 10 }}>Üç ayrı şikâyet alan içerik incelenene kadar kendiliğinden gizlenir. Çocuk güvenliği ve tehdit şikâyetleri en üstte gelir.</p>
    {l.length ? <div className="liste">{l.map((x) => (
      <div key={x.id} className="kart kart-p col">
        <div className="row"><Rozet renk="var(--bad)">{x.reason}</Rozet><span className="kucuk mut grow">{x.target_type} · {x.sahip || 'bilinmiyor'}</span><span className="kucuk mut">{x.adet} şikâyet</span></div>
        <div>{x.ozet}</div>{x.detail && <div className="kucuk mut">{x.detail}</div>}
        <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
          <button className="btn ikinci kucuk" onClick={() => coz(x, true, false)}>İçeriği kaldır</button>
          <button className="btn ikinci kucuk" onClick={() => coz(x, true, true)}>Kaldır ve hesabı askıya al</button>
          <button className="btn ikinci kucuk" onClick={() => coz(x, false, false)}>Şikâyeti reddet</button>
        </div>
      </div>))}</div> : <Bos ikon="ShieldCheck" baslik="Kuyruk boş" />}
  </>);
}

const ICERIK = {
  kurum: { ad: 'Resmi kurum', tablo: 'kurumlar', alan: [['grup', 'Grup (Belediye, Valilik, Orman...)'], ['ad', 'Kurum / müdürlük adı'], ['telefon', 'Telefon'], ['adres', 'Adres'], ['web', 'Web adresi'], ['kaynak_url', 'Bilginin alındığı resmi sayfa']], liste: 'ad' },
  eczane: { ad: 'Nöbetçi eczane', tablo: 'nobetci_eczaneler', alan: [['tarih', 'Tarih', 'date'], ['ilce', 'İlçe'], ['ad', 'Eczane adı'], ['adres', 'Adres'], ['telefon', 'Telefon'], ['kaynak_url', 'Kaynak (eczacı odası sayfası)']], liste: 'ad' },
  etkinlik: { ad: 'Etkinlik', tablo: 'etkinlikler', alan: [['tur', 'Tür (Konser, Tiyatro, Festival...)'], ['baslik', 'Başlık'], ['yer', 'Yer'], ['tarih', 'Tarih ve saat', 'datetime-local'], ['fiyat', 'Fiyat (TL, ücretsizse 0)', 'number'], ['aciklama', 'Açıklama'], ['kaynak_url', 'Bilet / kaynak bağlantısı']], liste: 'baslik' },
  anket: { ad: 'Anket', tablo: 'anketler', alan: [['soru', 'Soru'], ['secenekler', 'Seçenekler (virgülle ayır)']], liste: 'soru' },
  hat: { ad: 'Ulaşım hattı', tablo: 'hatlar', alan: [['no', 'Hat no'], ['ad', 'Güzergâh'], ['duraklar', 'Duraklar (virgülle)'], ['seferler', 'Sefer saatleri (virgülle)'], ['kaynak_url', 'Kaynak (belediye sayfası)']], liste: 'ad' },
  gezi: { ad: 'Gezilecek yer', tablo: 'gezi', alan: [['ad', 'Yer adı'], ['aciklama', 'Kısa açıklama'], ['kaynak_url', 'Kaynak']], liste: 'ad' },
  kan: { ad: 'Kan bağışı yetkilisi', alan: [['email', 'Yetkilinin Çevrem hesabındaki e-posta'], ['kurum', 'Kurum (hastane / Kızılay)']] }
};

function Icerik({ il }) {
  const { say } = useApp();
  const [tur, setTur] = useState('kurum'); const [f, setF] = useState({}); const d = ICERIK[tur];
  const [l, yukle] = useYukle(() => (d.tablo ? q(sb.from(d.tablo).select('*').eq('il', il).limit(200)) : Promise.resolve([])), [il, tur]);
  const kaydet = async () => {
    if (tur === 'kan') { const { error } = await sb.rpc('admin_kan_yetkili', { p_email: f.email || '', p_kurum: f.kurum || '', p_il: il }); say(error ? hataMetni(error) : 'Yetki verildi'); if (!error) setF({}); return; }
    const satir = { il, ...f };
    if (tur === 'anket') satir.secenekler = (f.secenekler || '').split(',').map((x) => x.trim()).filter(Boolean);
    if (tur === 'hat') { satir.duraklar = (f.duraklar || '').split(',').map((x) => x.trim()).filter(Boolean); satir.seferler = (f.seferler || '').split(',').map((x) => x.trim()).filter(Boolean); }
    if (tur === 'etkinlik') { satir.tarih = f.tarih ? new Date(f.tarih).toISOString() : null; satir.fiyat = f.fiyat === '' || f.fiyat == null ? null : +f.fiyat; }
    const { error } = await sb.from(d.tablo).insert(satir);
    if (error) return say(hataMetni(error));
    say('Eklendi'); setF({}); yukle();
  };
  const sil = async (x) => { const { error } = await sb.from(d.tablo).delete().eq('id', x.id); if (error) say(hataMetni(error)); yukle(); };
  return (<>
    <div className="hs ciplar">{Object.entries(ICERIK).map(([k, v]) => <button key={k} className={'cip' + (tur === k ? ' on' : '')} onClick={() => { setTur(k); setF({}); }}>{v.ad}</button>)}</div>
    <div className="form">
      {tur === 'kurum' && <p className="kucuk mut">Yalnızca kurumun kendi resmi sitesinde yayımlanan bilgileri gir ve o sayfanın adresini kaynak olarak ekle.</p>}
      {d.alan.map(([k, t, tip]) => <label key={k}>{t}<input type={tip || 'text'} value={f[k] ?? ''} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>)}
      <button className="btn tam" onClick={kaydet}>{tur === 'kan' ? 'Yetki ver' : 'Ekle'}</button>
    </div>
    {d.tablo && l && l.length > 0 && <><div className="bolge-b">{IL[il].ad} · kayıtlı ({l.length})</div><div className="liste">{l.map((x) => <div key={x.id} className="satir"><div className="grow"><b>{x[d.liste]}</b><div className="m">{x.grup || x.tarih?.slice?.(0, 10) || x.tur || ''}{x.telefon ? ' · ' + x.telefon : ''}</div></div><button className="ib" aria-label="Sil" onClick={() => sil(x)}><Ikon ad="Trash2" size={16} /></button></div>)}</div></>}
  </>);
}

function Haber({ il }) {
  const { say } = useApp();
  const [l, yukle] = useYukle(() => q(sb.from('haber_kaynaklari').select('*').eq('il', il).order('ad')), [il]);
  const [f, setF] = useState({ ad: '', rss_url: '', resmi: false });
  const ekle = async () => {
    if (!f.ad.trim() || !/^https:\/\//.test(f.rss_url.trim())) return say('Ad ve https ile başlayan RSS adresi gerekli');
    const { error } = await sb.from('haber_kaynaklari').insert({ il, ad: f.ad.trim(), rss_url: f.rss_url.trim(), resmi: f.resmi });
    if (error) return say(hataMetni(error)); setF({ ad: '', rss_url: '', resmi: false }); yukle();
  };
  const ac = async (k) => { await sb.from('haber_kaynaklari').update({ aktif: !k.aktif }).eq('id', k.id); yukle(); };
  const sil = async (k) => { await sb.from('haber_kaynaklari').delete().eq('id', k.id); yukle(); };
  return (<>
    <p className="pad kucuk mut" style={{ paddingBottom: 10 }}>Sistem buradaki RSS akışlarını 30 dakikada bir okur. Uygulamada yalnızca başlık, kısa özet ve kaynağa bağlantı görünür; haberin tamamı ve fotoğrafları kopyalanmaz. Sitesinde RSS sunan ve kullanım şartları buna izin veren kaynakları ekle.</p>
    <div className="liste">{(l || []).map((k) => <div key={k.id} className="satir"><span className="yuv" style={{ color: '#4dd4ac' }}><Ikon ad="Rss" size={18} /></span><div className="grow"><b>{k.ad}</b><div className="m">{k.son_hata ? 'Hata: ' + k.son_hata : k.son_okuma ? 'Son okuma ' + new Date(k.son_okuma).toLocaleString('tr-TR') : 'Henüz okunmadı'}</div></div>{k.resmi && <Rozet renk="#4dd4ac">Resmi</Rozet>}<button className={'anahtar' + (k.aktif ? ' on' : '')} aria-label="Açık" onClick={() => ac(k)} /><button className="ib" aria-label="Sil" onClick={() => sil(k)}><Ikon ad="Trash2" size={16} /></button></div>)}</div>
    {l && !l.length && <Bos ikon="Rss" baslik={`${IL[il].ad} için kaynak yok`} metin="Haberler bölümü kaynak eklenince dolar." />}
    <div className="form">
      <label>Kaynak adı<input value={f.ad} onChange={(e) => setF({ ...f, ad: e.target.value })} /></label>
      <label>RSS adresi<input value={f.rss_url} placeholder="https://..." onChange={(e) => setF({ ...f, rss_url: e.target.value })} /></label>
      <label className="row"><input type="checkbox" checked={f.resmi} onChange={(e) => setF({ ...f, resmi: e.target.checked })} style={{ width: 'auto' }} /> Resmi kurum kaynağı</label>
      <button className="btn ikinci tam" onClick={ekle}><Ikon ad="Plus" size={16} />Kaynak ekle</button>
    </div>
  </>);
}

const ayarOku = (il) => sb.from('il_ayar').select('*').eq('il', il).maybeSingle().then((r) => r.data || {});

function Moduller({ il }) {
  const { islem, say } = useApp();
  const [a, yukle] = useYukle(() => ayarOku(il), [il]);
  const [l, setL] = useState(null);
  useEffect(() => { if (!a) return; const k = a.moduller; setL(k ? [...k.filter((m) => MODUL[m.id]), ...varsayilanModuller().filter((m) => !k.some((x) => x.id === m.id))] : varsayilanModuller()); }, [a]);
  if (!l) return <p className="pad mut">Yükleniyor…</p>;
  const tas = (i, d) => { const y = [...l]; const j = i + d; if (j < 0 || j >= y.length) return; [y[i], y[j]] = [y[j], y[i]]; setL(y); };
  const kaydet = async (hepsi) => { if (await islem.ilAyar(hepsi ? ILLER.map((x) => x.kod) : [il], { moduller: l })) { say(hepsi ? '81 ile uygulandı' : 'Kaydedildi'); yukle(); } };
  return (<>
    <p className="pad kucuk mut" style={{ paddingBottom: 10 }}>{l.filter((m) => m.acik).length}/{l.length} bölüm açık. İlk 14 açık bölüm ana sayfada kısayol olur.</p>
    <div className="liste">{l.map((m, i) => { const d = MODUL[m.id]; return (
      <div key={m.id} className="satir" style={{ opacity: m.acik ? 1 : 0.55 }}>
        <div className="col" style={{ gap: 2 }}><button aria-label="Yukarı" onClick={() => tas(i, -1)}><Ikon ad="ChevronUp" size={17} /></button><button aria-label="Aşağı" onClick={() => tas(i, 1)}><Ikon ad="ChevronDown" size={17} /></button></div>
        <span className="mod-k" style={{ '--c': d.renk, width: 42, height: 42, borderRadius: 14 }}><Ikon ad={d.ikon} size={19} /></span>
        <div className="grow"><input value={m.ad} onChange={(e) => setL(l.map((x) => (x.id === m.id ? { ...x, ad: e.target.value } : x)))} aria-label="Görünen ad" style={{ padding: '7px 10px', fontSize: 14 }} /></div>
        <button className={'anahtar' + (m.acik ? ' on' : '')} aria-label={m.acik ? 'Kapat' : 'Aç'} onClick={() => setL(l.map((x) => (x.id === m.id ? { ...x, acik: !x.acik } : x)))} />
      </div>); })}</div>
    <div className="pad row" style={{ paddingTop: 14, gap: 8 }}>
      <button className="btn ikinci kucuk grow" onClick={() => setL(varsayilanModuller())}>Varsayılan</button>
      <button className="btn ikinci kucuk grow" onClick={() => kaydet(true)}>81 ile uygula</button>
      <button className="btn kucuk grow" onClick={() => kaydet(false)}>Kaydet</button>
    </div>
  </>);
}

function Fiyatlar({ il }) {
  const { islem, say } = useApp();
  const [a] = useYukle(() => ayarOku(il), [il]);
  const [f, setF] = useState(null);
  useEffect(() => { if (a) setF({ p1: a.pano?.[1] ?? PANO_PAKETLERI[0].fiyat, p3: a.pano?.[3] ?? PANO_PAKETLERI[1].fiyat, p7: a.pano?.[7] ?? PANO_PAKETLERI[2].fiyat, ana: a.ana_pano ?? ANA_PANO.fiyat, kap: a.kapasite ?? PANO_KAPASITE, one: a.one_fiyat ?? '' }); }, [a]);
  if (!f) return <p className="pad mut">Yükleniyor…</p>;
  const kaydet = async (hepsi) => { if (await islem.ilAyar(hepsi ? ILLER.map((x) => x.kod) : [il], { pano: { 1: +f.p1, 3: +f.p3, 7: +f.p7 }, anaPano: +f.ana, kapasite: +f.kap, oneFiyat: f.one === '' ? null : +f.one })) say(hepsi ? '81 ile uygulandı' : IL[il].ad + ' fiyatları kaydedildi'); };
  const alan = (k, l) => <label>{l}<input inputMode="numeric" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value.replace(/\D/g, '') })} /></label>;
  return (<div className="form">
    <p className="kucuk mut">Uygulamada ücretli olan yalnızca bunlar. Fiyatlar il il ayrı belirlenebilir.</p>
    {alan('p1', 'Reklam panosu · 1 gün (₺)')}{alan('p3', 'Reklam panosu · 3 gün (₺)')}{alan('p7', 'Reklam panosu · 7 gün (₺)')}
    {alan('ana', 'Ana ekran panosu · haftalık (₺)')}{alan('kap', 'Bir günde en fazla pano')}
    {alan('one', 'Öne çıkarma (₺) · boş bırakılırsa satışa kapalı')}
    <div className="row" style={{ gap: 8 }}><button className="btn ikinci grow" onClick={() => kaydet(true)}>81 ile uygula</button><button className="btn grow" onClick={() => kaydet(false)}>{IL[il].ad} için kaydet</button></div>
  </div>);
}

function Gelir({ il }) {
  const [v] = useYukle(async () => {
    const ay = new Date(); ay.setDate(1); ay.setHours(0, 0, 0, 0);
    const p = await q(sb.from('panolar').select('il,tutar,ana,durum,created_at').eq('durum', 'yayinda').gte('created_at', ay.toISOString()));
    const top = {}; p.forEach((x) => { top[x.il] = (top[x.il] || 0) + Number(x.tutar); });
    const bu = p.filter((x) => x.il === il);
    return { top, tr: p.reduce((a, x) => a + Number(x.tutar), 0), pano: bu.filter((x) => !x.ana).reduce((a, x) => a + Number(x.tutar), 0), ana: bu.filter((x) => x.ana).reduce((a, x) => a + Number(x.tutar), 0) };
  }, [il]);
  if (!v) return <p className="pad mut">Yükleniyor…</p>;
  const iller = Object.entries(v.top).sort((a, b) => b[1] - a[1]);
  return (<>
    <div className="kpi">
      <div><small>{IL[il].ad} · bu ay</small><b>{para(v.pano + v.ana)}</b><em>yayına alınan reklamlar</em></div>
      <div><small>Türkiye · bu ay</small><b>{para(v.tr)}</b><em>81 il</em></div>
    </div>
    <div className="kart kart-p col" style={{ margin: '12px 16px 0' }}>
      <div className="row kucuk"><span className="grow">Reklam panoları</span><b>{para(v.pano)}</b></div>
      <div className="row kucuk"><span className="grow">Ana ekran panosu</span><b>{para(v.ana)}</b></div>
    </div>
    {iller.length > 0 && <><div className="bolge-b">İllere göre</div><div className="kart kart-p col" style={{ margin: '0 16px' }}>{iller.slice(0, 10).map(([k, g]) => <div key={k} className="row kucuk"><span className="plaka" style={{ fontSize: 9.5 }}>{k}</span><span className="grow">{IL[k].ad}</span><b>{para(g)}</b></div>)}</div></>}
  </>);
}
