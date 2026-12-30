#!/usr/bin/env python3
"""Fetch every public Short for the LLC/FFC channels -> youtube/shorts.json"""
import base64, json, subprocess, time, re, urllib.request, datetime

def channel_identity(cid, playlist):
    """Display name and @ URL for this channel id. None means the playlist is a different channel."""
    if not isinstance(playlist, dict):
        return None
    if playlist.get('channel_id') and playlist.get('channel_id') != cid:
        return None
    url = playlist.get('uploader_url') or ''
    name = playlist.get('channel') or ''
    handle = url.rsplit('/', 1)[-1] if isinstance(url, str) else ''
    if isinstance(url, str) and url.startswith('https://www.youtube.com/@') and name and re.fullmatch(r'@[A-Za-z0-9._-]{3,30}', handle):
        return {'name': name, 'url': url}
    return {}
# Channel ids are the identity. UCRegZeMyJ1B5B9n64rfgKAw was RedditStoryADay and is now
# JudeLow Daily (@judelowdaily). UCfDhWTThokF3gKW03iEGijg was SAT in a Minute and is now
# Donut Vault (@donutvaultshorts). Names and @ links come from the playlist response.
CH = {'llc': ['UCT3ciRCc8ouYTix5_Heyrhg','UCCo7JOIyE3W--C9ANfWdObA','UCNBQ7mBPy16upVp0EhbdTgA','UCRegZeMyJ1B5B9n64rfgKAw','UCfDhWTThokF3gKW03iEGijg'],
      'ffc': ['UCIcfr7SXegLIyvpNiDzFLEw','UCGl9SSbOrCg2jgBLrGO4aIw']}
try:
    _old_videos = [v for g in ('llc','ffc') for v in json.load(open('youtube/shorts.json'))[g]]
    prev = {v['id']: v.get('first') for v in _old_videos}
    prev_views = {v['id']: v['views'] for v in _old_videos if v.get('views') is not None}
except Exception:
    prev = {}
    prev_views = {}
out = {'updated': int(time.time()*1000), 'llc': [], 'ffc': [], 'latest': {}}

def parse_channel_count(text, kind):
    """Parse a public YouTube channel count; hidden or unrecognized counts stay unavailable."""
    if not isinstance(text, str):
        return None
    from decimal import Decimal
    text = ' '.join(text.split())
    noun = 'subscriber' if kind == 'subs' else 'view'
    if text.lower() == 'no ' + noun + 's':
        return 0
    m = re.fullmatch(r'(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)\s*([KMB]?)\s+' + noun + r's?', text, re.I)
    if not m:
        return None
    mult = {'': 1, 'K': 1000, 'M': 1000000, 'B': 1000000000}[m.group(2).upper()]
    value = Decimal(m.group(1).replace(',', '')) * mult
    return int(value) if value == value.to_integral_value() else None

def parse_channel_about(cid, h):
    """Read only this channel's own About panel, not recommended channels."""
    m = re.search(r'(?:var\s+ytInitialData|window\["ytInitialData"\]|ytInitialData)\s*=\s*', h)
    if not m:
        raise ValueError('YouTube channel data missing')
    data = json.JSONDecoder().raw_decode(h[m.end():])[0]
    stack = [data]
    while stack:
        x = stack.pop()
        if isinstance(x, dict):
            a = x.get('aboutChannelViewModel')
            if isinstance(a, dict) and a.get('channelId') == cid:
                result = {}
                for k, field in (('subs', 'subscriberCountText'), ('views', 'viewCountText')):
                    n = parse_channel_count(a.get(field), k)
                    if n is not None:
                        result[k] = n
                joined = (a.get('joinedDateText') or {}).get('content', '')
                jm = re.fullmatch(r'Joined ([A-Za-z]{3} \d{1,2}, \d{4})', joined)
                if jm:
                    result['joined'] = datetime.datetime.strptime(jm.group(1), '%b %d, %Y').strftime('%Y-%m-%d')
                return result
            stack.extend(x.values())
        elif isinstance(x, list):
            stack.extend(x)
    raise ValueError('matching YouTube channel About panel missing')

def fetch_channel_stats(cid):
    last = None
    for attempt in range(3):
        try:
            req = urllib.request.Request(
                f'https://www.youtube.com/channel/{cid}/about?hl=en&gl=US',
                headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
                         'Accept-Language': 'en-US,en;q=0.9'})
            with urllib.request.urlopen(req, timeout=30) as r:
                h = r.read().decode('utf-8', 'replace')
            return parse_channel_about(cid, h)
        except Exception as e:
            last = e
            if attempt < 2:
                time.sleep(1.5 * (attempt + 1))
    print('channel stats fail', cid, last, flush=True)
    return {}

EXACT_PUB = {}

def exact_views(ids):
    """Exact public view count per Short from the Short's own page (ytInitialPlayerResponse
    "viewCount"). The innertube player API was tried first but returned inconsistent counts for
    the same Short seconds apart (e.g. 36 vs 22), and the /shorts tab listing only has YouTube's
    rounded display counts, so the page is the stable exact source.
    Returns {id: int} only for ids whose page had a numeric count; failures are left out so the
    caller keeps the last known value instead of writing a rounded or zero placeholder."""
    from concurrent.futures import ThreadPoolExecutor
    ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
    def one(vid):
        for attempt in range(6):
            try:
                req = urllib.request.Request(f'https://www.youtube.com/shorts/{vid}', headers={'User-Agent': ua, 'Accept-Language': 'en-US'})
                with urllib.request.urlopen(req, timeout=30) as r:
                    h = r.read().decode('utf-8', 'replace')
                pm = re.search(r'"publishDate":"([^"]+)"', h) or re.search(r'"uploadDate":"([^"]+)"', h)
                if pm:
                    try:
                        # yt-dlp's upload_date (the cached pub convention) is the UTC calendar date
                        EXACT_PUB[vid] = datetime.datetime.fromisoformat(pm.group(1)).astimezone(datetime.timezone.utc).strftime('%Y-%m-%d')
                    except ValueError:
                        pass
                m = re.search(r'"viewCount":"(\d+)"', h)
                if m:
                    return vid, int(m.group(1))
                # Some Short pages no longer include the "viewCount" JSON field.
                # The exact count is still in the description factoid, e.g. "31,224 views".
                f = re.search(r'"viewCountFactoidRenderer":\{.*?"accessibilityText":"([\d,]+) views?"', h)
                if f:
                    return vid, int(f.group(1).replace(',', ''))
                if re.search(r'"viewCountFactoidRenderer":\{.*?"accessibilityText":"No views"', h):
                    return vid, 0
                if re.search(r'"videoViewCountRenderer":\{"viewCount":\{"simpleText":"No views"', h):
                    return vid, 0
            except Exception as ex:
                if attempt == 5:
                    print('exact view fail', vid, ex, flush=True)
            if attempt < 5:
                time.sleep(1.5 * (attempt + 1))
        print('exact view missing', vid, flush=True)
        return vid, None
    out = {}
    with ThreadPoolExecutor(6) as pool:
        for vid, vc in pool.map(one, ids):
            if vc is not None:
                out[vid] = vc
        missing = [vid for vid in ids if vid not in out]
        if missing:
            time.sleep(3)
            for vid, vc in pool.map(one, missing):
                if vc is not None:
                    out[vid] = vc
    print('exact views', len(out), '/', len(ids), flush=True)
    return out

SUBS = {}
HANDLES = {}
NOSHORTS = set()
VIEW_DEFAULTS = 0
for g, ids in CH.items():
    for cid in ids:
        try:
            r = subprocess.run(['yt-dlp','--flat-playlist','-J',f'https://www.youtube.com/channel/{cid}/shorts'],capture_output=True,text=True,timeout=180)
            d = json.loads(r.stdout or 'null')
        except Exception as e:
            print('fail', cid, e); continue
        if not d:
            # channel currently has zero public Shorts (YouTube: "does not have a shorts tab") -> real 0, don't crash the whole scrape
            if 'does not have a shorts tab' in (r.stderr or ''): NOSHORTS.add(cid)
            else: print('fail', cid, (r.stderr or '')[-200:])
            continue
        ident = channel_identity(cid, d)
        if ident is None:
            print('channel id mismatch', cid, d.get('channel_id'), d.get('channel'), flush=True)
            continue
        ents = d.get('entries') or []
        if d.get('channel_follower_count') is not None: SUBS[cid] = d['channel_follower_count']
        if ident: HANDLES[cid] = ident
        if ents: out['latest'][cid] = {'id': ents[0]['id'], 'title': ents[0].get('title') or ''}  # /shorts tab is newest-first
        exact = exact_views([e['id'] for e in ents if e and e.get('id')])
        for e in ents:
            if not e or not e.get('id'): continue
            # The /shorts listing (flat playlist or page text) only carries YouTube's rounded
            # display count ("1.2K" -> 1200) or none at all, and yt-dlp's per-video extract is
            # bot-walled, so take the exact count from the Short's own page.
            vc = exact.get(e['id'])
            if vc is None:
                vc = prev_views.get(e['id'])
                if vc is None:
                    vc = e.get('view_count') if isinstance(e.get('view_count'), int) else 0
                print('view default', e.get('id'), vc, flush=True)
                VIEW_DEFAULTS += 1
            out[g].append({'id': e['id'], 'title': e.get('title') or '', 'views': vc, 'ch': d.get('channel') or cid, 'cid': cid, 'first': prev.get(e['id']) or out['updated']})
out['handles'] = HANDLES
try:
    _previous_channels = json.load(open('youtube/shorts.json'))
except Exception:
    _previous_channels = {}
oldj = _previous_channels.get('joined', {})
out['joined'] = {}
# yt-dlp no longer returns channel_follower_count for these Shorts listings.
# Read the public channel-wide totals and subscriber counts from YouTube's own About panel.
from concurrent.futures import ThreadPoolExecutor as _ChannelPool
_channel_ids = [c for ids in CH.values() for c in ids]
with _ChannelPool(4) as _pool:
    _about = dict(zip(_channel_ids, _pool.map(fetch_channel_stats, _channel_ids)))
out['channel_stats'] = {}
for cid in _channel_ids:
    a = _about.get(cid) or {}
    if 'subs' in a:
        SUBS[cid] = a['subs']
    j = oldj.get(cid) or a.get('joined')
    if j:
        out['joined'][cid] = j
    current = {}
    previous = (_previous_channels.get('channel_stats') or {}).get(cid) or {}
    for k in ('subs', 'views'):
        value = SUBS.get(cid) if k == 'subs' else a.get('views')
        if isinstance(value, int):
            current[k] = value
            current[k + '_t'] = int(time.time() * 1000)
        elif isinstance(previous.get(k), int) and previous.get(k + '_t'):
            # Keep the last real current value for display, with its original time.
            # It is not added to this run's subscriber history.
            current[k] = previous[k]
            current[k + '_t'] = previous[k + '_t']
    out['channel_stats'][cid] = current
print('channel stats', {cid: {'subs': SUBS.get(cid), 'views': (_about.get(cid) or {}).get('views')} for cid in _channel_ids}, flush=True)
# upload dates (immutable, cached) -> "started" = first Short of the current regular-posting streak
try:
    oldf = json.load(open('youtube/shorts.json'))
except Exception:
    oldf = {}
pub = oldf.get('pub', {})
for vid, day in EXACT_PUB.items():
    pub.setdefault(vid, day)  # publish date read from the Short page fetched for exact views
for g in CH:
    for v in out[g]:
        if v['id'] in pub: continue
        try:
            r = subprocess.run(['yt-dlp','--skip-download','--print','%(upload_date)s',f'https://www.youtube.com/shorts/{v["id"]}'],capture_output=True,text=True,timeout=60).stdout.strip()
            if re.fullmatch(r'\d{8}', r): pub[v['id']] = f'{r[:4]}-{r[4:6]}-{r[6:]}'
        except Exception as e:
            print('date fail', v['id'], e)
out['pub'] = pub
GAP = 21  # a pause longer than this many days resets the streak
out['started'] = {}
for g in CH:
    for cid in CH[g]:
        ds = sorted(datetime.date.fromisoformat(pub[v['id']]) for v in out[g] if v['cid'] == cid and v['id'] in pub)
        if not ds: continue
        st = ds[0]
        for a, b in zip(ds, ds[1:]):
            if (b - a).days > GAP: st = b
        out['started'][cid] = st.isoformat()
# server-side views history (sum of all Shorts view counts per channel) for an accurate LAST 24H
vh = [p for p in oldf.get('vh', []) if out['updated'] - p['t'] < 8*86400*1000]
# 'xv': 1 marks snapshots whose view sums are exact per-Short counts (Short page). Older points hold
# YouTube's rounded listing counts, so a views delta must not mix the two (that would show the
# rounding gap as views gained). Subs are unaffected.
vh.append({'t': out['updated'], **({'xv': 1} if VIEW_DEFAULTS == 0 else {}), 's': SUBS, 'v': {**{cid: sum(v['views'] for v in out[g] if v['cid'] == cid) for g in CH for cid in CH[g] if any(v['cid'] == cid for v in out[g])}, **{cid: 0 for cid in NOSHORTS}}})
out['vh'] = vh
# per-day (America/New_York) end-of-day Shorts view sums from REAL snapshots only (for streaks); kept 120 days
try:
    from zoneinfo import ZoneInfo
    _tz = ZoneInfo('America/New_York')
except Exception:
    _tz = None
daily = dict(oldf.get('daily', {}))
for p in vh:
    k = datetime.datetime.fromtimestamp(p['t']/1000, _tz).strftime('%Y-%m-%d')
    daily[k] = {**daily.get(k, {}), **p['v']}
out['daily'] = {k: daily[k] for k in sorted(daily)[-120:]}
# server-computed LAST 24H per channel (Shorts view-sum delta incl. brand-new uploads; subs delta).
# Uses ONLY real scraped snapshots: newest snapshot at/before now-24h (else the oldest available);
# reports the RAW delta over that real span. No interpolation, scaling, or extrapolation. span not ~24h => est (page shows 'last Nh').
def base24(k, cid):
    now = out['updated']; tgt = now - 86400*1000
    pts = [p for p in vh if cid in p.get(k, {})]
    if k == 'v' and any(p.get('xv') for p in vh):
        # exact snapshots exist: a views delta may only compare exact with exact. A later scrape
        # that missed some Short pages is not marked xv; skip it and use the newest exact snapshot
        # as the current end, instead of dropping LAST 24H (which made the page fall back to the
        # rounded listing history and show the rounding gap as views gained).
        pts = [p for p in pts if p.get('xv')]
        if not pts: return None
        now = pts[-1]['t']; tgt = now - 86400*1000
    if len(pts) < 2: return None
    lo = next((p for p in reversed(pts) if p['t'] <= tgt), None) or pts[0]
    span = now - lo['t']
    if span <= 0: return None
    return lo[k][cid], span, abs(span - 86400*1000) > 30*60*1000  # label real span if it isn't ~24h (shorter OR longer, e.g. after a scrape gap)
out['d24'] = {}
_xv_pts = [p for p in vh if p.get('xv')]
for cid, cur in vh[-1]['v'].items():
    r = {}
    bv = base24('v', cid)
    if bv is not None:
        cur_v = _xv_pts[-1]['v'][cid] if _xv_pts and cid in _xv_pts[-1].get('v', {}) else cur
        r['v'] = round(cur_v - bv[0])
        r['span'] = bv[1]  # views span is what LAST 24H should label
        if bv[2]: r['est'] = True
    sv = SUBS.get(cid)
    bs = base24('s', cid)
    if bs is not None and sv is not None:
        # only attach a subs delta when its baseline is ~24h; a gappy subs
        # history must not overwrite the views span/est (that made the page
        # say "last 139h" while the view delta was a real 24h change)
        if not bs[2]:
            r['s'] = round(sv - bs[0])
        elif 'span' not in r:
            r['s'] = round(sv - bs[0])
            r['span'] = bs[1]
            if bs[2]: r['est'] = True
    if _xv_pts:
        r['xv'] = 1  # views delta uses exact snapshots only; page must not fall back to rounded browser history
    out['d24'][cid] = r
def comment_likes(toolbar):
    """likeCountNotliked is the displayed count ('7', '1.2K'); empty means zero."""
    raw = str((toolbar or {}).get('likeCountNotliked') or '').strip().replace(',', '')
    mult = 1
    if raw and raw[-1] in 'KkMm':
        mult = 1000 if raw[-1] in 'Kk' else 1000000
        raw = raw[:-1]
    if raw:
        try:
            return int(float(raw) * mult)
        except ValueError:
            pass
    m = re.search(r'([\d,.]+)\s*([KkMm])?', str((toolbar or {}).get('likeCountA11y') or ''))
    if not m:
        return 0
    suf = m.group(2) or ''
    mult = 1000 if suf in ('K', 'k') else 1000000 if suf in ('M', 'm') else 1
    try:
        return int(float(m.group(1).replace(',', '')) * mult)
    except ValueError:
        return 0

def parse_comment_page(data):
    """Top-level comments from a watch-next continuation response. Skips the uploader and replies."""
    muts = (((data or {}).get('frameworkUpdates') or {}).get('entityBatchUpdate') or {}).get('mutations') or []
    rows = []
    for m in muts:
        p = ((m.get('payload') or {}).get('commentEntityPayload') or {})
        if not p:
            continue
        props, author = p.get('properties') or {}, p.get('author') or {}
        if props.get('replyLevel') or author.get('isCreator'):
            continue
        text = re.sub(r'\n{3,}', '\n\n', ((props.get('content') or {}).get('content') or '')).strip()
        if not text:
            continue
        rows.append({'text': text[:220], 'author': author.get('displayName') or '', 'likes': comment_likes(p.get('toolbar'))})
    return rows

def video_comments(vid):
    """Top comments for one Short. The public watch-next continuation, not yt-dlp's player extract
    (that path is bot-walled from GitHub Actions and was collapsing the board to a single note)."""
    if not re.fullmatch(r'[A-Za-z0-9_-]{11}', vid or ''):
        return []
    token = f'\x12\r\x12\x0b{vid}\x18\x062\'"\x11"\x0b{vid}0\x00x\x020\x00B\x10comments-section'
    body = json.dumps({
        'context': {'client': {'clientName': 'WEB', 'clientVersion': '2.20251101.01.00', 'hl': 'en', 'gl': 'US'}},
        'continuation': base64.b64encode(token.encode()).decode(),
    }).encode()
    last = None
    for attempt in range(3):
        req = urllib.request.Request(
            'https://www.youtube.com/youtubei/v1/next?prettyPrint=false', data=body,
            headers={'Content-Type': 'application/json',
                     'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
                     'Origin': 'https://www.youtube.com', 'Referer': f'https://www.youtube.com/watch?v={vid}'})
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                return parse_comment_page(json.loads(r.read().decode('utf-8', 'replace')))
        except Exception as e:
            last = e
            if getattr(e, 'code', None) in (429, 500, 503) and attempt < 2:
                time.sleep(1.2 * (attempt + 1))
                continue
            raise
    raise last

def pick_comments(new, oldc, fails, now):
    """Don't cache a near-empty scrape over a real board when some videos failed."""
    oldn = len((oldc or {}).get('list') or [])
    if new and not (fails and len(new) < 4 and oldn >= 8):
        return {'t': now, 'list': new}
    return oldc or {'t': 0, 'list': []}

# best comments: top comments on each channel's 4 most-viewed shorts; refreshed every 3h
try:
    oldc = json.load(open('youtube/shorts.json')).get('comments')
except Exception:
    oldc = None
# a 1-note board is the failed scrape, not a fresh result — don't sit on it for 3h
old_list = (oldc or {}).get('list') or []
if oldc and len(old_list) >= 4 and out['updated'] - oldc.get('t', 0) < 3*3600*1000:
    out['comments'] = oldc
else:
    cm, fails, tried = [], 0, 0
    for g in ('llc', 'ffc'):
        for cid in CH[g]:
            for v in sorted([v for v in out[g] if v['cid'] == cid], key=lambda v: -v['views'])[:4]:
                tried += 1
                try:
                    rows = video_comments(v['id'])
                except Exception as e:
                    fails += 1
                    print('comments fail', v['id'], e, flush=True)
                    continue
                for c in rows[:15]:
                    cm.append({**c, 'vid': v['id'], 'ch': v['ch'], 'g': g})
                time.sleep(0.15)
    cm.sort(key=lambda c: -c['likes'])
    picked = pick_comments(cm[:24], oldc, fails, out['updated'])
    out['comments'] = picked
    print('comments', len(picked.get('list') or []), 'fails', fails, '/', tried, 'kept' if picked is oldc or (oldc and picked.get('t') == oldc.get('t')) else 'refreshed', flush=True)
json.dump(out, open('youtube/shorts.json','w'), ensure_ascii=False)
print({g: len(out[g]) for g in CH})
