import React, { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { sb } from '../supabase.js';
import { errText } from '../lib.js';
import { Top } from '../ui.jsx';
import { WEB } from '../legal.js';
import { ConsentBoxes, NO_CONSENT, consentOk } from '../components/Consent.jsx';
import { go, useApp } from '../App.jsx';

export const redirectUrl = () => (Capacitor.isNativePlatform() ? WEB : location.origin + location.pathname);
const strong = (p) => p.length >= 8 && /\p{L}/u.test(p) && /\d/.test(p);

export default function Auth({ mode, role }) {
  const { say, platform } = useApp();
  const isBiz = role === 'business';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [ok, setOk] = useState(NO_CONSENT);
  const [open, setOpen] = useState(null);
  const [code, setCode] = useState('');
  useEffect(() => { if (mode === 'signup') sb.rpc('signup_state', { p_code: '' }).then(({ data }) => setOpen(data ? data.open : true)); }, [mode]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [sent, setSent] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setErr('');
    if (mode === 'signup' && !consentOk(ok)) { setErr('Kaydı tamamlamak için üç kutuyu da işaretle.'); return; }
    if (mode === 'signup' && !strong(pass)) { setErr('Şifre en az 8 karakter olmalı, harf ve rakam içermeli.'); return; }
    if (mode === 'signup' && !platform) { setErr('Bağlantı kurulamadı, tekrar dene.'); return; }
    setBusy(true);
    try {
      if (mode === 'signup') {
        if (open === false) { const { data: st } = await sb.rpc('signup_state', { p_code: code }); if (!st?.open && !st?.code_ok) { setErr('Davet kodu hatalı.'); return; } }
        const { data, error } = await sb.auth.signUp({
          email: email.trim(), password: pass,
          options: { data: { role, full_name: name.trim(), adult: 'true', terms: platform.terms_version, kvkk: platform.kvkk_version, test_code: code.trim() }, emailRedirectTo: redirectUrl() }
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
            <p className="muted" style={{ margin: 0 }}>{isBiz ? 'İlk 3 ay ücretsiz, kart istemeyiz. Siparişlerinden komisyon almayız.' : 'Çevrendeki dükkânları keşfet, sipariş ver, paylaş. Her şey ücretsiz.'}</p>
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
          <input required type="password" minLength={mode === 'login' ? 1 : 8} value={pass} onChange={(e) => setPass(e.target.value)} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} placeholder={mode === 'login' ? 'Şifren' : 'En az 8 karakter, harf ve rakam'} />
        </label>
        {mode === 'signup' && (
          <>
            {open === false && <div className="note warn col" style={{ gap: 8 }}><span>Çevrem henüz herkese açılmadı. Test ekibindeysen davet kodunu yaz.</span><input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Davet kodu" aria-label="Davet kodu" autoCapitalize="characters" /></div>}
            <ConsentBoxes value={ok} onChange={setOk} />
          </>
        )}
        {mode === 'login' && <a className="link small" style={{ alignSelf: 'flex-end' }} href="#/sifremi-unuttum">Şifremi unuttum</a>}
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

export function Forgot() {
  const [email, setEmail] = useState(''); const [sent, setSent] = useState(false); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  async function send(e) {
    e.preventDefault(); setBusy(true); setErr('');
    const { error } = await sb.auth.resetPasswordForEmail(email.trim(), { redirectTo: redirectUrl() });
    setBusy(false); if (error) setErr(errText(error)); else setSent(true);
  }
  return (
    <div><Top back title="Şifremi unuttum" />
      {sent ? <div className="pad"><div className="note ok">Bu e-postayla bir hesap varsa şifre yenileme bağlantısı gönderdik. Gelen kutunu ve spam klasörünü kontrol et.</div></div> : (
        <form className="pad col" style={{ gap: 14 }} onSubmit={send}>
          <label className="f">E-posta<input required type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
          {err && <div className="note err" role="alert">{err}</div>}
          <button className="btn block" disabled={busy}>{busy ? 'Gönderiliyor…' : 'Bağlantı gönder'}</button>
        </form>)}
    </div>
  );
}

export function NewPassword() {
  const { user, say } = useApp();
  const [pass, setPass] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  async function save(e) {
    e.preventDefault(); setErr('');
    if (!strong(pass)) { setErr('Şifre en az 8 karakter olmalı, harf ve rakam içermeli.'); return; }
    setBusy(true); const { error } = await sb.auth.updateUser({ password: pass }); setBusy(false);
    if (error) setErr(errText(error)); else { say('Şifren değişti'); go(''); }
  }
  return (
    <div><Top back title="Yeni şifre" />
      {!user ? <div className="pad col"><div className="note warn">Bağlantının süresi dolmuş olabilir. Yeni bir bağlantı iste.</div><a className="btn block" href="#/sifremi-unuttum">Yeni bağlantı iste</a></div> : (
        <form className="pad col" style={{ gap: 14 }} onSubmit={save}>
          <label className="f">Yeni şifre<input required type="password" autoComplete="new-password" value={pass} onChange={(e) => setPass(e.target.value)} placeholder="En az 8 karakter, harf ve rakam" /></label>
          {err && <div className="note err" role="alert">{err}</div>}
          <button className="btn block" disabled={busy}>Kaydet</button>
        </form>)}
    </div>
  );
}
