import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../store.jsx';
import { Ikon, Ust, Bolum, Rozet, Puan, Ornek, Ara, Avatar, Bos } from '../ui.jsx';
import { Art, Pic } from '../art.jsx';
import { MODUL, ANASAYFA_KISAYOL } from '../data/moduller.js';
import { IL, ilde } from '../data/iller.js';
import { tarihYaz, para, sureYaz } from '../data/ornek.js';
import { BuyukPano } from './Reklam.jsx';
import { Gonderi } from './Sosyal.jsx';

export function aktifPanolar(s) {
  const bugun = new Date(); bugun.setHours(12);
  return (s.panolar[s.il] || []).filter((p) => p.durum === 'yayinda' && new Date(p.baslangic) <= bugun && bugun < new Date(new Date(p.baslangic).getTime() + p.gun * 864e5));
}

export function hikayeListesi(s, veri, kullanici, isletme) {
  const benim = (s.hikayeler || []).filter((h) => h.il === s.il && Date.now() - h.t < 864e5).map((h) => ({ ...h, benim: true, kim: kullanici('ben') }));
  const diger = veri.hikayeler.map((h) => ({ ...h, benim: !!s.benId && h.uid === s.benId, kim: h.bid ? { ad: isletme(h.bid)?.ad || 'İşletme', renk: '#ff8a3d', isletme: h.bid } : kullanici(h.uid) || { ad: 'Kullanıcı' } }));
  return [...benim, ...diger];
}

export default function Ana() {
  const { s, veri, moduller, git, kullanici, isletme } = useApp();
  const il = IL[s.il];
  const acik = moduller.filter((m) => m.acik && MODUL[m.id]);
  const kisayol = acik.slice(0, ANASAYFA_KISAYOL);
  const hik = hikayeListesi(s, veri, kullanici, isletme);
  const [q, setQ] = useState('');
  const benimHik = hik.filter((h) => h.benim);
  const sofra = veri.isletmeler.filter((b) => b.tur === 'sofra');
  return (
    <div>
      <div className="ana-ust">
        <button className="il-cip" onClick={() => git('ilsec')} aria-label="İl değiştir"><span className="plaka">{il.kod}</span><b>{il.ad}</b><Ikon ad="ChevronDown" size={16} color="var(--mut)" /></button>
        <div className="grow" />
        <button className="ib" aria-label="İlin haritası" onClick={() => git('harita')}><Ikon ad="Map" size={19} /></button>
        <button className="ib" aria-label="Ara" onClick={() => git('ara', { q: '' })}><Ikon ad="Search" size={19} /></button>
        <button className="ib" aria-label="Bildirimler" onClick={() => git('bildirim')}><Ikon ad="Bell" size={19} /><span className="nokta">3</span></button>
      </div>

      <div className="hs hik-ray">
        <button className="hik" onClick={() => (benimHik.length ? window.__hikaye({ liste: benimHik, i: 0 }) : git('paylas', { tur: 'hikaye' }))}>
          <span className={'hik-h' + (benimHik.length ? '' : ' gor')} style={{ position: 'relative' }}>
            <span className="hik-i">{benimHik[0] ? <Pic src={benimHik[0].foto} art={benimHik[0].art} /> : <Avatar u={kullanici('ben')} size={56} />}</span>
            <span style={{ position: 'absolute', right: -2, bottom: -2, width: 22, height: 22, borderRadius: 11, background: 'var(--acc)', display: 'grid', placeItems: 'center', border: '2px solid var(--bg)' }}><Ikon ad="Plus" size={13} sw={3} color="#fff" /></span>
          </span><span>Hikâyen</span>
        </button>
        {hik.filter((h) => !h.benim).map((h, i, arr) => (
          <button key={h.id} className="hik" onClick={() => window.__hikaye({ liste: arr, i })}>
            <span className={'hik-h' + (s.okundu[h.id] ? ' gor' : '')}><span className="hik-i"><Pic src={h.foto} art={h.art} /></span></span>
            <span>{h.kim?.ad?.split(' ')[0]}</span>
          </button>
        ))}
      </div>

      <form className="sor" onSubmit={(e) => { e.preventDefault(); git('ara', { q }); }}>
        <Ikon ad="Sparkles" size={18} color="var(--acc)" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`${ilde(il.ad)} ne arıyorsun? Kahve, kuaför, iş…`} aria-label="Ara" />
        <button className="git" aria-label="Ara"><Ikon ad="ArrowUp" size={18} sw={2.4} /></button>
      </form>

      <div className="izgara">
        {kisayol.map((m) => <ModulBtn key={m.id} m={m} />)}
        <button className="mod" onClick={() => git('tum')}><span className="mod-k" style={{ '--c': '#9aa3b8' }}><Ikon ad="LayoutGrid" size={22} /></span>Tümü{acik.length > kisayol.length && <Rozet renk="#9aa3b8">+{acik.length - kisayol.length}</Rozet>}</button>
      </div>

      <BuyukPano />
      <TakipAkisi />
      {veri.eczaneler.length > 0 && <Bolum baslik="Bu gece nöbetçi eczaneler" onTum={() => git('modul', { id: 'eczane' })}>
        <div className="liste">{veri.eczaneler.slice(0, 2).map((e) => (
          <div key={e.id} className="satir"><span className="yuv" style={{ background: 'rgba(46,229,157,.12)', color: 'var(--ok)' }}><Ikon ad="Cross" size={20} /></span>
            <div className="grow"><b>{e.ad}</b><div className="m">{e.ilce}{e.mesafe ? ` · ${e.mesafe} km` : ''}</div></div>
            <a className="ib" href={'tel:' + e.tel.replace(/\D/g, '')} aria-label="Ara"><Ikon ad="Phone" size={17} /></a></div>))}
        </div>
      </Bolum>}

      {veri.kampanyalar.length > 0 && <Bolum baslik="Öne çıkan kampanyalar" onTum={() => git('modul', { id: 'kampanya' })}>
        <div className="hs">{veri.kampanyalar.slice(0, 6).map((k) => <KampanyaKart key={k.id} k={k} genis />)}</div>
      </Bolum>}

      {sofra.length > 0 && <Bolum baslik="Sofra'da bugün" onTum={() => git('modul', { id: 'sofra' })}>
        <div className="hs">{sofra.slice(0, 10).map((b) => <VitrinKart key={b.id} b={b} />)}</div>
      </Bolum>}

      {veri.etkinlikler.length > 0 && <Bolum baslik="Bu hafta etkinlikler" onTum={() => git('modul', { id: 'etkinlik' })}>
        <div className="liste">{veri.etkinlikler.slice(0, 3).map((e) => <EtkinlikSatir key={e.id} e={e} />)}</div>
      </Bolum>}

      {!veri.canli && <p className="kucuk mut" style={{ textAlign: 'center', padding: '24px 16px 4px' }}>Bu önizlemedeki işletme, ilan ve haberler örnektir.</p>}
      {veri.canli && !veri.isletmeler.length && <div className="kart kart-p" style={{ margin: '24px 16px 0' }}><b>{il.ad} ekranı yeni açıldı</b><p className="kucuk mut" style={{ marginTop: 4 }}>İşletmeni ücretsiz ekle ya da ilk fotoğrafı sen paylaş.</p><div className="row" style={{ marginTop: 8, gap: 8 }}><button className="btn kucuk" onClick={() => git('panel')}>İşletme ekle</button><button className="btn ikinci kucuk" onClick={() => git('paylas', { tur: 'gonderi' })}>Fotoğraf paylaş</button></div></div>}
    </div>
  );
}

// Ana sayfa akışı: yalnızca takip ettiğin kişilerin ve senin paylaşımların, en yeni üstte.
function TakipAkisi() {
  const { s, veri, git, kullanici, islem } = useApp();
  const [kac, setKac] = useState(5);
  const benId = s.benId || 'ben';
  const zaman = (p) => p.t || Date.now() - (p.dk || 0) * 60000;
  const tum = [...(s.postlar || []).filter((p) => p.il === s.il), ...veri.postlar].filter((p) => !(s.gizli || {})[p.id]);
  const akis = tum.filter((p) => p.uid === benId || p.uid === 'ben' || s.takip[p.uid]).sort((x, y) => zaman(y) - zaman(x)).slice(0, 40);
  // takip önerisi: bu ilde paylaşım yapan ama takip etmediğin kişiler
  const oneri = [...new Set(tum.map((p) => p.uid))].filter((id) => id && id !== benId && id !== 'ben' && !s.takip[id]).map((id) => kullanici(id)).filter(Boolean).slice(0, 10);
  return (
    <section style={{ marginTop: 24 }}>
      <div className="row pad" style={{ justifyContent: 'space-between', marginBottom: 12 }}>
        <h2 style={{ fontSize: 20, letterSpacing: '-.02em' }}>Takip ettiklerin</h2>
        <button className="kucuk" style={{ color: 'var(--acc)', fontWeight: 700 }} onClick={() => git('paylas', { tur: 'gonderi' })}>Paylaş</button>
      </div>
      {oneri.length > 0 && akis.length < 6 && <>
        <div className="etiket pad" style={{ marginBottom: 8 }}>Takip edebileceğin kişiler</div>
        <div className="hs" style={{ paddingBottom: 16 }}>{oneri.map((u) => (
          <div key={u.id} className="kart" style={{ width: 132, padding: 12, textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
            <button onClick={() => git('profil', { id: u.id })}><Avatar u={u} size={56} /></button>
            <b style={{ fontSize: 13, maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{u.ad}</b>
            <button className="btn kucuk tam" onClick={() => islem.takip(u.id)}>Takip et</button>
          </div>))}</div>
      </>}
      {akis.length ? <>{akis.slice(0, kac).map((p) => <Gonderi key={p.id} p={p} />)}{akis.length > kac && <div className="pad" style={{ paddingBottom: 8 }}><button className="btn ikinci tam" onClick={() => setKac(kac + 10)}>Daha fazla paylaşım</button></div>}</>
        : <div className="kart kart-p row" style={{ margin: '0 16px', gap: 12 }}>
          <span className="yuv" style={{ color: 'var(--acc)' }}><Ikon ad="Users" size={18} /></span>
          <div className="grow kucuk mut">Takip ettiğin kişilerin fotoğrafları burada görünür.</div>
          <button className="btn kucuk" onClick={() => git('paylas', { tur: 'gonderi' })}>Paylaş</button>
        </div>}
    </section>
  );
}

export function ModulBtn({ m }) {
  const { git } = useApp();
  const d = MODUL[m.id];
  return (
    <button className="mod" onClick={() => git('modul', { id: m.id })}>
      <span className="mod-k" style={{ '--c': d.renk }}><Ikon ad={d.ikon} size={23} /></span>
      {m.ad || d.ad}
      {d.rozet && <Rozet renk={d.renk}>{d.rozet}</Rozet>}
    </button>
  );
}

export function KampanyaKart({ k, genis }) {
  const { git, isletme, s } = useApp();
  const b = isletme(k.bid);
  return (
    <button className="kk" style={genis ? { width: 168 } : null} onClick={() => git('kampanya', { id: k.id })}>
      <Pic src={k.foto} art={k.art} />
      <div className="ets"><Rozet renk={k.tip === 'damga' ? '#c77dff' : '#ff5c7a'}><Ikon ad={k.tip === 'damga' ? 'Stamp' : 'Ticket'} size={11} />{k.tip === 'damga' ? 'Damga' : 'Kupon'}</Rozet>{s.kuponlar[k.id] && <Rozet renk="var(--ok)">Kullanıldı</Rozet>}</div>
      <div className="kk-m"><small>{b?.ad}</small><b>{k.tip === 'damga' ? `${k.damga}+1` : `%${k.oran}`}</b><small>Son gün: {tarihYaz(k.son)}</small></div>
    </button>
  );
}

export function VitrinKart({ b }) {
  const { git } = useApp();
  return (
    <button className="vk" onClick={() => git('isletme', { id: b.id })}>
      <div className="vk-g"><Pic src={b.foto} art={b.art} /><div className="ets">{b.sponsor ? <Rozet renk="var(--sari)"><Ikon ad="TrendingUp" size={11} />Öne çıkan</Rozet> : <span />}{b.puan && <Rozet renk="#fff"><Puan p={b.puan} /></Rozet>}</div></div>
      <div className="vk-m"><b>{b.ad}</b><span className="kucuk mut">{b.kategori}{b.mesafe && <><span className="ayrac" />{b.mesafe} km</>}{b.sure && <><span className="ayrac" />{b.sure}</>}{b.ilce && !b.mesafe && <><span className="ayrac" />{b.ilce}</>}</span></div>
    </button>
  );
}

export function EtkinlikSatir({ e }) {
  const { git } = useApp();
  const d = new Date(e.tarih);
  return (
    <button className="satir" onClick={() => git('detay', { tur: 'etkinlik', id: e.id })}>
      <div className="satir-g" style={{ position: 'relative' }}><Pic src={e.foto} art={e.art} /><span style={{ position: 'absolute', left: 6, top: 6, background: 'rgba(0,0,0,.65)', borderRadius: 9, padding: '4px 8px', textAlign: 'center', lineHeight: 1.05 }}><b style={{ fontSize: 15 }}>{d.getDate()}</b><small style={{ fontSize: 10, display: 'block' }}>{d.toLocaleDateString('tr-TR', { month: 'short' })}</small></span></div>
      <div className="grow"><span className="kucuk" style={{ color: MODUL.etkinlik.renk, fontWeight: 800 }}>{e.tur}</span><b>{e.ad}</b><div className="m">{e.yer} · {e.saat}</div></div>
      <span className="kucuk" style={{ fontWeight: 800 }}>{e.fiyat ? para(e.fiyat) : 'Ücretsiz'}</span>
    </button>
  );
}

export function TumModuller() {
  const { moduller } = useApp();
  const acik = moduller.filter((m) => m.acik && MODUL[m.id]);
  const gruplar = [...new Set(acik.map((m) => MODUL[m.id].grup))];
  return (
    <div>
      <Ust baslik="Tüm bölümler" alt={`${acik.length} bölüm`} />
      {gruplar.map((g) => (
        <section key={g}><div className="bolge-b">{g}</div>
          <div className="liste">{acik.filter((m) => MODUL[m.id].grup === g).map((m) => <ModulSatir key={m.id} m={m} />)}</div>
        </section>))}
    </div>
  );
}

function ModulSatir({ m }) {
  const { git } = useApp(); const d = MODUL[m.id];
  return (
    <button className="satir" onClick={() => git('modul', { id: m.id })}>
      <span className="mod-k" style={{ '--c': d.renk, width: 46, height: 46, borderRadius: 15 }}><Ikon ad={d.ikon} size={21} /></span>
      <div className="grow"><b>{m.ad || d.ad}</b><div className="m">{d.aciklama}</div></div>
      <Ikon ad="ChevronRight" size={18} color="var(--mut)" />
    </button>
  );
}

export function Arama({ q: ilk = '' }) {
  const { veri, git, moduller } = useApp();
  const [q, setQ] = useState(ilk);
  const n = (t) => (t || '').toLocaleLowerCase('tr');
  const sonuc = useMemo(() => {
    if (!q.trim()) return null;
    const k = n(q);
    const acik = new Set(moduller.filter((m) => m.acik).map((m) => m.id));
    const r = [];
    veri.isletmeler.forEach((b) => (n(b.ad).includes(k) || n(b.kategori).includes(k) || (b.menu || []).some((x) => n(x.ad).includes(k))) && acik.has(b.tur) && r.push({ t: 'isletme', id: b.id, b: b.ad, a: `${MODUL[b.tur].ad} · ${b.kategori}`, art: b.art }));
    veri.kariyer.forEach((x) => acik.has('kariyer') && (n(x.pozisyon).includes(k) || n(x.firma).includes(k) || k.includes('iş')) && r.push({ t: 'kariyer', id: x.id, b: x.pozisyon, a: x.firma, art: x.art }));
    veri.etkinlikler.forEach((x) => acik.has('etkinlik') && (n(x.ad).includes(k) || n(x.tur).includes(k)) && r.push({ t: 'etkinlik', id: x.id, b: x.ad, a: x.yer, art: x.art }));
    veri.haberler.forEach((x) => acik.has('haber') && n(x.baslik).includes(k) && r.push({ t: 'haber', id: x.id, b: x.baslik, a: x.kaynak, art: x.art }));
    veri.pazar.forEach((x) => acik.has('pazar') && n(x.baslik).includes(k) && r.push({ t: 'pazar', id: x.id, b: x.baslik, a: para(x.fiyat), art: x.art }));
    veri.ustalar.forEach((x) => acik.has('usta') && n(x.alan).includes(k) && r.push({ t: 'usta', id: x.id, b: `${x.alan}: ${x.ad}`, a: x.ilce, art: 'usta' }));
    veri.eczaneler.forEach((x) => acik.has('eczane') && (n(x.ad).includes(k) || k.includes('eczane')) && r.push({ t: 'eczane', id: x.id, b: x.ad, a: 'Nöbetçi · ' + x.ilce, art: 'eczane' }));
    moduller.forEach((m) => m.acik && n(m.ad).includes(k) && r.unshift({ t: 'modul', id: m.id, b: m.ad, a: MODUL[m.id].aciklama }));
    return r;
  }, [q, veri, moduller]);
  const ac = (x) => (x.t === 'isletme' ? git('isletme', { id: x.id }) : x.t === 'modul' ? git('modul', { id: x.id }) : ['usta', 'eczane'].includes(x.t) ? git('modul', { id: x.t }) : git('detay', { tur: x.t, id: x.id }));
  const oneri = ['Kahve', 'Kuaför', 'Kebap', 'Garson', 'Konser', 'Eczane', 'Okey', 'Elektrikçi'];
  return (
    <div>
      <Ust baslik="Ara" alt="Bu ildeki işletme, ilan, etkinlik ve haberler" />
      <Ara deger={q} setDeger={setQ} yer="Ne arıyorsun?" />
      {!sonuc && <div className="ciplar hs" style={{ flexWrap: 'wrap' }}>{oneri.map((o) => <button key={o} className="cip" onClick={() => setQ(o)}>{o}</button>)}</div>}
      {sonuc && <div className="liste">{sonuc.length ? sonuc.map((x) => (
        <button key={x.t + x.id} className="satir" onClick={() => ac(x)}>
          {x.art ? <div className="satir-g" style={{ width: 52, height: 52 }}><Art kind={x.art} /></div> : <span className="mod-k" style={{ '--c': MODUL[x.id].renk, width: 52, height: 52 }}><Ikon ad={MODUL[x.id].ikon} /></span>}
          <div className="grow"><b>{x.b}</b><div className="m">{x.a}</div></div>
        </button>)) : <p className="mut">Sonuç yok. Başka bir kelime dene.</p>}</div>}
    </div>
  );
}

export function Bildirimler() {
  const { veri, git } = useApp();
  if (veri.canli) return <div><Ust baslik="Bildirimler" /><Bos ikon="Bell" baslik="Henüz bildirim yok" metin="Takip ettiğin işletmelerin kampanyaları, kan çağrıları ve yaklaşan etkinlikler burada görünür." /></div>;
  const l = [
    ['TicketPercent', '#ff5c7a', `${veri.isletmeler[4].ad} yeni bir kupon yayınladı`, 'kampanya', veri.kampanyalar[2]?.id, 12],
    ['Droplet', '#ff4d4d', `${veri.kan[1].grup} kan çağrısı: ${veri.kan[1].hastane}`, 'kan', null, 45],
    ['Ticket', '#c77dff', `${veri.etkinlikler[0].ad} yaklaşıyor`, 'etkinlik', veri.etkinlikler[0].id, 180]
  ];
  return (
    <div><Ust baslik="Bildirimler" />
      <div className="liste">{l.map(([ik, c, t, tur, id, dk], i) => (
        <button key={i} className="satir" onClick={() => (tur === 'kampanya' ? git('kampanya', { id }) : tur === 'kan' ? git('modul', { id: 'kan' }) : git('detay', { tur, id }))}>
          <span className="mod-k" style={{ '--c': c, width: 44, height: 44, borderRadius: 14 }}><Ikon ad={ik} size={19} /></span>
          <div className="grow"><b style={{ fontSize: 15 }}>{t}</b><div className="m">{sureYaz(dk)} önce</div></div>
        </button>))}</div>
      <p className="kucuk mut pad" style={{ paddingTop: 16 }}>Bildirimleri Ayarlar'dan bölüm bölüm kapatabilirsin.</p>
    </div>
  );
}
