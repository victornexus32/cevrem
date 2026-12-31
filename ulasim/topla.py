#!/usr/bin/env python3
"""Çevrem şehir içi ulaşım verisi: 81 il için hat, güzergâh, durak ve (varsa) sefer saatleri.

Kaynaklar:
  - OpenStreetMap (Overpass): 81 ilin hat ve durakları, türlerine göre (ODbL).
  - Belediyelerin açık veri portallarındaki resmî GTFS tarifeleri (ulasim/kaynaklar.json):
    hat numarası, güzergâh, durak sırası, hafta içi / cumartesi / pazar kalkış saatleri.
Bir ilde bir tür için resmî tarife varsa, o türün OSM satırları yerine resmî tarife kullanılır.
Çıktı: <cikti>/<il>.json ve <cikti>/rapor.json
"""
import csv, io, json, os, re, statistics, sys, time, zipfile, datetime as dt
import urllib.request, urllib.parse

UA = 'CevremVeri/1.0 (+https://victornexus32.github.io/cevrem/)'
CIKTI = sys.argv[1] if len(sys.argv) > 1 else 'cikti'
SADECE = [x for x in os.environ.get('ILLER', '').split(',') if x]
BUGUN = dt.date.today()
os.makedirs(CIKTI, exist_ok=True)
rapor = {'zaman': dt.datetime.utcnow().isoformat() + 'Z', 'iller': {}, 'kaynaklar': []}
csv.field_size_limit(10**8)


def al(url, timeout=180, veri=None, dene=3):
    son = None
    for i in range(dene):
        try:
            req = urllib.request.Request(url, data=veri, headers={'User-Agent': UA, 'Accept': '*/*'})
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return r.read()
        except Exception as e:  # noqa
            son = e
            time.sleep(5 * (i + 1))
    raise son


# ---------------- OpenStreetMap ----------------
HAT_TUR = {'bus': 'otobus', 'trolleybus': 'troleybus', 'minibus': 'dolmus', 'share_taxi': 'dolmus', 'tram': 'tramvay',
           'light_rail': 'metro', 'subway': 'metro', 'monorail': 'metro', 'train': 'banliyo', 'ferry': 'vapur', 'funicular': 'teleferik'}
BANLIYO = re.compile(r'izban|marmaray|başkentray|baskentray|gaziray|banliyö|banliyo|egeray|commuter|suburban', re.I)
OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
            'https://overpass.kumi.systems/api/interpreter']


def overpass(q):
    son = None
    for tur in range(1):
        for u in OVERPASS:
            try:
                j = json.loads(al(u, timeout=240, veri=urllib.parse.urlencode({'data': q}).encode(), dene=1))
                return j.get('elements', [])
            except Exception as e:  # noqa
                son = e
                time.sleep(10)
    raise son


def aralik_metni(dk):
    if not dk:
        return None
    dk = int(round(dk))
    return f'{dk // 60} saatte bir' if dk >= 60 and dk % 60 == 0 else f'{dk} dakikada bir'


def osm_il(il):
    q = f'''[out:json][timeout:360][maxsize:1073741824];area["ISO3166-2"="TR-{il}"]["admin_level"="4"]->.a;
rel["route"~"^(bus|trolleybus|minibus|share_taxi|tram|light_rail|subway|monorail|train|ferry|funicular)$"](area.a)->.r;
.r out body;(node(r.r:"stop");node(r.r:"platform");node(r.r:"stop_entry_only");node(r.r:"stop_exit_only");node(r.r:"platform_entry_only");node(r.r:"platform_exit_only"););out tags;
way["aerialway"~"^(cable_car|gondola|mixed_lift)$"]["name"](area.a);out tags;'''
    el = overpass(q)
    ad = {e['id']: e['tags']['name'] for e in el if e['type'] == 'node' and e.get('tags', {}).get('name')}
    gor, satir = set(), []
    for r in (e for e in el if e['type'] == 'relation'):
        t = r.get('tags', {})
        tur = HAT_TUR.get(t.get('route'))
        if not tur:
            continue
        if t.get('route') == 'train' and not (t.get('service') in ('commuter', 'suburban') or BANLIYO.search(' '.join([t.get('network', ''), t.get('name', ''), t.get('operator', '')]))):
            continue
        no = (t.get('ref') or '').strip()
        if t.get('from') and t.get('to'):
            yon = f"{t['from']} - {t['to']}"
        else:
            yon = re.sub(r'\s*(=>|->|→)\s*', ' - ', re.sub(r'^.*?:\s*', '', t.get('name', '')))
        if not no and not yon:
            continue
        anahtar = '|'.join([tur, no] + sorted([t.get('from', ''), t.get('to', '')]) + ([] if (no or t.get('from')) else [yon]))
        if anahtar in gor:
            continue
        gor.add(anahtar)
        dur = []
        for m in r.get('members', []):
            n = ad.get(m['ref']) if m['type'] == 'node' and re.search('stop|platform', m.get('role', '')) else None
            if n and (not dur or dur[-1] != n):
                dur.append(n)
        iv = None
        m = re.match(r'^(\d{1,2}):(\d{2})(?::\d{2})?$', str(t.get('interval', '')).strip())
        if m:
            iv = int(m.group(1)) * 60 + int(m.group(2))
        elif re.match(r'^\d+$', str(t.get('interval', '')).strip()):
            iv = int(t['interval'])
        satir.append({'osm': f"relation/{r['id']}", 'tur': tur, 'no': no, 'ad': yon or f'Hat {no}', 'duraklar': dur, 'seferler': [],
                      'sefer_araligi': aralik_metni(iv), 'calisma': t.get('opening_hours'), 'isletmeci': t.get('operator') or t.get('network'),
                      'kaynak': 'OpenStreetMap', 'kaynak_url': f"https://www.openstreetmap.org/relation/{r['id']}"})
    for w in (e for e in el if e['type'] == 'way'):
        t = w.get('tags', {})
        if 'teleferik|' + t['name'] in gor:
            continue
        gor.add('teleferik|' + t['name'])
        satir.append({'osm': f"way/{w['id']}", 'tur': 'teleferik', 'no': '', 'ad': t['name'], 'duraklar': [], 'seferler': [], 'sefer_araligi': None,
                      'calisma': t.get('opening_hours'), 'isletmeci': t.get('operator'), 'kaynak': 'OpenStreetMap', 'kaynak_url': f"https://www.openstreetmap.org/way/{w['id']}"})
    return satir


# ---------------- GTFS ----------------
GTFS_DOSYA = ['agency', 'routes', 'trips', 'stop_times', 'stops', 'calendar', 'calendar_dates', 'frequencies']


def route_tur(rt):
    try:
        rt = int(rt)
    except Exception:  # noqa
        return 'otobus'
    if rt in (0, 900) or 900 <= rt < 1000:
        return 'tramvay'
    if rt in (1, 12) or 400 <= rt < 500:
        return 'metro'
    if rt == 2 or 100 <= rt < 200:
        return 'banliyo'
    if rt == 4 or 1000 <= rt < 1300:
        return 'vapur'
    if rt in (5, 6, 7) or 1300 <= rt < 1500:
        return 'teleferik'
    if rt == 11 or 800 <= rt < 900:
        return 'troleybus'
    if 1500 <= rt < 1600:
        return 'dolmus'
    return 'otobus'


def oku(ham):
    if ham is None:
        return []
    for kod in ('utf-8-sig', 'cp1254', 'latin-1'):
        try:
            metin = ham.decode(kod)
            break
        except UnicodeDecodeError:
            continue
    ilk = metin.split('\n', 1)[0]
    ayr = max([',', ';', '\t', '|'], key=ilk.count)
    r = csv.DictReader(io.StringIO(metin), delimiter=ayr)
    r.fieldnames = [f.strip().strip('"').lower() for f in (r.fieldnames or [])]
    return r


def saat(s):
    try:
        p = s.strip().split(':')
        return int(p[0]) * 60 + int(p[1])
    except Exception:  # noqa
        return None


def hhmm(d):
    d %= 1440
    return f'{d // 60:02d}:{d % 60:02d}'


def gtfs_isle(il, dosyalar, kaynak, etiket):
    """dosyalar: {'routes': bytes, ...} -> (satırlar, bilgi)"""
    gun_ad = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
    servis = {}  # service_id -> set(gun index) ; tarih aralığı
    son_tarih = None
    for c in oku(dosyalar.get('calendar')):
        sid = (c.get('service_id') or '').strip()
        gunler = {i for i, g in enumerate(gun_ad) if (c.get(g) or '0').strip() == '1'}
        try:
            bit = dt.datetime.strptime((c.get('end_date') or '').strip(), '%Y%m%d').date()
            son_tarih = max(son_tarih or bit, bit)
        except Exception:  # noqa
            bit = None
        servis.setdefault(sid, set()).update(gunler)
    ek = {}
    for c in oku(dosyalar.get('calendar_dates')):
        if (c.get('exception_type') or '').strip() != '1':
            continue
        try:
            d = dt.datetime.strptime(c['date'].strip(), '%Y%m%d').date()
        except Exception:  # noqa
            continue
        son_tarih = max(son_tarih or d, d)
        ek.setdefault(c['service_id'].strip(), set()).add(d.weekday())
    for sid, g in ek.items():
        if not servis.get(sid):
            servis[sid] = g
    guncel = son_tarih is None or son_tarih >= BUGUN - dt.timedelta(days=120)

    rota = {}
    for r in oku(dosyalar.get('routes')):
        rid = (r.get('route_id') or '').strip()
        rota[rid] = r
    sefer = {}  # trip_id -> (route_id, dir, service, headsign)
    for t in oku(dosyalar.get('trips')):
        tid = (t.get('trip_id') or '').strip()
        sefer[tid] = ((t.get('route_id') or '').strip(), (t.get('direction_id') or '0').strip() or '0', (t.get('service_id') or '').strip(), (t.get('trip_headsign') or '').strip())
    durak_ad = {}
    for s in oku(dosyalar.get('stops')):
        durak_ad[(s.get('stop_id') or '').strip()] = (s.get('stop_name') or '').strip()

    # 1. geçiş: her seferin durak sayısı ve ilk kalkışı
    say, ilk = {}, {}
    for st in oku(dosyalar.get('stop_times')):
        tid = (st.get('trip_id') or '').strip()
        try:
            sira = int(float(st.get('stop_sequence') or 0))
        except Exception:  # noqa
            sira = 0
        say[tid] = say.get(tid, 0) + 1
        if tid not in ilk or sira < ilk[tid][0]:
            ilk[tid] = (sira, saat(st.get('departure_time') or st.get('arrival_time') or ''))
    temsil = {}  # (route, dir) -> trip
    for tid, (rid, yon, sid, hs) in sefer.items():
        k = (rid, yon)
        if say.get(tid, 0) > say.get(temsil.get(k), -1):
            temsil[k] = tid
    tset = set(temsil.values())
    # 2. geçiş: temsilci seferlerin durak sırası
    dizi = {}
    for st in oku(dosyalar.get('stop_times')):
        tid = (st.get('trip_id') or '').strip()
        if tid in tset:
            try:
                sira = int(float(st.get('stop_sequence') or 0))
            except Exception:  # noqa
                sira = 0
            dizi.setdefault(tid, []).append((sira, (st.get('stop_id') or '').strip()))
    # frekans tablosu
    frek = {}
    for f in oku(dosyalar.get('frequencies')):
        tid = (f.get('trip_id') or '').strip()
        a, b, h = saat(f.get('start_time') or ''), saat(f.get('end_time') or ''), int(float(f.get('headway_secs') or 0) or 0)
        if a is not None and b is not None and h > 0:
            frek.setdefault(tid, []).append((a, b, h // 60 or 1))

    kalkis = {}  # (route, dir) -> {'hi': set, 'cmt': set, 'paz': set}
    for tid, (rid, yon, sid, hs) in sefer.items():
        gunler = servis.get(sid, set())
        tipler = [t for t, g in (('hi', {0, 1, 2, 3, 4}), ('cmt', {5}), ('paz', {6})) if gunler & g]
        if not tipler:
            continue
        zam = []
        if tid in frek:
            for a, b, h in frek[tid]:
                zam += list(range(a, b, h))
        elif ilk.get(tid) and ilk[tid][1] is not None:
            zam = [ilk[tid][1]]
        d = kalkis.setdefault((rid, yon), {'hi': set(), 'cmt': set(), 'paz': set()})
        for t in tipler:
            d[t].update(zam)

    satir = []
    for rid, r in rota.items():
        yonler = sorted({y for (x, y) in temsil if x == rid})
        if not yonler:
            continue
        tur = route_tur(r.get('route_type'))
        no = (r.get('route_short_name') or '').strip()
        uzun = (r.get('route_long_name') or '').strip()
        bilgi, ana_dur = [], []
        aralik, calisma = None, None
        for y in yonler:
            tid = temsil[(rid, y)]
            dur = []
            for _, sid in sorted(dizi.get(tid, [])):
                n = durak_ad.get(sid)
                if n and (not dur or dur[-1] != n):
                    dur.append(n)
            if not ana_dur:
                ana_dur = dur
            k = kalkis.get((rid, y), {'hi': set(), 'cmt': set(), 'paz': set()})
            hs = sefer[tid][3] or (dur[-1] if dur else '')
            gun = {t: [hhmm(x) for x in sorted(v)] for t, v in k.items() if v} if guncel else {}
            if gun:
                bilgi.append({'yon': (dur[0] + ' kalkış') if dur else (hs + ' yönü'), 'hedef': hs, 'gun': gun})
            if guncel and aralik is None and k['hi']:
                gs = sorted(k['hi'])
                farklar = [b - a for a, b in zip(gs, gs[1:]) if 420 <= a <= 1200 and b - a > 0]
                if farklar:
                    aralik = aralik_metni(statistics.median(farklar))
                calisma = f'Hafta içi ilk {hhmm(gs[0])}, son {hhmm(gs[-1])}'
        ad = uzun or (f'{ana_dur[0]} - {ana_dur[-1]}' if len(ana_dur) > 1 else (no and f'Hat {no}') or rid)
        satir.append({'osm': f'gtfs/{il}/{etiket}/{rid}'[:200], 'tur': tur, 'no': no, 'ad': ad, 'duraklar': ana_dur, 'seferler': bilgi,
                      'sefer_araligi': aralik, 'calisma': calisma, 'isletmeci': kaynak['ad'], 'kaynak': kaynak['ad'] + ' açık verisi', 'kaynak_url': kaynak['sayfa']})
    return satir, {'son_tarih': son_tarih.isoformat() if son_tarih else None, 'guncel': guncel, 'hat': len(satir)}


def ckan_kaynaklari(k):
    try:
        j = json.loads(al(f"{k['ckan']}/api/3/action/package_show?id={k['paket']}", timeout=60))
        return [(x.get('name') or '', x.get('url') or '', (x.get('format') or '').lower()) for x in j['result']['resources']]
    except Exception as e:  # noqa
        rapor['kaynaklar'].append({'il': k['il'], 'ckan_hata': str(e)[:200]})
        return []


def zip_dosyalar(ham):
    z = zipfile.ZipFile(io.BytesIO(ham))
    out = {}
    for n in z.namelist():
        b = os.path.basename(n).lower()
        for g in GTFS_DOSYA:
            if b in (g + '.txt', g + '.csv'):
                out[g] = z.read(n)
    return out


def gtfs_il(k):
    sonuc = []
    kay = ckan_kaynaklari(k)
    zipler = [u for (n, u, f) in kay if u.lower().endswith('.zip') or f == 'zip']
    tekil = {}
    for (n, u, f) in kay:
        ad = (os.path.basename(urllib.parse.urlparse(u).path) or n).lower()
        for g in GTFS_DOSYA:
            if re.fullmatch(g + r'(\.txt|\.csv)?', ad) or re.fullmatch(g + r'(\.txt|\.csv)?', n.lower()):
                tekil[g] = u
    if not zipler and not tekil:
        zipler = k.get('yedek', [])
    feeds = []
    for u in dict.fromkeys(zipler):
        try:
            feeds.append((re.sub(r'[^a-z0-9]+', '-', os.path.basename(u).lower().replace('.zip', ''))[:40] or 'gtfs', zip_dosyalar(al(u, timeout=300)), u))
        except Exception as e:  # noqa
            rapor['kaynaklar'].append({'il': k['il'], 'url': u, 'hata': str(e)[:200]})
    if tekil:
        try:
            feeds.append(('dosyalar', {g: al(u, timeout=300) for g, u in tekil.items()}, k['sayfa']))
        except Exception as e:  # noqa
            rapor['kaynaklar'].append({'il': k['il'], 'url': k['sayfa'], 'hata': str(e)[:200]})
    for etiket, d, u in feeds:
        try:
            s, bilgi = gtfs_isle(k['il'], d, k, etiket)
            sonuc += s
            rapor['kaynaklar'].append({'il': k['il'], 'url': u, **bilgi, 'turler': sorted({x['tur'] for x in s})})
        except Exception as e:  # noqa
            rapor['kaynaklar'].append({'il': k['il'], 'url': u, 'hata': 'işlenemedi: ' + str(e)[:200]})
    return sonuc


def main():
    kaynaklar = json.load(open(os.path.join(os.path.dirname(__file__), 'kaynaklar.json'), encoding='utf-8'))
    gtfs = {}
    for k in kaynaklar:
        if SADECE and k['il'] not in SADECE:
            continue
        gtfs.setdefault(k['il'], []).extend(gtfs_il(k))
    json.dump(rapor, open(os.path.join(CIKTI, 'rapor.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    iller = SADECE or [f'{i:02d}' for i in range(1, 82)]
    for il in iller:
        try:
            osm = osm_il(il)
            hata = None
        except Exception as e:  # noqa
            osm, hata = None, str(e)[:200]
        g = gtfs.get(il, [])
        resmi = {x['tur'] for x in g if x['seferler']} or {x['tur'] for x in g}
        if osm is None and not g:
            rapor['iller'][il] = {'hata': hata}
            json.dump(rapor, open(os.path.join(CIKTI, 'rapor.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
            continue  # dosya yazılmaz; uygulama eski veriyi korur
        satir = g + [x for x in (osm or []) if x['tur'] not in resmi]
        json.dump({'il': il, 'zaman': rapor['zaman'], 'satir': satir}, open(os.path.join(CIKTI, f'{il}.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
        say = {}
        for x in satir:
            say[x['tur']] = say.get(x['tur'], 0) + 1
        rapor['iller'][il] = {'turler': say, 'saatli': sum(1 for x in satir if x['seferler']), 'osm_hata': hata}
        print(il, say, flush=True)
        json.dump(rapor, open(os.path.join(CIKTI, 'rapor.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        time.sleep(3)
    json.dump(rapor, open(os.path.join(CIKTI, 'rapor.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)


if __name__ == '__main__':
    main()
