import React, { useState } from 'react';
import { useApp } from '../store.jsx';
import { Ikon, Ust, Sheet } from '../ui.jsx';
import { DOCS, DOC_ORDER } from '../legal.js';
import { MODUL } from '../data/moduller.js';
import { IL } from '../data/iller.js';

export default function Ayarlar() {
  const { s, set, git, say } = useApp();
  const [sil, setSil] = useState(false);
  const bild = s.bildirim || {};
  return (
    <div>
      <Ust baslik="Ayarlar" />
      <div className="bolge-b">Şehir</div>
      <div className="kart" style={{ margin: '0 16px' }}><button className="menu-s" onClick={() => git('ilsec')}><span className="plaka">{s.il}</span><b className="grow">{IL[s.il].ad}</b><span className="kucuk mut">Değiştir</span><Ikon ad="ChevronRight" size={18} color="var(--mut)" /></button></div>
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
        <button className="menu-s" onClick={() => say('Verilerin hazırlanıp e-postana gönderilecek (canlı sürümde)')}><Ikon ad="Download" size={18} /><b className="grow">Verilerimin kopyasını iste</b></button>
        <button className="menu-s" onClick={() => setSil(true)}><Ikon ad="Trash2" size={18} color="var(--bad)" /><b className="grow" style={{ color: 'var(--bad)' }}>Hesabımı sil</b></button>
      </div>
      <p className="kucuk mut" style={{ textAlign: 'center', padding: 20 }}>Çevrem · önizleme sürümü 2.0</p>
      <Sheet acik={sil} kapat={() => setSil(false)} baslik="Hesabını silmek istiyor musun?">
        <p className="mut" style={{ marginBottom: 14 }}>Profilin, paylaşımların, yorumların ve mesajların kalıcı olarak silinir. Siparişlerin yasal süre boyunca kişisel bilgilerin çıkarılarak saklanır. Bu işlem geri alınamaz.</p>
        <button className="btn kirmizi tam" onClick={() => { localStorage.removeItem('cevrem2'); location.reload(); }}>Hesabımı kalıcı olarak sil</button>
        <button className="btn ikinci tam" style={{ marginTop: 8 }} onClick={() => setSil(false)}>Vazgeç</button>
      </Sheet>
    </div>
  );
}

export function Yasal({ id }) {
  const d = DOCS[id];
  if (!d) return <div><Ust baslik="Yasal" /></div>;
  return (
    <div><Ust baslik={d.title} />
      <div className="pad col" style={{ paddingTop: 14, gap: 10, fontSize: 14.5, lineHeight: 1.6 }}>
        {d.body(null).map(([t, x], i) => t === 'h' ? <h3 key={i} style={{ fontSize: 16, marginTop: 8 }}>{x}</h3> : t === 'ul' ? <ul key={i} style={{ margin: 0, paddingLeft: 20 }}>{x.map((y, j) => <li key={j}>{y}</li>)}</ul> : <p key={i}>{x}</p>)}
      </div>
      <div style={{ height: 30 }} />
    </div>
  );
}
