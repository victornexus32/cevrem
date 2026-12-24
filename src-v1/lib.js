import { sb } from './supabase.js';

export const money = (n) => '₺' + Number(n || 0).toLocaleString('tr-TR', { maximumFractionDigits: 2 });

export const ini = (name = '') =>
  name.trim().split(/\s+/).slice(0, 2).map((w) => w[0] || '').join('').toLocaleUpperCase('tr') || '?';

export const kmText = (km) => (km == null ? '' : km < 1 ? Math.round(km * 1000) + ' m' : km.toLocaleString('tr-TR', { maximumFractionDigits: 1 }) + ' km');

export function timeAgo(iso) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return 'şimdi';
  if (s < 3600) return Math.floor(s / 60) + ' dk önce';
  if (s < 86400) return Math.floor(s / 3600) + ' sa önce';
  if (s < 172800) return 'dün';
  return Math.floor(s / 86400) + ' gün önce';
}

export function kmBetween(a, b) {
  const R = 6371, toR = (x) => (x * Math.PI) / 180;
  const dLat = toR(b.lat - a.lat), dLng = toR(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toR(a.lat)) * Math.cos(toR(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// demo businesses are stored as offsets around the viewer
export const bizPos = (b, loc) => (b.is_demo ? { lat: loc.lat + b.lat, lng: loc.lng + b.lng } : { lat: b.lat, lng: b.lng });

export function errText(e) {
  const m = (e && (e.message || e.error_description || e.msg)) || String(e || 'Bir hata oluştu');
  if (m.includes('KAYIT:')) return m.split('KAYIT:')[1].trim();
  if (m.includes('MODERASYON:')) return m.split('MODERASYON:')[1].trim();
  if (m.includes('YORUM_KAPALI:')) return m.split('YORUM_KAPALI:')[1].trim();
  if (m.includes('ENGELLI:')) return m.split('ENGELLI:')[1].trim();
  if (m.includes('Invalid login credentials')) return 'E-posta veya şifre hatalı.';
  if (m.includes('Email not confirmed')) return 'E-postanı henüz onaylamadın. Gelen kutundaki onay linkine dokun.';
  if (m.includes('User already registered')) return 'Bu e-posta ile zaten bir hesap var. Giriş yap.';
  if (m.includes('Password should')) return 'Şifre daha güçlü olmalı: en az 8 karakter, harf ve rakam.';
  if (m.includes('should be different')) return 'Yeni şifre eskisinden farklı olmalı.';
  if (m.includes('Database error saving')) return 'Kayıt tamamlanamadı. Bilgileri kontrol edip tekrar dene.';
  if (m.includes('businesses_name_unique')) return 'Bu isimde bir işletme zaten kayıtlı. Şube ya da semt adı ekle.';
  if (m.includes('row-level security')) return 'Bu işlem için hesabın uygun değil. Çıkıp tekrar giriş yap.';
  if (/violates check constraint/.test(m)) return 'Bilgilerden biri eksik ya da hatalı, kontrol et.';
  if (/Failed to fetch|NetworkError|Load failed/i.test(m)) return 'İnternet bağlantısı yok. Bağlanıp tekrar dene.';
  if (/rate limit|For security purposes/.test(m)) return 'Çok fazla deneme yapıldı, birkaç dakika sonra tekrar dene.';
  return m;
}

// Resize a photo on the phone before upload (saves storage and data).
export async function uploadPhoto(file, userId, max = 1280) {
  const img = await new Promise((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = rej;
    i.src = URL.createObjectURL(file);
  });
  const scale = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * scale);
  c.height = Math.round(img.height * scale);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  const blob = await new Promise((res) => c.toBlob(res, 'image/jpeg', 0.82));
  const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
  const { error } = await sb.storage.from('media').upload(path, blob, { contentType: 'image/jpeg' });
  if (error) throw error;
  return sb.storage.from('media').getPublicUrl(path).data.publicUrl;
}

export async function removePhoto(url) {
  const path = url?.split('/object/public/media/')[1];
  if (path) await sb.storage.from('media').remove([path]);
}

// Yiyecek satanlarda cayma istisnası metni gösterilir
export const FOOD = ['Gıda', 'Kafe', 'Market'];
export const CATEGORIES = ['Gıda', 'Kafe', 'Market', 'Giyim', 'Takı', 'Eczane', 'Kuaför', 'Hizmet', 'Diğer'];
export const ACCENTS = [
  { id: '#F5B83D', name: 'Altın' },
  { id: '#FB923C', name: 'Turuncu' },
  { id: '#4ADE80', name: 'Yeşil' },
  { id: '#93C5FD', name: 'Mavi' }
];
