import React, { useEffect, useState } from 'react';
import { sb } from '../supabase.js';
import { errText } from '../lib.js';
import { Seg } from '../ui.jsx';
import { DOCS } from '../legal.js';
import { DocBody } from '../screens/Legal.jsx';
import { useApp } from '../App.jsx';

export function useSeller(bid) {
  const [s, setS] = useState(undefined);
  useEffect(() => { let off = false; if (bid) sb.rpc('seller_info', { p_business: bid }).then(({ data }) => !off && setS(data || null)); return () => { off = true; }; }, [bid]);
  return s;
}
export function SellerInfo({ s }) {
  const rows = [['Unvan', s.legal_name], ['Vergi dairesi / no', `${s.tax_office} / ${s.tax_no}`], ['MERSİS', s.mersis], ['Adres', s.address], ['Telefon', s.phone], ['E-posta', s.email], ['KEP', s.kep]].filter((r) => r[1]);
  return <dl className="info">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>;
}

// İşletmenin yasal bilgileri + aracılık sözleşmesi
export function LegalForm({ biz, onSaved }) {
  const { user, platform, say, reload } = useApp();
  const [f, setF] = useState(null);
  const [has, setHas] = useState(false);
  const [ok, setOk] = useState(false);
  const [show, setShow] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    sb.from('business_legal').select('*').eq('business_id', biz.id).maybeSingle().then(({ data }) => {
      setHas(!!data); setF(data || { kind: 'esnaf', legal_name: '', tax_no: '', tax_office: '', mersis: '', address: biz.address || '', email: user.email, phone: biz.phone || '', kep: '' });
    });
  }, [biz.id]); // eslint-disable-line
  if (!f) return <div className="empty">Yükleniyor…</div>;
  const F = (k, l, ph, mode) => <label className="f" key={k}>{l}<input value={f[k] || ''} placeholder={ph} inputMode={mode} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>;
  async function save(e) {
    e.preventDefault(); setErr('');
    const c = { ...f, tax_no: f.tax_no.replace(/\D/g, ''), mersis: (f.mersis || '').replace(/\D/g, '') };
    if (c.legal_name.trim().length < 3) return setErr('Ad soyad veya unvanı yaz.');
    if (c.tax_no.length === 11) return setErr('T.C. kimlik numaranı yazma. Vergi levhandaki 10 haneli vergi kimlik numarasını gir.');
    if (c.tax_no.length !== 10) return setErr('Vergi numarası 10 haneli olmalı.');
    if (!c.tax_office.trim()) return setErr('Vergi dairesini yaz.');
    if (c.kind === 'sirket' && c.mersis.length !== 16) return setErr('Şirketler için 16 haneli MERSİS numarası gerekli.');
    if (c.address.trim().length < 10) return setErr('Adresi tam yaz.');
    const digits = c.phone.replace(/\D/g, '').length;
    if (digits < 10 || digits > 13) return setErr('Telefon numarasını kontrol et.');
    if (!has && !ok) return setErr('Devam etmek için aracılık sözleşmesini kabul et.');
    setBusy(true);
    const row = { kind: c.kind, legal_name: c.legal_name.trim(), tax_no: c.tax_no, tax_office: c.tax_office.trim(), mersis: c.mersis, address: c.address.trim(), email: c.email.trim(), phone: c.phone.trim(), kep: (c.kep || '').trim() };
    const { error } = has ? await sb.from('business_legal').update(row).eq('business_id', biz.id) : await sb.from('business_legal').insert({ ...row, business_id: biz.id, agreement_version: platform?.terms_version || '2026-12' });
    setBusy(false);
    if (error) return setErr(errText(error));
    await reload(); say('Bilgilerin incelemeye gönderildi'); onSaved?.();
  }
  return (
    <form className="col" style={{ gap: 14 }} onSubmit={save}>
      <p className="small muted" style={{ margin: 0 }}>Kanun gereği satıcı bilgileri doğrulanır ve vitrininde alıcılara gösterilir. {has ? 'Değişiklik yaparsan vitrinin yeniden onaya girer.' : 'Onaydan sonra vitrinin haritada görünür.'}</p>
      <Seg value={f.kind} onChange={(x) => setF({ ...f, kind: x })} options={[{ v: 'esnaf', l: 'Şahıs / esnaf' }, { v: 'sirket', l: 'Şirket' }]} />
      {F('legal_name', f.kind === 'esnaf' ? 'Ad soyad' : 'Ticaret unvanı')}{F('tax_office', 'Vergi dairesi')}{F('tax_no', 'Vergi kimlik no (10 hane)', '', 'numeric')}
      {f.kind === 'sirket' && F('mersis', 'MERSİS no (16 hane)', '', 'numeric')}{F('address', 'Yasal adres')}{F('phone', 'Telefon', '05XX XXX XX XX', 'tel')}{F('email', 'E-posta', '', 'email')}{F('kep', 'KEP (varsa)')}
      {!has && <label className="row" style={{ alignItems: 'flex-start' }}><input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} style={{ width: 22, height: 22, flex: 'none' }} /><span><button type="button" className="link" onClick={(e) => { e.preventDefault(); setShow(!show); }}>İşletme aracılık sözleşmesini</button> okudum ve kabul ediyorum.</span></label>}
      {show && <div className="card pad" style={{ maxHeight: 320, overflow: 'auto' }}><DocBody blocks={DOCS.aracilik.body(platform)} /></div>}
      {err && <div className="note err" role="alert">{err}</div>}
      <button className="btn block" disabled={busy}>{busy ? 'Gönderiliyor…' : has ? 'Kaydet ve yeniden onaya gönder' : 'Onaya gönder'}</button>
    </form>
  );
}
