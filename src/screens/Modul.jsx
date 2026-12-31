import { SeritReklam } from './Reklam.jsx';
import Harita from './Harita.jsx';
import React, { useEffect, useMemo, useState } from 'react';
import { sb } from '../supabase.js';
import { useApp } from '../store.jsx';
import { Ikon, Ust, Rozet, Puan, Ciplar, Ara, Bos, Avatar, Ornek, Sheet } from '../ui.jsx';
import { Art, Pic } from '../art.jsx';
import { MODUL, ACIL_NUMARALAR } from '../data/moduller.js';
import { IL, ilceler } from '../data/iller.js';
import { KampanyaKart, EtkinlikSatir } from './Ana.jsx';
import { para, sureYaz, tarihYaz } from '../data/ornek.js';

export default function Modul({ id }) {
  const { moduller } = useApp();
  const m = moduller.find((x) => x.id === id);
  if (!m?.acik) return (<div><Ust baslik={MODUL[id]?.ad} /><Bos ikon="EyeOff" baslik="Bu bölüm bu ilde kapalı" metin="Yönetim panelinden açılabilir." /></div>);
  const ad = m.ad || MODUL[id].ad;
  if (id === 'harita') return <Harita />;
  const E = { sofra: Vitrinler, mekan: Vitrinler, firma: Vitrinler, kampanya: Kampanyalar, kariyer: Kariyer, etkinlik: Etkinlikler, haber: Haberler, eczane: Eczane, pazar: Pazar, usta: Usta, kurum: Kurumlar, ulasim: Ulasim, kan: Kan, gezi: Gezi, kayip: Kayip, anket: Anket }[id];
  return <E id={id} ad={ad} />;
}

const UstM = ({ id, ad, sag }) => { const { s } = useApp(); return <><Ust baslik={ad} alt={`${IL[s.il].ad} · ${MODUL[id].aciklama}`} sag={sag} /><SeritReklam /></>; };

function Vitrinler({ id, ad }) {
  const { veri, git } = useApp();
  const tum = veri.isletmeler.filter((b) => b.tur === id);
  const kats = ['Tümü', ...new Set(tum.map((b) => b.kategori))];
  const [k, setK] = useState('Tümü'); const [q, setQ] = useState(''); const [sira, setSira] = useState('yakin');
  const l = tum.filter((b) => (k === 'Tümü' || b.kategori === k) && (!q || b.ad.toLocaleLowerCase('tr').includes(q.toLocaleLowerCase('tr'))))
    .sort((a, b) => (b.sponsor - a.sponsor) || (sira === 'puan' ? (b.puan || 0) - (a.puan || 0) : a.mesafe != null ? a.mesafe - b.mesafe : a.ad.localeCompare(b.ad, 'tr')));
  return (
    <div>
      <UstM id={id} ad={ad} sag={<button className="ib" aria-label="Sırala" onClick={() => setSira(sira === 'yakin' ? 'puan' : 'yakin')}><Ikon ad="ArrowUpDown" size={18} /></button>} />
      <Ara deger={q} setDeger={setQ} yer={id === 'sofra' ? 'Restoran ya da yemek ara' : id === 'mekan' ? 'Kafe, okey salonu, çay bahçesi' : 'Kuaför, kasap, terzi…'} />
      <Ciplar liste={kats} deger={k} setDeger={setK} />
      {id === 'sofra' && <div className="uyari" style={{ marginBottom: 12, background: 'var(--accs)', borderColor: 'rgba(255,138,61,.3)', color: '#ffd2b0' }}><b>Komisyonsuz sipariş.</b> Ödeme kapıda nakit ya da kartla, teslimatı restoran yapar.</div>}
      <div className="kucuk mut pad row" style={{ paddingBottom: 8, justifyContent: 'space-between' }}><span>{l.length} işletme · {sira === 'yakin' ? 'yakına göre' : 'puana göre'}</span><button className="link kucuk" onClick={() => git('harita', { tur: id })}><Ikon ad="Map" size={14} /> Haritada gör</button></div>
      {!l.length && <Bos ikon="Store" baslik="Bu ilde henüz işletme yok" metin="İşletmeni ücretsiz ekleyebilirsin."><button className="btn kucuk" onClick={() => git('panel')}>İşletme ekle</button></Bos>}
      <div className="liste">{l.map((b) => (
        <button key={b.id} className={'satir' + (b.sponsor ? ' one-cikan' : '')} onClick={() => git('isletme', { id: b.id })}>
          <div className="satir-g"><Pic src={b.foto} art={b.art} /></div>
          <div className="grow">
            <div className="row" style={{ gap: 8 }}>{b.sponsor && <span className="one-rozet"><Ikon ad="Crown" size={10} />Öne çıkan</span>}{b.ornek && <span className="ornek">Örnek</span>}{b.acik != null && <span className={b.acik ? 'kucuk acik' : 'kucuk kapali'}>{b.acik ? 'Açık' : 'Kapalı'}</span>}</div>
            <b>{b.ad}</b>
            <div className="m"><Puan p={b.puan} n={b.yorum} />{b.puan && <span className="ayrac" />}{b.kategori}{b.mesafe ? <><span className="ayrac" />{b.mesafe} km</> : b.ilce ? <><span className="ayrac" />{b.ilce}</> : null}</div>
            {id === 'sofra' && <div className="m">{b.teslimat ? `Adrese teslim${b.sure ? ' ' + b.sure : ''} · Min. ${para(b.min)}` : 'Yalnızca gel al'}</div>}
            {id === 'mekan' && <div className="m">{(b.ozellik || []).join(' · ')}</div>}
          </div>
        </button>))}</div>
    </div>
  );
}

function Kampanyalar({ id, ad }) {
  const { veri, s, isletme, git } = useApp();
  const [t, setT] = useState('hepsi');
  const kartlar = veri.kampanyalar.filter((k) => k.tip === 'damga');
  return (
    <div>
      <UstM id={id} ad={ad} />
      <div className="sekmeli">{[['hepsi', 'İndirimler'], ['kartim', 'Damga kartlarım'], ['kupon', 'Kuponlarım']].map(([v, l]) => <button key={v} className={t === v ? 'on' : ''} onClick={() => setT(v)}>{l}</button>)}</div>
      {t === 'hepsi' && !veri.kampanyalar.length && <Bos ikon="TicketPercent" baslik="Şu an kampanya yok" />}
      {t === 'hepsi' && <div className="grid2">{veri.kampanyalar.map((k) => <KampanyaKart key={k.id} k={k} />)}</div>}
      {t === 'kartim' && <div className="liste">{kartlar.map((k) => { const n = s.damga[k.id] || 0; return (
        <button key={k.id} className="satir" onClick={() => git('kampanya', { id: k.id })}>
          <div className="satir-g" style={{ width: 56, height: 56 }}><Art kind={k.art} /></div>
          <div className="grow"><b>{isletme(k.bid)?.ad}</b><div className="m">{k.baslik}</div><div className="sayac"><b style={{ width: `${(n / k.damga) * 100}%` }} /></div></div>
          <b>{n}/{k.damga}</b>
        </button>); })}</div>}
      {t === 'kupon' && (Object.keys(s.kuponlar).length ? <div className="grid2">{veri.kampanyalar.filter((k) => s.kuponlar[k.id]).map((k) => <KampanyaKart key={k.id} k={k} />)}</div> : <Bos ikon="Ticket" baslik="Henüz kupon kullanmadın" metin="Bir indirime dokun, QR kodu kasada okut." />)}
    </div>
  );
}

function Kariyer({ id, ad }) {
  const { veri, git, s } = useApp();
  const [k, setK] = useState('Tümü');
  const l = [...(s.ilanlar || []).filter((x) => x.il === s.il && x.tur === 'kariyer'), ...veri.kariyer].filter((x) => k === 'Tümü' || x.tip === k);
  return (
    <div>
      <UstM id={id} ad={ad} sag={<button className="btn kucuk" onClick={() => git('paylas', { tur: 'kariyer' })}><Ikon ad="Plus" size={15} />İlan ver</button>} />
      <Ciplar liste={['Tümü', 'Tam zamanlı', 'Yarı zamanlı', 'Esnek']} deger={k} setDeger={setK} />
      {!l.length && <Bos ikon="BriefcaseBusiness" baslik="Bu ilde açık ilan yok" metin="İş ilanını ücretsiz verebilirsin." />}
      <div className="liste">{l.map((x) => (
        <button key={x.id} className="satir" onClick={() => git('detay', { tur: 'kariyer', id: x.id })}>
          <div className="satir-g" style={{ width: 56, height: 56 }}><Pic src={x.foto} art={x.art} /></div>
          <div className="grow"><b>{x.pozisyon}</b><div className="m">{x.firma} · {x.ilce}</div><div className="row" style={{ gap: 8, marginTop: 4 }}><Rozet renk="#7c8cff">{x.tip}</Rozet>{s.basvurular[x.id] && <Rozet renk="var(--ok)">Başvuruldu</Rozet>}</div></div>
          <span className="kucuk" style={{ fontWeight: 800 }}>{x.maas}</span>
        </button>))}</div>
    </div>
  );
}

function Etkinlikler({ id, ad }) {
  const { veri } = useApp();
  const [k, setK] = useState('Tümü');
  const l = veri.etkinlikler.filter((e) => k === 'Tümü' || e.tur === k || (k === 'Ücretsiz' && !e.fiyat));
  return (<div><UstM id={id} ad={ad} /><Ciplar liste={['Tümü', 'Konser', 'Tiyatro', 'Festival', 'Atölye', 'Ücretsiz']} deger={k} setDeger={setK} />
    {!l.length && <Bos ikon="Ticket" baslik="Yaklaşan etkinlik yok" />}
    <div className="liste">{l.map((e) => <EtkinlikSatir key={e.id} e={e} />)}</div></div>);
}

function Haberler({ id, ad }) {
  const { veri, git } = useApp();
  const [k, setK] = useState('Tümü');
  const l = veri.haberler.filter((h) => k === 'Tümü' || h.kategori === k);
  return (
    <div><UstM id={id} ad={ad} /><Ciplar liste={['Tümü', ...new Set(veri.haberler.map((h) => h.kategori))]} deger={k} setDeger={setK} />
      {!l.length && <Bos ikon="Newspaper" baslik="Henüz haber yok" metin="Bu ilin haber kaynakları eklendikçe haberler burada görünür." />}
      <div className="liste">
        {l[0] && <button className="afis" style={{ width: '100%', maxWidth: 'none' }} onClick={() => git('detay', { tur: 'haber', id: l[0].id })}><Art kind={l[0].art} /><div className="ets"><Rozet renk="#4dd4ac">{l[0].kategori}</Rozet></div><div className="afis-m"><b>{l[0].baslik}</b><small>{l[0].kaynak} · {sureYaz(l[0].dk)} önce</small></div></button>}
        {l.slice(1).map((h) => (
          <button key={h.id} className="satir" onClick={() => git('detay', { tur: 'haber', id: h.id })}>
            <div className="grow"><span className="kucuk" style={{ color: '#4dd4ac', fontWeight: 800 }}>{h.kategori}</span><b style={{ fontSize: 15 }}>{h.baslik}</b><div className="m">{h.kaynak} · {sureYaz(h.dk)} önce</div></div>
            <div className="satir-g" style={{ width: 64, height: 64 }}><Art kind={h.art} /></div>
          </button>))}
      </div>
      <p className="kucuk mut pad" style={{ paddingTop: 16 }}>Haberler ilin yerel kaynaklarından kendiliğinden toplanır. Başlık ve kısa özet gösterilir, haberin tamamı kaynağın sitesinde açılır.</p>
    </div>
  );
}

function Eczane({ id, ad }) {
  const { veri, s, demo } = useApp();
  const [ilce, setIlce] = useState('Tümü');
  const [tum, setTum] = useState(null); const [ara, setAra] = useState('');
  useEffect(() => { if (demo) return; sb.from('eczaneler').select('id,ad,ilce,adres,telefon,lat,lng').eq('il', s.il).order('ad').limit(3000).then(({ data }) => setTum((data || []).map((e) => ({ id: e.id, ad: e.ad, ilce: e.ilce || '', adres: e.adres || '', tel: e.telefon || '', lat: e.lat, lng: e.lng })))); }, [s.il, demo]);
  const l = veri.eczaneler.filter((e) => ilce === 'Tümü' || e.ilce === ilce);
  const saat = new Date().getHours();
  const tarih = new Date(); if (saat < 8) tarih.setDate(tarih.getDate() - 1);
  const kucuk = (x) => x.toLocaleLowerCase('tr-TR');
  const tumL = (tum || []).filter((e) => !ara || kucuk(e.ad + ' ' + e.adres + ' ' + e.ilce).includes(kucuk(ara)));
  return (
    <div><UstM id={id} ad={ad} />
      {veri.eczaneler.length ? <div className="ecz-ust">
        <div className="row"><Rozet renk="#ff5c7a"><Ikon ad="Moon" size={11} />Nöbetçi eczaneler</Rozet><span className="grow" /><span className="kucuk" style={{ color: '#ffc2cf' }}>{tarih.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })}</span></div>
        <p style={{ margin: '8px 0 4px', fontSize: 13, color: '#ffd6df' }}>Nöbet sabah 08:00'de devredilir. Gece yarısından sonra da doğru liste gösterilir.</p>
        {l.slice(0, 3).map((e) => <EczSatir key={e.id} e={e} />)}
      </div> : <div className="ecz-ust"><div className="row"><Rozet renk="#ff5c7a"><Ikon ad="Moon" size={11} />Nöbetçi eczane</Rozet></div>
        <p style={{ margin: '8px 0 8px', fontSize: 13, color: '#ffd6df' }}>Bu gecenin nöbet listesi için 184 SABİM'i arayabilirsin. Aşağıda ilindeki bütün eczaneler var.</p>
        <a className="btn kucuk" href="tel:184"><Ikon ad="Phone" size={15} />184'ü ara</a></div>}
      {veri.eczaneler.length > 3 && <><Ciplar liste={['Tümü', ...ilceler(s.il)]} deger={ilce} setDeger={setIlce} />
        <div className="liste">{l.slice(3).map((e) => <div key={e.id} className="satir" style={{ display: 'block' }}><EczSatir e={e} /></div>)}</div></>}
      {!demo && <>
        <div className="bolge-b">Tüm eczaneler{tum ? ` · ${tum.length}` : ''}</div>
        <div className="pad" style={{ paddingBottom: 8 }}><input value={ara} onChange={(e) => setAra(e.target.value)} placeholder="Eczane adı, mahalle ya da ilçe ara" /></div>
        {tum === null ? <p className="pad mut">Yükleniyor…</p> : !tum.length ? <Bos ikon="Cross" baslik="Bu ilin eczane listesi hazırlanıyor" metin="Liste her hafta kendiliğinden güncellenir." /> :
          <div className="liste">{tumL.slice(0, 200).map((e) => <div key={e.id} className="satir" style={{ display: 'block' }}><EczSatir e={e} /></div>)}</div>}
        <p className="kucuk mut pad" style={{ paddingTop: 12 }}>Eczane listesi OpenStreetMap verisinden haftalık güncellenir (© OpenStreetMap katkıcıları, ODbL). Gitmeden önce aramanı öneririz.</p>
      </>}
      {demo && <p className="kucuk mut pad" style={{ paddingTop: 12 }}><Ornek /></p>}
    </div>
  );
}
function EczSatir({ e }) {
  return (
    <div className="ecz-s" style={{ borderTop: 0 }}>
      <span className="yuv" style={{ color: 'var(--ok)' }}><Ikon ad="Cross" size={19} /></span>
      <div className="grow"><b>{e.ad}</b>{(e.ilce || e.adres) && <div className="kucuk" style={{ opacity: .8 }}>{[e.ilce, e.adres].filter(Boolean).join(' · ')}</div>}</div>
      <a className="ib" href={e.lat ? `https://www.google.com/maps/search/?api=1&query=${e.lat},${e.lng}` : 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(e.ad + ' ' + e.adres)} target="_blank" rel="noreferrer" aria-label="Yol tarifi"><Ikon ad="Navigation" size={16} /></a>
      {e.tel && <a className="ib" href={'tel:' + e.tel.replace(/[^\d+]/g, '')} aria-label="Ara"><Ikon ad="Phone" size={16} /></a>}
    </div>
  );
}

function Pazar({ id, ad }) {
  const { veri, git, s } = useApp();
  const l = [...(s.ilanlar || []).filter((x) => x.il === s.il && x.tur === 'pazar'), ...veri.pazar];
  return (
    <div><UstM id={id} ad={ad} sag={<button className="btn kucuk" onClick={() => git('paylas', { tur: 'pazar' })}><Ikon ad="Plus" size={15} />İlan ver</button>} />
      {!l.length && <Bos ikon="ShoppingBasket" baslik="Bu ilde henüz ilan yok" metin="İlk ilanı sen ver." />}
      <div className="grid2" style={{ paddingTop: 4 }}>{l.map((x) => (
        <button key={x.id} className="kart" style={{ textAlign: 'left' }} onClick={() => git('detay', { tur: 'pazar', id: x.id })}>
          <div style={{ aspectRatio: '1', background: 'var(--kart2)' }}><Pic src={x.foto} art={x.art} style={{ width: '100%', height: '100%' }} /></div>
          <div style={{ padding: 8 }}><b style={{ fontSize: 16 }}>{para(x.fiyat)}</b><div className="kucuk" style={{ lineHeight: 1.3, margin: '2px 0' }}>{x.baslik}</div><div className="kucuk mut">{x.ilce}</div></div>
        </button>))}</div>
      <p className="kucuk mut pad" style={{ paddingTop: 12 }}>Pazar'da ödeme uygulama dışında, alıcı ile satıcı arasında yapılır. Çevrem aracılık etmez ve ücret almaz.</p>
    </div>
  );
}

function Usta({ id, ad }) {
  const { veri, git } = useApp();
  const alanlar = [...new Set(veri.ustalar.map((u) => u.alan))];
  const [k, setK] = useState('Tümü');
  const l = veri.ustalar.filter((u) => k === 'Tümü' || u.alan === k).sort((a, b) => (b.sponsor ? 1 : 0) - (a.sponsor ? 1 : 0));
  return (
    <div><UstM id={id} ad={ad} />
      <div className="izgara" style={{ gridTemplateColumns: 'repeat(3, minmax(0,1fr))', paddingTop: 4 }}>
        {alanlar.slice(0, 9).map((a) => { const u = veri.ustalar.find((x) => x.alan === a); return <button key={a} className="mod" onClick={() => setK(k === a ? 'Tümü' : a)}><span className="mod-k" style={{ '--c': k === a ? '#ff8a3d' : '#f4a261' }}><Ikon ad={u.ikon} size={22} /></span>{a}</button>; })}
      </div>
      {!l.length && <Bos ikon="Wrench" baslik="Bu ilde henüz usta yok" metin="Ustaysan ücretsiz kayıt olup kendini ekleyebilirsin." />}
      <div className="liste" style={{ paddingTop: 8 }}>{l.map((u) => (
        <div key={u.id} className={'satir' + (u.sponsor ? ' one-cikan' : '')}>
          <Avatar u={{ ad: u.ad, renk: '#f4a261' }} size={48} />
          <div className="grow">{u.sponsor && <span className="one-rozet"><Ikon ad="Crown" size={10} />Öne çıkan</span>}{u.ornek && <span className="ornek" style={{ marginLeft: 4 }}>Örnek</span>}<b style={{ display: 'block' }}>{u.ad}</b><div className="m">{u.alan}{u.ilce && ' · ' + u.ilce}</div>{u.puan && <div className="m"><Puan p={u.puan} /> · {u.is} iş</div>}</div>
          <button className="ib" aria-label="Mesaj" onClick={() => git('sohbet', { id: 'usta-' + u.id, kisi: u.sahip, ad: u.ad })}><Ikon ad="MessageCircle" size={17} /></button>
          <a className="ib" href={'tel:' + u.tel.replace(/\D/g, '')} aria-label="Ara"><Ikon ad="Phone" size={17} /></a>
        </div>))}</div>
    </div>
  );
}

function Kurumlar({ id, ad }) {
  const { veri, s } = useApp();
  const il = IL[s.il];
  return (
    <div><UstM id={id} ad={ad} />
      <div className="ecz-ust" style={{ background: 'linear-gradient(135deg,#123a52,#0b1d2b)', borderColor: 'rgba(142,202,230,.3)' }}>
        <b>Acil ve kısa numaralar</b><p className="kucuk" style={{ color: '#bfe3f2', margin: '4px 0 8px' }}>Türkiye genelinde geçerlidir. Dokununca arar.</p>
        {ACIL_NUMARALAR.slice(0, 6).map(([no, a, alt]) => (
          <a key={no} className="ecz-s" href={'tel:' + no}><span className="yuv" style={{ fontWeight: 800, fontSize: 15, width: 52 }}>{no}</span><div className="grow"><b style={{ fontSize: 15 }}>{a}</b><div className="kucuk" style={{ opacity: .75 }}>{alt}</div></div><Ikon ad="Phone" size={16} /></a>))}
      </div>
      {veri.kurumlar.map((g) => (
        <section key={g.grup}><div className="bolge-b">{g.grup}</div>
          <div className="kart" style={{ margin: '0 16px' }}>{g.liste.map((k0) => { const k = typeof k0 === 'string' ? { ad: k0 } : k0; return (
            <div key={k.id || k.ad} className="menu-s"><span className="yuv" style={{ color: '#8ecae6' }}><Ikon ad="Landmark" size={18} /></span>
              <div className="grow"><b>{k.ad}</b><div className="kucuk mut">{[k.telefon, k.adres].filter(Boolean).join(' · ') || (k.web ? 'Resmi site' : 'Telefon ve adres yönetimden girilecek')}</div>{k.kaynak_url && <div className="kucuk mut">Kaynak: {k.kaynak_url.replace(/^https?:\/\//, '').split('/')[0]}</div>}</div>
              {k.web && <a className="ib" href={k.web} target="_blank" rel="noreferrer" aria-label="Resmi site"><Ikon ad="ExternalLink" size={16} /></a>}
              {k.telefon && <a className="ib" href={'tel:' + k.telefon.replace(/\D/g, '')} aria-label="Ara"><Ikon ad="Phone" size={16} /></a>}</div>); })}</div>
        </section>))}
      <p className="kucuk mut pad" style={{ paddingTop: 12 }}>{il.ad} için kurum bilgileri yalnızca kurumların kendi resmi sitelerinden alınır ve her kaydın altında kaynağı yazar.</p>
    </div>
  );
}

// Şehir içi ulaşım: yalnızca o ilde gerçekten olan türler sekme olarak görünür
const ULASIM_TUR = [
  { k: 'otobus', ad: 'Otobüs', ikon: 'BusFront', renk: '#48cae4' },
  { k: 'dolmus', ad: 'Dolmuş', ikon: 'CarTaxiFront', renk: '#ffc94d' },
  { k: 'metro', ad: 'Metro', ikon: 'TrainFrontTunnel', renk: '#ff6b6b' },
  { k: 'tramvay', ad: 'Tramvay', ikon: 'TramFront', renk: '#4dd4ac' },
  { k: 'banliyo', ad: 'Banliyö', ikon: 'TrainFront', renk: '#b197fc' },
  { k: 'vapur', ad: 'Vapur', ikon: 'Ship', renk: '#5c9dff' },
  { k: 'troleybus', ad: 'Troleybüs', ikon: 'Bus', renk: '#63e6be' },
  { k: 'teleferik', ad: 'Teleferik', ikon: 'CableCar', renk: '#ffa94d' },
];
const GUN_AD = { hi: 'Hafta içi', cmt: 'Cumartesi', paz: 'Pazar' };
const bugunTip = () => { const g = new Date().getDay(); return g === 6 ? 'cmt' : g === 0 ? 'paz' : 'hi'; };
const dkOf = (t) => { const [a, b] = t.split(':').map(Number); return a * 60 + b; };
// eski kayıtlar düz saat listesi tutar; hepsini {yon, gun:{hi,cmt,paz}} biçimine çevir
const tarife = (h) => (Array.isArray(h.seferler) && h.seferler.length && typeof h.seferler[0] === 'string' ? [{ yon: 'Kalkış saatleri', gun: { hi: h.seferler, cmt: h.seferler, paz: h.seferler } }] : (h.seferler || []).filter((x) => x && x.gun));

function Ulasim({ id, ad }) {
  const { veri } = useApp();
  const turler = ULASIM_TUR.filter((t) => veri.hatlar.some((h) => (h.tur || 'otobus') === t.k));
  const [tur, setTur] = useState(turler[0]?.k);
  const [ara, setAra] = useState('');
  const [ac, setAc] = useState(null);
  const aktif = turler.find((t) => t.k === tur) || turler[0];
  const ilgi = (h) => !ara.trim() || [h.no, h.ad, ...h.duraklar].join(' ').toLocaleLowerCase('tr').includes(ara.trim().toLocaleLowerCase('tr'));
  const liste = aktif ? veri.hatlar.filter((h) => (h.tur || 'otobus') === aktif.k && ilgi(h)).sort((a, b) => String(a.no).localeCompare(String(b.no), 'tr', { numeric: true })) : [];
  const simdi = new Date(); const dk = simdi.getHours() * 60 + simdi.getMinutes(); const tip = bugunTip();
  const sonraki = (h) => { let en = null; for (const y of tarife(h)) for (const t of y.gun[tip] || []) { const d = dkOf(t); if (d >= dk && (en === null || d < dkOf(en))) en = t; } return en; };
  const resmi = veri.hatlar.filter((h) => h.kaynakAd && h.kaynakAd !== 'OpenStreetMap');
  return (
    <div><UstM id={id} ad={ad} />
      {!veri.hatlar.length && <Bos ikon="Bus" baslik="Bu ilin hatları hazırlanıyor" metin="Hatlar her hafta açık veriden kendiliğinden güncellenir." />}
      {turler.length > 1 && <div className="row pad" style={{ gap: 8, overflowX: 'auto', paddingBottom: 4 }}>{turler.map((t) => (
        <button key={t.k} className="cip" onClick={() => { setTur(t.k); setAc(null); }} style={{ display: 'flex', flex: 'none', alignItems: 'center', gap: 8, whiteSpace: 'nowrap', ...(t.k === aktif?.k ? { background: t.renk, color: '#0b1220', borderColor: t.renk } : {}) }}>
          <Ikon ad={t.ikon} size={15} />{t.ad}<span style={{ opacity: .7, fontSize: 11 }}>{veri.hatlar.filter((h) => (h.tur || 'otobus') === t.k).length}</span></button>))}</div>}
      {veri.hatlar.length > 8 && <label className="ara"><Ikon ad="Search" size={16} color="var(--mut)" /><input value={ara} onChange={(e) => setAra(e.target.value)} placeholder="Hat no, durak ya da semt ara" /></label>}
      <div className="liste">{liste.slice(0, 300).map((h) => { const n = sonraki(h); const tr = tarife(h); const renk = aktif.renk; return (
        <div key={h.id} className="kart">
          <button className="menu-s" onClick={() => setAc(ac === h.id ? null : h.id)}>
            <span className="yuv" style={{ background: renk + '26', color: renk, fontWeight: 800, fontSize: String(h.no).length > 4 ? 11 : 14 }}>{h.no || <Ikon ad={aktif.ikon} size={18} />}</span>
            <div className="grow" style={{ textAlign: 'left' }}><b>{h.ad}</b><div className="kucuk mut">{[tr.length ? (n ? `Sıradaki ${n}` : 'Bugün sefer kalmadı') : null, h.aralik, !tr.length && h.duraklar.length ? `${h.duraklar.length} durak` : null].filter(Boolean).join(' · ') || 'Güzergâh'}</div></div>
            <Ikon ad={ac === h.id ? 'ChevronUp' : 'ChevronDown'} size={18} color="var(--mut)" />
          </button>
          {ac === h.id && <HatDetay h={h} renk={renk} tip={tip} />}
        </div>); })}</div>
      {liste.length > 300 && <p className="kucuk mut pad">İlk 300 hat gösteriliyor, aramayla daralt.</p>}
      {aktif && !liste.length && ara && <p className="kucuk mut pad">Bu aramaya uyan hat yok.</p>}
      {!!veri.hatlar.length && <p className="kucuk mut pad" style={{ paddingTop: 12 }}>
        {resmi.length ? `Hat, durak ve sefer saatleri ${[...new Set(resmi.map((h) => h.isletmeci).filter(Boolean))].join(', ') || 'belediye'} açık verisinden alınır. ` : ''}
        {veri.hatlar.some((h) => h.kaynakAd === 'OpenStreetMap') ? 'Diğer hat ve duraklar OpenStreetMap verisindendir (© OpenStreetMap katkıcıları, ODbL); saati olmayan hatlar için belediyenin duyurularına bak. ' : ''}
        Veriler haftalık güncellenir. <Ornek /></p>}
    </div>
  );
}

function HatDetay({ h, renk, tip }) {
  const tr = tarife(h);
  const [y, setY] = useState(0); const [g, setG] = useState(tip); const [hepsi, setHepsi] = useState(false);
  const yon = tr[y]; const tum = yon?.gun[g] || [];
  const simdi = new Date(); const dk = simdi.getHours() * 60 + simdi.getMinutes();
  const gecmis = g === tip && !hepsi ? tum.filter((t) => dkOf(t) < dk).length : 0;
  const saatler = gecmis ? tum.slice(gecmis) : tum; const siradaki = g === tip ? tum.find((t) => dkOf(t) >= dk) : null;
  return (
    <div className="kart-p" style={{ paddingTop: 0 }}>
      {siradaki && (() => { const kalan = dkOf(siradaki) - dk; const sonraki = tum[tum.indexOf(siradaki) + 1]; return (
        <div className="ortam" style={{ borderRadius: 18, padding: 16, marginBottom: 12, background: 'rgba(255,255,255,.03)', border: '1px solid var(--cizgi)' }}>
          <div className="etiket">Sıradaki sefer{yon?.yon ? ' · ' + yon.yon : ''}</div>
          <div className="row" style={{ alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 4 }}>
            <div className="dev" style={{ fontSize: 48 }}>{kalan < 1 ? 'Şimdi' : kalan < 60 ? <>{kalan}<small>dk</small></> : siradaki}</div>
            <div style={{ textAlign: 'right' }}><div className="deger">{siradaki}</div>{sonraki && <div className="etiket">sonra {sonraki}</div>}</div>
          </div>
          <div className="etiket" style={{ marginTop: 8 }}>Tarifeye göre; trafik ve gecikmeler gösterilmez.</div>
        </div>); })()}
      {(h.calisma || h.isletmeci) && <div className="kucuk mut" style={{ marginBottom: 8 }}>{[h.calisma, h.isletmeci].filter(Boolean).join(' · ')}</div>}
      {!!h.duraklar.length && <div className="col" style={{ gap: 0, margin: '4px 0 12px', maxHeight: 260, overflowY: 'auto' }}>{h.duraklar.map((d, i) => <div key={i} className="row" style={{ gap: 8, fontSize: 13 }}><span style={{ width: 10, display: 'flex', flexDirection: 'column', alignItems: 'center' }}><i style={{ width: 2, height: 8, background: i ? renk : 'transparent' }} /><i style={{ width: 10, height: 10, borderRadius: 5, border: `2px solid ${renk}`, background: i === 0 || i === h.duraklar.length - 1 ? renk : 'var(--kart)' }} /><i style={{ width: 2, height: 8, background: i < h.duraklar.length - 1 ? renk : 'transparent' }} /></span>{d}</div>)}</div>}
      {!!tr.length && <>
        {tr.length > 1 && <div className="row" style={{ gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>{tr.map((x, i) => <button key={i} className="cip" onClick={() => setY(i)} style={i === y ? { background: renk, color: '#0b1220', borderColor: renk } : null}>{x.yon}</button>)}</div>}
        <div className="row" style={{ gap: 8, marginBottom: 8 }}>{Object.keys(GUN_AD).filter((k) => yon?.gun[k]?.length).map((k) => <button key={k} className="cip" onClick={() => setG(k)} style={k === g ? { background: 'var(--ink)', color: 'var(--bg)' } : null}>{GUN_AD[k]}</button>)}</div>
        {saatler.length ? <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>{saatler.map((t) => <span key={t} className="cip" style={{ padding: '4px 8px', fontSize: 12, ...(t === siradaki ? { background: renk, color: '#06222b' } : {}) }}>{t}</span>)}</div>
          : <div className="kucuk mut">{tum.length ? 'Bugün için kalan sefer yok.' : 'Bu gün için sefer yok.'}</div>}
        {gecmis > 0 && <button className="kucuk" style={{ marginTop: 8, color: 'var(--mut)', background: 'none', border: 0, padding: 0 }} onClick={() => setHepsi(true)}>Geçmiş {gecmis} seferi de göster</button>}
      </>}
      {h.kaynak && <a className="kucuk" style={{ display: 'inline-block', marginTop: 8, color: 'var(--mut)' }} href={h.kaynak} target="_blank" rel="noreferrer">Kaynak: {h.kaynakAd || 'açık veri'}</a>}
    </div>
  );
}

function Kan({ id, ad }) {
  const { veri, s, say, islem, demo } = useApp();
  const [telSor, setTelSor] = useState(null); const [tel, setTel] = useState('');
  const katil = (k) => { if (!demo && !s.kanKatil[k.id]) { setTelSor(k); return; } islem.kanKatil(k); if (demo) say(s.kanKatil[k.id] ? 'Katılımın geri alındı' : 'Teşekkürler. Hastane seni arayacak.'); };
  return (
    <div><UstM id={id} ad={ad} />
      <div className="liste">{veri.kan.map((k) => (
        <div key={k.id} className="kart kart-p" style={{ borderColor: k.aciliyet === 'Çok acil' ? 'rgba(255,77,77,.5)' : undefined }}>
          <div className="row"><span className="yuv" style={{ width: 58, height: 58, borderRadius: 18, background: 'rgba(255,77,77,.14)', color: '#ff6b6b', fontWeight: 800, fontSize: 15 }}>{k.grup}</span>
            <div className="grow"><Rozet renk={k.aciliyet === 'Normal' ? '#ffc94d' : '#ff4d4d'}>{k.aciliyet}</Rozet><b style={{ display: 'block', marginTop: 4 }}>{k.hastane}</b><div className="kucuk mut">{k.unite} ünite · {sureYaz(k.saat * 60)} önce · {k.katilan + (s.kanKatil[k.id] ? 1 : 0)} gönüllü</div></div></div>
          <button className={'btn tam ' + (s.kanKatil[k.id] ? 'ikinci' : 'kirmizi')} style={{ marginTop: 12 }} onClick={() => katil(k)}>{s.kanKatil[k.id] ? 'Gönüllüsün · geri al' : 'Bağış için gönüllü ol'}</button>
        </div>))}</div>
      {!veri.kan.length && <Bos ikon="Droplet" baslik="Şu an açık kan çağrısı yok" />}
      <Sheet acik={!!telSor} kapat={() => setTelSor(null)} baslik="Gönüllü ol">
        <div className="form" style={{ padding: 0 }}><p className="kucuk mut">Telefonun yalnızca bu çağrıyı açan hastaneyle paylaşılır.</p>
          <label>Telefon<input type="tel" value={tel} onChange={(e) => setTel(e.target.value)} placeholder="05xx xxx xx xx" /></label>
          <button className="btn kirmizi tam" disabled={tel.replace(/\D/g, '').length < 10} onClick={() => { islem.kanKatil(telSor, tel.trim()); setTelSor(null); }}>Gönüllü ol</button></div>
      </Sheet>
      <p className="kucuk mut pad" style={{ paddingTop: 12 }}>Kan çağrısını yalnızca doğrulanmış hastane ve Kızılay hesapları açabilir. Telefonun yalnızca çağrıyı açan hastaneyle paylaşılır. <Ornek /></p>
    </div>
  );
}

function Gezi({ id, ad }) {
  const { veri } = useApp();
  const [ac, setAc] = useState(null);
  return (<div><UstM id={id} ad={ad} />
    {!veri.gezi.length && <Bos ikon="Mountain" baslik="Gezilecek yerler hazırlanıyor" metin="Liste her hafta açık kaynaklardan kendiliğinden güncellenir." />}
    <div className="liste">{veri.gezi.map((g) => (
      <div key={g.id} className="kart" style={{ overflow: 'hidden' }}>
        <button className="menu-s" style={{ alignItems: 'flex-start' }} onClick={() => setAc(ac === g.id ? null : g.id)}>
          <div className="satir-g" style={{ width: 64, height: 64, borderRadius: 16, flex: 'none' }}><Pic src={g.foto} art={g.art} /></div>
          <div className="grow" style={{ textAlign: 'left' }}><Rozet renk="#4dd4ac">{g.tur || 'Gezilecek yer'}</Rozet><b style={{ display: 'block', marginTop: 4 }}>{g.ad}</b>
            {g.aciklama && <div className="kucuk mut" style={ac === g.id ? null : { display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{g.aciklama}</div>}</div>
        </button>
        {ac === g.id && <div className="row kart-p" style={{ paddingTop: 0, gap: 8 }}>
          {g.lat && <a className="btn kucuk" href={`https://www.google.com/maps/search/?api=1&query=${g.lat},${g.lng}`} target="_blank" rel="noreferrer"><Ikon ad="Navigation" size={15} />Yol tarifi</a>}
          {g.kaynakUrl && <a className="btn ikinci kucuk" href={g.kaynakUrl} target="_blank" rel="noreferrer">{g.kaynak === 'Vikipedi' ? 'Vikipedi\'de oku' : 'Haritada gör'}</a>}
        </div>}
      </div>))}</div>
    {veri.gezi.some((g) => g.kaynak) && <p className="kucuk mut pad" style={{ paddingTop: 12 }}>Yerler OpenStreetMap verisinden (© OpenStreetMap katkıcıları, ODbL), kısa tanıtımlar Vikipedi'den (CC BY-SA) alınır ve haftalık güncellenir.</p>}
  </div>);
}

function Kayip({ id, ad }) {
  const { veri, git, s } = useApp();
  const [k, setK] = useState('Tümü');
  const l = [...(s.ilanlar || []).filter((x) => x.il === s.il && x.tur === 'kayip'), ...veri.kayip].filter((x) => k === 'Tümü' || x.durum === k);
  return (
    <div><UstM id={id} ad={ad} sag={<button className="btn kucuk" onClick={() => git('paylas', { tur: 'kayip' })}><Ikon ad="Plus" size={15} />Bildir</button>} />
      <Ciplar liste={['Tümü', 'Kayıp', 'Bulundu']} deger={k} setDeger={setK} />
      <div className="liste">{l.map((x) => (
        <div key={x.id} className="satir">
          <div className="satir-g"><Pic src={x.foto} art={x.art} /></div>
          <div className="grow"><Rozet renk={x.durum === 'Kayıp' ? '#ffb4a2' : '#2ee59d'}>{x.durum}</Rozet><b style={{ marginTop: 4 }}>{x.baslik}</b><div className="m">{x.yer} · {x.not}</div></div>
          <button className="ib" aria-label="Mesaj" onClick={() => git('sohbet', { id: 'kayip-' + x.id, kisi: x.uid, ad: x.kisi })}><Ikon ad="MessageCircle" size={17} /></button>
        </div>))}</div>
    </div>
  );
}

function Anket({ id, ad }) {
  const { veri, s, islem } = useApp();
  return (
    <div><UstM id={id} ad={ad} />
      {!veri.anketler.length && <Bos ikon="ChartBar" baslik="Şu an açık anket yok" />}
      <div className="liste">{veri.anketler.map((a) => { const oy = s.oylar[a.id]; const top = Math.max(1, a.secenek.reduce((t, [, n]) => t + n, 0) + (oy != null && !veri.canli ? 1 : 0)); return (
        <div key={a.id} className="kart kart-p col">
          <b style={{ fontSize: 16 }}>{a.soru}</b>
          {a.secenek.map(([sec, n], i) => { const say2 = n + (oy === i && !veri.canli ? 1 : 0); const yuzde = Math.round((say2 / top) * 100); return (
            <button key={sec} disabled={oy != null} onClick={() => islem.oy(a, i)} style={{ position: 'relative', textAlign: 'left', padding: '12px 12px', borderRadius: 12, border: '1px solid ' + (oy === i ? 'var(--acc)' : 'var(--cizgi2)'), overflow: 'hidden', opacity: 1 }}>
              {oy != null && <span style={{ position: 'absolute', inset: 0, width: yuzde + '%', background: oy === i ? 'var(--accs)' : 'rgba(255,255,255,.05)' }} />}
              <span style={{ position: 'relative', display: 'flex', justifyContent: 'space-between', fontWeight: 650 }}>{sec}{oy != null && <b>%{yuzde}</b>}</span>
            </button>); })}
          <span className="kucuk mut">{top} oy · her kişi bir kez oy verir</span>
        </div>); })}</div>
    </div>
  );
}
