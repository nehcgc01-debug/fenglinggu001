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
    page.set_default_timeout(9000)
    page.locator('[data-mode-start=story]').click()
    while page.locator('.scene').count():page.locator('.scene').click()
    page.keyboard.press('Space')
    def key(k):page.keyboard.press(str(k))
    def click(s):page.locator(s).first.click()
    assert page.locator('#tools button').count()==7
    key(5)
    assert page.locator('#options [data-mode]').count()==5
    key(9)
    assert page.locator('#tools .active').get_attribute('aria-label')=='蓝图'
    click('[data-mode=bridge]')
    page.mouse.click(280,400)
    click('#village')
    assert '把材料留给木桥' in page.locator('dialog').inner_text()
    click('#panel [data-action=close]')
    key(6)
    click('[data-send=dream]')
    assert '托梦 ·' in page.locator('#thinking').inner_text()
    key(7)
    click('[data-send=whisper]')
    assert '风语 ·' in page.locator('#thinking').inner_text()
    key(1)
    key(2)
    assert page.locator('#tools .active').get_attribute('aria-label')=='观察'
    assert not errors,errors
    print('story seven tools, bridge, dream and whisper, rain, locked shortcuts OK')
    page = ctx.new_page()
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.set_content(Path('dist-single/windvale.html').read_text())
    click('[data-mode-start=sandbox]')
    assert page.locator('#tools button').count()==9
    key(9)
    assert '清除' in page.locator('#tools .active').inner_text()
    assert not errors,errors
    print('sandbox shortcuts OK')
    browser.close()
