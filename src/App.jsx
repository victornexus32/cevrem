import React, { useEffect, useState } from 'react';
import { useApp } from './store.jsx';
import { Ikon } from './ui.jsx';
import { Karsilama, IlSec } from './screens/Il.jsx';
import Ana, { TumModuller, Arama, Bildirimler } from './screens/Ana.jsx';
import Modul from './screens/Modul.jsx';
import { IsletmePage, Sepet, SiparisTakip, Siparislerim } from './screens/Isletme.jsx';
import { KampanyaDetay } from './screens/Kampanya.jsx';
import { Kesfet, PostDetay, Paylas, HikayeGor, Profil, Mesajlar, Sohbet } from './screens/Sosyal.jsx';
import { Detay } from './screens/Detay.jsx';
import Panel from './screens/Panel.jsx';
import Yonetim from './screens/Yonetim.jsx';
import Ayarlar, { Yasal } from './screens/Ayarlar.jsx';

export default function App() {
  const { s, ekran, toast, sekme } = useApp();
  const [hikaye, setHikaye] = useState(null);
  useEffect(() => { window.__hikaye = setHikaye; }, []);

  if (!s.il) return (<div className="uyg barsiz">{ekran.r === 'ilsec' ? <IlSec ilk /> : <Karsilama />}{toast && <div className="toast" role="status">{toast}</div>}</div>);

  const r = ekran.r;
  let el, bar = true;
  switch (r) {
    case 'ana': el = <Ana />; break;
    case 'ilsec': el = <IlSec />; bar = false; break;
    case 'tum': el = <TumModuller />; break;
    case 'ara': el = <Arama q={ekran.q} />; break;
    case 'bildirim': el = <Bildirimler />; break;
    case 'modul': el = <Modul id={ekran.id} />; break;
    case 'isletme': el = <IsletmePage id={ekran.id} />; bar = false; break;
    case 'sepet': el = <Sepet />; bar = false; break;
    case 'siparis': el = <SiparisTakip id={ekran.id} />; bar = false; break;
    case 'siparislerim': el = <Siparislerim />; break;
    case 'kampanya': el = <KampanyaDetay id={ekran.id} />; bar = false; break;
    case 'detay': el = <Detay tur={ekran.tur} id={ekran.id} />; bar = false; break;
    case 'kesfet': el = <Kesfet />; break;
    case 'post': el = <PostDetay id={ekran.id} />; bar = false; break;
    case 'paylas': el = <Paylas tur={ekran.tur} />; bar = false; break;
    case 'profil': el = <Profil id={ekran.id} />; break;
    case 'mesajlar': el = <Mesajlar />; break;
    case 'sohbet': el = <Sohbet id={ekran.id} />; bar = false; break;
    case 'panel': el = <Panel sekme={ekran.sekme} />; break;
    case 'yonetim': el = <Yonetim sekme={ekran.sekme} />; break;
    case 'ayarlar': el = <Ayarlar />; bar = false; break;
    case 'yasal': el = <Yasal id={ekran.id} />; bar = false; break;
    default: el = <Ana />;
  }
  return (
    <div className={'uyg' + (bar ? '' : ' barsiz')}>
      {el}
      {bar && <Sekmeler aktif={r} />}
      {hikaye && <HikayeGor {...hikaye} kapat={() => setHikaye(null)} />}
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}

function Sekmeler({ aktif }) {
  const { sekme, git, s } = useApp();
  const items = [['ana', 'Ana Sayfa', 'House'], ['kesfet', 'Keşfet', 'Compass'], null, ['mesajlar', 'Mesajlar', 'MessageCircle'], ['profil', 'Profil', 'CircleUser']];
  return (
    <div className="sekmeler"><nav aria-label="Ana menü">
      {items.map((x, i) => x ? (
        <button key={x[0]} className={'sek' + (aktif === x[0] || (x[0] === 'ana' && ['tum', 'modul', 'ara', 'bildirim'].includes(aktif)) || (x[0] === 'profil' && ['panel', 'yonetim', 'siparislerim'].includes(aktif)) ? ' on' : '')} onClick={() => sekme(x[0])}>
          <Ikon ad={x[2]} size={22} />{x[1]}
        </button>
      ) : <button key="orta" className="sek-orta" aria-label="Paylaş" onClick={() => git('paylas', { tur: 'gonderi' })}><Ikon ad="Plus" size={26} sw={2.4} /></button>)}
    </nav></div>
  );
}
