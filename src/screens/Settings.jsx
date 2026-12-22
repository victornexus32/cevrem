import React, { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { sb } from '../supabase.js';
import { errText } from '../lib.js';
import { Top, Icon } from '../ui.jsx';
import { WEB } from '../legal.js';
import { go, useApp } from '../App.jsx';

function Item({ href, onClick, title, sub, danger }) {
  const C = href ? 'a' : 'button';
  return <C className="card row" style={{ padding: 14, textAlign: 'left', width: '100%', color: danger ? 'var(--danger)' : undefined }} href={href} onClick={onClick}><span className="col grow" style={{ gap: 0 }}><b>{title}</b>{sub && <span className="small muted">{sub}</span>}</span><Icon n="chevron" size={18} color="var(--muted)" /></C>;
}

async function saveJson(name, text) {
  if (Capacitor.isNativePlatform()) {
    const [{ Filesystem, Directory, Encoding }, { Share }] = await Promise.all([import('@capacitor/filesystem'), import('@capacitor/share')]);
    const { uri } = await Filesystem.writeFile({ path: name, data: text, directory: Directory.Cache, encoding: Encoding.UTF8 });
    await Share.share({ title: name, files: [uri] });
  } else {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
}

export default function Settings() {
  const { user, status, isBiz, say, logout } = useApp();
  async function download() {
    const { data, error } = await sb.rpc('my_data');
    if (error) { say(errText(error)); return; }
    try { await saveJson('cevrem-verilerim.json', JSON.stringify(data, null, 2)); } catch { /* paylaşım kapatıldı */ }
  }
  return (
    <div>
      <Top back title="Ayarlar" />
      <div className="col pad" style={{ gap: 8 }}>
        {user && <span className="small muted">{user.email}</span>}
        {status?.admin && <Item href="#/yonetim" title="Yönetim" sub="Şikâyetler, işletme onayı, başvurular" />}
        {user && !isBiz && <Item href="#/siparislerim" title="Siparişlerim" />}
        {user && <Item href="#/yeni-sifre" title="Şifremi değiştir" />}
        {user && <Item href="#/engellenenler" title="Engellediğim kişiler" />}
        {user && <Item onClick={download} title="Verilerimi indir" sub="Hesabındaki bütün bilgiler tek dosyada" />}
        <Item href="#/iletisim" title="Bize ulaş" sub="Destek, KVKK başvurusu, içerik bildirimi" />
        <Item href="#/yasal" title="Yasal metinler" sub="Koşullar, KVKK, gizlilik, topluluk kuralları" />
        <Item href="#/kunye" title="İletişim ve künye" />
        {user ? <><Item onClick={logout} title="Çıkış yap" /><Item href="#/hesap-sil" title="Hesabımı sil" sub="Hesabın ve verilerin kalıcı olarak silinir" danger /></> : <Item href="#/giris" title="Giriş yap" />}
        <p className="small muted" style={{ textAlign: 'center' }}>Çevrem {__APP_VERSION__}</p>
      </div>
    </div>
  );
}

export function Imprint() {
  const { platform: p } = useApp();
  const rows = p ? [['Ad / Unvan', p.owner_name], ['Vergi dairesi', p.tax_office], ['Vergi no', p.tax_no], ['MERSİS', p.mersis], ['Adres', p.address], ['E-posta', p.email], ['Telefon', p.phone], ['KEP', p.kep]].filter((r) => r[1]) : [];
  return (
    <div><Top back title="İletişim" /><div className="col pad">
      {rows.length ? <dl className="info">{rows.map(([k, x]) => <div key={k}><dt>{k}</dt><dd>{x}</dd></div>)}</dl> : <div className="note soft">Uygulama hazırlık aşamasında. İşletmeci bilgileri yayından önce burada yer alacak.</div>}
      <a className="btn block" href="#/iletisim">Bize yaz</a>
    </div></div>
  );
}

export function Blocked() {
  const { user, say, reload } = useApp();
  const [list, setList] = useState(null);
  const load = () => sb.rpc('my_blocks').then(({ data }) => setList(data || []));
  useEffect(() => { if (user) load(); }, [user]);
  return (
    <div><Top back title="Engellediğim kişiler" /><div className="col pad" style={{ gap: 8 }}>
      {list && !list.length && <div className="empty">Kimseyi engellemedin.</div>}
      {list?.map((b) => <div key={b.id} className="card row" style={{ padding: 12 }}><b className="grow">{b.full_name}</b><button className="btn sm ghost" onClick={async () => { const { error } = await sb.from('blocks').delete().eq('blocker_id', user.id).eq('blocked_id', b.id); if (error) say(errText(error)); else { load(); reload(); } }}>Engeli kaldır</button></div>)}
    </div></div>
  );
}

const TOPICS = [['destek', 'Destek ve öneri'], ['kvkk', 'KVKK başvurusu'], ['icerik', 'Uygunsuz içerik'], ['fikri', 'Marka veya telif hakkı'], ['isletme', 'İşletme başvurusu'], ['diger', 'Diğer']];
export function Contact() {
  const { user } = useApp();
  const [f, setF] = useState({ topic: 'destek', email: user?.email || '', text: '' });
  const [state, setState] = useState(''); const [err, setErr] = useState('');
  async function send(e) {
    e.preventDefault(); setErr('');
    if (f.text.trim().length < 10) { setErr('Biraz daha ayrıntı yaz (en az 10 karakter).'); return; }
    setState('busy');
    const { error } = await sb.rpc('send_support', { p_topic: f.topic, p_email: f.email, p_text: f.text });
    if (error) { setErr(errText(error)); setState(''); } else setState('ok');
  }
  if (state === 'ok') return <div><Top back title="Bize ulaş" /><div className="pad col"><div className="note ok">Mesajın bize ulaştı. {f.topic === 'kvkk' ? 'KVKK başvurunu en geç 30 gün içinde' : 'En kısa sürede'} <b>{f.email}</b> adresine yanıtlarız.</div><button className="btn block" onClick={() => go('')}>Tamam</button></div></div>;
  return (
    <div><Top back title="Bize ulaş" />
      <form className="pad col" style={{ gap: 14 }} onSubmit={send}>
        <label className="f">Konu<select value={f.topic} onChange={(e) => setF({ ...f, topic: e.target.value })}>{TOPICS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
        <label className="f">Yanıt için e-postan<input required type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
        <label className="f">Mesajın<textarea required value={f.text} maxLength={3000} style={{ minHeight: 140 }} onChange={(e) => setF({ ...f, text: e.target.value })} /></label>
        <p className="small muted" style={{ margin: 0 }}>Yazdıkların yalnızca başvurunu yanıtlamak için kullanılır. <a className="link" href="#/yasal/kvkk">KVKK aydınlatma metni</a></p>
        {err && <div className="note err" role="alert">{err}</div>}
        <button className="btn block" disabled={state === 'busy'}>{state === 'busy' ? 'Gönderiliyor…' : 'Gönder'}</button>
      </form>
    </div>
  );
}

export function DeleteAccount() {
  const { user, isBiz, say } = useApp();
  const [email, setEmail] = useState(''); const [pass, setPass] = useState('');
  const [sure, setSure] = useState(false); const [busy, setBusy] = useState(false); const [err, setErr] = useState(''); const [done, setDone] = useState(false);
  async function login(e) {
    e.preventDefault(); setErr(''); setBusy(true);
    const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password: pass });
    setBusy(false); setPass(''); if (error) setErr(errText(error));
  }
  async function del(e) {
    e.preventDefault(); setErr(''); setBusy(true);
    try {
      const { error } = await sb.auth.signInWithPassword({ email: user.email, password: pass });
      if (error) throw new Error('Şifre hatalı.');
      const { data, error: fe } = await sb.functions.invoke('hesap-sil', { body: { confirm: 'SIL' } });
      if (fe || !data?.ok) throw new Error('Hesap silinemedi. İnternetini kontrol edip tekrar dene ya da Bize ulaş formundan yaz.');
      await sb.auth.signOut({ scope: 'local' }).catch(() => {});
      try { Object.keys(localStorage).filter((k) => k.startsWith('cevrem-')).forEach((k) => localStorage.removeItem(k)); } catch { /* yok */ }
      setDone(true); say('Hesabın silindi');
    } catch (x) { setErr(errText(x)); } finally { setBusy(false); }
  }
  if (done) return <div><Top title="Hesap silindi" /><div className="pad col"><div className="note ok">Hesabın ve verilerin kalıcı olarak silindi. Çevrem'i kullandığın için teşekkürler.</div><a className="btn block" href="#/hosgeldin">Ana sayfa</a></div></div>;
  return (
    <div>
      <Top back title="Hesabımı sil" />
      <div className="pad col" style={{ gap: 14 }}>
        <p style={{ margin: 0 }}>Çevrem hesabını buradan kalıcı olarak silebilirsin. <b>Bu işlem geri alınamaz.</b></p>
        <div className="card doc" style={{ padding: '4px 14px' }}>
          <h2>Hemen silinir</h2>
          <ul><li>Profilin, fotoğrafların, paylaşımların, hikâyelerin, yorumların</li><li>Mesajların ve sohbetlerin (karşı taraftan da silinir)</li><li>Takip, beğeni ve engel listen</li><li>İşletme hesabıysa vitrinin, ürünlerin ve yasal bilgilerin; açık siparişler iptal edilir</li></ul>
          <h2>Kişisel bilgi çıkarılarak saklanır</h2>
          <ul><li>Sipariş kayıtları yasal süre olan 3 yıl boyunca adres, telefon, not ve hesabınla bağlantısı olmadan tutulur. İşletmelere ait satıcı bilgisi, alıcının sözleşmesinde kalır.</li></ul>
        </div>
        {!user ? (
          <form className="col" style={{ gap: 12 }} onSubmit={login}>
            <b>Önce hesabına giriş yap</b>
            <label className="f">E-posta<input required type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
            <label className="f">Şifre<input required type="password" autoComplete="current-password" value={pass} onChange={(e) => setPass(e.target.value)} /></label>
            {err && <div className="note err" role="alert">{err}</div>}
            <button className="btn block" disabled={busy}>{busy ? 'Bekle…' : 'Giriş yap'}</button>
            <a className="link small" href="#/sifremi-unuttum">Şifremi unuttum</a>
            <a className="link small" href="#/iletisim">Giriş yapamıyorum, silme talebi göndermek istiyorum</a>
          </form>
        ) : (
          <form className="col" style={{ gap: 12 }} onSubmit={del}>
            <span className="small muted">Silinecek hesap: <b>{user.email}</b>{isBiz ? ' (işletme hesabı)' : ''}</span>
            <label className="f">Güvenlik için şifreni yaz<input required type="password" autoComplete="current-password" value={pass} onChange={(e) => setPass(e.target.value)} /></label>
            <label className="row"><input type="checkbox" checked={sure} onChange={(e) => setSure(e.target.checked)} style={{ width: 22, height: 22, flex: 'none' }} /><span>Verilerimin geri getirilemeyeceğini anladım.</span></label>
            {err && <div className="note err" role="alert">{err}</div>}
            <button className="btn block danger" disabled={!sure || !pass || busy}>{busy ? 'Siliniyor…' : 'Hesabımı kalıcı olarak sil'}</button>
          </form>
        )}
        <p className="small muted" style={{ margin: 0 }}>Web adresi: {WEB}#/hesap-sil</p>
      </div>
    </div>
  );
}
