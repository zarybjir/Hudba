"""Namluví texty karet a pokynů hlasem Piper „jirka“ (CC0) do app/src/main/assets/web/hlas.
Použití: python3 tools/namluv.py cesta/jirka.onnx   (vyžaduje piper-tts, ffmpeg s libopus, node)
Již namluvené věty se přeskakují, s přepínačem --tony se znovu namluví věty s názvy tónů. Věty, které už v aplikaci nejsou, skript jen vypíše."""
import json, os, re, subprocess, sys, wave, tempfile
from concurrent.futures import ThreadPoolExecutor
try: from piper_tts import PiperVoice, SynthesisConfig
except ImportError: from piper import PiperVoice, SynthesisConfig

KOREN = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
WEB = os.path.join(KOREN, 'app/src/main/assets/web'); HLAS = os.path.join(WEB, 'hlas')
VYPIS = """
const o = await import(process.argv[1] + '/js/obsah.js'), h = await import(process.argv[1] + '/js/hlas.js'), t = new Set();
for (const n in o.OSNOVA) for (const k of o.OSNOVA[n]) for (const l of k.lekce) (l.karty || []).forEach(c => t.add(c.t));
Object.values(o.POKYNY).forEach(x => t.add(x));
['Nejdřív zahrát jeden tón běžnou silou.', 'Najít skupinu černých kláves, která se ukáže.'].forEach(x => t.add(x));
console.log(JSON.stringify([...t].map(x => [h.otisk(x), x])));
"""
# Samotné „é“ a „á“ by hlas přečetl jako „dlouhé é“ a „A moll“ jako spojku, proto přímo fonémy.
JMENA = {'E': '[[ˈeː]]', 'A': '[[ˈaː]]'}
def vyslov(t):
    """Názvy tónů a akordů tak, jak se čtou nahlas."""
    t = re.sub(r'C D E F G A H C', 'C, D, E, F, G, A, H, C', t)
    t = re.sub(r'\b([A-H])7\b', lambda m: JMENA.get(m[1], m[1]) + ' sedm', t)
    t = re.sub(r'(?<![\w])([A-H])(?![\w])', lambda m: JMENA.get(m[1], m[1]), t)
    t = re.sub(r'1 2 3, 1 2 3 4 5', 'jedna, dva, tři, jedna, dva, tři, čtyři, pět', t)
    return t.replace('BPM', 'úderů za minutu').replace('Fis', 'fis')

if __name__ == '__main__':
    texty = json.loads(subprocess.run(['node', '--input-type=module', '-e', VYPIS, WEB], capture_output=True, text=True, check=True).stdout)
    os.makedirs(HLAS, exist_ok=True); hlas = PiperVoice.load(sys.argv[1]); nove = 0
    with tempfile.TemporaryDirectory() as d:
        prevod = []
        for o, t in texty:
            cil = os.path.join(HLAS, o + '.ogg')
            if os.path.exists(cil) and not ('--tony' in sys.argv and vyslov(t) != t): continue
            w = os.path.join(d, o + '.wav')
            with wave.open(w, 'wb') as f: hlas.synthesize_wav(vyslov(t), f, syn_config=SynthesisConfig(length_scale=1.12, noise_scale=0.5, noise_w_scale=0.6))
            prevod.append((w, cil)); nove += 1
        def opus(x): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', x[0], '-af', 'loudnorm=I=-17:TP=-1.5', '-ar', '48000', '-ac', '1', '-c:a', 'libopus', '-b:a', '32k', '-application', 'voip', x[1]], check=True)
        with ThreadPoolExecutor(4) as e: list(e.map(opus, prevod))
    ma = {o for o, _ in texty}; json.dump(sorted(ma), open(os.path.join(HLAS, 'seznam.json'), 'w'))
    print(f'{len(texty)} vět, nově {nove}', 'nepoužité:', [f for f in os.listdir(HLAS) if f.endswith('.ogg') and f[:-4] not in ma])
