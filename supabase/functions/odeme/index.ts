import { createClient } from 'jsr:@supabase/supabase-js@2';

// Reklam ya da öne çıkarma siparişi için PayTR güvenli ödeme sayfası (iFrame API) hazırlar.
// Kart bilgisi hiçbir zaman Çevrem'e gelmez; ödeme sonucu PayTR'den paytr-bildirim işlevine gelir.
const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
const SITE = 'https://victornexus32.github.io/cevrem/';
const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, x-client-info, apikey, content-type', 'access-control-allow-methods': 'POST, OPTIONS' };
const cevap = (x: unknown, s = 200) => new Response(JSON.stringify(x), { status: s, headers: { ...cors, 'content-type': 'application/json' } });

async function hmac(anahtar: string, veri: string) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(anahtar), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const s = new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(veri)));
  return btoa(String.fromCharCode(...s));
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const jwt = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  const { data: u } = await admin.auth.getUser(jwt);
  const user = u?.user; if (!user) return cevap({ hata: 'Önce giriş yap.' }, 401);
  const g = await req.json().catch(() => ({}));
  const tablo = g.tablo === 'one' ? 'one_cikarmalar' : g.tablo === 'reklam' ? 'reklamlar' : null;
  if (!tablo || !/^[0-9a-f-]{36}$/.test(String(g.id || ''))) return cevap({ hata: 'Geçersiz sipariş.' }, 400);

  const { data: ayar } = await admin.from('private_settings').select('k,v').like('k', 'paytr_%');
  const a = Object.fromEntries((ayar || []).map((x) => [x.k, x.v]));
  if (!a.paytr_merchant_id || !a.paytr_merchant_key || !a.paytr_merchant_salt) return cevap({ hata: 'Kartla ödeme henüz açılmadı.' }, 400);

  const { data: sip } = await admin.from(tablo).select('id,business_id,tutar,durum,tutma_bitis').eq('id', g.id).maybeSingle();
  if (!sip) return cevap({ hata: 'Sipariş bulunamadı.' }, 404);
  const { data: b } = await admin.from('businesses').select('id,owner_id,name,phone,address,il').eq('id', sip.business_id).maybeSingle();
  if (!b || b.owner_id !== user.id) return cevap({ hata: 'Bu sipariş senin değil.' }, 403);
  if (sip.durum !== 'tutuldu' || new Date(sip.tutma_bitis).getTime() < Date.now()) return cevap({ hata: sip.durum === 'odendi' ? 'Bu sipariş zaten ödendi.' : 'Bu siparişin süresi doldu, takvimden yeniden seç.' }, 400);

  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || '127.0.0.1';
  const oid = (g.tablo === 'one' ? 'O' : 'R') + sip.id.replace(/-/g, '');
  const tutar = Math.round(Number(sip.tutar) * 100);
  const urun = g.tablo === 'one' ? 'Cevrem one cikarma' : 'Cevrem reklam panosu';
  const sepet = btoa(unescape(encodeURIComponent(JSON.stringify([[urun, Number(sip.tutar).toFixed(2), 1]]))));
  const test = a.paytr_test === '0' ? '0' : '1';
  const taksitYok = '1', enFazlaTaksit = '0', para = 'TL';
  const email = user.email || 'odeme@cevrem.app';
  const token = await hmac(a.paytr_merchant_key, a.paytr_merchant_id + ip + oid + email + tutar + sepet + taksitYok + enFazlaTaksit + para + test + a.paytr_merchant_salt);
  const form = new URLSearchParams({
    merchant_id: a.paytr_merchant_id, user_ip: ip, merchant_oid: oid, email, payment_amount: String(tutar), paytr_token: token,
    user_basket: sepet, debug_on: '0', no_installment: taksitYok, max_installment: enFazlaTaksit,
    user_name: (b.name || 'Çevrem işletmesi').slice(0, 60), user_address: (b.address || 'Türkiye').slice(0, 400), user_phone: (b.phone || '0000000000').replace(/[^\d+]/g, '').slice(0, 20) || '0000000000',
    merchant_ok_url: SITE + 'odeme.html?durum=tamam', merchant_fail_url: SITE + 'odeme.html?durum=hata', timeout_limit: '30', currency: para, test_mode: test, lang: 'tr'
  });
  try {
    const r = await fetch('https://www.paytr.com/odeme/api/get-token', { method: 'POST', body: form, signal: AbortSignal.timeout(20000) });
    const j = await r.json();
    if (j.status !== 'success') return cevap({ hata: 'Ödeme sayfası açılamadı: ' + String(j.reason || 'bilinmeyen hata').slice(0, 160) }, 502);
    return cevap({ url: 'https://www.paytr.com/odeme/guvenli/' + j.token });
  } catch (e) {
    return cevap({ hata: 'Ödeme sistemine ulaşılamadı, biraz sonra yeniden dene.' }, 502);
  }
});
