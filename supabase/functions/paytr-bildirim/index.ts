import { createClient } from 'jsr:@supabase/supabase-js@2';

// PayTR ödeme sonucu bildirimi (Bildirim URL'si). İmza doğrulanınca sipariş "ödendi" olur.
// PayTR yanıt olarak düz "OK" bekler; aynı bildirim birden çok kez gelebilir.
const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
const ok = () => new Response('OK', { headers: { 'content-type': 'text/plain' } });

async function hmac(anahtar: string, veri: string) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(anahtar), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const s = new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(veri)));
  return btoa(String.fromCharCode(...s));
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('yok', { status: 405 });
  const f = new URLSearchParams(await req.text());
  const oid = f.get('merchant_oid') || '', durum = f.get('status') || '', toplam = f.get('total_amount') || '', imza = f.get('hash') || '';
  const { data: ayar } = await admin.from('private_settings').select('k,v').like('k', 'paytr_%');
  const a = Object.fromEntries((ayar || []).map((x) => [x.k, x.v]));
  if (!a.paytr_merchant_key || !a.paytr_merchant_salt) return new Response('ayar yok', { status: 500 });
  if (await hmac(a.paytr_merchant_key, oid + a.paytr_merchant_salt + durum + toplam) !== imza) return new Response('imza hatalı', { status: 400 });
  const m = oid.match(/^([RO])([0-9a-f]{32})$/);
  if (!m) return ok();
  const id = m[2].replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5');
  const tablo = m[1] === 'O' ? 'one_cikarmalar' : 'reklamlar';
  if (durum === 'success') {
    await admin.from(tablo).update({ durum: 'odendi', odendi_at: new Date().toISOString(), odeme_ref: oid }).eq('id', id).in('durum', ['tutuldu', 'iptal']);
  }
  return ok();
});
