import React, { useEffect, useState } from 'react';
import qrcode from 'qrcode-generator';
import { useApp } from '../store.jsx';
import { Ikon, Ust, Rozet, Bos } from '../ui.jsx';
import { Art, Pic } from '../art.jsx';
import { tarihYaz } from '../data/ornek.js';

function QR({ veri }) {
  const q = qrcode(0, 'M'); q.addData(veri); q.make();
  const n = q.getModuleCount(); const k = [];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) k.push(`M${x} ${y}h1v1h-1z`);
  return <div className="qr"><svg viewBox={`-1 -1 ${n + 2} ${n + 2}`} shapeRendering="crispEdges" aria-label="QR kod"><path d={k.join('')} fill="#0a0c12" /></svg></div>;
}

export function KampanyaDetay({ id }) {
  const { veri, s, set, isletme, git, say, islem, demo, oturum } = useApp();
  const [kod, setKod] = useState(null);
  const k = veri.kampanyalar.find((x) => x.id === id);
  const [sn, setSn] = useState(30);
  useEffect(() => { const t = setInterval(() => setSn((x) => (x <= 1 ? 30 : x - 1)), 1000); return () => clearInterval(t); }, []);
  useEffect(() => { if (sn === 30 && k) islem.qrKod(k).then(setKod); }, [sn, k?.id, oturum]); // eslint-disable-line
  if (!k) return <div><Ust baslik="Kampanya" /><Bos baslik="Kampanya bulunamadı" /></div>;
  const b = isletme(k.bid) || {};
  const n = s.damga[k.id] || 0;
  const damgala = () => { set((o) => ({ damga: { ...o.damga, [k.id]: (o.damga[k.id] || 0) >= k.damga ? 0 : (o.damga[k.id] || 0) + 1 } })); say(n + 1 >= k.damga ? 'Kart doldu, bir sonraki bedava!' : 'Damga eklendi'); };
  return (
    <div>
      <div className="kapak" style={{ height: 210 }}><Pic src={k.foto} art={k.art} /></div>
      <Ust seffaf />
      <div className="ism" style={{ marginTop: -40 }}>
        <Rozet renk={k.tip === 'damga' ? '#c77dff' : '#ff5c7a'}>{k.tip === 'damga' ? 'Dijital damga kartı' : 'QR kupon'}</Rozet>
        <h1 style={{ fontSize: 28, marginTop: 8, letterSpacing: '-.02em' }}>{k.baslik}</h1>
        <button className="kucuk mut" onClick={() => git('isletme', { id: b.id })}>{b?.ad} · Son gün {tarihYaz(k.son)} <Ikon ad="ChevronRight" size={13} /></button>
      </div>
      <div className="pad col" style={{ gap: 16, paddingTop: 18 }}>
        {k.tip === 'damga' && <div className="kart kart-p">
          <div className="row" style={{ marginBottom: 12 }}><b className="grow">Kartın</b><b style={{ color: 'var(--acc)' }}>{n}/{k.damga}</b></div>
          <div className="damgalar">{Array.from({ length: k.damga }, (_, i) => <span key={i} className={'damga' + (i < n ? ' dolu' : '')}>{i < n ? <Ikon ad="Coffee" size={18} /> : i + 1}</span>)}</div>
          <p className="kucuk mut" style={{ marginTop: 10 }}>{k.damga - n > 0 ? `${k.damga - n} damga sonra bir tane bedava.` : 'Kartın doldu, kasada söyle.'}</p>
        </div>}
        <div className="kart kart-p" style={{ textAlign: 'center' }}>
          <b>Kasada okut</b><p className="kucuk mut" style={{ margin: '4px 0 14px' }}>Kod her 30 saniyede yenilenir, ekran görüntüsüyle kullanılamaz.</p>
          {kod ? <QR veri={kod} /> : <button className="btn" onClick={() => git('giris')}>Kodu görmek için giriş yap</button>}
          <div className="sayac" style={{ maxWidth: 220, margin: '12px auto 0' }}><b style={{ width: (sn / 30) * 100 + '%' }} /></div>
          <div className="kucuk mut" style={{ marginTop: 6 }}>{sn} sn</div>
        </div>
        {!demo ? null : k.tip === 'damga' ? <button className="btn ikinci" onClick={damgala}>Önizleme: kasada okutulmuş gibi damga ekle</button>
          : <button className="btn ikinci" disabled={!!s.kuponlar[k.id]} onClick={() => { set((o) => ({ kuponlar: { ...o.kuponlar, [k.id]: Date.now() } })); say('Kupon kullanıldı'); }}>{s.kuponlar[k.id] ? 'Bu kuponu kullandın' : 'Önizleme: kasada okutulmuş gibi kullan'}</button>}
        <p className="kucuk mut">Her kişi kuponu bir kez kullanabilir. İndirimi işletme verir; Çevrem ücret almaz.</p>
      </div>
    </div>
  );
}
