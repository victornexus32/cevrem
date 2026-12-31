import React, { useEffect, useState } from 'react';
import { useApp } from './store.jsx';
import { Ikon } from './ui.jsx';
import { Karsilama, IlSec } from './screens/Il.jsx';
import Ana, { TumModuller, Arama, Bildirimler } from './screens/Ana.jsx';
import Modul from './screens/Modul.jsx';
import Harita from './screens/Harita.jsx';
import { IsletmePage, Sepet, SiparisTakip, Siparislerim } from './screens/Isletme.jsx';
import { KampanyaDetay } from './screens/Kampanya.jsx';
import { Kesfet, PostDetay, Paylas, HikayeGor, Profil, Mesajlar, Sohbet } from './screens/Sosyal.jsx';
import { Detay } from './screens/Detay.jsx';
import Panel from './screens/Panel.jsx';
import Yonetim from './screens/Yonetim.jsx';
import Ayarlar, { Yasal } from './screens/Ayarlar.jsx';
import { Giris, YeniSifre, OnayKapisi, HesapSil } from './screens/Giris.jsx';

export default function App() {
  const { s, ekran, toast, hazir, oturum, durum, veri } = useApp();
  const [hikaye, setHikaye] = useState(null);
  useEffect(() => { window.__hikaye = setHikaye; }, []);

  const t = toast && <div className="toast" role="status">{toast}</div>;
  if (!hazir) return <div className="uyg barsiz" style={{ display: 'grid', placeItems: 'center' }}><span className="logo" style={{ fontSize: 28 }}>Çevre<i>m</i></span></div>;
  const r = ekran.r.startsWith('yasal:') ? 'yasal' : ekran.r;
  const acikSayfa = { yasal: <Yasal id={ekran.id || ekran.r.split(':')[1]} />, 'hesap-sil': <HesapSil />, giris: <Giris />, 'yeni-sifre': <YeniSifre /> }[r];
  if (acikSayfa && (!s.il || ['yasal', 'hesap-sil', 'yeni-sifre'].includes(r))) return <div className="uyg barsiz">{acikSayfa}{t}</div>;
  if (oturum && durum?.suspended) return <div className="uyg barsiz"><div className="pad col" style={{ paddingTop: 80 }}><h1>Hesabın askıya alındı</h1><p>Topluluk kurallarına aykırı içerik nedeniyle hesabın kapatıldı. Ayarlar'daki Bize ulaş ile itiraz edebilirsin.</p></div><HesapSil /></div>;
  if (oturum && durum && !durum.ok) return <div className="uyg barsiz"><OnayKapisi />{t}</div>;
  if (!s.il) return (<div className="uyg barsiz">{r === 'ilsec' ? <IlSec ilk /> : r === 'giris' ? <Giris /> : <Karsilama />}{t}</div>);
  if (!veri) return <div className="uyg barsiz" style={{ display: 'grid', placeItems: 'center' }}><span className="mut">Yükleniyor…</span></div>;

  let el, bar = true;
  switch (r) {
    case 'giris': el = <Giris />; bar = false; break;
    case 'ana': el = <Ana />; break;
    case 'ilsec': el = <IlSec />; bar = false; break;
    case 'tum': el = <TumModuller />; break;
    case 'ara': el = <Arama q={ekran.q} />; break;
    case 'bildirim': el = <Bildirimler />; break;
    case 'modul': el = <Modul id={ekran.id} />; break;
    case 'harita': el = <Harita tur={ekran.tur} />; break;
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
      {t}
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
