import React, { useEffect } from 'react';
import { ini } from './lib.js';

const P = {
  back: 'M15 6l-6 6 6 6',
  compass: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM15.5 8.5l-2 5-5 2 2-5z',
  feed: 'M4 4h16v16H4zM4 15l4-4 4 4 3-3 5 5',
  chat: 'M4 5h16v11H8l-4 4z',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1.5-4 4.5-6 8-6s6.5 2 8 6',
  bag: 'M5 8h14l-1 12H6zM9 8V6a3 3 0 0 1 6 0v2',
  pin: 'M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21zM12 7a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z',
  pinok: 'M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21zM9.5 9.5l2 2 3.5-3.5',
  heart: 'M12 20s-7-4.4-9-9a4.8 4.8 0 0 1 9-3 4.8 4.8 0 0 1 9 3c-2 4.6-9 9-9 9z',
  camera: 'M3 7h18v13H3zM12 10a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM8 7l1.5-2h5L16 7',
  plus: 'M12 5v14M5 12h14',
  send: 'M5 12h13M13 6l6 6-6 6',
  phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z',
  nav: 'M3 11l18-8-8 18-2-8z',
  shield: 'M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z',
  store: 'M4 10h16l-1.5-5h-13zM5 10v10h14V10M10 20v-5h4v5',
  list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
  check: 'M5 12l5 5 9-10',
  close: 'M6 6l12 12M18 6L6 18',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  card: 'M3 6h18v13H3zM3 10h18',
  chevron: 'M9 6l6 6-6 6',
  logout: 'M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10'
};

export function Icon({ n, size = 22, color = 'currentColor', w = 2, fill = 'none', style }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke={color} strokeWidth={w}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={style}>
      <path d={P[n]} />
    </svg>
  );
}

export function Star({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z" fill="#FACC15" stroke="#713F12" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}

export function Avatar({ name, color = '#C2410C', url, size = 40 }) {
  return (
    <span className="avatar" style={{ width: size, height: size, background: url ? `center/cover url(${url})` : color, fontSize: size * 0.36 }}>
      {url ? '' : ini(name)}
    </span>
  );
}

export function Top({ title, back, right, children }) {
  return (
    <div className="top">
      {back && (
        <button className="icon-btn" aria-label="Geri" onClick={() => (typeof back === 'function' ? back() : history.length > 1 ? history.back() : (location.hash = '#/'))}>
          <Icon n="back" />
        </button>
      )}
      {title && <h1>{title}</h1>}
      {children}
      {right}
    </div>
  );
}

export function Sheet({ open, onClose, children, label }) {
  useEffect(() => {
    if (!open) return;
    const k = (e) => e.key === 'Escape' && onClose();
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="sheet-bg" onClick={onClose}>
      <div className="sheet" role="dialog" aria-label={label} onClick={(e) => e.stopPropagation()}>
        <div className="grab" />
        {children}
      </div>
    </div>
  );
}

export function Check({ on, onClick, title, sub }) {
  return (
    <button type="button" className={'check' + (on ? ' on' : '')} onClick={onClick} aria-pressed={on}>
      <span className="box">{on ? '✓' : ''}</span>
      <span className="col" style={{ gap: 2 }}>
        <b style={{ fontSize: 14 }}>{title}</b>
        {sub && <span className="small muted">{sub}</span>}
      </span>
    </button>
  );
}

export function Seg({ value, options, onChange }) {
  return (
    <div className="seg" style={{ '--n': options.length }}>
      {options.map((o) => (
        <button key={o.v} type="button" className={value === o.v ? 'on' : ''} onClick={() => onChange(o.v)}>{o.l}</button>
      ))}
    </div>
  );
}

export function PhotoPick({ onPick, children, className, style }) {
  return (
    <label className={className} style={{ cursor: 'pointer', ...style }}>
      <input type="file" accept="image/*" className="sr" onChange={(e) => e.target.files?.[0] && onPick(e.target.files[0])} />
      {children}
    </label>
  );
}
