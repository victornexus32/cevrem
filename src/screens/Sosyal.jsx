import React, { useEffect, useRef, useState } from 'react';
import { useApp } from '../store.jsx';
import { Ikon, Ust, Avatar, Sheet, Bos, Rozet, Ornek } from '../ui.jsx';
import { Pic } from '../art.jsx';
import { IL, ilden } from '../data/iller.js';
import { sureYaz, para } from '../data/ornek.js';
import { sb } from '../supabase.js';
import { hikayeListesi, KisiOnerileri } from './Ana.jsx';
import { MesajlarCanli, SohbetCanli } from './Mesaj.jsx';

const YASAK = ['salak', 'aptal', 'gerizekal', 'şerefsiz', 'serefsiz', 'öldürürüm', 'oldururum', 'geber', 'haysiyetsiz', 'ahmak', 'dangalak', 'pislik', 'it oğlu', 'yavşak'];
export const uygunsuz = (t) => { const k = (t || '').toLocaleLowerCase('tr'); return YASAK.some((y) => k.includes(y)); };

export async function fotoKucult(file, max = 1080) {
  const url = URL.createObjectURL(file);
  const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; });
  const o = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement('canvas'); c.width = Math.round(img.width * o); c.height = Math.round(img.height * o);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
  return c.toDataURL('image/jpeg', 0.8);
}

function tumPostlar(s, veri) { return [...(s.postlar || []).filter((p) => p.il === s.il), ...veri.postlar]; }

export function Kesfet() {
  const { s, veri } = useApp();
  const [g, setG] = useState('akis');
  const l = tumPostlar(s, veri).filter((p) => !(s.gizli || {})[p.id]);
  return (
    <div>
      <Ust baslik="Keşfet" alt={`${ilden(IL[s.il].ad)} fotoğraflar ve check-in'ler`} sag={<div className="sekmeli" style={{ margin: 0, padding: 4 }}>{[['akis', 'Rows3'], ['izgara', 'Grid3x3']].map(([v, ik]) => <button key={v} style={{ padding: '8px 8px' }} className={g === v ? 'on' : ''} onClick={() => setG(v)} aria-label={v}><Ikon ad={ik} size={17} /></button>)}</div>} geriYok />
      <div style={{ paddingTop: 12 }}><KisiOnerileri baslik="Tanıyabileceğin kişiler" /></div>
      {g === 'akis' ? l.map((p) => <Gonderi key={p.id} p={p} />) : <div className="kucukgrid">{l.map((p) => <IzgaraBtn key={p.id} p={p} />)}</div>}
      {!l.length && <Bos ikon="Camera" baslik="Henüz paylaşım yok" metin="Bu ilde ilk fotoğrafı sen paylaş." />}
    </div>
  );
}
function IzgaraBtn({ p }) { const { git } = useApp(); return <button onClick={() => git('post', { id: p.id })}><Pic src={p.foto} art={p.art} /></button>; }

export function Gonderi({ p, tek }) {
  const { s, git, kullanici, isletme, say, islem, veri } = useApp();
  const [menu, setMenu] = useState(false);
  const benimMi = p.uid === 'ben' || (s.benId && p.uid === s.benId);
  const u = kullanici(p.uid); const b = p.isletme && isletme(p.isletme);
  const beg = !!s.begeni[p.id];
  const yorumSay = (p.yorum || 0) + (s.yorumlar[p.id] || []).length;
  const [kalp, setKalp] = useState(false);
  const begen = () => islem.begen(p);
  return (
    <article className="gon">
      <div className="gon-u">
        <button onClick={() => git('profil', { id: p.uid })}><Avatar u={u} size={38} /></button>
        <div className="grow"><b>{u?.ad}</b><span className="kucuk mut">{b ? <button onClick={() => git('isletme', { id: b.id })} style={{ color: 'var(--acc)', fontWeight: 700 }}><Ikon ad="MapPin" size={11} /> {b.ad}</button> : IL[s.il].ad} · {p.t ? sureYaz(Math.max(1, Math.round((Date.now() - p.t) / 60000))) : sureYaz(p.dk)}</span></div>
        <button className="ib" aria-label="Seçenekler" onClick={() => setMenu(true)}><Ikon ad="Ellipsis" size={18} /></button>
      </div>
      <div className="gon-g" style={{ position: 'relative' }} onDoubleClick={() => { if (!beg) begen(); setKalp(true); setTimeout(() => setKalp(false), 700); }}>
        <Pic src={p.foto} art={p.art} />
        {kalp && <Ikon ad="Heart" size={90} color="#fff" style={{ position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%,-50%)', fill: '#fff', filter: 'drop-shadow(0 4px 12px rgba(0,0,0,.5))' }} />}
      </div>
      <div className="gon-a">
        <button onClick={begen} aria-label="Beğen"><Ikon ad="Heart" size={23} color={beg ? '#ff4d6d' : undefined} style={beg ? { fill: '#ff4d6d' } : null} />{p.begeni + (beg ? 1 : 0) - (veri?.benimBegeni?.[p.id] ? 1 : 0)}</button>
        <button onClick={() => git('post', { id: p.id })} aria-label="Yorumlar"><Ikon ad="MessageCircle" size={22} />{yorumSay}</button>
        <button onClick={() => say('Bağlantı kopyalandı')} aria-label="Paylaş"><Ikon ad="Send" size={21} /></button>
        <span className="grow" />
        <button aria-label="Kaydet" onClick={() => say('Kaydedildi')}><Ikon ad="Bookmark" size={21} /></button>
      </div>
      {p.metin && <p className="gon-m"><b>{u?.kadi || u?.ad}</b> {p.metin}</p>}
      {!tek && yorumSay > 0 && <button className="gon-m kucuk mut" onClick={() => git('post', { id: p.id })}>{yorumSay} yorumun tümünü gör</button>}
      <Sheet acik={menu} kapat={() => setMenu(false)}>
        {benimMi
          ? <button className="menu-s" onClick={() => { islem.postSil(p); setMenu(false); if (!s.benId) say('Paylaşım silindi'); }}><Ikon ad="Trash2" size={19} color="var(--bad)" /><b>Paylaşımı sil</b></button>
          : <>
            <button className="menu-s" onClick={() => { islem.sikayet('post', p.id, p.metin); setMenu(false); say('Şikâyetin alındı, içerik senden gizlendi'); }}><Ikon ad="Flag" size={19} color="var(--bad)" /><b>Şikâyet et</b></button>
            <button className="menu-s" onClick={() => { setMenu(false); islem.engelle(p.uid); if (!s.benId) say(u?.ad + ' engellendi'); }}><Ikon ad="Ban" size={19} /><b>{u?.ad} kişisini engelle</b></button>
          </>}
      </Sheet>
    </article>
  );
}

export function PostDetay({ id }) {
  const { s, veri, say, kullanici, islem } = useApp();
  const p = tumPostlar(s, veri).find((x) => x.id === id);
  const [t, setT] = useState('');
  const [canliYorum, setCanliYorum] = useState(null);
  useEffect(() => { if (veri.canli && p) islem.yorumlar(p).then(setCanliYorum); }, [id]); // eslint-disable-line
  if (!p) return <div><Ust baslik="Gönderi" /><Bos baslik="Gönderi bulunamadı" /></div>;
  const ornekYorum = veri.canli ? (canliYorum || []) : p.yorum ? [{ uid: veri.kullanicilar[(p.begeni % 7) + 1]?.id, m: 'Çok güzel olmuş!' }, { uid: veri.kullanicilar[(p.begeni % 5)]?.id, m: 'Neresi burası?' }] : [];
  const yorumlar = [...ornekYorum, ...(s.yorumlar[p.id] || [])];
  const gonder = (e) => {
    e.preventDefault(); if (!t.trim()) return;
    if (uygunsuz(t)) { say('Bu yorum hakaret ya da tehdit içerdiği için gönderilmedi.'); return; }
    islem.yorum(p, t.trim()).then((ok) => { if (ok && veri.canli) islem.yorumlar(p).then(setCanliYorum); }); setT('');
  };
  return (
    <div>
      <Ust baslik="Gönderi" />
      <Gonderi p={p} tek />
      <div className="pad col" style={{ gap: 16, paddingTop: 8 }}>
        {yorumlar.map((y, i) => { const u = kullanici(y.uid) || { ad: y.ad }; return <div key={i} className="row" style={{ alignItems: 'flex-start' }}><Avatar u={u} size={32} /><div><b className="kucuk">{u?.ad}</b><div style={{ fontSize: 15 }}>{y.m}</div></div></div>; })}
        {!yorumlar.length && <p className="mut kucuk">İlk yorumu sen yaz.</p>}
      </div>
      <form className="alt-bar row" onSubmit={gonder}><input value={t} onChange={(e) => setT(e.target.value)} placeholder="Yorum yaz…" aria-label="Yorum" /><button className="ib" style={{ background: 'var(--acc)' }} aria-label="Gönder"><Ikon ad="ArrowUp" size={19} color="#fff" /></button></form>
      <p className="kucuk mut pad">Hakaret, tehdit ve taciz içeren yorumlar gönderilmeden engellenir.</p>
    </div>
  );
}

export function Paylas({ tur = 'gonderi', isletme: bid }) {
  const { s, set, git, sekme, geri, say, isletme, ekran, islem, demo, girisGerek } = useApp();
  const [gonderiyor, setGonderiyor] = useState(false);
  const isl = bid || ekran.isletme;
  const [foto, setFoto] = useState(null);
  const [metin, setMetin] = useState(''); const [fiyat, setFiyat] = useState(''); const [ek, setEk] = useState(''); const [durum, setDurum] = useState('Kayıp');
  const [yuk, setYuk] = useState(false);
  const [t, setT] = useState(tur);
  const sec = async (e) => { const f = e.target.files?.[0]; if (!f) return; if (!f.type.startsWith('image/')) { say('Yalnızca fotoğraf paylaşılabilir. Video desteklenmez.'); return; } setYuk(true); try { setFoto(await fotoKucult(f)); } catch { say('Fotoğraf açılamadı'); } setYuk(false); };
  const BAS = { gonderi: 'Fotoğraf paylaş', hikaye: 'Hikâye ekle', pazar: 'Pazar ilanı', kariyer: 'İş ilanı', kayip: 'Kayıp / Bulundu' };
  const paylas = async () => {
    if (uygunsuz(metin)) { say('Metin uygunsuz ifade içeriyor.'); return; }
    if (!demo) {
      if (girisGerek('Paylaşmak için giriş yap.')) return;
      setGonderiyor(true); const ok = await islem.paylas({ tur: t, foto, metin, fiyat, ek, durum, isletme: isl }); setGonderiyor(false);
      if (!ok) return; say(t === 'hikaye' ? 'Hikâyen 24 saat görünecek' : 'Paylaşıldı');
      if (t === 'gonderi') sekme('kesfet'); else if (t === 'hikaye') sekme('ana'); else geri(); return;
    }
    const id = 'my' + Date.now(); const il = s.il; const now = Date.now();
    if (t === 'gonderi') set((o) => ({ postlar: [{ id, il, uid: 'ben', foto, metin, begeni: 0, yorum: 0, t: now, isletme: isl || null }, ...o.postlar] }));
    if (t === 'hikaye') set((o) => ({ hikayeler: [{ id, il, uid: 'ben', foto, metin, t: now }, ...o.hikayeler] }));
    if (t === 'pazar') set((o) => ({ ilanlar: [{ id, il, tur: 'pazar', foto, baslik: metin, fiyat: Number(fiyat) || 0, aciklama: ek, ilce: 'Merkez', gun: 0 }, ...o.ilanlar] }));
    if (t === 'kariyer') set((o) => ({ ilanlar: [{ id, il, tur: 'kariyer', foto, pozisyon: metin, firma: ek || s.ben.ad, tip: 'Tam zamanlı', maas: fiyat ? para(fiyat) : 'Görüşülür', ilce: 'Merkez', art: 'ofis' }, ...o.ilanlar] }));
    if (t === 'kayip') set((o) => ({ ilanlar: [{ id, il, tur: 'kayip', foto, baslik: metin, durum, not: ek, yer: 'Merkez', kisi: s.ben.ad, art: 'kedi' }, ...o.ilanlar] }));
    say(t === 'hikaye' ? 'Hikâyen 24 saat görünecek' : 'Paylaşıldı');
    if (t === 'gonderi') sekme('kesfet'); else if (t === 'hikaye') sekme('ana'); else geri();
  };
  const fotoZorunlu = t === 'gonderi' || t === 'hikaye';
  const hazir = (!fotoZorunlu || foto) && (t === 'hikaye' || metin.trim()) && !yuk && !gonderiyor;
  return (
    <div>
      <Ust baslik={BAS[t]} alt={`${IL[s.il].ad} · ${isl ? isletme(isl)?.ad + ' check-in' : 'yalnızca fotoğraf'}`} />
      {['gonderi', 'hikaye'].includes(tur) && <div className="sekmeli">{[['gonderi', 'Gönderi'], ['hikaye', 'Hikâye']].map(([v, l]) => <button key={v} className={t === v ? 'on' : ''} onClick={() => setT(v)}>{l}</button>)}</div>}
      <div className="form" style={{ paddingTop: 8 }}>
        <label className="foto-sec" style={t === 'hikaye' ? { aspectRatio: '9/14' } : null}>
          {foto ? <img src={foto} alt="Seçilen fotoğraf" /> : <span className="col" style={{ alignItems: 'center', gap: 8 }}><Ikon ad={yuk ? 'Loader' : 'ImagePlus'} size={34} />{yuk ? 'Hazırlanıyor…' : 'Fotoğraf seç'}<small className="mut">{fotoZorunlu ? 'Video paylaşılamaz' : 'İsteğe bağlı'}</small></span>}
          <input type="file" accept="image/*" onChange={sec} aria-label="Fotoğraf seç" />
        </label>
        {t === 'kayip' && <div className="sekmeli" style={{ margin: 0 }}>{['Kayıp', 'Bulundu'].map((v) => <button key={v} className={durum === v ? 'on' : ''} onClick={() => setDurum(v)}>{v}</button>)}</div>}
        <label>{{ gonderi: 'Açıklama', hikaye: 'Hikâyeye yazı (isteğe bağlı)', pazar: 'Başlık', kariyer: 'Pozisyon', kayip: 'Ne kayboldu / bulundu?' }[t]}
          {t === 'gonderi' ? <textarea value={metin} onChange={(e) => setMetin(e.target.value)} placeholder="Bir şeyler yaz…" /> : <input value={metin} onChange={(e) => setMetin(e.target.value)} />}</label>
        {(t === 'pazar' || t === 'kariyer') && <label>{t === 'pazar' ? 'Fiyat (₺)' : 'Maaş (₺, boş bırakılabilir)'}<input inputMode="numeric" value={fiyat} onChange={(e) => setFiyat(e.target.value.replace(/\D/g, ''))} /></label>}
        {['pazar', 'kariyer', 'kayip'].includes(t) && <label>{t === 'kariyer' ? 'İşyeri adı' : 'Açıklama'}<input value={ek} onChange={(e) => setEk(e.target.value)} /></label>}
        <p className="kucuk mut">Paylaşım yalnızca {IL[s.il].ad} ekranında görünür. Topluluk kurallarına aykırı içerik kaldırılır.</p>
        <button className="btn tam" disabled={!hazir} onClick={paylas}>{gonderiyor ? 'Yükleniyor…' : 'Paylaş'}</button>
      </div>
    </div>
  );
}

export function HikayeGor({ liste, i: ilk, kapat }) {
  const { set, git } = useApp();
  const [i, setI] = useState(ilk); const [p, setP] = useState(0);
  const h = liste[i];
  useEffect(() => { if (!h) { kapat(); return; } set((o) => ({ okundu: { ...o.okundu, [h.id]: 1 } })); setP(0); const t = setInterval(() => setP((x) => { if (x >= 100) { setI((k) => k + 1); return 0; } return x + 2; }), 100); return () => clearInterval(t); }, [i]); // eslint-disable-line
  if (!h) return null;
  return (
    <div className="hv" role="dialog" aria-label="Hikâye">
      <div className="hv-i">
        <Pic src={h.foto} art={h.art} />
        <div className="hv-c">{liste.map((_, j) => <i key={j}><b style={{ width: j < i ? '100%' : j === i ? p + '%' : 0 }} /></i>)}</div>
        <div className="hv-u"><Avatar u={h.kim} size={34} /><b className="grow">{h.kim?.ad}</b><button className="ib" aria-label="Kapat" onClick={kapat}><Ikon ad="X" size={20} /></button></div>
        <button className="hv-sol" aria-label="Önceki" onClick={() => setI(Math.max(0, i - 1))} />
        <button className="hv-sag" aria-label="Sonraki" onClick={() => setI(i + 1)} />
        {h.metin && <div className="hv-m">{h.metin}</div>}
        {h.kim?.isletme && <button className="btn" style={{ position: 'absolute', zIndex: 4, left: 16, right: 16, bottom: 'calc(90px + var(--alt))' }} onClick={() => { kapat(); git('isletme', { id: h.kim.isletme }); }}>Vitrine git</button>}
      </div>
    </div>
  );
}

export function Profil({ id }) {
  const { s, veri, git, kullanici, islem, demo, oturum, profil, yonetici } = useApp();
  const ben = !id || id === 'ben' || id === s.benId;
  const [sayi, setSayi] = useState(null);
  useEffect(() => { if (!demo) { const k = ben ? s.benId : id; if (k) sb.rpc('follow_counts', { p: k }).then(({ data }) => setSayi(data)); } }, [id, s.benId]); // eslint-disable-line
  const u = kullanici(ben ? 'ben' : id);
  const [duz, setDuz] = useState(false); const [f, setF] = useState(s.ben);
  const postlar = tumPostlar(s, veri).filter((p) => p.uid === (ben ? (s.benId || 'ben') : id));
  if (ben && !demo && !oturum) return (<div><Ust baslik="Profil" geriYok sag={<button className="ib" aria-label="Ayarlar" onClick={() => git('ayarlar')}><Ikon ad="Settings" size={19} /></button>} />
    <Bos ikon="CircleUser" baslik="Çevrem'e katıl" metin="Fotoğraf ve hikâye paylaşmak, sipariş vermek ve mesajlaşmak için giriş yap."><button className="btn" onClick={() => git('giris')}>Giriş yap ya da kayıt ol</button></Bos></div>);
  if (!u) return <div><Ust baslik="Profil" /><Bos baslik="Kişi bulunamadı" /></div>;
  const takip = !!s.takip[u.id];
  return (
    <div>
      <Ust baslik={ben ? 'Profilim' : u.ad} sag={ben && <button className="ib" aria-label="Ayarlar" onClick={() => git('ayarlar')}><Ikon ad="Settings" size={19} /></button>} geriYok={ben} />
      <div className="row" style={{ alignItems: 'flex-start', gap: 0 }}>
      <div className="pad grow" style={{ paddingTop: 16, paddingRight: ben ? 8 : 16 }}>
        <div className="row" style={{ gap: 16 }}>
          <Avatar u={u} size={84} halka />
          <div className="grow row" style={{ justifyContent: 'space-around', textAlign: 'center' }}>
            {[[postlar.length, 'gönderi'], [demo ? (ben ? 0 : 120 + postlar.length * 13) : sayi?.followers ?? '—', 'takipçi'], [demo ? (ben ? Object.keys(s.takip).length : 87) : sayi?.following ?? '—', 'takip']].map(([n, l]) => <div key={l}><b style={{ fontSize: 20 }}>{n}</b><div className="kucuk mut">{l}</div></div>)}
          </div>
        </div>
        <h2 style={{ fontSize: 17, marginTop: 12 }}>{u.ad}</h2>
        <p className="kucuk mut">@{u.kadi} · {IL[s.il].ad}</p>
        {(ben ? s.ben.bio : '') && <p style={{ marginTop: 8 }}>{s.ben.bio}</p>}
        <div className="row" style={{ marginTop: 16, gap: 8 }}>
          {ben ? <button className="btn ikinci kucuk grow" onClick={() => { setF(s.ben); setDuz(true); }}>Profili düzenle</button>
            : <><button className={'btn kucuk grow' + (takip ? ' ikinci' : '')} onClick={() => islem.takip(u.id)}>{takip ? 'Takiptesin' : 'Takip et'}</button><button className="btn ikinci kucuk grow" onClick={() => git('sohbet', { id: u.id, kisi: u.id, ad: u.ad })}>Mesaj</button></>}
        </div>
      </div>
      {ben && <nav className="pr-ray" aria-label="Kısa yollar">
        {[['ShoppingBag', 'Siparişler', () => git('siparislerim')], ['Store', demo || profil?.role === 'business' ? 'İşletme' : 'İşletme ekle', () => git('panel')], ...(yonetici ? [['ShieldCheck', 'Yönetim', () => git('yonetim')]] : []), ['MapPinned', 'İl', () => git('ilsec')]].map(([ik, t, f2]) => (
          <button key={t} onClick={f2} aria-label={t}><span className="cam-ib"><Ikon ad={ik} size={19} /></span>{t}</button>))}
      </nav>}
      </div>
      <div style={{ height: 18 }} />
      {postlar.length ? <div className="kucukgrid">{postlar.map((p) => <IzgaraBtn key={p.id} p={p} />)}</div> : <Bos ikon="Camera" baslik={ben ? 'İlk fotoğrafını paylaş' : 'Henüz paylaşım yok'}>{ben && <button className="btn kucuk" onClick={() => git('paylas', { tur: 'gonderi' })}>Paylaş</button>}</Bos>}
      <Sheet acik={duz} kapat={() => setDuz(false)} baslik="Profili düzenle">
        <div className="form" style={{ padding: 0 }}>
          <label>Ad<input value={f.ad} onChange={(e) => setF({ ...f, ad: e.target.value })} /></label>
          <label>Kullanıcı adı<input value={f.kadi} onChange={(e) => setF({ ...f, kadi: e.target.value.toLowerCase().replace(/[^a-z0-9._]/g, '') })} /></label>
          <label>Hakkında<textarea value={f.bio} onChange={(e) => setF({ ...f, bio: e.target.value })} style={{ minHeight: 70 }} /></label>
          <button className="btn tam" onClick={() => { islem.profilKaydet(f); setDuz(false); }}>Kaydet</button>
        </div>
      </Sheet>
    </div>
  );
}

export function Mesajlar() { return useApp().demo ? <MesajlarDemo /> : <MesajlarCanli />; }
export function Sohbet(p) { return useApp().demo ? <SohbetDemo {...p} /> : <SohbetCanli {...p} />; }

function MesajlarDemo() {
  const { s, veri, git, kullanici } = useApp();
  const ornek = [{ id: veri.kullanicilar[1].id, ad: veri.kullanicilar[1].ad, son: 'Akşam meydanda mısın?', dk: 14 }, { id: 'isl-' + veri.isletmeler[0].id, ad: veri.isletmeler[0].ad, son: 'Siparişiniz yola çıktı, afiyet olsun', dk: 95 }];
  const benim = Object.entries(s.mesajlar).map(([k, v]) => ({ id: k, ad: v.ad, son: v.liste[v.liste.length - 1]?.m, dk: Math.max(1, Math.round((Date.now() - v.liste[v.liste.length - 1]?.t) / 60000)) }));
  const l = [...benim, ...ornek.filter((o) => !s.mesajlar[o.id])];
  return (
    <div><Ust baslik="Mesajlar" geriYok />
      <div className="liste" style={{ paddingTop: 12 }}>{l.map((c) => (
        <button key={c.id} className="satir" onClick={() => git('sohbet', { id: c.id, ad: c.ad })}>
          <Avatar u={kullanici(c.id) || { ad: c.ad, renk: '#5ec2ff' }} size={48} />
          <div className="grow"><b>{c.ad}</b><div className="m" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.son}</div></div>
          <span className="kucuk mut">{sureYaz(c.dk)}</span>
        </button>))}</div>
    </div>
  );
}

function SohbetDemo({ id }) {
  const { s, set, ekran, say } = useApp();
  const ad = ekran.ad || s.mesajlar[id]?.ad || 'Sohbet';
  const [t, setT] = useState('');
  const l = s.mesajlar[id]?.liste || [];
  const son = useRef();
  useEffect(() => { son.current?.scrollIntoView({ block: 'end' }); }, [l.length]);
  const gonder = (e) => { e.preventDefault(); if (!t.trim()) return; if (uygunsuz(t)) { say('Mesaj hakaret ya da tehdit içerdiği için gönderilmedi.'); return; } set((o) => ({ mesajlar: { ...o.mesajlar, [id]: { ad, liste: [...(o.mesajlar[id]?.liste || []), { m: t.trim(), t: Date.now(), ben: 1 }] } } })); setT(''); };
  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100dvh' }}>
      <Ust baslik={ad} alt="Hakaret ve tehdit içeren mesajlar engellenir" />
      <div className="pad col grow" style={{ paddingTop: 16, gap: 8 }}>
        {!l.length && <p className="kucuk mut" style={{ textAlign: 'center' }}>{ad} ile ilk mesajını yaz.</p>}
        {l.map((m, i) => <div key={i} style={{ alignSelf: m.ben ? 'flex-end' : 'flex-start', maxWidth: '78%', background: m.ben ? 'linear-gradient(135deg,#ff8a3d,#ff6a4d)' : 'var(--kart2)', padding: '8px 12px', borderRadius: 18, borderBottomRightRadius: m.ben ? 6 : 18 }}>{m.m}</div>)}
        <div ref={son} />
      </div>
      <form className="alt-bar row" onSubmit={gonder}><input value={t} onChange={(e) => setT(e.target.value)} placeholder="Mesaj yaz…" aria-label="Mesaj" /><button className="ib" style={{ background: 'var(--acc)' }} aria-label="Gönder"><Ikon ad="ArrowUp" size={19} color="#fff" /></button></form>
    </div>
  );
}
