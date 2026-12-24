/*
 * prova_interfaccia.js - prove automatiche dell'interfaccia (index.html) in un browser vero
 *
 *   node sim/emulatore/prova_interfaccia.js            tutte le prove
 *   node sim/emulatore/prova_interfaccia.js tasto      solo quelle con «tasto» nel nome
 *
 * Serve Playwright con Chromium (npm install playwright && npx playwright install chromium):
 * e' uno strumento per le prove, la pagina pubblicata non lo usa.
 * Le prove di logica, che non hanno bisogno del browser, stanno in prova.js.
 */
"use strict";
const http = require("http"), fs = require("fs"), path = require("path");
const {chromium} = require("playwright");
const TIPI = {".html": "text/html; charset=utf-8", ".js": "text/javascript", ".svg": "image/svg+xml", ".webp": "image/webp"};
const PROVE = [], prova = (nome, f) => PROVE.push([nome, f]);
let errori = 0, browser, indirizzo;
const ok = (vero, testo) => { console.log(`  ${vero ? "OK  " : "ERRORE"} ${testo}`); if (!vero) errori++; };
// una pagina nuova con la memoria del browser vuota (o con i valori dati); gli errori della pagina fanno fallire la prova
async function pagina({larga = 1440, alta = 900, salvati = {}, prima = null, ...altro} = {}) {
  const c = await browser.newContext({viewport: {width: larga, height: alta}, ...altro}), p = await c.newPage();
  p.on("pageerror", e => ok(false, "eccezione nella pagina: " + e.message));
  p.on("console", m => { if (m.type() === "error") ok(false, "errore in console: " + m.text()); });
  await p.addInitScript(v => { if (!sessionStorage.fatto) { sessionStorage.fatto = 1; for (const k in v) localStorage.setItem(k, v[k]); } }, salvati);
  if (prima) await p.addInitScript(prima);
  await p.goto(indirizzo); await p.waitForFunction(() => window.schedaEmulata && schedaEmulata.tStateCount > 0);
  return p;
}
const premuti = p => p.evaluate(() => [...schedaEmulata.premuti].join());

prova("tasto della tastiera del PC rilasciato in un campo", async () => {
  const p = await pagina();
  await p.keyboard.down("5"); await p.waitForTimeout(150); ok(await premuti(p) === "5", "5 tenuto premuto: la scheda lo vede");
  await p.click("#addr"); await p.keyboard.up("5"); await p.waitForTimeout(400);
  ok(await premuti(p) === "", "rilasciato col fuoco nel campo indirizzo: il tasto si alza");
  await p.click("h1"); await p.keyboard.down("Shift"); await p.keyboard.down("a"); await p.waitForTimeout(150);
  await p.keyboard.up("Shift"); await p.keyboard.up("a"); await p.waitForTimeout(400);
  ok(await premuti(p) === "", "Maiusc lasciato prima della lettera: il tasto si alza");
  // con Maiusc premuto dopo, il tasto 5 al rilascio si chiama «%»: conta il tasto fisico
  await p.keyboard.down("5"); await p.waitForTimeout(150);
  await p.evaluate(() => document.body.dispatchEvent(new KeyboardEvent("keyup", {key: "%", code: "Digit5", bubbles: true}))); await p.waitForTimeout(400);
  ok(await premuti(p) === "", "5 premuto e «%» rilasciato (stesso tasto fisico): il tasto si alza"); await p.keyboard.up("5");
  await p.focus('#keys [data-k="7"]'); await p.keyboard.down("Enter"); await p.waitForTimeout(150); ok(await premuti(p) === "7", "Invio sul pulsante 7: premuto");
  await p.focus("#addr"); await p.keyboard.up("Enter"); await p.waitForTimeout(400);
  ok(await premuti(p) === "", "Invio rilasciato altrove: il tasto si alza");
});

prova("velocita' ridotta: cicli giusti nel ciclo principale", async () => {
  for (const didattica of [false, true]) {
    // l'orologio dei fotogrammi lo dà la prova: 60 al secondo esatti
    const p = await pagina({prima: () => { const veri = window.requestAnimationFrame.bind(window), coda = []; let t = null;
      window.requestAnimationFrame = f => (t === null ? veri(f) : coda.push(f)); window.fotogrammi = n => { if (t === null) t = performance.now(); for (; n--;) { t += 1000 / 60; for (const f of coda.splice(0)) f(t); } }; }});
    const d = await p.evaluate(async didattica => {
      document.querySelector("#vel").value = "0.001"; if (didattica) document.querySelector("#didOn").click();
      fotogrammi(1); await new Promise(si => setTimeout(si, 100)); fotogrammi(5);
      const a = schedaEmulata.tStateCount; fotogrammi(1200); return schedaEmulata.tStateCount - a;
    }, didattica);
    ok(Math.abs(d - 80000) < 60, `${didattica ? "modalità didattica, monitor al lavoro" : "senza modalità didattica"}: ${d} cicli in 20 s (attesi 80000)`);
  }
});

prova("telefono e finestre strette: riquadri larghi come la scheda, niente scorrimento di lato", async () => {
  for (const larga of [320, 360, 500, 700, 860]) {
    const p = await pagina({larga});
    const r = await p.evaluate(() => { const L = e => Math.round(e.getBoundingClientRect().width), sch = L(document.querySelector(".pcb"));
      return {sch, stretti: [...document.querySelectorAll("#vistaEmu .card")].filter(e => e.offsetParent && L(e) !== sch).map(e => `${e.id} ${L(e)}`), sborda: document.documentElement.scrollWidth - innerWidth}; });
    ok(!r.stretti.length, `a ${larga} px tutti i riquadri sono larghi ${r.sch} px come la scheda${r.stretti.length ? ", tranne " + r.stretti.join(", ") : ""}`);
    ok(r.sborda <= 0, `a ${larga} px la pagina non sborda (${r.sborda})`);
  }
});

prova("editor: avviso su un dw troppo grande", async () => {
  const p = await pagina(); await p.click("#tabFw"); await p.click("#fwtModifica");
  await p.evaluate(() => { const t = document.querySelector("#fwTxt"); t.value += "\n  dw 70000\n"; t.dispatchEvent(new Event("input")); }); await p.waitForTimeout(900);
  ok(/1 avviso/.test(await p.textContent("#fwBarra")), "la barra dell'editor segnala l'avviso");
  await p.click("#fwAssembla"); const e = await p.textContent("#fwEsito");
  ok(/il monitor è partito/.test(e) && /70000 non sta in 16 bit.*4464/.test(e), "«Assembla e prova» carica lo stesso, e spiega che resta 4464");
});

(async () => {
  const srv = http.createServer((q, r) => {
    const f = path.join(__dirname, q.url === "/" ? "index.html" : decodeURIComponent(q.url.split("?")[0]));
    fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, {"content-type": TIPI[path.extname(f)] || "application/octet-stream"}); r.end(b); });
  });
  await new Promise(si => srv.listen(0, "127.0.0.1", si)); indirizzo = `http://127.0.0.1:${srv.address().port}/`;
  browser = await chromium.launch();
  const filtro = (process.argv[2] || "").toLowerCase(); let n = 0;
  for (const [nome, f] of PROVE) if (nome.toLowerCase().includes(filtro)) {
    n++; console.log(`\nProva ${n}: ${nome}`);
    try { await f(); } catch (e) { ok(false, "prova interrotta: " + e.message.split("\n")[0]); }
    for (const c of browser.contexts()) await c.close();
  }
  await browser.close(); srv.close();
  console.log(errori ? `\n${errori} verifiche FALLITE.` : "\nTutte le verifiche riuscite."); process.exit(errori ? 1 : 0);
})();
