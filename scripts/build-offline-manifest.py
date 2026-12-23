#!/usr/bin/env python3
"""
build-offline-manifest.py
Generates /offline-manifest.json for the LLC iPhone PWA (landrcy.github.io).
Inspects every same-origin site in llc-sites.js using either local repo folders
or GitHub Pages source metadata via `gh api`, producing exact served URLs split
into `core` (auto-cached silently in background so every site boots & plays
offline) and `media` (heavy image/audio packs cached on visit or 1-tap Download All).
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
    # Exclude huge single raw archives (>15MB) that would choke mobile cache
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


def collect_github_repo(repo: str):
    """Query exact GitHub Pages branch/path so we only include live served files."""
    branch = 'main'
    subpath = ''
    try:
        pg = json.loads(subprocess.check_output(
            ['gh', 'api', f'repos/landrcy/{repo}/pages'],
            text=True, stderr=subprocess.DEVNULL
        ))
        src = pg.get('source') or {}
        if src.get('branch'):
            branch = src['branch']
        if src.get('path'):
            subpath = src['path'].strip('/')
    except Exception:
        pass

    try:
        tree = json.loads(subprocess.check_output(
            ['gh', 'api', f'repos/landrcy/{repo}/git/trees/{branch}?recursive=1'],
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
        if subpath:
            if not p.startswith(subpath + '/'):
                continue
            p = p[len(subpath) + 1:]
        if should_include_file(p, sz):
            files.append((p, sz))

    # Inspect root index.html via gh api for CDN deps
    cdns = set()
    index_path = f'{subpath}/index.html'.lstrip('/')
    try:
        raw_html = subprocess.check_output(
            ['gh', 'api', '-H', 'Accept: application/vnd.github.raw',
             f'repos/landrcy/{repo}/contents/{index_path}?ref={branch}'],
            text=True, stderr=subprocess.DEVNULL
        )
        for m in CDN_PAT.findall(raw_html):
            cdns.add(m)
    except Exception:
        pass

    return files, sorted(cdns)


def main():
    sites_json = subprocess.check_output(['node', '-e', """
const fs = require('fs'), vm = require('vm');
const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync('llc-sites.js', 'utf8'), ctx);
console.log(JSON.stringify(ctx.window.LLC_SITES));
"""], cwd=HUB_DIR, text=True)
    all_sites = json.loads(sites_json)

    # Also inspect hub sub-pages (system/ solar system)
    out_sites = {}
    total_core_bytes = 0
    total_all_bytes = 0

    for s in all_sites:
        if s.get('hidden') or s.get('category') == 'offline':
            continue
        url = s['url']
        sid = s['id']
        if not (url.startswith('/') or url.startswith('https://landrcy.github.io/')):
            continue

        rel = url.replace('https://landrcy.github.io/', '').strip('/')
        prefix = f'/{rel}/'
        hub_sub = os.path.join(HUB_DIR, rel)
        local_repo = os.path.join(BASE_DIR, rel)

        files = []
        cdns = []
        if os.path.isdir(hub_sub):
            files, cdns = collect_local_dir(hub_sub)
        else:
            # Always check GitHub Pages branch first for external repos so gh-pages/dist repos are exact
            local_ok = os.path.isdir(local_repo) and os.path.isfile(os.path.join(local_repo, 'index.html'))
            if local_ok:
                files, cdns = collect_local_dir(local_repo)
            else:
                files, cdns = collect_github_repo(rel.split('/')[0])

        # Filter out non-index HTML duplicates if tiny? Keep all real served HTML/assets!
        files.sort(key=lambda x: (0 if x[0] == 'index.html' else 1, x[1], x[0]))

        tot_bytes = sum(sz for _, sz in files)
        # Partition into `core` (auto-cached silently) vs `media` (full offline pack)
        # Rule:
        # - Always include entry prefix ("/<rel>/") and all code/CSS/JS/SVG/JSON <= 1.5MB in core
        # - If total site size <= 3.5 MB and <= 140 files, include ALL its assets in core so it's 100% offline automatically!
        # - Otherwise put essential code + up to 800KB of smallest assets in core, and the rest in media.
        core_urls = [prefix]
        media_urls = []
        core_bytes = 0
        include_all_in_core = (tot_bytes <= 3.5 * 1024 * 1024) and (len(files) <= 140)

        for rel_fp, sz in files:
            full_url = prefix + url_quote_path(rel_fp)
            ext = os.path.splitext(rel_fp)[1].lower()
            is_entry = (rel_fp == 'index.html')
            is_code = (ext in CODE_EXTS) or (ext == '.json' and sz <= 1_800_000)
            if is_entry:
                # We already have prefix; also cache index.html explicitly only if needed?
                # No need to duplicate — sw.js maps /repo/ <-> /repo/index.html seamlessly!
                core_bytes += sz
                continue
            if include_all_in_core or is_code:
                core_urls.append(full_url)
                core_bytes += sz
            else:
                media_urls.append(full_url)

        # Deduplicate preserving order
        core_urls = list(dict.fromkeys(core_urls))
        media_urls = list(dict.fromkeys(media_urls))

        total_core_bytes += core_bytes
        total_all_bytes += tot_bytes

        # Classify offline note for UI clarity (never blocking, purely informative)
        note = None
        if sid in ('landry-phone', 'nexus-maze'):
            note = 'multiplayer'
        elif sid == 'youtube':
            note = 'video-embed'
        elif sid in ('broward-campus-map', 'atlas'):
            note = 'map-tiles'

        entry_obj = {
            'id': sid,
            'title': s['title'],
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

        out_sites[sid] = entry_obj
        print(f"{sid:22s} | core {len(core_urls):3d} ({core_bytes/1024:6.0f} KB) | media {len(media_urls):4d} ({(tot_bytes-core_bytes)/1024:7.0f} KB) | cdns {len(cdns)}")

    # Also include the Laverse Solar System (/system/) so the Solar tab works 100% offline!
    sys_files, sys_cdns = collect_local_dir(os.path.join(HUB_DIR, 'system'))
    sys_urls = ['/system/'] + ['/system/' + url_quote_path(fp) for fp, _ in sys_files if fp != 'index.html']
    # Include shared root world assets used by hub & solar system
    world_files, _ = collect_local_dir(os.path.join(HUB_DIR, 'world'))
    world_urls = ['/world/' + url_quote_path(fp) for fp, _ in world_files]

    manifest = {
        'version': 107,
        'generatedAt': '2026-12-23',
        'hubExtra': list(dict.fromkeys(sys_urls + world_urls)),
        'sites': out_sites,
    }

    out_path = os.path.join(HUB_DIR, 'offline-manifest.json')
    with open(out_path, 'w') as f:
        json.dump(manifest, f, separators=(',', ':'))

    print(f"\nWrote {out_path} ({os.path.getsize(out_path)/1024:.1f} KB)")
    print(f"Sites: {len(out_sites)} | Auto-Core total: {total_core_bytes/1024/1024:.2f} MB | Full Vault total: {total_all_bytes/1024/1024:.2f} MB")


if __name__ == '__main__':
    main()
