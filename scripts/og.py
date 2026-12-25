# 공유 그림 찍기: site/og/src/*.html → site/og/*.png (1200×630). 다 찍으면 원본 html을 치운다
import pathlib, sys
from playwright.sync_api import sync_playwright
site = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'site')
src = site / 'og' / 'src'
files = sorted(src.glob('*.html'))
with sync_playwright() as p:
    br = p.chromium.launch()
    pg = br.new_page(viewport={'width': 1200, 'height': 630})
    for f in files:
        pg.goto(f.resolve().as_uri()); pg.evaluate('document.fonts.ready'); pg.wait_for_timeout(150)
        pg.screenshot(path=str(site / 'og' / (f.stem + '.png')))
    br.close()
for f in files: f.unlink()
src.rmdir()
print('공유 그림', len(files))
