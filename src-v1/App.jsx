import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { sb } from './supabase.js';
import { Capacitor, SystemBars, SystemBarsStyle } from '@capacitor/core';
import { Icon } from './ui.jsx';
import { errText } from './lib.js';
import { getLocation, hasLocationPermission } from './geo.js';
import Legal, { Licenses } from './screens/Legal.jsx';
import Settings, { Blocked, Contact, DeleteAccount, Imprint } from './screens/Settings.jsx';
import Admin from './screens/Admin.jsx';
import { ConsentGate } from './components/Consent.jsx';
import Welcome from './screens/Welcome.jsx';
import Auth, { Forgot, NewPassword } from './screens/Auth.jsx';
import Discover from './screens/Discover.jsx';
import Feed from './screens/Feed.jsx';
import BusinessPage from './screens/BusinessPage.jsx';
import Checkout from './screens/Checkout.jsx';
import { MyOrders, OrderTrack } from './screens/Orders.jsx';
import CheckIn from './screens/CheckIn.jsx';
import { Inbox, Chat } from './screens/Messages.jsx';
import Profile from './screens/Profile.jsx';
import PostDetail from './screens/PostDetail.jsx';
import Panel from './screens/Panel.jsx';
import BizSetup from './screens/BizSetup.jsx';

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

const FALLBACK = { lat: 41.0082, lng: 28.9784 }; // İstanbul, if location is denied

function useHash() {
  const [h, setH] = useState(location.hash);
  useEffect(() => {
    const f = () => { setH(location.hash); window.scrollTo(0, 0); };
    addEventListener('hashchange', f);
    return () => removeEventListener('hashchange', f);
  }, []);
  return h.replace(/^#\/?/, '').split('?')[0].split('/').filter(Boolean);
}

export const go = (path) => { location.hash = '#/' + path.replace(/^\//, ''); };

function readCart() { try { return JSON.parse(localStorage.getItem('cevrem-cart') || '{}'); } catch { return {}; } }

export default function App() {
  const parts = useHash();
  const [session, setSession] = useState(null);
  const [ready, setReady] = useState(false);
  const [profile, setProfile] = useState(null);
  const [myBiz, setMyBiz] = useState(null);
  const [status, setStatus] = useState(null);
  const [platform, setPlatform] = useState(null);
  const [loc, setLoc] = useState(() => { try { const l = JSON.parse(localStorage.getItem('cevrem-place')); if (l?.lat) return { ...l, real: false, picked: true }; } catch { /* yok */ } return { ...FALLBACK, real: false }; });
  const [toast, setToast] = useState('');
  const [cart, setCart] = useState(readCart);

  useEffect(() => {
    sb.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true); });
    const { data } = sb.auth.onAuthStateChange((e, s) => { setSession((old) => (old?.user?.id === s?.user?.id && old?.access_token === s?.access_token ? old : s)); if (e === 'PASSWORD_RECOVERY') go('yeni-sifre'); });
    return () => data.subscription.unsubscribe();
  }, []);

  const reloadPlatform = useCallback(() => sb.from('platform_info').select('*').maybeSingle().then(({ data }) => data && setPlatform(data)), []);
  useEffect(() => { reloadPlatform(); }, [reloadPlatform]);

  const uid = session?.user?.id;
  const loadProfile = useCallback(async () => {
    if (!uid) { setProfile(null); setMyBiz(null); setStatus(null); return; }
    const [{ data: p }, { data: st }] = await Promise.all([sb.from('profiles').select('*').eq('id', uid).maybeSingle(), sb.rpc('my_status')]);
    if (st) setStatus(st);
    setProfile(p);
    if (p?.role === 'business') {
      const { data: b } = await sb.from('businesses').select('*').eq('owner_id', p.id).maybeSingle();
      setMyBiz(b || null);
    } else setMyBiz(null);
  }, [uid]);
  useEffect(() => { loadProfile(); }, [loadProfile]);

  const askLocation = useCallback(() => {
    return getLocation().then((p) => { setLoc({ ...p, real: true }); try { localStorage.removeItem('cevrem-place'); } catch { /* yok */ } return true; })
      .catch(() => { say('Konum alınamadı. Haritada yerini kendin seçebilirsin.'); return false; });
  }, []); // eslint-disable-line
  const pickPlace = useCallback((p) => { setLoc({ ...p, real: false, picked: true }); try { localStorage.setItem('cevrem-place', JSON.stringify(p)); } catch { /* yok */ } }, []);
  // izin penceresi kendiliğinden açılmaz; yalnızca izin zaten varsa konum okunur
  useEffect(() => { hasLocationPermission().then((ok) => ok && askLocation()); }, [askLocation]);

  useEffect(() => { try { localStorage.setItem('cevrem-cart', JSON.stringify(cart)); } catch {} }, [cart]);

  const say = useCallback((t) => { setToast(t); clearTimeout(window.__tt); window.__tt = setTimeout(() => setToast(''), 3200); }, []);
  const needLogin = useCallback((why) => {
    if (session) return false;
    say(why || 'Bunun için giriş yapmalısın.');
    go('hosgeldin');
    return true;
  }, [session, say]);

  const block = useCallback(async (id, name) => {
    const { error } = await sb.from('blocks').insert({ blocker_id: uid, blocked_id: id });
    if (error && error.code !== '23505') { say(errText(error)); return false; }
    say((name || 'Kişi') + ' engellendi. Birbirinizin içeriğini görmez, mesajlaşamazsınız.');
    return true;
  }, [uid, say]);
  const logout = useCallback(async () => { await sb.auth.signOut({ scope: 'local' }); say('Çıkış yapıldı'); go('hosgeldin'); }, [say]);
  const canTrade = !!status?.commerce;

  const isBiz = profile?.role === 'business';
  const ctx = useMemo(() => ({ session, user: session?.user, profile, myBiz, isBiz, status, platform, reloadPlatform, canTrade, loc, askLocation, pickPlace, say, needLogin, block, logout, cart, setCart, reload: loadProfile }),
    [session, profile, myBiz, isBiz, status, platform, reloadPlatform, canTrade, loc, askLocation, pickPlace, say, needLogin, block, logout, cart, loadProfile]);

  // first visit → welcome
  useEffect(() => {
    if (!ready) return;
    if (!session && parts.length === 0) {
      let seen = false; try { seen = localStorage.getItem('cevrem-seen') === '1'; } catch {}
      if (!seen) go('hosgeldin');
    }
    if (session && isBiz && status?.ok && parts.length === 0) go(myBiz ? 'panel' : 'isletme-kur');
  }, [ready, session, isBiz, myBiz, status]); // eslint-disable-line

  // Android geri tuşu + onay / şifre bağlantılarının uygulamada açılması
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let subs = [];
    import('@capacitor/app').then(async ({ App: Native }) => {
      subs = await Promise.all([Native.addListener('backButton', () => {
        const sheet = document.querySelector('.sheet-bg'); if (sheet) { sheet.click(); return; }
        const root = ['', '#/', '#/kesfet', '#/hosgeldin', '#/panel'].includes(location.hash);
        if (root) Native.exitApp(); else if (history.length > 1) history.back(); else go('');
      })]);
    });
    return () => subs.forEach((s) => s.remove());
  }, []);

  if (!ready) return <div className="app nobar" style={{ display: 'grid', placeItems: 'center' }}><span className="logo">Çevre<b>m</b></span></div>;

  const [r0, r1] = parts;
  let screen, dark = false, bar = true;
  switch (r0) {
    case undefined: case 'kesfet': screen = <Discover />; break;
    case 'akis': screen = <Feed />; break;
    case 'mesajlar': screen = <Inbox />; break;
    case 'mesaj': screen = <Chat id={r1} />; bar = false; break;
    case 'profil': screen = <Profile id={r1} />; break;
    case 'isletme': screen = <BusinessPage id={r1} />; dark = true; bar = false; break;
    case 'sepet': screen = <Checkout bid={r1} />; bar = false; break;
    case 'siparislerim': screen = <MyOrders />; break;
    case 'siparis': screen = <OrderTrack id={r1} />; bar = false; break;
    case 'checkin': screen = <CheckIn bid={r1} />; bar = false; break;
    case 'post': screen = <PostDetail id={r1} />; bar = false; break;
    case 'ayarlar': screen = <Settings />; dark = isBiz; bar = false; break;
    case 'yasal': screen = <Legal id={r1} />; bar = false; break;
    case 'lisanslar': screen = <Licenses />; bar = false; break;
    case 'kunye': screen = <Imprint />; bar = false; break;
    case 'iletisim': screen = <Contact />; bar = false; break;
    case 'hesap-sil': screen = <DeleteAccount />; bar = false; break;
    case 'engellenenler': screen = <Blocked />; bar = false; break;
    case 'yonetim': screen = <Admin />; bar = false; break;
    case 'sifremi-unuttum': screen = <Forgot />; bar = false; break;
    case 'yeni-sifre': screen = <NewPassword />; bar = false; break;
    case 'hosgeldin': screen = <Welcome />; bar = false; break;
    case 'kayit': screen = <Auth mode="signup" role={r1 === 'isletme' ? 'business' : 'customer'} />; bar = false; dark = r1 === 'isletme'; break;
    case 'giris': screen = <Auth mode="login" />; bar = false; break;
    case 'panel': screen = <Panel tab={r1} />; dark = true; break;
    case 'isletme-kur': screen = <BizSetup />; dark = true; bar = false; break;
    default: screen = <Discover />;
  }

  const free = ['yasal', 'hesap-sil', 'iletisim', 'kunye', 'lisanslar', 'yeni-sifre', 'sifremi-unuttum', 'ayarlar'].includes(r0);
  if (session && status && !free) {
    if (status.suspended) { bar = false; dark = false; screen = <div className="pad col" style={{ paddingTop: 80 }}><h1>Hesabın askıya alındı</h1><p style={{ margin: 0 }}>Topluluk kurallarına aykırı içerik nedeniyle hesabın kullanıma kapatıldı. Karara itiraz edebilirsin; itirazı bir insan inceler.</p><a className="btn block" href="#/iletisim">İtiraz et</a><a className="btn ghost block" href="#/hesap-sil">Hesabımı sil</a><button className="btn ghost block" onClick={logout}>Çıkış yap</button></div>; }
    else if (!status.ok) { bar = false; dark = false; screen = <ConsentGate />; }
  }

  return (
    <Ctx.Provider value={ctx}>
      <ThemeColor dark={dark} />
      <div className={'app' + (dark ? ' dark' : '') + (bar ? '' : ' nobar')}>
        {status?.tester && !status.ready && bar && <div className="testbar">Test sürümü · siparişler gerçek değildir</div>}
        {screen}
        {bar && <TabBar here={r0 || 'kesfet'} isBiz={isBiz} dark={dark} myBiz={myBiz} />}
        {toast && <div className="toast" role="status">{toast}</div>}
      </div>
    </Ctx.Provider>
  );
}

function ThemeColor({ dark }) {
  useEffect(() => {
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#0E0E0E' : '#FFFFFF');
    if (Capacitor.isNativePlatform()) SystemBars.setStyle({ style: dark ? SystemBarsStyle.Dark : SystemBarsStyle.Light }).catch(() => {});
    document.body.style.background = dark ? '#0E0E0E' : '#E9E6DF';
  }, [dark]);
  return null;
}

function TabBar({ here, isBiz, dark }) {
  const items = isBiz
    ? [['panel', 'Panel', 'store'], ['kesfet', 'Keşfet', 'compass'], ['akis', 'Akış', 'feed'], ['mesajlar', 'Mesajlar', 'chat']]
    : [['kesfet', 'Keşfet', 'compass'], ['akis', 'Akış', 'feed'], ['siparislerim', 'Siparişler', 'bag'], ['mesajlar', 'Mesajlar', 'chat'], ['profil', 'Profil', 'user']];
  return (
    <nav className={'tabbar' + (dark ? ' dark' : '')} aria-label="Ana menü">
      {items.map(([k, l, ic]) => (
        <a key={k} href={'#/' + k} className={here === k ? 'on' : ''} aria-current={here === k ? 'page' : undefined}>
          <Icon n={ic} />{l}
        </a>
      ))}
    </nav>
  );
}
