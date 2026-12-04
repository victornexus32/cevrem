import React, { useState } from 'react';
import { sb } from '../supabase.js';
import { errText } from '../lib.js';
import { Top } from '../ui.jsx';
import { go, useApp } from '../App.jsx';

export default function Auth({ mode, role }) {
  const { say } = useApp();
  const isBiz = role === 'business';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [ok, setOk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [sent, setSent] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setErr('');
    if (mode === 'signup' && !ok) { setErr('Devam etmek için kullanım koşullarını kabul etmelisin.'); return; }
    setBusy(true);
    try {
      if (mode === 'signup') {
        const { data, error } = await sb.auth.signUp({
          email: email.trim(), password: pass,
          options: { data: { role, full_name: name.trim() }, emailRedirectTo: location.origin + location.pathname }
        });
        if (error) throw error;
        if (!data.session) { setSent(true); return; }
        say('Hoş geldin!');
        go(isBiz ? 'isletme-kur' : 'kesfet');
      } else {
        const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password: pass });
        if (error) throw error;
        say('Giriş yapıldı');
        go('');
      }
    } catch (e2) { setErr(errText(e2)); } finally { setBusy(false); }
  }

  if (sent) return (
    <div>
      <Top back title="E-postanı onayla" />
      <div className="pad col">
        <div className="note ok">Hesabın oluşturuldu. <b>{email}</b> adresine bir onay linki gönderdik.</div>
        <p style={{ margin: 0 }}>Gelen kutundaki linke dokun, sonra buraya dönüp giriş yap. E-posta birkaç dakika içinde gelmezse spam klasörüne bak.</p>
        <a className="btn block" href="#/giris">Giriş yap</a>
      </div>
    </div>
  );

  return (
    <div>
      <Top back title={mode === 'login' ? 'Giriş yap' : isBiz ? 'İşletme kaydı' : 'Müşteri kaydı'} />
      <form className="pad col" style={{ gap: 16 }} onSubmit={submit}>
        {mode === 'signup' && (
          <div className="col" style={{ gap: 4 }}>
            {isBiz && <span style={{ fontSize: 10.5, fontWeight: 800, letterSpacing: '.14em', color: 'var(--accent)' }}>SANAL VİTRİN</span>}
            <h2 style={{ fontSize: 26, fontWeight: 800 }}>{isBiz ? 'Sanal vitrinini aç' : 'Hesabını oluştur'}</h2>
            <p className="muted" style={{ margin: 0 }}>{isBiz ? 'İlk 3 ay ücretsiz, sonra ayda ₺499. Siparişlerinden komisyon almayız.' : 'Çevrendeki dükkânları keşfet, sipariş ver, paylaş. Her şey ücretsiz.'}</p>
          </div>
        )}
        {mode === 'signup' && (
          <label className="f">{isBiz ? 'Yetkili kişi (ad soyad)' : 'Ad soyad'}
            <input required value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder="Adın ve soyadın" />
          </label>
        )}
        <label className="f">E-posta
          <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="ornek@mail.com" />
        </label>
        <label className="f">Şifre
          <input required type="password" minLength={6} value={pass} onChange={(e) => setPass(e.target.value)} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} placeholder="En az 6 karakter" />
        </label>
        {mode === 'signup' && (
          <label className="row small" style={{ alignItems: 'flex-start', cursor: 'pointer' }}>
            <input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} style={{ width: 20, height: 20, margin: 0, accentColor: 'var(--accent)', flex: 'none' }} />
            <span>Kullanım koşullarını ve KVKK aydınlatma metnini okudum, kabul ediyorum.</span>
          </label>
        )}
        {err && <div className="note err" role="alert">{err}</div>}
        <button className="btn block" disabled={busy}>{busy ? 'Bekle…' : mode === 'login' ? 'Giriş yap' : isBiz ? 'Devam et' : 'Ücretsiz katıl'}</button>
        <p className="small muted" style={{ textAlign: 'center', margin: 0 }}>
          {mode === 'login'
            ? <>Hesabın yok mu? <a href="#/hosgeldin" style={{ fontWeight: 800, textDecoration: 'underline' }}>Kayıt ol</a></>
            : <>Zaten hesabın var mı? <a href="#/giris" style={{ fontWeight: 800, textDecoration: 'underline' }}>Giriş yap</a></>}
        </p>
      </form>
    </div>
  );
}
