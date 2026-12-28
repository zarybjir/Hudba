"""Obrázky k výkladu do aplikace jako WebP a místa pro popisky do js/kresby-data.js.  python vyvoz-vyklad.py <složka>  (vyžaduje Pillow)"""
import sys, os, json, glob
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageDraw
Z = sys.argv[1]; G = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../app/src/main/assets/web'); K = G + '/grafika/kresby'; os.makedirs(K, exist_ok=True)
jm = lambda f: os.path.basename(f)[:-4]
def uloz(f): i = Image.open(f); (i if jm(f).startswith('dlan') else i.convert('RGB')).save(f'{K}/{jm(f)}.webp', quality=82, method=5)
V = [f for f in sorted(glob.glob(Z + '/*.png')) if jm(f) not in ('vymena1', 'vymena2')]
with ThreadPoolExecutor(os.cpu_count()) as p: list(p.map(uloz, V))
# Výměna akordů: dva záběry vedle sebe.
if os.path.exists(Z + '/vymena1.png'):
    a, b = (Image.open(f'{Z}/vymena{i}.png').convert('RGB') for i in (1, 2)); w, h = a.size; o = Image.new('RGB', a.size); o.paste(a.crop((w * 30 // 100, 0, w * 80 // 100, h)), (0, 0)); o.paste(b.crop((w * 30 // 100, 0, w * 80 // 100, h)), (w // 2, 0)); ImageDraw.Draw(o).rectangle((w // 2 - 5, 0, w // 2 + 5, h), fill='#fffdf6'); o.save(K + '/vymena.webp', quality=82, method=5)
D = {os.path.basename(f)[:-5]: json.load(open(f)) for f in sorted(glob.glob(Z + '/*.json'))}
open(G + '/js/kresby-data.js', 'w').write('// Vytvořil tools/grafika/vyvoz-vyklad.py, neupravovat ručně.\nexport const MISTA = ' + json.dumps({k: v for k, v in D.items() if v}, separators=(',', ':')) + ';\n'); print(len(V), 'obrázků', len(D), 'míst')
