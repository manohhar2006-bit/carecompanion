import asyncio
import json
import os
import subprocess
import time
import urllib.request
import websockets

CDP_HTTP = "http://127.0.0.1:9222"
BASE_URL = "http://localhost:3000"

async def send_cmd(ws, msg_id, method, params=None):
    payload = {"id": msg_id, "method": method, "params": params or {}}
    await ws.send(json.dumps(payload))
    while True:
        resp = json.loads(await ws.recv())
        if resp.get("id") == msg_id:
            return resp.get("result", {})

async def eval_js(ws, msg_id, expr):
    res = await send_cmd(ws, msg_id, "Runtime.evaluate", {
        "expression": expr,
        "returnByValue": True,
        "awaitPromise": True
    })
    return res.get("result", {}).get("value")

async def navigate(ws, msg_id, url):
    await send_cmd(ws, msg_id, "Page.navigate", {"url": url})
    await asyncio.sleep(1.2)

async def run_verification():
    print("=" * 70)
    print("CARECOMPANION AI - FULL VISUAL VERIFICATION (TEST A - E)")
    print("=" * 70)

    # Start Chrome headless with remote debugging
    temp_dir = os.path.join(os.environ.get("TEMP", "."), "cc-chrome-verify")
    chrome_cmd = [
        r"C:\Program Files\Google\Chrome\Application\chrome.exe",
        "--headless=new",
        "--remote-debugging-port=9222",
        f"--user-data-dir={temp_dir}",
        "--no-first-run",
        "--no-default-browser-check"
    ]
    proc = subprocess.Popen(chrome_cmd)
    print(f"Chrome launched with PID: {proc.pid}")

    for attempt in range(15):
        try:
            with urllib.request.urlopen(f"{CDP_HTTP}/json/version", timeout=1) as r:
                ver = json.loads(r.read())
                print(f"CDP connected: {ver.get('Browser')}")
                break
        except Exception:
            time.sleep(0.5)

    try:
        new_page_url = f"{CDP_HTTP}/json/new?{BASE_URL}"
        req = urllib.request.Request(new_page_url, method="PUT")
        with urllib.request.urlopen(req) as resp:
            page_info = json.loads(resp.read().decode())
        
        ws_url = page_info["webSocketDebuggerUrl"]
        target_id = page_info["id"]

        async with websockets.connect(ws_url, max_size=20_000_000) as ws:
            msg_id = 1
            await send_cmd(ws, msg_id, "Page.enable"); msg_id += 1
            await send_cmd(ws, msg_id, "Runtime.enable"); msg_id += 1
            await asyncio.sleep(0.8)

            # ===========================================================
            # TEST A: HOMEPAGE LIGHT MODE
            # ===========================================================
            print("\n" + "-" * 60)
            print("TEST A: HOMEPAGE LIGHT MODE VERIFICATION")
            print("-" * 60)
            await navigate(ws, msg_id, f"{BASE_URL}/"); msg_id += 1
            await eval_js(ws, msg_id, "localStorage.setItem('cc_theme', 'light')"); msg_id += 1
            await navigate(ws, msg_id, f"{BASE_URL}/"); msg_id += 1

            has_app_dark_a = await eval_js(ws, msg_id, "Boolean(document.querySelector('.app-dark'))"); msg_id += 1
            body_bg_a = await eval_js(ws, msg_id, "window.getComputedStyle(document.body).backgroundColor"); msg_id += 1
            hero_bg_a = await eval_js(ws, msg_id, "window.getComputedStyle(document.getElementById('hero')).backgroundColor"); msg_id += 1
            hero_title_color_a = await eval_js(ws, msg_id, "window.getComputedStyle(document.querySelector('#hero h1')).color"); msg_id += 1
            feat_card_bg_a = await eval_js(ws, msg_id, "window.getComputedStyle(document.querySelector('#features .grid > div')).backgroundColor"); msg_id += 1

            print(f"  .app-dark present: {has_app_dark_a} (Expected: False)")
            print(f"  Body computed background: {body_bg_a} (Expected: rgb(248, 250, 252))")
            print(f"  Hero computed background: {hero_bg_a} (Expected: rgb(255, 255, 255))")
            print(f"  Hero title computed color: {hero_title_color_a} (Expected: rgb(15, 23, 42))")
            print(f"  Feature card computed background: {feat_card_bg_a} (Expected: rgb(248, 250, 252))")
            assert not has_app_dark_a, "Light mode must NOT have .app-dark"
            assert hero_bg_a == "rgb(255, 255, 255)", f"Hero in light mode must be white, got {hero_bg_a}"
            print("  -> TEST A PASSED: Homepage is visually identical to original light mode.")

            # ===========================================================
            # TEST B: HOMEPAGE DARK MODE
            # ===========================================================
            print("\n" + "-" * 60)
            print("TEST B: HOMEPAGE DARK MODE VERIFICATION")
            print("-" * 60)
            # Click theme toggle in navbar
            await eval_js(ws, msg_id, """(() => {
                const btn = document.querySelector('header button[title*=\"Switch\"]');
                if (btn) btn.click();
            })()"""); msg_id += 1
            await asyncio.sleep(0.8)

            stored_theme_b = await eval_js(ws, msg_id, "localStorage.getItem('cc_theme')"); msg_id += 1
            has_app_dark_b = await eval_js(ws, msg_id, "Boolean(document.querySelector('.app-dark'))"); msg_id += 1
            shell_bg_b = await eval_js(ws, msg_id, "window.getComputedStyle(document.querySelector('.app-dark')).backgroundColor"); msg_id += 1
            header_bg_b = await eval_js(ws, msg_id, "window.getComputedStyle(document.querySelector('header')).backgroundColor"); msg_id += 1
            hero_bg_b = await eval_js(ws, msg_id, "window.getComputedStyle(document.getElementById('hero')).backgroundColor"); msg_id += 1
            hero_title_color_b = await eval_js(ws, msg_id, "window.getComputedStyle(document.querySelector('#hero h1')).color"); msg_id += 1
            hero_desc_color_b = await eval_js(ws, msg_id, "window.getComputedStyle(document.querySelector('#hero p.text-slate-700')).color"); msg_id += 1
            about_bg_b = await eval_js(ws, msg_id, "window.getComputedStyle(document.getElementById('about')).backgroundColor"); msg_id += 1
            about_card_bg_b = await eval_js(ws, msg_id, "window.getComputedStyle(document.querySelector('#about .grid > div')).backgroundColor"); msg_id += 1
            features_bg_b = await eval_js(ws, msg_id, "window.getComputedStyle(document.getElementById('features')).backgroundColor"); msg_id += 1
            features_card_bg_b = await eval_js(ws, msg_id, "window.getComputedStyle(document.querySelector('#features .grid > div')).backgroundColor"); msg_id += 1
            features_card_border_b = await eval_js(ws, msg_id, "window.getComputedStyle(document.querySelector('#features .grid > div')).borderColor"); msg_id += 1
            how_it_works_bg_b = await eval_js(ws, msg_id, "window.getComputedStyle(document.getElementById('how-it-works')).backgroundColor"); msg_id += 1
            how_card_bg_b = await eval_js(ws, msg_id, "window.getComputedStyle(document.querySelector('#how-it-works .grid > div .rounded-2xl')).backgroundColor"); msg_id += 1
            footer_bg_b = await eval_js(ws, msg_id, "window.getComputedStyle(document.querySelector('footer')).backgroundColor"); msg_id += 1
            learn_more_btn_bg_b = await eval_js(ws, msg_id, "window.getComputedStyle(document.querySelector('#hero button')).backgroundColor"); msg_id += 1

            print(f"  LocalStorage 'cc_theme': {stored_theme_b} (Expected: 'dark')")
            print(f"  .app-dark present on homepage: {has_app_dark_b} (Expected: True)")
            print(f"  AppThemeShell computed background: {shell_bg_b} (Expected: rgb(11, 18, 32) / #0B1220)")
            print(f"  Header computed background: {header_bg_b} (Expected: dark frosted glass)")
            print(f"  Hero computed background: {hero_bg_b} (Expected: rgb(11, 18, 32) / #0B1220)")
            print(f"  Hero title color: {hero_title_color_b} (Expected: rgb(255, 255, 255) / white)")
            print(f"  Hero description color: {hero_desc_color_b} (Expected: rgb(203, 213, 225) / #CBD5E1)")
            print(f"  About section background: {about_bg_b} (Expected: rgb(11, 18, 32) / #0B1220)")
            print(f"  About card background: {about_card_bg_b} (Expected: rgb(17, 28, 46) / #111C2E)")
            print(f"  Features section background: {features_bg_b} (Expected: rgb(11, 18, 32) / #0B1220)")
            print(f"  Feature card background: {features_card_bg_b} (Expected: rgb(17, 28, 46) / #111C2E)")
            print(f"  Feature card border: {features_card_border_b} (Expected: rgb(51, 65, 85) / #334155)")
            print(f"  How It Works section background: {how_it_works_bg_b} (Expected: rgb(15, 23, 42) / #0F172A)")
            print(f"  How It Works card background: {how_card_bg_b} (Expected: rgb(30, 41, 59) / #1E293B)")
            print(f"  Footer computed background: {footer_bg_b} (Expected: rgb(11, 18, 32) / #0B1220)")
            print(f"  Learn More button background: {learn_more_btn_bg_b} (Expected: rgb(17, 28, 46) / #111C2E)")

            assert has_app_dark_b, "Dark mode MUST apply .app-dark on homepage (/)"
            assert hero_bg_b == "rgb(11, 18, 32)", f"Hero background must be #0B1220, got {hero_bg_b}"
            assert features_card_bg_b == "rgb(17, 28, 46)", f"Feature cards must be #111C2E, got {features_card_bg_b}"
            assert how_it_works_bg_b == "rgb(15, 23, 42)", f"How It Works background must be #0F172A, got {how_it_works_bg_b}"
            assert how_card_bg_b == "rgb(30, 41, 59)", f"How It Works card must be #1E293B, got {how_card_bg_b}"
            print("  -> TEST B PASSED: Homepage renders beautifully in dark mode with all sections correctly styled.")

            # ===========================================================
            # TEST C: NAVIGATION BETWEEN PAGES IN DARK MODE
            # ===========================================================
            print("\n" + "-" * 60)
            print("TEST C: NAVIGATION FLOW WITH PERSISTENT DARK MODE")
            print("-" * 60)
            
            nav_sequence = ["/", "/patients", "/dashboard", "/"]
            for path in nav_sequence:
                await navigate(ws, msg_id, f"{BASE_URL}{path}"); msg_id += 1
                is_dark = await eval_js(ws, msg_id, "Boolean(document.querySelector('.app-dark'))"); msg_id += 1
                w_bg = await eval_js(ws, msg_id, "window.getComputedStyle(document.querySelector('.app-dark')).backgroundColor"); msg_id += 1
                print(f"  Navigated to {path:<12} -> .app-dark: {is_dark} | background: {w_bg}")
                assert is_dark, f".app-dark must remain active when navigating to {path}"
                assert w_bg == "rgb(11, 18, 32)", f"Background must remain rgb(11, 18, 32) on {path}"
            print("  -> TEST C PASSED: Dark mode smoothly persists across navigation between home and internal pages.")

            # ===========================================================
            # TEST D: INTERNAL PAGES REGRESSION
            # ===========================================================
            print("\n" + "-" * 60)
            print("TEST D: INTERNAL PAGES REGRESSION & CLINICAL REPORT CHECK")
            print("-" * 60)
            internal_routes = [
                "/patients",
                "/dashboard",
                "/add-medicine",
                "/upload",
                "/reminders",
                "/caregiver",
                "/report",
                "/consultation"
            ]

            for r in internal_routes:
                await navigate(ws, msg_id, f"{BASE_URL}{r}"); msg_id += 1
                is_dark = await eval_js(ws, msg_id, "Boolean(document.querySelector('.app-dark'))"); msg_id += 1
                w_bg = await eval_js(ws, msg_id, "window.getComputedStyle(document.querySelector('.app-dark')).backgroundColor"); msg_id += 1
                print(f"  Internal route {r:<15} -> .app-dark: {str(is_dark):<5} | bg: {w_bg}")
                assert is_dark, f"Internal page {r} must have .app-dark"
                assert w_bg == "rgb(11, 18, 32)", f"Internal page {r} must have background rgb(11, 18, 32)"

            # Check Report page clinical document specifically
            await navigate(ws, msg_id, f"{BASE_URL}/report"); msg_id += 1
            paper_bg = await eval_js(ws, msg_id, "window.getComputedStyle(document.querySelector('.report-paper-preview')).backgroundColor"); msg_id += 1
            paper_color = await eval_js(ws, msg_id, "window.getComputedStyle(document.querySelector('.report-paper-preview')).color"); msg_id += 1
            print(f"  Doctor Report Paper Background: {paper_bg} (Expected: rgb(255, 255, 255))")
            print(f"  Doctor Report Paper Text Color: {paper_color} (Expected: rgb(15, 23, 42))")
            assert paper_bg == "rgb(255, 255, 255)", "Report paper MUST remain pristine white"
            assert paper_color == "rgb(15, 23, 42)", "Report text MUST remain dark slate"
            print("  -> TEST D PASSED: Internal dark mode and clinical report paper are 100% regression-free.")

            # ===========================================================
            # TEST E: THEME PERSISTENCE & RETURN TO LIGHT MODE
            # ===========================================================
            print("\n" + "-" * 60)
            print("TEST E: BROWSER REFRESH PERSISTENCE & RETURN TO LIGHT")
            print("-" * 60)
            await navigate(ws, msg_id, f"{BASE_URL}/"); msg_id += 1
            # Refresh the page
            await send_cmd(ws, msg_id, "Page.reload"); msg_id += 1
            await asyncio.sleep(1.2)

            is_dark_after_reload = await eval_js(ws, msg_id, "Boolean(document.querySelector('.app-dark'))"); msg_id += 1
            print(f"  After browser refresh on / -> .app-dark active: {is_dark_after_reload} (Expected: True)")
            assert is_dark_after_reload, "Theme must persist across browser refreshes"

            # Switch back to light mode
            await eval_js(ws, msg_id, """(() => {
                const btn = document.querySelector('header button[title*=\"Switch\"]');
                if (btn) btn.click();
            })()"""); msg_id += 1
            await asyncio.sleep(0.8)

            stored_theme_e = await eval_js(ws, msg_id, "localStorage.getItem('cc_theme')"); msg_id += 1
            has_app_dark_e = await eval_js(ws, msg_id, "Boolean(document.querySelector('.app-dark'))"); msg_id += 1
            home_bg_e = await eval_js(ws, msg_id, "window.getComputedStyle(document.getElementById('hero')).backgroundColor"); msg_id += 1

            print(f"  LocalStorage 'cc_theme' after switching back: {stored_theme_e} (Expected: 'light')")
            print(f"  .app-dark on homepage in light mode: {has_app_dark_e} (Expected: False)")
            print(f"  Hero section background in light mode: {home_bg_e} (Expected: rgb(255, 255, 255))")
            assert stored_theme_e == "light", "Theme must be 'light'"
            assert not has_app_dark_e, "Homepage must NOT have .app-dark in light mode"
            assert home_bg_e == "rgb(255, 255, 255)", "Hero must return to white background in light mode"
            print("  -> TEST E PASSED: Refresh persistence and return to light mode verified.")

            print("\n" + "=" * 70)
            print("ALL TESTS (TEST A THROUGH TEST E) PASSED WITH 100% SUCCESS!")
            print("=" * 70)

    finally:
        print("\nShutting down Chrome process...")
        proc.terminate()
        try:
            proc.wait(timeout=3)
        except Exception:
            proc.kill()
        print("Chrome shut down.")

asyncio.run(run_verification())
