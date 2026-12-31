import React, { useId } from 'react';

// Kodla çizilen sahne görselleri. Gerçek kullanıcı fotoğrafı yoksa bunlar gösterilir.
const G = ({ id, a, b, v = true }) => (
  <linearGradient id={id} x1="0" y1="0" x2={v ? 0 : 1} y2={v ? 1 : 0}><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient>
);
const R = ({ id, a, b, cx = 0.5, cy = 0.5 }) => (
  <radialGradient id={id} cx={cx} cy={cy} r="0.7"><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></radialGradient>
);

const range = (n) => Array.from({ length: n }, (_, i) => i);

const SCENES = {
  kebap: (u) => (<>
    <defs><R id={u + 'b'} a="#5a2a14" b="#140906" cx={0.5} cy={0.4} /><G id={u + 'w'} a="#8a5a35" b="#5b3a20" /></defs>
    <rect width="400" height="300" fill={`url(#${u}b)`} />
    <ellipse cx="200" cy="190" rx="170" ry="80" fill={`url(#${u}w)`} />
    <ellipse cx="200" cy="182" rx="150" ry="64" fill="#e9d7b0" opacity=".9" />
    {[0, 1, 2].map((k) => (<g key={k} transform={`translate(0 ${k * 26}) rotate(-8 200 160)`}>
      <rect x="50" y="148" width="300" height="4" rx="2" fill="#c9c9c9" />
      {range(8).map((i) => <rect key={i} x={70 + i * 32} y={140} width="26" height="20" rx="8" fill={i % 3 === 2 ? '#3f8f3a' : i % 2 ? '#7a2e12' : '#933c18'} />)}
    </g>))}
    {[[90, 230], [300, 225], [320, 200]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="16" fill="#d8321f" />)}
    <path d="M70 210 q20 -18 40 0" stroke="#4caf50" strokeWidth="7" fill="none" strokeLinecap="round" />
    <ellipse cx="200" cy="40" rx="160" ry="30" fill="#ff9d42" opacity=".12" />
  </>),
  pizza: (u) => (<>
    <defs><R id={u + 'b'} a="#2b2420" b="#0d0b0a" /></defs>
    <rect width="400" height="300" fill={`url(#${u}b)`} />
    <circle cx="200" cy="150" r="122" fill="#d99a4e" /><circle cx="200" cy="150" r="104" fill="#c8361f" />
    {range(9).map((i) => <ellipse key={i} cx={200 + Math.cos(i * 0.9) * 60} cy={150 + Math.sin(i * 1.3) * 55} rx="26" ry="18" fill="#f5d77a" opacity=".95" />)}
    {range(8).map((i) => <circle key={i} cx={200 + Math.cos(i * 0.78 + 0.4) * 70} cy={150 + Math.sin(i * 0.78 + 0.4) * 62} r="13" fill="#9c2414" />)}
    {range(5).map((i) => <ellipse key={i} cx={170 + i * 18} cy={120 + (i % 2) * 50} rx="9" ry="5" fill="#3d8b37" transform={`rotate(${i * 40} ${170 + i * 18} ${120 + (i % 2) * 50})`} />)}
  </>),
  tatli: (u) => (<>
    <defs><G id={u + 'b'} a="#3a1a2a" b="#170a12" /><G id={u + 'c'} a="#fff4ea" b="#f0d7c4" /></defs>
    <rect width="400" height="300" fill={`url(#${u}b)`} />
    <ellipse cx="200" cy="250" rx="150" ry="24" fill="#f4eee8" opacity=".9" />
    <path d="M90 240 L200 90 L320 240 Z" fill={`url(#${u}c)`} />
    {[130, 165, 200].map((y, i) => <path key={i} d={`M${90 + (y - 90) * 0.15} ${y + 40} L${312 - (y - 90) * 0.05} ${y + 40}`} stroke={i % 2 ? '#e8b4c8' : '#c9875c'} strokeWidth="12" />)}
    {[[170, 100], [195, 88], [220, 100], [190, 112], [212, 114]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="11" fill="#c2185b" />)}
    <path d="M150 100 q50 -30 100 0" stroke="#fff" strokeWidth="10" fill="none" strokeLinecap="round" />
  </>),
  kahve: (u) => (<>
    <defs><R id={u + 'b'} a="#4a3020" b="#160e09" /><R id={u + 'k'} a="#b87a45" b="#5a3215" /></defs>
    <rect width="400" height="300" fill={`url(#${u}b)`} />
    <circle cx="200" cy="155" r="118" fill="#f2ede6" /><circle cx="200" cy="155" r="84" fill="#fff" />
    <circle cx="200" cy="155" r="70" fill={`url(#${u}k)`} />
    <path d="M200 185 C160 160 170 120 200 140 C230 120 240 160 200 185 Z" fill="#f6e9da" />
    <path d="M316 140 q34 0 34 22 q0 22 -34 22" stroke="#fff" strokeWidth="14" fill="none" />
    {[[60, 60], [340, 250], [70, 240], [330, 60], [40, 150]].map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx="11" ry="15" fill="#3b2315" transform={`rotate(${i * 50} ${x} ${y})`} />)}
  </>),
  kahvalti: (u) => (<>
    <defs><G id={u + 'b'} a="#1f4d4a" b="#0c2120" /></defs>
    <rect width="400" height="300" fill={`url(#${u}b)`} />
    <circle cx="170" cy="160" r="110" fill="#f7f3ec" />
    <path d="M110 130 q30 -40 70 -10 q30 30 -10 50 q-50 20 -60 -40" fill="#fff" stroke="#eee" />
    <circle cx="140" cy="140" r="17" fill="#f6a71c" />
    {[[200, 110], [225, 130], [215, 160]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="17" fill="#e0402a" />)}
    {[[130, 210], [160, 225], [190, 215]].map(([x, y], i) => <g key={i}><circle cx={x} cy={y} r="15" fill="#8bc34a" /><circle cx={x} cy={y} r="10" fill="#dcedc8" /></g>)}
    {[[240, 200], [255, 185], [232, 182]].map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx="8" ry="11" fill="#2b2b2b" />)}
    <circle cx="320" cy="90" r="44" fill="none" stroke="#c98a3a" strokeWidth="18" />
    <path d="M305 170 h34 l-6 70 h-22 z" fill="#c0391b" opacity=".85" /><rect x="300" y="240" width="44" height="6" rx="3" fill="#ddd" />
  </>),
  balik: (u) => (<>
    <defs><G id={u + 'b'} a="#0f3550" b="#071522" /></defs>
    <rect width="400" height="300" fill={`url(#${u}b)`} />
    <ellipse cx="200" cy="160" rx="170" ry="100" fill="#f4f1ea" />
    <path d="M80 160 Q170 90 280 150 L330 115 L320 160 L330 205 L280 170 Q170 230 80 160 Z" fill="#8fa3ad" />
    <path d="M100 160 Q170 120 270 155" stroke="#6b7f89" strokeWidth="4" fill="none" /><circle cx="110" cy="152" r="6" fill="#222" />
    {[[150, 215], [200, 222], [250, 215]].map(([x, y], i) => <g key={i}><circle cx={x} cy={y} r="18" fill="#f9e04b" /><circle cx={x} cy={y} r="13" fill="#fff6b0" /></g>)}
    {range(6).map((i) => <ellipse key={i} cx={120 + i * 30} cy="105" rx="14" ry="6" fill="#4caf50" transform={`rotate(-30 ${120 + i * 30} 105)`} />)}
  </>),
  burger: (u) => (<>
    <defs><R id={u + 'b'} a="#e0661f" b="#5a1d06" /></defs>
    <rect width="400" height="300" fill={`url(#${u}b)`} />
    <path d="M110 140 Q200 40 290 140 Z" fill="#e0a050" /><rect x="105" y="138" width="190" height="14" rx="6" fill="#7cb342" />
    <rect x="100" y="150" width="200" height="12" rx="4" fill="#ffca28" /><rect x="105" y="160" width="190" height="34" rx="14" fill="#5d3317" />
    <rect x="110" y="192" width="180" height="10" rx="4" fill="#d84315" /><path d="M108 204 h184 q0 36 -92 36 q-92 0 -92 -36z" fill="#d99448" />
    {range(7).map((i) => <ellipse key={i} cx={150 + i * 17} cy={95 + Math.abs(3 - i) * 7} rx="4" ry="2" fill="#fff5d6" />)}
  </>),
  firin: (u) => (<>
    <defs><G id={u + 'b'} a="#3d2a1a" b="#1a110a" /></defs>
    <rect width="400" height="300" fill={`url(#${u}b)`} />
    <rect y="210" width="400" height="90" fill="#6b4728" />
    {[[100, 180], [200, 170], [300, 182]].map(([x, y], i) => <g key={i}><ellipse cx={x} cy={y} rx="70" ry="36" fill="#c98a43" /><path d={`M${x - 40} ${y - 8} l15 -12 M${x - 10} ${y - 12} l15 -12 M${x + 20} ${y - 10} l15 -12`} stroke="#f3d29a" strokeWidth="6" strokeLinecap="round" /></g>)}
    <circle cx="200" cy="80" r="44" fill="none" stroke="#b8732f" strokeWidth="20" />
    {range(14).map((i) => <circle key={i} cx={200 + Math.cos(i / 2.2) * 44} cy={80 + Math.sin(i / 2.2) * 44} r="2" fill="#f5e6c8" />)}
  </>),
  kitap: (u) => (<>
    <defs><G id={u + 'b'} a="#2a2019" b="#120d09" /></defs>
    <rect width="400" height="300" fill={`url(#${u}b)`} />
    {[70, 160, 250].map((y, r) => <g key={r}><rect x="20" y={y + 60} width="360" height="8" fill="#6d4a2d" />
      {range(16).map((i) => { const h = 40 + ((i * 7 + r * 5) % 20); const c = ['#b23a48', '#2f6690', '#e09f3e', '#335c43', '#7b4b94', '#c8553d'][(i + r) % 6]; return <rect key={i} x={28 + i * 22} y={y + 60 - h} width="18" height={h} rx="2" fill={c} />; })}</g>)}
    <circle cx="330" cy="40" r="60" fill="#ffcf8a" opacity=".12" />
  </>),
  gul: (u) => (<>
    <defs><R id={u + 'b'} a="#5b1530" b="#1d0610" /></defs>
    <rect width="400" height="300" fill={`url(#${u}b)`} />
    {range(14).map((i) => { const x = 40 + (i * 61) % 340, y = 60 + (i * 47) % 200, r = 22 + (i % 3) * 8; return (<g key={i}>
      <ellipse cx={x + r} cy={y + r * 0.6} rx={r * 0.7} ry={r * 0.3} fill="#2e7d32" transform={`rotate(30 ${x + r} ${y})`} />
      <circle cx={x} cy={y} r={r} fill={i % 3 ? '#e91e63' : '#f48fb1'} /><circle cx={x} cy={y} r={r * 0.62} fill={i % 3 ? '#c2185b' : '#ec407a'} />
      <path d={`M${x - r * 0.3} ${y} a${r * 0.3} ${r * 0.3} 0 1 1 ${r * 0.4} ${r * 0.1}`} stroke="#880e4f" strokeWidth="3" fill="none" /></g>); })}
  </>),
  dukkan: (u, c = ['#e63946', '#f1faee']) => (<>
    <defs><G id={u + 'b'} a="#1d2b45" b="#0b1220" /></defs>
    <rect width="400" height="300" fill={`url(#${u}b)`} />
    <rect x="50" y="70" width="300" height="230" fill="#2b2f3a" /><rect x="70" y="40" width="260" height="34" rx="6" fill="#11151f" />
    <rect x="110" y="50" width="180" height="14" rx="7" fill={c[0]} opacity=".9" />
    {range(10).map((i) => <path key={i} d={`M${50 + i * 30} 80 h30 v26 q-15 14 -30 0 z`} fill={i % 2 ? c[1] : c[0]} />)}
    <rect x="75" y="130" width="160" height="130" rx="4" fill="#ffd89a" opacity=".85" /><rect x="255" y="130" width="70" height="170" rx="4" fill="#3d4352" />
    {range(3).map((i) => <rect key={i} x="85" y={145 + i * 38} width="140" height="5" fill="#a87638" />)}
    {range(9).map((i) => <rect key={i} x={90 + (i % 3) * 45} y={120 + Math.floor(i / 3) * 38} width="30" height="22" rx="4" fill={['#e76f51', '#2a9d8f', '#e9c46a'][i % 3]} />)}
    <circle cx="315" cy="215" r="4" fill="#ffd166" />
  </>),
  kuafor: (u) => (<>
    <defs><G id={u + 'b'} a="#1c2a3a" b="#0a1018" /></defs>
    <rect width="400" height="300" fill={`url(#${u}b)`} />
    <circle cx="200" cy="130" r="90" fill="#cfe3f0" opacity=".18" stroke="#9fb8c9" strokeWidth="6" />
    <g transform="rotate(-25 200 160)"><circle cx="160" cy="210" r="22" fill="none" stroke="#e0e0e0" strokeWidth="9" /><circle cx="240" cy="210" r="22" fill="none" stroke="#e0e0e0" strokeWidth="9" />
      <path d="M175 195 L245 60 M225 195 L155 60" stroke="#cfd8dc" strokeWidth="10" strokeLinecap="round" /></g>
    <rect x="300" y="60" width="18" height="180" rx="8" fill="#fff" /><path d="M300 80 l18 -12 M300 110 l18 -12 M300 140 l18 -12 M300 170 l18 -12 M300 200 l18 -12" stroke="#e53935" strokeWidth="7" />
  </>),
  liman: (u) => (<>
    <defs><G id={u + 's'} a="#f4a259" b="#5b3e8a" /><G id={u + 'd'} a="#2a5f86" b="#0d2236" /></defs>
    <rect width="400" height="300" fill={`url(#${u}s)`} />
    <circle cx="300" cy="110" r="34" fill="#ffe1a8" />
    <path d="M0 140 Q80 100 160 130 T320 120 T400 130 V190 H0 Z" fill="#6b4f7a" opacity=".7" />
    {range(12).map((i) => <rect key={i} x={10 + i * 33} y={150 - (i * 13) % 40} width="28" height={40 + (i * 13) % 40} fill={['#f4d6a0', '#e8b07a', '#f1e3c6', '#d98e5f'][i % 4]} />)}
    {range(12).map((i) => <rect key={i} x={10 + i * 33} y={146 - (i * 13) % 40} width="28" height="7" fill="#b5523b" />)}
    <rect y="190" width="400" height="110" fill={`url(#${u}d)`} />
    {range(5).map((i) => <g key={i}><path d={`M${30 + i * 80} 220 h50 l-8 14 h-34 z`} fill="#f5f5f5" /><path d={`M${55 + i * 80} 220 v-34 l20 30 z`} fill="#fff" opacity=".9" /></g>)}
    {range(8).map((i) => <rect key={i} x={i * 55} y={255 + (i % 3) * 10} width="30" height="2" fill="#ffd7a0" opacity=".5" />)}
  </>),
  gol: (u) => (<>
    <defs><G id={u + 's'} a="#7fb3d5" b="#d6eaf8" /><G id={u + 'l'} a="#2e86c1" b="#154360" /></defs>
    <rect width="400" height="300" fill={`url(#${u}s)`} />
    <path d="M0 170 L90 70 L170 150 L250 60 L340 140 L400 100 V200 H0 Z" fill="#5d6d7e" /><path d="M250 60 L275 85 L235 85 Z M90 70 L110 92 L72 92 Z" fill="#fff" />
    <path d="M0 175 L120 120 L220 170 L320 125 L400 165 V200 H0Z" fill="#2e6b3f" />
    <rect y="195" width="400" height="105" fill={`url(#${u}l)`} />
    {range(10).map((i) => <rect key={i} x={20 + i * 40} y={210 + (i % 4) * 18} width="26" height="2" fill="#fff" opacity=".45" />)}
    <path d="M60 250 l70 0 l-12 14 h-48z" fill="#8d5524" /><path d="M95 250 v-40 l26 36z" fill="#fff" />
  </>),
  gece: (u) => (<>
    <defs><G id={u + 's'} a="#0b1026" b="#2b1b4a" /></defs>
    <rect width="400" height="300" fill={`url(#${u}s)`} /><circle cx="320" cy="60" r="22" fill="#f8f1d4" />
    {range(30).map((i) => <circle key={i} cx={(i * 53) % 400} cy={(i * 29) % 120} r="1.3" fill="#fff" opacity=".7" />)}
    {range(14).map((i) => { const h = 70 + (i * 37) % 120; const x = i * 29; return (<g key={i}><rect x={x} y={300 - h} width="26" height={h} fill={i % 2 ? '#1a1f3d' : '#232a52'} />
      {range(Math.floor(h / 18)).map((j) => <rect key={j} x={x + 5 + (j % 2) * 9} y={300 - h + 8 + j * 16} width="6" height="8" fill={(i + j) % 3 ? '#ffd166' : '#3a4170'} />)}</g>); })}
  </>),
  konser: (u) => (<>
    <defs><G id={u + 'b'} a="#16052b" b="#000" /><G id={u + 'l'} a="#ff4fd8" b="transparent" /><G id={u + 'm'} a="#3ee8ff" b="transparent" /></defs>
    <rect width="400" height="300" fill={`url(#${u}b)`} />
    <path d="M90 0 L20 230 L160 230 Z" fill={`url(#${u}l)`} opacity=".55" /><path d="M310 0 L240 230 L380 230 Z" fill={`url(#${u}m)`} opacity=".55" /><path d="M200 0 L140 230 L260 230 Z" fill="#fff6a8" opacity=".25" />
    <rect y="200" width="400" height="14" fill="#2b1846" />
    {range(26).map((i) => <g key={i}><circle cx={8 + i * 15.5} cy={250 + (i % 3) * 8} r="10" fill="#07020f" /><rect x={i * 15.5} y={258 + (i % 3) * 8} width="17" height="50" rx="7" fill="#07020f" /></g>)}
    {[60, 170, 300].map((x, i) => <path key={i} d={`M${x} 250 l8 -40`} stroke="#07020f" strokeWidth="7" strokeLinecap="round" />)}
  </>),
  tiyatro: (u) => (<>
    <defs><G id={u + 'c'} a="#a4161a" b="#5c0a0d" v={false} /><R id={u + 's'} a="#fff3c4" b="#1a1208" cy={0.65} /></defs>
    <rect width="400" height="300" fill={`url(#${u}s)`} />
    <path d="M0 0 H140 Q110 150 150 300 H0Z" fill={`url(#${u}c)`} /><path d="M400 0 H260 Q290 150 250 300 H400Z" fill={`url(#${u}c)`} />
    <path d="M0 0 H400 V40 Q200 70 0 40Z" fill="#7a0f12" />{range(8).map((i) => <path key={i} d={`M${i * 50} 0 v45`} stroke="#5c0a0d" strokeWidth="3" />)}
    <ellipse cx="200" cy="270" rx="120" ry="18" fill="#3b2a14" />
  </>),
  festival: (u) => (<>
    <defs><G id={u + 'b'} a="#0f2a4a" b="#06121f" /></defs>
    <rect width="400" height="300" fill={`url(#${u}b)`} />
    {[0, 1].map((r) => <path key={r} d={`M0 ${40 + r * 70} Q200 ${110 + r * 70} 400 ${40 + r * 70}`} stroke="#c9a86a" strokeWidth="2" fill="none" />)}
    {range(18).map((i) => { const r = i % 2, x = 15 + Math.floor(i / 2) * 44; const y = 50 + r * 70 + Math.sin((x / 400) * Math.PI) * 52; return (<g key={i}><ellipse cx={x} cy={y + 14} rx="12" ry="15" fill={['#ff7b54', '#ffd56b', '#f25f5c', '#7bdff2'][i % 4]} /><circle cx={x} cy={y + 14} r="20" fill={['#ff7b54', '#ffd56b', '#f25f5c', '#7bdff2'][i % 4]} opacity=".18" /></g>); })}
    {range(12).map((i) => <circle key={i} cx={20 + i * 34} cy={270} r="12" fill="#030a12" />)}<rect y="275" width="400" height="25" fill="#030a12" />
  </>),
  usta: (u) => (<>
    <defs><G id={u + 'b'} a="#2b3a2a" b="#0f160f" /></defs>
    <rect width="400" height="300" fill={`url(#${u}b)`} />
    <rect x="80" y="170" width="240" height="100" rx="10" fill="#d32f2f" /><rect x="80" y="170" width="240" height="22" rx="8" fill="#b71c1c" /><rect x="170" y="150" width="60" height="24" rx="6" fill="none" stroke="#9e9e9e" strokeWidth="8" />
    <g transform="rotate(35 200 110)"><rect x="190" y="30" width="20" height="150" rx="8" fill="#b0bec5" /><circle cx="200" cy="34" r="26" fill="#b0bec5" /><rect x="190" y="12" width="20" height="26" fill="#2b3a2a" /></g>
    <g transform="rotate(-35 200 110)"><rect x="194" y="70" width="12" height="90" fill="#cfd8dc" /><rect x="185" y="20" width="30" height="60" rx="10" fill="#fbc02d" /></g>
  </>),
  ofis: (u) => (<>
    <defs><G id={u + 'b'} a="#e8eef5" b="#b9c7d6" /></defs>
    <rect width="400" height="300" fill={`url(#${u}b)`} /><rect x="0" y="210" width="400" height="90" fill="#8d6e63" />
    <rect x="120" y="100" width="170" height="110" rx="8" fill="#263238" /><rect x="130" y="110" width="150" height="88" rx="4" fill="#4fc3f7" />
    {range(4).map((i) => <rect key={i} x="142" y={122 + i * 18} width={60 + (i * 23) % 70} height="8" rx="4" fill="#e1f5fe" />)}
    <path d="M100 210 h210 l12 10 h-234z" fill="#37474f" />
    <rect x="320" y="170" width="34" height="40" rx="6" fill="#ef6c00" />{range(5).map((i) => <ellipse key={i} cx={330 + (i % 3) * 8} cy={150 - i * 10} rx="12" ry="6" fill="#43a047" transform={`rotate(${i * 30 - 60} 337 ${150 - i * 10})`} />)}
    <rect x="50" y="185" width="44" height="25" rx="4" fill="#fff" /><rect x="94" y="190" width="10" height="12" rx="5" fill="none" stroke="#fff" strokeWidth="4" />
  </>),
  eczane: (u) => (<>
    <defs><R id={u + 'b'} a="#0f5132" b="#03140b" /></defs>
    <rect width="400" height="300" fill={`url(#${u}b)`} />
    <circle cx="200" cy="150" r="110" fill="#2ecc71" opacity=".12" />
    <path d="M170 60 h60 v60 h60 v60 h-60 v60 h-60 v-60 h-60 v-60 h60z" fill="#2ecc71" />
    <path d="M178 70 h44 v58 h58 v44 h-58 v58 h-44 v-58 h-58 v-44 h58z" fill="#7dffb2" opacity=".35" />
  </>),
  kan: (u) => (<>
    <defs><R id={u + 'b'} a="#4a0b12" b="#12030a" /></defs>
    <rect width="400" height="300" fill={`url(#${u}b)`} />
    <path d="M200 40 C200 40 120 140 120 185 a80 80 0 0 0 160 0 C280 140 200 40 200 40 Z" fill="#e53935" />
    <path d="M165 175 q-2 30 25 45" stroke="#ffcdd2" strokeWidth="10" fill="none" strokeLinecap="round" opacity=".7" />
    <path d="M20 250 H120 l15 -30 l20 55 l18 -45 l12 20 H380" stroke="#ff8a80" strokeWidth="5" fill="none" strokeLinejoin="round" />
  </>),
  otobus: (u) => (<>
    <defs><G id={u + 'b'} a="#7ec8e3" b="#d3f0fa" /></defs>
    <rect width="400" height="300" fill={`url(#${u}b)`} /><rect y="225" width="400" height="75" fill="#455a64" />{range(6).map((i) => <rect key={i} x={i * 75} y="260" width="40" height="5" fill="#eceff1" />)}
    <rect x="50" y="110" width="300" height="115" rx="18" fill="#1e88e5" /><rect x="50" y="190" width="300" height="20" fill="#1565c0" />
    {range(5).map((i) => <rect key={i} x={68 + i * 52} y="125" width="42" height="48" rx="6" fill="#bbdefb" />)}
    <rect x="320" y="125" width="20" height="80" rx="4" fill="#bbdefb" />
    {[110, 290].map((x) => <g key={x}><circle cx={x} cy="225" r="22" fill="#263238" /><circle cx={x} cy="225" r="9" fill="#b0bec5" /></g>)}
  </>),
  kedi: (u) => (<>
    <defs><G id={u + 'b'} a="#f6d365" b="#fda085" /></defs>
    <rect width="400" height="300" fill={`url(#${u}b)`} />
    <ellipse cx="200" cy="230" rx="90" ry="60" fill="#5d4037" /><circle cx="200" cy="140" r="66" fill="#6d4c41" />
    <path d="M145 105 L150 50 L190 85 Z M255 105 L250 50 L210 85 Z" fill="#6d4c41" />
    <ellipse cx="175" cy="135" rx="12" ry="16" fill="#c6ff00" /><ellipse cx="225" cy="135" rx="12" ry="16" fill="#c6ff00" /><ellipse cx="175" cy="137" rx="4" ry="12" fill="#111" /><ellipse cx="225" cy="137" rx="4" ry="12" fill="#111" />
    <path d="M192 160 h16 l-8 8z" fill="#f48fb1" /><path d="M150 168 h-40 M150 176 h-38 M250 168 h40 M250 176 h38" stroke="#fff" strokeWidth="2" />
    <path d="M290 250 q50 -20 30 -80" stroke="#5d4037" strokeWidth="18" fill="none" strokeLinecap="round" />
  </>),
  kopek: (u) => (<>
    <defs><G id={u + 'b'} a="#a1c4fd" b="#c2e9fb" /></defs>
    <rect width="400" height="300" fill={`url(#${u}b)`} />
    <ellipse cx="200" cy="245" rx="100" ry="55" fill="#d4a373" /><circle cx="200" cy="140" r="72" fill="#e0b080" />
    <ellipse cx="135" cy="140" rx="24" ry="52" fill="#8b5e34" transform="rotate(15 135 140)" /><ellipse cx="265" cy="140" rx="24" ry="52" fill="#8b5e34" transform="rotate(-15 265 140)" />
    <ellipse cx="200" cy="170" rx="36" ry="26" fill="#f3d5b5" /><ellipse cx="200" cy="158" rx="13" ry="9" fill="#222" />
    <circle cx="175" cy="122" r="8" fill="#222" /><circle cx="225" cy="122" r="8" fill="#222" /><path d="M200 168 v10 q-12 10 -20 0 M200 178 q12 10 20 0" stroke="#222" strokeWidth="3" fill="none" />
    <rect x="160" y="205" width="80" height="12" rx="6" fill="#e63946" /><circle cx="200" cy="225" r="9" fill="#ffd166" />
  </>),
  telefon: (u) => (<>
    <defs><G id={u + 'b'} a="#e0e7ff" b="#a5b4fc" /><G id={u + 's'} a="#6366f1" b="#ec4899" /></defs>
    <rect width="400" height="300" fill={`url(#${u}b)`} /><ellipse cx="200" cy="268" rx="90" ry="12" fill="#000" opacity=".15" />
    <rect x="140" y="30" width="120" height="236" rx="22" fill="#111827" /><rect x="148" y="40" width="104" height="216" rx="16" fill={`url(#${u}s)`} />
    <rect x="180" y="46" width="40" height="10" rx="5" fill="#111827" />
  </>),
  bisiklet: (u) => (<>
    <defs><G id={u + 'b'} a="#fef3c7" b="#fde68a" /></defs>
    <rect width="400" height="300" fill={`url(#${u}b)`} />
    {[110, 290].map((x) => <g key={x}><circle cx={x} cy="190" r="62" fill="none" stroke="#1f2937" strokeWidth="9" /><circle cx={x} cy="190" r="6" fill="#1f2937" /></g>)}
    <path d="M110 190 L175 110 H275 L290 190 M175 110 L200 190 L275 110 M200 190 H110 M165 92 h28 M268 100 l12 -22 h24" stroke="#0e7490" strokeWidth="10" fill="none" strokeLinejoin="round" strokeLinecap="round" />
  </>),
  koltuk: (u) => (<>
    <defs><G id={u + 'b'} a="#f5efe6" b="#e6dccf" /></defs>
    <rect width="400" height="300" fill={`url(#${u}b)`} /><rect y="240" width="400" height="60" fill="#c9b79c" />
    <rect x="70" y="100" width="260" height="90" rx="26" fill="#2f6f73" /><rect x="50" y="150" width="300" height="70" rx="22" fill="#357e83" />
    <rect x="40" y="140" width="50" height="90" rx="20" fill="#2a6366" /><rect x="310" y="140" width="50" height="90" rx="20" fill="#2a6366" />
    <rect x="80" y="225" width="10" height="20" fill="#5d4037" /><rect x="310" y="225" width="10" height="20" fill="#5d4037" />
    <rect x="120" y="120" width="60" height="40" rx="12" fill="#e9c46a" transform="rotate(-8 150 140)" />
  </>),
  haber: (u) => (<>
    <defs><G id={u + 'b'} a="#1f2937" b="#0b0f16" /></defs>
    <rect width="400" height="300" fill={`url(#${u}b)`} />
    <rect x="70" y="50" width="260" height="210" rx="6" fill="#f3f4f6" transform="rotate(-4 200 150)" />
    <g transform="rotate(-4 200 150)"><rect x="90" y="70" width="220" height="24" fill="#111827" />{range(3).map((i) => <rect key={i} x="90" y={110 + i * 14} width="100" height="7" fill="#9ca3af" />)}
      <rect x="200" y="106" width="110" height="70" fill="#60a5fa" />{range(5).map((i) => <rect key={i} x="90" y={190 + i * 13} width={220 - (i % 2) * 40} height="6" fill="#d1d5db" />)}</g>
  </>),
  okey: (u) => (<>
    <defs><R id={u + 'b'} a="#1b7f4b" b="#0b3a22" /></defs>
    <rect width="400" height="300" fill={`url(#${u}b)`} />
    {range(10).map((i) => { const n = [1, 7, 12, 3, 9, 5, 13, 2, 10, 6][i]; const c = ['#d32f2f', '#1565c0', '#212121', '#f9a825'][i % 4]; return (<g key={i} transform={`rotate(${(i % 3 - 1) * 6} ${60 + i * 32} 150)`}>
      <rect x={42 + i * 32} y="110" width="30" height="44" rx="4" fill="#f8f1e3" stroke="#cbbf9f" /><text x={57 + i * 32} y="142" textAnchor="middle" fontFamily="Arial" fontWeight="800" fontSize="20" fill={c}>{n}</text></g>); })}
    {[[80, 230], [320, 225]].map(([x, y], i) => <g key={i}><path d={`M${x - 14} ${y - 30} h28 l-5 46 h-18z`} fill="#c0392b" opacity=".85" /><ellipse cx={x} cy={y + 18} rx="22" ry="6" fill="#eee" /></g>)}
  </>),
  kafe: (u) => (<>
    <defs><G id={u + 'b'} a="#2d2420" b="#14100e" /></defs>
    <rect width="400" height="300" fill={`url(#${u}b)`} />
    {[90, 200, 310].map((x, i) => <g key={i}><path d={`M${x} 0 v60`} stroke="#555" strokeWidth="2" /><path d={`M${x - 26} 90 q26 -40 52 0z`} fill="#c58940" /><circle cx={x} cy="96" r="34" fill="#ffcb6b" opacity=".18" /><circle cx={x} cy="92" r="7" fill="#ffe8b0" /></g>)}
    <rect x="40" y="200" width="320" height="12" rx="6" fill="#8d6e4c" /><rect x="60" y="212" width="8" height="70" fill="#5d4a36" /><rect x="332" y="212" width="8" height="70" fill="#5d4a36" />
    {[130, 270].map((x, i) => <g key={i}><rect x={x - 18} y="170" width="36" height="30" rx="5" fill="#f5f5f5" /><path d={`M${x + 18} 178 q14 0 14 10 q0 10 -14 10`} stroke="#f5f5f5" strokeWidth="5" fill="none" /><path d={`M${x - 6} 160 q6 -10 0 -20 M${x + 6} 160 q6 -10 0 -20`} stroke="#fff" strokeWidth="3" fill="none" opacity=".4" /></g>)}
  </>),
  bahce: (u) => (<>
    <defs><G id={u + 'b'} a="#bde0a8" b="#6fae5f" /></defs>
    <rect width="400" height="300" fill={`url(#${u}b)`} /><rect y="200" width="400" height="100" fill="#4e8a3e" />
    {[50, 150, 270, 360].map((x, i) => <g key={i}><rect x={x - 6} y="110" width="12" height="100" fill="#6d4c41" /><circle cx={x} cy={100} r={46 - (i % 2) * 8} fill={i % 2 ? '#2e7d32' : '#388e3c'} /><circle cx={x - 20} cy={115} r="26" fill="#43a047" /></g>)}
    <rect x="150" y="220" width="100" height="8" rx="4" fill="#a1887f" />{[175, 225].map((x) => <g key={x}><path d={`M${x - 8} 192 h16 l-3 28 h-10z`} fill="#c0392b" opacity=".9" /></g>)}
  </>),
  kasap: (u) => SCENES.dukkan(u, ['#b71c1c', '#ffebee']),
  terzi: (u) => (<>
    <defs><G id={u + 'b'} a="#3b2f4a" b="#16111d" /></defs>
    <rect width="400" height="300" fill={`url(#${u}b)`} />
    <path d="M200 50 q-50 0 -60 60 l-10 110 h140 l-10 -110 q-10 -60 -60 -60z" fill="#e0d7c6" /><rect x="190" y="230" width="20" height="40" fill="#5d4037" /><rect x="160" y="268" width="80" height="10" rx="5" fill="#5d4037" />
    <path d="M140 110 Q200 150 260 110" stroke="#f9a825" strokeWidth="6" fill="none" strokeDasharray="10 6" />
    <circle cx="320" cy="90" r="22" fill="#e53935" />{range(6).map((i) => <path key={i} d={`M${312 + i * 3} 75 l${-6 + i * 3} -22`} stroke="#ccc" strokeWidth="2" />)}
  </>),
  giyim: (u) => (<>
    <defs><G id={u + 'b'} a="#f2e9e4" b="#c9ada7" /></defs>
    <rect width="400" height="300" fill={`url(#${u}b)`} /><rect x="30" y="50" width="340" height="8" rx="4" fill="#4a4e69" />
    {range(6).map((i) => { const x = 60 + i * 56; const c = ['#22223b', '#9a8c98', '#e76f51', '#2a9d8f', '#f4a261', '#264653'][i]; return (<g key={i}><path d={`M${x} 58 v12`} stroke="#4a4e69" strokeWidth="3" /><path d={`M${x - 24} 78 l24 -8 l24 8 l6 30 h-10 v110 h-40 v-110 h-10z`} fill={c} /></g>); })}
  </>),
  taki: (u) => (<>
    <defs><R id={u + 'b'} a="#3a2c4a" b="#0e0a14" /><G id={u + 'g'} a="#ffe29a" b="#c8963e" /></defs>
    <rect width="400" height="300" fill={`url(#${u}b)`} />
    <circle cx="160" cy="160" r="60" fill="none" stroke={`url(#${u}g)`} strokeWidth="16" /><path d="M160 92 l18 -24 h-36z" fill="#b9f2ff" />
    <path d="M230 80 Q300 200 340 80" stroke={`url(#${u}g)`} strokeWidth="4" fill="none" /><circle cx="285" cy="160" r="14" fill="#e63973" />
    {range(8).map((i) => <circle key={i} cx={40 + i * 48} cy={260 - (i % 2) * 14} r="2.5" fill="#fff" opacity=".7" />)}
  </>)
};

export const ART_KINDS = Object.keys(SCENES);

export function Art({ kind = 'dukkan', className, style, label }) {
  const u = 'a' + useId().replace(/[^a-z0-9]/gi, '');
  const f = SCENES[kind] || SCENES.dukkan;
  return (
    <svg className={className} style={style} viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" role="img" aria-label={label || ''}>
      {f(u)}
      {/* gerçekçilik katmanı: anahtar ışık, ortam gölgesi (kenar kararması), ince doku taneciği */}
      <defs>
        <radialGradient id={u + 'L'} cx="28%" cy="18%" r="85%"><stop offset="0" stopColor="#fff4e0" stopOpacity=".28" /><stop offset=".55" stopColor="#fff4e0" stopOpacity="0" /></radialGradient>
        <radialGradient id={u + 'V'} cx="50%" cy="45%" r="75%"><stop offset=".55" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".5" /></radialGradient>
        <linearGradient id={u + 'Z'} x1="0" y1="0" x2="0" y2="1"><stop offset=".6" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".28" /></linearGradient>
        <filter id={u + 'N'} x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3" /><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 .09 0" /></filter>
      </defs>
      <rect width="400" height="300" fill={`url(#${u}L)`} style={{ mixBlendMode: 'soft-light' }} />
      <rect width="400" height="300" fill={`url(#${u}Z)`} />
      <rect width="400" height="300" fill={`url(#${u}V)`} />
      <rect width="400" height="300" filter={`url(#${u}N)`} style={{ mixBlendMode: 'overlay' }} />
    </svg>
  );
}

// Fotoğraf ya da çizim: src varsa gerçek fotoğraf gösterilir
export function Pic({ src, art, className, style, alt }) {
  if (src) return <img className={className} style={{ objectFit: 'cover', ...style }} src={src} alt={alt || ''} />;
  return <Art kind={art} className={className} style={style} label={alt} />;
}
