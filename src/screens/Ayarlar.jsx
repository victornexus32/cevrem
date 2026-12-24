import React, { useState } from 'react';
import { useApp } from '../store.jsx';
import { Ikon, Ust, Sheet } from '../ui.jsx';
import { DOCS, DOC_ORDER } from '../legal.js';
import { MODUL } from '../data/moduller.js';
import { IL } from '../data/iller.js';
import { sb } from '../supabase.js';
import { errText } from '../lib.js';
import { Capacitor } from '@capacitor/core';

async function jsonKaydet(ad, metin) {
  if (Capacitor.isNativePlatform()) {
    const [{ Filesystem, Directory, Encoding }, { Share }] = await Promise.all([import('@capacitor/filesystem'), import('@capacitor/share')]);
    const { uri } = await Filesystem.writeFile({ path: ad, data: metin, directory: Directory.Cache, encoding: Encoding.UTF8 });
    await Share.share({ title: ad, files: [uri] });
  } else {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([metin], { type: 'application/json' })); a.download = ad; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
}

export default function Ayarlar() {
  const { s, set, git, oturum, cikis, demo, platform, uid, say } = useApp();
  const verilerimiIndir = async () => {
    const { data, error } = await sb.rpc('my_data');
    if (error) return say(errText(error));
    const al = (p) => p.then((r) => r.data || []);
    const [ilan, basvuru, kampanya, kan, anket] = await Promise.all([
      al(sb.from('ilanlar').select('*').eq('author_id', uid)), al(sb.from('basvurular').select('*').eq('user_id', uid)),
      al(sb.from('kampanya_kullanim').select('*').eq('user_id', uid)), al(sb.from('kan_gonullu').select('*').eq('user_id', uid)), al(sb.from('anket_oylari').select('*').eq('user_id', uid))
    ]);
    try { await jsonKaydet('cevrem-verilerim.json', JSON.stringify({ ...(data || {}), ilanlar: ilan, basvurular: basvuru, kampanya_kullanimi: kampanya, kan_bagisi_gonullulugu: kan, anket_oylari: anket }, null, 2)); } catch { /* paylaşım kapatıldı */ }
  };
  const [iletisim, setIletisim] = useState(false);
  const bild = s.bildirim || {};
  return (
    <div>
      <Ust baslik="Ayarlar" />
      <div className="bolge-b">Şehir</div>
      <div className="kart" style={{ margin: '0 16px' }}><button className="menu-s" onClick={() => git('ilsec')}><span className="plaka">{s.il}</span><b className="grow">{IL[s.il]?.ad}</b><span className="kucuk mut">Değiştir</span><Ikon ad="ChevronRight" size={18} color="var(--mut)" /></button></div>
      <div className="bolge-b">Bildirimler</div>
      <div className="kart" style={{ margin: '0 16px' }}>
        {['kampanya', 'kan', 'etkinlik', 'haber', 'eczane'].map((id) => (
          <div key={id} className="menu-s"><span className="yuv" style={{ color: MODUL[id].renk }}><Ikon ad={MODUL[id].ikon} size={18} /></span><b className="grow">{MODUL[id].ad}</b>
            <button className={'anahtar' + (bild[id] !== false ? ' on' : '')} aria-label={MODUL[id].ad + ' bildirimleri'} onClick={() => set((o) => ({ bildirim: { ...(o.bildirim || {}), [id]: (o.bildirim || {})[id] === false } }))} /></div>))}
        <div className="menu-s kucuk mut">Günde en fazla 2 bildirim gelir, 22:00 ile 09:00 arası bildirim gönderilmez.</div>
      </div>
      <div className="bolge-b">Yasal metinler</div>
      <div className="kart" style={{ margin: '0 16px' }}>{DOC_ORDER.map((id) => <button key={id} className="menu-s" onClick={() => git('yasal', { id })}><Ikon ad="FileText" size={18} color="var(--mut)" /><b className="grow">{DOCS[id].title}</b><Ikon ad="ChevronRight" size={18} color="var(--mut)" /></button>)}</div>
      <div className="bolge-b">Hesap</div>
      <div className="kart" style={{ margin: '0 16px' }}>
        <button className="menu-s" onClick={() => setIletisim(true)}><Ikon ad="MessageCircle" size={18} /><b className="grow">Bize ulaş</b></button>
        {!demo && (oturum ? <button className="menu-s" onClick={cikis}><Ikon ad="LogOut" size={18} /><b className="grow">Çıkış yap</b></button> : <button className="menu-s" onClick={() => git('giris')}><Ikon ad="LogIn" size={18} /><b className="grow">Giriş yap</b></button>)}
        {!demo && oturum && <button className="menu-s" onClick={verilerimiIndir}><Ikon ad="Download" size={18} /><b className="grow">Verilerimi indir</b></button>}
        <button className="menu-s" onClick={() => git('hesap-sil')}><Ikon ad="Trash2" size={18} color="var(--bad)" /><b className="grow" style={{ color: 'var(--bad)' }}>Hesabımı sil</b></button>
      </div>
      <p className="kucuk mut" style={{ textAlign: 'center', padding: 20 }}>Çevrem {demo ? 'önizleme' : ''} 2.0{platform?.email ? ` · ${platform.email}` : ''}</p>
      <Sheet acik={iletisim} kapat={() => setIletisim(false)} baslik="Bize ulaş"><Iletisim bitti={() => setIletisim(false)} /></Sheet>
    </div>
  );
}

function Iletisim({ bitti }) {
  const { say, oturum } = useApp();
  const [k, setK] = useState('destek'); const [ep, setEp] = useState(oturum?.user?.email || ''); const [t, setT] = useState('');
  return (<div className="form" style={{ padding: 0 }}>
    <label>Konu<select value={k} onChange={(e) => setK(e.target.value)}>{[['destek', 'Destek'], ['kvkk', 'Kişisel verilerim (KVKK)'], ['icerik', 'Uygunsuz içerik'], ['fikri', 'Telif / marka'], ['isletme', 'İşletme ve reklam'], ['diger', 'Diğer']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
    <label>E-posta<input type="email" value={ep} onChange={(e) => setEp(e.target.value)} /></label>
    <label>Mesajın<textarea value={t} onChange={(e) => setT(e.target.value)} /></label>
    <button className="btn tam" disabled={t.trim().length < 10 || !/^\S+@\S+\.\S+$/.test(ep)} onClick={async () => { const { error } = await sb.rpc('send_support', { p_topic: k, p_email: ep, p_text: t }); if (error) say(errText(error)); else { say('Mesajın alındı, e-postayla dönüş yapacağız'); bitti(); } }}>Gönder</button>
  </div>);
}

export function YasalGovde({ id, p }) {
  const d = DOCS[id]; if (!d) return null;
  return (<div className="col" style={{ gap: 10, fontSize: 14.5, lineHeight: 1.6 }}>
    {d.body(p).map(([t, x], i) => t === 'h' ? <h3 key={i} style={{ fontSize: 16, marginTop: 8 }}>{x}</h3> : t === 'ul' ? <ul key={i} style={{ margin: 0, paddingLeft: 20 }}>{x.map((y, j) => <li key={j}>{y}</li>)}</ul> : <p key={i}>{x}</p>)}
  </div>);
}

export function Yasal({ id }) {
  const { platform } = useApp();
  const d = DOCS[id];
  if (!d) return <div><Ust baslik="Yasal" /></div>;
  return (<div><Ust baslik={d.title} /><div className="pad" style={{ paddingTop: 14 }}><YasalGovde id={id} p={platform} /></div><div style={{ height: 30 }} /></div>);
}
