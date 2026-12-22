import React, { useEffect, useState } from 'react';
import { sb } from '../supabase.js';
import { bizPos, kmBetween, kmText, errText, uploadPhoto } from '../lib.js';
import { Top, Icon } from '../ui.jsx';
import { PhotoField } from '../components/Post.jsx';
import { go, useApp } from '../App.jsx';

const MAX_KM = 0.2; // must be within 200 m to check in

export default function CheckIn({ bid }) {
  const { user, loc, askLocation, needLogin, say } = useApp();
  const [b, setB] = useState(null);
  const [text, setText] = useState('');
  const [file, setFile] = useState(null);
  const [policy, setPolicy] = useState('everyone');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => { sb.from('businesses').select('*').eq('id', bid).maybeSingle().then(({ data }) => setB(data || false)); }, [bid]);
  useEffect(() => { needLogin('Check-in yapmak için giriş yap.'); }, []); // eslint-disable-line

  if (!b) return <div><Top back title="Check-in" /><div className="empty">{b === false ? 'İşletme bulunamadı.' : 'Yükleniyor…'}</div></div>;
  const dist = kmBetween(loc, bizPos(b, loc));
  const near = b.is_demo || (loc.real && dist <= MAX_KM);

  async function share() {
    setErr('');
    if (!text.trim() && !file) { setErr('Bir şey yaz ya da fotoğraf ekle.'); return; }
    setBusy(true);
    try {
      const image_url = file ? await uploadPhoto(file, user.id) : null;
      const { data, error } = await sb.from('posts').insert({ author_id: user.id, business_id: b.id, kind: 'checkin', text: text.trim(), image_url, comment_policy: policy }).select('id').single();
      if (error) throw error;
      say(b.checkin_reward ? 'Check-in yapıldı! ' + b.checkin_reward : 'Check-in yapıldı!');
      go('post/' + data.id);
    } catch (e) { setErr(errText(e)); } finally { setBusy(false); }
  }

  return (
    <div style={{ paddingBottom: 24 }}>
      <Top back title="Check-in · Buradayım" />
      <div className="col pad" style={{ gap: 14 }}>
        {near ? (
          <div className="note ok row"><Icon n="pinok" /><span><b>{b.name}</b>’tesin{b.is_demo ? ' (örnek işletme, konum kontrolü atlandı)' : ` · ${kmText(dist)} · konum doğrulandı`}</span></div>
        ) : (
          <div className="note err col" style={{ gap: 8 }}>
            <span>Check-in için <b>{b.name}</b> işletmesine en fazla 200 m yakın olmalısın. {loc.real ? `Şu an ${kmText(dist)} uzaktasın.` : 'Konum izni kapalı.'}</span>
            {!loc.real && <button className="btn sm" onClick={askLocation}>Konumumu doğrula</button>}
          </div>
        )}
        {b.checkin_reward && <div className="note warn"><b>Avantaj:</b> {b.checkin_reward}</div>}
        <PhotoField file={file} setFile={setFile} label="Fotoğraf çek (ör. ceketi denerken)" />
        <label className="f">Ne yapıyorsun?
          <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Canlarım bu ceket yakışmış mı?" maxLength={2000} />
        </label>
        <b style={{ fontSize: 13 }}>Kimler yorum yapabilir?</b>
        <div className="seg">
          {[['everyone', 'Herkes'], ['following', 'Takip ettiklerim'], ['none', 'Kimse']].map(([v, l]) => (
            <button key={v} type="button" className={policy === v ? 'on' : ''} onClick={() => setPolicy(v)}>{l}</button>
          ))}
        </div>
        <div className="note soft row" style={{ alignItems: 'flex-start' }}><Icon n="shield" size={18} /><span>Hakaret, tehdit, taciz ya da telefon/adres isteyen yorumlar otomatik engellenir.</span></div>
        {err && <div className="note err" role="alert">{err}</div>}
        <button className="btn block" disabled={busy || !near || !user} onClick={share}>{busy ? 'Paylaşılıyor…' : 'Check-in yap ve paylaş'}</button>
      </div>
    </div>
  );
}
