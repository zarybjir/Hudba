"""Předlohy notových značek pro čtení PDF -> js/notac-predlohy.js
  python tools/notace/predlohy.py <písmo.otf> ...   (písma podle SMuFL s licencí OFL: Bravura, Leland, Leipzig, Sebastian, Gootville; vyžaduje Pillow a numpy)
Hlavičky not jsou obrázky při mezeře osnovy 20 px, ostatní značky zabalené po bitech (base64) s posunem od místa značky na osnově. Trojka trioly je mřížka 10 × 16."""
import base64, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
VEN = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../app/src/main/assets/web/js/notac-predlohy.js')
S = 20
ZN = {'G': 0xE050, 'C': 0xE05C, 'F': 0xE062, 'c': 0xE08A, 'k': 0xE08B, 'b': 0xE260, 'n': 0xE261, '#': 0xE262, 'r4': 0xE4E5, 'r8': 0xE4E6, 'r16': 0xE4E7, 't': 0xE883, **{str(i): 0xE080 + i for i in range(10)}}
HL = {'cela': 0xE0A2, 'pul': 0xE0A3, 'plna': 0xE0A4}
def kresli(f, kod, nas=4):
    p = ImageFont.truetype(f, S * 4 * nas); i = Image.new('L', (S * 12 * nas, S * 16 * nas), 0); ImageDraw.Draw(i).text((S * 3 * nas, S * 8 * nas), chr(kod), font=p, fill=255, anchor='ls'); return np.asarray(i, float) / 255, nas
zn, hl, tr = [], [], []
for f in sys.argv[1:]:
    for j, k in ZN.items():
        a, n = kresli(f, k); y, x = np.nonzero(a > .5)
        if not len(y): continue
        if j == 't': a = a[y.min():y.max() + 1, x.min():x.max() + 1]; g = np.asarray(Image.fromarray((a * 255).astype('uint8')).resize((10, 16), Image.BOX)) / 255; tr.append([round(a.shape[1] / n / S, 2), round(a.shape[0] / n / S, 2), ''.join('0123456789abcdef'[int(round(v * 15))] for v in g.ravel())]); continue
        # Místo značky na osnově je v (ox, oy) od levého horního rohu.
        x0, y0 = x.min() // n - 1, y.min() // n - 1; cy = S * 8 * n; w, h = (x.max() // n + 3 - x0), (y.max() // n + 3 - y0); q = a[y0 * n:(y0 + h) * n, x0 * n:(x0 + w) * n].reshape(h, n, w, n).mean((1, 3)) > .5
        zn.append([j, int(w), int(h), int(S * 8 - y0), base64.b64encode(np.packbits(q.ravel()).tobytes()).decode()])
    for j, k in HL.items():
        a, n = kresli(f, k); y, x = np.nonzero(a > .5); cy = S * 8 * n; x0, x1 = x.min(), x.max(); w = int(np.ceil((x1 - x0 + 1) / n / 2)) + 2; h = 13; cx = (x0 + x1) // 2
        a = a[cy - h * n - n // 2:cy + h * n + n - n // 2, cx - w * n - n // 2:cx + w * n + n - n // 2]; a = a[:a.shape[0] // n * n, :a.shape[1] // n * n].reshape(2 * h + 1, n, 2 * w + 1, n).mean((1, 3)) > .5
        hl.append([j, w, h, '|'.join(''.join('#' if v else '.' for v in r) for r in a)])
import json
open(VEN, 'w').write('// Vytvořil tools/notace/predlohy.py z písem s licencí OFL, neupravovat ručně.\nexport const ZNACKY = ' + json.dumps(zn, separators=(',', ':')) + ';\nexport const HLAVY = ' + json.dumps(hl, separators=(',', ':')) + ';\nexport const TROJKY = ' + json.dumps(tr, separators=(',', ':')) + ';\n'); print(len(zn), len(hl), os.path.getsize(VEN))
