"""Run after npm run build using a local Chromium and Python Playwright."""
import os
import shutil
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'),
        env={**os.environ, 'HOME': '/tmp', 'XDG_CACHE_HOME': '/tmp'})
    ctx = browser.new_context(offline=True, viewport={'width': 1366, 'height': 768})
    page = ctx.new_page()
    errors, requests = [], []
    page.on('pageerror', lambda exc: errors.append(str(exc)))
    page.on('request', lambda request: requests.append(request.url))
    page.set_content(Path('dist-single/windvale.html').read_text())
    page.locator('[data-mode-start=story]').click(timeout=8000)
    panel = page.locator('dialog.scene')
    detail = page.locator('#detail')
    assert panel.is_visible() and not detail.is_visible()
    # Exercise actual hit testing, and the guard against a captured canvas pointer.
    for event in ['pointerdown', 'pointerup']:
        page.locator('#world').dispatch_event(event, dict(pointerId=3, clientX=685, clientY=382))
    assert not detail.is_visible()
    for _ in range(2):
        if panel.is_visible():
            page.mouse.click(685,382)
    assert not panel.is_visible() and not detail.is_visible()
    page.mouse.click(685,382)
    assert detail.is_visible(), 'The control click should select the campfire'
    print('Offline HTML · scene clicks preserved selection · control click selected',detail.locator('h2').inner_text())
    assert not errors and not requests, (errors,requests)
    browser.close()
