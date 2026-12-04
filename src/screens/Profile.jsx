import React, { useCallback, useEffect, useState } from 'react';
import { sb } from '../supabase.js';
import { errText, uploadPhoto } from '../lib.js';
import { Top, Avatar, Icon, Sheet } from '../ui.jsx';
import PostCard, { POST_SELECT } from '../components/Post.jsx';
import { go, useApp } from '../App.jsx';

export default function Profile({ id }) {
  const { user, profile: me, needLogin, say, reload } = useApp();
  const pid = id || user?.id;
  const [p, setP] = useState(null);
  const [posts, setPosts] = useState([]);
  const [stats, setStats] = useState({ followers: 0, following: 0 });
  const [iFollow, setIFollow] = useState(false);
  const [edit, setEdit] = useState(false);

  const load = useCallback(async () => {
    if (!pid) return;
    const { data: prof } = await sb.from('profiles').select('*').eq('id', pid).maybeSingle();
    if (prof?.role === 'business') {
      const { data: b } = await sb.from('businesses').select('id').eq('owner_id', pid).maybeSingle();
      if (b) { go('isletme/' + b.id); return; }
    }
    setP(prof || false);
    const [{ data: ps }, fr, fg, mine] = await Promise.all([
      sb.from('posts').select(POST_SELECT).eq('author_id', pid).order('created_at', { ascending: false }).limit(40),
      sb.from('follows').select('*', { count: 'exact', head: true }).eq('followee_id', pid),
      sb.from('follows').select('*', { count: 'exact', head: true }).eq('follower_id', pid),
      user ? sb.from('follows').select('followee_id').eq('follower_id', user.id).eq('followee_id', pid).maybeSingle() : Promise.resolve({ data: null })
    ]);
    setPosts(ps || []); setStats({ followers: fr.count || 0, following: fg.count || 0 }); setIFollow(!!mine.data);
  }, [pid, user]);
  useEffect(() => { load(); }, [load]);

  if (!pid) return (
    <div><Top title="Profil" /><div className="pad col"><p className="muted" style={{ margin: 0 }}>Profilini görmek için giriş yap.</p><button className="btn" onClick={() => needLogin()}>Giriş yap</button></div></div>
  );
  if (p === null) return <div><Top back={!!id} title="Profil" /><div className="empty">Yükleniyor…</div></div>;
  if (!p) return <div><Top back title="Profil" /><div className="empty">Profil bulunamadı.</div></div>;
  const own = user?.id === p.id;

  async function follow() {
    if (needLogin('Takip etmek için giriş yap.')) return;
    if (iFollow) await sb.from('follows').delete().eq('follower_id', user.id).eq('followee_id', p.id);
    else { const { error } = await sb.from('follows').insert({ follower_id: user.id, followee_id: p.id }); if (error) { say(errText(error)); return; } }
    load();
  }
  async function message() {
    if (needLogin('Mesaj atmak için giriş yap.')) return;
    const { data, error } = await sb.rpc('open_conversation', { other: p.id });
    if (error) say(errText(error)); else go('mesaj/' + data);
  }
  async function block() {
    if (needLogin()) return;
    const { error } = await sb.from('blocks').insert({ blocker_id: user.id, blocked_id: p.id });
    say(error ? errText(error) : 'Engellendi. Sana mesaj atamaz, gönderilerine yorum yapamaz.');
  }
  async function logout() { await sb.auth.signOut(); say('Çıkış yapıldı'); go('hosgeldin'); }

  return (
    <div>
      <Top back={!!id && !own} title={own ? 'Profilim' : ''} right={own ? <button className="btn sm ghost" onClick={logout}><Icon n="logout" size={16} />Çıkış</button> : null} />
      <div className="row" style={{ padding: '14px 20px 0', gap: 18 }}>
        <Avatar name={p.full_name} color={p.avatar_color} url={p.avatar_url} size={84} />
        <div className="grow" style={{ display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', textAlign: 'center' }}>
          <span className="col" style={{ gap: 0 }}><b style={{ fontSize: 18 }}>{posts.length}</b><span className="small muted">Paylaşım</span></span>
          <span className="col" style={{ gap: 0 }}><b style={{ fontSize: 18 }}>{stats.followers}</b><span className="small muted">Takipçi</span></span>
          <span className="col" style={{ gap: 0 }}><b style={{ fontSize: 18 }}>{stats.following}</b><span className="small muted">Takip</span></span>
        </div>
      </div>
      <div className="col" style={{ padding: '12px 20px 0', gap: 4 }}>
        <div className="row" style={{ gap: 8 }}><h1 style={{ fontSize: 18 }}>{p.full_name}</h1><span className="badge b-user">Kullanıcı</span></div>
        {p.bio && <p style={{ margin: 0 }}>{p.bio}</p>}
      </div>
      <div className="row" style={{ padding: '14px 20px 0' }}>
        {own ? (
          <>
            <button className="btn sm ghost grow" onClick={() => setEdit(true)}>Profili düzenle</button>
            <a className="btn sm ghost grow" href="#/siparislerim">Siparişlerim</a>
          </>
        ) : (
          <>
            <button className={'btn sm grow' + (iFollow ? ' ghost' : '')} onClick={follow}>{iFollow ? 'Takiptesin' : 'Takip et'}</button>
            <button className="btn sm ghost grow" onClick={message}>Mesaj</button>
            <button className="btn sm ghost" onClick={block}>Engelle</button>
          </>
        )}
      </div>
      <div className="col pad" style={{ gap: 12 }}>
        {posts.length === 0 && <div className="empty">{own ? 'Henüz paylaşımın yok. Akış’tan ya da bir dükkânda check-in yaparak paylaş.' : 'Henüz paylaşım yok.'}</div>}
        {posts.map((x) => <PostCard key={x.id} post={x} onChange={load} />)}
      </div>
      <Sheet open={edit} onClose={() => setEdit(false)} label="Profili düzenle">
        <EditProfile p={p} onDone={() => { setEdit(false); load(); reload(); }} />
      </Sheet>
    </div>
  );
}

function EditProfile({ p, onDone }) {
  const { user, say } = useApp();
  const [name, setName] = useState(p.full_name);
  const [bio, setBio] = useState(p.bio || '');
  const [busy, setBusy] = useState(false);
  async function save(file) {
    setBusy(true);
    try {
      const patch = { full_name: name.trim() || p.full_name, bio: bio.trim() };
      if (file) patch.avatar_url = await uploadPhoto(file, user.id, 600);
      const { error } = await sb.from('profiles').update(patch).eq('id', p.id);
      if (error) throw error;
      say('Kaydedildi'); onDone();
    } catch (e) { say(errText(e)); } finally { setBusy(false); }
  }
  return (
    <div className="col" style={{ gap: 12 }}>
      <h2 style={{ fontSize: 19 }}>Profili düzenle</h2>
      <label className="f">Ad soyad<input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} /></label>
      <label className="f">Hakkımda<textarea value={bio} onChange={(e) => setBio(e.target.value)} maxLength={200} /></label>
      <label className="btn ghost block" style={{ cursor: 'pointer' }}>
        <input type="file" accept="image/*" className="sr" onChange={(e) => e.target.files?.[0] && save(e.target.files[0])} />Profil fotoğrafı yükle
      </label>
      <button className="btn block" disabled={busy} onClick={() => save(null)}>{busy ? 'Kaydediliyor…' : 'Kaydet'}</button>
    </div>
  );
}
