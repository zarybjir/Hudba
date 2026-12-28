// Čtení stránky not ve vlastním vlákně, aby obrazovka zůstala živá.
import { precti, zmerObraz } from './notac.js';
self.onmessage = e => { const { mer, g, w, h, pismo } = e.data; try { self.postMessage({ v: mer ? zmerObraz(g, w, h) : precti(g, w, h, pismo) }); } catch (x) { self.postMessage({ chyba: String(x) }); } };
