#!/usr/bin/env python3
"""
scripts/verify_hub.py — Automated End-to-End Verification Suite for LLC Hub
Checks JS syntax, site schema & asset integrity, live rendering across
/, /newest/, /stats/, /archive/, and /youtube/, dark mode persistence,
search filtering, click tracking, performance budgets, and mobile zero-overflow.
"""
import functools
import http.server
import json
import os
import re
import socketserver
import subprocess
import sys
import threading
import time
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.environ.get("LLC_SCREENSHOT_DIR", "")

JS_FILES = [
    "llc-sites.js",
    "llc-stats.js",
    "llc-rifts.js",
    "llc-app.js",
    "stats/stats.js",
]

EXPECTED_CATS = ["Games", "Offline Arcade", "Two Week AI Game Jam", "Projects", "Maggie", "School", "Tools"]
EXPECTED_SCHOOL = {
    "sat-desmos",
    "school-todo",
    "unit4-algebra",
    "algebra-final",
    "amh2010-exam3-review",
}
EXPECTED_NEW = {
    "rng",
    "nexus-maze",
    "landry-phone",
    "cooper-city-previews",
    "obby",
    "aerialscout",
    "maggieception",
    "finlandia-minigames",
}


def run_static_checks():
    print("1) JS syntax & schema checks...")
    for rel in JS_FILES:
        subprocess.check_call(["node", "--check", rel], cwd=ROOT)

    # Load llc-sites.js and verify schema strictly
    data = json.loads(
        subprocess.check_output(
            [
                "node",
                "-e",
                """
                const fs = require('fs'), vm = require('vm');
                const ctx = { window: {} };
                vm.runInNewContext(fs.readFileSync('llc-sites.js', 'utf8'), ctx);
                console.log(JSON.stringify({
                  version: ctx.window.LLC_VERSION,
                  cats: ctx.window.LLC_CATEGORIES,
                  sites: ctx.window.LLC_SITES
                }));
                """,
            ],
            cwd=ROOT,
            text=True,
        )
    )

    version = data["version"]
    cats = data["cats"]
    sites = data["sites"]
    cat_ids = {c["id"] for c in cats}
    assert [c["title"] for c in cats] == EXPECTED_CATS, f"Category order mismatch: {cats}"

    ids = set()
    for s in sites:
        assert s.get("id") and s["id"] not in ids, f"Duplicate/missing id: {s}"
        ids.add(s["id"])
        assert s.get("title"), f"Missing title: {s['id']}"
        assert s.get("url"), f"Missing url: {s['id']}"
        assert s.get("category") in cat_ids, f"Invalid category on {s['id']}: {s.get('category')}"
        assert re.fullmatch(r"\d{4}-\d{2}-\d{2}", s.get("added", "")), f"Bad date on {s['id']}"
        if s.get("titleImg"):
            assert os.path.exists(os.path.join(ROOT, s["titleImg"])), f"Missing titleImg: {s['titleImg']}"

    school_ids = {s["id"] for s in sites if s["category"] == "school"}
    assert EXPECTED_SCHOOL.issubset(school_ids), f"Missing school sites: {EXPECTED_SCHOOL - school_ids}"
    assert EXPECTED_NEW.issubset(ids), f"Missing new sites: {EXPECTED_NEW - ids}"

    # Verify every scene referenced in llc-sites.js is handled by llc-rifts.js
    rifts_src = open(os.path.join(ROOT, "llc-rifts.js"), encoding="utf-8").read()
    supported_scenes = set(re.findall(r"case '([^']+)':", rifts_src))
    for s in sites:
        sc = s.get("scene")
        assert sc in supported_scenes, f"Site '{s['id']}' uses unhandled scene '{sc}'"

    # Verify all local asset refs in llc-rifts.js & archive/index.html exist
    for rel in ["llc-rifts.js", "archive/index.html", "llc.css"]:
        txt = open(os.path.join(ROOT, rel), encoding="utf-8").read()
        refs = set(re.findall(r"(?:world|games|favicons)/[A-Za-z0-9_./-]+\.(?:png|jpg|jpeg|webp|svg|ico)", txt))
        for r in refs:
            assert os.path.exists(os.path.join(ROOT, r)), f"Missing asset {r} referenced in {rel}"

    print(f"   PASS: V{version}, {len(sites)} sites ({sum(1 for s in sites if not s.get('hidden'))} visible, {sum(1 for s in sites if s.get('hidden'))} hidden), 0 broken scenes/assets.")
    return data


def shield_svg(val):
    return f'<svg xmlns="http://www.w3.org/2000/svg"><text>c</text><text>c</text><text>{val}</text><text>{val}</text></svg>'


def run_browser_checks(data):
    version = data["version"]
    visible_count = sum(1 for s in data["sites"] if not s.get("hidden"))
    total_count = len(data["sites"])

    class QuietHandler(http.server.SimpleHTTPRequestHandler):
        def log_message(self, format, *args):
            pass

    httpd = socketserver.ThreadingTCPServer(("127.0.0.1", 0), functools.partial(QuietHandler, directory=ROOT))
    port = httpd.server_address[1]
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{port}"
    errors = []

    mock_global = {
        "site-liep": 148,
        "site-algebra-final": 64,
        "site-obby": 52,
        "site-finlandia-minigames": 45,
        "site-the-void": 39,
        "site-maggieception": 31,
        "site-aerialscout": 24,
        "site-amh2010-exam3-review": 19,
        "hub-visits": 320,
        "theme-toggles": 42,
    }

    shorts_json_path = os.path.join(ROOT, "youtube", "shorts.json")
    shorts_body = open(shorts_json_path, encoding="utf-8").read() if os.path.exists(shorts_json_path) else '{"updated":0,"llc":[],"ffc":[]}'

    def route_common(page, online_stats=True):
        page.route("https://fonts.googleapis.com/**", lambda r: r.fulfill(status=200, content_type="text/css", body=""))
        page.route("https://fonts.gstatic.com/**", lambda r: r.fulfill(status=200, body=b""))
        page.route("https://raw.githubusercontent.com/**", lambda r: r.fulfill(status=200, content_type="application/json", body=shorts_body))
        if online_stats:
            def handle_api(route):
                url = route.request.url
                if "/status" in url:
                    route.fulfill(status=200, content_type="application/json", body='{"status":"operational"}')
                    return
                m = re.search(r"/(?:get|hit)/landrcy-llc-v1-([^/?]+)", url)
                key = m.group(1) if m else ""
                val = mock_global.get(key, 0)
                if "/shield" in url:
                    route.fulfill(status=200, content_type="image/svg+xml", body=shield_svg(val))
                else:
                    route.fulfill(status=200, content_type="application/json", body=json.dumps({"key": key, "value": val}))
            page.route("https://countapi.mileshilliard.com/**", handle_api)
        else:
            page.route("https://countapi.mileshilliard.com/**", lambda r: r.fulfill(status=503, body="offline"))

    try:
        with sync_playwright() as p:
            b = p.chromium.launch(headless=True, args=["--disable-dev-shm-usage", "--disable-gpu"])

            # --- A. Desktop Home (/), Perf, Filter, Dark Mode, Click Tracking, Hidden Vault ---
            print("2) Testing Desktop / (perf, layout, filter, dark mode, clicks, vault)...")
            ctx = b.new_context(viewport={"width": 1280, "height": 900})
            pg = ctx.new_page()
            route_common(pg, online_stats=True)
            pg.on("pageerror", lambda e: errors.append(f"home pageerror: {e}"))
            pg.on("console", lambda m: errors.append(f"home console.{m.type}: {m.text}") if m.type == "error" else None)

            t0 = time.time()
            pg.goto(f"{base}/", wait_until="load")
            pg.wait_for_selector(".rift-card", timeout=10000)
            load_ms = round((time.time() - t0) * 1000)

            perf = pg.evaluate("""() => new Promise(resolve => {
                const times = []; let last = performance.now(); let n = 0;
                function step(now) {
                    times.push(now - last); last = now;
                    if (++n < 28) requestAnimationFrame(step);
                    else {
                        const avg = times.reduce((a,b)=>a+b,0)/times.length;
                        const cs = Array.from(document.querySelectorAll('canvas'));
                        const mp = cs.reduce((s,c)=>s+c.width*c.height,0)/1e6;
                        const sized = cs.filter(c=>c.width>1).length;
                        const imgs = Array.from(document.querySelectorAll('img'));
                        const brokenImgs = imgs.filter(i=>!i.complete || i.naturalWidth===0).map(i=>i.src);
                        const cards = Array.from(document.querySelectorAll('.rift-card'));
                        const overflows = [];
                        for (const card of cards) {
                            const pr = card.querySelector('.rift-portal').getBoundingClientRect();
                            const tl = card.querySelector('.rift-title-layer > *');
                            if (tl) {
                                const tr = tl.getBoundingClientRect();
                                if (tr.width > pr.width - 8 || tr.height > pr.height - 4) {
                                    overflows.push({id: card.dataset.siteId, tw: Math.round(tr.width), pw: Math.round(pr.width)});
                                }
                            }
                        }
                        resolve({
                            avgFrameMs: +avg.toFixed(1),
                            fps: Math.round(1000/Math.max(1,avg)),
                            canvasMP: +mp.toFixed(2),
                            sizedInitial: sized,
                            cards: cards.length,
                            brokenImgs,
                            overflows,
                            version: document.querySelector('#total-count')?.textContent,
                            scrollW: document.documentElement.scrollWidth,
                            clientW: document.documentElement.clientWidth,
                        });
                    }
                }
                requestAnimationFrame(step);
            })""")
            print(f"   DESKTOP /: load={load_ms}ms | {perf}")
            assert perf["cards"] == visible_count, perf
            assert perf["brokenImgs"] == [], perf
            assert perf["overflows"] == [], perf
            assert perf["scrollW"] <= perf["clientW"], perf
            assert perf["canvasMP"] < 0.6, perf
            assert perf["avgFrameMs"] < 34.0, f"Frame time too slow (drop-shadow thrash?): {perf}"
            assert perf["version"] == f"V{version}", perf
            if OUT:
                pg.screenshot(path=os.path.join(OUT, "v91_home_light.png"))

            # Test quick filter input
            pg.fill("#hub-search", "alg")
            pg.wait_for_timeout(80)
            filtered = pg.locator(".rift-card:visible").count()
            assert filtered >= 2, f"Expected at least 2 algebra cards, got {filtered}"
            pg.fill("#hub-search", "")
            pg.wait_for_timeout(80)
            assert pg.locator(".rift-card:visible").count() == visible_count

            # Test click recording without leaving page
            pg.evaluate("document.addEventListener('click', e => { if (e.target.closest('a.rift-card')) e.preventDefault(); });")
            pg.click('a.rift-card[data-site-id="liep"]')
            pg.click('a.rift-card[data-site-id="obby"]')
            rec = pg.evaluate("() => JSON.parse(localStorage.getItem('llc-stats-v1'))")
            assert rec["clicks"]["liep"] == 1 and rec["clicks"]["obby"] == 1, rec

            # Toggle dark mode + verify atomic background, School/Maggie/Tools sections & Hidden vault
            pg.click("#theme-toggle")
            pg.evaluate("document.activeElement?.blur()")
            pg.mouse.move(10, 10)
            pg.wait_for_timeout(80)
            assert pg.evaluate("document.documentElement.dataset.theme") == "dark"
            bg_rgb = pg.evaluate("getComputedStyle(document.body).backgroundColor")
            assert bg_rgb == "rgb(12, 13, 16)", f"Dark background did not switch atomically: {bg_rgb}"
            if OUT:
                pg.screenshot(path=os.path.join(OUT, "v91_home_dark.png"))
                for sec_id in ("projects", "maggie", "school", "tools"):
                    loc = pg.locator(f'section[aria-labelledby="cat-{sec_id}"]')
                    loc.scroll_into_view_if_needed()
                    pg.wait_for_timeout(140)
                    loc.screenshot(path=os.path.join(OUT, f"v91_{sec_id}_dark.png"))

            # Hidden vault opens
            pg.locator(".hidden-vault-trigger").scroll_into_view_if_needed()
            pg.click(".hidden-vault-trigger")
            assert pg.evaluate("!document.querySelector('.hidden-vault-panel').hidden")

            # Double reload survives with dark mode preserved
            pg.reload(wait_until="load")
            pg.reload(wait_until="load")
            assert pg.evaluate("document.documentElement.dataset.theme") == "dark"

            # --- B. /newest/ ---
            print("3) Testing /newest/ (ordering & new sites at top)...")
            pg.goto(f"{base}/newest/", wait_until="load")
            pg.wait_for_selector(".rift-card", timeout=10000)
            pg.wait_for_timeout(150)
            top_ids = pg.evaluate("() => Array.from(document.querySelectorAll('.rift-card')).slice(0,5).map(a=>a.dataset.siteId)")
            print("   NEWEST TOP 5:", top_ids)
            date_by_id = {s["id"]: s.get("added", "") for s in data["sites"]}
            top_dates = [date_by_id.get(sid, "") for sid in top_ids]
            assert top_dates == sorted(top_dates, reverse=True), f"Newest page not sorted newest-first: {list(zip(top_ids, top_dates))}"
            max_date = max(s.get("added", "") for s in data["sites"] if not s.get("hidden"))
            assert top_dates and top_dates[0] == max_date, f"Top item date {top_dates[:1]} != max date {max_date}"
            if OUT:
                pg.screenshot(path=os.path.join(OUT, "v91_newest_dark.png"))

            # --- C. /stats/ ---
            print("4) Testing /stats/ (Everyone/You, filters, timeline tooltip, reset)...")
            pg.goto(f"{base}/stats/", wait_until="domcontentloaded")
            pg.wait_for_function("document.querySelector('#sync-dot')?.classList.contains('is-live')", timeout=10000)
            pg.wait_for_timeout(150)
            s_info = pg.evaluate("""() => ({
                totalClicks: document.querySelector('#kpi-total-clicks')?.textContent,
                leader: document.querySelector('#kpi-leader')?.textContent,
                catalog: document.querySelector('#kpi-catalog')?.textContent,
                firstRow: document.querySelector('.lb-row .lb-name')?.textContent,
                firstBarWidth: Math.round(document.querySelector('.lb-row .lb-bar-fill')?.getBoundingClientRect().width || 0),
                donutCats: Array.from(document.querySelectorAll('#donut-legend .legend-name')).map(e=>e.textContent),
                almanacCards: document.querySelectorAll('.almanac-card').length,
                version: document.querySelector('#total-count')?.textContent,
            })""")
            print("   STATS LIVE:", s_info)
            assert s_info["leader"] == "liep.io", s_info
            assert s_info["firstBarWidth"] > 100, f"Leaderboard bar did not paint! {s_info}"
            assert s_info["catalog"] == f"{total_count} worlds", s_info
            assert s_info["donutCats"] == EXPECTED_CATS, s_info
            assert s_info["version"] == f"V{version}", s_info
            if OUT:
                pg.screenshot(path=os.path.join(OUT, "v91_stats_dark.png"), full_page=True)

            # Switch to light mode on /stats/
            pg.click("#theme-toggle")
            pg.evaluate("document.activeElement?.blur()")
            pg.wait_for_timeout(80)
            if OUT:
                pg.screenshot(path=os.path.join(OUT, "v91_stats_light.png"), full_page=True)

            # Hover timeline peak (Nov 28)
            tl_hits = pg.locator("[data-tl-hit]")
            found_nov28 = False
            for idx in range(tl_hits.count()):
                if "Nov 28" in (tl_hits.nth(idx).get_attribute("aria-label") or ""):
                    tl_hits.nth(idx).hover()
                    pg.wait_for_timeout(80)
                    txt = pg.locator("#timeline-tooltip").text_content() or ""
                    assert "+9 worlds" in txt, txt
                    found_nov28 = True
                    break
            assert found_nov28, "Nov 28 peak missing from timeline"

            # Scope switch & Reset
            pg.click("#scope-local")
            assert pg.locator("#kpi-total-clicks").text_content() == "2"
            pg.click("#btn-reset-local")
            pg.click("#btn-reset-local")
            assert pg.locator("#kpi-total-clicks").text_content() == "0"

            # --- D. /archive/ & /youtube/ ---
            print("5) Testing /archive/ & /youtube/...")
            pg.goto(f"{base}/archive/", wait_until="domcontentloaded")
            assert pg.locator("#total-count").text_content() == f"V{version}"
            pg.goto(f"{base}/youtube/", wait_until="domcontentloaded")
            pg.wait_for_timeout(200)
            ctx.close()

            # --- E. Mobile 390x844 ---
            print("6) Testing Mobile 390x844 (/, /stats/)...")
            mctx = b.new_context(viewport={"width": 390, "height": 844}, reduced_motion="reduce")
            mctx.add_init_script("localStorage.setItem('llc-theme', 'dark');")
            mp = mctx.new_page()
            route_common(mp, online_stats=True)
            mp.on("pageerror", lambda e: errors.append(f"mobile pageerror: {e}"))
            mp.on("console", lambda m: errors.append(f"mobile console.{m.type}: {m.text}") if m.type == "error" else None)

            mp.goto(f"{base}/", wait_until="load")
            mp.wait_for_selector(".rift-card", timeout=10000)
            mob = mp.evaluate("""() => {
                const btn = document.querySelector('#theme-toggle').getBoundingClientRect();
                const title = document.querySelector('.site-title').getBoundingClientRect();
                const overlap = !(btn.right < title.left || btn.left > title.right || btn.bottom < title.top || btn.top > title.bottom);
                const overflows = [];
                for (const card of document.querySelectorAll('.rift-card')) {
                    const pr = card.querySelector('.rift-portal').getBoundingClientRect();
                    const tl = card.querySelector('.rift-title-layer > *');
                    if (tl) {
                        const tr = tl.getBoundingClientRect();
                        if (tr.width > pr.width - 4) overflows.push({id: card.dataset.siteId, tw: Math.round(tr.width), pw: Math.round(pr.width)});
                    }
                }
                return { scrollW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth, overlap, overflows };
            }""")
            print("   MOBILE /:", mob)
            assert mob["scrollW"] <= mob["clientW"] and not mob["overlap"] and mob["overflows"] == [], mob
            if OUT:
                mp.screenshot(path=os.path.join(OUT, "v91_mobile_home_dark.png"))

            mp.goto(f"{base}/stats/", wait_until="domcontentloaded")
            mp.wait_for_function("document.querySelector('#sync-dot')?.classList.contains('is-live')", timeout=10000)
            mob_s = mp.evaluate("() => ({ scrollW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth })")
            assert mob_s["scrollW"] <= mob_s["clientW"], mob_s
            if OUT:
                mp.screenshot(path=os.path.join(OUT, "v91_mobile_stats_dark.png"))
            mctx.close()
            b.close()
    finally:
        httpd.shutdown()

    assert not errors, f"Console/page errors: {errors}"
    print("ALL VERIFICATION CHECKS PASSED WITH ZERO ERRORS!")


if __name__ == "__main__":
    d = run_static_checks()
    run_browser_checks(d)
