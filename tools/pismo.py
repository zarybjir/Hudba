"""Doplní do písma Bagel Fat One české háčky a kroužek (v originálu chybí).
Použití: python3 tools/pismo.py vstup.woff2 vystup.woff2   (vyžaduje fonttools, brotli)
Háček vzniká překlopením stříšky, kroužek je z originálního znaku ˚. Licence OFL 1.1 to dovoluje."""
import sys
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen

f = TTFont(sys.argv[1]); gs = f.getGlyphSet(); cm = f.getBestCmap()
def kresli(jm, pen, t=(1, 0, 0, 1, 0, 0)):
    r = DecomposingRecordingPen(gs); gs[jm].draw(r); r.replay(TransformPen(pen, t))
def meze(jm):
    b = BoundsPen(gs); gs[jm].draw(b); return b.bounds
strecha, krouzek, carka = cm[ord('ˆ')], cm[ord('˚')], cm[ord('’')]
# Výška diakritiky podle originálních znaků s čárkou.
def spodek(pismeno, sc): # y, na kterém v originálu začíná diakritika
    r = DecomposingRecordingPen(gs); gs[cm[ord(sc)]].draw(r)
    kontury, akt = [], []
    for op, a in r.value:
        akt += [p for p in a if p]
        if op in ('closePath', 'endPath'): kontury.append(akt); akt = []
    k = max(kontury, key=lambda k: min(p[1] for p in k)); return min(p[1] for p in k)
maly, velky = spodek('e', 'é'), spodek('E', 'É')
def pridej(znak, zakl, druh):
    g = cm[ord(zakl)]; x0, y0, x1, y1 = meze(g); pen = TTGlyphPen(None); kresli(g, pen)
    sirka, lsb = f['hmtx'][g]; sx = (x0 + x1) / 2
    if druh == 'hacek':
        a, b, c, d = meze(strecha); y = max(maly if zakl.islower() else velky, y1 + 28) if zakl not in 'ě' else maly
        kresli(strecha, TransformPen(pen, (1, 0, 0, 1, 0, 0)), (1, 0, 0, -1, sx - (a + c) / 2, y + d))
    elif druh == 'krouzek':
        a, b, c, d = meze(krouzek); y = (maly if zakl.islower() else velky) - 10; kresli(krouzek, pen, (1, 0, 0, 1, sx - (a + c) / 2, y - b))
    else:
        a, b, c, d = meze(carka); m = 0.86; kresli(carka, pen, (m, 0, 0, m, x1 + 18 - a * m, y1 - d * m + 20)); sirka = int(x1 + 18 + (c - a) * m + 14)
    jm = f'cz{ord(znak):04X}'; f.setGlyphOrder(f.getGlyphOrder() + [jm]) if jm not in f.getGlyphOrder() else None
    gl = pen.glyph(); f['glyf'].glyphs[jm] = gl; gl.recalcBounds(f['glyf']); f['hmtx'].metrics[jm] = (sirka, gl.xMin)
    for t in f['cmap'].tables:
        if t.isUnicode(): t.cmap[ord(znak)] = jm
for z, p in zip('čěňřšžČĎĚŇŘŠŤŽ', 'cenrszCDENRSTZ'): pridej(z, p, 'hacek')
for z, p in zip('ůŮ', 'uU'): pridej(z, p, 'krouzek')
for z, p in zip('ďť', 'dt'): pridej(z, p, 'carka')
def znacka(znak, zdroj, m):
    g = cm[ord(zdroj)]; x0, y0, x1, y1 = meze(g); pen = TTGlyphPen(None); kresli(g, pen, (m[0], 0, 0, m[1], 30 - x0 * m[0], m[2])); jm = f'cz{ord(znak):04X}'
    f.setGlyphOrder(f.getGlyphOrder() + [jm]); gl = pen.glyph(); f['glyf'].glyphs[jm] = gl; gl.recalcBounds(f['glyf']); f['hmtx'].metrics[jm] = (int((x1 - x0) * m[0] + 60), gl.xMin)
    for t in f['cmap'].tables:
        if t.isUnicode(): t.cmap[ord(znak)] = jm
znacka('♭', 'b', (0.62, 0.92, 60)); znacka('♯', '#', (0.72, 0.9, 90))
f['maxp'].numGlyphs = len(f.getGlyphOrder())
for t in ('GDEF', 'DSIG', 'vmtx', 'vhea', 'VORG'):
    if t in f: del f[t]
f.flavor = 'woff2'; f.save(sys.argv[2])
