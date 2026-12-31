// İlin 3 boyutlu haritası: işletmeler kayıtta işaretledikleri yerde görünür.
// Öne çıkan işletmeler harita açılır açılmaz altın işaretle görünür; diğerleri yaklaşınca çıkar.
// Harita: OpenFreeMap (OpenStreetMap verisi, ücretsiz, anahtar gerektirmez), çizim: MapLibre GL.
import React, { useEffect, useRef, useState } from 'react';
import { useApp } from '../store.jsx';
import { Ikon, Sheet } from '../ui.jsx';
import { IL } from '../data/iller.js';
import { SeritReklam } from './Reklam.jsx';
import 'maplibre-gl/dist/maplibre-gl.css';

const STIL = 'https://tiles.openfreemap.org/styles/liberty';
// İstanbul saatiyle 19:00-06:00 arası harita gece görünümüne geçer (ortam ışığı)
const geceMi = () => { const h = +new Date().toLocaleString('en-US', { timeZone: 'Europe/Istanbul', hour: 'numeric', hour12: false }) % 24; return h >= 19 || h < 6; };
const DIGER_ZOOM = 14; // öne çıkmayanlar bu yakınlıktan sonra görünür
const TURLER = [['hepsi', 'Tümü'], ['sofra', 'Sofra'], ['mekan', 'Mekanlar'], ['firma', 'Firmalar'], ['usta', 'Ustalar']];
const RENK = { sofra: '#ff8a3d', mekan: '#e0a96d', firma: '#5ec2ff', usta: '#f4a261' };
let mlYukle;
const maplibre = () => (mlYukle = mlYukle || import('maplibre-gl').then((m) => m.default || m));

// önizlemede örnek işletmelere il merkezinin çevresinde sabit konum verilir
function konumu(b, il, demo) {
  if (b.lat != null && b.lng != null) return [b.lng, b.lat];
  if (!demo && !b.ornek) return null; // canlıda yalnızca işletmenin kendi işaretlediği yer gösterilir
  let h = 0; for (const c of String(b.id)) h = (h * 33 + c.charCodeAt(0)) % 100003;
  return [il.lng + ((h % 200) - 100) / 4000, il.lat + ((Math.floor(h / 200) % 200) - 100) / 5000];
}

function binalar3B(map, gece) {
  const st = map.getStyle();
  const renk = gece ? ['interpolate', ['linear'], ['coalesce', ['get', 'render_height'], 8], 0, '#2a2f47', 40, '#4a3f63']
    : ['interpolate', ['linear'], ['coalesce', ['get', 'render_height'], 8], 0, '#e8e2d6', 40, '#cfc6b6'];
  const var3 = st.layers.filter((l) => l.type === 'fill-extrusion');
  if (gece) try { map.setLight({ anchor: 'map', color: '#ffb47a', intensity: 0.45, position: [1.3, 200, 40] }); } catch { /* eski cihaz */ }
  if (var3.length) { if (gece) var3.forEach((l) => { try { map.setPaintProperty(l.id, 'fill-extrusion-color', renk); } catch { /* */ } }); return; }
  const kaynak = Object.keys(st.sources).find((k) => st.sources[k].type === 'vector');
  if (!kaynak) return;
  map.addLayer({ id: 'cevrem-bina-3b', type: 'fill-extrusion', source: kaynak, 'source-layer': 'building', minzoom: 14,
    paint: { 'fill-extrusion-color': renk, 'fill-extrusion-height': ['coalesce', ['get', 'render_height'], ['get', 'height'], 8], 'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0], 'fill-extrusion-opacity': gece ? 0.92 : 0.85 } });
}

export default function Harita({ tur: ilkTur }) {
  const { s, veri, git, geri, demo } = useApp();
  const il = IL[s.il]; const [gece] = useState(geceMi);
  const kutu = useRef(); const harita = useRef(); const isaretler = useRef([]); const [hazir, setHazir] = useState(0);
  const [tur, setTur] = useState(ilkTur || 'hepsi');
  const [hata, setHata] = useState(null); const [sec, setSec] = useState(null); const [yeniden, setYeniden] = useState(0);
  const liste = [...veri.isletmeler.map((b) => ({ ...b, tur: b.tur })), ...veri.ustalar.map((u) => ({ ...u, tur: 'usta', kategori: u.alan }))]
    .filter((b) => tur === 'hepsi' || b.tur === tur).map((b) => ({ ...b, konum: konumu(b, il, demo) })).filter((b) => b.konum);
  const one = liste.filter((b) => b.sponsor);

  useEffect(() => {
    let map; let iptal = false;
    maplibre().then((ml) => {
      if (iptal || !kutu.current) return;
      try {
        map = new ml.Map({ container: kutu.current, style: STIL, center: [il.lng, il.lat], zoom: 13.2, pitch: 58, bearing: -18, antialias: true, attributionControl: { compact: true } });
      } catch (e) { setHata('Harita bu cihazda açılamadı.'); return; }
      harita.current = map; setHazir((x) => x + 1);
      map.addControl(new ml.NavigationControl({ visualizePitch: true }), 'top-right');
      let yuklendi = false;
      map.on('load', () => { yuklendi = true; setHata(null); });
      map.on('style.load', () => { try { binalar3B(map, false); } catch { /* yoksa düz harita */ } });
      map.on('error', (e) => { if (!yuklendi) setHata('Harita yüklenemedi: ' + String(e?.error?.message || e?.message || 'bilinmeyen hata').slice(0, 120)); });
      setTimeout(() => { if (!iptal && !yuklendi) setHata((h) => h || 'Harita yüklenemedi. İnternet bağlantını kontrol edip tekrar dene.'); }, 15000);
      map.on('zoom', () => { const z = map.getZoom(); isaretler.current.forEach((m) => { if (!m.one) m.el.style.display = z >= DIGER_ZOOM ? '' : 'none'; }); });
    }, () => setHata('Harita yüklenemedi.'));
    return () => { iptal = true; map?.remove(); harita.current = null; };
  }, [s.il, yeniden]); // eslint-disable-line

  useEffect(() => {
    let iptal = false;
    maplibre().then((ml) => {
      const map = harita.current; if (iptal || !map) return;
      isaretler.current.forEach((m) => m.mk.remove()); isaretler.current = [];
      const z = map.getZoom();
      // öne çıkanlar en son eklenir ki diğerlerinin üstünde dursun
      [...liste.filter((b) => !b.sponsor), ...one].forEach((b) => {
        const el = document.createElement('button');
        el.className = 'hr-isaret' + (b.sponsor ? ' one' : '');
        el.style.setProperty('--c', RENK[b.tur] || '#5ec2ff');
        el.setAttribute('aria-label', b.ad);
        el.innerHTML = b.sponsor ? `<span class="hr-ad">★ ${b.ad.replace(/[<>&"]/g, '')}</span><i></i>` : '<i></i>';
        el.onclick = (e) => { e.stopPropagation(); setSec(b); };
        if (!b.sponsor && z < DIGER_ZOOM) el.style.display = 'none';
        const mk = new ml.Marker({ element: el, anchor: 'bottom' }).setLngLat(b.konum).addTo(map);
        isaretler.current.push({ mk, el, one: !!b.sponsor });
      });
    });
    return () => { iptal = true; };
  }, [tur, veri, s.il, hazir]); // eslint-disable-line

  const digerSay = liste.length - one.length;
  return (
    <div className={'hr-tam' + (gece ? ' gece' : '')}>
      <div ref={kutu} className="hr-harita" />
      {hata && <div className="hr-hata"><div className="col" style={{ alignItems: 'center', gap: 12 }}><span>{hata}</span><button className="btn kucuk" onClick={() => { setHata(null); setYeniden((x) => x + 1); }}>Tekrar dene</button></div></div>}
      <div className="hr-ust-k">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <button className="cam-ib" aria-label="Geri" onClick={geri}><Ikon ad="ChevronLeft" size={20} /></button>
          <span className="cam-hap"><span className="nok" />{il.ad} · 3B</span>
          <span style={{ width: 40 }} />
        </div>
        <div className="hs ciplar">{TURLER.map(([v, l]) => <button key={v} className={'cip' + (tur === v ? ' on' : '')} onClick={() => { setTur(v); setSec(null); }}>{l}</button>)}</div>
      </div>
      <div className="hr-alt-k">
        {sec ? (
          <div className="cam" style={{ padding: 'var(--b4)' }}>
            <div className="row" style={{ alignItems: 'flex-start' }}>
              <div className="grow">
                {sec.sponsor && <span className="one-rozet" style={{ marginBottom: 8 }}><Ikon ad="Crown" size={10} />Öne çıkan</span>}
                <div style={{ fontSize: 'var(--y-xl)', fontWeight: 800, letterSpacing: '-.02em' }}>{sec.ad}</div>
                <div className="etiket" style={{ marginTop: 4 }}>{[sec.kategori, sec.ilce, sec.adres].filter(Boolean).join(' · ')}</div>
              </div>
              <button className="cam-ib" style={{ width: 32, height: 32 }} aria-label="Kapat" onClick={() => setSec(null)}><Ikon ad="X" size={16} /></button>
            </div>
            <div className="row" style={{ gap: 8, marginTop: 16 }}>
              {sec.tur !== 'usta' && <button className="btn kucuk grow" onClick={() => { setSec(null); git('isletme', { id: sec.id }); }}>Vitrine git</button>}
              {sec.tel && <a className="cam-ib" aria-label="Ara" href={'tel:' + sec.tel.replace(/\D/g, '')}><Ikon ad="Phone" size={18} /></a>}
              <a className="cam-ib" aria-label="Yol tarifi" href={`https://www.google.com/maps/dir/?api=1&destination=${sec.konum[1]},${sec.konum[0]}`} target="_blank" rel="noreferrer"><Ikon ad="Navigation" size={18} /></a>
            </div>
          </div>
        ) : (
          <div className="cam row" style={{ padding: 'var(--b4)', gap: 16 }}>
            <div className="dev" style={{ fontSize: 'var(--y-3xl)', color: one.length ? '#ffc94d' : 'var(--ink)' }}>{one.length || liste.length}</div>
            <div className="grow">
              <div className="deger" style={{ fontSize: 'var(--y-m)' }}>{one.length ? 'öne çıkan işletme haritada' : liste.length ? 'işletme haritada' : 'Haritada işaretli işletme yok'}</div>
              <div className="etiket">{digerSay > 0 && one.length ? `${digerSay} işletme daha var, görmek için yakınlaş.` : liste.length ? 'İşarete dokununca bilgileri açılır.' : 'İşletmeler kayıtta yerlerini işaretledikçe burada görünür.'}</div>
            </div>
          </div>
        )}
        <SeritReklam />
      </div>
    </div>
  );
}

// İşletme kaydında konum seçme: harita ortasındaki iğneyi işletmenin üstüne getirip onaylar
export function KonumSec({ il: ilKod, lat, lng, degisti }) {
  const [acik, setAcik] = useState(false);
  return (<>
    <button type="button" className="btn ikinci tam" onClick={() => setAcik(true)}><Ikon ad="MapPin" size={16} />{lat != null ? 'Haritadaki yerini değiştir' : 'Haritada yerini işaretle'}</button>
    {lat != null && <div className="kucuk mut">Yerin işaretlendi. Müşteriler seni ilin haritasında bu noktada görecek.</div>}
    <Sheet acik={acik} kapat={() => setAcik(false)} baslik="Haritada yerini işaretle">
      {acik && <KonumHarita il={IL[ilKod]} lat={lat} lng={lng} tamam={(p) => { degisti(p); setAcik(false); }} />}
    </Sheet>
  </>);
}

function KonumHarita({ il, lat, lng, tamam }) {
  const kutu = useRef(); const harita = useRef(); const [hata, setHata] = useState(null);
  useEffect(() => {
    let map; let iptal = false;
    maplibre().then((ml) => {
      if (iptal || !kutu.current) return;
      try { map = new ml.Map({ container: kutu.current, style: STIL, center: [lng ?? il.lng, lat ?? il.lat], zoom: lat != null ? 17 : 13, attributionControl: { compact: true } }); } catch { setHata('Harita bu cihazda açılamadı.'); return; }
      harita.current = map; map.addControl(new ml.NavigationControl({ showCompass: false }), 'top-right');
      let yuklendi = false; map.on('load', () => { yuklendi = true; });
      map.on('error', (e) => { if (!yuklendi) setHata('Harita yüklenemedi: ' + String(e?.error?.message || e?.message || 'bilinmeyen hata').slice(0, 120)); });
      setTimeout(() => { if (!iptal && !yuklendi) setHata((h) => h || 'Harita yüklenemedi. İnternet bağlantını kontrol et.'); }, 15000);
    }, () => setHata('Harita yüklenemedi.'));
    return () => { iptal = true; map?.remove(); };
  }, []); // eslint-disable-line
  return (<div className="col" style={{ gap: 8 }}>
    <p className="kucuk mut">Haritayı kaydırıp yakınlaştır, ortadaki iğneyi işletmenin tam kapısına getir.</p>
    <div className="hr-kutu" style={{ height: 380 }}>
      <div ref={kutu} className="hr-harita" />
      <div className="hr-igne"><Ikon ad="MapPin" size={34} color="#ff5c3d" /></div>
      {hata && <div className="hr-hata">{hata}</div>}
    </div>
    <button className="btn tam" disabled={!!hata} onClick={() => { const c = harita.current?.getCenter(); if (c) tamam({ lat: +c.lat.toFixed(6), lng: +c.lng.toFixed(6) }); }}>Yerim burası</button>
  </div>);
}
