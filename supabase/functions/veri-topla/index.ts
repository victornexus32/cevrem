import { createClient } from 'jsr:@supabase/supabase-js@2';

// 81 ilin "sistem hizmetleri" verisini açık kaynaklardan otomatik toplar:
//  - eczane: tüm eczaneler (OpenStreetMap, ODbL)
//  - gezi: gezilecek yerler (OpenStreetMap) + kısa tanıtım (Türkçe Vikipedi özeti, CC BY-SA, kaynak bağlantılı)
//  - hat: şehir içi ulaşım hatları türlerine göre (otobüs, dolmuş, tramvay, metro, banliyö, vapur, teleferik), durak adları, varsa sefer aralığı (OpenStreetMap)
// Zamanlayıcı 'sira' ile çağırır: her çağrıda en eski birkaç işi yapar, her iş haftada bir yenilenir.
const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
const UA = 'CevremVeri/1.0 (+https://victornexus32.github.io/cevrem/)';
const ILLER = Array.from({ length: 81 }, (_, i) => String(i + 1).padStart(2, '0'));
const TURLER = ['eczane', 'gezi', 'hat'];

async function overpass(q: string) {
  for (const url of ['https://maps.mail.ru/osm/tools/overpass/api/interpreter', 'https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter']) {
    try {
      const r = await fetch(url, { method: 'POST', headers: { 'user-agent': UA, accept: 'application/json', 'content-type': 'application/x-www-form-urlencoded' }, body: 'data=' + encodeURIComponent(q), signal: AbortSignal.timeout(110000) });
      if (r.ok) return (await r.json()).elements as any[];
    } catch { /* sıradaki sunucu */ }
  }
  throw new Error('Overpass yanıt vermedi');
}
const alan = (il: string) => `[out:json][timeout:100];area["ISO3166-2"="TR-${il}"]["admin_level"="4"]->.a;`;
const merkez = (e: any) => (e.type === 'node' ? { lat: e.lat, lng: e.lon } : e.center ? { lat: e.center.lat, lng: e.center.lon } : { lat: null, lng: null });
const adres = (t: any) => [t['addr:street'] && `${t['addr:street']}${t['addr:housenumber'] ? ' No: ' + t['addr:housenumber'] : ''}`, t['addr:neighbourhood'] || t['addr:suburb'], t['addr:district']].filter(Boolean).join(', ') || null;

async function eczane(il: string, bas: string) {
  const el = await overpass(alan(il) + 'nwr["amenity"="pharmacy"](area.a);out center tags;');
  const satir = el.map((e) => ({ il, osm: `${e.type}/${e.id}`, ad: e.tags?.name || 'Eczane', ilce: e.tags?.['addr:district'] || null, adres: adres(e.tags || {}), telefon: e.tags?.phone || e.tags?.['contact:phone'] || null, ...merkez(e), guncel: bas }));
  for (let i = 0; i < satir.length; i += 500) { const { error } = await admin.from('eczaneler').upsert(satir.slice(i, i + 500), { onConflict: 'osm' }); if (error) throw error; }
  await admin.from('eczaneler').delete().eq('il', il).lt('guncel', bas);
  return satir.length;
}

const TUR_AD: Record<string, string> = { museum: 'Müze', viewpoint: 'Seyir noktası', gallery: 'Galeri', zoo: 'Hayvanat bahçesi', theme_park: 'Tema parkı', castle: 'Kale', ruins: 'Ören yeri', archaeological_site: 'Antik kent', monument: 'Anıt', memorial: 'Anıt', fort: 'Kale', tomb: 'Türbe', city_gate: 'Tarihi kapı', aqueduct: 'Su kemeri', bridge: 'Tarihi köprü', waterfall: 'Şelale', cave_entrance: 'Mağara', beach: 'Plaj', water: 'Göl', attraction: 'Gezilecek yer' };
async function gezi(il: string) {
  const el = await overpass(alan(il) + `(nwr["tourism"~"^(attraction|museum|viewpoint|gallery|zoo|theme_park)$"]["name"](area.a);
nwr["historic"~"^(castle|monument|ruins|archaeological_site|memorial|fort|tomb|city_gate|aqueduct|bridge)$"]["name"](area.a);
nwr["natural"~"^(waterfall|cave_entrance|beach)$"]["name"](area.a);
nwr["natural"="water"]["wikipedia"](area.a););out center tags;`);
  const gor = new Map<string, any>();
  for (const e of el) {
    const t = e.tags || {}; const ad = (t['name:tr'] || t.name || '').trim(); if (!ad || gor.has(ad.toLowerCase())) continue;
    // adı tek başına bir şey anlatmayan, kaynağı olmayan kayıtları atla (ör. "Walls", "Well", "Theater")
    if (!t.wikidata && !t.wikipedia && (ad.split(/\s+/).length < 2 || !/[çğıöşüÇĞİÖŞÜ]|anıt|kale|cami|müze|han|türbe|köprü|şelale|mağara|göl|kilise|hamam|çeşme|kent|höyük|kemer|ev|konak|park|tepe|kanyon|yayla/i.test(ad))) continue;
    const tur = t.tourism === 'attraction' ? (t.historic || t.natural || 'attraction') : (t.tourism || t.historic || t.natural);
    const puan = (t.wikipedia ? 4 : 0) + (t.wikidata ? 2 : 0) + (t.tourism === 'museum' ? 1 : 0) + (t.historic ? 1 : 0) + (t.wikipedia?.startsWith('tr:') ? 2 : 0);
    gor.set(ad.toLowerCase(), { e, t, ad, tur, puan });
  }
  const sec = [...gor.values()].sort((a, b) => b.puan - a.puan).slice(0, 30);
  const satir: any[] = [];
  for (const [i, x] of sec.entries()) {
    let aciklama: string | null = null, kaynak_url: string | null = null, kaynak = 'OpenStreetMap';
    if (x.t.wikipedia?.startsWith('tr:')) {
      const baslik = x.t.wikipedia.slice(3);
      try {
        const r = await fetch('https://tr.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(baslik.replace(/ /g, '_')), { headers: { 'user-agent': UA }, signal: AbortSignal.timeout(10000) });
        if (r.ok) { const j = await r.json(); if (j.type !== 'disambiguation' && j.extract) { aciklama = j.extract.length > 320 ? j.extract.slice(0, 320).replace(/\s+\S*$/, '') + '…' : j.extract; kaynak_url = j.content_urls?.mobile?.page || j.content_urls?.desktop?.page || null; kaynak = 'Vikipedi'; } }
      } catch { /* özetsiz devam */ }
    }
    if (!kaynak_url) kaynak_url = `https://www.openstreetmap.org/${x.e.type}/${x.e.id}`;
    satir.push({ il, osm: `${x.e.type}/${x.e.id}`, ad: x.ad, tur: TUR_AD[x.tur] || 'Gezilecek yer', aciklama, kaynak_url, kaynak, sira: i, ...merkez(x.e) });
  }
  if (satir.length) { const { error } = await admin.from('gezi').upsert(satir, { onConflict: 'osm' }); if (error) throw error; }
  const ids = satir.map((s) => s.osm);
  await admin.from('gezi').delete().eq('il', il).not('osm', 'is', null).not('osm', 'in', `(${ids.map((x) => `"${x}"`).join(',') || '""'})`);
  return satir.length;
}

// OSM hat türü -> uygulamadaki ulaşım türü (yalnızca o ilde gerçekten olan türler görünür)
const HAT_TUR: Record<string, string> = { bus: 'otobus', trolleybus: 'troleybus', minibus: 'dolmus', share_taxi: 'dolmus', tram: 'tramvay', light_rail: 'metro', subway: 'metro', monorail: 'metro', train: 'banliyo', ferry: 'vapur', funicular: 'teleferik' };
const BANLIYO = /izban|marmaray|başkentray|baskentray|gaziray|banliyö|banliyo|egeray|commuter|suburban/i;
function aralik(t: any) {
  const v = String(t.interval || '').trim(); if (!v) return null;
  const m = v.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/); const dk = m ? +m[1] * 60 + +m[2] : /^\d+$/.test(v) ? +v : null;
  return dk ? (dk >= 60 && dk % 60 === 0 ? `${dk / 60} saatte bir` : `${dk} dakikada bir`) : null;
}
async function hat(il: string, bas: string) {
  // tek sorgu: hatlar + yalnızca hatların durak düğümlerinin adları
  const el = await overpass(alan(il) + `rel["route"~"^(bus|trolleybus|minibus|share_taxi|tram|light_rail|subway|monorail|train|ferry|funicular)$"](area.a)->.r;
.r out body;(node(r.r:"stop");node(r.r:"platform");node(r.r:"stop_entry_only");node(r.r:"stop_exit_only");node(r.r:"platform_entry_only");node(r.r:"platform_exit_only"););out tags;
way["aerialway"~"^(cable_car|gondola|mixed_lift)$"]["name"](area.a);out tags;`);
  const ad = new Map<number, string>(); el.filter((e: any) => e.type === 'node' && e.tags?.name).forEach((n: any) => ad.set(n.id, n.tags.name));
  const gor = new Set<string>(); const satir: any[] = [];
  for (const r of el.filter((e: any) => e.type === 'relation')) {
    const t = r.tags || {}; let tur = HAT_TUR[t.route]; if (!tur) continue;
    if (t.route === 'train' && !(t.service === 'commuter' || t.service === 'suburban' || BANLIYO.test(`${t.network || ''} ${t.name || ''} ${t.operator || ''}`))) continue; // şehirlerarası trenler değil
    const no = (t.ref || '').trim();
    const yon = t.from && t.to ? `${t.from} - ${t.to}` : (t.name || '').replace(/^.*?:\s*/, '').replace(/\s*(=>|->|→)\s*/g, ' - ');
    if (!no && !yon) continue;
    const anahtar = tur + '|' + no + '|' + [t.from || '', t.to || ''].sort().join('|') + (no || t.from ? '' : '|' + yon); if (gor.has(anahtar)) continue; gor.add(anahtar);
    const duraklar: string[] = [];
    for (const m of r.members || []) if (m.type === 'node' && /stop|platform/.test(m.role || '') && ad.get(m.ref) && duraklar[duraklar.length - 1] !== ad.get(m.ref)) duraklar.push(ad.get(m.ref)!);
    satir.push({ il, osm: `relation/${r.id}`, tur, no, ad: yon || `Hat ${no}`, duraklar, sefer_araligi: aralik(t), calisma: t.opening_hours || null, isletmeci: t.operator || t.network || null, kaynak_url: `https://www.openstreetmap.org/relation/${r.id}`, kaynak: 'OpenStreetMap' });
  }
  for (const w of el.filter((e: any) => e.type === 'way')) {
    const t = w.tags || {}; const k = 'teleferik|' + t.name; if (gor.has(k)) continue; gor.add(k);
    satir.push({ il, osm: `way/${w.id}`, tur: 'teleferik', no: '', ad: t.name, duraklar: [], sefer_araligi: null, calisma: t.opening_hours || null, isletmeci: t.operator || null, kaynak_url: `https://www.openstreetmap.org/way/${w.id}`, kaynak: 'OpenStreetMap' });
  }
  // resmî sefer verisi (GTFS) olan iller ayrıca 'sefer' işiyle güncellenir; onların satırlarını silme
  for (let i = 0; i < satir.length; i += 500) { const { error } = await admin.from('hatlar').upsert(satir.slice(i, i + 500), { onConflict: 'osm' }); if (error) throw error; }
  const ids = satir.map((s) => s.osm);
  await admin.from('hatlar').delete().eq('il', il).like('osm', 'relation/%').not('osm', 'in', `(${ids.map((x) => `"${x}"`).join(',') || '""'})`);
  await admin.from('hatlar').delete().eq('il', il).like('osm', 'way/%').not('osm', 'in', `(${ids.map((x) => `"${x}"`).join(',') || '""'})`);
  return satir.length;
}

// Haftalık GitHub işi (ulasim/topla.py) 81 il için hatları ve belediyelerin resmî tarifelerini derler;
// burada yalnızca o hazır dosya içe aktarılır. Dosya yoksa doğrudan OpenStreetMap'ten toplanır.
const ULASIM_VERI = 'https://raw.githubusercontent.com/victornexus32/cevrem/ulasim-veri/';
async function ulasim(il: string, bas: string) {
  const r = await fetch(ULASIM_VERI + il + '.json', { headers: { 'user-agent': UA }, signal: AbortSignal.timeout(60000) }).catch(() => null);
  if (!r || !r.ok) return await hat(il, bas);
  const j = await r.json();
  const satir = (j.satir || []).filter((x: any) => x && x.osm && x.ad).map((x: any) => ({ il, osm: String(x.osm).slice(0, 200), tur: x.tur || 'otobus', no: x.no || '', ad: String(x.ad).slice(0, 300), duraklar: x.duraklar || [], seferler: x.seferler || [], sefer_araligi: x.sefer_araligi || null, calisma: x.calisma || null, isletmeci: x.isletmeci || null, kaynak: x.kaynak || null, kaynak_url: x.kaynak_url || null }));
  for (let i = 0; i < satir.length; i += 200) { const { error } = await admin.from('hatlar').upsert(satir.slice(i, i + 200), { onConflict: 'osm' }); if (error) throw error; }
  const ids = new Set(satir.map((s: any) => s.osm));
  const { data: eski } = await admin.from('hatlar').select('id,osm').eq('il', il).not('osm', 'is', null).limit(20000);
  const sil = (eski || []).filter((x: any) => !ids.has(x.osm)).map((x: any) => x.id);
  for (let i = 0; i < sil.length; i += 300) await admin.from('hatlar').delete().in('id', sil.slice(i, i + 300));
  return satir.length;
}

async function is_(il: string, tur: string) {
  const bas = new Date().toISOString();
  // denemeyi önce işaretle: işlev zaman aşımıyla kesilirse aynı iş sırayı tıkamasın
  await admin.from('veri_durum').upsert({ il, tur, son: bas, hata: 'yarım kaldı (zaman aşımı olabilir)' });
  try {
    const adet = tur === 'eczane' ? await eczane(il, bas) : tur === 'gezi' ? await gezi(il) : await ulasim(il, bas);
    await admin.from('veri_durum').upsert({ il, tur, son: bas, adet, hata: null });
    return { il, tur, adet };
  } catch (e) {
    const hata = String((e as Error).message || e).slice(0, 300);
    await admin.from('veri_durum').upsert({ il, tur, son: bas, hata });
    return { il, tur, hata };
  }
}

Deno.serve(async (req) => {
  const { data: ayar } = await admin.from('private_settings').select('v').eq('k', 'cron_secret').maybeSingle();
  if (!ayar?.v || req.headers.get('x-cron') !== ayar.v) return new Response('yetkisiz', { status: 401 });
  const g = await req.json().catch(() => ({}));
  const cevap = (x: unknown) => new Response(JSON.stringify(x), { headers: { 'content-type': 'application/json' } });
  if (g.is === 'dene') { // bağlantı denemesi: adresleri çeker, durum ve öğe sayısını döner (yalnızca kaynak araştırmak için)
    const out = await Promise.all((g.urls || []).slice(0, 30).map(async (u: string) => { try { const r = await fetch(u, { headers: { 'user-agent': UA }, redirect: 'follow', signal: AbortSignal.timeout(12000) }); const t = await r.text(); return { u, s: r.status, ct: r.headers.get('content-type'), n: (t.match(/<item[\s>]/gi) || t.match(/<entry[\s>]/gi) || []).length, basliklar: (t.match(/<title>([\s\S]*?)<\/title>/gi) || []).slice(0, 6).map((x) => x.replace(/<\/?title>|<!\[CDATA\[|\]\]>/g, '').slice(0, 90)), bas: t.slice(0, g.uzun ? 1500 : 160) }; } catch (e) { return { u, hata: String(e).slice(0, 120) }; } }));
    return cevap(out);
  }
  if (g.il && g.tur) return cevap(await is_(g.il, g.tur));
  // sıra: en eski / hiç yapılmamış işlerden birkaçını yap
  const { data: d } = await admin.from('veri_durum').select('il,tur,son');
  const son = new Map((d || []).map((x) => [x.il + x.tur, x.son ? Date.parse(x.son) : 0]));
  const isler = ILLER.flatMap((il) => TURLER.map((tur) => ({ il, tur, son: son.get(il + tur) || 0 }))).filter((x) => x.son < Date.now() - (x.tur === 'hat' ? 1 : 7) * 864e5) // hatlar hazır dosyadan günlük içe aktarılır.sort((a, b) => a.son - b.son).slice(0, g.adet || 3);
  const sonuc = [];
  for (const x of isler) sonuc.push(await is_(x.il, x.tur));
  return cevap(sonuc);
});
