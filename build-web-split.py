# build-web-split.py - Auftrag 2026-007 B (Startseite schneller laden)
# Nach build.py ausfuehren:  python build.py  und danach  python build-web-split.py
# Dieses Deploy-Repo hat kein build.py und kein render.yaml. Render startet
# node server.cjs und kopiert den bereits aufgeteilten web-assets/-Baum
# (Dockerfile). pnpm build:web nur nach einem neu erzeugten Inline-index.html
# ausfuehren. Ein schon aufgeteiltes index.html bleibt beim erneuten Lauf gleich.
# Was passiert:
# 1) Die New-York-Geometrie (ca. 940 KB Base64 in ny-imported-city.js) wird aus
#    web-assets/index.html geloest und als Binaerdatei web-assets/ny-city-geometry.<hash>.bin
#    gespeichert. Das Spiel laedt sie erst, wenn New York Rush startet.
# 2) Alle grossen Inline-Skripte (ab 8 KB) werden zu eigenen Dateien
#    web-assets/js/<name>.<hash>.js. Der Hash im Namen aendert sich nur, wenn sich der
#    Inhalt aendert. Deshalb darf der Browser sie ein Jahr lang speichern (immutable).
#    Reihenfolge und Verhalten bleiben gleich: <script src> ohne async/defer laeuft
#    genau wie ein Inline-Skript der Reihe nach.
# 3) web-assets/scripts-manifest.json listet alle erzeugten Dateien mit SHA-256.
#    Alte, nicht mehr benutzte Dateien in web-assets/js werden entfernt.
# Die Offline-Fassung index.html im Projektordner bleibt unveraendert (alles inline).
# Mehrfaches Ausfuehren ist harmlos: ein schon aufgeteiltes index.html bleibt gleich.
from pathlib import Path
import base64, hashlib, json, re

root = Path(__file__).parent
web = root / 'web-assets'
html_path = web / 'index.html'
html = html_path.read_text(encoding='utf-8')
MIN_BYTES = 8 * 1024
CLOSE = '<' + '/script'
ESC = '<' + chr(92) + '/script'

def sha(data):
    return hashlib.sha256(data).hexdigest()

# Quelldateien fuer sprechende Dateinamen (nur zum Benennen, nicht noetig)
sources = {}
for f in sorted(root.glob('*.js')):
    try:
        head = f.read_text(encoding='utf-8').replace(CLOSE, ESC)[:200]
        sources.setdefault(head, f.stem)
    except Exception:
        pass

manifest = {}

# 1) NY-Geometrie
geo = re.compile(r'"vertexBase64":"([A-Za-z0-9+/=]+)","indexBase64":"([A-Za-z0-9+/=]+)"')
match = geo.search(html)
if match:
    vertex = base64.b64decode(match[1], validate=True)
    index = base64.b64decode(match[2], validate=True)
    data = vertex + index
    name = 'ny-city-geometry.' + sha(data) + '.bin'
    (web / name).write_bytes(data)
    html = html[:match.start()] + '"geometryUrl":"/web-assets/' + name + '","vertexBytes":' + str(len(vertex)) + ',"indexBytes":' + str(len(index)) + html[match.end():]
    print('NY-Geometrie:', name, len(data), 'Bytes')

# 2) Inline-Skripte auslagern
(web / 'js').mkdir(exist_ok=True)
count = 0
used = set()
def extract(m):
    global count
    code = m.group(1)
    raw = code.encode('utf-8')
    if len(raw) < MIN_BYTES:
        return m.group(0)
    count += 1
    label = sources.get(code[:200]) or 'teil-%02d' % count
    label = re.sub(r'[^a-z0-9-]+', '-', label.lower()).strip('-') or 'teil'
    digest = sha(raw)
    name = label + '.' + digest + '.js'
    (web / 'js' / name).write_bytes(raw)
    used.add(name)
    manifest['js/' + name] = digest
    return '<script src="/web-assets/js/' + name + '">' + CLOSE + '>'
html = re.sub(r'<script>\n(.*?)\n' + CLOSE + '>', extract, html, flags=re.S)
for old in (web / 'js').glob('*.js'):
    if old.name not in used and '/web-assets/js/' + old.name not in html:
        old.unlink()
    elif old.name not in used:
        manifest['js/' + old.name] = sha(old.read_bytes())

# Geometrie-Datei behalten, solange index.html oder ein ausgelagertes Skript sie nennt
refs = html + ''.join(f.read_text(encoding='utf-8') for f in (web / 'js').glob('*.js'))
for old in web.glob('ny-city-geometry.*.bin'):
    if '/web-assets/' + old.name in refs:
        manifest[old.name] = sha(old.read_bytes())
    else:
        old.unlink()
html_path.write_text(html, encoding='utf-8')
(web / 'scripts-manifest.json').write_text(json.dumps(dict(sorted(manifest.items())), indent=2) + '\n', encoding='utf-8')
print('Skripte ausgelagert:', count, '| web-assets/index.html jetzt', len(html.encode('utf-8')), 'Bytes')
