"""Namluví průvodkyni straku: karty, pokyny a průpovídky (js/reci.js) -> app/src/main/assets/web/hlas/<otisk>.ogg
Hlas vzniká službou Gemini TTS, stejně jako v pohádce Ztracené barvy. Jedna žádost = dávka vět, nahrávka se rozstříhá podle rozpoznaných slov.
  python3 tools/namluv.py            namluví věty, které ještě nemají nahrávku
  python3 tools/namluv.py --vse      namluví všechno znovu (hotové dávky se znovu neposílají)
  python3 tools/namluv.py --vety a,b znovu namluví věty s těmito otisky
  python3 tools/namluv.py --plan     jen vypíše dávky
Vyžaduje faster-whisper, numpy, soundfile, ffmpeg s libopus a node. Klíč je v GEMINI_API_KEY nebo ho doplní prostředí. Do služby jdou jen texty vět.
Surové nahrávky a model rozpoznávání zůstávají v $HLAS_TMP. Bezplatná vrstva má denní limit, po jeho vyčerpání stačí spustit skript další den."""
import base64, difflib, hashlib, json, os, re, subprocess, sys, tempfile, unicodedata, urllib.error, urllib.request, wave
from concurrent.futures import ThreadPoolExecutor
KOREN = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); WEB = os.path.join(KOREN, 'app/src/main/assets/web'); HLAS = os.path.join(WEB, 'hlas')
TMP = os.environ.get('HLAS_TMP', os.path.expanduser('~/.cache/papirova-kapela-hlas')); os.makedirs(TMP, exist_ok=True)
MODEL, HLASATEL, VET = os.environ.get('HLAS_MODEL', 'gemini-3.1-flash-tts-preview'), 'Leda', 24
POSTAVA = 'Straka, a witty paper magpie who conducts a little paper orchestra and guides players through their first music lessons. Bright, warm, playful female voice'
NALADA = {'karta': 'explaining kindly and clearly, unhurried', 'rec': 'lively and encouraging, a little mischievous, calm clear pace'}
VYPIS = """
const o = await import(process.argv[1] + '/js/obsah.js'), h = await import(process.argv[1] + '/js/hlas.js'), r = await import(process.argv[1] + '/js/reci.js'), t = new Map();
for (const n in o.OSNOVA) for (const k of o.OSNOVA[n]) for (const l of k.lekce) (l.karty || []).forEach(c => t.set(c.t, 'karta'));
[...Object.values(o.POKYNY), ...Object.values(o.POKYNY_UKE), 'Nejdřív zahrát jeden tón běžnou silou.', 'Najít skupinu černých kláves, která se ukáže.'].forEach(x => t.set(x, 'karta')); r.vsechnyReci().forEach(x => t.set(x, 'rec')); (await import(process.argv[1] + '/js/minihry.js')).HRY.forEach(q => t.set(q.pokyn, 'karta'));
for (const q of (await import(process.argv[1] + '/js/teorie.js')).OTAZKY) for (const x of [q.t, q.p]) t.has(x) || t.set(x, 'karta');
console.log(JSON.stringify([...t].map(([x, d]) => [h.otisk(x), x, d])));
"""
JMENA = dict(C='cé', D='dé', E='é', F='ef', G='gé', A='á', H='há', B='bé'); CISLA = ['nula', 'jedna', 'dva', 'tři', 'čtyři', 'pět', 'šest', 'sedm', 'osm']
def vyslov(t):
    """Názvy tónů, akordů a číslice tak, jak se čtou nahlas."""
    t = re.sub(r'C D E F G A H C', 'C, D, E, F, G, A, H, C', t); t = re.sub(r'\b([A-H])7\b', lambda m: JMENA[m[1]] + ' sedm', t)
    t = re.sub(r'(^|[.!?] )A (?!moll)(?=[a-zá-ž])', r'\1@ ', t)      # spojka na začátku věty
    t = re.sub(r'(?<!\w)([A-H])(?!\w)', lambda m: JMENA[m[1]], t).replace('@', 'A'); t = re.sub(r'\d', lambda m: CISLA[int(m[0])], re.sub(r'(\d) (?=\d)', r'\1, ', t))
    for a, b in (('Fis', 'fis'), ('barré', 'baré'), ('Legato', 'Legáto'), ('Staccato', 'Stakáto')): t = t.replace(a, b)
    return t
def zadost(davka):
    d = davka[0][2]; T = '\n\n'.join(vyslov(t) for _, t, _ in davka)
    txt = f"# AUDIO PROFILE\nCharacter in a Czech music game for children: {POSTAVA}, {NALADA[d]}.\n\n# DIRECTOR'S NOTES\nNative Czech speaker, standard Czech pronunciation, natural lively Czech intonation. Fluent phrasing, no odd pauses inside sentences. The lines are separate game cues: leave a clear pause of about one second between paragraphs. Speak only the transcript, exactly once.\n\n# TRANSCRIPT\n{T}"
    b = {'contents': [{'role': 'user', 'parts': [{'text': txt}]}], 'generationConfig': {'responseModalities': ['AUDIO'], 'maxOutputTokens': int(400 + len(T) / 6 * 25), 'speechConfig': {'languageCode': 'cs-CZ', 'voiceConfig': {'prebuiltVoiceConfig': {'voiceName': HLASATEL}}}}}
    f = os.path.join(TMP, hashlib.sha1(json.dumps([MODEL, b]).encode()).hexdigest()[:12] + '.wav')
    if os.path.exists(f): return f
    r = urllib.request.Request(f'https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent', json.dumps(b).encode(), {'Content-Type': 'application/json', 'x-goog-api-key': os.environ.get('GEMINI_API_KEY', 'dummy')})
    try: o = json.load(urllib.request.urlopen(r, timeout=600)); c = o['candidates'][0]; a = b''.join(base64.b64decode(q['inlineData']['data']) for q in c.get('content', {}).get('parts', []) if 'inlineData' in q)
    except urllib.error.HTTPError as e: print('služba odmítla', e.code, re.sub(r'\s+', ' ', e.read().decode())[:500]); return None
    except Exception as e: print('bez zvuku', repr(e)[:200]); return None
    if not a: print('prázdná odpověď', c.get('finishReason'), o.get('usageMetadata')); return None
    if a[:4] == b'RIFF': open(f, 'wb').write(a)
    else:
        with wave.open(f, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(24000); w.writeframes(a)
    print('dávka', len(davka), 'vět', os.path.basename(f), flush=True); return f
holy = lambda s: re.sub(r'[^a-z0-9]', '', unicodedata.normalize('NFD', s.lower()).encode('ascii', 'ignore').decode())
def rozpoznej(f):
    """Slova s časy, uložená vedle nahrávky. Dlouhá nahrávka se dělí v tichu, aby rozpoznávač nic nevynechal."""
    j = f[:-4] + '.json'
    if os.path.exists(j): return json.load(open(j))
    import numpy as np, soundfile as sf; global _w
    if '_w' not in globals():
        from faster_whisper import WhisperModel; _w = WhisperModel('small', device='cpu', compute_type='int8', cpu_threads=4, download_root=os.path.join(TMP, 'model'))
    y, sr = sf.read(f, dtype='float32'); y = np.interp(np.arange(0, len(y), sr / 16000), np.arange(len(y)), y).astype('float32'); e = np.sqrt(np.convolve(y * y, np.ones(320) / 320, 'same'))[::160]; w = []; a = 0
    while a < len(e) - 20:
        b = len(e)
        if b - a > 2600: q = np.convolve(e[a + 1400:a + 2600], np.ones(50) / 50, 'same'); b = a + 1400 + int(np.argmin(q))
        s, _ = _w.transcribe(np.pad(y[a * 160:b * 160], (0, 8000)), language='cs', word_timestamps=True, beam_size=2, condition_on_previous_text=False); w += [(q.word.strip(), q.start + a / 100, q.end + a / 100) for z in s for q in z.words]; a = b
    # Řeč v mezeře mezi slovy znamená vynechanou větu, úsek se rozpozná zvlášť.
    for (_, _, a), (_, b, _) in list(zip(w, w[1:] + [('', len(y) / 16000, 0)])):
        if b - a > 1.8 and (e[int(a * 100) + 20:int(b * 100) - 20] > .02).sum() > 40: s, _ = _w.transcribe(np.pad(y[int(a * 16000):int(b * 16000)], 8000), language='cs', word_timestamps=True, beam_size=2); w += [(q.word.strip(), a + max(0, q.start - .5), min(b, a + q.end - .5)) for z in s for q in z.words]
    w.sort(key=lambda q: q[1])
    json.dump(w, open(j, 'w'), ensure_ascii=False); return w
def strihej(f, davka, kam):
    """Rozdělí nahrávku na věty: hranice je v nejdelším tichu mezi posledním slovem jedné a prvním slovem další."""
    import numpy as np, soundfile as sf
    x, sr = sf.read(f, dtype='float64'); w = rozpoznej(f); n = sr // 100; e = np.sqrt(np.mean(x[:len(x) // n * n].reshape(-1, n) ** 2, 1)) + 1e-6; tich = e < max(.004, np.percentile(e, 95) * .035)
    def ticho(a, b):
        a, b = max(0, int(a * 100)), min(len(e), int(b * 100)); nej = (0, (a + b) // 2); k = a
        while k < b:
            m = k
            while m < b and tich[m]: m += 1
            if m - k > nej[0]: nej = (m - k, (m + k) // 2)
            k = max(m, k + 1)
        return nej[1] / 100
    V = [holy(vyslov(t)) for _, t, _ in davka]; A = ''.join(V); W = [holy(vyslov(q[0])) for q in w]; B = ''.join(W); kde = [k for k, q in enumerate(W) for _ in q]; M = {}; spatne = []
    for a, b, l in difflib.SequenceMatcher(None, A, B, autojunk=False).get_matching_blocks(): M.update({a + j: kde[b + j] for j in range(l)})
    prvni = next((w[M[j]][1] for j in range(12) if j in M), 0); meze = [ticho(prvni - 1.2, prvni + .15) if prvni > .8 else 0]; p = 0
    for v in V[:-1]:
        p += len(v); l = next((M[j] for j in range(p - 1, max(p - 14, -1), -1) if j in M), None); r = next((M[j] for j in range(p, min(p + 14, len(A))) if j in M), None)
        meze.append(None if l is None or r is None else ticho(min(w[l][2], w[r][1]) - .35, max(w[r][1], w[l][2]) + .35))
    meze.append(len(x) / sr); p = 0
    for i, (o, t, _) in enumerate(davka):
        shoda = sum((p + k) in M for k in range(len(V[i]))) / len(V[i]); p += len(V[i])
        if meze[i] is None or meze[i + 1] is None or meze[i + 1] - meze[i] < .3: spatne.append((o, t, 'nenalezeno')); continue
        a, b = int(meze[i] * 100), int(meze[i + 1] * 100); h = np.flatnonzero(~tich[a:b])
        if not len(h): spatne.append((o, t, 'ticho')); continue
        y = x[max(0, (a + h[0]) * n - int(.07 * sr)):(a + h[-1] + 1) * n + int(.12 * sr)].copy(); r = int(.02 * sr); y[:r] *= np.linspace(0, 1, r); y[-r:] *= np.linspace(1, 0, r); rychle = len(V[i]) / (len(y) / sr)
        slysi = ' '.join(q[0] for q in w if meze[i] - .1 <= (q[1] + q[2]) / 2 <= meze[i + 1] + .1)
        if shoda < .85 or not 4.5 < rychle < 19: spatne.append((o, t, f'shoda {shoda:.2f}, {rychle:.0f} písmen/s, slyšet: {slysi}'))
        sf.write(os.path.join(kam, o + '.wav'), y, sr)
    return spatne
def opus(a, b): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', a, '-af', 'loudnorm=I=-17:TP=-1.5', '-ar', '48000', '-ac', '1', '-c:a', 'libopus', '-b:a', '32k', '-application', 'voip', b], check=True)
if __name__ == '__main__':
    texty = json.loads(subprocess.run(['node', '--input-type=module', '-e', VYPIS, WEB], capture_output=True, text=True, check=True).stdout); os.makedirs(HLAS, exist_ok=True)
    jen = sys.argv[sys.argv.index('--vety') + 1].split(',') if '--vety' in sys.argv else None; D = []
    chce = [q for q in texty if (q[0] in jen if jen else '--vse' in sys.argv or not os.path.exists(os.path.join(HLAS, q[0] + '.ogg')))]
    for d in ('karta', 'rec'): L = [q for q in chce if q[2] == d]; D += [L[i:i + VET] for i in range(0, len(L), VET)]
    if '--plan' in sys.argv: [print(len(d), sum(len(q[1]) for q in d), d[0][2], '|', ' / '.join(vyslov(q[1]) for q in d)) for d in D]; sys.exit()
    with ThreadPoolExecutor(2) as e: zvuk = list(e.map(zadost, D))
    with tempfile.TemporaryDirectory() as T:
        for f, d in zip(zvuk, D):
            if f: [print('ke kontrole', *s, sep=' | ') for s in strihej(f, d, T)]
        with ThreadPoolExecutor(4) as e: list(e.map(lambda q: opus(os.path.join(T, q), os.path.join(HLAS, q[:-4] + '.ogg')), os.listdir(T)))
    ma = {q[0] for q in texty if os.path.exists(os.path.join(HLAS, q[0] + '.ogg'))}; json.dump(sorted(ma), open(os.path.join(HLAS, 'seznam.json'), 'w'))
    print(f'{len(texty)} vět, namluveno {len(ma)}', 'nepoužité:', [f for f in os.listdir(HLAS) if f.endswith('.ogg') and f[:-4] not in ma])
