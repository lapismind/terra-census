"""Exercise the game controls and reward dialog at compact viewport sizes."""

import argparse
import json
import os
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


def open_game(browser, url, width, height, *, pending=None, desktop=False):
    page = browser.new_page(
        viewport={'width': width, 'height': height}, is_mobile=not desktop, has_touch=not desktop,
    )
    inventory = {'all-1': 3, 'all-5': 3, 'all-10': 2}
    save = {'v': 1, 'inv': inventory, 'selectedOffer': 'all-10',
            'muted': True, 'pending': pending or {}}
    page.add_init_script(f"localStorage.setItem('terra-census:v1', JSON.stringify({json.dumps(save)}))")
    page.goto(f'{url}/?force=UR')
    page.wait_for_load_state('networkidle')
    return page


def assert_no_horizontal_scroll(page):
    assert page.evaluate('document.documentElement.scrollWidth === document.documentElement.clientWidth')


def assert_above_nav(page, control):
    control.evaluate('(el) => el.scrollIntoView({ block: "center", inline: "nearest" })')
    box = control.bounding_box()
    bottom = page.get_by_role('navigation', name='主导航').bounding_box()
    assert box['y'] + box['height'] <= bottom['y'] + 1, (box, bottom)
    control.click(trial=True)


def navigation_and_stack(browser, url, width, height):
    page = open_game(browser, url, width, height)
    assert_no_horizontal_scroll(page)
    expect(page.get_by_role('button', name='公招', exact=False)).to_be_in_viewport(ratio=1)
    bag = page.locator('.strip .bag').last
    assert_above_nav(page, bag)
    page.get_by_role('button', name='说明与概率').click()
    help_panel = page.get_by_role('dialog', name='说明与概率')
    expect(help_panel).to_be_in_viewport(ratio=1)
    help_panel.get_by_text('明日方舟非官方同人作品', exact=False).scroll_into_view_if_needed()
    page.get_by_role('button', name='说明与概率').click()
    page.get_by_role('button', name='设置').click()
    expect(page.get_by_role('dialog', name='设置').get_by_role('checkbox').last).to_be_in_viewport(ratio=1)
    page.get_by_role('button', name='设置').click()

    page.locator('.bigbag').press('Enter')
    page.get_by_role('button', name='全部', exact=True).click()
    expect(page.locator('.sum-grid .sc')).to_have_count(10)
    detail_button = page.locator('.sum-grid .sc').first
    detail_button.click()
    detail = page.get_by_role('dialog')
    expect(detail.get_by_role('button', name='关闭')).to_be_in_viewport(ratio=1)
    detail.get_by_role('button', name='导出长图').click(trial=True)
    detail.get_by_role('button', name='关闭').click()
    for name in ('返回', '再寻访一次'):
        assert_above_nav(page, page.get_by_role('button', name=name, exact=True))
    page.get_by_role('button', name='图鉴').click()
    page.get_by_role('button', name='好友分享').click()
    assert_no_horizontal_scroll(page)
    assert_above_nav(page, page.get_by_role('button', name='收下'))
    page.close()


def rewards(browser, url, width, height, *, desktop=False, output=None):
    ids = ('all-1', 'all-5', 'all-10', 'claude-1', 'rhodes-1', 'lungmen-1', 'laterano-1',
           'victoria-1', 'ursus-1', 'kazdel-1', 'sargon-1', 'iberia-1', 'columbia-1', 'higashi-1')
    page = open_game(browser, url, width, height, pending=dict.fromkeys(ids, 2), desktop=desktop)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    gift = page.get_by_role('button', name='领取升级奖励', exact=False)
    gift.click()
    dialog = page.get_by_role('dialog', name='升级奖励')
    expect(dialog).to_be_in_viewport(ratio=1)
    assert dialog.bounding_box()['width'] >= min(620, width - 24) - 1
    take = dialog.get_by_role('button', name='收下', exact=False)
    expect(take).to_be_in_viewport(ratio=1)
    grid = dialog.locator('.grid')
    assert grid.locator('.it').count() >= 10
    if not desktop:
        assert grid.evaluate('(grid) => grid.scrollHeight > grid.clientHeight')
        grid.evaluate('(grid) => grid.scrollTop = grid.scrollHeight')
        expect(take).to_be_in_viewport(ratio=1)
    if output:
        page.wait_for_timeout(1400)
        page.screenshot(path=output / f'reward-{width}x{height}.png')
    dialog.get_by_role('button', name='关闭').click()
    expect(dialog).to_have_count(0)
    gift.click()
    take.press('Enter')
    expect(dialog).to_have_count(0)
    saved = page.evaluate("JSON.parse(localStorage.getItem('terra-census:v1'))")
    assert saved['pending'] == {} and saved['inv']['all-10'] == 4 and saved['packsOpened'] == 0
    assert not errors, errors
    page.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url', default='http://127.0.0.1:5180')
    parser.add_argument('--output', type=Path)
    args = parser.parse_args()
    if args.output:
        args.output.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.environ.get('TERRA_CHROMIUM'))
        try:
            for width, height in ((320, 480), (667, 375)):
                navigation_and_stack(browser, args.url, width, height)
                rewards(browser, args.url, width, height, output=args.output)
                print(f'PASS {width}x{height}')
            rewards(browser, args.url, 1050, 750, desktop=True, output=args.output)
            print('PASS desktop rewards')
        finally:
            browser.close()
