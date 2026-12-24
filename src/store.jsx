import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { ornekIl } from './data/ornek.js';
import { MODULLER, PANO_PAKETLERI, PANO_KAPASITE, ONE_CIKARMA_FIYAT, ANA_PANO } from './data/moduller.js';

// Uygulama durumu. Önizlemede telefonda (localStorage) saklanır; canlı sürümde Supabase'e bağlanır.
const KEY = 'cevrem2';
const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

const BOS = {
  il: null, rol: 'kullanici', ben: { ad: 'Sen', kadi: 'sen', bio: '' }, ilGecmisi: [],
  postlar: [], hikayeler: [], begeni: {}, takip: {}, yorumlar: {}, mesajlar: {},
  sepet: { bid: null, kalem: {} }, siparisler: [], damga: {}, kuponlar: {}, oylar: {}, kanKatil: {}, ilanlar: [], basvurular: {},
  ayar: {}, // il → { moduller: [{id, acik, ad}], pano: {gün: ₺}, kapasite, oneFiyat }
  panolar: {}, // il → [{id, bid, baslik, baslangic, gun, tutar, durum}]
  sikayetler: null, isletmeSiparis: null, okundu: {}
};

function oku() { try { return { ...BOS, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { ...BOS }; } }

export function varsayilanModuller() { return MODULLER.map((m) => ({ id: m.id, acik: true, ad: m.ad })); }

export function AppProvider({ children }) {
  const [s, setS] = useState(oku);
  const [yigin, setYigin] = useState([{ r: 'ana' }]);
  const [toast, setToast] = useState('');
  const tt = useRef();
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* yer yok */ } }, [s]);
  const set = useCallback((f) => setS((o) => ({ ...o, ...(typeof f === 'function' ? f(o) : f) })), []);

  const veri = useMemo(() => (s.il ? ornekIl(s.il) : null), [s.il]);
  const ayar = (s.il && s.ayar[s.il]) || {};
  const moduller = useMemo(() => (ayar.moduller || varsayilanModuller()), [ayar.moduller]);
  const paketler = PANO_PAKETLERI.map((p) => ({ ...p, fiyat: ayar.pano?.[p.gun] ?? p.fiyat }));
  const kapasite = ayar.kapasite ?? PANO_KAPASITE;
  const anaPano = { ...ANA_PANO, fiyat: ayar.anaPano ?? ANA_PANO.fiyat };
  const oneFiyat = ayar.oneFiyat ?? ONE_CIKARMA_FIYAT;

  const say = useCallback((t) => { setToast(t); clearTimeout(tt.current); tt.current = setTimeout(() => setToast(''), 2800); }, []);
  const git = useCallback((r, p = {}) => { setYigin((y) => [...y, { r, ...p }]); window.scrollTo(0, 0); }, []);
  const sekme = useCallback((r) => { setYigin([{ r }]); window.scrollTo(0, 0); }, []);
  const geri = useCallback(() => { setYigin((y) => (y.length > 1 ? y.slice(0, -1) : y)); }, []);
  const ilSec = useCallback((kod) => { set((o) => ({ il: kod, ilGecmisi: [kod, ...o.ilGecmisi.filter((k) => k !== kod)].slice(0, 4), sepet: { bid: null, kalem: {} } })); setYigin([{ r: 'ana' }]); window.scrollTo(0, 0); }, [set]);

  const isletme = useCallback((id) => veri?.isletmeler.find((b) => b.id === id), [veri]);
  const kullanici = useCallback((id) => (id === 'ben' ? { id: 'ben', ...s.ben, renk: '#ff8a3d' } : veri?.kullanicilar.find((u) => u.id === id)), [veri, s.ben]);

  window.__git = git; window.__sekme = sekme;
  const ctx = { s, set, veri, moduller, ayar, paketler, kapasite, oneFiyat, anaPano, ekran: yigin[yigin.length - 1], derinlik: yigin.length, git, geri, sekme, ilSec, say, toast, isletme, kullanici };
  return <Ctx.Provider value={ctx}>{children}</Ctx.Provider>;
}
