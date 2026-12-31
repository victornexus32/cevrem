// Giriş ekranı sahnesi: alacakaranlıkta bir Türk şehri, canvas ile çizilir.
// Gerçekçilik teknikleri (telefon dostu, ucuz eşdeğerleriyle):
//  - prosedürel doku: binaların cephe katları, pencere ızgaraları, çatı ve korkuluk ayrıntıları kodla üretilir
//  - çoğaltma (instancing): birkaç bina tipi rastgele boy, en, renk ve pencere düzeniyle yüzlerce kez çizilir
//  - kendinden ışıklı yüzeyler + parlama: yanan pencereler, sokak lambaları, minare kandilleri ışık saçar (bloom)
//  - yansıma: ön plandaki koyda ışıkların titreyen yansıması
//  - parçacık: havada süzülen ışık tozu ve uzakta uçan kuşlar
//  - hacimsel sis: katmanlar arasında derinlik sisi, uzak tepeler soluklaşır
// Bir kez "fırınlanır" (offscreen), her karede yalnızca canlı katmanlar (ışık titreşimi, su, parçacık) çizilir.
import React, { useEffect, useRef } from 'react';

const rnd = (t) => () => ((t = (t * 1664525 + 1013904223) >>> 0) / 4294967296);

function binalar(g, W, H, ufuk, katman, r) {
  const { yuk, renk, isik, sis } = katman;
  const pencereler = [];
  let x = -20;
  while (x < W + 20) {
    const w = (katman.en[0] + r() * katman.en[1]) * W;
    const h = (yuk[0] + r() * yuk[1]) * H * (0.55 + 0.45 * Math.sin((x / W) * Math.PI));
    const y = ufuk - h;
    // gövde: yukarıdan aşağı hafif aydınlanan cephe (gökyüzü ışığı + zemin gölgesi)
    const gr = g.createLinearGradient(0, y, 0, ufuk);
    gr.addColorStop(0, renk[0]); gr.addColorStop(1, renk[1]);
    g.fillStyle = gr; g.fillRect(x, y, w, h);
    // gün batımı tarafındaki kenar ışığı (rim light)
    g.fillStyle = `rgba(255,150,90,${0.10 * isik})`; g.fillRect(x + w - Math.max(1, w * 0.06), y, Math.max(1, w * 0.06), h);
    // kat çizgileri ve çatı korkuluğu (prosedürel doku)
    const kat = Math.max(5, H * 0.012 * (katman.olcek || 1));
    g.fillStyle = 'rgba(0,0,0,.18)';
    for (let k = y + kat; k < ufuk; k += kat) g.fillRect(x, k, w, 1);
    g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(x, y, w, 2);
    if (r() < 0.35) { g.fillStyle = renk[0]; g.fillRect(x + w * 0.2, y - kat * 0.9, w * 0.25, kat * 0.9); } // asansör kulesi
    if (r() < 0.25) { g.fillStyle = 'rgba(30,30,40,.9)'; g.fillRect(x + w * 0.7, y - kat * 1.6, 1.5, kat * 1.6); } // anten
    // pencere ızgarası
    const sutun = Math.max(2, Math.floor(w / (kat * 0.9)));
    const pw = (w / sutun) * 0.34, ph = kat * 0.4;
    for (let k = y + kat * 0.35; k < ufuk - kat * 0.6; k += kat) for (let s = 0; s < sutun; s++) {
      const px = x + (s + 0.27) * (w / sutun);
      const yanik = r() < katman.yanik;
      if (yanik) pencereler.push({ x: px, y: k, w: pw, h: ph, ton: r(), faz: r() * 6.28, hiz: 0.2 + r() * 0.6, titrek: r() < 0.06 });
      else { g.fillStyle = `rgba(10,14,26,${0.55 + r() * 0.3})`; g.fillRect(px, k, pw, ph); }
    }
    x += w + (r() < 0.3 ? r() * W * 0.012 : 0);
  }
  // derinlik sisi: katmanın üstüne sis rengi
  if (sis) { const f = g.createLinearGradient(0, ufuk - H * 0.3, 0, ufuk); f.addColorStop(0, `rgba(70,46,72,${sis * 0.6})`); f.addColorStop(1, `rgba(120,70,80,${sis})`); g.fillStyle = f; g.fillRect(0, ufuk - H * 0.45, W, H * 0.45); }
  return pencereler;
}

function cami(g, cx, taban, s, renk) {
  g.fillStyle = renk;
  // ana kubbe, yarım kubbeler, kasnak
  g.beginPath(); g.arc(cx, taban - s * 0.55, s * 0.42, Math.PI, 0); g.fill();
  g.fillRect(cx - s * 0.48, taban - s * 0.56, s * 0.96, s * 0.56);
  for (const d of [-1, 1]) { g.beginPath(); g.arc(cx + d * s * 0.62, taban - s * 0.32, s * 0.24, Math.PI, 0); g.fill(); g.fillRect(cx + d * s * 0.62 - s * 0.26, taban - s * 0.33, s * 0.52, s * 0.33); }
  g.fillRect(cx - 1, taban - s * 1.12, 2, s * 0.2); // alem
  // minareler: gövde, şerefe, külah
  const min = [];
  for (const d of [-1, 1]) {
    const mx = cx + d * s * 1.05, mh = s * 1.9;
    g.fillRect(mx - s * 0.045, taban - mh, s * 0.09, mh);
    g.fillRect(mx - s * 0.075, taban - mh * 0.72, s * 0.15, s * 0.035);
    g.beginPath(); g.moveTo(mx - s * 0.05, taban - mh); g.lineTo(mx, taban - mh - s * 0.32); g.lineTo(mx + s * 0.05, taban - mh); g.fill();
    min.push({ x: mx, y: taban - mh * 0.72 });
  }
  return min;
}

function firinla(W, H, tohum) {
  const r = rnd(tohum);
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const ufuk = H * 0.43;
  // gökyüzü: alacakaranlık degradesi + güneş halesi
  const gk = g.createLinearGradient(0, 0, 0, ufuk);
  gk.addColorStop(0, '#0b1026'); gk.addColorStop(0.38, '#2a1d4a'); gk.addColorStop(0.72, '#8a3f5c'); gk.addColorStop(0.92, '#f0855a'); gk.addColorStop(1, '#ffb36b');
  g.fillStyle = gk; g.fillRect(0, 0, W, ufuk + 2);
  const gs = g.createRadialGradient(W * 0.72, ufuk - H * 0.02, 0, W * 0.72, ufuk - H * 0.02, W * 0.75);
  gs.addColorStop(0, 'rgba(255,210,140,.75)'); gs.addColorStop(0.2, 'rgba(255,150,90,.35)'); gs.addColorStop(1, 'rgba(255,120,80,0)');
  g.fillStyle = gs; g.fillRect(0, 0, W, ufuk);
  // ince bulut şeritleri (gün batımında aydınlanan alt kenar)
  for (let i = 0; i < 9; i++) {
    const y = ufuk * (0.25 + r() * 0.55), x = r() * W, w = W * (0.3 + r() * 0.6), h = H * (0.006 + r() * 0.012);
    const bg = g.createLinearGradient(0, y - h, 0, y + h); bg.addColorStop(0, 'rgba(60,40,80,0)'); bg.addColorStop(0.6, `rgba(255,${140 + r() * 60 | 0},120,${0.18 + r() * 0.2})`); bg.addColorStop(1, 'rgba(60,40,80,0)');
    g.fillStyle = bg; g.beginPath(); g.ellipse(x, y, w / 2, h, 0, 0, 6.28); g.fill();
  }
  // uzak tepeler: sisle soluklaşan iki sıra (hacimsel sis hissi)
  const tepe = (taban, yuk, renk) => { g.fillStyle = renk; g.beginPath(); g.moveTo(0, ufuk); for (let x = 0; x <= W; x += W / 40) g.lineTo(x, taban - yuk * (0.5 + 0.5 * Math.sin(x / W * 5.3 + taban) * Math.sin(x / W * 2.1 + 1))); g.lineTo(W, ufuk); g.fill(); };
  tepe(ufuk - H * 0.07, H * 0.09, 'rgba(120,70,100,.55)');
  tepe(ufuk - H * 0.03, H * 0.07, 'rgba(80,46,78,.75)');
  // bina katmanları: uzak (sisli, küçük), orta, yakın (koyu, büyük)
  const isiklar = [];
  isiklar.push(...binalar(g, W, H, ufuk, { yuk: [0.07, 0.09], en: [0.018, 0.03], renk: ['#4a3050', '#5d3a58'], isik: 0.6, sis: 0.35, yanik: 0.18, olcek: 0.6 }, r).map((p) => ({ ...p, uzak: 1 })));
  isiklar.push(...binalar(g, W, H, ufuk, { yuk: [0.06, 0.11], en: [0.03, 0.05], renk: ['#2a1c33', '#1b1424'], isik: 0.8, sis: 0.18, yanik: 0.26, olcek: 0.8 }, r));
  // tepedeki cami: şehrin üstünde yükselen siluet (orta katmanın önünde, yakın katmanın arkasında)
  g.fillStyle = '#1d1426'; g.beginPath(); g.ellipse(W * 0.3, ufuk - H * 0.035, W * 0.26, H * 0.05, 0, Math.PI, 0); g.fill();
  const minareler = cami(g, W * 0.3, ufuk - H * 0.07, W * 0.12, '#1d1426');
  minareler.push(...cami(g, W * 0.84, ufuk - H * 0.045, W * 0.06, '#241830'));
  isiklar.push(...binalar(g, W, H, ufuk + 2, { yuk: [0.03, 0.07], en: [0.05, 0.08], renk: ['#151020', '#0c0a14'], isik: 1, sis: 0, yanik: 0.22, olcek: 1 }, r));
  // rıhtım şeridi
  g.fillStyle = '#07060c'; g.fillRect(0, ufuk, W, H * 0.012);
  // su: koyu degrade, gökyüzü rengi yansıması
  const su = g.createLinearGradient(0, ufuk, 0, H);
  su.addColorStop(0, '#3b2238'); su.addColorStop(0.15, '#1a1226'); su.addColorStop(1, '#05060c');
  g.fillStyle = su; g.fillRect(0, ufuk + H * 0.012, W, H);
  // sokak lambaları (rıhtım boyunca)
  const lambalar = [];
  for (let x = W * 0.04; x < W; x += W * (0.07 + r() * 0.03)) { g.fillStyle = '#05040a'; g.fillRect(x, ufuk - H * 0.03, 1.5, H * 0.03); lambalar.push({ x, y: ufuk - H * 0.031 }); }
  return { c, ufuk, isiklar, lambalar, minareler, yildiz: Array.from({ length: 70 }, () => ({ x: r() * W, y: r() * ufuk * 0.5, b: r() })) };
}

export default function SehirSahne() {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current; if (!cv) return;
    const g = cv.getContext('2d');
    const az = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let sahne, W, H, dpr, raf, son = 0;
    const kur = () => {
      dpr = Math.min(2, devicePixelRatio || 1);
      W = Math.round(cv.clientWidth * dpr); H = Math.round(cv.clientHeight * dpr);
      if (!W || !H) return;
      cv.width = W; cv.height = H; sahne = firinla(W, H, 32);
    };
    const parca = Array.from({ length: 18 }, (_, i) => ({ x: Math.random(), y: 0.1 + Math.random() * 0.5, v: 0.003 + Math.random() * 0.006, r: 0.5 + Math.random() * 0.9, f: Math.random() * 6.28 }));
    const kus = Array.from({ length: 5 }, (_, i) => ({ x: Math.random(), y: 0.18 + Math.random() * 0.18, v: 0.012 + Math.random() * 0.01, f: Math.random() * 6 }));
    const ciz = (t) => {
      raf = requestAnimationFrame(ciz);
      if (t - son < 33) return; son = t; // ~30 kare
      if (!sahne) return;
      const s = t / 1000, { ufuk } = sahne;
      g.globalCompositeOperation = 'source-over';
      g.drawImage(sahne.c, 0, 0);
      // yıldızlar
      for (const y of sahne.yildiz) { g.fillStyle = `rgba(255,240,220,${0.25 + 0.35 * y.b * (0.6 + 0.4 * Math.sin(s * 1.3 + y.x))})`; g.fillRect(y.x, y.y, dpr * 0.9, dpr * 0.9); }
      // kuşlar
      g.strokeStyle = 'rgba(20,12,24,.75)'; g.lineWidth = dpr;
      for (const k of kus) { const x = ((k.x + s * k.v) % 1.2 - 0.1) * W, y = k.y * H + Math.sin(s + k.f) * 6 * dpr, a = Math.sin(s * 6 + k.f) * 3 * dpr; g.beginPath(); g.moveTo(x - 5 * dpr, y - a); g.lineTo(x, y); g.lineTo(x + 5 * dpr, y - a); g.stroke(); }
      // kendinden ışıklı pencereler (sıcak/soğuk tonlar, bazıları titrer)
      g.globalCompositeOperation = 'lighter';
      for (const p of sahne.isiklar) {
        const k = p.titrek ? (Math.sin(s * 9 + p.faz) > 0.3 ? 1 : 0.35) : 0.82 + 0.18 * Math.sin(s * p.hiz + p.faz);
        const sicak = p.ton < 0.75;
        g.fillStyle = sicak ? `rgba(255,${185 + p.ton * 50 | 0},110,${(p.uzak ? 0.45 : 0.85) * k})` : `rgba(170,210,255,${(p.uzak ? 0.35 : 0.7) * k})`;
        g.fillRect(p.x, p.y, p.w, p.h);
      }
      // parlama (bloom): lamba ve kandiller için yumuşak ışık halesi
      const hale = (x, y, r, renk, a) => { const h = g.createRadialGradient(x, y, 0, x, y, r); h.addColorStop(0, `rgba(${renk},${a})`); h.addColorStop(1, `rgba(${renk},0)`); g.fillStyle = h; g.fillRect(x - r, y - r, r * 2, r * 2); };
      for (const l of sahne.lambalar) hale(l.x, l.y, 16 * dpr, '255,190,120', 0.55);
      for (const m of sahne.minareler) hale(m.x, m.y, 10 * dpr, '255,220,150', 0.5 + 0.2 * Math.sin(s * 2 + m.x));
      // su yansıması: ışık sütunları dalgayla kırılır
      for (const l of sahne.lambalar) for (let i = 0; i < 14; i++) {
        const yy = ufuk + H * 0.02 + i * H * 0.016, sap = Math.sin(s * 2.2 + i * 1.7 + l.x) * (3 + i) * dpr;
        g.fillStyle = `rgba(255,170,100,${0.32 * (1 - i / 14)})`; g.fillRect(l.x + sap - (2 + i * 0.4) * dpr, yy, (4 + i * 0.8) * dpr, H * 0.006);
      }
      const gy = ufuk + H * 0.012;
      for (let i = 0; i < 26; i++) { // gün batımı parıltısı suda
        const yy = gy + i * H * 0.012, ww = W * (0.18 - i * 0.005), sap = Math.sin(s * 1.6 + i) * 8 * dpr;
        g.fillStyle = `rgba(255,160,100,${0.16 * (1 - i / 26)})`; g.fillRect(W * 0.72 - ww / 2 + sap, yy, ww, H * 0.004);
      }
      // parçacık: süzülen ışık tozu
      for (const p of parca) {
        const x = ((p.x + Math.sin(s * 0.3 + p.f) * 0.02) * W), y = ((p.y - s * p.v) % 0.9 + 0.9) % 0.9 * H;
        hale(x, y, p.r * 3 * dpr, '255,200,150', 0.18);
      }
      g.globalCompositeOperation = 'source-over';
      // alt kısımdaki metin için koyulaşma
      const alt = g.createLinearGradient(0, H * 0.5, 0, H); alt.addColorStop(0, 'rgba(10,12,18,0)'); alt.addColorStop(1, 'rgba(10,12,18,.95)');
      g.fillStyle = alt; g.fillRect(0, H * 0.5, W, H * 0.5);
      if (az) cancelAnimationFrame(raf);
    };
    kur(); raf = requestAnimationFrame(ciz);
    const ro = new ResizeObserver(() => kur()); ro.observe(cv);
    const gor = () => { if (document.hidden) cancelAnimationFrame(raf); else raf = requestAnimationFrame(ciz); };
    document.addEventListener('visibilitychange', gor);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener('visibilitychange', gor); };
  }, []);
  return <canvas ref={ref} aria-hidden="true" style={{ width: '100%', height: '100%', display: 'block' }} />;
}
