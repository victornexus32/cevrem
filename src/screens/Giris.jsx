import React, { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { sb } from '../supabase.js';
import { errText } from '../lib.js';
import { WEB, DOCS } from '../legal.js';
import { useApp } from '../store.jsx';
import { Ikon, Ust, Sheet } from '../ui.jsx';
import { YasalGovde } from './Ayarlar.jsx';

const adres = () => (Capacitor.isNativePlatform() ? WEB : location.origin + location.pathname);
const guclu = (p) => p.length >= 8 && /\p{L}/u.test(p) && /\d/.test(p);

function Onaylar({ v, setV }) {
  const { platform } = useApp();
  const [doc, setDoc] = useState(null);
  const l = (k, t) => <button type="button" className="link" style={{ fontSize: 'inherit' }} onClick={() => setDoc(k)}>{t}</button>;
  const Kutu = ({ k, children }) => (
    <label className="row" style={{ alignItems: 'flex-start', fontSize: 14, fontWeight: 500, color: 'var(--ink)', flexDirection: 'row' }}>
      <input type="checkbox" checked={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.checked })} style={{ width: 22, height: 22, padding: 0, flex: 'none', accentColor: 'var(--acc)' }} />
      <span>{children}</span>
    </label>);
  return (
    <div className="kart kart-p col" style={{ gap: 14 }}>
      <Kutu k="adult">18 yaşımı doldurdum.</Kutu>
      <Kutu k="terms">{l('kosullar', 'Kullanım koşullarını')} ve {l('topluluk', 'topluluk kurallarını')} kabul ediyorum.</Kutu>
      <Kutu k="kvkk">{l('kvkk', 'KVKK aydınlatma metnini')} okudum, anladım.</Kutu>
      <Sheet acik={!!doc} kapat={() => setDoc(null)} baslik={doc && DOCS[doc].title}>{doc && <YasalGovde id={doc} p={platform} />}<button type="button" className="btn tam" onClick={() => setDoc(null)}>Kapat</button></Sheet>
    </div>
  );
}
const BOS_ONAY = { adult: false, terms: false, kvkk: false };

export function Giris() {
  const { say, platform, sekme, git } = useApp();
  const [mod, setMod] = useState('giris'); const [rol, setRol] = useState('customer');
  const [ad, setAd] = useState(''); const [ep, setEp] = useState(''); const [sf, setSf] = useState(''); const [kod, setKod] = useState('');
  const [onay, setOnay] = useState(BOS_ONAY); const [acik, setAcik] = useState(null);
  const [hata, setHata] = useState(''); const [mesgul, setMesgul] = useState(false); const [gonderildi, setGonderildi] = useState(false);
  useEffect(() => { if (mod === 'kayit') sb.rpc('signup_state', { p_code: '' }).then(({ data }) => setAcik(data ? data.open : true)); }, [mod]);
  async function gonder(e) {
    e.preventDefault(); setHata('');
    try {
      setMesgul(true);
      if (mod === 'sifre') { const { error } = await sb.auth.resetPasswordForEmail(ep.trim(), { redirectTo: adres() }); if (error) throw error; setGonderildi(true); return; }
      if (mod === 'giris') { const { error } = await sb.auth.signInWithPassword({ email: ep.trim(), password: sf }); if (error) throw error; say('Giriş yapıldı'); sekme('ana'); return; }
      if (!(onay.adult && onay.terms && onay.kvkk)) { setHata('Kaydı tamamlamak için üç kutuyu da işaretle.'); return; }
      if (!guclu(sf)) { setHata('Şifre en az 8 karakter olmalı, harf ve rakam içermeli.'); return; }
      if (!platform) { setHata('Bağlantı kurulamadı, tekrar dene.'); return; }
      if (acik === false) { const { data: st } = await sb.rpc('signup_state', { p_code: kod }); if (!st?.open && !st?.code_ok) { setHata('Davet kodu hatalı.'); return; } }
      const { data, error } = await sb.auth.signUp({ email: ep.trim(), password: sf, options: { emailRedirectTo: adres(), data: { role: rol, full_name: ad.trim(), adult: 'true', terms: platform.terms_version, kvkk: platform.kvkk_version, test_code: kod.trim() } } });
      if (error) throw error;
      if (!data.session) { setGonderildi(true); return; }
      say('Hoş geldin!'); sekme(rol === 'business' ? 'panel' : 'ana');
    } catch (e2) { setHata(errText(e2)); } finally { setMesgul(false); }
  }
  if (gonderildi) return (<div><Ust baslik="E-postana bak" /><div className="pad col" style={{ paddingTop: 16 }}>
    <div className="uyari" style={{ margin: 0 }}>{mod === 'sifre' ? 'Bu e-postayla bir hesap varsa şifre yenileme bağlantısı gönderdik.' : <><b>{ep}</b> adresine onay bağlantısı gönderdik. Bağlantıya dokunup buraya dönerek giriş yap.</>}</div>
    <p className="kucuk mut">Birkaç dakika içinde gelmezse spam klasörüne bak.</p>
    <button className="btn" onClick={() => { setGonderildi(false); setMod('giris'); }}>Giriş yap</button></div></div>);
  return (
    <div>
      <Ust baslik={{ giris: 'Giriş yap', kayit: 'Hesap oluştur', sifre: 'Şifremi unuttum' }[mod]} />
      <form className="form" style={{ paddingTop: 16 }} onSubmit={gonder}>
        {mod === 'kayit' && <>
          <div className="sekmeli" style={{ margin: 0 }}>{[['customer', 'Kullanıcı'], ['business', 'İşletme']].map(([v, l]) => <button type="button" key={v} className={rol === v ? 'on' : ''} onClick={() => setRol(v)}>{l}</button>)}</div>
          {rol === 'business' && <p className="kucuk mut" style={{ marginTop: -4 }}>Sanal vitrin açmak ve sipariş almak ücretsizdir. Komisyon alınmaz.</p>}
          <label>{rol === 'business' ? 'Yetkili kişinin adı soyadı' : 'Ad soyad'}<input required value={ad} onChange={(e) => setAd(e.target.value)} autoComplete="name" maxLength={60} /></label>
        </>}
        <label>E-posta<input required type="email" value={ep} onChange={(e) => setEp(e.target.value)} autoComplete="email" /></label>
        {mod !== 'sifre' && <label>Şifre<input required type="password" value={sf} onChange={(e) => setSf(e.target.value)} autoComplete={mod === 'giris' ? 'current-password' : 'new-password'} placeholder={mod === 'kayit' ? 'En az 8 karakter, harf ve rakam' : ''} /></label>}
        {mod === 'kayit' && acik === false && <label>Davet kodu<input value={kod} onChange={(e) => setKod(e.target.value)} placeholder="Çevrem henüz test aşamasında" /></label>}
        {mod === 'kayit' && <Onaylar v={onay} setV={setOnay} />}
        {hata && <div className="uyari" role="alert" style={{ margin: 0, color: '#ffc2cf', borderColor: 'rgba(255,92,122,.4)', background: 'rgba(255,92,122,.08)' }}>{hata}</div>}
        <button className="btn tam" disabled={mesgul}>{mesgul ? 'Bekle…' : { giris: 'Giriş yap', kayit: 'Hesap oluştur', sifre: 'Bağlantı gönder' }[mod]}</button>
        {mod === 'giris' && <button type="button" className="link" onClick={() => setMod('sifre')}>Şifremi unuttum</button>}
        <p className="kucuk mut" style={{ textAlign: 'center' }}>{mod === 'giris' ? <>Hesabın yok mu? <button type="button" className="link" onClick={() => setMod('kayit')}>Kayıt ol</button></> : <>Hesabın var mı? <button type="button" className="link" onClick={() => setMod('giris')}>Giriş yap</button></>}</p>
        <button type="button" className="kucuk mut" style={{ textDecoration: 'underline' }} onClick={() => git('yasal', { id: 'gizlilik' })}>Gizlilik politikası</button>
      </form>
    </div>
  );
}

export function YeniSifre() {
  const { oturum, say, sekme } = useApp();
  const [sf, setSf] = useState(''); const [hata, setHata] = useState('');
  return (<div><Ust baslik="Yeni şifre" />
    {!oturum ? <p className="pad mut" style={{ paddingTop: 16 }}>Bağlantının süresi dolmuş olabilir. Giriş ekranından yeni bağlantı iste.</p> :
      <form className="form" style={{ paddingTop: 16 }} onSubmit={async (e) => { e.preventDefault(); if (!guclu(sf)) { setHata('En az 8 karakter, harf ve rakam.'); return; } const { error } = await sb.auth.updateUser({ password: sf }); if (error) setHata(errText(error)); else { say('Şifren değişti'); sekme('ana'); } }}>
        <label>Yeni şifre<input type="password" autoComplete="new-password" value={sf} onChange={(e) => setSf(e.target.value)} /></label>
        {hata && <p className="kucuk" style={{ color: 'var(--bad)' }}>{hata}</p>}
        <button className="btn tam">Kaydet</button></form>}
  </div>);
}

// Metinler güncellenince yeniden onay ister
export function OnayKapisi() {
  const { platform, islem, cikis, git } = useApp();
  const [v, setV] = useState(BOS_ONAY); const [hata, setHata] = useState('');
  return (
    <div className="form" style={{ paddingTop: 'calc(40px + var(--ust))' }}>
      <span className="logo">Çevre<i>m</i></span>
      <h1 style={{ fontSize: 24 }}>Devam etmeden önce</h1>
      <p className="mut">Metinlerimiz yenilendi. Devam etmek için oku ve işaretle.</p>
      <Onaylar v={v} setV={setV} />
      {hata && <p className="kucuk" style={{ color: 'var(--bad)' }}>{hata}</p>}
      <button className="btn tam" disabled={!(v.adult && v.terms && v.kvkk) || !platform} onClick={async () => { const { error } = await sb.rpc('accept_legal', { p_terms: platform.terms_version, p_kvkk: platform.kvkk_version, p_adult: v.adult }); if (error) setHata(errText(error)); else islem.profilYukle(); }}>Devam et</button>
      <button className="btn ikinci tam" onClick={cikis}>Çıkış yap</button>
      <button className="kucuk mut" style={{ textDecoration: 'underline' }} onClick={() => git('hesap-sil')}>Hesabımı sil</button>
    </div>
  );
}

// Google Play'in istediği web adresi de bu sayfayı açar: .../#hesap-sil
export function HesapSil() {
  const { oturum, cikis, say, demo } = useApp();
  const [yaz, setYaz] = useState(''); const [mesgul, setMesgul] = useState(false); const [bitti, setBitti] = useState(false);
  async function sil() {
    if (demo) { localStorage.removeItem('cevrem2'); location.reload(); return; }
    setMesgul(true);
    const { error } = await sb.functions.invoke('hesap-sil', { body: {} });
    setMesgul(false);
    if (error) { say('Silinemedi: ' + errText(error)); return; }
    setBitti(true); await cikis();
  }
  return (<div><Ust baslik="Hesabımı sil" />
    <div className="pad col" style={{ paddingTop: 16, gap: 14 }}>
      {bitti ? <div className="uyari" style={{ margin: 0 }}>Hesabın ve kişisel verilerin silindi.</div> : <>
        <p>Hesabını silince profilin, fotoğrafların, paylaşımların, yorumların, mesajların, ilanların ve işletme vitrinin kalıcı olarak silinir.</p>
        <p className="kucuk mut">Siparişlerin, yasal saklama süresi boyunca (3 yıl) adın ve iletişim bilgilerin çıkarılarak saklanır. Bu işlem geri alınamaz.</p>
        {!oturum && !demo ? <SilmeTalebi />
          : <><label className="form" style={{ padding: 0 }}><span className="kucuk">Onaylamak için SİL yaz</span><input value={yaz} onChange={(e) => setYaz(e.target.value)} /></label>
            <button className="btn kirmizi tam" disabled={yaz.trim().toLocaleUpperCase('tr') !== 'SİL' || mesgul} onClick={sil}>{mesgul ? 'Siliniyor…' : 'Hesabımı kalıcı olarak sil'}</button></>}
      </>}
    </div></div>);
}

function SilmeTalebi() {
  const { git, say } = useApp();
  const [ep, setEp] = useState(''); const [ok, setOk] = useState(false);
  if (ok) return <div className="uyari" style={{ margin: 0 }}>Talebin alındı. Hesabın en geç 30 gün içinde silinir ve sonuç bu e-postaya bildirilir.</div>;
  return (<div className="col" style={{ gap: 12 }}>
    <button className="btn tam" onClick={() => git('giris')}>Giriş yapıp hemen sil</button>
    <p className="kucuk mut">Giriş yapamıyorsan hesabının kayıtlı olduğu e-postayı yaz, talebini elle işleriz.</p>
    <input type="email" value={ep} onChange={(e) => setEp(e.target.value)} placeholder="Kayıtlı e-posta adresin" aria-label="E-posta" />
    <button className="btn ikinci tam" disabled={!/^\S+@\S+\.\S+$/.test(ep)} onClick={async () => { const { error } = await sb.rpc('send_support', { p_topic: 'kvkk', p_email: ep, p_text: 'Hesabımın ve kişisel verilerimin silinmesini istiyorum.' }); if (error) say(errText(error)); else setOk(true); }}>Silme talebi gönder</button>
  </div>);
}
