// Uygulamanın gelir kaynağı: il il satılan reklam panoları ve öne çıkarma.
//  - Büyük pano (ana ekran): o gün reklam alan işletmeler 15 saniyede bir sırayla döner.
//  - Şerit reklam (diğer ekranlar): aynı reklamlar ince bantta, yine 15 saniyede bir döner.
//  - Reklam takvimi: firma aylık takvimden boş günleri seçer (il başına günde 15 yer, günü 1000 TL, ayda en fazla 3 gün).
//  - Öne çıkarma: Sofra, Mekanlar, Firmalar, Ustalar'da her birinde en fazla 10 işletme; haftalık 1500 / aylık 5000 TL.
// Reklam yerleşimi: düğmelere yapışık değil, her zaman "Reklam" etiketli; firmaya görülme ve tıklama raporu verilir.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { sb } from '../supabase.js';
import { useApp } from '../store.jsx';
import { Ikon, Rozet, Sheet, Bos } from '../ui.jsx';
import { Pic } from '../art.jsx';
import { IL } from '../data/iller.js';
import { para } from '../data/ornek.js';
import { fotoKucult } from './Sosyal.jsx';
import { fotoYukle } from '../canli.js';
import { hataMetni } from './PanelCanli.jsx';

export const REKLAM_VARSAYILAN = { gun: 1000, kapasite: 15, aylik: 3, hafta: 1500, ay: 5000, one_kapasite: 10 };
export const ONE_BOLUM = { sofra: 'Sofra', mekan: 'Mekanlar', firma: 'Firmalar', usta: 'Ustalar' };
const SURE = 15000; // her reklam 15 saniye
const AY_AD = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const bugunTR = () => { const d = new Date(Date.now() + (new Date().getTimezoneOffset() + 180) * 60000); d.setHours(0, 0, 0, 0); return d; };
const ayBasi = (d) => new Date(d.getFullYear(), d.getMonth(), 1);
const gunAd = (s) => { const d = new Date(s + 'T12:00:00'); return `${d.getDate()} ${AY_AD[d.getMonth()]}`; };

// ---- görülme / tıklama sayacı (aynı reklam aynı cihazda dakikada en fazla bir kez sayılır)
const sayildi = {};
function say(r, tik) {
  if (!r || r.ornek || r.ev || !r.id) return;
  const k = r.id + (tik ? 't' : 'g'); if (!tik && sayildi[k] && Date.now() - sayildi[k] < 60000) return; sayildi[k] = Date.now();
  sb.rpc('reklam_say', { p_id: r.id, p_tik: !!tik }).then(() => {}, () => {});
}

// Bugün yayında olan reklamlar (canlıda ödenmiş olanlar, önizlemede örnekler)
export function useReklamlar() {
  const { veri, s } = useApp();
  return useMemo(() => {
    const l = veri.reklamlar || [];
    const yerel = (s.reklamSip || []).filter((r) => r.tablo === 'reklam' && r.il === s.il && r.durum === 'odendi' && r.gunler.includes(iso(bugunTR())));
    return [...yerel.map((r) => ({ id: r.id, bid: r.bid, ad: r.ad, baslik: r.baslik || r.ad, foto: r.foto, art: r.art })), ...l];
  }, [veri.reklamlar, s.reklamSip, s.il]);
}

function useDonen(n, sure = SURE) {
  const [i, setI] = useState(0); const [t0, setT0] = useState(Date.now());
  useEffect(() => { setI(0); setT0(Date.now()); }, [n]);
  useEffect(() => { if (n < 2) return; const t = setTimeout(() => { setI((x) => (x + 1) % n); setT0(Date.now()); }, sure); return () => clearTimeout(t); }, [i, n, sure, t0]);
  return [i % Math.max(n, 1), (j) => { setI(((j % n) + n) % n); setT0(Date.now()); }, t0];
}

// Ana ekrandaki tek büyük pano
export function BuyukPano() {
  const { git, s, demo } = useApp();
  const l = useReklamlar();
  const [i, setI, t0] = useDonen(l.length);
  const r = l[i];
  useEffect(() => { if (r) say(r); }, [r?.id, t0]); // eslint-disable-line
  if (!r) return (
    <div style={{ padding: '16px 16px 0' }}>
      <button className="afis anapano bos-pano" style={{ width: '100%', maxWidth: 'none', height: 'auto', aspectRatio: '16 / 11' }} onClick={() => git('panel', { sekme: 'reklam' })}>
        <div className="bos-pano-ic"><span className="reklam">Reklam alanı</span><b>{IL[s.il].ad} ekranının en büyük panosu</b><small>Günü {para(REKLAM_VARSAYILAN.gun)}. Takvimden boş gününü seç, işletmen burada 15 saniye sırayla dönsün.</small><span className="btn kucuk" style={{ marginTop: 12 }}>Reklam ver <Ikon ad="ArrowRight" size={15} /></span></div>
      </button>
    </div>);
  const ac = () => { say(r, true); if (r.bid) git('isletme', { id: r.bid }); };
  return (
    <div style={{ padding: '16px 16px 0' }}>
      <div className="afis anapano buyuk-pano" style={{ width: '100%', maxWidth: 'none', height: 'auto', aspectRatio: '16 / 11' }}>
        <button className="bp-tik" onClick={ac} aria-label={`${r.ad} vitrinine git`}>
          <Pic key={r.id} src={r.foto} art={r.art} className="bp-foto" />
        </button>
        {l.length > 1 && <div className="bp-ilerleme">{l.map((x, j) => <i key={x.id}><b key={j === i ? t0 : 'x'} className={j < i ? 'dolu' : j === i ? 'akan' : ''} style={j === i ? { animationDuration: SURE + 'ms' } : null} /></i>)}</div>}
        <div className="ets" style={{ top: l.length > 1 ? 20 : 12 }}><span className="reklam">Reklam</span>{(r.ornek || demo) && <span className="ornek" style={{ background: 'rgba(0,0,0,.5)', color: '#ddd' }}>Örnek</span>}</div>
        <div className="afis-m" style={{ pointerEvents: 'none' }}><small>{r.ad}</small><b style={{ fontSize: 20, lineHeight: 1.2 }}>{r.baslik}</b><span className="btn kucuk" style={{ marginTop: 8 }}>Vitrine git <Ikon ad="ArrowRight" size={15} /></span></div>
        {l.length > 1 && <><button className="bp-ok sol" aria-label="Önceki reklam" onClick={() => setI(i - 1)}><Ikon ad="ChevronLeft" size={18} /></button><button className="bp-ok sag" aria-label="Sonraki reklam" onClick={() => setI(i + 1)}><Ikon ad="ChevronRight" size={18} /></button></>}
      </div>
    </div>
  );
}

// Diğer ekranlardaki ince şerit reklam (maç sahası kenarı gibi)
export function SeritReklam({ style }) {
  const { git, s, uid, demo } = useApp();
  const l = useReklamlar();
  const [i, , t0] = useDonen(l.length);
  const r = l[i];
  useEffect(() => { if (r) say(r); }, [r?.id, t0]); // eslint-disable-line
  if (!r) return (
    <button className="serit serit-bos" style={style} onClick={() => git(uid ? 'panel' : 'giris', { sekme: 'reklam' })}>
      <span className="reklam">Reklam alanı</span><span className="grow">Bu şeritte {IL[s.il].ad} işletmen dönsün · günü {para(REKLAM_VARSAYILAN.gun)}</span><Ikon ad="ChevronRight" size={16} />
    </button>);
  return (
    <button key={r.id} className="serit" style={style} onClick={() => { say(r, true); r.bid && git('isletme', { id: r.bid }); }}>
      <span className="serit-g"><Pic src={r.logo || r.foto} art={r.art} /></span>
      <span className="grow serit-m"><b>{r.ad}</b><small>{r.baslik !== r.ad ? r.baslik : 'Vitrini gör'}</small></span>
      <span className="col" style={{ gap: 4, alignItems: 'flex-end' }}><span className="reklam">Reklam</span>{(r.ornek || demo) && <span className="ornek" style={{ fontSize: 10 }}>Örnek</span>}</span>
      {l.length > 1 && <span className="serit-bar"><b key={t0} style={{ animationDuration: SURE + 'ms' }} /></span>}
    </button>
  );
}

// ------------------------------------------------------------------ İşletme paneli: reklam ve öne çıkarma
export function ReklamPanel({ b }) {
  const [t, setT] = useState('pano');
  return (<div>
    <div className="sekmeli" style={{ margin: '0 0 16px' }}>{[['pano', 'Reklam panosu'], ['one', 'Öne çıkarma'], ['sip', 'Reklamlarım']].map(([v, l]) => <button key={v} className={t === v ? 'on' : ''} onClick={() => setT(v)}>{l}</button>)}</div>
    {t === 'pano' && <PanoTakvim b={b} bitti={() => setT('sip')} />}
    {t === 'one' && <OneTakvim b={b} bitti={() => setT('sip')} />}
    {t === 'sip' && <Siparislerim b={b} />}
  </div>);
}

function useAyar() {
  const { veri } = useApp();
  return { ...REKLAM_VARSAYILAN, ...(veri.ayar?.reklam || {}) };
}

// önizlemede doluluk: her il ve gün için sabit ama değişken görünen örnek doluluk
const ornekDolu = (il, k, kap) => { let h = 0; for (const c of il + k) h = (h * 31 + c.charCodeAt(0)) % 9973; return h % 5 === 0 ? kap : h % (kap - 2); };

function useTakvim(b, ay) {
  const { demo, s, uid } = useApp();
  const a = useAyar();
  const [gunler, setGunler] = useState(null); const [yen, setYen] = useState(0);
  useEffect(() => {
    let iptal = false; setGunler(null);
    if (demo) {
      const son = new Date(ay.getFullYear(), ay.getMonth() + 1, 0).getDate();
      const benim = (s.reklamSip || []).filter((r) => r.tablo === 'reklam' && r.bid === b.id && r.durum !== 'iptal').flatMap((r) => r.gunler);
      const yerel = (s.reklamSip || []).filter((r) => r.tablo === 'reklam' && r.il === b.il && r.durum !== 'iptal').flatMap((r) => r.gunler);
      setGunler(Array.from({ length: son }, (_, i) => { const g = iso(new Date(ay.getFullYear(), ay.getMonth(), i + 1)); return { gun: g, dolu: Math.min(a.kapasite, ornekDolu(b.il, g, a.kapasite) + yerel.filter((x) => x === g).length), kapasite: a.kapasite, benim: benim.includes(g) }; }));
      return;
    }
    sb.rpc('reklam_takvim', { p_il: b.il, p_ay: iso(ay) }).then(({ data }) => { if (!iptal) setGunler(data || []); });
    return () => { iptal = true; };
  }, [b.id, b.il, ay.getTime(), yen, demo, s.reklamSip, uid]); // eslint-disable-line
  return [gunler, () => setYen((x) => x + 1), a];
}

function AyGezgin({ ay, setAy, en = 3 }) {
  const bu = ayBasi(bugunTR());
  const fark = (ay.getFullYear() - bu.getFullYear()) * 12 + ay.getMonth() - bu.getMonth();
  return (<div className="row" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
    <button className="ib" aria-label="Önceki ay" disabled={fark <= 0} onClick={() => setAy(new Date(ay.getFullYear(), ay.getMonth() - 1, 1))}><Ikon ad="ChevronLeft" size={18} /></button>
    <b style={{ fontSize: 17 }}>{AY_AD[ay.getMonth()]} {ay.getFullYear()}</b>
    <button className="ib" aria-label="Sonraki ay" disabled={fark >= en} onClick={() => setAy(new Date(ay.getFullYear(), ay.getMonth() + 1, 1))}><Ikon ad="ChevronRight" size={18} /></button>
  </div>);
}

const ilkAy = (gun = 5) => { const b = bugunTR(); const son = new Date(b.getFullYear(), b.getMonth() + 1, 0).getDate(); return son - b.getDate() < gun ? new Date(b.getFullYear(), b.getMonth() + 1, 1) : ayBasi(b); };
function PanoTakvim({ b, bitti }) {
  const { s, demo, set, say: bildir, uid } = useApp();
  const [ay, setAy] = useState(ilkAy());
  const [gunler, yenile, a] = useTakvim(b, ay);
  const [sec, setSec] = useState([]);
  const [baslik, setBaslik] = useState(''); const [foto, setFoto] = useState(null);
  const [bekle, setBekle] = useState(false); const [odeme, setOdeme] = useState(null);
  const bugun = iso(bugunTR());
  const buAyBenim = (gunler || []).filter((g) => g.benim).length;
  const secBuAy = sec.filter((g) => g.startsWith(iso(ay).slice(0, 7)));
  const kalan = a.aylik - buAyBenim - secBuAy.length;
  const ilk = new Date(ay); const bosluk = (ilk.getDay() + 6) % 7;
  const tikla = (g) => {
    if (sec.includes(g.gun)) return setSec(sec.filter((x) => x !== g.gun));
    if (sec.length >= 3) return bildir('Tek seferde en fazla 3 gün seçebilirsin');
    if (kalan <= 0) return bildir(`Bir ayda en fazla ${a.aylik} gün reklam alabilirsin`);
    setSec([...sec, g.gun].sort());
  };
  const al = async () => {
    if (b.durum && b.durum !== 'onayli') return bildir('Reklam vermek için işletmenin onaylanması gerekiyor');
    setBekle(true);
    try {
      if (demo) {
        const id = 'R' + Date.now().toString(36).toUpperCase();
        set((o) => ({ reklamSip: [...(o.reklamSip || []), { tablo: 'reklam', id, il: b.il, bid: b.id, ad: b.ad, art: b.art, foto, baslik: baslik.trim(), gunler: sec, tutar: sec.length * a.gun, durum: 'odendi', t: Date.now() }] }));
        bildir('Önizleme: reklamın seçtiğin günlerde yayında görünecek'); setSec([]); setBaslik(''); setFoto(null); bitti(); return;
      }
      const img = foto ? await fotoYukle(foto, uid) : null;
      const { data, error } = await sb.rpc('reklam_al', { p_business: b.id, p_gunler: sec, p_baslik: baslik.trim() || null, p_image: img });
      if (error) { bildir(hataMetni(error)); yenile(); return; }
      setSec([]); setBaslik(''); setFoto(null); yenile();
      setOdeme({ tablo: 'reklam', id: data.id, tutar: data.tutar, aciklama: `${data.gunler.length} gün reklam panosu: ${data.gunler.map(gunAd).join(', ')}` });
    } finally { setBekle(false); }
  };
  return (<div>
    <div className="kart kart-p" style={{ marginBottom: 12 }}>
      <b>{IL[b.il]?.ad} reklam panosu</b>
      <div className="kucuk mut" style={{ marginTop: 4 }}>Reklamın o gün ana ekranın büyük panosunda ve diğer ekranlardaki şeritte, öteki reklamlarla 15 saniyede bir sırayla döner. Günü {para(a.gun)}, her gün {a.kapasite} yer var, bir işletme ayda en fazla {a.aylik} gün alabilir.</div>
    </div>
    <AyGezgin ay={ay} setAy={setAy} />
    <div className="takvim">
      {['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz'].map((x) => <span key={x} className="takvim-b">{x}</span>)}
      {Array.from({ length: bosluk }, (_, i) => <span key={'b' + i} />)}
      {!gunler ? <span className="kucuk mut" style={{ gridColumn: '1 / -1', padding: 20, textAlign: 'center' }}>Takvim yükleniyor…</span> : gunler.map((g) => {
        const gecmis = g.gun < bugun; const bos = g.kapasite - g.dolu; const secili = sec.includes(g.gun);
        const sinif = 'g-' + (gecmis ? 'gecmis' : g.benim ? 'benim' : secili ? 'secili' : bos <= 0 ? 'dolu' : bos <= 3 ? 'az' : 'bos');
        return (<button key={g.gun} className={'takvim-g ' + sinif} disabled={gecmis || g.benim || (bos <= 0 && !secili)} onClick={() => tikla(g)} aria-label={`${gunAd(g.gun)}: ${g.benim ? 'reklamın var' : bos <= 0 ? 'dolu' : bos + ' yer boş'}`}>
          <b>{+g.gun.slice(8)}</b><small>{gecmis ? '' : g.benim ? 'Senin' : bos <= 0 ? 'Dolu' : `${bos} yer`}</small>
        </button>);
      })}
    </div>
    <div className="row kucuk mut" style={{ gap: 12, flexWrap: 'wrap', margin: '8px 2px 16px' }}>
      <span><i className="lej l-bos" />Boş</span><span><i className="lej l-az" />Az yer</span><span><i className="lej l-dolu" />Dolu</span><span><i className="lej l-benim" />Senin</span>
    </div>
    {sec.length > 0 && <div className="form" style={{ padding: 0 }}>
      <label>Reklam yazısı (isteğe bağlı)<input value={baslik} maxLength={60} onChange={(e) => setBaslik(e.target.value)} placeholder="Ör. Hafta sonu tüm pizzalarda %20" /></label>
      <label className="foto-sec" style={{ aspectRatio: '16/11' }}>{foto ? <img src={foto} alt="" /> : <span className="col" style={{ alignItems: 'center' }}><Ikon ad="ImagePlus" size={28} />Reklam görseli<small className="mut">Eklemezsen vitrin fotoğrafın kullanılır</small></span>}<input type="file" accept="image/*" onChange={async (e) => e.target.files[0] && setFoto(await fotoKucult(e.target.files[0], 1280))} /></label>
      <div className="kart kart-p row"><div className="grow"><b>{para(sec.length * a.gun)}</b><div className="kucuk mut">{sec.map(gunAd).join(', ')}</div></div><Rozet renk="var(--ok)">{sec.length} gün</Rozet></div>
      <button className="btn tam" disabled={bekle} onClick={al}>{bekle ? 'Ayrılıyor…' : `Günleri ayır ve öde · ${para(sec.length * a.gun)}`}</button>
    </div>}
    {!sec.length && <p className="kucuk mut">Boş bir güne dokun. Bu ay {Math.max(0, a.aylik - buAyBenim)} gün daha alabilirsin.</p>}
    <Odeme sip={odeme} kapat={() => { setOdeme(null); bitti(); }} />
  </div>);
}

function OneTakvim({ b, bitti }) {
  const { demo, s, set, say: bildir, uid } = useApp();
  const a = useAyar();
  const kat = b.tur;
  const [ay, setAy] = useState(ilkAy(7));
  const [l, setL] = useState(null); const [yen, setYen] = useState(0);
  const [odeme, setOdeme] = useState(null); const [bekle, setBekle] = useState(null);
  useEffect(() => {
    let iptal = false; setL(null);
    if (demo) {
      const bas = new Date(ay); const son = new Date(ay.getFullYear(), ay.getMonth() + 1, 1);
      const pzt = new Date(bas); pzt.setDate(pzt.getDate() - ((pzt.getDay() + 6) % 7));
      const benim = (s.reklamSip || []).filter((r) => r.tablo === 'one' && r.bid === b.id && r.durum !== 'iptal');
      const ust = (x, y) => benim.some((r) => r.baslangic < y && x < r.bitis);
      const sat = [{ donem: 'ay', baslangic: iso(bas), bitis: iso(son), dolu: ornekDolu(b.il, kat + iso(bas), a.one_kapasite), kapasite: a.one_kapasite, benim: ust(iso(bas), iso(son)) }];
      for (let d = new Date(pzt); d < son; d.setDate(d.getDate() + 7)) { const e = new Date(d); e.setDate(e.getDate() + 7); sat.push({ donem: 'hafta', baslangic: iso(d), bitis: iso(e), dolu: ornekDolu(b.il, kat + iso(d), a.one_kapasite), kapasite: a.one_kapasite, benim: ust(iso(d), iso(e)) }); }
      setL(sat); return;
    }
    sb.rpc('one_takvim', { p_il: b.il, p_kategori: kat, p_ay: iso(ay) }).then(({ data }) => { if (!iptal) setL(data || []); });
    return () => { iptal = true; };
  }, [b.id, kat, ay.getTime(), yen, demo, s.reklamSip, uid]); // eslint-disable-line
  if (!ONE_BOLUM[kat]) return <Bos ikon="TrendingUp" baslik="Bu işletme türü öne çıkarılamaz" />;
  const bugun = iso(bugunTR());
  const al = async (x) => {
    if (b.durum && b.durum !== 'onayli') return bildir('Öne çıkmak için işletmenin onaylanması gerekiyor');
    setBekle(x.baslangic + x.donem);
    try {
      if (demo) {
        set((o) => ({ reklamSip: [...(o.reklamSip || []), { tablo: 'one', id: 'O' + Date.now().toString(36).toUpperCase(), il: b.il, bid: b.id, ad: b.ad, kategori: kat, donem: x.donem, baslangic: x.baslangic, bitis: x.bitis, tutar: x.donem === 'ay' ? a.ay : a.hafta, durum: 'odendi', t: Date.now() }] }));
        bildir('Önizleme: işletmen bu dönemde listenin başında görünecek'); bitti(); return;
      }
      const { data, error } = await sb.rpc('one_al', { p_business: b.id, p_donem: x.donem, p_baslangic: x.baslangic });
      if (error) { bildir(hataMetni(error)); setYen((y) => y + 1); return; }
      setYen((y) => y + 1);
      setOdeme({ tablo: 'one', id: data.id, tutar: data.tutar, aciklama: `${x.donem === 'ay' ? 'Aylık' : 'Haftalık'} öne çıkarma, ${ONE_BOLUM[kat]}: ${gunAd(data.baslangic)} - ${gunAd(iso(new Date(new Date(data.bitis + 'T12:00').getTime() - 864e5)))}` });
    } finally { setBekle(null); }
  };
  const satir = (x) => {
    const bos = x.kapasite - x.dolu; const gecti = x.baslangic < bugun; const son = iso(new Date(new Date(x.bitis + 'T12:00').getTime() - 864e5));
    return (<div key={x.donem + x.baslangic} className="satir" style={x.donem === 'ay' ? { borderColor: 'rgba(255,201,77,.45)' } : null}>
      <span className="yuv" style={{ background: 'rgba(255,201,77,.14)', color: '#ffc94d' }}><Ikon ad={x.donem === 'ay' ? 'Calendar' : 'Clock'} size={19} /></span>
      <div className="grow"><b>{x.donem === 'ay' ? `Aylık · ${AY_AD[ay.getMonth()]}` : `${gunAd(x.baslangic)} - ${gunAd(son)}`}</b>
        <div className="m">{gecti ? 'Bu dönem başladı, satışa kapalı' : x.benim ? 'Bu dönemde öne çıkıyorsun' : bos <= 0 ? 'Yer kalmadı' : `${bos} yer var · ${para(x.donem === 'ay' ? a.ay : a.hafta)}`}</div></div>
      {!gecti && !x.benim && bos > 0 && <button className="btn kucuk" disabled={!!bekle} onClick={() => al(x)}>{bekle === x.baslangic + x.donem ? '…' : 'Al'}</button>}
      {x.benim && <Rozet renk="#ffc94d">Senin</Rozet>}
    </div>);
  };
  return (<div>
    <div className="kart kart-p" style={{ marginBottom: 12, borderColor: 'rgba(255,201,77,.45)' }}>
      <b>{ONE_BOLUM[kat]} bölümünde öne çık</b>
      <div className="kucuk mut" style={{ marginTop: 4 }}>Öne çıkan işletmeler {ONE_BOLUM[kat]} listesinin en başında altın şeritle görünür, haritada da hemen öne çıkar. Bir dönemde en fazla {a.one_kapasite} işletme olabilir. Haftalık {para(a.hafta)}, aylık {para(a.ay)}.</div>
    </div>
    <AyGezgin ay={ay} setAy={setAy} />
    {!l ? <p className="kucuk mut">Yükleniyor…</p> : <div className="liste" style={{ padding: 0 }}>
      {l.filter((x) => x.donem === 'ay').map(satir)}
      <div className="bolge-b" style={{ padding: '8px 2px' }}>Haftalar</div>
      {l.filter((x) => x.donem === 'hafta' && x.bitis > bugun).sort((x, y) => (x.baslangic < y.baslangic ? -1 : 1)).map(satir)}
    </div>}
    <Odeme sip={odeme} kapat={() => { setOdeme(null); bitti(); }} />
  </div>);
}

function Siparislerim({ b }) {
  const { demo, s, set, say: bildir } = useApp();
  const [l, setL] = useState(null); const [sayac, setSayac] = useState({}); const [odeme, setOdeme] = useState(null); const [yen, setYen] = useState(0);
  useEffect(() => {
    if (demo) { setL((s.reklamSip || []).filter((r) => r.bid === b.id).sort((x, y) => y.t - x.t)); return; }
    Promise.all([
      sb.from('reklamlar').select('*').eq('business_id', b.id).order('created_at', { ascending: false }).limit(50),
      sb.from('one_cikarmalar').select('*').eq('business_id', b.id).order('created_at', { ascending: false }).limit(50)
    ]).then(async ([r, o]) => {
      const rl = (r.data || []).map((x) => ({ ...x, tablo: 'reklam' })); const ol = (o.data || []).map((x) => ({ ...x, tablo: 'one' }));
      setL([...rl, ...ol].sort((x, y) => (x.created_at < y.created_at ? 1 : -1)));
      if (rl.length) { const { data } = await sb.from('reklam_sayac').select('*').in('reklam_id', rl.map((x) => x.id)); const m = {}; (data || []).forEach((x) => { m[x.reklam_id] = m[x.reklam_id] || { g: 0, t: 0 }; m[x.reklam_id].g += x.gorulme; m[x.reklam_id].t += x.tiklama; }); setSayac(m); }
    });
  }, [b.id, demo, s.reklamSip, yen]); // eslint-disable-line
  const vazgec = async (x) => {
    if (demo) { set((o) => ({ reklamSip: (o.reklamSip || []).map((r) => (r.id === x.id ? { ...r, durum: 'iptal' } : r)) })); return; }
    const { error } = await sb.rpc('reklam_vazgec', { p_tablo: x.tablo, p_id: x.id }); bildir(error ? hataMetni(error) : 'Vazgeçildi, günler boşaldı'); setYen((y) => y + 1);
  };
  if (!l) return <p className="kucuk mut">Yükleniyor…</p>;
  if (!l.length) return <Bos ikon="Megaphone" baslik="Henüz reklamın yok" metin="Reklam panosu ya da öne çıkarma sekmesinden takvime bakıp boş gün seçebilirsin." />;
  const D = { tutuldu: ['Ödeme bekliyor', '#5ec2ff'], odendi: ['Ödendi', 'var(--ok)'], iptal: ['İptal', 'var(--mut)'], iade: ['İade edildi', 'var(--mut)'] };
  return (<div className="liste" style={{ padding: 0 }}>
    {l.map((x) => { const sure = x.durum === 'tutuldu' && x.tutma_bitis && new Date(x.tutma_bitis) < new Date(); const [dA, dR] = sure ? ['Süresi doldu', 'var(--mut)'] : D[x.durum] || D.tutuldu; return (
      <div key={x.tablo + x.id} className="kart kart-p">
        <div className="row"><span className="yuv" style={{ background: x.tablo === 'one' ? 'rgba(255,201,77,.14)' : 'rgba(255,138,61,.14)', color: x.tablo === 'one' ? '#ffc94d' : 'var(--acc)' }}><Ikon ad={x.tablo === 'one' ? 'TrendingUp' : 'GalleryHorizontal'} size={19} /></span>
          <div className="grow"><b>{x.tablo === 'one' ? `${x.donem === 'ay' ? 'Aylık' : 'Haftalık'} öne çıkarma` : 'Reklam panosu'}</b>
            <div className="m">{x.tablo === 'one' ? `${gunAd(x.baslangic)} - ${gunAd(iso(new Date(new Date(x.bitis + 'T12:00').getTime() - 864e5)))}` : (x.gunler || []).map(gunAd).join(', ')} · {para(x.tutar)}</div></div>
          <Rozet renk={dR}>{dA}</Rozet></div>
        {x.tablo === 'reklam' && x.durum === 'odendi' && sayac[x.id] && <div className="row kucuk mut" style={{ gap: 16, marginTop: 8 }}><span><Ikon ad="Eye" size={13} /> {sayac[x.id].g.toLocaleString('tr-TR')} görülme</span><span><Ikon ad="ArrowRight" size={13} /> {sayac[x.id].t.toLocaleString('tr-TR')} vitrin ziyareti</span></div>}
        {x.durum === 'tutuldu' && !sure && <div className="row" style={{ gap: 8, marginTop: 8 }}>
          <button className="btn kucuk" onClick={() => setOdeme({ tablo: x.tablo, id: x.id, tutar: x.tutar, aciklama: x.tablo === 'one' ? 'Öne çıkarma' : 'Reklam panosu' })}>Öde · {para(x.tutar)}</button>
          <button className="btn ikinci kucuk" onClick={() => vazgec(x)}>Vazgeç</button></div>}
      </div>); })}
    <Odeme sip={odeme} kapat={() => { setOdeme(null); setYen((y) => y + 1); }} />
  </div>);
}

// Ödeme: PayTR güvenli ödeme sayfası (kart bilgisi Çevrem'e hiç gelmez). Ödeme sistemi açılmadıysa yer 48 saat ayrılı kalır.
function Odeme({ sip, kapat }) {
  const { durum } = useApp();
  const [u, setU] = useState(null); const [hata, setHata] = useState(null); const [bitti, setBitti] = useState(false);
  const acik = !!durum?.odeme;
  useEffect(() => {
    setU(null); setHata(null); setBitti(false);
    if (!sip || !acik) return;
    sb.functions.invoke('odeme', { body: { tablo: sip.tablo, id: sip.id } }).then(({ data, error }) => { if (error || !data?.url) setHata(data?.hata || 'Ödeme sayfası açılamadı, biraz sonra yeniden dene.'); else setU(data.url); });
  }, [sip?.id, acik]); // eslint-disable-line
  useEffect(() => {
    if (!sip || !acik || bitti) return;
    const t = setInterval(async () => { const { data } = await sb.from(sip.tablo === 'one' ? 'one_cikarmalar' : 'reklamlar').select('durum').eq('id', sip.id).maybeSingle(); if (data?.durum === 'odendi') setBitti(true); }, 4000);
    return () => clearInterval(t);
  }, [sip?.id, acik, bitti]); // eslint-disable-line
  return (<Sheet acik={!!sip} kapat={kapat} baslik={bitti ? 'Ödeme alındı' : 'Ödeme'}>
    {sip && <div className="col" style={{ gap: 12 }}>
      <div className="kart kart-p row"><div className="grow"><b>{para(sip.tutar)}</b><div className="kucuk mut">{sip.aciklama}</div></div></div>
      {bitti ? <><p>Ödemen alındı. {sip.tablo === 'one' ? 'İşletmen seçtiğin dönemde listenin başında görünecek.' : 'Reklamın seçtiğin günlerde yayına girecek.'}</p><button className="btn tam" onClick={kapat}>Tamam</button></>
        : !acik ? <><p className="kucuk">Seçtiğin yer senin adına 48 saat ayrıldı. Kartla ödeme çok yakında bu ekrandan açılacak; ödemen onaylanınca reklamın yayına girer. Ödeme olmazsa yer 48 saat sonra kendiliğinden boşalır.</p><button className="btn tam" onClick={kapat}>Tamam</button></>
        : hata ? <><p className="kucuk" style={{ color: 'var(--bad)' }}>{hata}</p><button className="btn tam" onClick={kapat}>Kapat</button></>
        : !u ? <p className="kucuk mut">Güvenli ödeme sayfası hazırlanıyor…</p>
        : <><iframe title="Güvenli ödeme" src={u} style={{ width: '100%', height: 560, border: 0, borderRadius: 14, background: '#fff' }} /><p className="kucuk mut">Kart bilgilerin PayTR'nin güvenli ödeme sayfasına girilir, Çevrem kart bilgini görmez.</p></>}
    </div>}
  </Sheet>);
}
