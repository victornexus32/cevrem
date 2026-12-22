import React, { useEffect, useState } from 'react';
import { sb } from '../supabase.js';
import { money, timeAgo, errText } from '../lib.js';
import { Top, Sheet, Seg } from '../ui.jsx';
import { salesDoc } from '../legal.js';
import { DocBody } from './Legal.jsx';
import { useApp } from '../App.jsx';
import { messageOwner } from './BusinessPage.jsx';

export const STATUS = { yeni: 'Sipariş alındı', hazir: 'Hazırlanıyor', yolda: 'Yolda', tamam: 'Teslim edildi', iptal: 'İptal edildi' };
export const PAYTXT = { nakit: 'Kapıda nakit', kapikart: 'Kapıda kart', kart: 'Kartla' };

export function MyOrders() {
  const { user, needLogin } = useApp();
  const [list, setList] = useState(null);
  useEffect(() => {
    if (!user) return;
    sb.from('orders').select('*, business:businesses(id,name)').eq('customer_id', user.id).order('created_at', { ascending: false }).limit(50).then(({ data }) => setList(data || []));
  }, [user]);
  if (!user) return (
    <div><Top title="Siparişlerim" /><div className="pad col"><p className="muted" style={{ margin: 0 }}>Siparişlerini görmek için giriş yap.</p><button className="btn" onClick={() => needLogin()}>Giriş yap</button></div></div>
  );
  return (
    <div>
      <Top title="Siparişlerim" />
      <div className="col pad" style={{ gap: 8 }}>
        {!list && <div className="empty">Yükleniyor…</div>}
        {list && !list.length && <div className="empty">Henüz siparişin yok. Keşfet’ten bir işletme seç.</div>}
        {list?.map((o) => (
          <a key={o.id} href={'#/siparis/' + o.id} className="card row" style={{ padding: 12 }}>
            <span className="col grow" style={{ gap: 2 }}>
              <b>{o.business?.name || o.seller?.name}</b>
              <span className="small muted">#{o.order_no} · {timeAgo(o.created_at)} · {money(o.total)}</span>
            </span>
            <span className={'badge ' + (o.status === 'tamam' ? 'b-ok' : o.status === 'iptal' ? 'b-user' : 'b-spon')}>{STATUS[o.status]}</span>
          </a>
        ))}
      </div>
    </div>
  );
}

export function OrderTrack({ id }) {
  const ctx = useApp();
  const [doc, setDoc] = useState(false);
  const [cancel, setCancel] = useState(false);
  const [o, setO] = useState(null);
  useEffect(() => {
    let ch;
    sb.from('orders').select('*, business:businesses(id,name,owner_id,is_demo)').eq('id', id).maybeSingle().then(({ data }) => setO(data || false));
    ch = sb.channel('order-' + id).on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'orders', filter: 'id=eq.' + id },
      (p) => setO((old) => ({ ...old, ...p.new }))).subscribe();
    return () => { sb.removeChannel(ch); };
  }, [id]);
  if (o === null) return <div className="empty">Yükleniyor…</div>;
  if (!o) return <div><Top back title="Sipariş" /><div className="empty">Sipariş bulunamadı.</div></div>;
  const pickup = o.mode === 'gelal';
  const steps = ['yeni', 'hazir', 'yolda', 'tamam'];
  const labels = ['Sipariş alındı', 'Hazırlanıyor', pickup ? 'Hazır, seni bekliyor' : 'Kurye yolda', 'Teslim edildi'];
  const at = o.status === 'iptal' ? -1 : steps.indexOf(o.status);
  const mine = ctx.user?.id === o.customer_id;
  const payLine = o.status === 'iptal' ? 'Sipariş iptal edildi, ödeme alınmadı.' : o.status === 'tamam' ? 'Ödeme teslimatta yapıldı.' : `Ödemeyi teslimatta yapacaksın: ${money(o.total)} (${PAYTXT[o.pay]})`;
  return (
    <div>
      <Top back title="Sipariş takibi" />
      <div className="col pad" style={{ gap: 14 }}>
        <div className="card col" style={{ padding: 16, gap: 4 }}>
          <span className="small muted">{o.business?.name || o.seller?.name} · Sipariş #{o.order_no}</span>
          <b style={{ fontSize: 22 }}>{o.status === 'iptal' ? 'İptal edildi' : labels[at]}</b>
          <span className="small muted">Bu sayfa canlı güncellenir.</span>
        </div>
        <ol className="steps" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
          {labels.map((l, i) => (
            <li key={l}>
              <span className="col" style={{ alignItems: 'center', gap: 2 }}>
                <span style={{ width: 26, height: 26, borderRadius: 99, display: 'grid', placeItems: 'center', fontWeight: 800, fontSize: 12, color: '#fff', background: i <= at ? '#0F766E' : '#C9C3B7' }}>{i < at || at === 3 ? '✓' : i + 1}</span>
                {i < 3 && <span style={{ flex: 1, width: 2, minHeight: 18, background: i < at ? '#0F766E' : 'var(--line)' }} />}
              </span>
              <span style={{ fontWeight: i === at ? 800 : 600, color: i <= at ? 'var(--ink)' : 'var(--muted)', paddingTop: 3 }}>{l}</span>
            </li>
          ))}
        </ol>
        <div className={'note ' + (o.payment_status === 'aktarildi' || o.status === 'tamam' ? 'ok' : 'warn')}>{payLine}</div>
        <div className="card col" style={{ padding: 14, gap: 6 }}>
          {o.items.map((x, i) => <div key={i} className="row" style={{ justifyContent: 'space-between' }}><span>{x.qty} × {x.name}</span><span>{money(x.qty * x.price)}</span></div>)}
          {o.delivery_fee > 0 && <div className="row muted" style={{ justifyContent: 'space-between' }}><span>Teslimat</span><span>{money(o.delivery_fee)}</span></div>}
          <div className="row" style={{ justifyContent: 'space-between' }}><b>Toplam</b><b>{money(o.total)}</b></div>
        </div>
        {o.business?.owner_id && mine && <button className="btn dark block" onClick={() => messageOwner({ owner_id: o.business.owner_id }, ctx)}>İşletmeye mesaj at</button>}
        <button className="btn ghost block" onClick={() => setDoc(true)}>Sözleşmeyi gör</button>
        {mine && o.status === 'yeni' && (cancel
          ? <button className="btn block danger" onClick={async () => { const { error } = await sb.rpc('cancel_order', { p_id: o.id }); setCancel(false); if (error) ctx.say(errText(error)); else setO({ ...o, status: 'iptal' }); }}>Evet, siparişi iptal et</button>
          : <button className="btn ghost block" onClick={() => setCancel(true)}>Siparişi iptal et</button>)}
        {mine && <OrderRequests order={o} />}
      </div>
      <Sheet open={doc} onClose={() => setDoc(false)} label="Sözleşme">
        <h1 style={{ fontSize: 20 }}>Mesafeli satış sözleşmesi</h1>
        <DocBody blocks={salesDoc({ seller: o.seller, items: o.items, fee: Number(o.delivery_fee), total: Number(o.total), mode: o.mode, pay: o.pay, address: o.address, buyer: mine ? ctx.profile?.full_name : '', phone: o.contact_phone, date: o.contract_at || o.created_at })} />
        <button className="btn block" onClick={() => setDoc(false)}>Kapat</button>
      </Sheet>
    </div>
  );
}

export const REQ = { cayma: 'Cayma bildirimi', iade: 'İade talebi', sikayet: 'Şikâyet' };
function OrderRequests({ order }) {
  const { say } = useApp();
  const [list, setList] = useState([]);
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState('cayma');
  const [text, setText] = useState('');
  const load = () => sb.from('order_requests').select('*').eq('order_id', order.id).order('created_at').then(({ data }) => setList(data || []));
  useEffect(() => { load(); }, [order.id]); // eslint-disable-line
  async function send() {
    const { error } = await sb.from('order_requests').insert({ order_id: order.id, kind, text: text.trim() });
    if (error) say(errText(error)); else { say('Talebin işletmeye iletildi'); setOpen(false); setText(''); load(); }
  }
  return (
    <>
      {list.map((r) => <div key={r.id} className="card col" style={{ padding: 12, gap: 4 }}><b>{REQ[r.kind]}</b><span className="small muted">{timeAgo(r.created_at)} iletildi</span>{r.text && <span>{r.text}</span>}{r.reply ? <div className="note soft"><b>İşletme:</b> {r.reply}</div> : <span className="small muted">İşletmenin yanıtı bekleniyor.</span>}</div>)}
      <button className="btn ghost block" onClick={() => setOpen(true)}>Cayma, iade veya şikâyet</button>
      <Sheet open={open} onClose={() => setOpen(false)} label="Talep oluştur">
        <div className="col" style={{ gap: 12 }}>
          <h2 style={{ fontSize: 19 }}>Talebin nedir?</h2>
          <Seg value={kind} onChange={setKind} options={[{ v: 'cayma', l: 'Cayma' }, { v: 'iade', l: 'İade' }, { v: 'sikayet', l: 'Şikâyet' }]} />
          {kind === 'cayma' && <p className="small muted" style={{ margin: 0 }}>Teslimden itibaren 14 gün içinde gerekçe göstermeden cayabilirsin. Hazır yemek ve çabuk bozulan ürünlerde cayma hakkı yoktur.</p>}
          <textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} placeholder={kind === 'cayma' ? 'Açıklama (isteğe bağlı)' : 'Ne oldu?'} aria-label="Açıklama" />
          <button className="btn block" onClick={send}>Gönder</button>
          <a className="link small" href="#/iletisim">Çözülmezse Çevrem'e yaz</a>
        </div>
      </Sheet>
    </>
  );
}
