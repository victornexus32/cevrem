import { createClient } from 'jsr:@supabase/supabase-js@2';

// Her 30 dakikada bir zamanlayıcıdan çağrılır. Yönetimin eklediği RSS kaynaklarını okur ve
// her haberden yalnızca başlık, kısa özet ve bağlantıyı kaydeder (haberin tamamı ve fotoğrafı kopyalanmaz).
const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });

const ent: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const coz = (s: string) => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, k) => k[0] === '#' ? String.fromCodePoint(k[1].toLowerCase() === 'x' ? parseInt(k.slice(2), 16) : +k.slice(1)) : (ent[k.toLowerCase()] ?? m));
const duz = (s: string) => coz(coz(s)).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
const etiket = (x: string, t: string) => { const m = x.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`, 'i')); return m ? m[1] : ''; };
const IL_AD: Record<string, string> = {"10": "Balıkesir", "11": "Bilecik", "12": "Bingöl", "13": "Bitlis", "14": "Bolu", "15": "Burdur", "16": "Bursa", "17": "Çanakkale", "18": "Çankırı", "19": "Çorum", "20": "Denizli", "21": "Diyarbakır", "22": "Edirne", "23": "Elazığ", "24": "Erzincan", "25": "Erzurum", "26": "Eskişehir", "27": "Gaziantep", "28": "Giresun", "29": "Gümüşhane", "30": "Hakkari", "31": "Hatay", "32": "Isparta", "33": "Mersin", "34": "İstanbul", "35": "İzmir", "36": "Kars", "37": "Kastamonu", "38": "Kayseri", "39": "Kırklareli", "40": "Kırşehir", "41": "Kocaeli", "42": "Konya", "43": "Kütahya", "44": "Malatya", "45": "Manisa", "46": "Kahramanmaraş", "47": "Mardin", "48": "Muğla", "49": "Muş", "50": "Nevşehir", "51": "Niğde", "52": "Ordu", "53": "Rize", "54": "Sakarya", "55": "Samsun", "56": "Siirt", "57": "Sinop", "58": "Sivas", "59": "Tekirdağ", "60": "Tokat", "61": "Trabzon", "62": "Tunceli", "63": "Şanlıurfa", "64": "Uşak", "65": "Van", "66": "Yozgat", "67": "Zonguldak", "68": "Aksaray", "69": "Bayburt", "70": "Karaman", "71": "Kırıkkale", "72": "Batman", "73": "Şırnak", "74": "Bartın", "75": "Ardahan", "76": "Iğdır", "77": "Yalova", "78": "Karabük", "79": "Kilis", "80": "Osmaniye", "81": "Düzce", "01": "Adana", "02": "Adıyaman", "03": "Afyonkarahisar", "04": "Ağrı", "05": "Amasya", "06": "Ankara", "07": "Antalya", "08": "Artvin", "09": "Aydın"};
const EK: Record<string, string[]> = { '03': ['Afyon'], '46': ['Maraş'], '63': ['Urfa'], '33': ['İçel'] };
const kucuk = (x: string) => x.toLocaleLowerCase('tr-TR');
// Haber yalnızca o ilden söz ediyorsa alınır (ulusal haberler il ekranına düşmesin)
const ilHaberi = (il: string, metin: string, slug: string) => { const m = kucuk(metin); return [IL_AD[il], ...(EK[il] || [])].some((a) => m.includes(kucuk(a))) || m.includes('#' + slug); };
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
        const slug = (k.rss_url.match(/(?:\.com\/|rss\/)([a-z]+)(?:\/rss|\.xml)/) || [])[1] || '';
        const haberler = ayikla((await r.text()).slice(0, 2_000_000))
          .filter((h) => ilHaberi(k.il, h.baslik + ' ' + h.ozet, slug))
          .map((h) => ({ ...h, baslik: h.baslik.replace(/(\s#[\wçğıöşü]+)+\s*$/i, ''), ozet: h.ozet.replace(/(\s#[\wçğıöşü]+)+\s*$/i, ''), il: k.il, kaynak_id: k.id, kaynak: k.ad }));
        if (haberler.length) { const { error } = await admin.from('haberler').upsert(haberler, { onConflict: 'link', ignoreDuplicates: true }); if (error) throw error; }
        toplam += haberler.length;
        await admin.from('haber_kaynaklari').update({ son_okuma: new Date().toISOString(), son_hata: null }).eq('id', k.id);
      } catch (e) {
        await admin.from('haber_kaynaklari').update({ son_okuma: new Date().toISOString(), son_hata: String((e as Error).message || e).slice(0, 200) }).eq('id', k.id);
      }
    }));
  }
  await admin.from('haberler').delete().lt('yayin', new Date(Date.now() - 14 * 864e5).toISOString());
  return new Response(JSON.stringify({ kaynak: kaynaklar?.length || 0, haber: toplam }), { headers: { 'content-type': 'application/json' } });
});
