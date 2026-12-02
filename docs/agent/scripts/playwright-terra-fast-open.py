"""Run against the terra-census dev server to verify fast swipes and pack results."""

import argparse
import json
import os
from datetime import datetime

from playwright.sync_api import expect, sync_playwright


def open_page(browser, url, inventory, offer, *, route='', spread=False, now=None):
    page = browser.new_page(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    save = {'v': 1, 'inv': inventory, 'selectedOffer': offer, 'muted': True, 'spreadAll': spread}
    page.add_init_script(f"localStorage.setItem('terra-census:v1', JSON.stringify({json.dumps(save)}))")
    if now is not None:
        page.clock.set_system_time(now)
    page.goto(f'{url}/?force=UR&fake=1{route}')
    page.wait_for_load_state('networkidle')
    return page, errors


def swipe(page, *, move=True):
    box = page.locator('.bigbag').bounding_box()
    x = round(box['x'] + box['width'] * 0.94)
    y = round(box['y'] + box['height'] / 2)
    session = page.context.new_cdp_session(page)
    if move:
        session.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y}]})
        session.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': 8, 'y': y}]})
        session.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
    else:
        session.send('Input.dispatchMouseEvent', {'type': 'mousePressed', 'x': x, 'y': y, 'button': 'left', 'clickCount': 1})
        session.send('Input.dispatchMouseEvent', {'type': 'mouseReleased', 'x': 8, 'y': y, 'button': 'left', 'clickCount': 1})
    session.detach()


def close_cinematic(page):
    cinematic = page.locator('.cine')
    expect(cinematic.locator('.banner .rk')).to_have_text('UR', timeout=8000)
    name = cinematic.locator('.banner .nm')
    expect(name).not_to_be_empty()
    card_name = name.inner_text()
    expect(cinematic).to_have_class('cine l4 done', timeout=8000)
    finish_cinematic(cinematic)
    return card_name


def finish_cinematic(cinematic):
    expect(cinematic.locator('.tap')).to_have_text('点一下继续', timeout=8000)
    expect(cinematic.locator('.banner')).to_have_css('opacity', '1')
    # The card settles for another 200 ms after the name banner fades in.
    page = cinematic.page
    page.wait_for_timeout(250)
    previous = cinematic.element_handle()
    cinematic.click(position={'x': 12, 'y': 100})
    # The next cinematic can mount in the same render as this one is removed.
    page.wait_for_function('(el) => !el.isConnected', arg=previous, timeout=5000)


def assert_summary(page, count):
    expect(page.locator('.sum-grid .sc .face')).to_have_count(count)
    saved = page.evaluate("JSON.parse(localStorage.getItem('terra-census:v1'))")
    assert saved['packsOpened'] == 1 and len(saved['cards']) == count, saved
    return saved


def last_pack(browser, url):
    page, errors = open_page(browser, url, {'all-1': 1}, 'all-1')
    swipe(page)
    card_name = close_cinematic(page)
    page.get_by_role('button', name='查看结果').click()
    assert assert_summary(page, 1)['inv'] == {}
    expect(page.locator('.sum-grid').get_by_text(card_name, exact=True)).to_be_visible()
    page.get_by_role('button', name='再寻访一次').click()
    expect(page.get_by_text('包都开完了')).to_be_visible()
    assert not errors, errors
    page.close()


def switch_during_open(browser, url):
    page, errors = open_page(browser, url, {'all-1': 30, 'all-5': 1}, 'all-5')
    swipe(page)
    page.locator('.strip .bag').first.dispatch_event('click')
    expect(page.get_by_text('共 5 份档案')).to_be_visible(timeout=6000)
    page.get_by_role('button', name='全部', exact=True).click()
    assert assert_summary(page, 5)['inv'] == {'all-1': 30}
    page.get_by_role('button', name='返回', exact=True).click()
    expect(page.locator('.i-name')).to_have_text('泰拉包 ×1')
    assert not errors, errors
    page.close()


def release_position(browser, url):
    page, errors = open_page(browser, url, {'all-1': 2}, 'all-1')
    swipe(page, move=False)
    close_cinematic(page)
    page.get_by_role('button', name='查看结果').click()
    assert assert_summary(page, 1)['inv'] == {'all-1': 1}
    assert not errors, errors
    page.close()


def recruit_rollover(browser, url):
    # This batch has a three-card expedited pack.
    start = datetime.fromisoformat('2026-12-02T12:09:52+08:00')
    next_batch = datetime.fromisoformat('2026-12-02T12:10:05+08:00')
    page, errors = open_page(browser, url, {}, 'all-1', route='#gz', spread=True, now=start)
    page.locator('.strip .bag').last.click()
    expect(page.locator('.i-name')).to_contain_text('×3')
    swipe(page)
    page.clock.set_system_time(next_batch)
    expect(page.locator('.slots .slot')).to_have_count(3, timeout=6000)
    page.get_by_role('button', name='全部翻开').click()
    # A random SR+ can precede the forced UR in the spread reveal order.
    for _ in range(3):
        page.locator('.summary, .cine').first.wait_for()
        if page.locator('.summary').is_visible():
            break
        finish_cinematic(page.locator('.cine'))
    saved = assert_summary(page, 3)
    assert saved['shelfDone'] == [4] and saved['shelfWin'] == int(start.timestamp()) // 300, saved
    assert not errors, errors
    page.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url', default='http://127.0.0.1:5180')
    cases = {case.__name__: case for case in (last_pack, switch_during_open, release_position, recruit_rollover)}
    parser.add_argument('--case', choices=cases)
    args = parser.parse_args()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.environ.get('TERRA_CHROMIUM'))
        try:
            for name in [args.case] if args.case else cases:
                cases[name](browser, args.url.rstrip('/'))
                print(f'PASS {name}')
        finally:
            browser.close()
