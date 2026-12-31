import React, { useMemo, useState } from 'react';
import { useApp } from '../store.jsx';
import { Ikon, Ust, Ara } from '../ui.jsx';
import SehirSahne from '../SehirSahne.jsx';
import { ILLER, IL, BOLGELER } from '../data/iller.js';

export function Karsilama() {
  const { git, demo, oturum } = useApp();
  return (
    <div className="karsilama">
      <div className="bg"><SehirSahne /></div>
      <div className="ic col" style={{ gap: 14 }}>
        <span className="logo" style={{ fontSize: 26 }}>Çevre<i>m</i></span>
        <h1>İlindeki her şey, tek uygulamada.</h1>
        <p className="mut" style={{ fontSize: 15.5 }}>Yemek siparişi, mekanlar, esnaf, kampanyalar, nöbetçi eczane, etkinlikler ve haberler. Komşularınla fotoğraf ve hikâye paylaş.</p>
        <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
          {['81 il', 'Her il ayrı', 'Fotoğraf ve hikâye'].map((t) => <span key={t} className="cip">{t}</span>)}
        </div>
        <button className="btn tam" onClick={() => git('ilsec')}>İlini seç <Ikon ad="ArrowRight" size={18} /></button>
        <p className="kucuk mut" style={{ textAlign: 'center' }}>İstediğin zaman başka bir ile geçebilirsin.</p>
        {!demo && !oturum && <button className="kucuk" style={{ color: 'var(--acc)', fontWeight: 700 }} onClick={() => git('giris')}>Hesabın var mı? Giriş yap</button>}
      </div>
    </div>
  );
}

export function IlSec({ ilk }) {
  const { s, ilSec, say } = useApp();
  const [q, setQ] = useState('');
  const norm = (t) => t.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i');
  const liste = useMemo(() => ILLER.filter((i) => !q || norm(i.ad).includes(norm(q)) || i.kod === q.padStart(2, '0')), [q]);
  const sec = (kod) => { ilSec(kod); say(`${IL[kod].ad} ekranındasın`); };
  return (
    <div>
      <Ust baslik={ilk ? 'İlini seç' : 'İl değiştir'} alt="İçerikler, işletmeler ve reklamlar her ilde ayrıdır" geriYok={false} />
      <Ara deger={q} setDeger={setQ} yer="İl adı ya da plaka (ör. 32)" />
      {!q && s.ilGecmisi.length > 0 && (<>
        <div className="bolge-b">Son seçtiklerin</div>
        <div className="il-l">{s.ilGecmisi.map((k) => <IlBtn key={k} il={IL[k]} on={s.il === k} sec={sec} />)}</div>
      </>)}
      {(q ? [null] : BOLGELER).map((b) => {
        const l = b ? liste.filter((i) => i.bolge === b) : liste;
        if (!l.length) return null;
        return (<div key={b || 'q'}>
          {b && <div className="bolge-b">{b} Bölgesi</div>}
          <div className="il-l">{l.map((i) => <IlBtn key={i.kod} il={i} on={s.il === i.kod} sec={sec} />)}</div>
        </div>);
      })}
      {!liste.length && <p className="pad mut" style={{ paddingTop: 20 }}>Bu adla bir il bulunamadı.</p>}
      <div style={{ height: 30 }} />
    </div>
  );
}

function IlBtn({ il, on, sec }) {
  return (
    <button className={'il-b' + (on ? ' on' : '')} onClick={() => sec(il.kod)}>
      <span className="plaka">{il.kod}</span>
      <span className="grow">{il.ad}<small>{il.bolge}</small></span>
      {on && <Ikon ad="Check" size={18} color="var(--acc)" />}
    </button>
  );
}
