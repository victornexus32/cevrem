import React, { useEffect, useRef, useState } from 'react';
import { useApp } from '../store.jsx';
import { Ikon, Ust, Avatar, Bos, Sheet } from '../ui.jsx';
import { sb } from '../supabase.js';
import { errText } from '../lib.js';
import { sureYaz } from '../data/ornek.js';
import { uygunsuz } from './Sosyal.jsx';

export function MesajlarCanli() {
  const { uid, git, girisGerek } = useApp();
  const [l, setL] = useState(null);
  useEffect(() => {
    if (!uid) return;
    (async () => {
      const { data: c } = await sb.from('conversations').select('*').or(`user_a.eq.${uid},user_b.eq.${uid}`).order('updated_at', { ascending: false }).limit(100);
      const diger = (c || []).map((x) => (x.user_a === uid ? x.user_b : x.user_a));
      const { data: p } = diger.length ? await sb.from('profiles').select('id,full_name,avatar_color,avatar_url').in('id', diger) : { data: [] };
      setL((c || []).map((x) => { const o = x.user_a === uid ? x.user_b : x.user_a; const k = p?.find((y) => y.id === o); return { id: x.id, kisi: o, ad: k?.full_name || 'Kullanıcı', u: { ad: k?.full_name, renk: k?.avatar_color, foto: k?.avatar_url }, son: x.last_message, dk: Math.max(1, Math.round((Date.now() - new Date(x.updated_at)) / 60000)) }; }));
    })();
  }, [uid]);
  if (!uid) return <div><Ust baslik="Mesajlar" geriYok /><Bos ikon="MessageCircle" baslik="Mesajlaşmak için giriş yap"><button className="btn" onClick={() => girisGerek()}>Giriş yap</button></Bos></div>;
  return (<div><Ust baslik="Mesajlar" geriYok />
    {l && !l.length && <Bos ikon="MessageCircle" baslik="Henüz mesajın yok" metin="Bir işletmeye, ustaya ya da ilan sahibine yazabilirsin." />}
    <div className="liste" style={{ paddingTop: 12 }}>{(l || []).map((c) => (
      <button key={c.id} className="satir" onClick={() => git('sohbet', { id: c.id, konusma: c.id, kisi: c.kisi, ad: c.ad })}>
        <Avatar u={c.u} size={48} /><div className="grow"><b>{c.ad}</b><div className="m" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.son}</div></div><span className="kucuk mut">{sureYaz(c.dk)}</span>
      </button>))}</div></div>);
}

export function SohbetCanli() {
  const { ekran, uid, say, islem } = useApp();
  const [kid, setKid] = useState(ekran.konusma || null);
  const [l, setL] = useState([]); const [t, setT] = useState(''); const [menu, setMenu] = useState(false);
  const son = useRef();
  useEffect(() => { if (!kid && ekran.kisi && uid) { if (ekran.kisi === uid) { say('Kendine mesaj gönderemezsin'); return; } islem.mesajAc(ekran.kisi).then((id) => id && setKid(id)); } }, [ekran.kisi, uid]); // eslint-disable-line
  const yukle = async () => { if (!kid) return; const { data } = await sb.from('messages').select('id,sender_id,text,created_at').eq('conversation_id', kid).order('created_at').limit(300); setL(data || []); };
  useEffect(() => { yukle(); const i = setInterval(yukle, 6000); return () => clearInterval(i); }, [kid]); // eslint-disable-line
  useEffect(() => { son.current?.scrollIntoView({ block: 'end' }); }, [l.length]);
  const gonder = async (e) => {
    e.preventDefault(); if (!t.trim() || !kid) return;
    if (uygunsuz(t)) { say('Mesaj hakaret ya da tehdit içerdiği için gönderilmedi.'); return; }
    const { error } = await sb.from('messages').insert({ conversation_id: kid, sender_id: uid, text: t.trim() });
    if (error) say(errText(error)); else { setT(''); yukle(); }
  };
  if (!uid) return <div><Ust baslik={ekran.ad || 'Sohbet'} /><Bos baslik="Mesaj için giriş yap" /></div>;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100dvh' }}>
      <Ust baslik={ekran.ad || 'Sohbet'} alt="Hakaret, tehdit ve kişisel bilgi isteyen mesajlar engellenir" sag={<button className="ib" aria-label="Seçenekler" onClick={() => setMenu(true)}><Ikon ad="Ellipsis" size={18} /></button>} />
      <div className="pad col grow" style={{ paddingTop: 14, gap: 8 }}>
        {!l.length && <p className="kucuk mut" style={{ textAlign: 'center' }}>{ekran.ad} ile ilk mesajını yaz.</p>}
        {l.map((m) => { const ben = m.sender_id === uid; return <div key={m.id} style={{ alignSelf: ben ? 'flex-end' : 'flex-start', maxWidth: '78%', background: ben ? 'linear-gradient(135deg,#ff8a3d,#ff6a4d)' : 'var(--kart2)', padding: '9px 13px', borderRadius: 18, borderBottomRightRadius: ben ? 6 : 18 }}>{m.text}</div>; })}
        <div ref={son} />
      </div>
      <form className="alt-bar row" onSubmit={gonder}><input value={t} onChange={(e) => setT(e.target.value)} placeholder="Mesaj yaz…" aria-label="Mesaj" maxLength={1000} /><button className="ib" style={{ background: 'var(--acc)' }} aria-label="Gönder"><Ikon ad="ArrowUp" size={19} color="#fff" /></button></form>
      <Sheet acik={menu} kapat={() => setMenu(false)}>
        <button className="menu-s" onClick={() => { const m = l.filter((x) => x.sender_id !== uid).pop(); if (m) islem.sikayet('message', m.id, m.text, 'taciz'); setMenu(false); say('Şikâyetin alındı'); }}><Ikon ad="Flag" size={19} color="var(--bad)" /><b>Son mesajı şikâyet et</b></button>
        {ekran.kisi && <button className="menu-s" onClick={() => { islem.engelle(ekran.kisi); setMenu(false); }}><Ikon ad="Ban" size={19} /><b>Engelle</b></button>}
      </Sheet>
    </div>
  );
}
