import React, { useEffect, useState } from 'react';
import { sb } from '../supabase.js';
import { money, errText, kmBetween, FOOD } from '../lib.js';
import { Top, Seg, Sheet } from '../ui.jsx';
import { salesDoc } from '../legal.js';
import { DocBody } from './Legal.jsx';
import { useSeller } from '../components/Seller.jsx';
import { go, useApp } from '../App.jsx';

export default function Checkout({ bid }) {
  const { cart, setCart, needLogin, say, profile, platform, loc } = useApp();
  const seller = useSeller(bid);
  const [phone, setPhone] = useState(() => { try { return localStorage.getItem('cevrem-phone') || ''; } catch { return ''; } });
  const [agree, setAgree] = useState(false);
  const [doc, setDoc] = useState(false);
  const [b, setB] = useState(null);
  const [mode, setMode] = useState('gelal');
  const [pay, setPay] = useState('nakit');
  const [address, setAddress] = useState(() => { try { return localStorage.getItem('cevrem-address') || ''; } catch { return ''; } });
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
  const far = mode === 'adres' && loc.real && b.lat != null && kmBetween(loc, b) > Number(b.delivery_km);

  async function place() {
    setErr('');
    if (needLogin('Sipariş vermek için giriş yap.')) return;
    if (mode === 'adres' && address.trim().length < 10) { setErr('Teslimat adresini tam yaz.'); return; }
    if (phone.replace(/\D/g, '').length < 10) { setErr('İşletmenin sana ulaşabilmesi için telefonunu yaz.'); return; }
    if (!agree) { setErr('Devam etmek için ön bilgilendirme formunu ve sözleşmeyi onayla.'); return; }
    setBusy(true);
    try {
      try { localStorage.setItem('cevrem-address', address); localStorage.setItem('cevrem-phone', phone); } catch {}
      const { data, error } = await sb.from('orders').insert({
        business_id: bid, items: items.map(([product_id, x]) => ({ product_id, qty: x.qty, price: x.price })),
        mode, pay, address: mode === 'adres' ? address.trim() : '', note: note.trim(), contact_phone: phone.trim(), contract_version: platform?.terms_version || '2026-12'
      }).select('id').single();
      if (error) throw error;
      const c = { ...cart }; delete c[bid]; setCart(c);
      say('Siparişin alındı');
      go('siparis/' + data.id);
    } catch (e) { setErr(errText(e)); } finally { setBusy(false); }
  }

  return (
    <div style={{ paddingBottom: 110 }}>
      <Top back title="Sipariş özeti" />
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
        <Seg value={pay} onChange={setPay} options={[{ v: 'nakit', l: 'Kapıda nakit' }, { v: 'kapikart', l: 'Kapıda kart' }]} />
        <div className="note soft">Ödemeyi teslimatta doğrudan işletmeye yaparsın. Çevrem para tahsil etmez.</div>
        <label className="f">Telefonun
          <input type="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="05XX XXX XX XX" maxLength={20} />
        </label>
        {far && <div className="note warn">Şu anki konumun işletmenin {b.delivery_km} km'lik teslimat alanının dışında. Adresin alan içindeyse devam edebilirsin.</div>}

        <label className="f">Not (isteğe bağlı)
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="ör. zili çalma, kapıya bırak" maxLength={300} />
        </label>
        <label className="row" style={{ alignItems: 'flex-start', cursor: 'pointer' }}>
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} style={{ width: 22, height: 22, flex: 'none' }} />
          <span><button type="button" className="link" onClick={(e) => { e.preventDefault(); setDoc(true); }}>Ön bilgilendirme formunu ve mesafeli satış sözleşmesini</button> okudum, onaylıyorum.</span>
        </label>
        <p className="small muted" style={{ margin: 0 }}>Fiyatlara vergiler dâhildir. Siparişi onayladığında ödeme yükümlülüğü doğar.</p>
        {err && <div className="note err" role="alert">{err}</div>}
      </div>
      <Sheet open={doc} onClose={() => setDoc(false)} label="Sözleşme">
        <h1 style={{ fontSize: 20 }}>Ön bilgilendirme formu ve mesafeli satış sözleşmesi</h1>
        <DocBody blocks={salesDoc({ seller: { ...(seller || {}), name: b.name }, items: items.map(([, x]) => x), fee, total, mode, pay, address, buyer: profile?.full_name, phone, food: FOOD.includes(b.category) })} />
        <button className="btn block" onClick={() => setDoc(false)}>Kapat</button>
      </Sheet>
      <div style={{ position: 'fixed', left: '50%', transform: 'translateX(-50%)', bottom: 0, width: '100%', maxWidth: 480, padding: '12px 16px calc(14px + var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px)))', background: 'var(--bg)', borderTop: '1px solid var(--line)' }}>
        <button className="btn block" disabled={busy || under || !seller} onClick={place}>{busy ? 'Gönderiliyor…' : `Siparişi onayla · ${money(total)} öde`}</button>
      </div>
    </div>
  );
}
