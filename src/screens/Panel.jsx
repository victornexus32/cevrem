import React, { useEffect, useState } from 'react';
import { sb } from '../supabase.js';
import { PanelCanli } from './PanelCanli.jsx';
import { ReklamPanel } from './Reklam.jsx';
import { useApp } from '../store.jsx';
import { Ikon, Ust, Rozet, Sheet, Bos, Ornek } from '../ui.jsx';
import { Art, Pic } from '../art.jsx';
import { MODUL } from '../data/moduller.js';
import { IL } from '../data/iller.js';
import { para, tarihYaz } from '../data/ornek.js';
import { DURUMLAR, durumu } from './Isletme.jsx';
import { fotoKucult } from './Sosyal.jsx';

export const yerel = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function panoDoluluk(s, il, gun) {
  const g0 = new Date(gun); g0.setHours(12, 0, 0, 0);
  return (s.panolar[il] || []).filter((p) => !p.ana && p.durum !== 'red' && new Date(p.baslangic) <= g0 && g0 < new Date(new Date(p.baslangic).getTime() + p.gun * 864e5)).length;
}

export default function Panel(p) { return useApp().demo ? <PanelDemo {...p} /> : <PanelCanli {...p} />; }

function PanelDemo({ sekme }) {
  const { s, veri, git } = useApp();
  const [bid, setBid] = useState(veri.isletmeler[0].id);
  const [t, setT] = useState(sekme || 'ozet');
  const b = veri.isletmeler.find((x) => x.id === bid);
  return (
    <div>
      <Ust baslik="İşletme paneli" alt={b.ad} />
      <div className="pad" style={{ paddingTop: 10 }}>
        <label className="kucuk mut">Önizlemede görüntülenen işletme
          <select value={bid} onChange={(e) => setBid(e.target.value)} style={{ marginTop: 6 }}>{veri.isletmeler.map((x) => <option key={x.id} value={x.id}>{x.ad} · {MODUL[x.tur].ad}</option>)}</select></label>
      </div>
      <div className="hs ciplar" style={{ paddingTop: 12 }}>{[['ozet', 'Özet', 'LayoutDashboard'], ['siparis', 'Siparişler', 'ClipboardList'], ['menu', b.tur === 'firma' ? 'Hizmetler' : 'Menü', 'BookOpen'], ['kampanya', 'Kampanya', 'TicketPercent'], ['reklam', 'Reklam ver', 'Megaphone'], ['vitrin', 'Vitrin', 'Store']].map(([v, l, ik]) => <button key={v} className={'cip' + (t === v ? ' on' : '')} onClick={() => setT(v)} style={{ display: 'flex', gap: 6, alignItems: 'center' }}><Ikon ad={ik} size={15} />{l}</button>)}</div>
      {t === 'ozet' && <Ozet b={b} />}
      {t === 'siparis' && <Siparisler b={b} />}
      {t === 'menu' && <MenuDuzen b={b} />}
      {t === 'kampanya' && <KampanyaOlustur b={b} />}
      {t === 'reklam' && <div className="pad" style={{ paddingTop: 14 }}><ReklamPanel b={{ ...b, il: s.il }} /></div>}
      {t === 'vitrin' && <VitrinAyar b={b} />}
    </div>
  );
}

function Ozet({ b }) {
  const { s } = useApp();
  const sip = s.siparisler.filter((x) => x.bid === b.id);
  const gunler = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
  const veri = [38, 52, 41, 66, 88, 120, 97];
  return (<>
    <div className="kpi">
      <div><small>Bugün sipariş</small><b>{14 + sip.length}</b><em>+%12</em></div>
      <div><small>Bugün ciro</small><b>{para(6240 + sip.reduce((a, x) => a + x.toplam, 0))}</b><em>komisyonsuz</em></div>
      <div><small>Vitrin ziyareti</small><b>1.284</b><em>+%8 bu hafta</em></div>
      <div><small>Takipçi</small><b>{312 + (s.takip[b.id] ? 1 : 0)}</b><em>+21</em></div>
    </div>
    <div className="kart kart-p" style={{ margin: '12px 16px 0' }}>
      <b>Haftalık vitrin ziyareti</b><div className="cubuk" style={{ marginTop: 14, marginBottom: 22 }}>{veri.map((v, i) => <div key={i} style={{ height: (v / 120) * 100 + '%' }}><span>{gunler[i]}</span></div>)}</div>
    </div>
    <p className="kucuk mut pad" style={{ paddingTop: 10 }}>Rakamlar önizleme için örnektir.</p>
  </>);
}

function Siparisler({ b }) {
  const { s, set, say } = useApp();
  const l = s.siparisler.filter((x) => x.bid === b.id);
  if (b.tur !== 'sofra') return <Bos ikon="ClipboardList" baslik="Bu işletme sipariş almıyor" metin="Sipariş yalnızca Sofra'daki restoranlarda açıktır." />;
  const ilerlet = (x, d) => set((o) => ({ siparisler: o.siparisler.map((y) => (y.id === x.id ? { ...y, durum: d, t: d >= 3 ? 0 : y.t } : y)) }));
  return (<div className="liste">
    {!l.length && <Bos ikon="ClipboardList" baslik="Bekleyen sipariş yok" metin="Müşteri tarafında bu restorandan sipariş ver, burada canlı görünsün." />}
    {l.map((x) => { const d = durumu(x); return (
      <div key={x.id} className="kart kart-p col">
        <div className="row"><b className="grow">#{x.id}</b><Rozet renk={d === 3 ? 'var(--ok)' : d < 0 ? 'var(--bad)' : 'var(--acc)'}>{d < 0 ? 'İptal' : DURUMLAR[d][0]}</Rozet></div>
        <div className="kucuk">{x.kalem.map((k) => `${k.adet}× ${k.ad}`).join(', ')}</div>
        <div className="kucuk mut">{x.adres} · {x.tel} · kapıda {x.odeme}{x.not && ' · Not: ' + x.not}</div>
        <div className="row"><b className="grow">{para(x.toplam)}</b>
          {d >= 0 && d < 3 && <button className="btn kucuk" onClick={() => { ilerlet(x, d + 1); say(DURUMLAR[d + 1][0]); }}>{DURUMLAR[d + 1][0]}</button>}
          {d === 0 && <button className="btn ikinci kucuk" onClick={() => set((o) => ({ siparisler: o.siparisler.map((y) => (y.id === x.id ? { ...y, iptal: 1 } : y)) }))}>Reddet</button>}
        </div>
      </div>); })}
  </div>);
}

function MenuDuzen({ b }) {
  const { s, set, say } = useApp();
  const kapali = s.stok || {};
  return (<div className="pad">
    {(b.menu || []).map((m) => (
      <div key={m.id} className="urun"><div className="grow"><b>{m.ad}</b><div className="kucuk mut">{para(m.fiyat)}</div></div>
        <span className="kucuk mut">{kapali[m.id] ? 'Tükendi' : 'Satışta'}</span>
        <button className={'anahtar' + (kapali[m.id] ? '' : ' on')} aria-label="Satış durumu" onClick={() => set((o) => ({ stok: { ...(o.stok || {}), [m.id]: !kapali[m.id] } }))} /></div>))}
    <button className="btn ikinci tam" style={{ marginTop: 14 }} onClick={() => say('Önizlemede ürün ekleme kapalı')}><Ikon ad="Plus" size={16} />Ürün ekle</button>
  </div>);
}

function KampanyaOlustur({ b }) {
  const { say } = useApp();
  const [tip, setTip] = useState('kupon'); const [oran, setOran] = useState(20); const [damga, setDamga] = useState(8);
  return (<div className="form">
    <div className="sekmeli" style={{ margin: 0 }}>{[['kupon', 'QR kupon'], ['damga', 'Damga kartı']].map(([v, l]) => <button key={v} className={tip === v ? 'on' : ''} onClick={() => setTip(v)}>{l}</button>)}</div>
    {tip === 'kupon' ? <label>İndirim oranı: %{oran}<input type="range" min="5" max="70" step="5" value={oran} onChange={(e) => setOran(+e.target.value)} style={{ padding: 0 }} /></label>
      : <label>Kaç damgada bir bedava: {damga}<input type="range" min="4" max="12" value={damga} onChange={(e) => setDamga(+e.target.value)} style={{ padding: 0 }} /></label>}
    <label>Son gün<input type="date" /></label>
    <div className="kart kart-p kucuk mut">Kampanya oluşturmak ücretsizdir. Müşteri kodu kasada okutur, sen kameranla ya da bu panelden onaylarsın.</div>
    <button className="btn tam" onClick={() => say('Kampanya yayına alındı (önizleme)')}>Yayınla</button>
  </div>);
}

export function ReklamVer({ b }) {
  const { s, paketler, kapasite, oneFiyat, anaPano, say, islem, demo } = useApp();
  const [canliDolu, setCanliDolu] = useState(false);
  const [tur, setTur] = useState('pano'); const [gun, setGun] = useState(3);
  const yarin = new Date(); yarin.setDate(yarin.getDate() + 1);
  const [bas, setBas] = useState(yerel(yarin));
  const [baslik, setBaslik] = useState(''); const [foto, setFoto] = useState(null);
  const paket = paketler.find((p) => p.gun === gun);
  const benim = (s.panolar[s.il] || []).filter((p) => p.bid === b.id);
  const gunler = Array.from({ length: tur === 'ana' ? 7 : gun }, (_, i) => { const d = new Date(bas); d.setDate(d.getDate() + i); return d; });
  useEffect(() => { if (demo || tur === 'one') return; sb.rpc('pano_doluluk', { p_il: s.il, p_bas: bas, p_gun: tur === 'ana' ? 7 : gun, p_ana: tur === 'ana' }).then(({ data }) => setCanliDolu((data || []).some((x) => x.dolu >= x.kapasite))); }, [tur, gun, bas]); // eslint-disable-line
  const dolu = !demo ? canliDolu : tur === 'ana' ? (s.panolar[s.il] || []).some((p) => p.ana && p.durum !== 'red' && Math.abs(new Date(p.baslangic) - new Date(bas)) < 7 * 864e5) : gunler.some((d) => panoDoluluk(s, s.il, d) >= kapasite);
  const tutar = tur === 'ana' ? anaPano.fiyat : paket.fiyat;
  const al = async () => {
    if (baslik.trim().length < 3) { say('Reklam yazısı gerekli'); return; }
    if (b.durum && b.durum !== 'onayli') { say('Reklam vermek için işletmenin onaylanması gerekiyor'); return; }
    const ok = await islem.panoTalep({ bid: b.id, baslik: baslik.trim(), foto, baslangic: bas, gun: tur === 'ana' ? 7 : gun, ana: tur === 'ana', tutar });
    if (ok) { say(demo ? 'Talebin alındı. Yönetim onaylayınca yayına girer.' : 'Talebin alındı. Ödeme için Çevrem seninle iletişime geçecek.'); setBaslik(''); setFoto(null); }
  };
  return (<div>
    <div className="uyari" style={{ marginBottom: 12 }}>Reklamlar yalnızca <b>{IL[s.il].ad}</b> ekranında görünür. Her il ayrı satılır.</div>
    <div className="liste">
      {[['pano', 'Reklam panosu', 'Ana sayfa karuselinde, 1, 3 ya da 7 gün', 'GalleryHorizontal', `${para(paketler[0].fiyat)}'den`], ['ana', anaPano.ad, 'Ana ekranın en büyük reklamı, ilde tek yer', 'Crown', `${para(anaPano.fiyat)} / hafta`], ['one', 'Öne çıkarma', 'Listelerde ve aramada üst sıra', 'TrendingUp', oneFiyat ? para(oneFiyat) : 'Fiyat yakında']].map(([v, a, alt, ik, f]) => (
        <button key={v} className="satir" style={tur === v ? { borderColor: 'var(--acc)', background: 'var(--accs)' } : null} onClick={() => setTur(v)}>
          <span className="mod-k" style={{ '--c': v === 'ana' ? '#ffc94d' : '#ff8a3d', width: 46, height: 46, borderRadius: 15 }}><Ikon ad={ik} size={20} /></span>
          <div className="grow"><b>{a}</b><div className="m">{alt}</div></div><b className="kucuk">{f}</b>
        </button>))}
    </div>
    {tur === 'one' ? <p className="pad mut" style={{ paddingTop: 16 }}>Öne çıkarmanın fiyatı henüz belirlenmedi. Yönetim fiyatı girince buradan satın alınabilecek.</p> : (
      <div className="form" style={{ paddingTop: 16 }}>
        {tur === 'pano' && <div className="sekmeli" style={{ margin: 0 }}>{paketler.map((p) => <button key={p.gun} className={gun === p.gun ? 'on' : ''} onClick={() => setGun(p.gun)}>{p.gun} gün<br /><small>{para(p.fiyat)}</small></button>)}</div>}
        <label>Başlangıç günü<input type="date" value={bas} onChange={(e) => setBas(e.target.value)} /></label>
        <label>Reklam yazısı<input value={baslik} maxLength={60} onChange={(e) => setBaslik(e.target.value)} placeholder="Ör. Hafta sonu tüm pizzalarda %20" /></label>
        <label className="foto-sec" style={{ aspectRatio: tur === 'ana' ? '4/3.4' : '16/8' }}>{foto ? <img src={foto} alt="" /> : <span className="col" style={{ alignItems: 'center' }}><Ikon ad="ImagePlus" size={28} />Reklam görseli</span>}<input type="file" accept="image/*" onChange={async (e) => e.target.files[0] && setFoto(await fotoKucult(e.target.files[0], 1280))} /></label>
        <div className="kart kart-p row"><div className="grow"><b>{para(tutar)}</b><div className="kucuk mut">{tur === 'ana' ? '7 gün' : `${gun} gün`} · {tarihYaz(bas)} başlangıç</div></div>{dolu ? <Rozet renk="var(--bad)">Dolu</Rozet> : <Rozet renk="var(--ok)">Müsait</Rozet>}</div>
        <p className="kucuk mut">{demo ? 'Önizlemede ödeme alınmaz.' : 'Talebin seçtiğin günleri ayırır. Ödeme için Çevrem seninle iletişime geçer; ödeme alınmadan ve onaylanmadan reklam yayına girmez. Yayınlanmayan reklamın bedeli iade edilir.'}</p>
        <button className="btn tam" disabled={dolu} onClick={al}>{dolu ? 'Bu tarihler dolu' : 'Talep gönder · ' + para(tutar)}</button>
      </div>)}
    {benim.length > 0 && <><div className="bolge-b">Reklamlarım</div><div className="liste">{benim.map((p) => (
      <div key={p.id} className="satir"><div className="satir-g" style={{ width: 54, height: 54 }}><Pic src={p.foto} art={b.art} /></div><div className="grow"><b>{p.baslik}</b><div className="m">{p.ana ? 'Ana ekran panosu' : 'Reklam panosu'} · {tarihYaz(p.baslangic)} · {p.gun} gün</div></div><DurumRozet d={p.durum} /></div>))}</div></>}
  </div>);
}
export const DurumRozet = ({ d }) => <Rozet renk={{ odeme: '#5ec2ff', onay: '#ffc94d', yayinda: 'var(--ok)', red: 'var(--bad)', iptal: 'var(--mut)' }[d]}>{{ odeme: 'Ödeme bekliyor', onay: 'Onay bekliyor', yayinda: 'Yayında', red: 'Reddedildi', iptal: 'İptal' }[d]}</Rozet>;

function VitrinAyar({ b }) {
  const { say } = useApp();
  return (<div className="form">
    <div className="kapak" style={{ height: 150, borderRadius: 18, overflow: 'hidden' }}><Art kind={b.art} /></div>
    <label>İşletme adı<input defaultValue={b.ad} /></label>
    <label>Çalışma saatleri<input defaultValue={b.saat} /></label>
    <label>Telefon<input defaultValue={b.tel} /></label>
    <label>Adres<input defaultValue={b.adres} /></label>
    <div className="kart kart-p kucuk mut">Vitrin açmak ve sipariş almak ücretsizdir. Uygulamada ücretli olan yalnızca reklam panoları ve öne çıkarmadır.</div>
    <button className="btn tam" onClick={() => say('Kaydedildi (önizleme)')}>Kaydet</button>
  </div>);
}
