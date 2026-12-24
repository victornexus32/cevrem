import React, { useEffect } from 'react';
import * as I from './icons.js';
import { useApp } from './store.jsx';

export function Ikon({ ad, size = 20, color, sw = 1.9, style }) {
  const C = I[ad] || I.Circle;
  return <C size={size} color={color} strokeWidth={sw} style={style} aria-hidden="true" />;
}

export function Ust({ baslik, alt, sag, seffaf, geriYok }) {
  const { geri, derinlik } = useApp();
  return (
    <header className={'ust' + (seffaf ? ' seffaf' : '')}>
      {!geriYok && derinlik > 1 && <button className="ib" onClick={geri} aria-label="Geri"><Ikon ad="ChevronLeft" size={22} /></button>}
      <div className="grow">
        {baslik && <h1 className="ust-b">{baslik}</h1>}
        {alt && <div className="ust-a">{alt}</div>}
      </div>
      {sag}
    </header>
  );
}

export function Avatar({ u, size = 36, halka }) {
  const ad = u?.ad || '?';
  const ini = ad.split(' ').map((x) => x[0]).slice(0, 2).join('').toLocaleUpperCase('tr');
  return (
    <span className={'av' + (halka ? ' halka' : '')} style={{ width: size, height: size, fontSize: size * 0.38, '--c': u?.renk || '#ff8a3d' }}>
      {u?.foto ? <img src={u.foto} alt="" /> : ini}
    </span>
  );
}

export function Rozet({ children, renk = 'var(--acc)', style }) {
  return <span className="rozet" style={{ '--c': renk, ...style }}>{children}</span>;
}

export function Bolum({ baslik, sag, children, onTum }) {
  return (
    <section className="bolum">
      <div className="bolum-u"><h2>{baslik}</h2>{onTum ? <button className="link" onClick={onTum}>Tümü</button> : sag}</div>
      {children}
    </section>
  );
}

export function Sheet({ acik, kapat, baslik, children }) {
  useEffect(() => { if (!acik) return; const f = (e) => e.key === 'Escape' && kapat(); addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, [acik, kapat]);
  if (!acik) return null;
  return (
    <div className="sheet-bg" onClick={kapat}>
      <div className="sheet" role="dialog" aria-label={baslik} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-tut" />
        {baslik && <h3 className="sheet-b">{baslik}</h3>}
        {children}
      </div>
    </div>
  );
}

export function Bos({ ikon = 'Inbox', baslik, metin, children }) {
  return <div className="bos"><span className="bos-i"><Ikon ad={ikon} size={26} /></span><b>{baslik}</b>{metin && <p>{metin}</p>}{children}</div>;
}

export function Ara({ deger, setDeger, yer = 'Ara' }) {
  return <label className="ara"><Ikon ad="Search" size={18} /><input value={deger} onChange={(e) => setDeger(e.target.value)} placeholder={yer} /></label>;
}

export function Ciplar({ liste, deger, setDeger }) {
  return <div className="hs ciplar">{liste.map((x) => { const [v, l] = Array.isArray(x) ? x : [x, x]; return <button key={v} className={'cip' + (deger === v ? ' on' : '')} onClick={() => setDeger(v)}>{l}</button>; })}</div>;
}

export function Puan({ p, n }) {
  if (!p) return null;
  return <span className="puan"><Ikon ad="Star" size={13} color="#ffc94d" style={{ fill: '#ffc94d' }} /> {p}{n != null && <i> ({n})</i>}</span>;
}

export const Ornek = ({ children = 'Örnek içerik' }) => (useApp().demo ? <span className="ornek">{children}</span> : null);
