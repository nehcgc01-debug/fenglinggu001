"""Test the built HTML in isolated Chromium. Includes a real 62-second pause."""
import json
import os
from pathlib import Path
import shutil
import subprocess
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'),
        env={**os.environ, 'HOME':'/tmp', 'XDG_CACHE_HOME':'/tmp'})
    page = browser.new_page(viewport=dict(width=1366, height=768), offline=True)
    page.set_default_timeout(12000)
    errors, requests = [], []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('request', lambda r: requests.append(r.url))
    # A local intercepted URL provides a fresh storage origin even when offline.
    url = 'https://windvale.test/'
    page.route(url, lambda route: route.fulfill(path='dist-single/windvale.html', content_type='text/html; charset=utf-8'))
    page.goto(url)

    def click(selector):
        page.locator(selector).first.click()

    def read():
        while page.locator('.scene').count():
            click('.scene')

    click('[data-mode-start=story]')
    read()
    click('#settings')
    assert '关' in page.locator('[data-action=record]').inner_text()
    click('[data-action=record]')
    click('#panel [data-action=close]')
    page.wait_for_timeout(1300)
    click('.guideLine')
    click('[data-tool="1"]')
    click('[data-tool="5"]')
    click('[data-send=dream]')
    click('[data-step=bell]')
    click('[data-speed="5"]')
    click('#settings')
    click('[data-action=roster]')
    click('.leadRow')
    click('#detail [data-action=close]')
    page.keyboard.press('h')
    click('[data-tool="3"]')
    click('[data-mode=bridge]')
    page.mouse.click(280, 400)
    page.locator('.scene').wait_for()
    read()
    click('#pause')
    print('Waiting for a gap of over 60 seconds', flush=True)
    page.wait_for_timeout(62200)
    click('#settings')
    with page.expect_download() as download:
        click('[data-action=exportLog]')
    path = Path(download.value.path())
    data = json.loads(path.read_text(encoding='utf-8'))
    s = data['sessions'][0]
    assert s['first'] >= 1 and any(o['value'] == 5 for o in s['speeds'])
    assert s['gaps'][0]['to'] - s['gaps'][0]['from'] > 60
    assert all(i['status'] == 'done' for i in s['intents']) and len(s['intents']) == 3
    assert {'木1','木2'} <= {m['id'] for m in s['memories']}
    assert any(o['name'] == 'roster' for o in s['panels'])
    click('[data-action=clearLog]')
    assert page.evaluate("localStorage.getItem('windvale-local-playtest-v1')") is None
    assert '关' in page.locator('[data-action=record]').inner_text()
    assert requests == [url] and not errors, (errors, requests)
    print(subprocess.check_output(['node', 'tools/playtest-summary.mjs', str(path)], text=True))
    print('download, clear and no outbound requests OK')
    browser.close()
