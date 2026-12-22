import React, { useCallback, useEffect, useState } from 'react';
import { sb } from '../supabase.js';
import { errText, ini, uploadPhoto, removePhoto } from '../lib.js';
import { Icon, Sheet } from '../ui.jsx';
import PostCard, { Composer, PhotoField, POST_SELECT, sortFeed, isSpon } from '../components/Post.jsx';
import { MoreMenu } from '../components/Report.jsx';
import { useApp } from '../App.jsx';

export default function Feed() {
  const { user, myBiz, isBiz, needLogin } = useApp();
  const [posts, setPosts] = useState(null);
  const [stories, setStories] = useState([]);
  const [compose, setCompose] = useState(false);
  const [storyNew, setStoryNew] = useState(false);
  const [viewer, setViewer] = useState(null);

  const load = useCallback(async () => {
    const [{ data: p }, { data: s }] = await Promise.all([
      sb.from('posts').select(POST_SELECT).order('created_at', { ascending: false }).limit(60),
      sb.from('stories').select('*, business:businesses(id,name,plan,sponsor_until,accent), author:profiles(id,full_name,avatar_color)').gt('expires_at', new Date().toISOString()).order('created_at', { ascending: false }).limit(40)
    ]);
    setPosts(sortFeed(p || []));
    setStories([...(s || [])].sort((a, b) => (isSpon(b.business) ? 1 : 0) - (isSpon(a.business) ? 1 : 0)));
  }, []);
  useEffect(() => { load(); }, [load]);

  return (
    <div>
      <div className="top">
        <h1 style={{ fontSize: 22 }}>Akış</h1>
        <button className="btn sm" onClick={() => { if (!needLogin('Paylaşmak için giriş yap.')) setCompose(true); }}><Icon n="plus" size={16} />Paylaş</button>
      </div>

      <div className="hscroll" style={{ padding: '12px 16px' }}>
        <button className="story" onClick={() => { if (!needLogin('Hikâye eklemek için giriş yap.')) setStoryNew(true); }}>
          <span className="ring" style={{ borderStyle: 'dashed', borderColor: 'var(--muted)' }}><div style={{ background: 'var(--soft)', color: 'var(--ink)' }}><Icon n="plus" /></div></span>
          <span>Hikâyen</span>
        </button>
        {stories.map((s, i) => {
          const name = s.business?.name || s.author?.full_name || s.display_name || '';
          return (
            <button key={s.id} className="story" onClick={() => setViewer(i)} aria-label={name + ' hikâyesi'}>
              <span className={'ring' + (isSpon(s.business) ? ' spon' : '')}><div style={{ background: s.image_url ? `center/cover url(${s.image_url})` : s.color || '#C2410C' }}>{s.image_url ? '' : ini(name)}</div></span>
              <span>{isSpon(s.business) ? '★ ' : ''}{name.split(' ')[0]}</span>
            </button>
          );
        })}
      </div>

      <div className="col" style={{ padding: '0 16px 16px', gap: 12 }}>
        {!posts && <div className="empty">Yükleniyor…</div>}
        {posts && posts.length === 0 && <div className="empty">Henüz paylaşım yok. İlk paylaşımı sen yap!</div>}
        {posts?.map((p) => <PostCard key={p.id} post={p} onChange={load} />)}
      </div>

      <Sheet open={compose} onClose={() => setCompose(false)} label="Yeni paylaşım">
        <Composer business={isBiz ? myBiz : null} onDone={() => { setCompose(false); load(); }} />
      </Sheet>
      <Sheet open={storyNew} onClose={() => setStoryNew(false)} label="Yeni hikâye">
        <StoryComposer business={isBiz ? myBiz : null} onDone={() => { setStoryNew(false); load(); }} />
      </Sheet>
      {viewer !== null && stories[viewer] && <StoryViewer stories={stories} start={viewer} onClose={() => setViewer(null)} onChange={() => { setViewer(null); load(); }} />}
    </div>
  );
}

const STORY_COLORS = ['#C2410C', '#0F766E', '#7C3AED', '#BE185D', '#1D4ED8', '#141414'];

export function StoryComposer({ business, onDone }) {
  const { user, say } = useApp();
  const [text, setText] = useState('');
  const [color, setColor] = useState(STORY_COLORS[0]);
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  async function share() {
    setErr('');
    if (!text.trim() && !file) { setErr('Bir yazı yaz ya da fotoğraf ekle.'); return; }
    setBusy(true);
    try {
      const image_url = file ? await uploadPhoto(file, user.id) : null;
      const { error } = await sb.from('stories').insert({ author_id: user.id, business_id: business?.id || null, text: text.trim(), color, image_url });
      if (error) throw error;
      say('Hikâyen 24 saat görünecek');
      onDone();
    } catch (e) { setErr(errText(e)); } finally { setBusy(false); }
  }
  return (
    <div className="col" style={{ gap: 12 }}>
      <h2 style={{ fontSize: 19 }}>Hikâye ekle</h2>
      <div style={{ height: 160, borderRadius: 16, background: file ? `center/cover url(${URL.createObjectURL(file)})` : color, display: 'grid', placeItems: 'center', color: '#fff', fontWeight: 800, fontSize: 20, padding: 16, textAlign: 'center' }}>{text || 'Önizleme'}</div>
      <input value={text} onChange={(e) => setText(e.target.value)} maxLength={300} placeholder="Hikâye yazısı" aria-label="Hikâye yazısı" />
      <div className="row">{STORY_COLORS.map((c) => <button key={c} aria-label={'Renk ' + c} onClick={() => setColor(c)} style={{ width: 36, height: 36, borderRadius: 99, background: c, border: color === c ? '3px solid var(--ink)' : '2px solid var(--line)' }} />)}</div>
      <PhotoField file={file} setFile={setFile} />
      {err && <div className="note err" role="alert">{err}</div>}
      <button className="btn block" disabled={busy} onClick={share}>{busy ? 'Paylaşılıyor…' : 'Hikâyeyi paylaş'}</button>
    </div>
  );
}

export function StoryViewer({ stories, start, onClose, onChange }) {
  const { user, say } = useApp();
  const [i, setI] = useState(start);
  const [t, setT] = useState(0);
  useEffect(() => { setT(0); }, [i]);
  useEffect(() => {
    const id = setInterval(() => { if (!document.querySelector('.sheet-bg')) setT((x) => x + 2); }, 100);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (t >= 100) { if (i < stories.length - 1) setI(i + 1); else onClose(); }
  }, [t]); // eslint-disable-line
  const s = stories[i];
  const name = s.business?.name || s.author?.full_name || s.display_name || '';
  return (
    <div className="viewer" role="dialog" aria-label="Hikâye">
      <div className="bars">{stories.map((_, k) => <span key={k}><i style={{ width: k < i ? '100%' : k === i ? t + '%' : '0%' }} /></span>)}</div>
      <div className="row" style={{ padding: '0 12px 8px', color: '#fff' }}>
        <b className="grow">{name}</b>
        {s.business && <a href={'#/isletme/' + s.business.id} onClick={onClose} className="btn sm" style={{ background: '#fff', color: '#141414' }}>Vitrine git</a>}
        <MoreMenu label="Hikâye seçenekleri" color="#fff" report={{ type: 'story', id: s.id }} blockId={s.author?.id} blockName={name} onBlocked={onChange}
          onDelete={user && s.author?.id === user.id ? async () => { const { error } = await sb.from('stories').delete().eq('id', s.id); if (error) say(errText(error)); else { removePhoto(s.image_url); onChange(); } } : null} />
        <button className="icon-btn" aria-label="Kapat" onClick={onClose}><Icon n="close" color="#fff" /></button>
      </div>
      <div className="body" style={{ background: s.image_url ? `center/cover url(${s.image_url})` : s.color || '#C2410C' }}
        onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); if (e.clientX - r.left < r.width / 3) setI(Math.max(0, i - 1)); else if (i < stories.length - 1) setI(i + 1); else onClose(); }}>
        <span style={{ textShadow: '0 2px 10px rgba(0,0,0,.4)' }}>{s.text}</span>
      </div>
    </div>
  );
}
