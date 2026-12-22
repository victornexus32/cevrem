import React, { useCallback, useEffect, useState } from 'react';
import { sb } from '../supabase.js';
import { errText, timeAgo } from '../lib.js';
import { Top, Seg } from '../ui.jsx';
import { REASONS } from '../components/Report.jsx';
import { useApp } from '../App.jsx';

const T = { post: 'Paylaşım', comment: 'Yorum', profile: 'Profil', message: 'Mesaj', story: 'Hikâye', business: 'İşletme', product: 'Ürün' };
const S = { bekliyor: 'Onay bekliyor', onayli: 'Onaylı', red: 'Reddedildi', askida: 'Askıda' };

export default function Admin() {
  const { status } = useApp();
  const [tab, setTab] = useState('sikayet');
  if (!status?.admin) return <div><Top back title="Yönetim" /><div className="empty">Bu bölüm yalnızca yöneticiye açık.</div></div>;
  return (
    <div><Top back title="Yönetim" />
      <div className="col pad" style={{ gap: 12 }}>
        <Seg value={tab} onChange={setTab} options={[{ v: 'sikayet', l: 'Şikâyet' }, { v: 'isletme', l: 'İşletme' }, { v: 'basvuru', l: 'Başvuru' }, { v: 'sahip', l: 'Künye' }]} />
        {tab === 'sikayet' && <Reports />}{tab === 'isletme' && <Businesses />}{tab === 'basvuru' && <Support />}{tab === 'sahip' && <Platform />}
      </div>
    </div>
  );
}

function useList(fn) {
  const { say } = useApp();
  const [list, setList] = useState(null);
  const load = useCallback(() => fn().then(({ data, error }) => { if (error) say(errText(error)); setList(data || []); }), []); // eslint-disable-line
  useEffect(() => { load(); }, [load]);
  const run = async (p, ok) => { const { error } = await p; say(error ? errText(error) : ok); load(); };
  return [list, run];
}

function Reports() {
  const [list, run] = useList(() => sb.rpc('admin_reports'));
  const res = (r, rm, su) => run(sb.rpc('admin_resolve', { p_report: r.id, p_remove: rm, p_suspend: su, p_note: '' }), 'Karar kaydedildi');
  if (!list) return <div className="empty">Yükleniyor…</div>;
  if (!list.length) return <div className="empty">Açık şikâyet yok.</div>;
  return list.map((r) => (
    <article key={r.id} className="card col" style={{ padding: 12, gap: 8, borderColor: r.reason === 'cocuk' || r.reason === 'tehdit' ? 'var(--danger)' : undefined }}>
      <span className="small muted">{T[r.target_type]} · {REASONS.find((x) => x[0] === r.reason)?.[1]} · {r.n} şikâyet · {timeAgo(r.created_at)}</span>
      <b>{r.owner_name || 'Bilinmiyor'}</b>
      <p style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{r.content}</p>
      {r.image_url && <img src={r.image_url} alt="Şikâyet edilen görsel" style={{ maxHeight: 220, borderRadius: 10, objectFit: 'contain' }} />}
      {r.detail && <div className="note soft">Şikâyet notu: {r.detail}</div>}
      {r.is_hidden && <span className="badge b-spon" style={{ alignSelf: 'flex-start' }}>Şu an gizli</span>}
      <div className="row wrap">
        {r.target_type !== 'message' && r.target_type !== 'profile' && <button className="btn sm" onClick={() => res(r, true, false)}>Kaldır</button>}
        <button className="btn sm danger" onClick={() => res(r, true, true)}>Kaldır ve hesabı askıya al</button>
        <button className="btn sm ghost" onClick={() => res(r, false, false)}>Sorun yok</button>
      </div>
    </article>
  ));
}

function Businesses() {
  const [list, run] = useList(() => sb.rpc('admin_businesses'));
  const [note, setNote] = useState({});
  if (!list) return <div className="empty">Yükleniyor…</div>;
  if (!list.length) return <div className="empty">Kayıtlı işletme yok.</div>;
  return list.map((b) => {
    const l = b.legal; const set = (s) => run(sb.rpc('admin_set_business', { p_id: b.id, p_status: s, p_note: note[b.id] || '' }), 'Kaydedildi');
    return (
      <article key={b.id} className="card col" style={{ padding: 12, gap: 8 }}>
        <div className="row"><b className="grow">{b.name}</b><span className={'badge ' + (b.status === 'onayli' ? 'b-ok' : 'b-spon')}>{S[b.status]}</span></div>
        <span className="small muted">{b.category} · {b.owner_name} · {timeAgo(b.created_at)}</span>
        {l ? <dl className="info">{[['Unvan', l.legal_name], ['Vergi', `${l.tax_office} / ${l.tax_no}`], ['MERSİS', l.mersis], ['Adres', l.address], ['Telefon', l.phone], ['E-posta', l.email]].filter((x) => x[1]).map(([k, x]) => <div key={k}><dt>{k}</dt><dd>{x}</dd></div>)}</dl> : <div className="note warn">Yasal bilgiler henüz girilmemiş, onaylanamaz.</div>}
        {l && b.status !== 'onayli' && <div className="note soft small">Onaylamadan önce vergi numarasını GİB'in internet vergi dairesinden veya vergi levhasından doğrula.</div>}
        <input placeholder="İşletmeye not (ret nedeni)" value={note[b.id] || ''} onChange={(e) => setNote({ ...note, [b.id]: e.target.value })} aria-label="Not" />
        <div className="row wrap">{b.status !== 'onayli' && <button className="btn sm" disabled={!l} onClick={() => set('onayli')}>Onayla</button>}{b.status !== 'red' && <button className="btn sm ghost" onClick={() => set('red')}>Reddet</button>}{b.status === 'onayli' && <button className="btn sm ghost" onClick={() => set('askida')}>Askıya al</button>}</div>
      </article>
    );
  });
}

function Support() {
  const [list, run] = useList(() => sb.from('support_requests').select('*').order('status').order('created_at').limit(200));
  if (!list) return <div className="empty">Yükleniyor…</div>;
  if (!list.length) return <div className="empty">Başvuru yok.</div>;
  return list.map((r) => (
    <article key={r.id} className="card col" style={{ padding: 12, gap: 6, opacity: r.status === 'acik' ? 1 : .6 }}>
      <span className="small muted">{r.topic.toLocaleUpperCase('tr')} · {timeAgo(r.created_at)}{r.topic === 'kvkk' ? ' · yasal süre 30 gün' : ''}</span>
      <p style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{r.text}</p><a className="link" href={'mailto:' + r.email}>{r.email}</a>
      {r.status === 'acik' && <button className="btn sm ghost" onClick={() => run(sb.from('support_requests').update({ status: 'cevaplandi' }).eq('id', r.id), 'Yanıtlandı olarak işaretlendi')}>Yanıtladım</button>}
    </article>
  ));
}

function Platform() {
  const { platform, reloadPlatform, say } = useApp();
  const [f, setF] = useState(platform || {});
  const F = (k, l, ph) => <label className="f" key={k}>{l}<input value={f[k] || ''} placeholder={ph} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>;
  const ready = ['owner_name', 'tax_no', 'address', 'email', 'phone'].every((k) => (f[k] || '').trim());
  async function save() { const { error } = await sb.rpc('admin_platform', { p: f }); if (error) say(errText(error)); else { await reloadPlatform(); say('Kaydedildi'); } }
  return (
    <div className="col" style={{ gap: 12 }}>
      <div className={'note ' + (ready ? 'ok' : 'warn')}>{ready ? 'Zorunlu bilgiler tamam. Kaydettiğinde herkese açık kayıt, işletme başvurusu ve sipariş açılır.' : 'Ad, vergi no, adres, e-posta ve telefon girilene kadar kayıt ve sipariş yalnızca davet koduyla test edenlere açıktır.'}</div>
      <Seg value={f.owner_kind || 'esnaf'} onChange={(x) => setF({ ...f, owner_kind: x })} options={[{ v: 'esnaf', l: 'Şahıs / esnaf' }, { v: 'sirket', l: 'Şirket' }]} />
      {F('owner_name', 'Ad soyad veya unvan')}{F('tax_office', 'Vergi dairesi')}{F('tax_no', 'Vergi no')}{F('mersis', 'MERSİS (şirketse)')}{F('address', 'Adres')}{F('email', 'Herkese açık e-posta')}{F('phone', 'Telefon')}{F('kep', 'KEP (varsa)')}
      <label className="row"><input type="checkbox" checked={!!f.show_demo} onChange={(e) => setF({ ...f, show_demo: e.target.checked })} style={{ width: 22, height: 22, flex: 'none' }} />Yakında gerçek işletme yoksa örnekleri göster</label>
      <button className="btn block" onClick={save}>Kaydet</button>
    </div>
  );
}
