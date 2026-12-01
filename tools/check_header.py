#!/usr/bin/env python3
"""Sanity-check the shared site header after a build. Run from the repo root."""
import os, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
# Import constants without running main. build.py only runs main under __name__ == '__main__'.
import build

failed = []

def check(cond, msg):
    if not cond:
        failed.append(msg)

SHOP_ON = build.SHOP_LINK_ENABLED is True   # live since 2026-11-27 (Noah: "Go live with everything")

# Walk generated HTML (skip redirect stubs and the private test page if any)
skip = {'passport/index.html', 'fellow-travelers/index.html'}
headers = 0
shop_visible = 0
for p in ROOT.rglob('index.html'):
    rel = str(p.relative_to(ROOT))
    if '/.git/' in '/' + rel or rel in skip:
        continue
    t = p.read_text(encoding='utf-8', errors='replace')
    if 'data-ss-nav' not in t:
        # redirect / embed / test pages may omit the full nav
        if '<header class="top"' in t and 'data-ss-nav' not in t:
            # test statue page is brand-only; that's ok
            if 'Private test page' in t:
                continue
            failed.append(f'{rel}: has .top header but no data-ss-nav')
        continue
    headers += 1
    check('ss-nav-toggle' in t, f'{rel}: missing hamburger')
    check('ss-more-btn' in t, f'{rel}: missing More button')
    check('aria-controls="ss-nav-panel"' in t, f'{rel}: hamburger missing aria-controls')
    check('aria-expanded="false"' in t, f'{rel}: missing aria-expanded')
    check('/ss-nav.js' in t, f'{rel}: missing ss-nav.js')
    check('Proof of Walk' in t, f'{rel}: missing Proof of Walk link')
    check('>Timeline<' in t or '>Timeline</a>' in t, f'{rel}: missing Timeline link')
    check('Before you arrive' in t, f'{rel}: missing Before you arrive link')
    check('href="/shop/"' in t, f'{rel}: Shop link missing from markup')
    # Shop must be hidden while the flag is off
    shops = re.findall(r'<a href="/shop/"[^>]*>', t)
    check(shops, f'{rel}: no Shop <a>')
    for tag in shops:
        if 'hidden' not in tag:
            shop_visible += 1
        if SHOP_ON:
            check('hidden' not in tag, f'{rel}: Shop link is hidden but SHOP_LINK_ENABLED is True: {tag}')
        else:
            check('hidden' in tag, f'{rel}: Shop link is not hidden: {tag}')
    # Forbidden copy (Grant) in the header itself
    m = re.search(r'<header class="top"[^>]*>.*?</header>', t, re.S)
    if m:
        h = m.group(0).lower()
        for w in ('odds', 'luck', ' win', 'bet', 'worth', 'value', 'prize', 'limited edition', 'valuable', 'resale'):
            # "win" is too short / may match "rewind"; require word-ish
            if w.strip() in ('win', 'bet') and not re.search(r'\b' + w.strip() + r'\b', h):
                continue
            if w in h:
                failed.append(f'{rel}: header contains banned word {w!r}')

check(headers >= 50, f'expected many generated headers, found {headers}')
if SHOP_ON:
    check(shop_visible >= 2 * headers, f'Shop visible in {shop_visible} links, expected desktop + phone menu on all {headers} pages')
else:
    check(shop_visible == 0, f'Shop visible on {shop_visible} pages')

# Home: no header progress button any more (Proof of Walk is a menu link + the homepage card); tip toggle id is depended on by JS and load_home_tip
home = (ROOT / 'index.html').read_text(encoding='utf-8')
check('id="passport-btn"' not in home, 'home: header passport/Proof of Walk button should be removed')
check('id="pow-feature"' in home and 'id="pf-open" href="/proof-of-walk/"' in home, 'home: Proof of Walk card linking to /proof-of-walk/ missing')
check('id="passport-modal"' not in home, 'home: retired collection modal (#passport-modal) is still in the page')
check('Every Satoshi Statue on Earth' in home and 'Every Satoshi Statue on Earth' in (ROOT / 'vienna/index.html').read_text(encoding='utf-8'), 'tagline missing from home or a statue page')
check('id="tip-toggle"' not in home, 'home: header ₿ Tip button (#tip-toggle) should be removed')
check('id="tip-box"' in home, 'home: tip-box missing')
check('BUILD:HEADER:BEGIN' in home, 'home: BUILD:HEADER markers missing')

# Statue pages: header ₿ Tip button gone; the tip box itself (bottom of page) stays
vienna = (ROOT / 'vienna/index.html').read_text(encoding='utf-8')
check('id="tip-toggle"' not in vienna, 'vienna: header tip-toggle should be removed')
check('id="tip-box"' in vienna and 'id="tip-copy"' in vienna, 'vienna: per-page tip box / copy-address missing')
# No ₿ Tip or Reset Map button/link in any page's header or menu, and no leftover handlers pointing at them
for hp in sorted(ROOT.glob('**/index.html')):
    if any(x in hp.parts for x in ('node_modules', '.git', 'vendor')):
        continue
    t = hp.read_text(encoding='utf-8')
    for m in re.finditer(r'<header class="top".*?</header>', t, re.S):
        h = m.group(0)
        check('Reset Map' not in h and 'resetMap(' not in h, f'{hp.relative_to(ROOT)}: Reset Map still in header/menu')
        check('₿ Tip' not in h and 'showTip(' not in h and 'tip-toggle' not in h, f'{hp.relative_to(ROOT)}: ₿ Tip still in header/menu')
check('resetMap' not in home and 'showTip' not in home, 'home: stale resetMap()/showTip() references')

print(f'checked {headers} pages with the shared header (Shop {"visible" if SHOP_ON else "hidden"}, {shop_visible} visible Shop links)')
if failed:
    print('FAIL:')
    for f in failed:
        print(' -', f)
    sys.exit(1)
print('ok')
