import React, { useState } from 'react';
import { useApp } from '../store.jsx';
import { Ikon, Ust, Rozet, Sheet, Bos, Avatar, Ornek } from '../ui.jsx';
import { Pic } from '../art.jsx';
import { para, sureYaz, tarihYaz } from '../data/ornek.js';

export function Detay({ tur, id }) {
  const { veri, s, set, git, say, islem } = useApp();
  const [basvur, setBasvur] = useState(false);
  const [f, setF] = useState({ ad: '', tel: '', not: '' });
  const kaynak = { haber: veri.haberler, etkinlik: veri.etkinlikler, kariyer: [...(s.ilanlar || []), ...veri.kariyer], pazar: [...(s.ilanlar || []), ...veri.pazar] }[tur] || [];
  const x = kaynak.find((y) => y.id === id);
  if (!x) return <div><Ust baslik="Ayrıntı" /><Bos baslik="Bulunamadı" /></div>;
  const kapak = <div className="kapak" style={{ height: 260 }}><Pic src={x.foto} art={x.art || 'dukkan'} style={{ width: '100%', height: '100%' }} /></div>;
  const hatir = s.okundu['hat-' + x.id];
  return (
    <div>
      {kapak}<Ust seffaf />
      <div className="ism" style={{ marginTop: -36 }}>
        {tur === 'haber' && <><Rozet renk="#4dd4ac">{x.kategori}</Rozet><h1 style={{ fontSize: 24, marginTop: 8, lineHeight: 1.2 }}>{x.baslik}</h1><p className="kucuk mut" style={{ marginTop: 6 }}>{x.kaynak} · {sureYaz(x.dk)} önce <Ornek /></p>
          <p style={{ marginTop: 16, fontSize: 16, lineHeight: 1.6 }}>{x.ozet}</p>
          {x.link ? <a className="btn tam" style={{ marginTop: 18 }} href={x.link} target="_blank" rel="noreferrer">Haberin tamamını kaynağında oku <Ikon ad="ExternalLink" size={16} /></a> : <button className="btn tam" style={{ marginTop: 18 }} onClick={() => say('Önizlemede örnek haber; gerçekte kaynağın sitesi açılır')}>Haberin tamamını kaynağında oku <Ikon ad="ExternalLink" size={16} /></button>}</>}

        {tur === 'etkinlik' && <><Rozet renk="#c77dff">{x.tur}</Rozet><h1 style={{ fontSize: 26, marginTop: 8 }}>{x.ad}</h1>
          <div className="kart" style={{ marginTop: 16 }}>{[['Calendar', tarihYaz(x.tarih) + ' · ' + x.saat], ['MapPin', x.yer], ['Ticket', x.fiyat ? para(x.fiyat) + ' · bilet girişte' : 'Ücretsiz']].map(([ik, t]) => <div key={ik} className="menu-s"><span className="yuv" style={{ color: '#c77dff' }}><Ikon ad={ik} size={18} /></span><b>{t}</b></div>)}</div>
          <button className={'btn tam' + (hatir ? ' ikinci' : '')} style={{ marginTop: 16 }} onClick={() => { set((o) => ({ okundu: { ...o.okundu, ['hat-' + x.id]: !hatir } })); say(hatir ? 'Hatırlatma kapatıldı' : 'Etkinlikten bir gün önce hatırlatacağım'); }}><Ikon ad={hatir ? 'BellOff' : 'BellRing'} size={17} />{hatir ? 'Hatırlatmayı kapat' : 'Bana hatırlat'}</button>
          {x.aciklama && <p style={{ marginTop: 14 }}>{x.aciklama}</p>}
          {x.link && <a className="link" style={{ display: 'block', marginTop: 10 }} href={x.link} target="_blank" rel="noreferrer">Kaynağında gör</a>}
          {!veri.canli && <p className="kucuk mut" style={{ marginTop: 10 }}>Örnek etkinlik.</p>}</>}

        {tur === 'kariyer' && <><Rozet renk="#7c8cff">{x.tip}</Rozet><h1 style={{ fontSize: 26, marginTop: 8 }}>{x.pozisyon}</h1><p className="mut">{x.firma} · {x.ilce}</p>
          <div className="kart" style={{ marginTop: 16 }}>{[['Banknote', 'Maaş: ' + x.maas], ['Clock', 'Çalışma: ' + x.tip], ['MapPin', x.ilce]].map(([ik, t]) => <div key={ik} className="menu-s"><span className="yuv" style={{ color: '#7c8cff' }}><Ikon ad={ik} size={18} /></span><b>{t}</b></div>)}</div>
          <p style={{ marginTop: 16 }}>{x.aciklama || 'Ekibimize güler yüzlü, sorumluluk sahibi bir çalışma arkadaşı arıyoruz. Deneyim şart değildir, işi birlikte öğretiriz.'}</p>
          <button className="btn tam" style={{ marginTop: 18 }} disabled={!!s.basvurular[x.id]} onClick={() => setBasvur(true)}>{s.basvurular[x.id] ? 'Başvurun iletildi' : 'Başvur'}</button></>}

        {tur === 'pazar' && <><h1 style={{ fontSize: 28, marginTop: 8 }}>{para(x.fiyat)}</h1><p style={{ fontSize: 17, fontWeight: 700 }}>{x.baslik}</p><p className="kucuk mut">{x.ilce} · {x.gun ? x.gun + ' gün önce' : 'bugün'}</p>
          {x.aciklama && <p style={{ marginTop: 12 }}>{x.aciklama}</p>}
          <div className="kart kart-p row" style={{ marginTop: 16 }}><Avatar u={{ ad: x.satici || s.ben.ad }} size={44} /><div className="grow"><b>{x.satici || s.ben.ad}</b><div className="kucuk mut">Satıcı</div></div></div>
          <button className="btn tam" style={{ marginTop: 14 }} onClick={() => git('sohbet', { id: 'pazar-' + x.id, kisi: x.uid, ad: x.satici || 'Satıcı' })}><Ikon ad="MessageCircle" size={17} />Satıcıya yaz</button>
          <div className="uyari" style={{ margin: '14px 0 0' }}>Ürünü görmeden ödeme yapma. Çevrem satışa aracılık etmez.</div></>}
      </div>
      <div style={{ height: 40 }} />
      <Sheet acik={basvur} kapat={() => setBasvur(false)} baslik={'Başvuru: ' + x.pozisyon}>
        <div className="form" style={{ padding: 0 }}>
          <label>Ad soyad<input value={f.ad} onChange={(e) => setF({ ...f, ad: e.target.value })} /></label>
          <label>Telefon<input type="tel" value={f.tel} onChange={(e) => setF({ ...f, tel: e.target.value })} /></label>
          <label>Kısaca kendini anlat<textarea value={f.not} onChange={(e) => setF({ ...f, not: e.target.value })} /></label>
          <p className="kucuk mut">Bilgilerin yalnızca bu işverenle paylaşılır.</p>
          <button className="btn tam" disabled={!f.ad.trim() || f.tel.replace(/\D/g, '').length < 10} onClick={async () => { await islem.basvur(x, f); setBasvur(false); if (!veri.canli) say('Başvurun iletildi'); }}>Gönder</button>
        </div>
      </Sheet>
    </div>
  );
}
