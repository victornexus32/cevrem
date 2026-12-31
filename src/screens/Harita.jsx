// İlin 3 boyutlu haritası: işletmeler kayıtta işaretledikleri yerde görünür.
// Öne çıkan işletmeler harita açılır açılmaz altın işaretle görünür; diğerleri yaklaşınca çıkar.
// Harita: OpenFreeMap (OpenStreetMap verisi, ücretsiz, anahtar gerektirmez), çizim: MapLibre GL.
import React, { useEffect, useRef, useState } from 'react';
import { useApp } from '../store.jsx';
import { Ikon, Ust, Sheet } from '../ui.jsx';
import { IL } from '../data/iller.js';
import { SeritReklam } from './Reklam.jsx';
import 'maplibre-gl/dist/maplibre-gl.css';

const STIL = 'https://tiles.openfreemap.org/styles/liberty';
const DIGER_ZOOM = 14; // öne çıkmayanlar bu yakınlıktan sonra görünür
const TURLER = [['hepsi', 'Tümü'], ['sofra', 'Sofra'], ['mekan', 'Mekanlar'], ['firma', 'Firmalar'], ['usta', 'Ustalar']];
const RENK = { sofra: '#ff8a3d', mekan: '#e0a96d', firma: '#5ec2ff', usta: '#f4a261' };
let mlYukle;
const maplibre = () => (mlYukle = mlYukle || import('maplibre-gl').then((m) => m.default || m));

// önizlemede örnek işletmelere il merkezinin çevresinde sabit konum verilir
function konumu(b, il, demo) {
  if (b.lat != null && b.lng != null) return [b.lng, b.lat];
  if (!demo) return null; // canlıda yalnızca işletmenin kendi işaretlediği yer gösterilir
  let h = 0; for (const c of String(b.id)) h = (h * 33 + c.charCodeAt(0)) % 100003;
  return [il.lng + ((h % 200) - 100) / 4000, il.lat + ((Math.floor(h / 200) % 200) - 100) / 5000];
}

function binalar3B(map) {
  const st = map.getStyle();
  if (st.layers.some((l) => l.type === 'fill-extrusion')) return;
  const kaynak = Object.keys(st.sources).find((k) => st.sources[k].type === 'vector');
  if (!kaynak) return;
  map.addLayer({ id: 'cevrem-bina-3b', type: 'fill-extrusion', source: kaynak, 'source-layer': 'building', minzoom: 14,
    paint: { 'fill-extrusion-color': ['interpolate', ['linear'], ['coalesce', ['get', 'render_height'], 8], 0, '#e8e2d6', 40, '#cfc6b6'],
      'fill-extrusion-height': ['coalesce', ['get', 'render_height'], ['get', 'height'], 8], 'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0], 'fill-extrusion-opacity': 0.85 } });
}

export default function Harita({ tur: ilkTur }) {
  const { s, veri, git, demo } = useApp();
  const il = IL[s.il];
  const kutu = useRef(); const harita = useRef(); const isaretler = useRef([]); const [hazir, setHazir] = useState(0);
  const [tur, setTur] = useState(ilkTur || 'hepsi');
  const [hata, setHata] = useState(null); const [sec, setSec] = useState(null);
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
      map.on('load', () => { try { binalar3B(map); } catch { /* yoksa düz harita */ } });
      map.on('error', (e) => { if (String(e?.error?.message || '').includes('Failed to fetch')) setHata('Harita yüklenemedi. İnternet bağlantını kontrol et.'); });
      map.on('zoom', () => { const z = map.getZoom(); isaretler.current.forEach((m) => { if (!m.one) m.el.style.display = z >= DIGER_ZOOM ? '' : 'none'; }); });
    }, () => setHata('Harita yüklenemedi.'));
    return () => { iptal = true; map?.remove(); harita.current = null; };
  }, [s.il]); // eslint-disable-line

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

  return (
    <div className="hr-sayfa">
      <Ust baslik={`${il.ad} haritası`} alt="İşletmeler kayıt oldukları yerde görünür" />
      <div className="hs ciplar" style={{ paddingTop: 8 }}>{TURLER.map(([v, l]) => <button key={v} className={'cip' + (tur === v ? ' on' : '')} onClick={() => setTur(v)}>{l}</button>)}</div>
      <div className="hr-kutu">
        <div ref={kutu} className="hr-harita" />
        {hata && <div className="hr-hata">{hata}</div>}
        <div className="hr-bilgi kucuk">{one.length ? `${one.length} öne çıkan işletme haritada. ` : ''}{liste.length - one.length > 0 ? 'Diğerlerini görmek için yakınlaş.' : liste.length ? '' : 'Bu bölümde haritada işaretli işletme yok.'}</div>
      </div>
      <SeritReklam style={{ marginTop: 10 }} />
      <Sheet acik={!!sec} kapat={() => setSec(null)} baslik={sec?.ad}>
        {sec && <div className="col" style={{ gap: 10 }}>
          <div className="kucuk mut">{sec.kategori}{sec.ilce ? ' · ' + sec.ilce : ''}{sec.adres ? ' · ' + sec.adres : ''}</div>
          {sec.sponsor && <span className="one-rozet" style={{ alignSelf: 'flex-start' }}><Ikon ad="Crown" size={10} />Öne çıkan</span>}
          <div className="row" style={{ gap: 8 }}>
            {sec.tur !== 'usta' && <button className="btn" onClick={() => { setSec(null); git('isletme', { id: sec.id }); }}>Vitrine git</button>}
            {sec.tel && <a className="btn ikinci" href={'tel:' + sec.tel.replace(/\D/g, '')}><Ikon ad="Phone" size={15} />Ara</a>}
            <a className="btn ikinci" href={`https://www.google.com/maps/dir/?api=1&destination=${sec.konum[1]},${sec.konum[0]}`} target="_blank" rel="noreferrer"><Ikon ad="Navigation" size={15} />Yol tarifi</a>
          </div>
        </div>}
      </Sheet>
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
    }, () => setHata('Harita yüklenemedi.'));
    return () => { iptal = true; map?.remove(); };
  }, []); // eslint-disable-line
  return (<div className="col" style={{ gap: 10 }}>
    <p className="kucuk mut">Haritayı kaydırıp yakınlaştır, ortadaki iğneyi işletmenin tam kapısına getir.</p>
    <div className="hr-kutu" style={{ height: 380 }}>
      <div ref={kutu} className="hr-harita" />
      <div className="hr-igne"><Ikon ad="MapPin" size={34} color="#ff5c3d" /></div>
      {hata && <div className="hr-hata">{hata}</div>}
    </div>
    <button className="btn tam" disabled={!!hata} onClick={() => { const c = harita.current?.getCenter(); if (c) tamam({ lat: +c.lat.toFixed(6), lng: +c.lng.toFixed(6) }); }}>Yerim burası</button>
  </div>);
}
