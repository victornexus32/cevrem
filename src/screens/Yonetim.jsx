import React, { useMemo, useState } from 'react';
import { useApp, varsayilanModuller } from '../store.jsx';
import { Ikon, Ust, Rozet, Bos } from '../ui.jsx';
import { Pic } from '../art.jsx';
import { MODUL, PANO_PAKETLERI, PANO_KAPASITE, ANA_PANO } from '../data/moduller.js';
import { ILLER, IL, TR_OUTLINE } from '../data/iller.js';
import { ornekIl, para, tarihYaz } from '../data/ornek.js';
import { panoDoluluk, DurumRozet, yerel } from './Panel.jsx';
import { YonetimCanli } from './YonetimCanli.jsx';

// Önizleme için illerin reklam doluluğu (gerçekte satışlardan hesaplanır)
function ornekDoluluk(kod) { const n = (Number(kod) * 37) % 10; return n < 5 ? 'musait' : n < 8 ? 'rezerve' : 'dolu'; }
const RENK = { musait: '#2ee59d', rezerve: '#ffc94d', dolu: '#ff5c7a' };

export default function Yonetim() { return useApp().demo ? <YonetimDemo /> : <YonetimCanli />; }

function YonetimDemo() {
  const { s } = useApp();
  const [il, setIl] = useState(s.il);
  const [t, setT] = useState('genel');
  return (
    <div>
      <Ust baslik="Yönetim paneli" alt="Her il ayrı yönetilir" />
      <div className="pad" style={{ paddingTop: 10 }}>
        <select value={il} onChange={(e) => setIl(e.target.value)} aria-label="Yönetilen il">{ILLER.map((i) => <option key={i.kod} value={i.kod}>{i.kod} · {i.ad}</option>)}</select>
      </div>
      <div className="hs ciplar" style={{ paddingTop: 12 }}>{[['genel', 'Genel', 'Map'], ['modul', 'Modüller', 'LayoutGrid'], ['reklam', 'Reklamlar', 'Megaphone'], ['moder', 'Moderasyon', 'ShieldAlert'], ['gelir', 'Gelir', 'Wallet'], ['fiyat', 'Fiyatlar', 'Tags'], ['haber', 'Haber kaynakları', 'Rss']].map(([v, l, ik]) => <button key={v} className={'cip' + (t === v ? ' on' : '')} onClick={() => setT(v)} style={{ display: 'flex', gap: 6, alignItems: 'center' }}><Ikon ad={ik} size={15} />{l}</button>)}</div>
      {t === 'genel' && <Genel il={il} setIl={setIl} />}
      {t === 'modul' && <Moduller il={il} />}
      {t === 'reklam' && <Reklamlar il={il} />}
      {t === 'moder' && <Moderasyon il={il} />}
      {t === 'gelir' && <Gelir il={il} />}
      {t === 'fiyat' && <Fiyatlar il={il} />}
      {t === 'haber' && <HaberKaynak il={il} />}
    </div>
  );
}

function Harita({ secili, setIl, durum }) {
  const W = 400, H = 190;
  const minX = 25.6, maxX = 45, minY = 35.7, maxY = 42.2;
  const px = (lng) => ((lng - minX) / (maxX - minX)) * W;
  const py = (lat) => H - ((lat - minY) / (maxY - minY)) * H;
  const yol = TR_OUTLINE.map(([x, y], i) => `${i ? 'L' : 'M'}${px(x).toFixed(1)} ${py(y).toFixed(1)}`).join('') + 'Z';
  return (
    <div className="kart kart-p harita">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Türkiye illeri reklam doluluğu">
        <path d={yol} fill="rgba(255,255,255,.04)" stroke="rgba(255,255,255,.15)" strokeWidth="1" />
        {ILLER.map((i) => { const d = durum(i.kod); return (
          <g key={i.kod} onClick={() => setIl(i.kod)} style={{ cursor: 'pointer' }}>
            <circle cx={px(i.lng)} cy={py(i.lat)} r={i.kod === secili ? 7 : 4.6} fill={RENK[d]} opacity={i.kod === secili ? 1 : 0.85} stroke={i.kod === secili ? '#fff' : 'none'} strokeWidth="1.5" />
            {i.kod === secili && <text x={px(i.lng)} y={py(i.lat) - 11} textAnchor="middle" fontSize="11" fontWeight="800" fill="#fff">{i.ad}</text>}
          </g>); })}
      </svg>
      <div className="lejant"><span><i style={{ background: RENK.musait }} />Müsait</span><span><i style={{ background: RENK.rezerve }} />Onay bekliyor</span><span><i style={{ background: RENK.dolu }} />Dolu</span></div>
    </div>
  );
}

function Genel({ il, setIl }) {
  const { s, kapasite } = useApp();
  const v = useMemo(() => ornekIl(il), [il]);
  const bugun = panoDoluluk(s, il, new Date());
  const bekleyen = (s.panolar[il] || []).filter((p) => p.durum === 'onay').length;
  const durum = (k) => { const l = s.panolar[k] || []; if (l.some((p) => p.durum === 'onay')) return 'rezerve'; if (l.length && panoDoluluk(s, k, new Date()) >= (s.ayar[k]?.kapasite ?? PANO_KAPASITE)) return 'dolu'; return l.length ? 'musait' : ornekDoluluk(k); };
  return (<>
    <Harita secili={il} setIl={setIl} durum={durum} />
    <div style={{ height: 12 }} />
    <div className="kpi">
      <div><small>{IL[il].ad} · kullanıcı</small><b>{(1200 + Number(il) * 137).toLocaleString('tr-TR')}</b><em>+%6 bu hafta</em></div>
      <div><small>İşletme</small><b>{v.isletmeler.length}</b><em>{v.isletmeler.filter((b) => b.sponsor).length} öne çıkan</em></div>
      <div><small>Bugün yayında pano</small><b>{bugun}/{kapasite}</b><em>{bekleyen} onay bekliyor</em></div>
      <div><small>Açık şikâyet</small><b>{(s.sikayetler || []).filter((x) => x.il === il && !x.karar).length + 2}</b><em>3'te otomatik gizleme</em></div>
    </div>
    <p className="kucuk mut pad" style={{ paddingTop: 10 }}>Haritada bir ile dokununca o ilin paneline geçersin. Rakamlar önizleme için örnektir.</p>
  </>);
}

function Moduller({ il }) {
  const { s, set, say } = useApp();
  const l = s.ayar[il]?.moduller || varsayilanModuller();
  const kaydet = (yeni) => set((o) => ({ ayar: { ...o.ayar, [il]: { ...(o.ayar[il] || {}), moduller: yeni } } }));
  const tas = (i, d) => { const y = [...l]; const j = i + d; if (j < 0 || j >= y.length) return; [y[i], y[j]] = [y[j], y[i]]; kaydet(y); };
  return (<>
    <p className="pad kucuk mut" style={{ paddingBottom: 10 }}>{l.filter((m) => m.acik).length}/{l.length} bölüm açık. İlk 14 açık bölüm ana sayfada kısayol olarak görünür. Kapatılan bölüm uygulamadan ve aramadan birlikte kalkar.</p>
    <div className="liste">{l.map((m, i) => { const d = MODUL[m.id]; return (
      <div key={m.id} className="satir" style={{ opacity: m.acik ? 1 : 0.55 }}>
        <div className="col" style={{ gap: 2 }}><button aria-label="Yukarı" onClick={() => tas(i, -1)}><Ikon ad="ChevronUp" size={17} /></button><button aria-label="Aşağı" onClick={() => tas(i, 1)}><Ikon ad="ChevronDown" size={17} /></button></div>
        <span className="mod-k" style={{ '--c': d.renk, width: 42, height: 42, borderRadius: 14 }}><Ikon ad={d.ikon} size={19} /></span>
        <div className="grow"><input value={m.ad} onChange={(e) => kaydet(l.map((x) => (x.id === m.id ? { ...x, ad: e.target.value } : x)))} aria-label="Görünen ad" style={{ padding: '7px 10px', fontSize: 14 }} /><div className="m" style={{ marginTop: 3 }}>{i < 14 && m.acik ? 'Ana sayfada · ' : ''}{d.grup}</div></div>
        <button className={'anahtar' + (m.acik ? ' on' : '')} aria-label={m.acik ? 'Kapat' : 'Aç'} onClick={() => kaydet(l.map((x) => (x.id === m.id ? { ...x, acik: !x.acik } : x)))} />
      </div>); })}</div>
    <div className="pad row" style={{ paddingTop: 14, gap: 8 }}>
      <button className="btn ikinci kucuk grow" onClick={() => kaydet(varsayilanModuller())}>Varsayılana dön</button>
      <button className="btn kucuk grow" onClick={() => { set((o) => { const a = { ...o.ayar }; ILLER.forEach((x) => { a[x.kod] = { ...(a[x.kod] || {}), moduller: l }; }); return { ayar: a }; }); say('Bu düzen 81 ile uygulandı'); }}>81 ile uygula</button>
    </div>
  </>);
}

function Reklamlar({ il }) {
  const { s, set, isletme, kapasite, say } = useApp();
  const v = useMemo(() => ornekIl(il), [il]);
  const l = (s.panolar[il] || []).slice().reverse();
  const karar = (p, d) => { set((o) => ({ panolar: { ...o.panolar, [il]: o.panolar[il].map((x) => (x.id === p.id ? { ...x, durum: d } : x)) } })); say(d === 'yayinda' ? 'Reklam yayına alındı' : 'Reddedildi, ödeme iade edilecek'); };
  const gunler = Array.from({ length: 14 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() + i); return d; });
  return (<>
    <div className="kart kart-p" style={{ margin: '0 16px' }}>
      <b>Önümüzdeki 14 gün · pano doluluğu</b>
      <div className="cubuk" style={{ marginTop: 14, marginBottom: 24, height: 90 }}>{gunler.map((d, i) => { const n = panoDoluluk(s, il, d); return <div key={i} style={{ height: Math.max(6, (n / kapasite) * 100) + '%', background: n >= kapasite ? 'var(--bad)' : n ? 'linear-gradient(var(--acc),rgba(255,138,61,.3))' : 'var(--cizgi2)' }}><span>{d.getDate()}</span></div>; })}</div>
      <div className="kucuk mut">Günde en fazla {kapasite} pano. Ana ekran panosu haftada tek.</div>
    </div>
    <div className="bolge-b">Talepler ve yayındakiler</div>
    {l.length ? <div className="liste">{l.map((p) => { const b = isletme(p.bid) || v.isletmeler.find((x) => x.id === p.bid); return (
      <div key={p.id} className="kart kart-p col">
        <div className="row"><div className="satir-g" style={{ width: 56, height: 56 }}><Pic src={p.foto} art={b?.art} /></div><div className="grow"><b>{p.baslik}</b><div className="kucuk mut">{b?.ad} · {p.ana ? 'Ana ekran panosu' : 'Reklam panosu'}</div><div className="kucuk mut">{tarihYaz(p.baslangic)} · {p.gun} gün · {para(p.tutar)}</div></div><DurumRozet d={p.durum} /></div>
        {p.durum === 'onay' && <div className="row"><button className="btn yesil kucuk grow" onClick={() => karar(p, 'yayinda')}>Onayla</button><button className="btn ikinci kucuk grow" onClick={() => karar(p, 'red')}>Reddet</button></div>}
      </div>); })}</div> : <Bos ikon="Megaphone" baslik="Bu ilde reklam talebi yok" metin="İşletme panelinden bir pano talebi gönder, burada onaylayabilirsin." />}
  </>);
}

function Moderasyon({ il }) {
  const { s, set, say } = useApp();
  const v = useMemo(() => ornekIl(il), [il]);
  const ornek = [
    { id: 'o1', il, tur: 'Yorum', ozet: 'Hakaret içeren yorum (otomatik engellendi)', kim: v.kullanicilar[3].ad, neden: 'Hakaret', t: Date.now() - 36e5, sayi: 3 },
    { id: 'o2', il, tur: 'Pazar ilanı', ozet: 'Satışı yasak ürün şüphesi', kim: v.kullanicilar[5].ad, neden: 'Yasak ürün', t: Date.now() - 72e5, sayi: 1 }
  ];
  const l = [...(s.sikayetler || []).filter((x) => x.il === il), ...ornek.filter((o) => !(s.karar || {})[o.id])].filter((x) => !(s.karar || {})[x.id]);
  const karar = (x, k) => { set((o) => ({ karar: { ...(o.karar || {}), [x.id]: k } })); say(k); };
  return (<>
    <p className="pad kucuk mut" style={{ paddingBottom: 10 }}>Üç ayrı şikâyet alan içerik incelenene kadar kendiliğinden gizlenir. Yaptırımlar kademelidir: uyarı, süreli susturma, süreli ya da kalıcı yasak.</p>
    {l.length ? <div className="liste">{l.map((x) => (
      <div key={x.id} className="kart kart-p col">
        <div className="row"><Rozet renk="var(--bad)">{x.neden}</Rozet><span className="kucuk mut grow">{x.tur} · {x.kim}</span>{x.sayi && <span className="kucuk mut">{x.sayi} şikâyet</span>}</div>
        <div>{x.ozet || 'İçerik'}</div>
        <div className="row" style={{ flexWrap: 'wrap', gap: 6 }}>{['İçerik kaldırıldı', 'Kullanıcı uyarıldı', '7 gün susturuldu', 'Kalıcı yasaklandı', 'Şikâyet reddedildi'].map((k) => <button key={k} className="btn ikinci kucuk" onClick={() => karar(x, k)}>{k.split(' ')[0] === 'Şikâyet' ? 'Reddet' : k.replace(/ (kaldırıldı|uyarıldı|susturuldu|yasaklandı)$/, (m) => ({ ' kaldırıldı': ' kaldır', ' uyarıldı': ' uyar', ' susturuldu': ' sustur', ' yasaklandı': ' yasakla' })[m])}</button>)}</div>
      </div>))}</div> : <Bos ikon="ShieldCheck" baslik="Kuyruk boş" />}
  </>);
}

function Gelir({ il }) {
  const { s } = useApp();
  const top = (k) => (s.panolar[k] || []).filter((p) => p.durum === 'yayinda').reduce((a, p) => a + p.tutar, 0);
  const ornek = (k) => ((Number(k) * 7919) % 40) * 1499 + (Number(k) % 3 === 0 ? 49900 : 0);
  const iller = ILLER.map((i) => ({ ...i, g: top(i.kod) + ornek(i.kod) })).sort((a, b) => b.g - a.g);
  const max = iller[0].g;
  const bu = iller.find((i) => i.kod === il);
  const pano = (s.panolar[il] || []).filter((p) => p.durum === 'yayinda' && !p.ana).reduce((a, p) => a + p.tutar, 0) + ornek(il) - (Number(il) % 3 === 0 ? 49900 : 0);
  const ana = (s.panolar[il] || []).filter((p) => p.durum === 'yayinda' && p.ana).reduce((a, p) => a + p.tutar, 0) + (Number(il) % 3 === 0 ? 49900 : 0);
  return (<>
    <div className="kpi">
      <div><small>{IL[il].ad} · bu ay</small><b>{para(bu.g)}</b><em>reklam geliri</em></div>
      <div><small>Türkiye · bu ay</small><b>{para(iller.reduce((a, i) => a + i.g, 0))}</b><em>81 il</em></div>
    </div>
    <div className="kart kart-p col" style={{ margin: '12px 16px 0' }}>
      <b>{IL[il].ad} · kanala göre</b>
      {[['Reklam panoları', pano, '#ff8a3d'], ['Ana ekran panosu', ana, '#ffc94d'], ['Öne çıkarma', 0, '#5ec2ff']].map(([a, n, c]) => <div key={a}><div className="row kucuk"><span className="grow">{a}</span><b>{para(n)}</b></div><div className="cubuk-yatay"><b style={{ width: (bu.g ? (n / bu.g) * 100 : 0) + '%', background: c }} /></div></div>)}
    </div>
    <div className="bolge-b">En çok gelir getiren iller</div>
    <div className="kart kart-p col" style={{ margin: '0 16px' }}>{iller.slice(0, 8).map((i) => <div key={i.kod}><div className="row kucuk"><span className="plaka" style={{ fontSize: 9.5 }}>{i.kod}</span><span className="grow">{i.ad}</span><b>{para(i.g)}</b></div><div className="cubuk-yatay" style={{ marginTop: 4 }}><b style={{ width: (i.g / max) * 100 + '%', background: 'var(--acc)' }} /></div></div>)}</div>
    <p className="kucuk mut pad" style={{ paddingTop: 10 }}>Rakamlar önizleme için örnektir; onayladığın reklamlar da eklenir.</p>
  </>);
}

function Fiyatlar({ il }) {
  const { s, set, say } = useApp();
  const a = s.ayar[il] || {};
  const [f, setF] = useState({ p1: a.pano?.[1] ?? PANO_PAKETLERI[0].fiyat, p3: a.pano?.[3] ?? PANO_PAKETLERI[1].fiyat, p7: a.pano?.[7] ?? PANO_PAKETLERI[2].fiyat, ana: a.anaPano ?? ANA_PANO.fiyat, kap: a.kapasite ?? PANO_KAPASITE, one: a.oneFiyat ?? '' });
  const yeni = () => ({ pano: { 1: +f.p1, 3: +f.p3, 7: +f.p7 }, anaPano: +f.ana, kapasite: +f.kap, oneFiyat: f.one === '' ? null : +f.one });
  const kaydet = (hepsi) => { set((o) => { const ay = { ...o.ayar }; (hepsi ? ILLER.map((x) => x.kod) : [il]).forEach((k) => { ay[k] = { ...(ay[k] || {}), ...yeni() }; }); return { ayar: ay }; }); say(hepsi ? '81 ile uygulandı' : IL[il].ad + ' fiyatları kaydedildi'); };
  const alan = (k, l) => <label>{l}<input inputMode="numeric" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value.replace(/\D/g, '') })} /></label>;
  return (<div className="form">
    <p className="kucuk mut">Uygulamada ücretli olan yalnızca bunlar. Fiyatlar il il ayrı belirlenebilir.</p>
    {alan('p1', 'Reklam panosu · 1 gün (₺)')}{alan('p3', 'Reklam panosu · 3 gün (₺)')}{alan('p7', 'Reklam panosu · 7 gün (₺)')}
    {alan('ana', 'Ana ekran panosu · haftalık (₺)')}{alan('kap', 'Bir günde en fazla pano')}
    {alan('one', 'Öne çıkarma (₺) · boş bırakılırsa satışa kapalı')}
    <div className="row" style={{ gap: 8 }}><button className="btn ikinci grow" onClick={() => kaydet(true)}>81 ile uygula</button><button className="btn grow" onClick={() => kaydet(false)}>{IL[il].ad} için kaydet</button></div>
  </div>);
}

function HaberKaynak({ il }) {
  const { say } = useApp();
  const ad = IL[il].ad;
  const l = [[`${ad} Valiliği duyuruları`, 'Resmi'], [`${ad} Belediyesi haberleri`, 'Resmi'], ['Yerel haber sitesi (RSS)', 'Eklenecek'], ['Yerel gazete (RSS)', 'Eklenecek']];
  return (<>
    <p className="pad kucuk mut" style={{ paddingBottom: 10 }}>Sistem bu kaynakların RSS akışını 15 dakikada bir okur. Başlık, kısa özet ve bağlantı gösterilir; haberin tamamı ve fotoğrafları kopyalanmaz.</p>
    <div className="liste">{l.map(([a, d]) => <div key={a} className="satir"><span className="yuv" style={{ color: '#4dd4ac' }}><Ikon ad="Rss" size={18} /></span><div className="grow"><b>{a}</b><div className="m">Adres girilmedi</div></div><Rozet renk={d === 'Resmi' ? '#4dd4ac' : '#ffc94d'}>{d}</Rozet></div>)}</div>
    <div className="pad" style={{ paddingTop: 12 }}><button className="btn ikinci tam" onClick={() => say('Kaynak ekleme canlı sürümde açılacak')}><Ikon ad="Plus" size={16} />Kaynak ekle</button></div>
  </>);
}
