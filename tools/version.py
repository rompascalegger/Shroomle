# Setzt eine neue Versionsnummer in index.html (CSS, main.js und Import-Map für alle Module),
# damit Browser nach einem Update keine alten Dateien aus dem Cache verwenden.
# Aufruf: python tools/version.py   (vor jedem Veröffentlichen)
import datetime
import json
import os
import pathlib
import re

WURZEL = pathlib.Path(__file__).resolve().parent.parent
os.chdir(WURZEL)
v = datetime.datetime.now().strftime('%Y-%m-%d-%H%M')
dateien = sorted(p.as_posix() for p in pathlib.Path('js').rglob('*.js'))
karte = {f'./{f}': f'./{f}?v={v}' for f in dateien if f != 'js/main.js'}
neu = '<script type="importmap">\n  ' + json.dumps({'imports': karte}, indent=2, ensure_ascii=False).replace('\n', '\n  ') + '\n  </script>'

html = (WURZEL / 'index.html').read_text(encoding='utf-8')
for datei in ['css/app.css', 'css/wald.css', 'css/karte.css', 'js/main.js']:
    html = re.sub(re.escape(datei) + r'(\?v=[\w-]+)?"', f'{datei}?v={v}"', html)
if '<script type="importmap">' in html:
    html = re.sub(r'<script type="importmap">.*?</script>', lambda m: neu, html, flags=re.S)
else:
    html = html.replace('  <script type="module" src="js/main.js', '  <!-- Versionsnummern gegen alte Dateien im Browser-Cache: python tools/version.py -->\n  ' + neu + '\n  <script type="module" src="js/main.js', 1)
(WURZEL / 'index.html').write_text(html, encoding='utf-8')
print('Version', v, '·', len(karte), 'Module')
