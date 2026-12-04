import React, { useEffect, useState } from 'react';
import { sb } from '../supabase.js';
import { money, timeAgo } from '../lib.js';
import { Top } from '../ui.jsx';
import { useApp } from '../App.jsx';
import { messageOwner } from './BusinessPage.jsx';

export const STATUS = { yeni: 'Sipariş alındı', hazir: 'Hazırlanıyor', yolda: 'Yolda', tamam: 'Teslim edildi', iptal: 'İptal edildi' };
export const PAYTXT = { nakit: 'Kapıda nakit', kapikart: 'Kapıda kart', kart: 'Kartla ödendi (test)' };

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
              <b>{o.business?.name}</b>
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
  const payLine = o.pay === 'kart'
    ? o.payment_status === 'aktarildi' ? 'İşletme teslimi onayladı. Ödeme işletmeye aktarıldı.' : o.payment_status === 'iade' ? 'Sipariş iptal edildi, ödeme iade edilecek.' : 'Ödemen güvende bekliyor. İşletme teslimi onaylayınca aktarılacak.'
    : o.status === 'tamam' ? 'Ödeme teslimatta yapıldı.' : `Ödemeyi teslimatta yapacaksın: ${money(o.total)} (${PAYTXT[o.pay]})`;
  return (
    <div>
      <Top back title="Sipariş takibi" />
      <div className="col pad" style={{ gap: 14 }}>
        <div className="card col" style={{ padding: 16, gap: 4 }}>
          <span className="small muted">{o.business?.name} · Sipariş #{o.order_no}</span>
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
        {o.business?.is_demo && <div className="note soft">Bu bir örnek işletme, kimse siparişi onaylamayacak. Tam akışı denemek için ikinci bir hesapla işletme kaydı aç ve o işletmeden sipariş ver.</div>}
        <div className={'note ' + (o.payment_status === 'aktarildi' || o.status === 'tamam' ? 'ok' : 'warn')}>{payLine}</div>
        <div className="card col" style={{ padding: 14, gap: 6 }}>
          {o.items.map((x, i) => <div key={i} className="row" style={{ justifyContent: 'space-between' }}><span>{x.qty} × {x.name}</span><span>{money(x.qty * x.price)}</span></div>)}
          {o.delivery_fee > 0 && <div className="row muted" style={{ justifyContent: 'space-between' }}><span>Teslimat</span><span>{money(o.delivery_fee)}</span></div>}
          <div className="row" style={{ justifyContent: 'space-between' }}><b>Toplam</b><b>{money(o.total)}</b></div>
        </div>
        <button className="btn dark block" onClick={() => messageOwner({ owner_id: o.business?.owner_id }, ctx)}>İşletmeye mesaj at</button>
      </div>
    </div>
  );
}
