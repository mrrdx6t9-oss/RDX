"""Optional browser integration test: python -m pip install playwright;
python -m playwright install chromium (or set CHROMIUM to an installed binary).
Runs the static deployment build. Forced finishes are integration fixtures,
not human gameplay or a full natural-timing playthrough.
"""
import functools, http.server, os, pathlib, subprocess, threading
from playwright.sync_api import sync_playwright, expect

ROOT = pathlib.Path(__file__).resolve().parents[1]
subprocess.run(['node', str(ROOT / 'scripts/build.mjs')], check=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass
server = http.server.ThreadingHTTPServer(('127.0.0.1', 0),
    functools.partial(Quiet, directory=str(ROOT / 'dist')))
threading.Thread(target=server.serve_forever, daemon=True).start()
base = f'http://127.0.0.1:{server.server_port}/'
try:
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM'),
            args=['--no-sandbox'])
        context = browser.new_context(viewport={'width': 1366, 'height': 768})
        errors = []
        def attach(page):
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.on('response', lambda r: errors.append(f'{r.status} {r.url}') if r.status >= 400 else None)
            page.on('requestfailed', lambda r: errors.append(f'failed {r.url} {r.failure}') if r.failure != 'net::ERR_ABORTED' else None)
        page = context.new_page()
        attach(page)
        page.goto(base)
        expect(page.locator('.game')).to_have_count(3)
        page.locator('#player').click()
        page.locator('#nickname').fill('Smoke Test')
        page.locator('#rename .save').click()
        page.locator('#scores').click()
        with page.expect_popup() as popup:
            page.locator('.monitor-link').click()
        monitor = popup.value
        attach(monitor)
        expect(monitor.locator('.board')).to_have_count(5)
        expect(monitor.locator('.board li')).to_have_count(25)
        page.bring_to_front()
        page.locator('#ranking .close').click()

        def launch(i):
            page.locator('.game').nth(i).click()
            return page.frame_locator('#session iframe')
        def leave():
            page.locator('#back').click()
            expect(page.locator('#session iframe')).to_have_count(0)
            expect(page.locator('#lobby')).to_be_visible()
        def check(i, score):
            expect(monitor.locator('.board').nth(i).locator('li').first).to_contain_text('Smoke Test')
            expect(monitor.locator('.board').nth(i).locator('li').first).to_contain_text(f'{score:,}')

        # Start each actual game via UI, then use known score/clock fixtures
        # and its own finish function to check the real parent-message route.
        f = launch(0)
        f.locator('#play').click()
        page.wait_for_timeout(200)
        f.locator('body').evaluate("(el)=>{points=321;start=performance.now()-45001;tick()}")
        expect(f.locator('#modal')).to_be_visible()
        check(0,321)
        leave()

        f = launch(1)
        f.locator('#start').click(timeout=20000)
        page.wait_for_timeout(250)
        f.locator('body').evaluate("(el)=>{score=654;finish()}")
        expect(f.locator('section')).to_be_visible()
        check(1,654)
        leave()

        for mode, name in enumerate(['Blitz','Adventure','Endless Survival']):
            f = launch(2)
            f.get_by_role('button',name=name,exact=True).click(timeout=20000)
            page.wait_for_timeout(300)
            f.locator('body').evaluate(f"(el)=>{{score={900+mode};finish('Smoke fixture')}}")
            expect(f.locator('section')).to_be_visible()
            check(2+mode,900+mode)
            leave()

        monitor.reload()
        for i, score in enumerate([321,654,900,901,902]):
            check(i, score)

        # Repeat handoff and ensure abort does not record a round.
        page.bring_to_front()
        page.locator('#player').click()
        page.locator('#nickname').fill('Next Player')
        page.locator('#rename .save').click()
        f=launch(0)
        f.locator('#play').click()
        f.locator('body').evaluate("(el)=>{points=777}")
        leave()
        expect(monitor.locator('.board').first.locator('li').first).to_contain_text('321')
        f=launch(0)
        f.locator('#play').click()
        f.locator('body').evaluate("(el)=>{points=888;finish()}")
        expect(monitor.locator('.board').first.locator('li').first).to_contain_text('Next Player')
        leave()
        # Responsive layout smoke checks on deployed output.
        for width,height in [(390,844),(844,390)]:
            page.set_viewport_size({'width':width,'height':height})
            monitor.set_viewport_size({'width':width,'height':height})
            expect(page.locator('.game')).to_have_count(3)
            expect(monitor.locator('.board')).to_have_count(5)
            for target in (page,monitor):
                assert target.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'), (width,height,target.url)
        assert not errors, errors
        print('PASSED: five real score-message routes, cross-tab live update, reload persistence, player handoff, abort, responsive lobby and display; no observed page errors or failed assets.')
        browser.close()
finally:
    server.shutdown()
