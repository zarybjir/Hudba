// Drobnosti pro DOM a události.
const hist = {};
export const bus = {
  na(jm, fn) { (hist[jm] ||= new Set()).add(fn); return () => hist[jm].delete(fn); },
  vysli(jm, d) { hist[jm]?.forEach(f => f(d)); },
};
export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
/** Vytvoří prvek z HTML řetězce. */
export function h(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }
export const cekej = ms => new Promise(r => setTimeout(r, ms));
export const mezi = (x, a, b) => Math.max(a, Math.min(b, x));
/** Měří čas, po který je hra vidět. Vrací funkci, která měření ukončí a vrátí sekundy (nejvýš 20 minut). */
export function stopky() { let s = 0, t = document.hidden ? null : performance.now(); const f = () => { if (t !== null) s += performance.now() - t; t = document.hidden ? null : performance.now(); }; document.addEventListener('visibilitychange', f); return () => { f(); document.removeEventListener('visibilitychange', f); return Math.min(1200, s / 1000 | 0); }; }
export const zamichej = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const nahodne = a => a[Math.random() * a.length | 0];
/** Jednopísmenná předložka nebo spojka nezůstane na konci řádku. */
export const vazba = t => t.replace(/(^|[\s(])([ksvzouaiKSVZOUAI]) /g, '$1$2\u00a0');
export const den = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const sklon = (n, a, b, c) => `${n} ${n === 1 ? a : n >= 2 && n <= 4 ? b : c}`;
