import React from 'react';
import { DOCS, DOC_ORDER } from '../legal.js';
import { Top, Icon } from '../ui.jsx';
import { useApp } from '../App.jsx';

export function DocBody({ blocks }) {
  return (
    <div className="doc">
      {blocks.map(([t, x], i) => t === 'h' ? <h2 key={i}>{x}</h2> : t === 'ul' ? <ul key={i}>{x.map((y, j) => <li key={j}>{y}</li>)}</ul> : <p key={i}>{x}</p>)}
    </div>
  );
}

export default function Legal({ id }) {
  const { platform } = useApp();
  const d = DOCS[id];
  if (!d) return (
    <div>
      <Top back title="Yasal metinler" />
      <div className="col pad" style={{ gap: 8 }}>
        {DOC_ORDER.map((k) => <a key={k} className="card row" style={{ padding: 14 }} href={'#/yasal/' + k}><b className="grow">{DOCS[k].title}</b><Icon n="chevron" size={18} color="var(--muted)" /></a>)}
        <a className="card row" style={{ padding: 14 }} href="#/lisanslar"><b className="grow">Açık kaynak lisansları</b><Icon n="chevron" size={18} color="var(--muted)" /></a>
      </div>
    </div>
  );
  return (
    <div>
      <Top back title={d.title} />
      <div className="pad"><DocBody blocks={d.body(platform)} /><p className="small muted">Sürüm: {platform?.terms_version || '2026-12'}</p></div>
    </div>
  );
}

export function Licenses() {
  return (
    <div>
      <Top back title="Açık kaynak lisansları" />
      <div className="pad doc">
        <ul>
          <li>Harita verisi: © OpenStreetMap katkıda bulunanlar (ODbL). Harita: OpenFreeMap, © OpenMapTiles.</li>
          <li>React, Capacitor, Supabase JS: MIT Lisansı.</li>
          <li>Leaflet: BSD-2-Clause. MapLibre GL JS: BSD-3-Clause. MapLibre GL Leaflet: ISC.</li>
          <li>Plus Jakarta Sans ve Fraunces yazı tipleri: SIL Open Font License 1.1.</li>
        </ul>
      </div>
    </div>
  );
}
