import React, { useState } from 'react';
import { sb } from '../supabase.js';
import { errText } from '../lib.js';
import { DOCS } from '../legal.js';
import { DocBody } from '../screens/Legal.jsx';
import { Sheet } from '../ui.jsx';
import { useApp } from '../App.jsx';

export const NO_CONSENT = { adult: false, terms: false, kvkk: false };
export const consentOk = (c) => c.adult && c.terms && c.kvkk;

function Box({ on, set, children }) {
  return (
    <label className="row" style={{ alignItems: 'flex-start', cursor: 'pointer', fontSize: 14 }}>
      <input type="checkbox" checked={on} onChange={(e) => set(e.target.checked)} style={{ width: 22, height: 22, margin: 0, padding: 0, accentColor: 'var(--accent)', flex: 'none' }} />
      <span>{children}</span>
    </label>
  );
}

// Üç ayrı beyan: yaş, sözleşme kabulü ("kabul ediyorum") ve KVKK bilgilendirmesi ("okudum, anladım").
// KVKK Kurulu 2026/347 ilke kararı: aydınlatma metni için "onaylıyorum / kabul ediyorum" beyanı alınmaz.
export function ConsentBoxes({ value, onChange }) {
  const { platform } = useApp();
  const [doc, setDoc] = useState(null);
  const link = (k, t) => <button type="button" className="link" onClick={(e) => { e.preventDefault(); setDoc(k); }}>{t}</button>;
  return (
    <div className="card col" style={{ padding: 14, gap: 14 }}>
      <Box on={value.adult} set={(x) => onChange({ ...value, adult: x })}>18 yaşımı doldurdum.</Box>
      <Box on={value.terms} set={(x) => onChange({ ...value, terms: x })}>{link('kosullar', 'Kullanım koşullarını')} ve {link('topluluk', 'topluluk kurallarını')} kabul ediyorum.</Box>
      <Box on={value.kvkk} set={(x) => onChange({ ...value, kvkk: x })}>{link('kvkk', 'KVKK aydınlatma metnini')} okudum, anladım.</Box>
      <Sheet open={!!doc} onClose={() => setDoc(null)} label="Metin">
        {doc && <><h1 style={{ fontSize: 20, marginBottom: 8 }}>{DOCS[doc].title}</h1><DocBody blocks={DOCS[doc].body(platform)} /><button type="button" className="btn block" onClick={() => setDoc(null)}>Kapat</button></>}
      </Sheet>
    </div>
  );
}

export function ConsentGate() {
  const { platform, reload, logout } = useApp();
  const [c, setC] = useState(NO_CONSENT);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  async function go() {
    setBusy(true); setErr('');
    const { error } = await sb.rpc('accept_legal', { p_terms: platform.terms_version, p_kvkk: platform.kvkk_version, p_adult: c.adult });
    if (error) setErr(errText(error)); else await reload();
    setBusy(false);
  }
  return (
    <div className="pad col" style={{ gap: 16, paddingTop: 'calc(40px + var(--safe-area-inset-top, env(safe-area-inset-top, 0px)))' }}>
      <span className="logo">Çevre<b>m</b></span>
      <h1 style={{ fontSize: 24 }}>Devam etmeden önce</h1>
      <p className="muted" style={{ margin: 0 }}>Metinlerimiz yenilendi. Hesabını kullanmaya devam etmek için oku ve işaretle.</p>
      <ConsentBoxes value={c} onChange={setC} />
      {err && <div className="note err" role="alert">{err}</div>}
      <button className="btn block" disabled={!consentOk(c) || busy || !platform} onClick={go}>{busy ? 'Kaydediliyor…' : 'Devam et'}</button>
      <button className="btn ghost block" onClick={logout}>Çıkış yap</button>
      <a className="small muted" style={{ textAlign: 'center', textDecoration: 'underline', padding: 8 }} href="#/hesap-sil">Hesabımı sil</a>
    </div>
  );
}
