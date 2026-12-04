import React, { useEffect, useState } from 'react';
import { sb } from '../supabase.js';
import { money, errText } from '../lib.js';
import { Top, Seg } from '../ui.jsx';
import { go, useApp } from '../App.jsx';

export default function Checkout({ bid }) {
  const { cart, setCart, needLogin, say } = useApp();
  const [b, setB] = useState(null);
  const [mode, setMode] = useState('gelal');
  const [pay, setPay] = useState('nakit');
  const [address, setAddress] = useState(() => localStorage.getItem('cevrem-address') || '');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    sb.from('businesses').select('*').eq('id', bid).maybeSingle().then(({ data }) => {
      setB(data || false);
      if (data) setMode(data.delivers ? 'adres' : 'gelal');
    });
  }, [bid]);

  const items = Object.entries(cart[bid] || {});
  if (b === null) return <div className="empty">Yükleniyor…</div>;
  if (!b || !items.length) return <div><Top back title="Sepet" /><div className="empty">Sepetin boş.</div></div>;

  const sub = items.reduce((n, [, x]) => n + x.qty * x.price, 0);
  const fee = mode === 'adres' ? Number(b.delivery_fee) : 0;
  const total = sub + fee;
  const under = sub < Number(b.min_basket);

  async function place() {
    setErr('');
    if (needLogin('Sipariş vermek için giriş yap.')) return;
    if (mode === 'adres' && !address.trim()) { setErr('Teslimat adresini yaz.'); return; }
    setBusy(true);
    try {
      try { localStorage.setItem('cevrem-address', address); } catch {}
      const { data, error } = await sb.from('orders').insert({
        business_id: bid, items: items.map(([product_id, x]) => ({ product_id, qty: x.qty })),
        mode, pay, address: mode === 'adres' ? address.trim() : '', note: note.trim()
      }).select('id').single();
      if (error) throw error;
      const c = { ...cart }; delete c[bid]; setCart(c);
      say('Siparişin alındı');
      go('siparis/' + data.id);
    } catch (e) { setErr(errText(e)); } finally { setBusy(false); }
  }

  return (
    <div style={{ paddingBottom: 110 }}>
      <Top back title="Sepet ve ödeme" />
      <div className="col pad" style={{ gap: 16 }}>
        <span className="muted">{b.name}</span>
        <div className="card col" style={{ padding: 14, gap: 8 }}>
          {items.map(([id, x]) => (
            <div key={id} className="row" style={{ justifyContent: 'space-between' }}><span>{x.qty} × {x.name}</span><b>{money(x.qty * x.price)}</b></div>
          ))}
          {mode === 'adres' && <div className="row muted" style={{ justifyContent: 'space-between' }}><span>Teslimat ücreti</span><span>{money(fee)}</span></div>}
          <div style={{ height: 1, background: 'var(--line)' }} />
          <div className="row" style={{ justifyContent: 'space-between', fontSize: 16 }}><b>Toplam</b><b>{money(total)}</b></div>
        </div>
        {under && <div className="note warn">Bu işletmede minimum sepet tutarı {money(b.min_basket)}.</div>}

        <b>Teslimat şekli</b>
        <Seg value={mode} onChange={setMode} options={[...(b.delivers ? [{ v: 'adres', l: `Adrese teslim (${b.delivery_km} km)` }] : []), ...(b.pickup ? [{ v: 'gelal', l: 'Gel-al' }] : [])]} />
        {mode === 'adres' && (
          <label className="f">Teslimat adresi
            <textarea value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Mahalle, sokak, bina, daire, tarif" style={{ minHeight: 70 }} />
          </label>
        )}

        <b>Ödeme yöntemi</b>
        <Seg value={pay} onChange={setPay} options={[{ v: 'nakit', l: 'Kapıda nakit' }, { v: 'kapikart', l: 'Kapıda kart' }, { v: 'kart', l: 'Kartla öde' }]} />
        {pay === 'kart'
          ? <div className="note warn">Kartla ödeme (iyzico) test aşamasında: sipariş "kartla ödendi" olarak kaydedilir ama kartından para çekilmez. Gerçek ödeme iyzico bağlanınca açılacak.</div>
          : <div className="note soft">Ödemeyi teslimatta işletmeye yaparsın.</div>}

        <label className="f">Not (isteğe bağlı)
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="ör. zili çalma, kapıya bırak" maxLength={300} />
        </label>
        {err && <div className="note err" role="alert">{err}</div>}
      </div>
      <div style={{ position: 'fixed', left: '50%', transform: 'translateX(-50%)', bottom: 0, width: '100%', maxWidth: 480, padding: '12px 16px calc(14px + env(safe-area-inset-bottom))', background: 'var(--bg)', borderTop: '1px solid var(--line)' }}>
        <button className="btn block" disabled={busy || under} onClick={place}>{busy ? 'Gönderiliyor…' : `Siparişi ver · ${money(total)}`}</button>
      </div>
    </div>
  );
}
