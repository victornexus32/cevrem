import React from 'react';
import { Icon } from '../ui.jsx';

const seen = () => { try { localStorage.setItem('cevrem-seen', '1'); } catch {} };

export default function Welcome() {
  return (
    <div style={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column', padding: 'calc(24px + var(--safe-area-inset-top, env(safe-area-inset-top, 0px))) 20px calc(24px + var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px)))' }}>
      <div className="col" style={{ flex: 1, justifyContent: 'center', alignItems: 'center', textAlign: 'center', gap: 14 }}>
        <div style={{ width: 88, height: 88, borderRadius: 26, background: '#C2410C', display: 'grid', placeItems: 'center' }}>
          <svg width="50" height="50" viewBox="0 0 48 48" fill="none" aria-hidden="true">
            <circle cx="24" cy="24" r="17" stroke="#fff" strokeWidth="3" strokeDasharray="5 5" />
            <path d="M24 34s-8-6.8-8-12.3a8 8 0 0 1 16 0C32 27.2 24 34 24 34z" fill="#fff" />
            <circle cx="24" cy="21.5" r="3" fill="#C2410C" />
          </svg>
        </div>
        <h1 style={{ fontSize: 42, fontWeight: 800, letterSpacing: '-0.03em' }}>Çevrem</h1>
        <p style={{ margin: 0, fontSize: 16, maxWidth: 300 }}>Çevrendeki her dükkân, her fırsat ve her komşu tek uygulamada.</p>
        <div className="row wrap" style={{ justifyContent: 'center', gap: 6 }}>
          {['Yakınımda ne var', 'Sipariş ver', 'Paylaş, mesajlaş'].map((t) => <span key={t} className="chip" style={{ height: 30, fontSize: 12 }}>{t}</span>)}
        </div>
      </div>

      <div className="col" style={{ gap: 12 }}>
        <span className="small muted" style={{ textAlign: 'center', fontWeight: 700 }}>Nasıl katılmak istersin?</span>
        <a href="#/kayit/musteri" onClick={seen} className="row" style={{ background: '#C2410C', color: '#fff', borderRadius: 18, padding: 16, gap: 14 }}>
          <span style={{ width: 48, height: 48, borderRadius: 14, background: 'rgba(255,255,255,.18)', display: 'grid', placeItems: 'center' }}><Icon n="user" color="#fff" /></span>
          <span className="col grow" style={{ gap: 2 }}><b style={{ fontSize: 16 }}>Müşteri olarak katıl</b><span style={{ fontSize: 12.5, color: '#FFE8DA' }}>Keşfet, sipariş ver, paylaş · Her şey ücretsiz</span></span>
          <Icon n="chevron" color="#fff" />
        </a>
        <a href="#/kayit/isletme" onClick={seen} className="row" style={{ background: '#141414', color: '#fff', borderRadius: 18, padding: 16, gap: 14, position: 'relative' }}>
          <span style={{ width: 48, height: 48, borderRadius: 14, background: 'rgba(255,255,255,.12)', display: 'grid', placeItems: 'center' }}><Icon n="store" color="#fff" /></span>
          <span className="col grow" style={{ gap: 2 }}>
            <span style={{ fontSize: 10.5, fontWeight: 800, letterSpacing: '.14em', color: '#F5B83D' }}>SANAL VİTRİN</span>
            <b style={{ fontSize: 16 }}>İşletme olarak katıl</b>
            <span style={{ fontSize: 12.5, color: '#D6D1C7' }}>Dükkânını telefona taşı · İlk 3 ay ücretsiz</span>
          </span>
          <Icon n="chevron" color="#fff" />
          <span className="badge" style={{ position: 'absolute', right: 14, top: -10, background: '#FEF08A', color: '#713F12', borderRadius: 999, padding: '3px 9px' }}>Siparişten komisyon yok</span>
        </a>
        <p style={{ margin: '4px 0 0', textAlign: 'center', fontSize: 14 }}>
          Zaten hesabın var mı? <a href="#/giris" onClick={seen} style={{ fontWeight: 800, color: '#9A3412', textDecoration: 'underline' }}>Giriş yap</a>
        </p>
        <a href="#/kesfet" onClick={seen} className="small muted" style={{ textAlign: 'center', textDecoration: 'underline', padding: 8 }}>Kayıt olmadan göz at</a>
        <p className="small muted" style={{ textAlign: 'center', margin: 0 }}><a className="link" href="#/yasal/gizlilik">Gizlilik</a> · <a className="link" href="#/yasal/kosullar">Koşullar</a> · <a className="link" href="#/kunye">İletişim</a></p>
      </div>
    </div>
  );
}
