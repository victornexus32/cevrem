import React, { useState } from 'react';
import { sb } from '../supabase.js';
import { errText } from '../lib.js';
import { Sheet, Icon } from '../ui.jsx';
import { useApp } from '../App.jsx';

export const REASONS = [['hakaret', 'Hakaret veya nefret söylemi'], ['taciz', 'Taciz veya rahatsız etme'], ['tehdit', 'Tehdit'], ['cinsel', 'Cinsel içerik'], ['siddet', 'Şiddet'], ['cocuk', 'Çocuk güvenliği'], ['ozel_hayat', 'Özel bilgi veya izinsiz fotoğraf'], ['sahte', 'Sahte hesap, işletme veya dolandırıcılık'], ['yasak_urun', 'Yasak ürün'], ['fikri', 'Marka veya telif hakkı'], ['spam', 'Spam'], ['diger', 'Diğer']];

export function ReportSheet({ target, onClose }) {
  const { user, say } = useApp();
  const [reason, setReason] = useState('');
  const [detail, setDetail] = useState('');
  const [busy, setBusy] = useState(false);
  async function send() {
    setBusy(true);
    const { error } = await sb.from('reports').insert({ reporter_id: user.id, target_type: target.type, target_id: target.id, reason, detail: detail.trim() });
    setBusy(false);
    if (error && error.code !== '23505') { say(errText(error)); return; }
    say(error ? 'Bunu zaten şikâyet ettin, inceliyoruz.' : 'Şikâyetin alındı. 24 saat içinde incelemeyi hedefliyoruz.');
    setReason(''); setDetail(''); onClose(true);
  }
  return (
    <Sheet open={!!target} onClose={() => onClose(false)} label="Şikâyet et">
      <div className="col" style={{ gap: 8 }}>
        <h2 style={{ fontSize: 19 }}>Neyi şikâyet ediyorsun?</h2>
        {REASONS.map(([k, l]) => <button key={k} className={'check' + (reason === k ? ' on' : '')} style={{ padding: '10px 14px' }} aria-pressed={reason === k} onClick={() => setReason(k)}><span className="box">{reason === k ? '✓' : ''}</span>{l}</button>)}
        {reason === 'cocuk' && <div className="note err">Bir çocuk şu an tehlikedeyse önce 112'yi ara.</div>}
        <textarea value={detail} onChange={(e) => setDetail(e.target.value)} maxLength={1000} placeholder={reason === 'fikri' ? 'Hak sahibi olduğunu ve ihlali açıkla. Belgelerini Bize ulaş formundan iletebilirsin.' : 'Eklemek istediğin bir şey (isteğe bağlı)'} aria-label="Açıklama" />
        <button className="btn block" disabled={!reason || busy} onClick={send}>{busy ? 'Gönderiliyor…' : 'Şikâyeti gönder'}</button>
      </div>
    </Sheet>
  );
}

// "…" menüsü: şikâyet, engelle, sil
export function MoreMenu({ report, blockId, blockName, onDelete, onBlocked, label = 'Seçenekler', color }) {
  const { user, needLogin, block } = useApp();
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState(null);
  const [sure, setSure] = useState(false);
  const close = () => { setOpen(false); setSure(false); };
  return (
    <>
      <button className="icon-btn" aria-label={label} onClick={(e) => { e.preventDefault(); e.stopPropagation(); setOpen(true); }}><Icon n="more" size={20} w={3} color={color} /></button>
      <Sheet open={open} onClose={close} label={label}>
        <div className="col" style={{ gap: 8 }}>
          {report && !onDelete && <button className="btn ghost block" onClick={() => { close(); if (!needLogin('Şikâyet etmek için giriş yap.')) setTarget(report); }}>Şikâyet et</button>}
          {blockId && blockId !== user?.id && <button className="btn ghost block" onClick={async () => { close(); if (needLogin('Engellemek için giriş yap.')) return; if (await block(blockId, blockName)) onBlocked?.(); }}>{blockName ? `${blockName} adlı kişiyi engelle` : 'Engelle'}</button>}
          {onDelete && (sure ? <button className="btn block danger" onClick={() => { close(); onDelete(); }}>Evet, kalıcı olarak sil</button> : <button className="btn ghost block" onClick={() => setSure(true)}>Sil</button>)}
          <button className="btn block dark" onClick={close}>Vazgeç</button>
        </div>
      </Sheet>
      <ReportSheet target={target} onClose={() => setTarget(null)} />
    </>
  );
}
