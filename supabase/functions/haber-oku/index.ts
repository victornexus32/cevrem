import { createClient } from 'jsr:@supabase/supabase-js@2';

// Her 30 dakikada bir zamanlayıcıdan çağrılır. Yönetimin eklediği RSS kaynaklarını okur ve
// her haberden yalnızca başlık, kısa özet ve bağlantıyı kaydeder (haberin tamamı ve fotoğrafı kopyalanmaz).
const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });

const ent: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const coz = (s: string) => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, k) => k[0] === '#' ? String.fromCodePoint(k[1].toLowerCase() === 'x' ? parseInt(k.slice(2), 16) : +k.slice(1)) : (ent[k.toLowerCase()] ?? m));
const duz = (s: string) => coz(coz(s)).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
const etiket = (x: string, t: string) => { const m = x.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`, 'i')); return m ? m[1] : ''; };
const kisalt = (s: string, n: number) => (s.length > n ? s.slice(0, n).replace(/\s+\S*$/, '') + '…' : s);

function ayikla(xml: string) {
  const ogeler = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) || xml.match(/<entry[\s>][\s\S]*?<\/entry>/gi) || [];
  return ogeler.slice(0, 15).map((x) => {
    let link = duz(etiket(x, 'link'));
    if (!link) { const m = x.match(/<link[^>]*href="([^"]+)"/i); link = m ? coz(m[1]) : ''; }
    const tarih = duz(etiket(x, 'pubDate') || etiket(x, 'published') || etiket(x, 'updated') || etiket(x, 'dc:date'));
    const t = tarih ? new Date(tarih) : new Date();
    return { baslik: kisalt(duz(etiket(x, 'title')), 160), ozet: kisalt(duz(etiket(x, 'description') || etiket(x, 'summary')), 220), link, yayin: isNaN(+t) || +t > Date.now() + 3600e3 ? new Date().toISOString() : t.toISOString() };
  }).filter((h) => h.baslik && /^https?:\/\//.test(h.link));
}

Deno.serve(async (req) => {
  const { data: ayar } = await admin.from('private_settings').select('v').eq('k', 'cron_secret').maybeSingle();
  if (!ayar?.v || req.headers.get('x-cron') !== ayar.v) return new Response('yetkisiz', { status: 401 });
  const { data: kaynaklar } = await admin.from('haber_kaynaklari').select('*').eq('aktif', true);
  let toplam = 0;
  for (let i = 0; i < (kaynaklar || []).length; i += 6) {
    await Promise.all(kaynaklar!.slice(i, i + 6).map(async (k) => {
      try {
        const r = await fetch(k.rss_url, { headers: { 'user-agent': 'CevremHaber/1.0 (+RSS okuyucu)' }, signal: AbortSignal.timeout(12000) });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        const haberler = ayikla((await r.text()).slice(0, 2_000_000)).map((h) => ({ ...h, il: k.il, kaynak_id: k.id, kaynak: k.ad }));
        if (haberler.length) { const { error } = await admin.from('haberler').upsert(haberler, { onConflict: 'link', ignoreDuplicates: true }); if (error) throw error; }
        toplam += haberler.length;
        await admin.from('haber_kaynaklari').update({ son_okuma: new Date().toISOString(), son_hata: haberler.length ? null : 'Akışta haber bulunamadı' }).eq('id', k.id);
      } catch (e) {
        await admin.from('haber_kaynaklari').update({ son_okuma: new Date().toISOString(), son_hata: String((e as Error).message || e).slice(0, 200) }).eq('id', k.id);
      }
    }));
  }
  await admin.from('haberler').delete().lt('yayin', new Date(Date.now() - 14 * 864e5).toISOString());
  return new Response(JSON.stringify({ kaynak: kaynaklar?.length || 0, haber: toplam }), { headers: { 'content-type': 'application/json' } });
});
