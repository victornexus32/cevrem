import React, { useCallback, useEffect, useState } from 'react';
import { sb } from '../supabase.js';
import { money, timeAgo, errText, uploadPhoto, ACCENTS } from '../lib.js';
import { Icon, Sheet, Check, Star } from '../ui.jsx';
import { Composer } from '../components/Post.jsx';
import { StoryComposer } from './Feed.jsx';
import { STATUS, PAYTXT } from './Orders.jsx';
import { go, useApp } from '../App.jsx';

const TABS = [['siparisler', 'Siparişler'], ['vitrin', 'Vitrinim'], ['urunler', 'Ürünler'], ['paylas', 'Paylaş'], ['abonelik', 'Abonelik']];

export default function Panel({ tab = 'siparisler' }) {
  const { user, isBiz, myBiz, needLogin } = useApp();
  if (!user) return <div className="pad col"><span className="logo">Çevre<b>m</b></span><p>İşletme paneli için giriş yap.</p><button className="btn" onClick={() => needLogin()}>Giriş yap</button></div>;
  if (!isBiz) return <div className="pad note warn" style={{ margin: 16 }}>Bu panel işletme hesapları içindir.</div>;
  if (!myBiz) return <div className="pad col"><h1>Henüz vitrinin yok</h1><a className="btn" href="#/isletme-kur">Sanal vitrinini aç</a></div>;

  const days = Math.max(0, Math.ceil((new Date(myBiz.trial_ends_at) - Date.now()) / 864e5));
  return (
    <div>
      <div style={{ padding: 'calc(14px + env(safe-area-inset-top)) 16px 10px', borderBottom: '1px solid var(--line)' }}>
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <span className="col" style={{ gap: 2 }}>
            <span style={{ fontSize: 10.5, fontWeight: 800, letterSpacing: '.14em', color: 'var(--accent)' }}>ÇEVREM · SANAL VİTRİN</span>
            <h1 style={{ fontSize: 20 }}>{myBiz.name}</h1>
          </span>
          <a className="btn sm ghost" href={'#/isletme/' + myBiz.id}>Vitrinimi gör</a>
        </div>
        {myBiz.plan === 'trial' && (
          <div className="row" style={{ marginTop: 10, background: 'var(--accent-soft)', borderRadius: 10, padding: '8px 10px', justifyContent: 'space-between' }}>
            <span className="small" style={{ color: 'var(--accent-ink)' }}><b>Vitrin aboneliği:</b> Ücretsiz deneme · {days} gün kaldı · sonra ₺499/ay</span>
            <span className="badge b-ok">0% komisyon</span>
          </div>
        )}
        <div className="hscroll" style={{ marginTop: 10 }}>
          {TABS.map(([k, l]) => <a key={k} href={'#/panel/' + k} className={'chip' + (tab === k ? ' on' : '')} style={tab === k ? { background: 'var(--accent)', color: 'var(--on-accent)', borderColor: 'var(--accent)' } : {}}>{l}</a>)}
        </div>
      </div>
      {tab === 'siparisler' && <OrdersTab biz={myBiz} />}
      {tab === 'vitrin' && <VitrinTab biz={myBiz} />}
      {tab === 'urunler' && <ProductsTab biz={myBiz} />}
      {tab === 'paylas' && <ShareTab biz={myBiz} />}
      {tab === 'abonelik' && <PlanTab biz={myBiz} days={days} />}
    </div>
  );
}

const NEXT = {
  yeni: (p) => ['Kabul et ve hazırla', 'hazir', 'var(--accent)'],
  hazir: (p) => [p ? 'Hazır, müşteriye bildir' : 'Kuryeye verildi', 'yolda', '#93C5FD'],
  yolda: (p) => [p ? 'Müşteri teslim aldı' : 'Teslim edildi', 'tamam', '#4ADE80']
};

function OrdersTab({ biz }) {
  const { say } = useApp();
  const [orders, setOrders] = useState(null);
  const [filter, setFilter] = useState('aktif');
  const [confirm, setConfirm] = useState(null);

  const load = useCallback(async () => {
    const { data } = await sb.from('orders').select('*, customer:profiles!orders_customer_id_fkey(id,full_name)').eq('business_id', biz.id).order('created_at', { ascending: false }).limit(100);
    setOrders(data || []);
  }, [biz.id]);
  useEffect(() => {
    load();
    const ch = sb.channel('biz-orders-' + biz.id)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders', filter: 'business_id=eq.' + biz.id }, (p) => {
        if (p.eventType === 'INSERT') say('Yeni sipariş geldi!');
        load();
      }).subscribe();
    return () => { sb.removeChannel(ch); };
  }, [biz.id, load, say]);

  async function setStatus(o, status) {
    const { error } = await sb.from('orders').update({ status }).eq('id', o.id);
    if (error) say(errText(error)); else load();
  }

  const list = (orders || []).filter((o) => filter === 'aktif' ? !['tamam', 'iptal'].includes(o.status) : filter === 'tamam' ? o.status === 'tamam' : true);
  const held = (orders || []).filter((o) => o.pay === 'kart' && o.payment_status === 'bekliyor').reduce((n, o) => n + Number(o.total), 0);
  const today = (orders || []).filter((o) => new Date(o.created_at).toDateString() === new Date().toDateString() && o.status !== 'iptal');

  return (
    <div className="col pad" style={{ gap: 10 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: 8 }}>
        {[['Aktif', (orders || []).filter((o) => !['tamam', 'iptal'].includes(o.status)).length], ['Bugün', money(today.reduce((n, o) => n + Number(o.total), 0))], ['Bekleyen ödeme', money(held)]].map(([l, v]) => (
          <div key={l} className="card col" style={{ padding: '8px 10px', gap: 0 }}><span className="small muted">{l}</span><b style={{ fontSize: 17 }}>{v}</b></div>
        ))}
      </div>
      <div className="row">
        {[['aktif', 'Aktif'], ['tamam', 'Tamamlanan'], ['hepsi', 'Hepsi']].map(([k, l]) => <button key={k} className={'chip' + (filter === k ? ' on' : '')} onClick={() => setFilter(k)}>{l}</button>)}
      </div>
      {!orders && <div className="empty">Yükleniyor…</div>}
      {orders && list.length === 0 && <div className="empty">{filter === 'aktif' ? 'Şu an aktif sipariş yok. Yeni sipariş gelince burada canlı görünür.' : 'Sipariş yok.'}</div>}
      {list.map((o) => {
        const pickup = o.mode === 'gelal';
        const nx = NEXT[o.status]?.(pickup);
        const card = o.pay === 'kart';
        return (
          <article key={o.id} className="card col" style={{ padding: '12px 14px', gap: 8 }}>
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <b>#{o.order_no} · {o.customer?.full_name || 'Müşteri'}</b>
              <span className={'badge ' + (o.status === 'tamam' ? 'b-ok' : o.status === 'iptal' ? 'b-user' : 'b-spon')}>{STATUS[o.status]}</span>
            </div>
            <span className="small">{o.items.map((x) => `${x.qty} × ${x.name}`).join(', ')}</span>
            <span className="small muted">{pickup ? 'Gel-al' : 'Adrese teslim'} · {money(o.total)} · {timeAgo(o.created_at)}</span>
            {o.address && <span className="small"><b>Adres:</b> {o.address}</span>}
            {o.note && <span className="small"><b>Not:</b> {o.note}</span>}
            <div className="note small" style={{ background: card ? (o.payment_status === 'aktarildi' ? 'var(--ok-soft)' : 'var(--warn-soft)') : 'var(--soft)', color: card ? (o.payment_status === 'aktarildi' ? '#86EFAC' : 'var(--warn-ink)') : 'var(--muted)' }}>
              {card ? (o.payment_status === 'aktarildi' ? `Hesabına aktarılıyor: ${money(o.total)} · komisyon yok (yalnızca iyzico işlem ücreti)` : o.payment_status === 'iade' ? 'İptal edildi, ödeme iade edilecek.' : `Kartla ödendi (test) · ${money(o.total)} bekliyor. Teslimi onaylayınca hesabına geçer.`)
                : o.status === 'tamam' ? `Tahsil edildi · ${money(o.total)} tamamen senin` : `${PAYTXT[o.pay]} · ${money(o.total)} teslimatta tahsil edilecek`}
            </div>
            {nx && (
              <div className="row">
                <button className="btn grow" style={{ background: nx[2], color: '#141414' }} onClick={() => (nx[1] === 'tamam' ? setConfirm(o) : setStatus(o, nx[1]))}>{nx[0]}</button>
                {o.status === 'yeni' && <button className="btn ghost" onClick={() => setStatus(o, 'iptal')}>Reddet</button>}
              </div>
            )}
          </article>
        );
      })}
      <Sheet open={!!confirm} onClose={() => setConfirm(null)} label="Teslim onayı">
        {confirm && (
          <div className="col" style={{ gap: 10 }}>
            <h2 style={{ fontSize: 19 }}>Sipariş #{confirm.order_no} teslim edildi mi?</h2>
            <p style={{ margin: 0 }} className="muted">{confirm.pay === 'kart' ? `Onaylayınca bekleyen ${money(confirm.total)} serbest kalır ve hesabına aktarılır. Bu işlem geri alınamaz.` : 'Onaylayınca sipariş tamamlanır ve geçmişe taşınır.'}</p>
            <button className="btn block" style={{ background: '#4ADE80', color: '#0E0E0E' }} onClick={async () => { await setStatus(confirm, 'tamam'); setConfirm(null); say('Sipariş tamamlandı'); }}>Evet, teslim edildi</button>
            <button className="btn ghost block" onClick={() => setConfirm(null)}>Vazgeç</button>
          </div>
        )}
      </Sheet>
    </div>
  );
}

function VitrinTab({ biz }) {
  const { user, loc, askLocation, reload, say } = useApp();
  const [f, setF] = useState(() => ({ ...biz, banners: biz.banners || [] }));
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const setBanner = (i, k, v) => set('banners', f.banners.map((b, j) => (j === i ? { ...b, [k]: v } : b)));

  async function save(extra = {}) {
    setBusy(true);
    try {
      const patch = {
        name: f.name.trim(), tagline: f.tagline, about: f.about, phone: f.phone, address: f.address, hours: f.hours,
        campaign: f.campaign, checkin_reward: f.checkin_reward, accent: f.accent, banners: f.banners.slice(0, 6),
        delivers: f.showcase_only ? false : f.delivers, pickup: f.showcase_only ? false : f.pickup, showcase_only: f.showcase_only,
        delivery_km: Number(f.delivery_km) || 0, min_basket: Number(f.min_basket) || 0, delivery_fee: Number(f.delivery_fee) || 0, ...extra
      };
      const { error } = await sb.from('businesses').update(patch).eq('id', biz.id);
      if (error) throw error;
      await reload(); say('Vitrin kaydedildi');
    } catch (e) { say(errText(e)); } finally { setBusy(false); }
  }
  async function upload(file, k, i) {
    setBusy(true);
    try {
      const url = await uploadPhoto(file, user.id, k === 'logo' ? 600 : 1400);
      if (k === 'logo') { set('logo_url', url); await save({ logo_url: url }); }
      else { const nb = f.banners.map((b, j) => (j === i ? { ...b, image: url } : b)); set('banners', nb); await save({ banners: nb }); }
    } catch (e) { say(errText(e)); } finally { setBusy(false); }
  }

  return (
    <div className="col pad" style={{ gap: 14 }}>
      <h2 style={{ fontSize: 18 }}>Vitrin bilgileri</h2>
      <label className="card row" style={{ padding: 10, gap: 12, cursor: 'pointer' }}>
        <input type="file" accept="image/*" className="sr" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0], 'logo')} />
        <span className="thumb" style={{ width: 56, height: 56, background: f.logo_url ? `center/cover url(${f.logo_url})` : f.accent, color: '#141414' }}>{f.logo_url ? '' : 'Logo'}</span>
        <span><b>Logo yükle</b><br /><span className="small muted">Kare fotoğraf en iyisi</span></span>
      </label>
      <label className="f">İşletme adı<input value={f.name} onChange={(e) => set('name', e.target.value)} /></label>
      <label className="f">Kısa tanıtım<input value={f.tagline || ''} onChange={(e) => set('tagline', e.target.value)} placeholder="ör. Odun fırınında pide ve lahmacun" /></label>
      <label className="f">Hakkımızda<textarea value={f.about || ''} onChange={(e) => set('about', e.target.value)} /></label>
      <label className="f">Telefon<input value={f.phone || ''} onChange={(e) => set('phone', e.target.value)} /></label>
      <label className="f">Adres<input value={f.address || ''} onChange={(e) => set('address', e.target.value)} /></label>
      <label className="f">Çalışma saatleri<input value={f.hours || ''} onChange={(e) => set('hours', e.target.value)} /></label>
      <label className="f">Kampanya<input value={f.campaign || ''} onChange={(e) => set('campaign', e.target.value)} placeholder="ör. Öğle saatlerinde %15 indirim" /></label>
      <label className="f">Check-in avantajı<input value={f.checkin_reward || ''} onChange={(e) => set('checkin_reward', e.target.value)} placeholder="ör. Check-in yapana çay ikram" /></label>

      <span style={{ fontSize: 13, fontWeight: 700 }}>Vurgu rengi (tema siyah kalır)</span>
      <div className="row">{ACCENTS.map((a) => <button key={a.id} onClick={() => set('accent', a.id)} aria-label={a.name} style={{ width: 40, height: 40, borderRadius: 99, background: a.id, border: f.accent === a.id ? '3px solid var(--ink)' : '2px solid var(--line)' }} />)}</div>

      <div className="row" style={{ justifyContent: 'space-between' }}><h2 style={{ fontSize: 18 }}>Kayan bannerlar</h2>{f.banners.length < 6 && <button className="btn sm ghost" onClick={() => set('banners', [...f.banners, { title: 'Yeni banner', sub: '', color: '#2A2A2A' }])}><Icon n="plus" size={16} />Ekle</button>}</div>
      {f.banners.map((b, i) => (
        <div key={i} className="card col" style={{ padding: 12, gap: 8 }}>
          <div style={{ height: 90, borderRadius: 10, background: b.image ? `center/cover url(${b.image})` : b.color, display: 'flex', alignItems: 'flex-end', padding: 10, color: '#fff', fontWeight: 800 }}>{b.title}</div>
          <input value={b.title} onChange={(e) => setBanner(i, 'title', e.target.value)} placeholder="Başlık" aria-label="Banner başlığı" />
          <input value={b.sub || ''} onChange={(e) => setBanner(i, 'sub', e.target.value)} placeholder="Alt yazı" aria-label="Banner alt yazısı" />
          <div className="row">
            <label className="btn sm ghost grow" style={{ cursor: 'pointer' }}><input type="file" accept="image/*" className="sr" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0], 'banner', i)} />Fotoğraf koy</label>
            <button className="btn sm ghost" onClick={() => set('banners', f.banners.filter((_, j) => j !== i))}>Sil</button>
          </div>
        </div>
      ))}

      <h2 style={{ fontSize: 18 }}>Satış ve teslimat</h2>
      <Check on={f.delivers && !f.showcase_only} onClick={() => setF((x) => ({ ...x, delivers: !x.delivers, showcase_only: false }))} title="Adrese teslimat" sub="Kendi kuryenle" />
      <Check on={f.pickup && !f.showcase_only} onClick={() => setF((x) => ({ ...x, pickup: !x.pickup, showcase_only: false }))} title="Gel-al" />
      <Check on={f.showcase_only} onClick={() => set('showcase_only', !f.showcase_only)} title="Sadece vitrin (online sipariş yok)" />
      {f.delivers && !f.showcase_only && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: 8 }}>
          <label className="f">Mesafe km<input inputMode="decimal" value={f.delivery_km} onChange={(e) => set('delivery_km', e.target.value)} /></label>
          <label className="f">Min. sepet<input inputMode="decimal" value={f.min_basket} onChange={(e) => set('min_basket', e.target.value)} /></label>
          <label className="f">Ücret<input inputMode="decimal" value={f.delivery_fee} onChange={(e) => set('delivery_fee', e.target.value)} /></label>
        </div>
      )}
      <div className="card col" style={{ padding: 12, gap: 8 }}>
        <b>Dükkân konumu</b>
        <span className="small muted">Dükkânın içindeyken "Şu anki konumum" de, harita ve check-in buna göre çalışır.</span>
        <button className="btn sm ghost" onClick={() => { if (!loc.real) { askLocation(); say('Konum izni ver, sonra tekrar dene.'); return; } save({ lat: loc.lat, lng: loc.lng }); }}><Icon n="pin" size={16} />Şu anki konumum dükkânın yeri olsun</button>
      </div>
      <button className="btn block" disabled={busy} onClick={() => save()}>{busy ? 'Kaydediliyor…' : 'Kaydet'}</button>
    </div>
  );
}

function ProductsTab({ biz }) {
  const { user, say } = useApp();
  const [list, setList] = useState(null);
  const [edit, setEdit] = useState(null);
  const load = useCallback(() => sb.from('products').select('*').eq('business_id', biz.id).order('section').order('sort').then(({ data }) => setList(data || [])), [biz.id]);
  useEffect(() => { load(); }, [load]);

  async function save() {
    const p = edit;
    if (!p.name?.trim()) { say('Ürün adını yaz.'); return; }
    let image_url = p.image_url || null;
    try { if (p.file) image_url = await uploadPhoto(p.file, user.id, 900); } catch (e) { say(errText(e)); return; }
    const row = { business_id: biz.id, section: p.section?.trim() || 'Ürünler', name: p.name.trim(), description: p.description || '', price: Number(p.price) || 0, image_url, active: p.active !== false, color: p.color || '#3A3A3A' };
    const { error } = p.id ? await sb.from('products').update(row).eq('id', p.id) : await sb.from('products').insert(row);
    if (error) say(errText(error)); else { setEdit(null); load(); say('Ürün kaydedildi'); }
  }
  async function del(p) { const { error } = await sb.from('products').delete().eq('id', p.id); if (error) say(errText(error)); else { setEdit(null); load(); } }

  const sections = [...new Set((list || []).map((p) => p.section))];
  return (
    <div className="col pad" style={{ gap: 10 }}>
      <button className="btn block" onClick={() => setEdit({ section: sections[0] || 'Ürünler', name: '', price: '', description: '' })}><Icon n="plus" size={18} />Ürün ekle</button>
      {list && !list.length && <div className="empty">Henüz ürün yok. Menünü ya da kataloğunu ekle; vitrininde bölüm bölüm görünür.</div>}
      {sections.map((s) => (
        <div key={s} className="col" style={{ gap: 8 }}>
          <b style={{ marginTop: 8 }}>{s}</b>
          {list.filter((p) => p.section === s).map((p) => (
            <button key={p.id} className="card row" style={{ padding: 10, gap: 12, textAlign: 'left', opacity: p.active ? 1 : 0.5 }} onClick={() => setEdit(p)}>
              <span className="thumb" style={{ width: 52, height: 52, background: p.image_url ? `center/cover url(${p.image_url})` : p.color }} />
              <span className="col grow" style={{ gap: 0 }}><b>{p.name}</b><span className="small muted">{money(p.price)}{p.active ? '' : ' · gizli'}</span></span>
              <Icon n="chevron" size={18} color="var(--muted)" />
            </button>
          ))}
        </div>
      ))}
      <Sheet open={!!edit} onClose={() => setEdit(null)} label="Ürün">
        {edit && (
          <div className="col" style={{ gap: 12 }}>
            <h2 style={{ fontSize: 19 }}>{edit.id ? 'Ürünü düzenle' : 'Yeni ürün'}</h2>
            <label className="f">Bölüm<input value={edit.section} onChange={(e) => setEdit({ ...edit, section: e.target.value })} placeholder="ör. Pideler, Tatlılar, Yeni Sezon" list="bolumler" /></label>
            <datalist id="bolumler">{sections.map((s) => <option key={s} value={s} />)}</datalist>
            <label className="f">Ürün adı<input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></label>
            <label className="f">Açıklama<input value={edit.description || ''} onChange={(e) => setEdit({ ...edit, description: e.target.value })} /></label>
            <label className="f">Fiyat (₺)<input inputMode="decimal" value={edit.price} onChange={(e) => setEdit({ ...edit, price: e.target.value })} /></label>
            <label className="btn ghost block" style={{ cursor: 'pointer' }}><input type="file" accept="image/*" className="sr" onChange={(e) => e.target.files?.[0] && setEdit({ ...edit, file: e.target.files[0] })} />{edit.file ? 'Fotoğraf seçildi' : 'Ürün fotoğrafı'}</label>
            <Check on={edit.active !== false} onClick={() => setEdit({ ...edit, active: edit.active === false })} title="Vitrinde göster" />
            <button className="btn block" onClick={save}>Kaydet</button>
            {edit.id && <button className="btn ghost block" onClick={() => del(edit)}>Ürünü sil</button>}
          </div>
        )}
      </Sheet>
    </div>
  );
}

function ShareTab({ biz }) {
  const [k, setK] = useState(0);
  return (
    <div className="col pad" style={{ gap: 20 }}>
      <div className="card pad"><Composer key={'p' + k} business={biz} onDone={() => setK(k + 1)} /></div>
      <div className="card pad"><StoryComposer key={'s' + k} business={biz} onDone={() => setK(k + 1)} /></div>
    </div>
  );
}

function PlanTab({ biz, days }) {
  const spon = biz.plan === 'pro' || (biz.sponsor_until && new Date(biz.sponsor_until) > new Date());
  return (
    <div className="col pad" style={{ gap: 14 }}>
      <div className="card col" style={{ padding: 16, gap: 4 }}>
        <span className="small muted">Mevcut paket</span>
        <b style={{ fontSize: 20 }}>{biz.plan === 'trial' ? `Ücretsiz deneme · ${days} gün kaldı` : biz.plan === 'pro' ? 'Pro' : biz.plan === 'vitrin' ? 'Vitrin' : 'Temel kayıt'}</b>
        {spon && <span className="badge b-spon" style={{ alignSelf: 'flex-start' }}><Star size={10} />Sponsorlu</span>}
      </div>
      {[
        { name: 'Vitrin', price: '₺499 / ay', items: ['Mini site gibi vitrin', 'Menü / katalog', 'Online sipariş, gel-al', 'Hikâye ve paylaşım', 'Siparişten sıfır komisyon'] },
        { name: 'Pro', price: '₺1.999 / ay', items: ['Vitrin paketindeki her şey', 'Sürekli sponsorlu: haritada sarı yıldız, akışta üstte', 'Yarıçap küçülse de haritada görünür', 'Yakındaki müşterilere kampanya bildirimi (günde en fazla 2, sadece kampanya varken)'] }
      ].map((p) => (
        <div key={p.name} className="card col" style={{ padding: 16, gap: 8, borderColor: p.name === 'Pro' ? 'var(--accent)' : 'var(--line)', borderWidth: p.name === 'Pro' ? 1.5 : 1 }}>
          <div className="row" style={{ justifyContent: 'space-between' }}><b style={{ fontSize: 18 }}>{p.name}</b><b>{p.price}</b></div>
          {p.items.map((t) => <span key={t} className="row small" style={{ gap: 8 }}><Icon n="check" color="#4ADE80" size={16} w={2.6} />{t}</span>)}
          <button className="btn block" disabled>Ödeme altyapısı bağlanınca aktif olacak</button>
        </div>
      ))}
      <div className="note soft">Abonelik ödemesi iyzico ile alınacak. Şu an deneme dönemindesin, tüm Vitrin özellikleri açık.</div>
    </div>
  );
}
