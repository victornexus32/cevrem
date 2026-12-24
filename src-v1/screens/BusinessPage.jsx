import React, { useEffect, useRef, useState } from 'react';
import { sb } from '../supabase.js';
import { money, kmText, kmBetween, bizPos, ini, errText, timeAgo } from '../lib.js';
import { Icon, Star } from '../ui.jsx';
import { isSpon } from '../components/Post.jsx';
import { MoreMenu } from '../components/Report.jsx';
import { SellerInfo, useSeller } from '../components/Seller.jsx';
import { go, useApp } from '../App.jsx';

export const hasVitrin = (b) => b && (b.is_demo || b.plan === 'vitrin' || b.plan === 'pro' || (b.plan === 'trial' && new Date(b.trial_ends_at) > new Date()));

export async function messageOwner(b, ctx) {
  if (ctx.needLogin('Mesaj atmak için giriş yap.')) return;
  if (!b.owner_id) { ctx.say('Bu bir örnek işletme, mesaj gönderilemez.'); return; }
  if (b.owner_id === ctx.user.id) { ctx.say('Bu senin işletmen.'); return; }
  const { data, error } = await sb.rpc('open_conversation', { other: b.owner_id });
  if (error) ctx.say(errText(error)); else go('mesaj/' + data);
}

export default function BusinessPage({ id }) {
  const ctx = useApp();
  const { loc, cart, setCart, user, needLogin, say, canTrade } = ctx;
  const seller = useSeller(id);
  const [b, setB] = useState(null);
  const [products, setProducts] = useState([]);
  const [posts, setPosts] = useState([]);
  const [slide, setSlide] = useState(0);
  const [following, setFollowing] = useState(false);
  const bannerRef = useRef(null);

  useEffect(() => {
    let off = false;
    (async () => {
      const [{ data: biz }, { data: pr }, { data: ps }] = await Promise.all([
        sb.from('businesses').select('*').eq('id', id).maybeSingle(),
        sb.from('products').select('*').eq('business_id', id).eq('active', true).order('sort').order('created_at'),
        sb.from('posts').select('*, author:profiles!posts_author_id_fkey(id,full_name,avatar_color,avatar_url), comments(count)').eq('business_id', id).order('created_at', { ascending: false }).limit(30)
      ]);
      if (off) return;
      setB(biz || false); setProducts(pr || []); setPosts(ps || []);
      if (biz?.owner_id && user) {
        const { data: f } = await sb.from('follows').select('followee_id').eq('follower_id', user.id).eq('followee_id', biz.owner_id).maybeSingle();
        setFollowing(!!f);
      }
    })();
    return () => { off = true; };
  }, [id, user]);

  const banners = b?.banners?.length ? b.banners : b ? [{ title: b.name, sub: b.tagline, color: '#2A2A2A' }] : [];
  useEffect(() => {
    if (banners.length < 2) return;
    const t = setInterval(() => {
      const el = bannerRef.current; if (!el) return;
      const next = (Math.round(el.scrollLeft / el.clientWidth) + 1) % banners.length;
      el.scrollTo({ left: next * el.clientWidth, behavior: 'smooth' });
    }, 3500);
    return () => clearInterval(t);
  }, [banners.length]);

  if (b === null) return <div className="empty" style={{ paddingTop: 80 }}>Yükleniyor…</div>;
  if (b === false) return <div className="pad"><a className="btn ghost" href="#/kesfet">Geri</a><div className="empty">İşletme bulunamadı.</div></div>;

  const pos = bizPos(b, loc);
  const dist = kmBetween(loc, pos);
  const vitrin = hasVitrin(b);
  const mine = !!user && b.owner_id === user.id;
  const takesOrders = vitrin && !b.showcase_only && (b.delivers || b.pickup) && b.category !== 'Eczane';
  const canOrder = takesOrders && !b.is_demo && !mine && (!user || canTrade);
  const myCart = cart[b.id] || {};
  const count = Object.values(myCart).reduce((n, x) => n + x.qty, 0);
  const total = Object.values(myCart).reduce((n, x) => n + x.qty * x.price, 0);
  const setQty = (p, q) => {
    const c = { ...myCart };
    if (q <= 0) delete c[p.id]; else c[p.id] = { qty: q, name: p.name, price: Number(p.price) };
    setCart({ ...cart, [b.id]: c });
  };
  const sections = [...new Set(products.map((p) => p.section))];
  const bizPosts = posts.filter((p) => p.kind === 'business');
  const checkins = posts.filter((p) => p.kind === 'checkin');
  const gallery = posts.filter((p) => p.image_url).slice(0, 9);
  const accent = b.accent || '#F5B83D';

  async function follow() {
    if (needLogin('Takip etmek için giriş yap.')) return;
    if (!b.owner_id) { say('Örnek işletme takip edilemez.'); return; }
    if (following) { await sb.from('follows').delete().eq('follower_id', user.id).eq('followee_id', b.owner_id); setFollowing(false); }
    else { const { error } = await sb.from('follows').insert({ follower_id: user.id, followee_id: b.owner_id }); if (error) say(errText(error)); else { setFollowing(true); say('Takip ediyorsun'); } }
  }

  const Qty = ({ p }) => {
    const q = myCart[p.id]?.qty || 0;
    if (!canOrder) return null;
    return (
      <div className="row" style={{ gap: 6 }}>
        {q > 0 && <><button className="qty" aria-label={p.name + ' azalt'} onClick={() => setQty(p, q - 1)}>−</button><b style={{ minWidth: 14, textAlign: 'center' }}>{q}</b></>}
        <button className="qty add" style={{ background: accent }} aria-label={p.name + ' ekle'} onClick={() => setQty(p, q + 1)}>+</button>
      </div>
    );
  };

  return (
    <div style={{ paddingBottom: count ? 90 : 24, '--accent': accent }}>
      <div style={{ position: 'relative' }}>
        <div className="banner" ref={bannerRef} onScroll={(e) => setSlide(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
          {banners.map((s, i) => (
            <div key={i} style={{ background: s.image ? `center/cover url(${s.image})` : s.color || '#2A2A2A' }}>
              <span style={{ fontSize: 25, fontWeight: 800, lineHeight: 1.15, maxWidth: 290 }}>{s.title}</span>
              {s.sub && <span style={{ fontSize: 13.5, marginTop: 4 }}>{s.sub}</span>}
            </div>
          ))}
        </div>
        {banners.length > 1 && <div className="dots">{banners.map((_, i) => <i key={i} className={i === slide ? 'on' : ''} />)}</div>}
        <button className="icon-btn" aria-label="Geri" onClick={() => (history.length > 1 ? history.back() : go('kesfet'))} style={{ position: 'absolute', left: 12, top: 'calc(12px + var(--safe-area-inset-top, env(safe-area-inset-top, 0px)))', background: '#fff', color: '#141414', borderRadius: 99, zIndex: 3 }}><Icon n="back" /></button>
        {!mine && !b.is_demo && <span style={{ position: 'absolute', right: 12, top: 'calc(12px + var(--safe-area-inset-top, env(safe-area-inset-top, 0px)))', background: '#fff', color: '#141414', borderRadius: 99, zIndex: 3 }}><MoreMenu label="İşletme seçenekleri" report={{ type: 'business', id: b.id }} blockId={b.owner_id} blockName={b.name} onBlocked={() => go('kesfet')} /></span>}
      </div>

      <div className="row" style={{ padding: '0 16px', marginTop: -38, position: 'relative', zIndex: 3, justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <span className="thumb serif" style={{ width: 78, height: 78, borderRadius: 20, border: '4px solid var(--bg)', background: b.logo_url ? `center/cover url(${b.logo_url})` : accent, color: '#141414', fontSize: 26 }}>{b.logo_url ? '' : ini(b.name)}</span>
        <span className="row" style={{ gap: 6, marginBottom: 6 }}>
          {isSpon(b) && <span className="badge b-spon"><Star size={11} />Sponsorlu</span>}
          {b.is_demo && <span className="badge b-demo">Örnek</span>}
        </span>
      </div>

      <div style={{ padding: '10px 16px 0' }}>
        <h1 className="serif" style={{ fontSize: 28, fontWeight: 800 }}>{b.name}</h1>
        <p className="muted" style={{ margin: '4px 0 0' }}>{b.category} · {kmText(dist)}{b.tagline ? ' · ' + b.tagline : ''}</p>
        <div className="row wrap" style={{ gap: 6, marginTop: 10 }}>
          <span className="badge b-biz">İşletme</span>
          {b.hours && <span className="chip" style={{ height: 28, fontSize: 12 }}>{b.hours}</span>}
          {b.delivers && !b.showcase_only && <span className="chip" style={{ height: 28, fontSize: 12 }}>Teslimat {b.delivery_km} km · {money(b.delivery_fee)}</span>}
          {b.min_basket > 0 && !b.showcase_only && <span className="chip" style={{ height: 28, fontSize: 12 }}>Min. sepet {money(b.min_basket)}</span>}
          {b.pickup && !b.showcase_only && <span className="chip" style={{ height: 28, fontSize: 12 }}>Gel-al</span>}
        </div>
      </div>

      {mine && <a className="btn block" href="#/panel" style={{ margin: '14px 16px 0', width: 'calc(100% - 32px)' }}>İşletme panelini aç</a>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,minmax(0,1fr))', gap: 8, padding: '14px 16px 0' }}>
        {[
          ['Ara', 'phone', () => (b.phone ? (location.href = 'tel:' + b.phone.replace(/\s/g, '')) : say('Telefon eklenmemiş'))],
          ['Mesaj', 'chat', () => messageOwner(b, ctx)],
          ['Yol tarifi', 'nav', () => {
            const u = `https://www.google.com/maps/dir/?api=1&destination=${pos.lat},${pos.lng}`;
            window.open(u, '_blank');
          }],
          [following ? 'Takipte' : 'Takip et', following ? 'check' : 'plus', follow]
        ].map(([l, ic, f]) => (
          <button key={l} onClick={f} className="card col" style={{ height: 64, alignItems: 'center', justifyContent: 'center', gap: 4, fontSize: 12, fontWeight: 700 }}>
            <Icon n={ic} color={accent} />{l}
          </button>
        ))}
      </div>
      {b.phone && <p className="small muted" style={{ margin: '6px 16px 0' }}>Telefon: {b.phone}</p>}

      <a href={'#/checkin/' + b.id} className="row" style={{ margin: '14px 16px 0', padding: '12px 14px', borderRadius: 14, background: accent, color: '#141414', gap: 12 }}>
        <Icon n="pinok" />
        <span className="col grow" style={{ gap: 0 }}><b>Dükkânda mısın? Check-in yap</b><span className="small">{b.checkin_reward || 'Paylaş, arkadaşlarına sor'}</span></span>
        <Icon n="chevron" />
      </a>

      {b.is_demo && <div className="note soft" style={{ margin: '12px 16px 0' }}>Bu bir örnek işletmedir; gerçek değildir ve sipariş verilemez.</div>}
      {mine && b.status !== 'onayli' && <div className="note warn" style={{ margin: '12px 16px 0' }}>Vitrinini şu an yalnızca sen görüyorsun. Onaylanınca haritada yayınlanır.</div>}
      {takesOrders && !b.is_demo && !mine && user && !canTrade && <div className="note soft" style={{ margin: '12px 16px 0' }}>Online sipariş yakında açılacak.</div>}

      {b.campaign && (
        <div className="note warn" style={{ margin: '12px 16px 0' }}><b>Kampanya:</b> {b.campaign}</div>
      )}

      {!vitrin && <div className="note soft" style={{ margin: '14px 16px 0' }}>Bu işletme temel kayıtla görünüyor. Vitrin ve online sipariş kapalı.</div>}

      {vitrin && products.length > 0 && (
        <>
          <h2 className="serif" style={{ fontSize: 20, margin: '22px 16px 10px' }}>Öne çıkanlar</h2>
          <div className="hscroll" style={{ padding: '0 16px' }}>
            {products.slice(0, 4).map((p) => (
              <div key={p.id} className="card" style={{ flex: '0 0 152px', overflow: 'hidden' }}>
                <div style={{ height: 96, background: p.image_url ? `center/cover url(${p.image_url})` : p.color }} />
                <div className="col" style={{ padding: '8px 10px 10px', gap: 6 }}>
                  <b style={{ fontSize: 13, lineHeight: 1.25 }}>{p.name}</b>
                  <div className="row" style={{ justifyContent: 'space-between' }}><b>{money(p.price)}</b>{canOrder && <button className="qty add" style={{ background: accent }} aria-label={p.name + ' ekle'} onClick={() => setQty(p, (myCart[p.id]?.qty || 0) + 1)}>+</button>}</div>
                </div>
              </div>
            ))}
          </div>

          <nav className="sec-nav hscroll" style={{ marginTop: 18 }} aria-label="Menü bölümleri">
            {sections.map((s) => <a key={s} className="chip" href={'#sec-' + s} onClick={(e) => { e.preventDefault(); document.getElementById('sec-' + s)?.scrollIntoView({ behavior: 'smooth' }); }}>{s}</a>)}
          </nav>
          <div style={{ padding: '0 16px' }}>
            {sections.map((s) => (
              <section key={s} id={'sec-' + s} style={{ paddingTop: 14, scrollMarginTop: 60 }}>
                <h2 className="serif" style={{ fontSize: 19, marginBottom: 10 }}>{s}</h2>
                <div className="col" style={{ gap: 8 }}>
                  {products.filter((p) => p.section === s).map((p) => (
                    <div key={p.id} className="card row" style={{ padding: 10, gap: 12 }}>
                      <span className="thumb" style={{ width: 64, height: 64, background: p.image_url ? `center/cover url(${p.image_url})` : p.color }} />
                      <span className="col grow" style={{ gap: 2 }}>
                        <b>{p.name}</b>
                        {p.description && <span className="small muted">{p.description}</span>}
                        <b style={{ marginTop: 2 }}>{money(p.price)}</b>
                      </span>
                      <Qty p={p} />{user && !mine && !b.is_demo && <MoreMenu label={p.name + ' seçenekleri'} report={{ type: 'product', id: p.id }} color="var(--muted)" />}
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
          {b.showcase_only && <div className="note soft" style={{ margin: '12px 16px 0' }}>Bu işletme online sipariş almıyor. Ürünleri görüp mesaj atabilir ya da dükkâna gidebilirsin.</div>}
        </>
      )}

      {bizPosts.length > 0 && (
        <>
          <h2 className="serif" style={{ fontSize: 20, margin: '24px 16px 10px' }}>Duyurular</h2>
          <div className="col" style={{ padding: '0 16px', gap: 8 }}>
            {bizPosts.slice(0, 3).map((p) => (
              <a key={p.id} href={'#/post/' + p.id} className="card" style={{ padding: 12 }}>
                <span style={{ whiteSpace: 'pre-wrap' }}>{p.text}</span><br /><span className="small muted">{timeAgo(p.created_at)}</span>
              </a>
            ))}
          </div>
        </>
      )}

      {gallery.length > 0 && (
        <>
          <h2 className="serif" style={{ fontSize: 20, margin: '24px 16px 10px' }}>Galeri</h2>
          <div className="grid3" style={{ padding: '0 16px' }}>{gallery.map((p) => <a key={p.id} href={'#/post/' + p.id} style={{ backgroundImage: `url(${p.image_url})`, borderRadius: 8 }} aria-label="Fotoğraf" />)}</div>
        </>
      )}

      <div className="row" style={{ margin: '24px 16px 10px', justifyContent: 'space-between' }}>
        <h2 className="serif" style={{ fontSize: 20 }}>Check-in’ler</h2>
        <span className="small muted">{checkins.length} paylaşım</span>
      </div>
      {checkins.length === 0 ? <p className="small muted" style={{ margin: '0 16px' }}>İlk check-in’i sen yap.</p> : (
        <div className="hscroll" style={{ padding: '0 16px' }}>
          {checkins.map((p) => (
            <a key={p.id} href={'#/post/' + p.id} style={{ flex: '0 0 200px', borderRadius: 14, overflow: 'hidden', background: '#fff', color: '#1C1B19' }}>
              <div style={{ height: 120, background: p.image_url ? `center/cover url(${p.image_url})` : p.color || '#E9E2F5' }} />
              <div className="col" style={{ padding: '8px 10px 10px', gap: 3 }}>
                <b style={{ fontSize: 12.5 }}>{p.author?.full_name || p.display_name}</b>
                <span style={{ fontSize: 12.5, color: '#3D3A34' }}>{p.text}</span>
                <span style={{ fontSize: 11, color: '#5F5A52' }}>{p.comments?.[0]?.count || 0} yorum · {timeAgo(p.created_at)}</span>
              </div>
            </a>
          ))}
        </div>
      )}

      {(b.about || b.address) && (
        <>
          <h2 className="serif" style={{ fontSize: 20, margin: '24px 16px 10px' }}>Hakkımızda</h2>
          <div className="card col" style={{ margin: '0 16px', padding: 14, gap: 6 }}>
            {b.about && <p style={{ margin: 0 }}>{b.about}</p>}
            {b.address && <span className="small muted">{b.address}</span>}
          </div>
        </>
      )}
      {seller && (
        <>
          <h2 className="serif" style={{ fontSize: 20, margin: '24px 16px 10px' }}>Satıcı bilgileri</h2>
          <div className="card" style={{ margin: '0 16px', padding: 14 }}><SellerInfo s={seller} /><p className="small muted" style={{ margin: '8px 0 0' }}>Satıcı bu işletmedir; Çevrem aracı hizmet sağlayıcıdır. <a className="link" href="#/yasal/rehber">İşlem rehberi</a></p></div>
        </>
      )}
      <p className="small muted" style={{ textAlign: 'center', margin: '24px 16px 0' }}>Çevrem · Sanal Vitrin</p>

      {count > 0 && (
        <div className="cartbar">
          <span className="col" style={{ gap: 0 }}><span className="small" style={{ color: '#CFCAC0' }}>Sepet · {count} ürün</span><b style={{ fontSize: 16 }}>{money(total)}</b></span>
          <a className="btn" href={'#/sepet/' + b.id} style={{ background: accent, color: '#141414' }}>Sepete git</a>
        </div>
      )}
    </div>
  );
}
