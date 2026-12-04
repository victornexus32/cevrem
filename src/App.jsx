import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { sb } from './supabase.js';
import { Icon } from './ui.jsx';
import Welcome from './screens/Welcome.jsx';
import Auth from './screens/Auth.jsx';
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
  const [loc, setLoc] = useState({ ...FALLBACK, real: false, asked: false });
  const [toast, setToast] = useState('');
  const [cart, setCart] = useState(readCart);

  useEffect(() => {
    sb.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true); });
    const { data } = sb.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  const loadProfile = useCallback(async () => {
    if (!session) { setProfile(null); setMyBiz(null); return; }
    const { data: p } = await sb.from('profiles').select('*').eq('id', session.user.id).maybeSingle();
    setProfile(p);
    if (p?.role === 'business') {
      const { data: b } = await sb.from('businesses').select('*').eq('owner_id', p.id).maybeSingle();
      setMyBiz(b || null);
    } else setMyBiz(null);
  }, [session]);
  useEffect(() => { loadProfile(); }, [loadProfile]);

  const askLocation = useCallback(() => {
    if (!navigator.geolocation) { setLoc((l) => ({ ...l, asked: true })); return; }
    navigator.geolocation.getCurrentPosition(
      (p) => setLoc({ lat: p.coords.latitude, lng: p.coords.longitude, real: true, asked: true }),
      () => setLoc((l) => ({ ...l, asked: true })),
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 }
    );
  }, []);
  useEffect(() => { askLocation(); }, [askLocation]);

  useEffect(() => { try { localStorage.setItem('cevrem-cart', JSON.stringify(cart)); } catch {} }, [cart]);

  const say = useCallback((t) => { setToast(t); clearTimeout(window.__tt); window.__tt = setTimeout(() => setToast(''), 3200); }, []);
  const needLogin = useCallback((why) => {
    if (session) return false;
    say(why || 'Bunun için giriş yapmalısın.');
    go('hosgeldin');
    return true;
  }, [session, say]);

  const isBiz = profile?.role === 'business';
  const ctx = useMemo(() => ({ session, user: session?.user, profile, myBiz, isBiz, loc, askLocation, say, needLogin, cart, setCart, reload: loadProfile }),
    [session, profile, myBiz, isBiz, loc, askLocation, say, needLogin, cart, loadProfile]);

  // first visit → welcome
  useEffect(() => {
    if (!ready) return;
    if (!session && parts.length === 0) {
      let seen = false; try { seen = localStorage.getItem('cevrem-seen') === '1'; } catch {}
      if (!seen) go('hosgeldin');
    }
    if (session && isBiz && parts.length === 0) go(myBiz ? 'panel' : 'isletme-kur');
  }, [ready, session, isBiz, myBiz]); // eslint-disable-line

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
    case 'hosgeldin': screen = <Welcome />; bar = false; break;
    case 'kayit': screen = <Auth mode="signup" role={r1 === 'isletme' ? 'business' : 'customer'} />; bar = false; dark = r1 === 'isletme'; break;
    case 'giris': screen = <Auth mode="login" />; bar = false; break;
    case 'panel': screen = <Panel tab={r1} />; dark = true; break;
    case 'isletme-kur': screen = <BizSetup />; dark = true; bar = false; break;
    default: screen = <Discover />;
  }

  return (
    <Ctx.Provider value={ctx}>
      <ThemeColor dark={dark} />
      <div className={'app' + (dark ? ' dark' : '') + (bar ? '' : ' nobar')}>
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
