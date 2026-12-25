#!/usr/bin/env python3
"""
build-offline-manifest.py
Generates /offline-manifest.json for the LLC iPhone PWA (landrcy.github.io).
Strict download priority order:
  1. Games (games + ai-jam) — playable games first
  2. Maggie (all Maggie worlds)
  3. Solar System (/system/ + /world/)
  4. Everything else (projects, school, tools)

Splits each site into `core` (auto-cached in background so every site boots &
plays offline while staying well inside iOS Safari's persistent cache budget)
and `media` (optional full photo/audio packs).
"""

import json
import os
import re
import subprocess
import urllib.parse

HUB_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE_DIR = os.path.dirname(HUB_DIR)

WEB_EXTS = {
    '.html', '.htm', '.css', '.js', '.mjs', '.json', '.svg',
    '.png', '.jpg', '.jpeg', '.webp', '.gif', '.ico',
    '.mp3', '.wav', '.ogg', '.m4a',
    '.woff', '.woff2', '.ttf', '.wasm', '.webmanifest',
    '.glb', '.gltf', '.obj', '.mtl', '.txt',
}
CODE_EXTS = {'.html', '.htm', '.css', '.js', '.mjs', '.svg', '.wasm', '.webmanifest', '.woff', '.woff2'}
SKIP_DIRS = {'.git', '.github', 'node_modules', '__pycache__', 'scratch', 'tests', 'test', 'scripts', 'docs_src', 'src_raw'}
SKIP_FILES = {
    'package.json', 'package-lock.json', 'pnpm-lock.yaml', 'yarn.lock',
    'tsconfig.json', 'jsconfig.json', 'vite.config.js', 'vite.config.ts',
    'eslint.config.js', 'postcss.config.js', 'tailwind.config.js',
    'vercel.json', 'netlify.toml', 'firebase.json', 'manifest_raw.json',
}

CDN_PAT = re.compile(
    r'''(?:src|href|from)\s*[=:(]\s*["'](https?://(?:cdn\.jsdelivr\.net|unpkg\.com|cdnjs\.cloudflare\.com|esm\.sh)/[^"'\s)]+)["']'''
)


def url_quote_path(rel_path: str) -> str:
    return '/'.join(urllib.parse.quote(seg, safe='-_.~()') for seg in rel_path.split('/'))


def should_include_file(rel_path: str, size: int) -> bool:
    parts = rel_path.split('/')
    if any(p.startswith('.') or p in SKIP_DIRS for p in parts[:-1]):
        return False
    fname = parts[-1]
    if fname.startswith('.') or fname.lower() in SKIP_FILES:
        return False
    if fname.lower().startswith(('readme', 'license', 'changelog', 'screenshot', 'preview_', 'debug_')):
        return False
    ext = os.path.splitext(fname)[1].lower()
    if ext not in WEB_EXTS:
        return False
    if size > 15 * 1024 * 1024:
        return False
    return True


def collect_local_dir(folder: str):
    files = []
    cdns = set()
    for root, dirs, fns in os.walk(folder):
        dirs[:] = [d for d in dirs if not d.startswith('.') and d not in SKIP_DIRS]
        for fn in fns:
            fp = os.path.join(root, fn)
            rel = os.path.relpath(fp, folder).replace(os.sep, '/')
            sz = os.path.getsize(fp)
            if not should_include_file(rel, sz):
                continue
            files.append((rel, sz))
            ext = os.path.splitext(fn)[1].lower()
            if ext in ('.html', '.htm', '.js', '.mjs', '.css'):
                try:
                    txt = open(fp, 'r', errors='ignore').read()
                    for m in CDN_PAT.findall(txt):
                        cdns.add(m)
                except Exception:
                    pass
    return files, sorted(cdns)


def collect_github_repo(repo: str, owner: str = 'landrcy', extra_subpath: str = ''):
    branch = 'main'
    subpath = ''
    try:
        pg = json.loads(subprocess.check_output(
            ['gh', 'api', f'repos/{owner}/{repo}/pages'],
            text=True, stderr=subprocess.DEVNULL
        ))
        src = pg.get('source') or {}
        if src.get('branch'):
            branch = src['branch']
        if src.get('path'):
            subpath = src['path'].strip('/')
    except Exception:
        pass

    full_sub = '/'.join(p for p in (subpath, extra_subpath.strip('/')) if p)

    try:
        tree = json.loads(subprocess.check_output(
            ['gh', 'api', f'repos/{owner}/{repo}/git/trees/{branch}?recursive=1'],
            text=True, stderr=subprocess.DEVNULL
        ))
    except Exception:
        return [], []

    files = []
    for item in tree.get('tree', []):
        if item.get('type') != 'blob':
            continue
        p = item.get('path', '')
        sz = int(item.get('size', 0))
        if full_sub:
            if not p.startswith(full_sub + '/'):
                continue
            p = p[len(full_sub) + 1:]
        if should_include_file(p, sz):
            files.append((p, sz))

    cdns = set()
    index_path = f'{full_sub}/index.html'.lstrip('/')
    try:
        raw_html = subprocess.check_output(
            ['gh', 'api', '-H', 'Accept: application/vnd.github.raw',
             f'repos/{owner}/{repo}/contents/{index_path}?ref={branch}'],
            text=True, stderr=subprocess.DEVNULL
        )
        for m in CDN_PAT.findall(raw_html):
            cdns.add(m)
    except Exception:
        pass

    return files, sorted(cdns)


def priority_of(category: str) -> tuple:
    # 1 = Games (incl. AI Jam), 2 = Maggie, 3 = Solar System, 4 = FFC, 5 = Projects/School/Tools
    if category in ('games', 'ai-jam'):
        return (1, 'games')
    if category == 'maggie':
        return (2, 'maggie')
    if category == 'ffc':
        return (4, 'ffc')
    return (5, 'other')


def main():
    sites_json = subprocess.check_output(['node', '-e', """
const fs = require('fs'), vm = require('vm');
const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync('llc-sites.js', 'utf8'), ctx);
console.log(JSON.stringify(ctx.window.LLC_SITES));
"""], cwd=HUB_DIR, text=True)
    all_sites = json.loads(sites_json)

    collected = []
    total_core_bytes = 0
    total_all_bytes = 0

    for idx, s in enumerate(all_sites):
        if s.get('hidden') or s.get('category') == 'offline':
            continue
        url = s['url']
        sid = s['id']
        is_ffc_ext = url.startswith('https://rainbowroar14.github.io/')
        if not (url.startswith('/') or url.startswith('https://landrcy.github.io/') or is_ffc_ext):
            continue

        if is_ffc_ext:
            rel = url.replace('https://rainbowroar14.github.io/', '').strip('/')
            prefix = f'/ffc-app/{rel}/'
            parts = rel.split('/', 1)
            repo_name = parts[0]
            extra_sub = parts[1] if len(parts) > 1 else ''
            files, cdns = collect_github_repo(repo_name, owner='rainbowroar14', extra_subpath=extra_sub)
        else:
            rel = url.replace('https://landrcy.github.io/', '').strip('/')
            prefix = f'/{rel}/'
            hub_sub = os.path.join(HUB_DIR, rel)
            local_repo = os.path.join(BASE_DIR, rel)

            if os.path.isdir(hub_sub):
                files, cdns = collect_local_dir(hub_sub)
            else:
                local_ok = os.path.isdir(local_repo) and os.path.isfile(os.path.join(local_repo, 'index.html'))
                if local_ok:
                    files, cdns = collect_local_dir(local_repo)
                else:
                    files, cdns = collect_github_repo(rel.split('/')[0], owner='landrcy')

        files.sort(key=lambda x: (0 if x[0] == 'index.html' else 1, x[1], x[0]))
        tot_bytes = sum(sz for _, sz in files)

        core_urls = [prefix]
        media_urls = []
        core_bytes = 0
        # Include ALL images/sprites directly in core for games & picture sites <= 16MB
        # so picture-based games (Maggie TCG, LLC Cards, Quizzes, DDOM, Side-by-Side, etc.)
        # are 100% playable offline as soon as they finish syncing!
        include_all_in_core = (tot_bytes <= 16 * 1024 * 1024) and (len(files) <= 2000)

        for rel_fp, sz in files:
            full_url = prefix + url_quote_path(rel_fp)
            ext = os.path.splitext(rel_fp)[1].lower()
            if rel_fp == 'index.html':
                core_bytes += sz
                continue
            is_code = (ext in CODE_EXTS) or (ext == '.json' and sz <= 1_800_000)
            if include_all_in_core or is_code:
                core_urls.append(full_url)
                core_bytes += sz
            else:
                media_urls.append(full_url)

        core_urls = list(dict.fromkeys(core_urls))
        media_urls = list(dict.fromkeys(media_urls))

        total_core_bytes += core_bytes
        total_all_bytes += tot_bytes

        prio_num, tier = priority_of(s.get('category', 'projects'))

        note = None
        if sid in ('landry-phone', 'nexus-maze', 'ffc-online-clash', 'ffc-games'):
            note = 'multiplayer'
        elif sid == 'youtube':
            note = 'video-embed'
        elif sid in ('broward-campus-map', 'atlas'):
            note = 'map-tiles'

        # Mark ultra-heavy archives (>25MB media, e.g. RNG 145MB, PC 168MB) so bulk full-pack sync
        # downloads them LAST (and never risks blowing iOS CacheStorage quota before Games/Maggie/Solar!)
        heavy_archive = (tot_bytes - core_bytes) > 25 * 1024 * 1024

        entry_obj = {
            'id': sid,
            'title': s['title'],
            'tier': tier,
            'priority': prio_num,
            'entry': prefix,
            'core': core_urls,
            'coreKB': round(core_bytes / 1024),
            'totalKB': round(tot_bytes / 1024),
        }
        if media_urls:
            entry_obj['media'] = media_urls
        if cdns:
            entry_obj['cdns'] = cdns
        if note:
            entry_obj['note'] = note
        if heavy_archive:
            entry_obj['heavy'] = True

        # Sort within each priority tier: smaller/faster core sites first so sites come online rapidly!
        collected.append((prio_num, 1 if heavy_archive else 0, len(core_urls), idx, entry_obj))

    # Build Solar System as Priority 3 right between Maggie (2) and FFC (4)!
    sys_files, _ = collect_local_dir(os.path.join(HUB_DIR, 'system'))
    world_files, _ = collect_local_dir(os.path.join(HUB_DIR, 'world'))
    solar_urls = ['/system/'] + ['/system/' + url_quote_path(fp) for fp, _ in sys_files if fp != 'index.html']
    solar_urls += ['/world/' + url_quote_path(fp) for fp, _ in world_files]
    solar_urls = list(dict.fromkeys(solar_urls))
    solar_bytes = sum(sz for _, sz in sys_files) + sum(sz for _, sz in world_files)

    # Sort all sites strictly by: Priority (1 Games -> 2 Maggie -> 4 FFC -> 5 Other), non-heavy first, fewer files first
    collected.sort(key=lambda x: (x[0], x[1], x[2], x[3]))

    out_sites = {}
    order = []
    for prio_num, _, _, _, obj in collected:
        if prio_num > 3 and '__solar__' not in order:
            order.append('__solar__')
        out_sites[obj['id']] = obj
        order.append(obj['id'])
    if '__solar__' not in order:
        order.append('__solar__')

    manifest = {
        'version': 121,
        'generatedAt': '2026-12-25',
        'order': order,
        'solar': {
            'id': '__solar__',
            'title': 'Solar System',
            'tier': 'solar',
            'priority': 3,
            'entry': '/system/',
            'core': solar_urls,
            'coreKB': round(solar_bytes / 1024),
            'totalKB': round(solar_bytes / 1024),
        },
        'sites': out_sites,
    }

    out_path = os.path.join(HUB_DIR, 'offline-manifest.json')
    with open(out_path, 'w') as f:
        json.dump(manifest, f, separators=(',', ':'))

    print(f"Wrote {out_path} ({os.path.getsize(out_path)/1024:.1f} KB)")
    print("First 10 in priority order:", order[:10])
    solar_idx = order.index('__solar__')
    print(f"Games: {sum(1 for o in out_sites.values() if o['tier']=='games')} | Maggie: {sum(1 for o in out_sites.values() if o['tier']=='maggie')} | Solar pos: #{solar_idx+1} | FFC: {sum(1 for o in out_sites.values() if o['tier']=='ffc')} | Other: {sum(1 for o in out_sites.values() if o['tier']=='other')}")
    print(f"Core total (incl. Solar): {(total_core_bytes+solar_bytes)/1024/1024:.2f} MB | Full total: {(total_all_bytes+solar_bytes)/1024/1024:.2f} MB")


if __name__ == '__main__':
    main()
