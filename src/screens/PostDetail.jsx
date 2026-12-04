import React, { useCallback, useEffect, useState } from 'react';
import { sb } from '../supabase.js';
import { errText, timeAgo } from '../lib.js';
import { Top, Avatar, Icon } from '../ui.jsx';
import PostCard, { POST_SELECT } from '../components/Post.jsx';
import { useApp } from '../App.jsx';

export default function PostDetail({ id }) {
  const { user, needLogin, say } = useApp();
  const [post, setPost] = useState(null);
  const [comments, setComments] = useState([]);
  const [text, setText] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const [{ data: p }, { data: c }] = await Promise.all([
      sb.from('posts').select(POST_SELECT).eq('id', id).maybeSingle(),
      sb.from('comments').select('*, author:profiles(id,full_name,avatar_color,avatar_url,role)').eq('post_id', id).order('created_at')
    ]);
    setPost(p || false); setComments(c || []);
  }, [id]);
  useEffect(() => {
    load();
    const ch = sb.channel('c-' + id).on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'comments', filter: 'post_id=eq.' + id }, () => load()).subscribe();
    return () => { sb.removeChannel(ch); };
  }, [id, load]);

  async function send(e) {
    e.preventDefault();
    setErr('');
    if (needLogin('Yorum yapmak için giriş yap.')) return;
    if (!text.trim()) return;
    setBusy(true);
    const { error } = await sb.from('comments').insert({ post_id: id, author_id: user.id, text: text.trim() });
    setBusy(false);
    if (error) { setErr(errText(error)); return; }
    setText(''); load();
  }
  async function report(c) {
    if (needLogin()) return;
    const { error } = await sb.from('reports').insert({ reporter_id: user.id, target_type: 'comment', target_id: c.id, reason: 'uygunsuz' });
    say(error ? errText(error) : 'Şikâyetin alındı, inceleyeceğiz.');
  }
  async function del(c) {
    const { error } = await sb.from('comments').delete().eq('id', c.id);
    if (error) say(errText(error)); else load();
  }

  if (post === null) return <div><Top back title="Gönderi" /><div className="empty">Yükleniyor…</div></div>;
  if (!post) return <div><Top back title="Gönderi" /><div className="empty">Gönderi bulunamadı.</div></div>;
  const closed = post.comment_policy === 'none';

  return (
    <div style={{ paddingBottom: 90 }}>
      <Top back title={post.kind === 'checkin' ? 'Check-in' : 'Gönderi'} />
      <div className="col pad" style={{ gap: 14 }}>
        <PostCard post={post} />
        <b>Yorumlar</b>
        {comments.length === 0 && <p className="small muted" style={{ margin: 0 }}>{closed ? 'Bu gönderi yorumlara kapalı.' : 'İlk yorumu sen yaz.'}</p>}
        {comments.map((c) => {
          const name = c.author?.full_name || c.display_name || 'Kullanıcı';
          return (
            <div key={c.id} className="row" style={{ alignItems: 'flex-start' }}>
              <a href={c.author ? '#/profil/' + c.author.id : undefined}><Avatar name={name} color={c.author?.avatar_color || '#475569'} url={c.author?.avatar_url} size={32} /></a>
              <div className="grow" style={{ background: 'var(--soft)', borderRadius: 12, padding: '8px 10px' }}>
                <b style={{ fontSize: 13 }}>{name}</b> <span className="small muted">· {timeAgo(c.created_at)}</span>
                <div style={{ whiteSpace: 'pre-wrap' }}>{c.text}</div>
              </div>
              {user && (c.author_id === user.id || post.author?.id === user.id)
                ? <button className="icon-btn" style={{ width: 34, height: 34 }} aria-label="Yorumu sil" onClick={() => del(c)}><Icon n="close" size={15} /></button>
                : <button className="icon-btn" style={{ width: 34, height: 34 }} aria-label="Yorumu şikâyet et" onClick={() => report(c)}><Icon n="shield" size={15} /></button>}
            </div>
          );
        })}
        <div className="note soft row small"><Icon n="shield" size={16} />Hakaret, tehdit, taciz ve telefon/adres isteyen yorumlar otomatik engellenir.</div>
      </div>
      {!closed && (
        <form onSubmit={send} style={{ position: 'fixed', left: '50%', transform: 'translateX(-50%)', bottom: 0, width: '100%', maxWidth: 480, background: 'var(--bg)', borderTop: '1px solid var(--line)', padding: '8px 12px calc(10px + env(safe-area-inset-bottom))' }}>
          {err && <div className="note err small" role="alert" style={{ marginBottom: 6 }}><b>Gönderilemedi.</b> {err}</div>}
          <div className="row">
            <label className="sr" htmlFor="yorum">Yorum yaz</label>
            <input id="yorum" value={text} onChange={(e) => { setText(e.target.value); setErr(''); }} placeholder="Yorum yaz…" maxLength={500} />
            <button className="btn" style={{ width: 48, padding: 0 }} disabled={busy} aria-label="Gönder"><Icon n="send" /></button>
          </div>
        </form>
      )}
    </div>
  );
}
