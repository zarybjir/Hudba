"""Převede papírové ovládání, pódium a oponu do aplikace, archům přidá měkký stín.  python vyvoz-ui.py <ui> [<pódium>]"""
import sys, os, glob
from PIL import Image, ImageFilter
G = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../app/src/main/assets/web/grafika'); os.makedirs(G + '/ui', exist_ok=True)
def stin(i, dx, dy, r, sila):
    a = Image.new('L', i.size); a.paste(i.getchannel('A').point(lambda x: int(x * sila)), (dx, dy)); s = Image.new('RGBA', i.size, (15, 14, 44, 0)); s.putalpha(a.filter(ImageFilter.GaussianBlur(r))); s.alpha_composite(i); return s
for f in sorted(glob.glob(sys.argv[1] + '/*.png')):
    j = os.path.basename(f)[:-4]; i = Image.open(f).convert('RGBA'); i = i.resize((i.width // 2, i.height // 2), Image.LANCZOS); i = stin(i, 2, 5, 4, .5) if j[0] == 'i' else stin(i, 2, 8, 6, .55); i.save(f'{G}/ui/{j}.webp', quality=86, method=6)
if len(sys.argv) > 2:
    P = sys.argv[2]; Image.open(P + '/jeviste.png').convert('RGB').resize((1600, 900), Image.LANCZOS).save(G + '/sceny/jeviste.webp', quality=86, method=6); Image.open(P + '/opona.png').convert('RGB').resize((1000, 900), Image.LANCZOS).save(G + '/veci/opona.webp', quality=82, method=6)
    i = Image.open(P + '/stupinek.png').convert('RGBA'); i.resize((1500, round(1500 * i.height / i.width)), Image.LANCZOS).save(G + '/hry/stupinek.webp', quality=84, method=6)
