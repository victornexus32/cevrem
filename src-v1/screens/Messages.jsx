import React, { useEffect, useRef, useState } from 'react';
import { sb } from '../supabase.js';
import { errText, timeAgo } from '../lib.js';
import { Top, Avatar, Icon } from '../ui.jsx';
import { MoreMenu } from '../components/Report.jsx';
import { go, useApp } from '../App.jsx';

const otherOf = (c, me) => (c.user_a === me ? c.b : c.a);

export function Inbox() {
  const { user, needLogin } = useApp();
  const [list, setList] = useState(null);
  useEffect(() => {
    if (!user) return;
    sb.from('conversations')
      .select('*, a:profiles!conversations_user_a_fkey(id,full_name,avatar_color,avatar_url,role), b:profiles!conversations_user_b_fkey(id,full_name,avatar_color,avatar_url,role)')
      .order('updated_at', { ascending: false })
      .then(({ data }) => setList(data || []));
  }, [user]);
  if (!user) return <div><Top title="Mesajlar" /><div className="pad col"><p className="muted" style={{ margin: 0 }}>Mesajlaşmak için giriş yap.</p><button className="btn" onClick={() => needLogin()}>Giriş yap</button></div></div>;
  return (
    <div>
      <Top title="Mesajlar" />
      {!list && <div className="empty">Yükleniyor…</div>}
      {list && !list.length && <div className="empty">Henüz mesajın yok. Bir işletmenin vitrininden ya da birinin profilinden "Mesaj" ile başlayabilirsin.</div>}
      {list?.map((c) => {
        const o = otherOf(c, user.id);
        return (
          <a key={c.id} href={'#/mesaj/' + c.id} className="row" style={{ padding: '12px 16px', borderBottom: '1px solid var(--line)' }}>
            <Avatar name={o?.full_name} color={o?.role === 'business' ? '#141414' : o?.avatar_color} url={o?.avatar_url} size={46} />
            <span className="col grow" style={{ gap: 2 }}>
              <span className="row" style={{ gap: 6 }}><b>{o?.full_name}</b>{o?.role === 'business' && <span className="badge b-biz">İşletme</span>}</span>
              <span className="small muted" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.last_message || 'Sohbet başladı'}</span>
            </span>
            <span className="small muted">{timeAgo(c.updated_at)}</span>
          </a>
        );
      })}
    </div>
  );
}

export function Chat({ id }) {
  const { user, needLogin } = useApp();
  const [conv, setConv] = useState(null);
  const [msgs, setMsgs] = useState([]);
  const [text, setText] = useState('');
  const [err, setErr] = useState('');
  const end = useRef(null);

  useEffect(() => {
    if (!user) { needLogin(); return; }
    sb.from('conversations').select('*, a:profiles!conversations_user_a_fkey(id,full_name,avatar_color,avatar_url,role), b:profiles!conversations_user_b_fkey(id,full_name,avatar_color,avatar_url,role)').eq('id', id).maybeSingle().then(({ data }) => setConv(data || false));
    sb.from('messages').select('*').eq('conversation_id', id).order('created_at', { ascending: false }).limit(200).then(({ data }) => setMsgs((data || []).reverse()));
    const ch = sb.channel('m-' + id).on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: 'conversation_id=eq.' + id },
      (p) => setMsgs((m) => (m.some((x) => x.id === p.new.id) ? m : [...m, p.new]))).subscribe();
    return () => { sb.removeChannel(ch); };
  }, [id, user]); // eslint-disable-line
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [msgs.length]);

  async function send(e) {
    e.preventDefault();
    setErr('');
    const t = text.trim(); if (!t) return;
    const { data, error } = await sb.from('messages').insert({ conversation_id: id, sender_id: user.id, text: t }).select().single();
    if (error) { setErr(errText(error)); return; }
    setText(''); setMsgs((m) => (m.some((x) => x.id === data.id) ? m : [...m, data]));
  }

  if (!conv) return <div><Top back title="Sohbet" /><div className="empty">{conv === false ? 'Sohbet bulunamadı.' : 'Yükleniyor…'}</div></div>;
  const o = otherOf(conv, user.id);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100dvh' }}>
      <Top back right={<MoreMenu label="Sohbet seçenekleri" report={{ type: 'profile', id: o.id }} blockId={o.id} blockName={o.full_name} onBlocked={() => go('mesajlar')} />}>
        <a href={o.role === 'business' ? undefined : '#/profil/' + o.id} className="row grow" style={{ gap: 10 }}>
          <Avatar name={o.full_name} color={o.role === 'business' ? '#141414' : o.avatar_color} url={o.avatar_url} size={36} />
          <b>{o.full_name}</b>{o.role === 'business' && <span className="badge b-biz">İşletme</span>}
        </a>
      </Top>
      <div className="col grow" style={{ padding: 14, gap: 8 }}>
        {msgs.map((m) => {
          const me = m.sender_id === user.id;
          return (
            <div key={m.id} style={{ display: 'flex', alignItems: 'center', justifyContent: me ? 'flex-end' : 'flex-start' }}>
              <div style={{ maxWidth: '78%', padding: '9px 12px', borderRadius: 14, background: me ? 'var(--accent)' : 'var(--soft)', color: me ? 'var(--on-accent)' : 'var(--ink)', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{m.text}</div>
              {!me && <MoreMenu label="Mesajı şikâyet et" color="var(--muted)" report={{ type: 'message', id: m.id }} blockId={o.id} blockName={o.full_name} onBlocked={() => go('mesajlar')} />}
            </div>
          );
        })}
        <div ref={end} />
      </div>
      <form onSubmit={send} style={{ position: 'sticky', bottom: 0, background: 'var(--bg)', borderTop: '1px solid var(--line)', padding: '8px 12px calc(10px + var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px)))' }}>
        {err && <div className="note err small" role="alert" style={{ marginBottom: 6 }}>{err}</div>}
        <div className="row">
          <label className="sr" htmlFor="msg">Mesaj yaz</label>
          <input id="msg" value={text} onChange={(e) => { setText(e.target.value); setErr(''); }} placeholder="Mesaj yaz…" maxLength={2000} />
          <button className="btn" style={{ width: 48, padding: 0 }} aria-label="Gönder"><Icon n="send" /></button>
        </div>
      </form>
    </div>
  );
}
