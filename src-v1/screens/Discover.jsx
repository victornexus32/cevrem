import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'maplibre-gl/dist/maplibre-gl.css';
import { setWorkerUrl } from 'maplibre-gl';
import mapWorker from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import '@maplibre/maplibre-gl-leaflet';
import { sb } from '../supabase.js';
import { CATEGORIES, kmText, ini } from '../lib.js';
import { Icon, Star } from '../ui.jsx';
import { go, useApp } from '../App.jsx';

setWorkerUrl(new URL(mapWorker, document.baseURI).href);

const COLORS = { 'Gıda': '#C2410C', 'Kafe': '#92400E', 'Market': '#15803D', 'Giyim': '#7C3AED', 'Takı': '#78716C', 'Eczane': '#1D4ED8', 'Kuaför': '#BE185D', 'Hizmet': '#475569', 'Diğer': '#0F766E' };
export const catColor = (c) => COLORS[c] || '#0F766E';

function nudgeAllowed() {
  try {
    const today = new Date().toLocaleDateString('tr-TR');
    const s = JSON.parse(localStorage.getItem('cevrem-nudge') || '{}');
    return s.day !== today || (s.n || 0) < 2;
  } catch { return true; }
}
function nudgeCount() {
  try {
    const today = new Date().toLocaleDateString('tr-TR');
    const s = JSON.parse(localStorage.getItem('cevrem-nudge') || '{}');
    localStorage.setItem('cevrem-nudge', JSON.stringify({ day: today, n: s.day === today ? (s.n || 0) + 1 : 1 }));
  } catch {}
}

export default function Discover() {
  const { loc, askLocation, pickPlace } = useApp();
  const [moved, setMoved] = useState(false);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const [radius, setRadius] = useState(() => Number(localStorage.getItem('cevrem-radius')) || 10);
  const [cat, setCat] = useState(null);
  const [q, setQ] = useState('');
  const [list, setList] = useState(null);
  const [nudge, setNudge] = useState(null);
  const mapEl = useRef(null), map = useRef(null), layer = useRef(null);

  useEffect(() => { try { localStorage.setItem('cevrem-radius', String(radius)); } catch {} }, [radius]);

  useEffect(() => {
    let off = false;
    const t = setTimeout(async () => {
      const { data, error } = await sb.rpc('nearby_businesses', { p_lat: loc.lat, p_lng: loc.lng, p_radius_km: radius, p_category: cat, p_query: q.trim() || null });
      if (off) return;
      setFailed(!!error); setList(error ? [] : data || []);
    }, q ? 250 : 0);
    return () => { off = true; clearTimeout(t); };
  }, [loc.lat, loc.lng, radius, cat, q, retry]);

  // in-app "yakında fırsat" nudge: max 2 per day, only campaigns within 1 km
  useEffect(() => {
    if (!list || nudge !== null) return;
    const near = list.filter((b) => !b.is_demo && b.sponsored && b.campaign && b.distance_km <= 1);
    if (near.length && nudgeAllowed()) { setNudge(near[0]); nudgeCount(); } else setNudge(false);
  }, [list]); // eslint-disable-line

  // map
  useEffect(() => {
    if (map.current || !mapEl.current) return;
    map.current = L.map(mapEl.current, { zoomControl: false, attributionControl: true }).setView([loc.lat, loc.lng], 13);
    map.current.attributionControl.setPrefix(false);
    try { L.maplibreGL({ style: 'https://tiles.openfreemap.org/styles/liberty', attribution: '<a href="https://openfreemap.org" target="_blank" rel="noreferrer">OpenFreeMap</a> © <a href="https://www.openmaptiles.org/" target="_blank" rel="noreferrer">OpenMapTiles</a> © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>' }).addTo(map.current); }
    catch { /* WebGL yoksa harita zemini boş kalır, işaretler ve liste çalışır */ }
    map.current.on('dragend', () => setMoved(true));
    layer.current = L.layerGroup().addTo(map.current);
    setTimeout(() => map.current?.invalidateSize(), 300);
    return () => { map.current?.remove(); map.current = null; };
  }, []); // eslint-disable-line

  useEffect(() => {
    if (!map.current || !layer.current) return;
    layer.current.clearLayers();
    L.circle([loc.lat, loc.lng], { radius: radius * 1000, color: '#C2410C', weight: 2, dashArray: '6 6', fillColor: '#C2410C', fillOpacity: 0.06 }).addTo(layer.current);
    L.marker([loc.lat, loc.lng], { icon: L.divIcon({ className: '', html: '<div class="me-dot"></div>', iconSize: [18, 18], iconAnchor: [9, 9] }) }).addTo(layer.current);
    (list || []).forEach((b) => {
      const html = `<div class="pin" style="background:${b.sponsored ? '#C2410C' : catColor(b.category)}">${b.sponsored ? '<svg class="st" viewBox="0 0 24 24"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z" fill="#FACC15" stroke="#713F12" stroke-width="1.8"/></svg>' : ''}</div>`;
      const m = L.marker([b.lat, b.lng], { icon: L.divIcon({ className: '', html, iconSize: [18, 18], iconAnchor: [9, 9] }), title: b.name, alt: b.name, keyboard: true });
      m.on('click', () => go('isletme/' + b.id));
      m.addTo(layer.current);
    });
    const z = radius <= 1 ? 15 : radius <= 3 ? 14 : radius <= 6 ? 13 : radius <= 12 ? 12 : radius <= 25 ? 11 : 10;
    map.current.setView([loc.lat, loc.lng], z, { animate: false });
  }, [list, loc.lat, loc.lng, radius]);

  const items = list || [];
  const outside = useMemo(() => items.filter((b) => b.distance_km > radius).length, [items, radius]);

  return (
    <div>
      <div className="top" style={{ borderBottom: 'none' }}>
        <div className="col grow" style={{ gap: 0 }}>
          <span className="small muted" style={{ fontWeight: 700 }}>{loc.real ? 'Konumun' : loc.picked ? 'Seçtiğin yer' : 'İstanbul (konum seçilmedi)'}</span>
          <span className="logo">Çevre<b>m</b></span>
        </div>
        {!loc.real && <button className="btn sm ghost" onClick={askLocation}><Icon n="pin" size={16} />Konumum</button>}
        <a href="#/ayarlar" aria-label="Ayarlar" className="icon-btn"><Icon n="gear" /></a>
      </div>

      <div style={{ padding: '0 16px 10px' }}>
        <label className="sr" htmlFor="ara">Ara</label>
        <input id="ara" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ne arıyorsun? (ör. pide, eczane, kuaför)" />
      </div>

      {nudge && (
        <a href={'#/isletme/' + nudge.id} className="row note warn" style={{ margin: '0 16px 10px', gap: 10 }}>
          <Star size={18} />
          <span className="grow"><b>{kmText(nudge.distance_km)} yakınında fırsat:</b> {nudge.name} · {nudge.campaign}</span>
          <button className="icon-btn" style={{ width: 32, height: 32 }} aria-label="Kapat" onClick={(e) => { e.preventDefault(); setNudge(false); }}><Icon n="close" size={16} /></button>
        </a>
      )}

      <div style={{ position: 'relative' }}>
        <div className="mapbox" ref={mapEl} role="region" aria-label="Çevrendeki işletmeler haritası" />
        {moved && <button className="btn sm map-pick" onClick={() => { const c = map.current.getCenter(); setMoved(false); pickPlace({ lat: c.lat, lng: c.lng }); }}>Bu bölgede ara</button>}
      </div>
      {!loc.real && !loc.picked && <p className="small muted" style={{ margin: '8px 16px 0' }}>Konum vermek istemezsen haritayı kaydırıp "Bu bölgede ara"ya dokun.</p>}

      <div className="row" style={{ padding: '12px 16px 4px' }}>
        <label htmlFor="yaricap" style={{ fontWeight: 800, fontSize: 13 }}>Yarıçap</label>
        <input id="yaricap" type="range" min="1" max="50" step="1" value={radius} onChange={(e) => setRadius(Number(e.target.value))} style={{ flex: 1, padding: 0, border: 'none', accentColor: '#C2410C', background: 'transparent' }} />
        <b style={{ color: 'var(--accent)', width: 52, textAlign: 'right' }}>{radius} km</b>
      </div>

      <div className="hscroll" style={{ padding: '6px 16px 8px' }}>
        <button className={'chip' + (!cat ? ' on' : '')} onClick={() => setCat(null)}>Tümü</button>
        {CATEGORIES.map((c) => <button key={c} className={'chip' + (cat === c ? ' on' : '')} onClick={() => setCat(cat === c ? null : c)}>{c}</button>)}
      </div>

      <div className="row" style={{ padding: '4px 16px 8px', justifyContent: 'space-between' }}>
        <b>{list ? `${items.length} işletme` : 'Yükleniyor…'}</b>
        <span className="small muted">{outside ? `${outside} sponsor yarıçap dışında da görünüyor` : 'Önce sponsorlular, sonra en yakın'}</span>
      </div>

      <div className="col" style={{ padding: '0 16px 16px', gap: 8 }}>
        {failed && <div className="empty">Bağlantı kurulamadı.<br /><button className="btn sm" style={{ marginTop: 10 }} onClick={() => setRetry(retry + 1)}>Tekrar dene</button></div>}
        {list && !failed && items.length === 0 && <div className="empty">Bu yarıçapta sonuç yok. Yarıçapı büyüt ya da kategoriyi değiştir.</div>}
        {items.map((b) => (
          <a key={b.id} href={'#/isletme/' + b.id} className="card row" style={{ padding: 10, gap: 12 }}>
            <span className="thumb" style={{ width: 54, height: 54, background: b.logo_url ? `center/cover url(${b.logo_url})` : '#141414', color: b.accent || '#F5B83D' }}>{b.logo_url ? '' : ini(b.name)}</span>
            <span className="col grow" style={{ gap: 3 }}>
              <b style={{ fontSize: 14.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{b.name}</b>
              <span className="small muted">{b.category} · {kmText(b.distance_km)}{b.tagline ? ' · ' + b.tagline : ''}</span>
              <span className="row wrap" style={{ gap: 5 }}>
                {b.sponsored && <span className="badge b-spon"><Star size={10} />Sponsorlu</span>}
                {b.distance_km > radius && <span className="badge b-user">Yarıçap dışında</span>}
                {!b.is_demo && b.has_vitrin && (b.delivers || b.pickup) && !b.showcase_only && <span className="badge b-ok">Sipariş verilebilir</span>}
                {b.showcase_only && <span className="badge b-blue">Vitrin</span>}
                {b.is_demo && <span className="badge b-demo">Örnek</span>}
              </span>
            </span>
            <Icon n="chevron" color="var(--muted)" size={18} />
          </a>
        ))}
        {list && items.some((b) => b.is_demo) && <p className="small muted" style={{ margin: '6px 0 0', textAlign: 'center' }}>"Örnek" etiketli işletmeler tanıtım amaçlıdır, gerçek değildir. Yakınında gerçek işletme açılınca kaybolurlar.</p>}
      </div>
    </div>
  );
}
