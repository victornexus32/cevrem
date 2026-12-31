import React, { useEffect, useState } from 'react';
import { useApp } from '../store.jsx';
import { Ikon, Ust, Rozet, Puan, Sheet, Bos, Avatar, Ornek } from '../ui.jsx';
import { Art, Pic } from '../art.jsx';
import { MODUL } from '../data/moduller.js';
import { KampanyaKart } from './Ana.jsx';
import { para, sureYaz } from '../data/ornek.js';
import { salesDoc } from '../legal.js';
import { sb } from '../supabase.js';

export function IsletmePage({ id }) {
  const { isletme, veri, s, set, git, geri, say, islem } = useApp();
  const b = isletme(id);
  const [t, setT] = useState('menu');
  const [degis, setDegis] = useState(null);
  if (!b) return <div><Ust baslik="İşletme" /><Bos baslik="Bu işletme bu ilde yok" /></div>;
  const siparis = !b.ornek && b.tur === 'sofra' && (b.teslimat !== false || b.gelal);
  const takipId = b.sahip || b.id;
  const takip = !!s.takip[takipId];
  const sep = s.sepet.bid === b.id ? s.sepet.kalem : {};
  const adet = Object.values(sep).reduce((a, n) => a + n, 0);
  const toplam = (b.menu || []).reduce((a, m) => a + (sep[m.id] || 0) * m.fiyat, 0);
  const ekle = (m, d = 1) => {
    if (s.sepet.bid && s.sepet.bid !== b.id && Object.keys(s.sepet.kalem).length) { setDegis(m); return; }
    set((o) => { const k = { ...(o.sepet.bid === b.id ? o.sepet.kalem : {}) }; k[m.id] = Math.max(0, (k[m.id] || 0) + d); if (!k[m.id]) delete k[m.id]; return { sepet: { bid: b.id, kalem: k } }; });
  };
  const checkin = [...(s.postlar || []).filter((p) => p.isletme === b.id), ...veri.postlar.filter((p) => p.isletme === b.id)];
  const kamp = veri.kampanyalar.filter((k) => k.bid === b.id);
  return (
    <div>
      <div className="kapak"><Pic src={b.foto} art={b.art} /></div>
      <Ust seffaf sag={<><button className="ib" aria-label="Paylaş" onClick={() => say('Bağlantı kopyalandı')}><Ikon ad="Share2" size={18} /></button></>} />
      <div className="ism">
        <div className="row" style={{ alignItems: 'flex-end' }}>
          <div className="logo-k"><Pic src={b.foto} art={b.art} style={{ width: '100%', height: '100%' }} /></div>
          <div className="grow" />
          {!b.ornek && <button className={'btn kucuk' + (takip ? ' ikinci' : '')} onClick={() => islem.takip(takipId)}>{takip ? 'Takiptesin' : 'Takip et'}</button>}
        </div>
        <div className="row" style={{ gap: 8, marginTop: 8 }}><Rozet renk={MODUL[b.tur].renk}>{MODUL[b.tur].ad}</Rozet>{b.sponsor && <Rozet renk="var(--sari)">Öne çıkan</Rozet>}{b.ornek ? <Rozet renk="#9aa3b8">Örnek</Rozet> : <Ornek />}</div>
        <h1 style={{ fontSize: 28, letterSpacing: '-.02em', marginTop: 8 }}>{b.ad}</h1>
        <div className="kucuk mut" style={{ marginTop: 2 }}><Puan p={b.puan} n={b.yorum} />{b.puan && <span className="ayrac" />}{b.kategori}{b.acik != null && <><span className="ayrac" /><span className={b.acik ? 'acik' : 'kapali'}>{b.acik ? 'Şimdi açık' : 'Kapalı'}</span></>}</div>
      </div>
      <div className="row" style={{ padding: '16px 16px 0', gap: 8 }}>
        <a className="btn ikinci kucuk grow" href={'tel:' + (b.tel || '').replace(/\D/g, '')}><Ikon ad="Phone" size={15} />Ara</a>
        <button className="btn ikinci kucuk grow" onClick={() => git('sohbet', { id: 'isl-' + b.id, kisi: b.sahip, ad: b.ad })}><Ikon ad="MessageCircle" size={15} />Mesaj</button>
        <a className="btn ikinci kucuk grow" href={'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(b.ad + ' ' + b.adres)} target="_blank" rel="noreferrer"><Ikon ad="Navigation" size={15} />Yol tarifi</a>
      </div>
      <div className="bilgi-g">
        <div><b>{b.mesafe ? b.mesafe + ' km' : b.ilce || '—'}</b>{b.mesafe ? 'uzaklık' : 'ilçe'}</div>
        <div><b style={{ fontSize: b.saat?.length > 12 ? 12 : 15 }}>{b.saat || '—'}</b>çalışma saati</div>
        <div><b>{siparis ? (b.sure || (b.ucret ? '₺' + b.ucret : 'Ücretsiz')) : checkin.length}</b>{siparis ? (b.sure ? 'teslimat' : 'teslimat ücreti') : 'check-in'}</div>
      </div>
      <div className="sekmeli">{[['menu', b.tur === 'firma' ? 'Hizmetler' : 'Menü'], ['checkin', 'Check-in'], ['kampanya', 'Fırsatlar'], ['bilgi', 'Bilgi']].map(([v, l]) => <button key={v} className={t === v ? 'on' : ''} onClick={() => setT(v)}>{l}</button>)}</div>

      {t === 'menu' && <div className="pad">{(b.menu || []).map((m) => (
        <div key={m.id} className="urun">
          <div className="grow"><b>{m.ad}</b>{m.aciklama && <div className="kucuk mut">{m.aciklama}</div>}<div style={{ fontWeight: 800, marginTop: 4 }}>{para(m.fiyat)}</div></div>
          {siparis && (sep[m.id] ? <div className="adet"><button aria-label="Azalt" onClick={() => ekle(m, -1)}><Ikon ad="Minus" size={15} /></button><b>{sep[m.id]}</b><button aria-label="Artır" onClick={() => ekle(m)}><Ikon ad="Plus" size={15} /></button></div>
            : <button className="ekle" aria-label={m.ad + ' ekle'} onClick={() => ekle(m)}><Ikon ad="Plus" size={18} sw={2.4} /></button>)}
        </div>))}
        {!siparis && <p className="kucuk mut" style={{ paddingTop: 12 }}>Fiyatlar işletmenin girdiği bilgilerdir. Ödeme işletmede yapılır.</p>}
      </div>}

      {t === 'checkin' && <div>
        <div className="pad" style={{ paddingBottom: 12 }}><button className="btn tam" onClick={() => git('paylas', { tur: 'gonderi', isletme: b.id })}><Ikon ad="MapPinCheck" size={17} />Burada check-in yap</button></div>
        {checkin.length ? <div className="kucukgrid" style={{ padding: '0 16px' }}>{checkin.map((p) => <button key={p.id} onClick={() => git('post', { id: p.id })}><Pic src={p.foto} art={p.art} /></button>)}</div> : <Bos ikon="Camera" baslik="İlk check-in'i sen yap" metin="Fotoğrafını paylaş, komşuların yorum yapsın." />}
      </div>}

      {t === 'kampanya' && (kamp.length ? <div className="grid2">{kamp.map((k) => <KampanyaKart key={k.id} k={k} />)}</div> : <Bos ikon="TicketPercent" baslik="Şu an kampanya yok" />)}

      {t === 'bilgi' && <div className="kart" style={{ margin: '0 16px' }}>
        {[['MapPin', b.adres + ', ' + b.ilce], ['Clock', b.saat], ['Phone', b.tel], ['Bike', siparis ? `Adrese teslim${b.sure ? ' ' + b.sure : ''}, en az ${para(b.min)}` : 'Gel al / yerinde hizmet'], ['ShieldCheck', 'Vergi ve adres bilgisi doğrulandı']].map(([ik, t2]) => (
          <div key={ik} className="menu-s"><span className="yuv" style={{ color: 'var(--acc)' }}><Ikon ad={ik} size={18} /></span><span>{t2}</span></div>))}
      </div>}
      <div style={{ height: 90 }} />

      {adet > 0 && <div className="alt-bar" style={{ position: 'fixed', left: '50%', transform: 'translateX(-50%)', width: '100%', maxWidth: 480, bottom: 0 }}>
        <button className="btn tam" onClick={() => git('sepet')}><span className="rozet" style={{ '--c': '#fff' }}>{adet}</span>Sepete git<span className="grow" />{para(toplam)}</button>
      </div>}
      <Sheet acik={!!degis} kapat={() => setDegis(null)} baslik="Sepetin başka bir işletmeden">
        <p className="mut" style={{ marginBottom: 16 }}>Sepetinde başka bir restoranın ürünleri var. Sepeti boşaltıp bu restorandan devam edelim mi?</p>
        <button className="btn tam" onClick={() => { set({ sepet: { bid: b.id, kalem: { [degis.id]: 1 } } }); setDegis(null); }}>Sepeti boşalt ve ekle</button>
        <button className="btn ikinci tam" style={{ marginTop: 8 }} onClick={() => setDegis(null)}>Vazgeç</button>
      </Sheet>
    </div>
  );
}

export function Sepet() {
  const { s, set, isletme, git, sekme, say, islem, platform, demo } = useApp();
  const b = isletme(s.sepet.bid);
  const [sozlesme, setSozlesme] = useState(false); const [metin, setMetin] = useState(false); const [mod, setMod] = useState(b?.teslimat === false ? 'gelal' : 'adres');
  const [satici, setSatici] = useState({});
  useEffect(() => { if (!demo && b) sb.rpc('seller_info', { p_business: b.id }).then(({ data }) => data && setSatici(data)); }, [b?.id]); // eslint-disable-line
  const [adres, setAdres] = useState(s.adres || ''); const [not, setNot] = useState(''); const [odeme, setOdeme] = useState('nakit'); const [tel, setTel] = useState(s.tel || '');
  if (!b || !Object.keys(s.sepet.kalem).length) return <div><Ust baslik="Sepet" /><Bos ikon="ShoppingBag" baslik="Sepetin boş" metin="Sofra'dan bir restoran seç."><button className="btn" onClick={() => sekme('ana')}>Ana sayfaya dön</button></Bos></div>;
  const kalem = b.menu.filter((m) => s.sepet.kalem[m.id]);
  const toplam = kalem.reduce((a, m) => a + m.fiyat * s.sepet.kalem[m.id], 0);
  const eksik = toplam < b.min;
  const ver = async () => {
    if ((mod === 'adres' && adres.trim().length < 10) || tel.replace(/\D/g, '').length < 10) { say('Adres ve telefon gerekli'); return; }
    if (!demo && !sozlesme) { say('Ön bilgilendirme ve sözleşmeyi onayla'); return; }
    const id = await islem.siparis({ bid: b.id, urunler: kalem.map((m) => ({ id: m.id, adet: s.sepet.kalem[m.id], fiyat: m.fiyat })), kalem: kalem.map((m) => ({ ad: m.ad, adet: s.sepet.kalem[m.id], fiyat: m.fiyat })), toplam, mod, adres, tel, not, odeme });
    if (id) git('siparis', { id });
  };
  return (
    <div>
      <Ust baslik="Sepet" alt={b.ad} />
      <div className="pad">
        {kalem.map((m) => <div key={m.id} className="urun"><b className="grow">{s.sepet.kalem[m.id]} × {m.ad}</b><b>{para(m.fiyat * s.sepet.kalem[m.id])}</b></div>)}
        <div className="urun"><span className="grow mut">Teslimat ücreti</span>{mod === 'adres' && b.ucret ? <b>{para(b.ucret)}</b> : <b className="acik">Ücretsiz</b>}</div>
        <div className="urun" style={{ borderBottom: 0 }}><b className="grow" style={{ fontSize: 17 }}>Toplam</b><b style={{ fontSize: 17 }}>{para(toplam + (mod === 'adres' ? b.ucret || 0 : 0))}</b></div>
        {eksik && <div className="uyari">Bu restoranın en az sipariş tutarı {para(b.min)}.</div>}
      </div>
      <div className="form" style={{ paddingTop: 8 }}>
        {b.gelal && b.teslimat !== false && <div className="sekmeli" style={{ margin: 0 }}>{[['adres', 'Adrese teslim'], ['gelal', 'Gel al']].map(([v, l]) => <button key={v} className={mod === v ? 'on' : ''} onClick={() => setMod(v)}>{l}</button>)}</div>}
        {mod === 'adres' && <label>Teslimat adresi<textarea value={adres} onChange={(e) => setAdres(e.target.value)} placeholder="Mahalle, sokak, bina ve daire no" style={{ minHeight: 70 }} /></label>}
        <label>Telefon<input type="tel" value={tel} onChange={(e) => setTel(e.target.value)} placeholder="05xx xxx xx xx" /></label>
        <label>Restorana not<input value={not} onChange={(e) => setNot(e.target.value)} placeholder="Ör. zile basmayın" /></label>
        <div><div style={{ fontSize: 13, fontWeight: 700, color: '#c9cedb', marginBottom: 8 }}>Ödeme (kapıda)</div>
          <div className="sekmeli" style={{ margin: 0 }}>{[['nakit', 'Nakit'], ['kart', 'Kredi kartı']].map(([v, l]) => <button key={v} className={odeme === v ? 'on' : ''} onClick={() => setOdeme(v)}>{l}</button>)}</div></div>
        <p className="kucuk mut">Siparişini restoran hazırlar ve kendisi getirir. Çevrem siparişten komisyon almaz.</p>
        {!demo && <label className="row" style={{ flexDirection: 'row', alignItems: 'flex-start', fontWeight: 500 }}><input type="checkbox" checked={sozlesme} onChange={(e) => setSozlesme(e.target.checked)} style={{ width: 22, height: 22, padding: 0, flex: 'none', accentColor: 'var(--acc)' }} /><span><button type="button" className="link" style={{ fontSize: 'inherit' }} onClick={() => setMetin(true)}>Ön bilgilendirme formunu ve mesafeli satış sözleşmesini</button> okudum, kabul ediyorum.</span></label>}
      </div>
      <Sheet acik={metin} kapat={() => setMetin(false)} baslik="Ön bilgilendirme ve sözleşme">
        <div className="col" style={{ gap: 8, fontSize: 15 }}>{salesDoc({ seller: { name: b.ad, address: b.adres, phone: b.tel, ...satici }, items: kalem.map((m) => ({ name: m.ad, qty: s.sepet.kalem[m.id], price: m.fiyat })), fee: mod === 'adres' ? b.ucret || 0 : 0, total: toplam + (mod === 'adres' ? b.ucret || 0 : 0), mode: mod, pay: odeme === 'nakit' ? 'nakit' : 'kapikart', address: adres, buyer: '', phone: tel, date: new Date().toLocaleString('tr-TR'), food: true }).map(([t2, x], i) => t2 === 'h' ? <b key={i}>{x}</b> : t2 === 'ul' ? <ul key={i} style={{ margin: 0, paddingLeft: 16 }}>{x.map((y, j) => <li key={j}>{y}</li>)}</ul> : <p key={i}>{x}</p>)}</div>
        <button className="btn tam" style={{ marginTop: 12 }} onClick={() => { setSozlesme(true); setMetin(false); }}>Okudum, kabul ediyorum</button>
      </Sheet>
      <div className="alt-bar"><button className="btn tam" disabled={eksik} onClick={ver}>Siparişi ver · {para(toplam)}</button></div>
    </div>
  );
}

export const DURUMLAR = [['Sipariş alındı', 'ClipboardCheck'], ['Hazırlanıyor', 'ChefHat'], ['Yolda', 'Bike'], ['Teslim edildi', 'PackageCheck']];
export function durumu(sip) { if (sip.iptal) return -1; if (sip.canli) return sip.durum || 0; return Math.max(sip.durum || 0, Math.min(3, Math.floor((Date.now() - sip.t) / 45000))); }

const ADIM_YER = [6, 36, 70, 100];
export function SiparisTakip({ id }) {
  const { s, isletme, sekme, islem, demo, geri, git } = useApp();
  const [, tik] = useState(0);
  useEffect(() => { const t = setInterval(() => (demo ? tik((x) => x + 1) : islem.profilYukle()), demo ? 3000 : 15000); return () => clearInterval(t); }, []); // eslint-disable-line
  const sip = s.siparisler.find((x) => x.id === id);
  if (!sip) return <div><Ust baslik="Sipariş" /><Bos baslik="Sipariş bulunamadı" /></div>;
  const b = isletme(sip.bid); const d = durumu(sip);
  const gelal = sip.mod === 'gelal';
  // tahmini varış yalnızca işletmenin yazdığı teslim süresinden hesaplanır; süre yoksa gösterilmez
  const ustSure = b?.sure ? Math.max(...(String(b.sure).match(/\d+/g) || [0]).map(Number)) : 0;
  const varis = ustSure && !gelal ? new Date(sip.t + ustSure * 60000) : null;
  const kalan = varis ? Math.max(1, Math.ceil((varis - Date.now()) / 60000)) : null;
  const sayiGoster = d >= 0 && d < 3 && kalan != null;
  const adet = sip.kalem.reduce((a, k) => a + (k.adet || 1), 0);
  const baslik = d < 0 ? 'Sipariş iptal edildi' : d === 3 ? (gelal ? 'Teslim aldın' : 'Siparişin geldi') : d === 2 ? (gelal ? 'Siparişin hazır' : 'Siparişin yolda') : d === 1 ? 'Siparişin hazırlanıyor' : 'Siparişin alındı';
  const durumAd = d < 0 ? 'İptal' : gelal && d === 2 ? 'Hazır' : DURUMLAR[d][0];
  return (
    <div>
      <div className="ortam st-hero">
        <div className="st-ust">
          <button className="cam-ib" aria-label="Geri" onClick={geri}><Ikon ad="ChevronLeft" size={20} /></button>
          <span className="cam-hap"><span className="nok" style={d < 0 ? { background: 'var(--bad)', boxShadow: 'none' } : null} />{durumAd}</span>
          <span className="etiket" style={{ width: 40, textAlign: 'right' }}>#{String(sip.no || sip.id).slice(-4)}</span>
        </div>
        <div className="dev-alt" style={{ marginTop: 0, marginBottom: 8 }}>{baslik}</div>
        {sayiGoster ? <div className="dev">{kalan}<small>dk</small></div>
          : <div className="dev" style={{ fontSize: 'var(--y-3xl)' }}>{d === 3 ? 'Afiyet olsun' : d < 0 ? 'İptal' : durumAd}</div>}
        <div className="dev-alt">{sayiGoster ? `Tahmini varış ${varis.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })} · işletmenin teslim süresine göre` : gelal && d >= 0 && d < 3 ? 'Hazır olunca işletmeden alabilirsin.' : (b?.ad || sip.isletmeAd)}</div>
        {d >= 0 && <div style={{ marginTop: 'auto', paddingTop: 24 }}>
          <div className="yol">
            <div className="dolu" style={{ width: ADIM_YER[d] + '%' }} />
            <i className="uc" style={{ left: 0 }} /><i className="uc" style={{ right: 0 }} />
            <span className="tas" style={{ left: ADIM_YER[d] + '%' }}><Ikon ad={DURUMLAR[d][1]} size={13} /></span>
          </div>
          <div className="row" style={{ justifyContent: 'space-between' }}><span className="deger" style={{ fontSize: 'var(--y-k)' }}>{b?.ad || sip.isletmeAd}</span><span className="deger" style={{ fontSize: 'var(--y-k)' }}>{gelal ? 'Gel al' : 'Adresin'}</span></div>
        </div>}
      </div>
      <div className="st-kartlar">
        <div className="cam" style={{ padding: 16 }}>
          <div className="st-izgara" style={{ marginTop: 0 }}>
            <div><div className="etiket">Ürün</div><div className="deger">{adet} adet</div></div>
            <div><div className="etiket">Tutar</div><div className="deger">{para(sip.toplam)}</div></div>
            <div><div className="etiket">Ödeme</div><div className="deger">{gelal ? 'İşletmede' : 'Kapıda'} {sip.odeme === 'nakit' ? 'nakit' : 'kart'}</div></div>
          </div>
        </div>
        <div className="cam" style={{ padding: 16 }}>
          {DURUMLAR.map(([t, ik], i) => (
            <div key={t} className="row" style={{ gap: 12, opacity: d >= 0 && i <= d ? 1 : 0.4 }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <span className="yuv" style={{ width: 32, height: 32, background: d >= 0 && i <= d ? 'linear-gradient(135deg,#ff8a3d,#ff5e62)' : 'rgba(255,255,255,.08)', color: '#fff' }}><Ikon ad={ik} size={16} /></span>
                {i < 3 && <i style={{ width: 2, height: 16, background: d >= 0 && i < d ? 'var(--acc)' : 'rgba(255,255,255,.14)' }} />}
              </div>
              <div style={{ paddingBottom: i < 3 ? 16 : 0 }}><b style={{ fontSize: 'var(--y-m)' }}>{gelal && i === 2 ? 'Hazır' : gelal && i === 3 ? 'Teslim alındı' : t}</b>{i === d && d < 3 && <div className="etiket" style={{ color: 'var(--acc)' }}>Şu an</div>}</div>
            </div>))}
        </div>
        <div className="cam row" style={{ padding: 12, gap: 8 }}>
          {b?.tel && <a className="cam-ib" aria-label="İşletmeyi ara" href={'tel:' + b.tel.replace(/\D/g, '')}><Ikon ad="Phone" size={18} /></a>}
          {b?.sahip && <button className="cam-ib" aria-label="Mesaj" onClick={() => git('sohbet', { id: 'isl-' + b.id, kisi: b.sahip, ad: b.ad })}><Ikon ad="MessageCircle" size={18} /></button>}
          <span className="grow" />
          <button className="btn ikinci kucuk" onClick={() => sekme('siparislerim')}>Tüm siparişlerim</button>
        </div>
        <p className="etiket" style={{ padding: '0 4px 24px' }}>{demo ? 'Önizlemede adımlar kendiliğinden ilerler. Gerçekte durumu restoran kendi panelinden günceller.' : 'Durumu restoran kendi panelinden günceller. Sayfa kendiliğinden yenilenir.'}</p>
      </div>
    </div>
  );
}

export function Siparislerim() {
  const { s, isletme, git } = useApp();
  const l = s.siparisler.filter((x) => x.canli || x.il === s.il);
  return (<div><Ust baslik="Siparişlerim" />
    {l.length ? <div className="liste">{l.map((x) => { const d = durumu(x); return (
      <button key={x.id} className="satir" onClick={() => git('siparis', { id: x.id })}>
        <div className="satir-g" style={{ width: 54, height: 54 }}><Art kind={isletme(x.bid)?.art} /></div>
        <div className="grow"><b>{isletme(x.bid)?.ad || x.isletmeAd}</b><div className="m">{new Date(x.t).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })} · {para(x.toplam)}</div></div>
        <Rozet renk={d === 3 ? 'var(--ok)' : d < 0 ? 'var(--bad)' : 'var(--acc)'}>{d < 0 ? 'İptal' : DURUMLAR[d][0]}</Rozet>
      </button>); })}</div> : <Bos ikon="ShoppingBag" baslik="Henüz sipariş yok" metin="Sofra'dan komisyonsuz sipariş verebilirsin." />}
  </div>);
}
