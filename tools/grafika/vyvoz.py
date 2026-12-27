"""Převede vyrenderované PNG do aplikace jako WebP.  python vyvoz.py <krajiny> <loutky> <věci> <kresby>  (vyžaduje Pillow)
Loutkám přidá pod každý díl měkký stín a zapíše rozmístění dílů do js/loutky-data.js."""
import sys, os, json, glob
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageFilter, ImageStat
fronta = ThreadPoolExecutor(os.cpu_count()); hotove = []
def uloz(i, kam, q): hotove.append(fronta.submit(i.save, kam, quality=q, method=4))
G = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../app/src/main/assets/web'); K, L, V = sys.argv[1:4]; M = 3; P = 7
for f in glob.glob(K + '/*.png'): uloz(Image.open(f).convert('RGB').resize((1600, 900), Image.LANCZOS), f'{G}/grafika/sceny/{os.path.basename(f)[:-4]}.webp', 82)
for f in glob.glob(V + '/*.png'): i = Image.open(f); 'zrno' in f or uloz(i, f'{G}/grafika/veci/{os.path.basename(f)[:-4]}.webp', 86)
# Zrno se překrývá přes barvy: střední šeď uprostřed, aby je nezesvětlovalo.
z = Image.open(V + '/zrno.png').convert('L'); st = ImageStat.Stat(z); uloz(z.point(lambda x: max(0, min(255, 122 + (x - st.mean[0]) * 13 / max(1, st.stddev[0])))), f'{G}/grafika/veci/zrno.webp', 80)
# Pozadí činností v dalších barvách, hvězdy zůstávají žluté.
h, s, v = Image.open(V + '/kulisy.png').convert('HSV').split()
for jm, o in (('fialova', 26), ('vinova', 62), ('tyrkys', -34), ('zelena', -58)): uloz(Image.merge('HSV', (h.point(lambda x: (x + o) % 256 if 110 < x < 215 else x), s.point(lambda x: int(x * .86)), v)).convert('RGB'), f'{G}/grafika/veci/kulisy-{jm}.webp', 84)
# Kresby k výkladu: měkký stín pod celým obrázkem.
for f in glob.glob((sys.argv[4] if len(sys.argv) > 4 else '-') + '/*.png'):
    i = Image.open(f).convert('RGBA'); a = Image.new('L', i.size); a.paste(i.getchannel('A').point(lambda x: x * .42), (6, 11)); st = Image.new('RGBA', i.size, (30, 26, 60, 0)); st.putalpha(a.filter(ImageFilter.GaussianBlur(8))); st.alpha_composite(i)
    os.makedirs(G + '/grafika/kresby', exist_ok=True); uloz(st, f'{G}/grafika/kresby/{os.path.basename(f)[:-4]}.webp', 84)
D = {}
for f in sorted(glob.glob(L + '/*.json')):
    id = os.path.basename(f)[:-5]; d = json.load(open(f))
    for n, q in enumerate(d['dily']):
        i = Image.open(f'{L}/{id}-{n}.png').convert('RGBA').resize((round(q['w'] * M), round(q['v'] * M)), Image.LANCZOS); o = Image.new('RGBA', (i.width + 2 * P * M, i.height + 2 * P * M)); st = Image.new('RGBA', o.size, (13, 18, 44, 0)); a = Image.new('L', o.size)
        if not q['oko']: a.paste(i.getchannel('A').point(lambda x: x * .46), (P * M + 5, P * M + 9)); a = a.filter(ImageFilter.GaussianBlur(6))
        st.putalpha(a); o.alpha_composite(st); o.alpha_composite(i, (P * M, P * M)); uloz(o, f'{G}/grafika/loutky/{id}-{n}.webp', 84)
        q.update(x=q['x'] - P, y=q['y'] - P, w=q['w'] + 2 * P, v=q['v'] + 2 * P)
    D[id] = {'klouby': d['klouby'], 'dily': [{'kl': q['kl'], 'oko': q['oko'], **{k: q[k] for k in 'xywv'}} for q in d['dily']]}
open(G + '/js/loutky-data.js', 'w').write('// Vytvořil tools/grafika/vyvoz.py, neupravovat ručně.\nexport const DILY = ' + json.dumps(D, separators=(',', ':')) + ';\n'); print(len(D), 'loutek')
for h in hotove: h.result()
