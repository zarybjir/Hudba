// Vlastní jednoduché ikony, dědí barvu textu.
const s = (d, x = '') => `<svg class="ik" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round" ${x}>${d}</svg>`;
const f = d => `<svg class="ik" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">${d}</svg>`;
const I = {
  zpet: s('<path d="M14.500 5 8 12l6.500 7"/>'), dal: s('<path d="M9.500 5 16 12l-6.500 7"/>'), krizek: s('<path d="M6 6l12 12M18 6 6 18"/>'), fajfka: s('<path d="M5 12.500 10 18 19.500 6.500"/>'),
  pauza: f('<rect x="6" y="5" width="4.500" height="14" rx="1.500"/><rect x="13.500" y="5" width="4.500" height="14" rx="1.500"/>'), hraj: f('<path d="M7.500 4.800v14.400a1 1 0 0 0 1.500.900l11-7.200a1 1 0 0 0 0-1.800L9 3.900a1 1 0 0 0-1.500.900Z"/>'),
  hvezda: f('<path d="M12 1.800 15 8.600l7.400.700-5.600 4.900 1.700 7.300L12 17.600l-6.500 3.900 1.700-7.300L1.600 9.300 9 8.600Z"/>'), nota: f('<path d="M9 17.500a3.500 3 0 1 1-2-2.700V4.500l12-2.300v13.300a3.500 3 0 1 1-2-2.700V7.300L9 8.900Z"/>'),
  noty: s('<path d="M3 6h18M3 10.500h18M3 15h18M3 19.500h18"/><ellipse cx="10" cy="15" rx="3" ry="2.300" fill="currentColor"/><path d="M12.800 14.500V5"/>'),
  ucho: s('<path d="M7 10a5.500 5.500 0 1 1 11 0c0 4-4 4.500-4 8a3 3 0 0 1-5.500 1.500"/><path d="M10 10.500a2.500 2.500 0 1 1 4.300 1.800"/>'),
  snek: s('<path d="M3 18.500h15.500c2.500 0 2.500-3 2.500-5V8.500M21 8.500l1.500-2.500M21 8.500 19 6"/><circle cx="10" cy="12" r="6"/><path d="M10 12.500a1.800 1.800 0 1 1 2.500-2.500c.900 3-2 5-4.500 3.500"/>'),
  metronom: s('<path d="M8.500 3h7L19 21H5ZM7 15.500h10M12 15.500 18 6"/>'), znovu: s('<path d="M19.500 12a7.500 7.500 0 1 1-2.300-5.400M19.500 3.500v4h-4"/>'),
  ruka: s('<path d="M8 12V5.500a1.500 1.500 0 0 1 3 0V11V4a1.500 1.500 0 0 1 3 0v7V5.500a1.500 1.500 0 0 1 3 0V14c0 4-2 7-5.500 7S7 19 5 15.500L3.500 13a1.500 1.500 0 0 1 2.500-1.500Z"/>'),
  ozvena: s('<path d="M5 9v6M9 6v12M13 9.500v5M17 7.500v9M21 10.500v3"/>'), akord: s('<path d="M5 4h14M5 4v16M9.700 4v16M14.300 4v16M19 4v16M5 9.500h14M5 15h14"/><circle cx="14.300" cy="12" r="2" fill="currentColor"/>'),
  buben: s('<ellipse cx="12" cy="8" rx="8.500" ry="3.500"/><path d="M3.500 8v8c0 2 4 3.500 8.500 3.500s8.500-1.500 8.500-3.500V8M7 11l2.500 8M17 11l-2.500 8"/>'),
  lupa: s('<circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500 21 21"/>'), opona: s('<path d="M3 4h18M4.500 4v16c4-3 5.500-9 5.500-16M19.500 4v16c-4-3-5.500-9-5.500-16"/>'),
  ladicka: s('<path d="M8 3v7a4 4 0 0 0 8 0V3M12 14v7"/>'), hlas: s('<path d="M4 9.500v5h3.500L13 19V5L7.500 9.500ZM16.500 9a4.500 4.500 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11"/>'), mikrofon: s('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3"/>'),
  nastaveni: s('<path d="M4 7h9M18 7h2M4 17h2M11 17h9"/><circle cx="15.500" cy="7" r="2.500"/><circle cx="8.500" cy="17" r="2.500"/>'), pokrok: s('<path d="M4 20V13M10 20V8M16 20v-9M21 20V4"/>'), kniha: s('<path d="M12 6c-2.500-2-6-2-9-1.500V19c3-.500 6.500-.500 9 1.500 2.500-2 6-2 9-1.500V4.500C18 4 14.500 4 12 6ZM12 6v14.500"/>'),
  kapela: s('<circle cx="8" cy="8" r="3.500"/><circle cx="17" cy="9" r="2.800"/><path d="M2.500 20c0-4 2.500-6.500 5.500-6.500s5.500 2.500 5.500 6.500M15 14.500c4-1 6.500 1.500 6.500 5.500"/>'), dilna: s('<path d="M4 20 13 11M14 4.500a5 5 0 0 0-1.500 6.500L16 14.500a5 5 0 0 0 5-6.500l-3 3-3.500-3.500 3-3a5 5 0 0 0-3.500 0Z"/>'),
  uke: s('<path d="M20.500 3.500 13 11M19 2l3 3M12.500 11.500c-1.500-1.500-3.500-1-4.500.500-.500 1-1.500 1.300-2.500 1.500-3 .800-3.500 4-1.500 6s5.200 1.500 6-1.500c.200-1 .500-2 1.500-2.500 1.500-1 2.500-2.500 1-4Z"/><circle cx="8.500" cy="15.500" r="1.300" fill="currentColor"/>'), klavir: s('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M9 11v8M15 11v8"/><path d="M7.300 5v6h3.400V5M13.300 5v6h3.400V5" fill="currentColor"/>'),
  zamek: s('<rect x="5" y="11" width="14" height="10" rx="2.500"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'), dolu: s('<path d="M12 4v15M6 13.500 12 20l6-6.500"/>'), nahoru: s('<path d="M12 20V5M6 10.500 12 4l6 6.500"/>'), plus: s('<path d="M12 5v14M5 12h14"/>'), stazeni: s('<path d="M12 3v11M7 10l5 5 5-5M4 20h16"/>'),
};
export const ikona = n => I[n] || '';
export const IKONA_TYPU = { karty: 'ruka', ladeni: 'ladicka', ozvena: 'ozvena', rytmus: 'buben', sluch: 'ucho', najdi: 'lupa', pisen: 'nota', noty: 'noty', akord: 'akord', dynamika: 'hlas', prsty: 'ruka', artikulace: 'nota' };
