import React, { useState } from 'react';
import { sb } from '../supabase.js';
import { timeAgo, ini, errText, uploadPhoto, removePhoto } from '../lib.js';
import { Avatar, Icon, Star } from '../ui.jsx';
import { MoreMenu } from './Report.jsx';
import { useApp } from '../App.jsx';

export const POST_SELECT =
  '*, business:businesses!posts_business_id_fkey(id,name,plan,sponsor_until,is_demo,accent,logo_url,owner_id), author:profiles!posts_author_id_fkey(id,full_name,role,avatar_color,avatar_url), likes(user_id), comments(count)';

export const isSpon = (b) => !!b && (b.plan === 'pro' || (b.sponsor_until && new Date(b.sponsor_until) > new Date()));

export function sortFeed(posts) {
  const recent = (p) => Date.now() - new Date(p.created_at).getTime() < 48 * 3600e3;
  return [...posts].sort((a, b) => {
    const sa = a.kind === 'business' && isSpon(a.business) && recent(a) ? 1 : 0;
    const sb2 = b.kind === 'business' && isSpon(b.business) && recent(b) ? 1 : 0;
    return sb2 - sa || new Date(b.created_at) - new Date(a.created_at);
  });
}

export default function PostCard({ post, onChange }) {
  const { user, needLogin, say } = useApp();
  const [likes, setLikes] = useState(post.likes || []);
  const liked = !!user && likes.some((l) => l.user_id === user.id);
  const isBizPost = post.kind === 'business';
  const name = isBizPost ? post.business?.name || post.display_name : post.author?.full_name || post.display_name || 'Kullanıcı';
  const nComments = post.comments?.[0]?.count ?? 0;

  async function toggleLike() {
    if (needLogin('Beğenmek için giriş yap.')) return;
    if (liked) {
      setLikes(likes.filter((l) => l.user_id !== user.id));
      await sb.from('likes').delete().eq('post_id', post.id).eq('user_id', user.id);
    } else {
      setLikes([...likes, { user_id: user.id }]);
      const { error } = await sb.from('likes').insert({ post_id: post.id, user_id: user.id });
      if (error) say(errText(error));
    }
  }

  async function remove() {
    const { error } = await sb.from('posts').delete().eq('id', post.id);
    if (error) say(errText(error)); else { removePhoto(post.image_url); say('Gönderi silindi'); onChange?.(); }
  }

  const head = isBizPost ? (
    <a href={'#/isletme/' + post.business?.id} className="row grow" style={{ gap: 10 }}>
      <span className="thumb" style={{ width: 38, height: 38, borderRadius: 10, background: post.business?.logo_url ? `center/cover url(${post.business.logo_url})` : '#141414', color: post.business?.accent || '#F5B83D', fontSize: 13 }}>{post.business?.logo_url ? '' : ini(name)}</span>
      <span className="col" style={{ gap: 0 }}>
        <span className="row" style={{ gap: 6 }}><b style={{ fontSize: 14 }}>{name}</b><span className="badge b-biz">İşletme</span></span>
        <span className="small muted">{timeAgo(post.created_at)}</span>
      </span>
    </a>
  ) : (
    <div className="row grow" style={{ gap: 10 }}>
      <a href={post.author ? '#/profil/' + post.author.id : undefined} aria-label={name}>
        <Avatar name={name} color={post.author?.avatar_color || '#475569'} url={post.author?.avatar_url} size={38} />
      </a>
      <span className="col" style={{ gap: 0 }}>
        <a href={post.author ? '#/profil/' + post.author.id : undefined}><b style={{ fontSize: 14 }}>{name}</b></a>
        <span className="small muted">
          {post.kind === 'checkin' && post.business ? <a href={'#/isletme/' + post.business.id} style={{ fontWeight: 700 }}>{post.business.name}</a> : null}
          {post.kind === 'checkin' && post.business ? '’te check-in · ' : ''}{timeAgo(post.created_at)}
        </span>
      </span>
    </div>
  );

  return (
    <article className="card" style={{ overflow: 'hidden' }}>
      <div className="row" style={{ padding: '10px 12px' }}>
        {head}
        {isBizPost && isSpon(post.business) && <span className="badge b-spon"><Star size={10} />Sponsorlu</span>}
        <MoreMenu label="Gönderi seçenekleri" report={{ type: 'post', id: post.id }} blockId={isBizPost ? post.business?.owner_id : post.author?.id} blockName={name} onBlocked={onChange} onDelete={user && post.author?.id === user.id ? remove : null} />
      </div>
      {post.image_url ? <img className="photo" src={post.image_url} alt={post.text ? '' : name + ' paylaşımı'} loading="lazy" style={{ maxHeight: 460 }} />
        : post.color && post.kind !== 'post' ? <div style={{ height: 190, background: post.color }} /> : null}
      {post.text && <p style={{ margin: 0, padding: '10px 12px 2px', whiteSpace: 'pre-wrap' }}>{post.text}</p>}
      <div className="row" style={{ padding: '4px 6px 8px', gap: 2 }}>
        <button className="btn sm ghost" style={{ border: 'none' }} onClick={toggleLike} aria-pressed={liked} aria-label="Beğen">
          <Icon n="heart" size={20} fill={liked ? '#C2410C' : 'none'} color={liked ? '#C2410C' : 'currentColor'} />{likes.length || ''}
        </button>
        <a className="btn sm ghost" style={{ border: 'none' }} href={'#/post/' + post.id}>
          <Icon n="chat" size={20} />{nComments ? nComments + ' yorum' : 'Yorum yap'}
        </a>
        <span className="grow" />
        {post.business && (isBizPost || post.kind === 'checkin') && <a className="btn sm" href={'#/isletme/' + post.business.id}>Vitrini gör</a>}
      </div>
    </article>
  );
}

export function Composer({ onDone, business }) {
  const { user, say } = useApp();
  const [text, setText] = useState('');
  const [file, setFile] = useState(null);
  const [policy, setPolicy] = useState('everyone');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function share() {
    setErr('');
    if (!text.trim() && !file) { setErr('Bir şey yaz ya da fotoğraf ekle.'); return; }
    setBusy(true);
    try {
      const image_url = file ? await uploadPhoto(file, user.id) : null;
      const row = { author_id: user.id, text: text.trim(), image_url, color: null, comment_policy: policy, kind: business ? 'business' : 'post', business_id: business?.id || null };
      const { error } = await sb.from('posts').insert(row);
      if (error) throw error;
      say('Paylaşıldı');
      onDone?.();
    } catch (e) { setErr(errText(e)); } finally { setBusy(false); }
  }

  return (
    <div className="col" style={{ gap: 12 }}>
      <h2 style={{ fontSize: 19 }}>{business ? 'İşletme olarak paylaş' : 'Yeni paylaşım'}</h2>
      <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder={business ? 'Kampanya, yeni ürün, duyuru…' : 'Ne düşünüyorsun?'} maxLength={2000} aria-label="Paylaşım metni" />
      <PhotoField file={file} setFile={setFile} />
      <span style={{ fontSize: 13, fontWeight: 700 }}>Kimler yorum yapabilir?</span>
      <div className="seg">
        {[['everyone', 'Herkes'], ['following', 'Takip ettiklerim'], ['none', 'Kimse']].map(([v, l]) => (
          <button key={v} type="button" className={policy === v ? 'on' : ''} onClick={() => setPolicy(v)}>{l}</button>
        ))}
      </div>
      {err && <div className="note err" role="alert">{err}</div>}
      <button className="btn block" disabled={busy} onClick={share}>{busy ? 'Paylaşılıyor…' : 'Paylaş'}</button>
    </div>
  );
}

export function PhotoField({ file, setFile, label = 'Fotoğraf ekle' }) {
  const url = file ? URL.createObjectURL(file) : null;
  return (
    <label className="card row" style={{ padding: 10, gap: 12, cursor: 'pointer' }}>
      <input type="file" accept="image/*" className="sr" onChange={(e) => e.target.files?.[0] && setFile(e.target.files[0])} />
      <span className="thumb" style={{ width: 56, height: 56, background: url ? `center/cover url(${url})` : 'var(--soft)', color: 'var(--muted)' }}>{url ? '' : <Icon n="camera" />}</span>
      <span className="grow"><b>{file ? 'Fotoğraf seçildi' : label}</b><br /><span className="small muted">Kamera ya da galeriden</span></span>
      {file && <button type="button" className="btn sm ghost" onClick={(e) => { e.preventDefault(); setFile(null); }}>Kaldır</button>}
    </label>
  );
}
