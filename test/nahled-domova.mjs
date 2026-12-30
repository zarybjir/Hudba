import { server, prohlizec, hrac } from './pomoc.mjs';
import fs from 'node:fs';
fs.mkdirSync('snimky', { recursive: true });
const s = await server();
try {
  for (const [sirka, vyska] of [[812,375],[640,360],[1180,820]]) {
    const {b,p} = await prohlizec(s.url,{sirka,vyska});
    try {
      await hrac(p);
      await p.evaluate(async () => {
        const st = await import('/js/stav.js');
        st.profil().jmeno = 'Eliška';
        st.profil().hvezdy['u1-1'] = 3;
        (await import('/js/obrazovky.js')).domov();
        await document.fonts.ready;
      });
      await p.waitForSelector('.domov .listek.je');
      await p.waitForTimeout(1200);
      async function snimek(typ) {
        const jmeno = 'snimky/' + sirka + '-' + typ;
        await p.screenshot({path:jmeno+'.png',animations:'disabled'});
        const m = await p.evaluate(()=>[...document.querySelectorAll('.domov button')].map(e=>{
          const {x,y,width:w,height:h}=e.getBoundingClientRect();
          return [e.dataset.a, ...[x,y,w,h].map(Math.round),e.contains(document.elementFromPoint(x+w/2,y+h/2))];
        }));
        fs.writeFileSync(jmeno+'.json', JSON.stringify(m));
      }
      await snimek('domov');
      if (sirka === 640) {
        await p.click('.domstraka');
        await snimek('rada');
        await p.evaluate(async () => {
          const o = await import('/js/obrazovky.js');
          o.domov();
          o.aktualizace.stav='pripravena';
          o.aktualizace.verze='1.42';
          o.ukazAktualizaci();
        });
        await p.waitForTimeout(550);
        await snimek('aktualizace');
      }
    } finally { await b.close(); }
  }
} finally { s.konec(); }
