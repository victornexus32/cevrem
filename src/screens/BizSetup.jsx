import React, { useState } from 'react';
import { sb } from '../supabase.js';
import { CATEGORIES, errText } from '../lib.js';
import { Top, Check, Icon } from '../ui.jsx';
import { go, useApp } from '../App.jsx';

export default function BizSetup() {
  const { user, profile, myBiz, loc, askLocation, reload, say, needLogin, canTrade } = useApp();
  const [step, setStep] = useState(1);
  const [f, setF] = useState({ name: '', category: 'Gıda', phone: '', address: '', hours: '', delivers: true, pickup: true, showcase_only: false, delivery_km: 3, min_basket: 0, delivery_fee: 0 });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));

  if (!user) return <div><Top back title="İşletme" /><div className="pad col"><p style={{ margin: 0 }}>İşletme açmak için giriş yap.</p><button className="btn" onClick={() => needLogin()}>Giriş yap</button></div></div>;
  if (profile && profile.role !== 'business') return (
    <div><Top back title="İşletme" /><div className="pad note warn">Bu hesap müşteri hesabı. İşletme açmak için çıkış yapıp "İşletme olarak katıl" ile yeni hesap oluştur.</div></div>
  );
  if (myBiz) return <div><Top back title="İşletme" /><div className="pad"><a className="btn block" href="#/panel">İşletme paneline git</a></div></div>;

  if (!canTrade) return <div><Top back title="İşletme" /><div className="pad col"><h1 style={{ fontSize: 22 }}>İşletme kaydı yakında açılıyor</h1><p style={{ margin: 0 }}>Hesabın hazır. Kayıtlar açıldığında vitrinini buradan kurabilirsin.</p><a className="btn block" href="#/kesfet">Haritaya göz at</a></div></div>;

  async function create() {
    setErr('');
    if (!f.name.trim()) { setErr('İşletme adını yaz.'); setStep(1); return; }
    if (!loc.real && !loc.picked) { setErr('Dükkânının konumunu belirle.'); setStep(2); return; }
    setBusy(true);
    try {
      const row = { ...f, name: f.name.trim(), owner_id: user.id, lat: loc.lat, lng: loc.lng,
        delivers: f.showcase_only ? false : f.delivers, pickup: f.showcase_only ? false : f.pickup,
        delivery_km: Number(f.delivery_km) || 3, min_basket: Number(f.min_basket) || 0, delivery_fee: Number(f.delivery_fee) || 0,
        banners: [{ title: f.name.trim(), sub: 'Çevrem’de yeni!', color: '#2A2A2A' }] };
      const { data, error } = await sb.from('businesses').insert(row).select('id').single();
      if (error) throw error;
      await sb.from('profiles').update({ full_name: f.name.trim() }).eq('id', user.id);
      await reload();
      say('Vitrinin oluşturuldu. Son adım: yasal bilgiler');
      go('panel/yasal');
    } catch (e) { setErr(errText(e)); } finally { setBusy(false); }
  }

  return (
    <div style={{ paddingBottom: 110 }}>
      <Top back={step > 1 ? () => setStep(step - 1) : true}>
        <span className="grow" style={{ fontSize: 10.5, fontWeight: 800, letterSpacing: '.14em', color: 'var(--accent)', textAlign: 'center' }}>SANAL VİTRİN · {step}/3</span>
        <span style={{ width: 44 }} />
      </Top>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: 6, padding: '10px 16px 0' }}>
        {[1, 2, 3].map((i) => <span key={i} style={{ height: 5, borderRadius: 9, background: i <= step ? 'var(--accent)' : 'var(--line)' }} />)}
      </div>
      <div className="col pad" style={{ gap: 16 }}>
        {step === 1 && <>
          <div><h1 style={{ fontSize: 24 }}>İşletmeni tanıt</h1><p className="muted" style={{ margin: '6px 0 0' }}>Bu bilgiler vitrininde ve haritada görünecek.</p></div>
          <label className="f">İşletme adı<input value={f.name} onChange={(e) => set('name', e.target.value)} placeholder="ör. Lezzet Durağı Pide" maxLength={60} /></label>
          <span style={{ fontSize: 13, fontWeight: 700 }}>Kategori</span>
          <div className="row wrap" style={{ gap: 8 }}>{CATEGORIES.map((c) => <button key={c} type="button" className={'chip' + (f.category === c ? ' on' : '')} style={f.category === c ? { background: 'var(--accent)', color: 'var(--on-accent)', borderColor: 'var(--accent)' } : {}} onClick={() => set('category', c)}>{c}</button>)}</div>
          <label className="f">İşletme telefonu<input inputMode="tel" value={f.phone} onChange={(e) => set('phone', e.target.value)} placeholder="0XXX XXX XX XX" /></label>
          <label className="f">Çalışma saatleri<input value={f.hours} onChange={(e) => set('hours', e.target.value)} placeholder="ör. Her gün 09:00–22:00" /></label>
        </>}
        {step === 2 && <>
          <div><h1 style={{ fontSize: 24 }}>Konum ve satış şekli</h1><p className="muted" style={{ margin: '6px 0 0' }}>Dükkânının içindeyken bu adımı yap: konumun dükkânın yeri olarak kaydedilir.</p></div>
          <div className={'note ' + (loc.real ? 'ok' : 'warn') + ' col'} style={{ gap: 8 }}>
            <span className="row"><Icon n={loc.real ? 'pinok' : 'pin'} />{loc.real ? 'Konumun alındı. Dükkânın bu noktada görünecek.' : loc.picked ? 'Haritada seçtiğin yer kullanılacak.' : 'Konum gerekli. Dükkândayken konumunu aç ya da Keşfet haritasında dükkânının yerini seçip buraya dön.'}</span>
            {!loc.real && <button className="btn sm" onClick={askLocation}>Konumu aç</button>}
          </div>
          <label className="f">Adres<input value={f.address} onChange={(e) => set('address', e.target.value)} placeholder="Mahalle, sokak, no" /></label>
          <span style={{ fontSize: 13, fontWeight: 700 }}>Nasıl satış yapıyorsun?</span>
          {f.category === 'Eczane' && <div className="note warn">İlaç satışı ve tanıtımı internette yasak olduğu için eczaneler ürün listeleyemez ve sipariş alamaz. Vitrinde adres, saat, telefon ve duyurular görünür.</div>}
          {f.category !== 'Eczane' && <><Check on={f.delivers && !f.showcase_only} onClick={() => setF((x) => ({ ...x, delivers: !x.delivers, showcase_only: false }))} title="Adrese teslimat yapıyorum" sub="Kendi kuryemle, belirlediğim mesafeye" />
          <Check on={f.pickup && !f.showcase_only} onClick={() => setF((x) => ({ ...x, pickup: !x.pickup, showcase_only: false }))} title="Gel-al" sub="Müşteri sipariş verir, dükkândan alır" />
          <Check on={f.showcase_only} onClick={() => set('showcase_only', !f.showcase_only)} title="Sadece vitrin (online sipariş yok)" sub="Kıyafet, takı gibi: müşteri görür, mesaj atar, dükkâna gelir" /></>}
          {f.delivers && !f.showcase_only && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: 8 }}>
              <label className="f">Mesafe (km)<input inputMode="decimal" value={f.delivery_km} onChange={(e) => set('delivery_km', e.target.value)} /></label>
              <label className="f">Min. sepet ₺<input inputMode="decimal" value={f.min_basket} onChange={(e) => set('min_basket', e.target.value)} /></label>
              <label className="f">Ücret ₺<input inputMode="decimal" value={f.delivery_fee} onChange={(e) => set('delivery_fee', e.target.value)} /></label>
            </div>
          )}
        </>}
        {step === 3 && <>
          <div><h1 style={{ fontSize: 24 }}>Sanal vitrinin hazır</h1><p className="muted" style={{ margin: '6px 0 0' }}>İlk 3 ay ücretsiz, siparişlerinden hiç komisyon almayız. Yasal bilgilerin onaylanınca haritada yayına girer.</p></div>
          <div className="card col" style={{ padding: 18, gap: 10, borderColor: 'var(--accent)', borderWidth: 1.5 }}>
            <div className="row" style={{ justifyContent: 'space-between' }}><b style={{ fontSize: 17 }}>Vitrin Paketi</b><span className="badge" style={{ background: 'var(--accent)', color: 'var(--on-accent)', borderRadius: 99, padding: '4px 9px' }}>3 AY ÜCRETSİZ</span></div>
            <div className="row" style={{ alignItems: 'baseline', gap: 6 }}><b style={{ fontSize: 34 }}>₺0</b><span className="muted">ilk 3 ay</span></div>
            {['Mini web sitesi gibi vitrin', 'Kayan banner, logo, galeri', 'Menü / ürün kataloğu', 'Online sipariş ve mesajlaşma', 'Hikâye ve fotoğraf paylaşımı', 'Siparişten sıfır komisyon'].map((t) => (
              <span key={t} className="row" style={{ gap: 8 }}><Icon n="check" color="#4ADE80" size={18} w={2.6} />{t}</span>
            ))}
          </div>
          <div className="note soft">Kart bilgisi istemiyoruz ve deneme bitince kendiliğinden ücret alınmaz. Paket seçmezsen vitrinin kapanır, haritada temel kaydın kalır.</div>
        </>}
        {err && <div className="note err" role="alert">{err}</div>}
      </div>
      <div style={{ position: 'fixed', left: '50%', transform: 'translateX(-50%)', bottom: 0, width: '100%', maxWidth: 480, padding: '12px 16px calc(14px + var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px)))', background: 'var(--bg)', borderTop: '1px solid var(--line)' }}>
        {step < 3
          ? <button className="btn block" style={{ background: 'var(--ink)', color: 'var(--bg)' }} onClick={() => { if (step === 1 && !f.name.trim()) { setErr('İşletme adını yaz.'); return; } if (step === 2 && !loc.real && !loc.picked) { setErr('Dükkânının konumunu belirle.'); return; } setErr(''); setStep(step + 1); }}>Devam</button>
          : <button className="btn block" disabled={busy} onClick={create}>{busy ? 'Açılıyor…' : 'Ücretsiz denemeyi başlat'}</button>}
      </div>
    </div>
  );
}
