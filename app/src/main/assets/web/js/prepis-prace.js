// Přepis nahrávky ve vlastním vlákně, aby obrazovka zůstala živá.
import { prepis } from './prepis.js';
self.onmessage = async e => { try { const v = await prepis(e.data, p => { self.postMessage({ p }); return true; }); self.postMessage({ hotovo: true, v }); } catch (x) { self.postMessage({ chyba: String(x) }); } };
