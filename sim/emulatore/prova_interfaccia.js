/*
 * prova_interfaccia.js - prove automatiche dell'interfaccia (index.html) in un browser vero
 *
 *   node sim/emulatore/prova_interfaccia.js            tutte le prove
 *   node sim/emulatore/prova_interfaccia.js tasto      solo quelle con «tasto» nel nome
 *
 *   node sim/emulatore/prova_interfaccia.js 1/3        la prima di tre parti: si lanciano insieme e si fa prima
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
async function pagina({larga = 1440, alta = 900, salvati = {}, prima = null, intera = false, ...altro} = {}) {
  const c = await browser.newContext({viewport: {width: larga, height: alta}, ...altro}), p = await c.newPage();
  p.on("pageerror", e => ok(false, "eccezione nella pagina: " + (e.stack || e.message)));
  p.on("console", m => { if (m.type() === "error") ok(false, "errore in console: " + m.text()); });
  await p.addInitScript(v => { if (!sessionStorage.fatto) { sessionStorage.fatto = 1; for (const k in v) localStorage.setItem(k, v[k]); } }, salvati);
  if (prima) await p.addInitScript(prima);
  await p.goto(indirizzo); await p.waitForFunction(() => window.schedaEmulata && schedaEmulata.tStateCount > 0);
  // «Esempi spiegati» sta nelle impostazioni: chi tocca una sua casella prima le apre, come farebbe una persona
  for (const m of ["click", "tap", "selectOption", "fill"]) { const fai = p[m].bind(p); p[m] = async (q, ...x) => {
    if (/^#es(Sel|N1|N2|Testo|Carica|Mano)$/.test(q) && !await p.isVisible(q)) { if (!await p.isVisible("#imp")) await p.evaluate(() => document.querySelector("#impApri").click()); await p.evaluate(() => document.querySelector("#impTabEmu").click()); if (await p.isVisible("#mpChiudi")) await p.evaluate(() => document.querySelector("#mpChiudi").click()); }
    const r = await fai(q, ...x);
    // sul telefono l'esempio si apre a tutto schermo: le prove della pagina normale lo riducono subito (con «intera» resta aperto)
    if (!intera && /^#es(Carica|Mano)$/.test(q) && await p.evaluate(() => document.body.classList.contains("lezione"))) await p.evaluate(() => document.querySelector("#lezEsci").click());
    return r; }; }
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

prova("telefono: tab sempre in vista, scheda compatta, passo della guida in basso", async () => {
  for (const [larga, alta] of [[320, 568], [375, 730], [390, 664], [812, 330]]) {
    const p = await pagina({larga, alta, hasTouch: true, isMobile: true}), nome = `${larga} × ${alta}`;
    for (const t of ["tabEmu", "tabStati", "tabFw", "tabDebug", "tabCirc"]) {
      await p.click("#" + t); await p.waitForTimeout(250);
      const v = await p.evaluate(() => { const fuori = [...document.querySelectorAll(".tabs button")].filter(b => { const r = b.getBoundingClientRect(); return r.left < 0 || r.right > innerWidth || b.scrollWidth > b.clientWidth; }).length;
        const k = [...document.querySelectorAll("#keys .key, #kReset")].map(b => b.getBoundingClientRect()).filter(r => r.width), c = k.some((a, i) => k.some((b, j) => i < j && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1));
        return {fuori, copre: c, basso: Math.min(99, ...k.map(r => r.height)), n: k.length, sborda: document.documentElement.scrollWidth - innerWidth, pcb: document.querySelector(".pcb").getBoundingClientRect().height}; });
      ok(!v.fuori && v.sborda <= 0, `${nome} ${t}: i cinque tab ci stanno tutti e la pagina non sborda`);
      if (t !== "tabCirc") ok(v.n === 21 && !v.copre && v.basso >= 40, `${nome} ${t}: 21 tasti, nessuno sopra l'altro, alti almeno ${Math.round(v.basso)} px`);
      if (alta > 500 && t !== "tabCirc") ok(v.pcb < 320, `${nome} ${t}: scheda compatta (${Math.round(v.pcb)} px)`);
    }
    if (alta < 500) continue;
    await p.evaluate(() => scrollTo(0, 900)); await p.waitForTimeout(100); ok(await p.evaluate(() => Math.abs(document.querySelector("nav.tabs").getBoundingClientRect().top) < 1), `${nome}: scorrendo, i tab restano in alto`);
    await p.click("#tabEmu"); ok(!await p.isVisible("#gMob"), `${nome}: senza esempio niente passo in basso`);
    await p.click("#esCarica"); await p.waitForTimeout(900); await p.click("#gTasti"); await p.waitForTimeout(900);
    // il passo si legge sempre: nella guida se ci sta sotto i tasti, se no nella striscia in basso
    const siLegge = id => p.evaluate(id => { const e = document.querySelector(id), r = e.getBoundingClientRect(), g = document.querySelector("#gMob"); return g.hidden ? r.top > 50 && r.bottom < innerHeight : document.querySelector("#gMobFai").textContent === e.textContent; }, id);
    ok(await siLegge("#gFai"), `${nome}: ai tasti, il passo da fare si legge`);
    await p.evaluate(() => document.querySelector(".pcb").scrollIntoView()); await p.waitForTimeout(500); await p.setViewportSize({width: larga, height: Math.round(await p.evaluate(() => document.querySelector("#keys").getBoundingClientRect().bottom)) + 30}); await p.waitForTimeout(500); await p.evaluate(() => document.querySelector(".pcb").scrollIntoView()); await p.waitForTimeout(500);
    ok(await p.isVisible("#gMob"), `${nome}: se lo schermo è basso, il passo compare in basso`);
    await p.click("#gMob"); await p.waitForTimeout(500); ok(!await p.isVisible("#gMob") && await p.isVisible("#lezAv") && await p.evaluate(() => document.querySelector("#lezFai").textContent === document.querySelector("#gFai").textContent), `${nome}: toccandolo si torna all'esempio a tutto schermo`);
  }
});

// --- l'esempio a tutto schermo sul telefono: un solo tasto, «Avanti»
const inTelefono = (larga, alta) => pagina({larga, alta, hasTouch: true, isMobile: true, intera: true});
const statoLez = p => p.evaluate(() => { const q = x => document.querySelector(x), r = x => q(x).getBoundingClientRect(), pan = ["#guida", "#tAsm", "#cRegs", "#cMem"].filter(x => q(x).offsetParent || r(x).height > 0);
  const a = r("#lezAv"), g = r("#lezGiu"), pcb = r(".pcb");
  return {es: !!guidaEmulata.es, n: guidaEmulata.n, d: schedaEmulata.testoDisplay(), su: document.body.classList.contains("lezione"), tasti: q("#keys").offsetHeight > 0, fermo: q("#lezAv").disabled, avanti: q("#lezAv span").textContent, sotto: q("#lezAv small").textContent, fai: q("#lezFai").textContent, pan: pan.join(),
    dentro: a.bottom <= innerHeight && a.top > 0 && a.height >= 40 && q("#lezFai").clientHeight >= 18, copre: g.top < pcb.bottom - 1 && innerHeight > 500, sborda: document.documentElement.scrollWidth - innerWidth, y: scrollY}; });
const avanti = async p => { await p.waitForFunction(() => !guidaEmulata.es || !document.querySelector("#lezAv").disabled, null, {timeout: 20000}); await p.tap("#lezAv"); await p.waitForTimeout(200); };

for (const [larga, alta] of [[320, 568], [375, 629], [390, 730], [812, 340]]) prova(`telefono, esempio a tutto schermo: con «Avanti» si arriva in fondo a ${larga} x ${alta}`, async () => {
  await Promise.all([["0", "#esCarica"], ["5", "#esCarica"], ["0", "#esMano"]].map(async ([es, modo]) => {
    const p = await inTelefono(larga, alta), male = [], visti = new Set(); await p.selectOption("#esSel", es); await p.tap(modo); let k = 0, v;
    for (; k < 110; k++) { await p.waitForFunction(() => !guidaEmulata.es || !document.querySelector("#lezAv").disabled, null, {timeout: 20000}); v = await statoLez(p);
      if (!v.dentro || v.copre || v.sborda > 0 || v.y) male.push(JSON.stringify(v)); visti.add(v.sotto); if (v.avanti === "Fine" || !v.es) break; await avanti(p); }
    ok(v.avanti === "Fine" && v.n === await p.evaluate(() => guidaEmulata.passi.length - 1), `esempio ${es}, ${modo}: in fondo con ${k} tocchi, display ${v.d}`);
    ok(!male.length, `il tasto e il passo sono sempre in vista${male.length ? ", tranne " + male[0] : ""}`);
    ok(["premo io i tasti per te", "esegui questa riga"].every(x => visti.has(x)), "prima preme i tasti, poi esegue una riga alla volta");
    await p.waitForTimeout(700); await p.tap("#lezAv"); await p.waitForTimeout(400); ok(await p.evaluate(() => !guidaEmulata.es && !document.body.classList.contains("lezione") && document.querySelector("#didFasi").checked), "«Fine» torna alla pagina di partenza");
  }));
});

prova("telefono, esempio a tutto schermo: tasti a mano, indietro, veloce, fasi, linguette e riduci", async () => {
  const p = await inTelefono(375, 730), tocca = () => p.evaluate(() => [...document.querySelectorAll(".key.tocca")].map(x => x.dataset.k).join()); await p.selectOption("#esSel", "0"); await p.tap("#esCarica"); await p.waitForFunction(() => schedaEmulata.peek(0xFF56) === 1, null, {timeout: 15000});
  const luci = []; for (const k of ["ADDR", "8", "0", "0", "0"]) { luci.push(await tocca()); await p.tap(`.key[data-k="${k}"]`); await p.waitForTimeout(330); } ok(luci.join(" ") === "ADDR 8 0 0 0", "il tasto da premere è illuminato: " + luci.join(" "));
  await p.waitForFunction(() => guidaEmulata.n === 1); await p.waitForTimeout(100); ok(await tocca() === "RUN", "poi tocca a RUN"); await avanti(p); await p.waitForFunction(() => /esegui questa riga/.test(document.querySelector("#lezAv").textContent));
  let v = await statoLez(p); ok(v.pan === "#tAsm" && !v.tasti && /^ld a,\(9000h\)/.test(v.fai), "parte il programma: si vede il programma, i tasti si nascondono, e c'è la prima riga");
  await avanti(p); ok(/^ld b,a/.test((await statoLez(p)).fai) && /Fatto/.test(await p.textContent("#faseTit")), "«Avanti» esegue una riga intera"); await p.tap("#lezInd"); await p.waitForTimeout(200); ok(/^ld a,/.test((await statoLez(p)).fai), "la freccia torna alla riga di prima");
  await p.tap('#lezRit [data-fasi="1"]'); await avanti(p); await avanti(p); ok(/^ld a,.*Manca/.test((await statoLez(p)).fai) && /fase 2 di/.test(await p.textContent("#faseNum")), "con «Ogni piccola fase» ogni tocco è una fase");
  await p.tap('#lezRit [data-fasi=""]'); await p.waitForTimeout(100); for (const [k, id] of [["reg", "#cRegs"], ["mem", "#cMem"], ["guida", "#guida"], ["prog", "#tAsm"]]) { await p.tap(`#lezTab [data-pan=${k}]`); ok((await statoLez(p)).pan === id, `linguetta ${k}: si vede solo ${id}`); }
  await p.tap("#lezEsci"); await p.waitForTimeout(200); ok(!(await statoLez(p)).su && await p.isVisible("#tabFw") && await p.isVisible("#gMob"), "ridotto: torna la pagina, con il passo in basso"); await p.click("#tabFw"); ok(!await p.isVisible("#gMob"), "negli altri tab non copre niente"); await p.click("#tabEmu"); await p.tap("#gMob"); await p.waitForTimeout(200); ok((await statoLez(p)).su, "un tocco e si riapre");
  await p.tap("#lezVel"); await p.waitForFunction(() => schedaEmulata.testoDisplay() === "  = 60", null, {timeout: 15000}); ok(true, "«Vai veloce» arriva al risultato"); await p.waitForFunction(() => guidaEmulata.n === 2 && !guidaEmulata.fatto); await avanti(p); await p.waitForFunction(() => guidaEmulata.n === 3, null, {timeout: 15000}); await p.waitForTimeout(200);
  ok(await p.evaluate(() => document.querySelector("#didVel").value) === "0" && (await statoLez(p)).pan === "#guida", "finito il programma si torna a un passo alla volta, sulla spiegazione");
  // fuori strada: il display è altrove, ma «Avanti» ritrova la cella giusta
  await avanti(p); await p.waitForFunction(() => guidaEmulata.n === 4 && !guidaEmulata.fatto, null, {timeout: 15000}); for (const k of ["ADDR", "8", "0", "0", "5"]) { await p.tap(`.key[data-k="${k}"]`); await p.waitForTimeout(300); } await avanti(p); await p.waitForFunction(() => guidaEmulata.n === 5, null, {timeout: 8000}).catch(() => {}); ok((await statoLez(p)).n === 5 && (await statoLez(p)).d === "9001.17", "chi si è spostato con i tasti non resta bloccato");
  const c = await pagina({larga: 1440, intera: true}); await c.click("#esCarica"); await c.waitForTimeout(300); ok(!await c.isVisible("#lezAv") && await c.isVisible("#gFai") && await c.isVisible("#tabFw") && await c.evaluate(() => document.querySelector("#didFasi").checked), "sul computer resta tutto com'era");
});

prova("telefono, esempio a tutto schermo: contatore e scritta si fermano con «Avanti»", async () => {
  await Promise.all(["4", "6"].map(async es => {
    const p = await inTelefono(390, 730), v = () => statoLez(p); await p.selectOption("#esSel", es); await p.tap("#esCarica"); for (let k = 0; k < 20 && !/esegui questa riga/.test((await v()).sotto); k++) await avanti(p);
    await p.tap("#lezVel"); await p.waitForFunction(() => /^Premi un tasto/.test(document.querySelector("#lezFai").textContent), null, {timeout: 25000}); await p.waitForTimeout(300);
    const a = await v(); ok(a.tasti && a.sotto === "premo io il tasto per te" && !/^PC/.test(a.d), `esempio ${es}: corre, ma si legge di premere un tasto: ${a.fai}`);
    await avanti(p); await p.waitForFunction(() => /^PC\./.test(schedaEmulata.testoDisplay()), null, {timeout: 5000}); ok(true, "«Avanti» lo preme e il programma si ferma"); }));
});

prova("telefono, esempio a tutto schermo: RUN lasciato in tempo, annullato, e niente avanzi nell'esempio dopo", async () => {
  const p = await inTelefono(390, 730), scelto = q => p.evaluate(q => document.querySelector(q).value, q), aRun = async () => { await avanti(p); await p.waitForFunction(() => guidaEmulata.n === 1 && !document.querySelector("#lezAv").disabled, null, {timeout: 15000}); };
  await p.selectOption("#esSel", "0"); await p.tap("#esCarica"); await aRun(); await p.tap("#lezAv"); await p.waitForTimeout(300); await p.tap("#lezInd"); await p.waitForTimeout(500);
  ok(await premuti(p) === "" && !/run/.test((await v0()).d), "«indietro» mentre preme RUN: il tasto si alza subito e il programma non parte");
  function v0() { return statoLez(p); }
  await p.evaluate(() => document.querySelector("#gRic").click()); await aRun(); const t = Date.now(); await p.tap("#lezAv"); await p.waitForFunction(() => /esegui questa riga/.test(document.querySelector("#lezAv").textContent)); ok(Date.now() - t < 2500, `RUN si alza quando compare «run»: ${Date.now() - t} ms`);
  await p.tap('#lezRit [data-fasi="1"]'); await p.evaluate(() => document.querySelector("#gRic").click()); await p.waitForTimeout(200); ok(!await p.isChecked("#didFasi"), "Ricomincia: di nuovo una riga alla volta");
  await aRun(); await avanti(p); await p.waitForFunction(() => /esegui questa riga/.test(document.querySelector("#lezAv").textContent)); await p.tap("#lezVel"); await p.waitForTimeout(60);
  await p.evaluate(() => { while (guidaEmulata.n < guidaEmulata.passi.length - 1) document.querySelector("#gAv").click(); document.querySelector("#gAv").click(); }); await p.waitForTimeout(300); ok(await scelto("#didVel") === "0" && await p.evaluate(() => !guidaEmulata.es), "«Fine» mentre corre: torna un passo alla volta");
});

prova("telefono: se scrivi un numero sbagliato, l'avviso si legge senza scorrere", async () => {
  for (const alta of [730, 600]) {
    const p = await pagina({larga: 375, alta, hasTouch: true, isMobile: true});
    await p.click("#esMano"); await p.waitForTimeout(900); await p.evaluate(() => document.querySelector(".pcb").scrollIntoView()); await batti(p, "z9000x99"); await p.waitForTimeout(600);
    const v = await p.evaluate(() => { const a = document.querySelector("#gAttento"), r = a.getBoundingClientRect(), g = document.querySelector("#gMob"); return {c: !a.hidden, tasti: document.querySelector("#kReset").getBoundingClientRect().top > 0, striscia: !g.hidden, legge: g.hidden ? r.top > 50 && r.bottom < innerHeight : document.querySelector("#gMobFai").textContent === a.textContent}; });
    ok(v.c && v.tasti && v.legge, `alta ${alta}: avviso leggibile e tasti ancora in vista (${v.striscia ? "nella striscia in basso" : "nella guida"})`);
  }
});

prova("telefono: il tab Emulatore parte pulito, e il resto compare quando serve", async () => {
  const p = await pagina({larga: 375, alta: 730, hasTouch: true, isMobile: true}), ordine = () => p.evaluate(() => [...document.querySelectorAll("#vistaEmu .pcb, #vistaEmu .card")].filter(e => e.offsetParent).map(e => [e.id || "scheda", e.getBoundingClientRect().top]).sort((a, b) => a[1] - b[1]).map(x => x[0]).join(" "));
  const a = await ordine(); ok(a === "scheda guida cRegs cMem cPorta" && await p.isVisible("#gVuoto .b"), "all'apertura: " + a);
  ok(!await p.isVisible("#regs2") && !/I'|A'|ombra/.test(await p.textContent("#regs")) && /PC/.test(await p.textContent("#regs")), "registri: in vista solo quelli principali");
  await p.click("#altriReg summary"); ok(await p.isVisible("#regs2") && await p.evaluate(() => document.querySelectorAll("#regs2 div").length) === 14, "«Altri registri» apre i registri ombra con i loro flag, R e le interruzioni");
  ok(!await p.isVisible("#bits"), "Porta di uscita chiusa"); await p.click("#portaApri"); ok(await p.isVisible("#bits") && await p.isVisible("#max"), "si apre toccandola"); await p.click("#portaApri"); ok(!await p.isVisible("#bits"), "e si richiude");
  await p.click("#esCarica"); await p.waitForTimeout(500); const d = await ordine(); ok(d === "scheda guida cRegs cMem cPorta" && await p.isVisible("#gFai"), "caricato un esempio compare la guida: " + d);
  await p.evaluate(() => document.querySelector("#gTasti").click()); await p.waitForTimeout(700); await batti(p, "z8000"); await p.keyboard.down("r"); await p.waitForTimeout(1600); await p.keyboard.up("r"); await p.waitForTimeout(500);
  await p.click("#didPasso"); await p.waitForTimeout(300); const b = await ordine(); ok(/^scheda guida tAsm cRegs( busDet)? cMem cPorta$/.test(b), "con il programma in corso: " + b);
  await p.click("#esMano"); await p.waitForTimeout(500); ok(/ guida tAsm cRegs /.test(await ordine()), "con «Lo scrivo io» compare l'Assembly");
  await p.setViewportSize({width: 1440, height: 900}); await p.waitForTimeout(300);
  ok(await p.isVisible("#bits") && await p.isVisible("#portaTit") && !await p.isVisible("#portaApri") && !await p.isVisible("#altriReg") && /A'/.test(await p.textContent("#regs")), "allargando la finestra torna tutto com'è sul computer");
  const c = await pagina({larga: 1440}); ok(await c.isVisible("#guida") && await c.isVisible("#tAsm") && await c.isVisible("#bits") && !await c.isVisible("#portaApri") && !await c.isVisible("#altriReg"), "sul computer si vede tutto come prima");
});

prova("telefono: mentre scrivi un byte la pagina non si muove", async () => {
  for (const modo of ["#esMano", "#esCarica"]) {
    const p = await pagina({larga: 375, alta: 730, hasTouch: true, isMobile: true}); await p.selectOption("#esSel", "0"); await p.click(modo); await p.waitForTimeout(700); await p.evaluate(() => document.querySelector("#gTasti").click()); await p.waitForTimeout(900);
    const y = () => p.evaluate(() => Math.round(scrollY)), y0 = await y(), mosse = [], tocca = async (t, ms = 330) => { for (const k of t.split(" ")) { await p.tap(`.key[data-k="${k}"]`); await p.waitForTimeout(ms); if (Math.abs(await y() - y0) > 2) mosse.push(k); } };
    await tocca("ADDR 9 0 0 0 DATA 2"); await p.waitForTimeout(1500); ok(!mosse.length && Math.abs(await y() - y0) < 3, `${modo}: dopo la prima cifra resta ferma${mosse.length ? ", si muove con " + mosse : ""}`);
    if (modo === "#esCarica") continue;
    await tocca("6"); await p.waitForTimeout(300); ok(/^Attento: nella cella 9000 c'è 26/.test(await p.textContent("#gMobFai")), "una cifra sbagliata è detta nel riquadro in basso");
    await tocca("2 5 NEXT 1"); await p.waitForTimeout(1500); ok(!mosse.length && Math.abs(await y() - y0) < 3, "ferma anche con la cifra corretta, NEXT e la prima cifra dopo");
    await tocca("7 ADDR 8 0 0 0"); await p.waitForTimeout(800); ok(!mosse.length && Math.abs(await y() - y0) < 3 && /^Passo 2/.test(await p.textContent("#gMobNum")), "chi continua subito a scrivere non viene spostato, e in basso c'è già il passo 2");
    await tocca("DATA 3 A NEXT 0 0 NEXT 9"); ok(!mosse.length, "ferma anche scrivendo il programma"); await p.tap('.key[data-k="0"]'); await p.waitForTimeout(2300);
    ok(await p.evaluate(() => { const r = document.querySelector("#gFai").getBoundingClientRect(); return r.top > 50 && r.bottom < innerHeight; }), "finito il passo, e fermi un momento, si va alla guida");
    await p.evaluate(() => { const e = guidaEmulata.es; e.bin.forEach((b, k) => { schedaEmulata.sram[k] = b; }); document.querySelector("#gTasti").click(); }); await p.waitForTimeout(900);
    await batti(p, "z8000"); await p.keyboard.down("r"); await p.waitForTimeout(1600); await p.keyboard.up("r"); await p.waitForTimeout(1200);
    ok(await p.evaluate(() => { const r = document.querySelector("#didPasso2").getBoundingClientRect(); return r.top > 50 && r.bottom < innerHeight; }), "partito il programma, si va a «Prossima fase»");
    const y1 = await y(); await p.click("#didPasso2"); await p.waitForTimeout(900); ok(Math.abs(await y() - y1) < 3 && await p.evaluate(() => { const r = document.querySelector("#faseTit").getBoundingClientRect(); return r.top > 50 && r.bottom < innerHeight; }), "e il racconto compare lì sotto, senza che la pagina si muova");
  }
});

prova("telefono: riquadro Assembly in grande, riga di adesso intera e tasti che si nascondono", async () => {
  const p = await pagina({larga: 375, alta: 730, hasTouch: true, isMobile: true}); await p.selectOption("#esSel", "0"); await p.click("#esMano"); await p.waitForTimeout(300); await p.click("#asmPieno");
  const m = () => p.evaluate(() => { const L = document.querySelector("#asmLst").getBoundingClientRect(), t = document.querySelector("#asmLst .ora .testa").getBoundingClientRect(); return {alto: Math.round(L.height), intera: t.top >= L.top - 1 && t.bottom <= L.bottom}; });
  await batti(p, "z9000x25n17"); await p.waitForTimeout(1300); const a = await m(); ok(a.alto >= 250 && a.intera, `spiegazione alta ${a.alto} px, i numeri da scrivere si vedono interi`);
  await p.setViewportSize({width: 375, height: 640}); await p.waitForTimeout(200); ok((await m()).intera, "anche se la finestra si accorcia"); await p.setViewportSize({width: 375, height: 730});
  await p.evaluate(() => { document.querySelector("#asmLst").scrollTop += 90; }); ok((await m()).intera, "e anche scorrendo la spiegazione");
  await p.click("#asmTasti"); await p.waitForTimeout(200); const b = await m(); ok(!await p.isVisible("#keys") && await p.isVisible("#disp") && b.alto > a.alto + 150, `«Nascondi tasti»: la spiegazione passa a ${b.alto} px`);
  await p.click("#asmTasti"); ok(await p.isVisible("#keys"), "«Mostra tasti» li rimette"); await p.click("#asmTasti"); await p.click("#asmPieno"); ok(await p.isVisible("#keys"), "tornando piccolo i tasti ci sono");
  const c = await pagina({larga: 1440}); await c.selectOption("#esSel", "0"); await c.click("#esMano"); await c.waitForTimeout(300); await c.click("#asmPieno"); ok(!await c.isVisible("#asmTasti"), "sul computer il tasto non serve e non c'è");
});

prova("telefono: la mappa degli stati e la spiegazione dei componenti si portano in vista", async () => {
  const p = await pagina({larga: 390, alta: 664, hasTouch: true, isMobile: true}); await p.waitForFunction(() => macchinaStati.stato === "ind", null, {timeout: 15000}); await p.click("#tabStati");
  await batti(p, "z8000x3e"); await p.waitForTimeout(900);
  ok(await p.evaluate(() => { const r = document.querySelector(".statisvg .nodo.attivo").getBoundingClientRect(), w = document.querySelector(".diawrap").getBoundingClientRect(); return r.left >= w.left && r.right <= w.right; }), "il riquadro giallo è tutto dentro la mappa");
  await p.click("#tabCirc"); await p.waitForSelector("#ciSchede button"); await p.waitForTimeout(500); const r = await p.locator("#ciScheda").boundingBox();
  await p.touchscreen.tap(r.x + r.width * .27, r.y + r.height * .36); await p.waitForTimeout(900);
  ok(await p.evaluate(() => document.querySelector("#ciInfoTit").textContent === "Il componente scelto" && document.querySelector("#ciInfoBox").getBoundingClientRect().top < innerHeight - 200), "toccato un chip, la spiegazione si vede");
});

prova("editor: avviso su un dw troppo grande", async () => {
  const p = await pagina(); await p.click("#tabFw"); await p.click("#fwtModifica");
  await p.evaluate(() => { const t = document.querySelector("#fwTxt"); t.value += "\n  dw 70000\n"; t.dispatchEvent(new Event("input")); }); await p.waitForTimeout(900);
  ok(/1 avviso/.test(await p.textContent("#fwBarra")), "la barra dell'editor segnala l'avviso");
  await p.click("#fwAssembla"); const e = await p.textContent("#fwEsito");
  ok(/il monitor è partito/.test(e) && /70000 non sta in 16 bit.*4464/.test(e), "«Assembla e prova» carica lo stesso, e spiega che resta 4464");
});

// modalità didattica «una fase alla volta»: esegue il programma dato da 8000 e restituisce i testi delle fasi
async function fasi(p, byte, regs = {}, istruzioni = 1) {
  return p.evaluate(async ([byte, regs, istruzioni]) => {
    const $ = x => document.querySelector(x), s = schedaEmulata, attesa = () => new Promise(si => requestAnimationFrame(() => requestAnimationFrame(si)));
    if (!$("#didOn").checked) $("#didOn").click();
    $("#didVel").value = "0"; $("#didVel").dispatchEvent(new Event("change")); s.reset();
    byte.forEach((b, i) => s.poke(0x8000 + i, b));
    Object.assign(s.cpu.regs, {pc: 0x8000, sp: 0xFE00, halted: 0}, regs);
    const testi = [];
    for (let q = 0, ultimo = "", ist = 0; q < 200 && ist < istruzioni; q++) {
      $("#didPasso").click(); await attesa();
      const t = $("#faseBox").innerText; if (t === ultimo) continue; ultimo = t; testi.push(t); if (/Ultima fase/.test(t)) ist++;
    }
    return testi;
  }, [byte, regs, istruzioni]);
}

prova("memoria: un indirizzo che non è esadecimale viene detto, non diventa un altro", async () => {
  const p = await pagina({larga: 1440}), vedi = async v => { await p.fill("#addr", v); await p.waitForTimeout(150); return p.textContent("#mem"); };
  for (const v of ["ciao", "90G0", "", "-1"]) { const t = await vedi(v); ok(/esadecimale/.test(t) && !/^\w{4}  /.test(t), `«${v}»: ${t.slice(0, 70)}`); }
  for (const [v, a] of [["9000", "9000"], ["90", "0090"], [" 80 ", "0080"], ["fFf0", "FFF0"]]) { const t = await vedi(v); ok(t.startsWith(a + "  "), `«${v}»: ${t.slice(0, 12)}`); }
});
prova("guasto del tasto: la guida dice anche dell'ultima domanda sul RESET", async () => {
  const p = await pagina({larga: 1440}); await p.click("#tabDebug"); await p.selectOption("#dbGuasto", "tasto");
  await p.waitForFunction(() => collegamento.attivo, null, {timeout: 15000});
  const testo = await p.textContent("#dbPassi"); ok(/prova tastiera/.test(testo) && /Per ultimo[^.]*RESET/.test(testo), "dopo i tasti c'è la domanda sul RESET");
});
prova("didattica: programma cambiato a mano", async () => {
  const p = await pagina();
  await p.selectOption("#esSel", "0"); await p.click("#esCarica");
  const somma = await p.evaluate(() => ESEMPI[0].bin);
  let t = (await fasi(p, somma)).join("\n");
  ok(/ld a,\(0x9000\)/.test(t), "programma originale: ld a,(0x9000)");
  t = (await fasi(p, [0x3A, 0x05, ...somma.slice(2)])).join("\n");
  ok(/ld a,\(0x9005\)/i.test(t) && !/9000/.test(t), "operando cambiato in 9005: la spiegazione dice 9005 e mai 9000");
  t = (await fasi(p, [0x3E, 0x07, 0xFF])).join("\n");
  ok(/ld a,0x07/.test(t) && !/\(byte/.test(t), "3E 07 scritto a mano: «ld a,0x07»");
});

prova("didattica: spiegazioni giuste per tutte le istruzioni scritte a mano", async () => {
  const p = await pagina();
  // [byte, registri, frasi che ci devono essere, frasi false che non ci devono essere]
  const CASI = [
    ["ld (ix-3),7", [0xDD, 0x36, 0xFD, 0x07], {ix: 0x9010}, [/ld \(ix-3\),0x07/, /IX − 3, cioè 900D/], [/16 bit/]],
    ["rlc (iy+2)", [0xFD, 0xCB, 0x02, 0x06], {iy: 0x9000}, [/rlc \(iy\+2\)/, /cioè 9002/, /seconda parte dell'istruzione/], [/16 bit/]],
    ["push ix", [0xDD, 0xE5], {ix: 0x1234}, [/IX = 1234: è il numero da salvare/], [/spostamento/]],
    ["sbc a,a con C = 1", [0x9F], {a: 0x12, f: 1}, [/18 − 18 − 1 = −1, sotto zero/], []],
    ["adc a,0 con A = FF e C = 1", [0xCE, 0x00], {a: 0xFF, f: 1}, [/255 \+ 0 \+ 1 = 256, che non sta in un byte/], []],
    ["add hl,de oltre FFFF", [0x19], {hl: 0x9000, de: 0x9100}, [/36864 \+ 37120 = 73984, che non sta in 16 bit/], [/= 8448/]],
    ["add hl,sp", [0x39], {hl: 0x1000}, [/HL \+ SP = 1000 \+ FE00/], []],
    ["rla con Z = 1", [0x17], {a: 0x12, f: 0x41}, [/Z e S restano com'erano/], [/il risultato è zero/]],
    ["bit 0,a", [0xCB, 0x47], {a: 0x12, f: 1}, [/il bit 0 è 0/, /C resta com'era: vale 1/], [/riporto/]],
    ["jp pe,9000", [0xEA, 0x00, 0x90], {f: 4}, [/P\/V = 1, quindi salta/], []],
    ["ld sp,hl", [0xF9], {hl: 0x9100}, [/il numero da copiare in SP/], [/da sommare/]],
    ["jr 8002", [0x18, 0x00], {}, [/jr 0x8002/, /di quanto saltare/], []],
  ];
  for (const [nome, byte, regs, si, no] of CASI) {
    const t = (await fasi(p, byte, regs)).join("\n"), manca = si.filter(r => !r.test(t)), falso = no.filter(r => r.test(t));
    ok(!manca.length && !falso.length, nome + (manca.length ? `: manca ${manca}` : "") + (falso.length ? `: dice il falso, ${falso}` : ""));
  }
});

prova("didattica: scritture nello stack e byte FF scritto dall'utente", async () => {
  const p = await pagina();
  let t = (await fasi(p, [0xD5], {de: 0x1234})).join("\n");
  ok(/mette da parte DE, un byte/.test(t) && !/indirizzo a cui tornare/.test(t), "PUSH DE: nello stack va DE, non un indirizzo di ritorno");
  t = (await fasi(p, [0xCD, 0x00, 0x90])).join("\n");
  ok(/indirizzo a cui tornare/.test(t), "CALL: nello stack va l'indirizzo di ritorno");
  // esempio 1 caricato, l'utente mette FF al posto della seconda istruzione: è una fine vera, va spiegata
  await p.selectOption("#esSel", "0"); await p.click("#esCarica"); await p.waitForTimeout(300);
  const somma = await p.evaluate(() => ESEMPI[0].bin);
  t = (await fasi(p, [...somma.slice(0, 3), 0xFF, ...somma.slice(4)], {}, 2)).join("\n");
  ok(/8003 rst 0x38/.test(t), "FF scritto in 8003: la fine del programma è spiegata");
});

// scheda Firmware con un sorgente scritto dall'utente; spiega(p, testo) apre la riga che contiene il testo e ne dà la spiegazione
async function firmware(p, righe) {
  await p.click("#tabFw"); await p.click("#fwtModifica"); await p.fill("#fwTxt", righe.join("\n"));
  await p.click("#fwAssembla"); await p.waitForTimeout(200); await p.click("#fwtStudia");
}
async function spiega(p, testo) {
  return p.evaluate(t => { const el = [...document.querySelectorAll("#fwLst .fr")].find(x => x.querySelector(".fc").textContent.includes(t)); if (!el.querySelector(".fwdet")) el.querySelector(".fb").click();
    const d = document.querySelector(".fwdet"); return el.querySelector(".ft")?.textContent + "\n" + d.innerText + "\n" + d.innerHTML; }, testo);
}

prova("ADDR tenuto premuto: apre i registri, e la mappa degli stati lo mostra", async () => {
  const p = await pagina(), tieni = async (t, ms) => { await p.locator(`#keys [data-k="${t}"]`).hover(); await p.mouse.down(); await p.waitForTimeout(ms); await p.mouse.up(); await p.waitForTimeout(250); };
  const d = () => p.evaluate(() => schedaEmulata.testoDisplay()), stato = () => p.evaluate(() => macchinaStati.storia[0]);
  await p.waitForFunction(() => macchinaStati.stato === "ind", null, {timeout: 15000});
  await tieni("ADDR", 1500); ok(await d() === "PC.8000" && /Memoria: indirizzo → Registri \(ADDR tenuto\)/.test(await stato()), `dal modo indirizzo: ${await d()}, ${await stato()}`);
  ok(await p.evaluate(() => { const g = document.querySelector("#statiSvg .arco.ultimo text"); return g && g.textContent; }) === "ADDR tenuto 1 s", "la mappa accende la freccia «ADDR tenuto 1 s»");
  await tieni("ADDR", 100); ok(/^8000/.test(await d()), "ADDR breve torna alla memoria: " + await d());
  await p.keyboard.down("z"); await p.waitForTimeout(1500); await p.keyboard.up("z"); await p.waitForTimeout(250); ok(await d() === "PC.8000", "anche col tasto Z del computer: " + await d());
  // un passo passa dallo stesso sottoprogramma, ma non è ADDR tenuto
  await p.evaluate(() => { schedaEmulata.writeMemory(0x8000, 0); schedaEmulata.writeMemory(0x8001, 0); }); await tieni("RUN", 100);
  ok(await d() === "PC.8001" && !/ADDR/.test(await stato()), `un passo non viene scambiato per ADDR: ${await stato()}`);
  await p.context().close();
});
prova("impostazioni: ingranaggio, velocità, pausa e collegamento, su computer e telefono", async () => {
  for (const [larga, alta, tel] of [[1440, 900], [390, 760, 1], [320, 568, 1], [740, 360, 1]]) {
    const p = await pagina({larga, alta, ...(tel ? {hasTouch: true, isMobile: true} : {})}), box = id => p.locator(id).boundingBox(), nome = `${larga} x ${alta}`, aperto = () => p.isVisible("#imp");
    const tocca = q => tel ? p.tap(q) : p.click(q);
    ok(!await aperto() && !await p.isVisible("#impSpia"), `${nome}: chiuse di serie`);
    const g = await box("#impApri"), q = await box("#gdApri"), h = await p.evaluate(() => { const r = document.createRange(); r.selectNodeContents(document.querySelector("h1")); const b = r.getBoundingClientRect(); return [b.left, b.right]; });
    ok((g.x + g.width <= h[0] || g.x >= h[1]) && q.x >= h[1] && (g.x + g.width <= q.x), "ingranaggio e punto interrogativo non coprono il titolo");
    await tocca("#impApri"); const i = await box("#imp"), d = await box("#disp"), sopra = !(i.x >= d.x + d.width || i.x + i.width <= d.x || i.y >= d.y + d.height || i.y + i.height <= d.y);
    ok(await aperto() && i.x >= 0 && i.x + i.width <= larga && i.y >= 0 && i.y + i.height <= alta + 1 && (tel ? i.width === larga && i.height === alta : !sopra), tel ? "sul telefono prendono tutto lo schermo" : "si aprono dentro lo schermo e il display resta in vista");
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.querySelector(".imptesto").scrollWidth <= document.querySelector(".imptesto").clientWidth), "niente esce di lato");
    ok(!await p.isVisible("#lgStacca") && !await p.isVisible("#velNota") && await p.isVisible("#lgSimula"), "si vede solo quello che serve adesso");
    if (tel) ok(await p.evaluate(() => [...document.querySelectorAll("#imp button,#imp select,#imp input:not([type=checkbox]),#imp label.chk")].filter(e => e.offsetParent).every(e => e.offsetHeight >= 44 && (/BUTTON|LABEL/.test(e.tagName) || parseFloat(getComputedStyle(e).fontSize) >= 16))), "tasti alti almeno 44 px, caselle senza zoom dell'iPhone");
    await tocca("#pausa"); await p.waitForTimeout(100); ok(await aperto() && await p.textContent("#pausa") === "Riprendi" && await p.isVisible("#impSpia"), "Pausa: resta aperto e compare il puntino");
    await tocca("#pausa"); await p.selectOption("#vel", "0.1"); await p.waitForTimeout(100); ok(await p.isVisible("#impSpia") && await p.textContent("#stato") === "rallentato", "velocità ridotta: puntino e scritta");
    await p.selectOption("#vel", "1"); await p.waitForTimeout(100); ok(!await p.isVisible("#impSpia"), "velocità vera: il puntino sparisce");
    const n = await p.evaluate(() => schedaEmulata.peek(0xFF52)); await p.locator("#impTit").focus(); await p.keyboard.press("Escape"); await p.waitForTimeout(150);
    ok(!await aperto() && await p.evaluate(() => schedaEmulata.peek(0xFF52)) === n, "Esc chiude il pannello e non fa RESET");
    await tocca("#impApri"); if (larga === 1440) { await p.click('#keys [data-k="5"]'); ok(await aperto(), "con le impostazioni aperte i tasti della scheda si usano"); }
    await tocca(tel ? "#impChiudi" : "#impApri"); ok(!await aperto(), tel ? "✕ le chiude" : "l'ingranaggio le richiude"); await tocca("#impApri"); await p.evaluate(() => document.querySelector("#cRegs").dispatchEvent(new PointerEvent("pointerdown", {bubbles: true}))); ok(!await aperto(), "toccando fuori si chiudono");
    await tocca("#impApri"); await p.locator("#lgSimula").scrollIntoViewIfNeeded(); await tocca("#lgSimula"); await p.waitForFunction(() => collegamento.attivo, null, {timeout: 20000}); await p.waitForTimeout(200);
    await tocca("#impChiudi"); ok(await p.isVisible("#ledScheda") && await p.isVisible("#impSpia"), "scheda simulata collegata: spia e puntino");
    await p.evaluate(() => { schedaEmulata.writeMemory(0xFF24, 0x55); }); await tocca('#keys [data-k="NEXT"]'); await p.waitForFunction(() => collegamento.allarme, null, {timeout: 8000}).catch(() => {}); await p.waitForTimeout(150);
    ok(await aperto() && await p.isVisible("#lgAllarme"), "se la scheda è diversa si aprono da sole sull'avviso"); await p.context().close();
  }
});
prova("impostazioni: divise per tab, un solo indirizzo, raggiungibili anche a tutta finestra", async () => {
  for (const [larga, alta, tel] of [[1440, 900], [390, 760, 1], [320, 568, 1], [740, 360, 1]]) {
    const p = await pagina({larga, alta, ...(tel ? {hasTouch: true, isMobile: true} : {})}), nome = `${larga} x ${alta}`, vedi = q => p.isVisible(q), tocca = q => tel ? p.tap(q) : p.click(q);
    await tocca("#impApri"); ok(await vedi("#vel") && !await vedi("#impFw"), `${nome}: dal tab Emulatore si apre il gruppo Emulatore`);
    await tocca("#impTabFw"); ok(await vedi("#fwTrad") && await vedi("#edPiu") && !await vedi("#vel"), "si passa al gruppo Firmware"); await tocca("#impChiudi");
    await tocca("#tabFw"); await tocca("#impApri"); ok(await vedi("#impFw") && !await vedi("#impEmu"), "dal tab Firmware si apre il gruppo Firmware");
    ok(await p.evaluate(() => { const t = document.querySelector(".imptesto"), i = imp.getBoundingClientRect(); return t.scrollWidth <= t.clientWidth && i.left >= 0 && i.right <= innerWidth && document.documentElement.scrollWidth <= innerWidth; }), "niente esce di lato");
    if (tel) ok(await p.evaluate(() => [...document.querySelectorAll("#imp button,#imp select,#imp label.chk")].filter(e => e.offsetParent).every(e => e.offsetHeight >= 44)), "tasti e caselle alti almeno 44 px");
    await tocca("#impChiudi");
    const trad = () => p.evaluate(() => document.querySelector("#fwStudia .fwlst").scrollHeight), prima = await trad();
    await tocca("#fwStudia .impqui"); await p.uncheck("#fwTrad"); ok(await trad() < prima * .8, "senza traduzione il listato si accorcia"); await p.check("#fwTrad"); await tocca("#impChiudi");
    for (const [sotto, pan, dentro] of [["#fwtModifica", "#fwModifica", "#edAcapo"], ["#fwtHex", "#fwHex", "#hxCod"], ["#fwtStudia", "#fwStudia", "#fwSegui"]]) {
      await tocca(sotto); await tocca(pan + " .espandi"); await tocca(pan + " .impqui"); await p.waitForTimeout(60);
      ok(await p.evaluate(q => { const r = document.querySelector(q).getBoundingClientRect(), t = document.querySelector(".imptesto").getBoundingClientRect(), e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return !!e && imp.contains(e) && r.top >= t.top - 1 && r.bottom <= t.bottom + 1; }, dentro), `${pan} a tutta finestra: ${dentro} si vede e si tocca`);
      await p.keyboard.press("Escape"); ok(!await vedi("#imp") && await p.evaluate(q => document.querySelector(q).classList.contains("pieno"), pan), "il primo Esc chiude solo le impostazioni"); await p.keyboard.press("Escape");
    }
    await tocca("#fwtHex"); await tocca("#fwHex .impqui"); await p.selectOption("#hxCod", "ascii"); ok(/ASCII/.test(await p.textContent("#hxCodNota")), "esadecimale in ASCII"); await tocca("#impChiudi");
    await tocca("#fwtModifica"); await tocca("#fwCambiaInd"); await p.waitForTimeout(60); ok(await vedi("#lgInd"), "«Cambia indirizzo» porta alla casella");
    await p.fill("#lgInd", "http://z80.local/"); ok(await p.textContent("#fwInd") === "z80.local", "l'indirizzo cambia subito anche sotto l'editor"); await tocca("#impChiudi");
    await p.evaluate(() => { window.aperte = []; window.open = u => { aperte.push(u); return null; }; }); await p.click("#fwAssembla"); await p.waitForTimeout(400); await p.click("#fwInvia");
    await p.evaluate(() => document.querySelector("#lgVera").click()); ok(await p.evaluate(() => aperte.length === 2 && aperte.every(u => u.startsWith("http://z80.local/"))), `stesso indirizzo per invio e collegamento: ${await p.evaluate(() => aperte.join(" "))}`);
    await p.reload(); await p.waitForTimeout(300); ok(await p.inputValue("#lgInd") === "z80.local" && await p.textContent("#fwInd") === "z80.local", "l'indirizzo resta salvato"); await p.context().close();
  }
});
prova("registri: quelli del programma sono uguali al display, e c'è scritto di chi sono", async () => {
  for (const larga of [1440, 360]) {
    const p = await pagina({larga}), n = (id, r) => p.evaluate(([id, r]) => { const x = [...document.querySelectorAll(`#${id} div`)].find(d => d.querySelector("b").textContent === r); return x.textContent.slice(r.length); }, [id, r]);
    const testo = id => p.textContent("#" + id), premi = async (t, ms = 100) => { await p.evaluate(t => schedaEmulata.premuti.add(t), t); await p.waitForTimeout(ms); await p.evaluate(t => schedaEmulata.premuti.delete(t), t); await p.waitForTimeout(250); };
    await p.waitForFunction(() => macchinaStati.stato === "ind", null, {timeout: 15000});
    // 8000: LD A,42 / LD B,7 / NOP / JP 8004   (il ciclo tiene occupato lo Z80)
    await p.evaluate(() => [0x3E, 0x42, 0x06, 0x07, 0x00, 0xC3, 0x04, 0x80].forEach((b, i) => schedaEmulata.writeMemory(0x8000 + i, b)));
    await premi("RUN"); await premi("RUN");
    const NOMI = [["PC", "PC"], ["AF", "AF"], ["BC", "bC"], ["DE", "dE"], ["HL", "HL"], ["SP", "5P"], ["IX", "IH"], ["IY", "IY"], ["AF'", "A.F"], ["BC'", "b.C"], ["DE'", "d.E"], ["HL'", "H.L"]], male = [];
    for (const [r, d] of NOMI) { const x = (await p.evaluate(() => schedaEmulata.testoDisplay())).toUpperCase(), segno = await p.evaluate(() => document.querySelector("#regsProg .sulDisplay b").textContent);
      if (x !== (d + "." + await n("regsProg", r)).toUpperCase() || segno !== r) male.push(`${r}: display ${x}, riquadro ${await n("regsProg", r)}, segnato ${segno}`); await premi("NEXT"); }
    ok(!male.length && await n("regsProg", "PC") === "8004" && await n("regsProg", "BC") === "0700", `${larga} px: tutti e 12 i registri uguali al display, con il bordo su quello mostrato ${male.join(" | ")}`);
    ok(/monitor/.test(await testo("regOraNota")) && /È fermo/.test(await testo("regProgNota")) && parseInt(await n("regs", "PC"), 16) < 0x8000, "a programma fermo: lavora il monitor, " + await n("regs", "PC"));
    await premi("RUN", 1400);
    ok(/tuo programma/.test(await testo("regOraNota")) && /Sta correndo/.test(await testo("regProgNota")) && /^800[4-7]$/.test(await n("regs", "PC")) && await n("regs", "B") === "07", "mentre corre: li usa il programma, " + await n("regs", "PC"));
    ok(await p.evaluate(() => document.querySelector("#regsProg").classList.contains("vecchi")), "e quelli di prima sono sbiaditi");
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll("#regsProg div")].every(d => d.scrollWidth <= d.clientWidth)), "niente testo tagliato");
    // HALT: lo Z80 resta fermo sui registri del programma
    await p.evaluate(() => { schedaEmulata.writeMemory(0x8004, 0x76); }); await p.waitForTimeout(300); ok(/fermo/.test(await testo("regOraNota")) && /HALT/.test(await testo("regProgNota")), "HALT: " + await testo("regOraNota"));
    await p.evaluate(() => { document.querySelector("#didTend").open = true; document.querySelector("#didOn").click(); }); await p.waitForTimeout(200);
    ok(!await p.isVisible("#regProg") && !await p.isVisible("#regOra"), "modalità didattica a passi: un gruppo solo"); await p.context().close();
  }
});
prova("registri in tempo reale: display, riquadro e mappa, da soli e con la scheda collegata", async () => {
  const p = await pagina(), v = a => p.evaluate(a => schedaEmulata.peek(a), a), premi = async t => { await p.keyboard.down(t); await p.waitForTimeout(90); await p.keyboard.up(t); await p.waitForTimeout(250); };
  const carica = () => p.evaluate(() => [0x06, 0x00, 0x04, 0x18, 0xFD].forEach((b, i) => { schedaEmulata.writeMemory(0x8000 + i, b); }));   // LD B,0 / INC B / JR
  await p.waitForFunction(() => macchinaStati.stato === "ind", null, {timeout: 15000}); await carica();
  await premi("r"); await premi("n"); await premi("n"); await premi("x"); await p.waitForTimeout(2600);
  const b = await v(0xFF25); ok(b >= 1 && await p.evaluate(() => { const t = schedaEmulata.testoDisplay(), q = document.querySelector("#regsProg .sulDisplay"); return t.startsWith("bC.") && q.textContent === "BC" + t.slice(3); }), `da solo: B è arrivato a ${b}, display e riquadro uguali`);
  ok(/Va avanti da solo/.test(await p.textContent("#regProgNota")) && /tempo reale/.test(await p.evaluate(() => macchinaStati.storia.join(" "))), "il riquadro e la mappa lo dicono");
  await premi("x"); const f = await v(0xFF25); await p.waitForTimeout(1200); ok(await v(0xFF25) === f && /È fermo/.test(await p.textContent("#regProgNota")), "DATA lo ferma");
  // con la scheda: stessi passi, confrontati uno per uno
  await p.click("#impApri"); await p.click("#lgSimula"); await p.click("#impChiudi"); await p.waitForFunction(() => collegamento.attivo && collegamento.st.stato === 1, null, {timeout: 25000}); await p.waitForTimeout(500);
  await p.evaluate(() => collegamento.carica([[0x8000, Uint8Array.from([0x06, 0x00, 0x04, 0x18, 0xFD])]])); await p.evaluate(() => [0x06, 0x00, 0x04, 0x18, 0xFD].forEach((b, i) => { schedaEmulata.sram[i] = b; }));
  await p.waitForFunction(() => collegamento.attivo && collegamento.st.stato === 1 && schedaEmulata.peek(0xFF56) === 1, null, {timeout: 25000}); await p.waitForTimeout(500);
  await premi("r"); await p.waitForTimeout(400); await premi("n"); await premi("n"); await p.waitForTimeout(300); const c0 = await p.evaluate(() => collegamento.confrontati); await premi("x"); await p.waitForTimeout(5000);
  const st = () => p.evaluate(() => ({b: schedaEmulata.peek(0xFF25), sc: collegamento.st.reg[2] >> 8, n: collegamento.confrontati, male: collegamento.allarme && collegamento.allarme.titolo})), s1 = await st();
  ok(!s1.male && s1.b >= 2 && s1.n - c0 >= 5, `collegata: B a ${s1.b}, ${s1.n - c0} confronti, nessuna differenza ${s1.male || ""}`);
  await premi("n"); await p.waitForTimeout(600); await premi("x"); await p.waitForTimeout(900); const s2 = await st(); await p.waitForTimeout(1500); const s3 = await st();
  ok(!s3.male && s3.b === s2.b && s3.b === s3.sc && await p.evaluate(() => collegamento.st.regn) === 3, "NEXT e DATA valgono per tutte e due, e si fermano allo stesso punto");
  await premi("x"); await p.waitForTimeout(1500); await p.evaluate(() => schedaEmulata.writeMemory(0xFF24, 0x99)); await p.waitForFunction(() => collegamento.allarme, null, {timeout: 8000}).catch(() => {});
  const s4 = await st(); await p.waitForTimeout(1500); ok(s4.male && (await st()).b === s4.b, "se c'è una differenza si fermano e lo dicono"); await p.context().close();
});
prova("guida: con il display già su 8000 si preme subito RUN e la guida va avanti", async () => {
  const chiave = async (p, t, ms = 110) => { await p.keyboard.down(t); await p.waitForTimeout(ms); await p.keyboard.up(t); await p.waitForTimeout(300); };
  const n = p => p.evaluate(() => guidaEmulata.n), disp = p => p.evaluate(() => schedaEmulata.testoDisplay()), aspetta = (p, k) => p.waitForFunction(k => guidaEmulata.n === k, k, {timeout: 6000}).catch(() => {});
  const apri = async (larga, es = "0") => { const p = await pagina({larga, alta: larga < 500 ? 760 : 900}); await p.selectOption("#esSel", es); await p.click("#esCarica"); await p.waitForFunction(() => /^8000/.test(schedaEmulata.testoDisplay()) && macchinaStati.stato === "ind", null, {timeout: 15000}); return p; };
  for (const larga of [1440, 390]) for (const vel of ["0", null]) {
    const p = await apri(larga); if (vel) await p.evaluate(v => { const e = document.querySelector("#didVel"); e.value = v; e.dispatchEvent(new Event("change")); }, vel); else await p.evaluate(() => document.querySelector("#didOn").click());
    ok(await n(p) === 0, `${larga} px, ${vel ? "modalità didattica a mano" : "senza modalità didattica"}: appena caricato, passo 1`);
    await chiave(p, "r"); await p.waitForTimeout(500); ok(await n(p) === 1 && (vel || await p.isVisible("#gSalto")), `un RUN breve: passo ${await n(p) + 1}, display ${await disp(p)}`);
    if (larga < 500) ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "niente scorrimento di lato");
    let k = 1; for (; k < 20 && await disp(p) !== "  = 60"; k++) { await chiave(p, "r"); await p.waitForTimeout(300); }
    await aspetta(p, 2); ok(await n(p) === 2 && !await p.isVisible("#gSalto"), `dopo ${k} RUN si vede il risultato, ${await disp(p)}: passo ${await n(p) + 1}`);
    await chiave(p, "1"); await aspetta(p, 3); for (const c of "z9000") await chiave(p, c); await aspetta(p, 4); ok(await n(p) === 4, "poi un tasto, si leggono le celle e si continua"); await p.context().close();
  }
  let p = await apri(1440); await p.evaluate(() => document.querySelector("#didOn").click()); await chiave(p, "r", 1300); await aspetta(p, 2); ok(await n(p) === 2, "RUN tenuto premuto: si va dritti al risultato"); await p.context().close();
  p = await apri(1440); await chiave(p, "z", 1300); ok(await disp(p) === "PC.8000", "registri aperti, PC 8000"); await chiave(p, "r"); await p.waitForTimeout(400); ok(await n(p) === 1, "RUN dai registri: vale lo stesso"); await p.context().close();
  p = await apri(1440, "4"); await p.evaluate(() => document.querySelector("#didOn").click()); await chiave(p, "r", 1300); await aspetta(p, 2); ok(await n(p) >= 2, "contatore: RUN tenuto premuto e la guida segue"); await p.context().close();
  p = await pagina(); await p.selectOption("#esSel", "0"); await p.click("#esCarica"); await p.waitForFunction(() => macchinaStati.stato === "scritta", null, {timeout: 9000}); await chiave(p, "r"); await p.waitForTimeout(400); ok(await n(p) === 1, "RUN mentre passa ancora la scritta iniziale"); await p.context().close();
  p = await apri(1440); for (const c of "z8001") await chiave(p, c); await chiave(p, "r"); await p.waitForTimeout(500); ok(await n(p) === 0, "da un'altra cella la guida resta al passo 1"); await p.context().close();
});
prova("registri in tempo reale: velocità vera, modalità didattica da parte e la guida salta al risultato", async () => {
  const chiave = async (p, t, ms = 110) => { await p.keyboard.down(t); await p.waitForTimeout(ms); await p.keyboard.up(t); await p.waitForTimeout(280); };
  const pronto = p => p.waitForFunction(() => schedaEmulata.peek(0xFF56) === 1, null, {timeout: 15000}), passo = p => p.evaluate(() => [guidaEmulata.n, document.querySelector("#gSalto").hidden, document.querySelector("#gFai").textContent]);
  const vivo = p => p.evaluate(() => schedaEmulata.peek(0xFF15) === 1);
  await Promise.all([[1440, 0, 3, "9002.3C"], [390, 1, 3, "9002.FE"], [1440, 3, 3, "9002.0E"]].map(async ([larga, es, arrivo, visto]) => {
    const p = await pagina({larga, alta: larga < 500 ? 760 : 900}); await p.selectOption("#esSel", String(es)); if (es === 3) { await p.fill("#esN1", "9"); await p.fill("#esN2", "4"); visto = "9002.02"; } await p.click("#esCarica"); await pronto(p);
    ok(!await p.isVisible("#imp") && await p.isVisible("#gFai") && await p.isChecked("#didOn"), `${larga} px, esempio ${es + 1}: caricato, il pannello si chiude e c'è la guida`);
    await chiave(p, "z", 1300); await chiave(p, "n"); await p.evaluate(() => { document.querySelector("#vel").value = "0.1"; document.querySelector("#vel").dispatchEvent(new Event("change")); }); await chiave(p, "x", 160);
    await p.waitForFunction(() => schedaEmulata.peek(0xFF15) === 1, null, {timeout: 6000}).catch(() => {}); await p.waitForTimeout(100);
    ok(await vivo(p) && await p.inputValue("#vel") === "1" && await p.isDisabled("#vel") && await p.evaluate(() => !document.querySelector("#vivoNota").hidden), "DATA: parte e si passa a 4 MHz, anche con la modalità didattica accesa");
    const prima = await p.evaluate(() => schedaEmulata.peek(0xFF20)); await p.waitForTimeout(1300); ok(await p.evaluate(() => schedaEmulata.peek(0xFF20)) !== prima && await p.isVisible("#regProg"), "va avanti da solo, senza «Prossima fase»");
    await p.waitForFunction(() => !document.querySelector("#gAttento").hidden, null, {timeout: 60000}).catch(() => {}); ok(/aspetta che premi un tasto/.test(await p.textContent("#gAttento")), "in tempo reale la guida dice che il programma aspetta un tasto"); await chiave(p, "1");
    await p.waitForFunction(() => !document.querySelector("#gSalto").hidden, null, {timeout: 40000}).catch(() => {}); const q = await passo(p);
    await p.waitForFunction(() => document.querySelector("#vel").value === "0.1", null, {timeout: 5000}).catch(() => {}); ok(await p.inputValue("#vel") === "0.1", "finito il tempo reale la velocità torna quella di prima, 1/10"); await p.evaluate(() => { document.querySelector("#vel").value = "1"; document.querySelector("#vel").dispatchEvent(new Event("change")); });
    ok(q[0] === arrivo && !q[1] && /9 0 0 0/.test(q[2]) && !await p.isDisabled("#vel") && await p.isChecked("#didOn"), `alla fine la guida è al passo ${q[0] + 1}: ${q[2]}`);
    for (const c of "z9000nn") await chiave(p, c); ok(await p.evaluate(() => schedaEmulata.testoDisplay()) === visto, `seguendola si legge ${visto}`); await p.context().close();
  }));
  // RUN breve con la modalità didattica: chi preme subito un altro tasto non deve finire le fasi a mano
  const p = await pagina(); await p.selectOption("#esSel", "0"); await p.click("#esCarica"); await pronto(p); for (const c of "z8000") await chiave(p, c); await chiave(p, "r"); await p.waitForTimeout(300); await chiave(p, "n"); await p.waitForTimeout(300); await chiave(p, "x"); await p.waitForTimeout(700);
  ok(await vivo(p), "ADDR 8000, RUN, NEXT, DATA: parte lo stesso"); await chiave(p, "x"); await p.waitForTimeout(300); ok(!await vivo(p) && (await passo(p))[1], "fermato a metà: la guida non salta");
  // numeri vecchi: il risultato del secondo giro non è quello, la guida resta dov'è
  await p.evaluate(() => { while (guidaEmulata.n < guidaEmulata.passi.length - 1) document.querySelector("#gAv").click(); }); const n = (await passo(p))[0]; await chiave(p, "x"); await p.waitForFunction(() => !document.querySelector("#gAttento").hidden, null, {timeout: 30000}); await chiave(p, "1"); await p.waitForFunction(() => schedaEmulata.peek(0xFF15) === 0, null, {timeout: 20000}); await p.waitForTimeout(1500);
  ok((await passo(p))[0] === n && (await passo(p))[1], "se il risultato non è quello del passo, la guida non salta"); await p.context().close();
});
prova("registri in tempo reale: con RUN si torna alla modalità didattica dalla prima istruzione", async () => {
  const chiave = async (p, t, ms = 110) => { await p.keyboard.down(t); await p.waitForTimeout(ms); await p.keyboard.up(t); await p.waitForTimeout(280); };
  await Promise.all([["RUN tenuto", 1300], ["RUN breve", 110]].map(async ([nome, ms]) => {
    const p = await pagina(); await p.selectOption("#esSel", "0"); await p.click("#esCarica"); await p.waitForFunction(() => schedaEmulata.peek(0xFF56) === 1, null, {timeout: 15000});
    await chiave(p, "z", 1300); await chiave(p, "x"); await p.waitForFunction(() => schedaEmulata.peek(0xFF20) >= 3, null, {timeout: 8000}); await chiave(p, "r", ms); await p.waitForTimeout(400);
    const r = await p.evaluate(() => ({vivo: schedaEmulata.peek(0xFF15), pc: schedaEmulata.cpu.regs.pc, fase: document.querySelector("#faseNum").textContent, dopo: document.querySelector("#didNext").textContent, salto: document.querySelector("#gSalto").hidden}));
    // tenuto: il programma aspetta «Prossima fase» sull'istruzione a cui era arrivato; breve: quell'istruzione è già spiegata
    ok(!r.vivo && r.salto && (ms > 1000 ? r.pc === 0x8003 && /^Prossima istruzione: 8003/.test(r.dopo) : /^fase 1 di .* 8003 /.test(r.fase)), `${nome}: il tempo reale si spegne e si riprende da 8003 con le spiegazioni («${r.fase || r.dopo}»)`); await p.context().close();
  }));
});
prova("editor Assembly: righe numerate, errori in rosso e tasti sempre in vista", async () => {
  await Promise.all([[1440, 900], [375, 730], [320, 568], [740, 360]].map(async ([larga, alta]) => {
    const p = await pagina({larga, alta, ...(larga < 1000 ? {hasTouch: true, isMobile: true} : {})}); await p.evaluate(() => { document.querySelector("#impApri").click(); document.querySelector("#impTabEmu").click(); document.querySelector("#cMiei").open = true; }); await p.click("#mpScrivi");
    await p.fill("#mpTxt", " ld a,5\n ldd b\n nop\n pippo\n" + " nop\n".repeat(120)); await p.click("#mpProva"); await p.waitForTimeout(150);
    const r = await p.evaluate(() => { const q = x => document.querySelector(x).getBoundingClientRect(), t = document.querySelector("#mpTxt"), n = document.querySelector("#mpNum"); t.scrollTop = 900; return new Promise(si => setTimeout(() => si({rosse: [...n.querySelectorAll(".no")].map(x => x.textContent).join(), righe: n.textContent.trim().split("\n").length, insieme: n.scrollTop === t.scrollTop, foglio: q("#mpTxt").height, tasto: q("#mpProva").bottom <= innerHeight, ordine: (q(".mpfoglio").bottom <= q("#mpEsito").top || q(".mpfoglio").right <= q("#mpEsito").left) && (q("#mpEsito").bottom <= q("#mpProva").top || q("#mpProva").bottom <= q(".mpfoglio").top + 1), largo: document.querySelector("#impScrivi").scrollWidth <= document.querySelector("#impScrivi").clientWidth}), 100)); });
    ok(r.rosse === "2,4" && r.righe === 125 && r.insieme, `${larga} px: numeri giusti, rosse la 2 e la 4, scorrono col testo`); ok(r.foglio >= 100 && r.tasto && r.ordine && r.largo, `${larga} px: foglio, errori e «Traduci» si vedono insieme ${JSON.stringify(r)}`);
    await p.fill("#mpTxt", " ld a,5\n rst 0x38"); await p.waitForTimeout(100); ok(await p.locator("#mpNum .no").count() === 0, "correggendo il rosso va via"); await p.context().close();
  }));
});
prova("editor Assembly a tutta la finestra, solo sul computer", async () => {
  for (const [larga, alta] of [[1440, 900], [900, 600]]) {
    const p = await pagina({larga, alta}), m = () => p.evaluate(() => { const r = imp.getBoundingClientRect(), q = x => document.querySelector(x).getBoundingClientRect(); return {tutta: r.left === 0 && r.top === 0 && Math.round(r.width) === document.documentElement.clientWidth && Math.round(r.height) === innerHeight, foglio: Math.round(q("#mpTxt").width), area: q("#mpTxt").width * q("#mpTxt").height, dentro: q("#mpProva").bottom <= innerHeight, accanto: q("#mpEsito").left >= q(".mpfoglio").right}; });
    await p.click("#impApri"); ok(!await p.isVisible("#impPieno"), `${larga} px: nelle altre impostazioni il tasto non c'è`); await p.click("#cMiei summary"); await p.click("#mpScrivi"); const a = await m(); await p.click("#impPieno"); const b = await m();
    ok(!a.tutta && b.tutta && b.foglio > a.foglio && b.area > a.area * 1.5 && b.dentro, `si allarga: foglio da ${a.foglio} a ${b.foglio} px, area ${(b.area / a.area).toFixed(1)} volte`);
    await p.fill("#mpTxt", " pippo"); await p.click("#mpProva"); const e = await m(); ok(e.accanto && e.dentro && e.tutta, "gli errori stanno accanto al foglio"); await p.click("#mpSalvaTesto"); ok(await p.isVisible("#mpNome") && !await p.isVisible("#mpTxt"), "si può dare il nome"); await p.click("#mpNo");
    await p.focus("#mpTxt"); await p.keyboard.press("Escape"); ok(!(await m()).tutta && await p.isVisible("#mpTxt") && await p.inputValue("#mpTxt") === " pippo", "Esc lo rimpicciolisce, il testo resta"); await p.click("#impPieno"); await p.click("#impPieno"); ok(!(await m()).tutta, "anche il tasto lo riporta com'era");
    await p.click("#impPieno"); await p.click("#mpChiudi"); ok(!(await m().catch(() => ({}))).tutta && await p.isVisible("#vel"), "Chiudi l'editor: le impostazioni sono di nuovo piccole"); await p.context().close();
  }
  const t = await pagina({larga: 375, alta: 730, hasTouch: true, isMobile: true}); await t.click("#impApri"); await t.click("#cMiei summary"); await t.click("#mpScrivi"); ok(!await t.isVisible("#impPieno"), "sul telefono il tasto non serve e non c'è"); await t.context().close();
});
prova("memoria come testo: si legge una parola intera, e ci sta a ogni larghezza", async () => {
  const p = await pagina(); await p.fill("#addr", "9000"); await p.evaluate(() => [0x43, 0x69, 0x61, 0x6F, 0x3C, 0x26, 0x00, 0xC8].forEach((v, i) => schedaEmulata.writeMemory(0x9000 + i, v))); await p.waitForTimeout(100);
  ok(await p.evaluate(() => document.querySelector("#mem .tx").textContent) === "Ciao<&··", "accanto ai numeri si legge «Ciao»");
  await p.click('#mem [data-t="36866"]'); ok(await p.textContent("#cellaT") === "Cella 9002" && await p.textContent("#cellaC") === "a" && await p.locator("#mem .qui").count() === 1, "toccando la lettera si apre la sua cella"); await p.click('#mem [data-t="36866"]'); ok(!await p.isVisible("#cella"), "toccata di nuovo si chiude");
  const male = []; for (const l of [320, 375, 390, 740, 861, 1000, 1181, 1280, 1366, 1440, 1920]) { await p.setViewportSize({width: l, height: 800}); await p.waitForTimeout(80); if (await p.evaluate(() => mem.scrollWidth > mem.clientWidth)) male.push(l); }
  ok(!male.length, "la riga ci sta tutta" + (male.length ? ", tranne a " + male.join(", ") + " px" : "")); await p.context().close();
});
prova("memoria come sui display: stessi segmenti della scheda, ci sta a ogni larghezza, e la scelta resta", async () => {
  const p = await pagina(); await p.fill("#addr", "9000"); await p.waitForTimeout(100);
  ok(!await p.isChecked("#memSeg") && await p.locator("#mem svg").count() === 0, "all'inizio è spento: si vede il testo");
  await p.check("#memSeg"); await p.fill("#addr", "FF00"); await p.keyboard.press("Tab"); await p.waitForTimeout(150);
  // i tratti accesi, letti dalla pagina: nel riquadro uno per cifra, sul display della scheda uno per segmento
  const uguali = () => p.evaluate(() => [0, 1, 2, 3, 4, 5].map(i => { const d = document.querySelector(`#mem [data-t="${0xFF00 + i}"] .on`).getAttribute("d"), v = schedaEmulata.max.segmenti(i);
    return ["a", "b", "c", "d", "e", "f", "g"].every((k, j) => d.includes(document.querySelector(`#s${i}${k}`).getAttribute("d")) === !!((v >> (6 - j)) & 1)) && d.includes("M51 78") === !!(v & 0x80); }).join());
  ok(await uguali() === "true,true,true,true,true,true", "a FF00 ci sono le sei cifre del display"); const prima = await p.evaluate(() => schedaEmulata.testoDisplay());
  await p.evaluate(() => document.activeElement.blur()); await p.keyboard.press("n", {delay: 120}); await p.waitForTimeout(400);
  ok(await p.evaluate(() => schedaEmulata.testoDisplay()) !== prima && await uguali() === "true,true,true,true,true,true", "premuto NEXT cambiano insieme al display");
  await p.fill("#addr", "9000"); const c = []; for (const v of [0x5B, 0x80, 0xFF, 0x00]) { await p.evaluate(v => schedaEmulata.writeMemory(0x9002, v), v); await p.waitForTimeout(80); if (!await p.isVisible("#cella")) await p.click('#mem [data-t="36866"]'); await p.waitForTimeout(80); c.push(await p.textContent("#cellaC")); }
  ok(c.join("|") === "A C D F G|solo il punto|A B C D E F G e punto|tutto spento" && await p.textContent("#cellaCT") === "Display", "la finestrella dice i segmenti accesi: " + c.join("|"));
  const male = []; for (const l of [320, 375, 390, 740, 861, 1000, 1181, 1280, 1366, 1440, 1920]) { await p.setViewportSize({width: l, height: 800}); await p.waitForTimeout(80); if (await p.evaluate(() => mem.scrollWidth > mem.clientWidth || cMem.scrollWidth > cMem.clientWidth || cellaC.scrollWidth > cellaC.clientWidth)) male.push(l); }
  ok(!male.length, "la riga ci sta tutta" + (male.length ? ", tranne a " + male.join(", ") + " px" : ""));
  await p.reload(); await p.waitForTimeout(300); ok(await p.isChecked("#memSeg") && await p.locator("#mem svg").count() >= 64, "riaprendo la pagina resta acceso");
  await p.uncheck("#memSeg"); await p.waitForTimeout(100); ok(await p.locator("#mem svg").count() === 0 && await p.locator("#mem .tx b").count() >= 64, "spento torna il testo"); await p.context().close();
});
prova("telefono: seguendo un esempio il passo da fare è sempre sotto il tastierino", async () => {
  for (const [larga, alta] of [[320, 568], [375, 730], [390, 844]]) for (const tasto of ["#esCarica", "#esMano"]) {
    const p = await pagina({larga, alta, hasTouch: true, isMobile: true}); await p.click(tasto); await p.waitForTimeout(900); await p.click("#gTasti"); await p.waitForTimeout(1000);
    const r = await p.evaluate(() => { const q = x => document.querySelector(x).getBoundingClientRect(); return {sotto: q("#gMob").top >= q("#keys").bottom, dentro: q("#gMob").bottom <= innerHeight, uguale: gMobFai.textContent === gFai.textContent}; });
    ok(await p.isVisible("#gMob") && r.sotto && r.dentro && r.uguale, `${larga} x ${alta}, ${tasto}: ${JSON.stringify(r)}`); await p.context().close();
  }
});
prova("esempi di calcolo: il risultato in decimale resta sul display, e sul telefono non sparisce", async () => {
  await Promise.all([[1440, 0, 37, 23, "  = 60", "37 + 23 = 60"], [390, 1, 5, 7, "  = -2", "5 − 7 = −2"], [1440, 2, 255, 255, "=65025", "255 × 255 = 65025"], [390, 3, 100, 7, "=14.285", "100 : 7 = 14,28571428…"], [390, 3, 15, 2, "  = 7.5", "15 : 2 = 7,5"]].map(async ([larga, es, n1, n2, visto, conto]) => {
    const tel = larga < 500, p = await pagina({larga, alta: tel ? 844 : 900, ...(tel ? {hasTouch: true, isMobile: true} : {})}), nome = `${larga} px, ${conto}`;
    await p.selectOption("#esSel", String(es)); await p.fill("#esN1", String(n1)); await p.fill("#esN2", String(n2)); await p.click("#esCarica"); await p.waitForFunction(() => schedaEmulata.peek(0xFF56) === 1, null, {timeout: 15000});
    await p.evaluate(() => { const v = document.querySelector("#didVel"); v.value = "reale"; v.dispatchEvent(new Event("change")); document.activeElement.blur(); }); if (tel) await p.click("#gTasti");
    await batti(p, "z8000"); await p.keyboard.down("r"); await p.waitForTimeout(1600); await p.keyboard.up("r"); await p.waitForFunction(() => schedaEmulata.peek(0xFF56) === 3, null, {timeout: 20000}); await p.waitForTimeout(2200);
    const r = await p.evaluate(() => { const q = document.querySelector("#disp").getBoundingClientRect(); return {d: schedaEmulata.testoDisplay(), vede: q.top >= 0 && q.bottom <= innerHeight, fai: document.querySelector("#gFai").textContent, perche: guidaEmulata.passi[1].perche}; });
    ok(r.d === visto && r.vede && /Leggi il risultato/.test(r.fai) && r.perche.includes(conto), `${nome}: "${r.d}", ${r.vede ? "in vista" : "FUORI VISTA"}`);
    await batti(p, "1"); await p.waitForTimeout(1700); ok(await p.evaluate(() => guidaEmulata.n === 3 && schedaEmulata.testoDisplay().startsWith("PC.")), `${nome}: un tasto e si torna al monitor`); await p.context().close();
  }));
});
prova("registri: toccandone uno si apre la sua spiegazione, su computer e telefono", async () => {
  await Promise.all([[1440, 900], [1000, 700], [375, 730], [320, 568], [812, 330]].map(async ([larga, alta]) => {
    const tel = larga < 861, nome = `${larga} × ${alta}`, p = await pagina({larga, alta, ...(tel ? {hasTouch: true, isMobile: true} : {})}), male = [], T = q => p.textContent(q);
    await p.waitForFunction(() => macchinaStati.stato === "ind", null, {timeout: 20000});
    // l'esempio 0x42 nei registri A e HL del programma, così il numero atteso si sa
    await p.evaluate(() => { schedaEmulata.writeMemory(0xFF23, 0x42); schedaEmulata.writeMemory(0xFF22, 0x41); schedaEmulata.writeMemory(0xFF28, 0x05); schedaEmulata.writeMemory(0xFF29, 0x90); schedaEmulata.writeMemory(0x9005, 0x3C); });
    if (tel) await p.evaluate(() => { document.querySelector("#altriReg").open = document.querySelector("#tempoBox").open = true; }); await p.waitForTimeout(100);
    const quali = await p.evaluate(() => [...document.querySelectorAll("#cRegs [data-r]")].filter(e => e.offsetParent).map(e => [e.parentElement.id, e.dataset.r]));
    for (const [g, n] of quali) {
      await p.locator(`#${g} [data-r="${n}"]`)[tel ? "tap" : "click"](); await p.waitForTimeout(40);
      const v = await p.evaluate(() => { const f = document.querySelector("#rg"), r = f.getBoundingClientRect(), c = document.querySelector("#rgCorpo"), s = document.querySelector("#cRegs .scelto");
        return {si: !f.hidden, sigla: document.querySelector("#rgSigla").textContent, testo: c.innerText, dentro: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight + 17, lato: c.scrollWidth > c.clientWidth || document.documentElement.scrollWidth > innerWidth, scelto: !!s, tit: f.querySelector("h2").scrollWidth > f.querySelector("h2").clientWidth}; });
      if (!v.si || g !== "tempo" && v.sigla !== n.replace("flag", "F") || !v.dentro || v.lato || v.tit || !v.scelto || !/Una scena di casa[^]*[Mm]amma Luisa[^]*Chi è chi[^]*lo Z80[^]*A che cosa serve/.test(v.testo) || g !== "tempo" && !/Come si usa/.test(v.testo) || /undefined|null|NaN/.test(v.testo)) male.push(`${g} ${n} ${JSON.stringify({...v, testo: v.testo.length})}`);
      await p.click("#rgX");
    }
    ok(quali.length === 43 && !male.length, `${nome}: ${quali.length} riquadri, ognuno con la sua spiegazione intera ${male.slice(0, 3).join(" | ")}`);
    const apri = async (g, n) => { await p.locator(`#${g} [data-r="${n}"]`)[tel ? "tap" : "click"](); await p.waitForTimeout(500); };
    await apri("regsProg", "HL"); ok(await T("#rgNum") === "H90L05" && /36869/.test(await T("#rgAltri")) && /Nella cella 90053C/.test(await T("#rgAltri")), `${nome}: HL, ${await T("#rgNum")} ${await T("#rgAltri")}`);
    await p.click('#rgVedi [data-vedi="H"]'); await p.waitForTimeout(80); ok(await T("#rgSigla") === "H" && await T("#rgNum") === "90" && /10010000/.test(await T("#rgAltri")), "«Guarda anche» porta al registro H, che vale 90");
    await p.evaluate(() => schedaEmulata.writeMemory(0xFF29, 0x91)); await p.waitForTimeout(120); ok(await T("#rgNum") === "91", "il numero cambia mentre la spiegazione è aperta"); await p.click("#rgX");
    await apri("regsProg", "AF"); await p.click('#rgVedi [data-vedi="F"]'); await p.waitForTimeout(80); ok(/Spie acceseZ C$/.test(await T("#rgAltri")) && await p.locator("#rgSpie .on").count() === 2, "F = 41: accese Z e C");
    if (tel && alta > 500) { const v = await p.evaluate(() => document.querySelector("#cRegs .scelto").getBoundingClientRect().bottom <= document.querySelector("#rg").getBoundingClientRect().top); ok(v, "telefono: il registro toccato resta in vista"); }
    await p.click("#rgX"); await apri("regsProg", "HL"); if (larga !== 812) { await p.mouse.click(2, tel ? 70 : 300); await p.waitForTimeout(80); ok(!await p.isVisible("#rg"), "toccando altrove si chiude"); }
    if (!tel) {
      await p.focus('#regs [data-r="R"]'); await p.waitForTimeout(200); await p.keyboard.press("Enter"); await p.waitForTimeout(80); ok(await p.isVisible("#rg") && await T("#rgSigla") === "R", "con la tastiera: Invio apre anche un registro che cambia sempre");
      await p.evaluate(() => { window.resettata = false; const r = schedaEmulata.reset; schedaEmulata.reset = () => { window.resettata = true; r(); }; }); await p.keyboard.press("Escape"); await p.waitForTimeout(300);
      ok(!await p.isVisible("#rg") && !await p.evaluate(() => window.resettata), "Esc chiude e non fa RESET");
    }
    await p.context().close();
  }));
});
prova("registri: interruzioni, flag ombra, contatori, ultima e prossima istruzione", async () => {
  await Promise.all([1440, 375].map(async larga => {
    const p = await pagina({larga}), v = (g, n) => p.evaluate(([g, n]) => document.querySelector(`#${g} [data-r="${n}"]`).lastElementChild.nextSibling?.textContent ?? document.querySelector(`#${g} [data-r="${n}"]`).lastElementChild.textContent, [g, n]);
    const premi = async (t, ms = 100) => { await p.evaluate(t => schedaEmulata.premuti.add(t), t); await p.waitForTimeout(ms); await p.evaluate(t => schedaEmulata.premuti.delete(t), t); await p.waitForTimeout(250); };
    await p.waitForFunction(() => macchinaStati.stato === "ind", null, {timeout: 20000}); const alt = larga > 860 ? "regs" : "regs2";
    ok(await p.isVisible("#tempo") === larga > 860, `${larga} px: il riquadro del tempo ${larga > 860 ? "è aperto" : "parte chiuso"}`); if (larga < 861) { await p.click("#tempoBox summary"); await p.click("#altriReg summary"); }
    ok(await v("tempo", "PROS") === "nessun programma" && await v("tempo", "CLK") === "0", "appena accesa: niente programma, contatori a zero");
    // EI / IM 2 / LD HL,9000 / LD DE,9100 / LD BC,3 / LDIR / EX AF,AF' / FF : 4+8+10+10+10+(21+21+16)+4+11 = 115 colpi, 8 istruzioni
    for (const x of ["z8000x", ..."FB ED 5E 21 00 90 11 00 91 01 03 00 ED B0 08 FF".toLowerCase().split(" ").map((b, i) => (i ? "n" : "") + b), "z8000"].join("")) { await p.keyboard.down(x); await p.waitForTimeout(110); await p.keyboard.up(x); await p.waitForTimeout(260); }
    ok(await v("tempo", "PROS") === "ei", "prossima: " + await v("tempo", "PROS"));
    await premi("RUN"); ok(await v("tempo", "ULT") === "ei" && /^im 2$/.test(await v("tempo", "PROS")) && await v("tempo", "CLK") === "4" && await v("tempo", "NIS") === "1" && await v(alt, "IFF1") === "1" && await v(alt, "IFF2") === "1", `un passo: ${await v("tempo", "ULT")}, poi ${await v("tempo", "PROS")}, ${await v("tempo", "CLK")} colpi, IFF1 ${await v(alt, "IFF1")}`);
    await premi("RUN"); ok(await v(alt, "IM") === "2" && await v("tempo", "CLK") === "12", `im 2: IM ${await v(alt, "IM")}, ${await v("tempo", "CLK")} colpi`);
    await p.click("#indietro"); await p.waitForTimeout(300); ok(await v("tempo", "CLK") === "4" && await v("tempo", "PROS") === "im 2" && await v(alt, "IM") === "0", "«Un passo indietro» riporta indietro anche contatori e IM"); await premi("RUN");
    await premi("RUN", 1400); await p.waitForTimeout(300);
    ok(await v("tempo", "CLK") === "115" && await v("tempo", "NIS") === "8" && /finito/.test(await v("tempo", "PROS")) && await v("tempo", "ULT") === "rst 0x38", `fino alla fine: ${await v("tempo", "CLK")} colpi, ${await v("tempo", "NIS")} istruzioni, ${await v("tempo", "PROS")}`);
    await p.click('#tempo [data-r="CLK"]'); await p.waitForTimeout(100); ok(/28,75 milionesimi/.test(await p.textContent("#rgAltri")), "la spiegazione dice quanto dura: " + await p.textContent("#rgAltri")); await p.click("#rgX");
    ok((await p.textContent(`#${alt} [data-r="flag'"]`)).length === 13 && await p.locator('#regs [data-r="flag"] i').count() === 8, "otto flag, e otto flag ombra");
    await p.click("#tempoZero"); await p.waitForTimeout(80); ok(await v("tempo", "CLK") === "0" && await v("tempo", "NIS") === "0", "«Azzera i contatori»");
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll("#cRegs [data-r]")].every(d => d.scrollWidth <= d.clientWidth + 1)), "niente testo tagliato"); await p.context().close();
  }));
});
prova("registri: le scene di casa non hanno parole tecniche, e chi fa lo stesso lavoro ha la stessa scena", async () => {
  const f = fs.readFileSync(path.join(__dirname, "index.html"), "utf8"), prendi = nome => { const i = f.indexOf(`const ${nome} = {`); return new Function("LUISA", f.slice(i, f.indexOf("\n};", i) + 3) + ` return ${nome};`)([]); };
  const S = prendi("SCENE"), O = prendi("SCENE_OMBRA"), V = /Z80|registr|\bbit\b|byte|memoria|\bcell[ae]\b|periferic|istruzion|programm|\bspi[ae]\b|flag|segnal[ei]|circuit|\b(255|256|65535|65536)\b/i;
  const male = [...Object.entries(S), ...Object.entries(O).map(([k, v]) => [k + "'", v])].filter(([, [s]]) => V.test(s)).map(([k, [s]]) => `${k}: ${V.exec(s)[0]}`).concat(Object.keys(S).filter(k => !/mamma Luisa/i.test(S[k][0])).map(k => k + ": manca mamma Luisa"));
  ok(Object.keys(S).length === 29 && Object.keys(O).length === 12 && !male.length, `${Object.keys(S).length} scene e ${Object.keys(O).length} aggiunte per i registri ombra, tutte con cose vere di casa ${male.join(" | ")}`);
  ok([["B", "C"], ["D", "E"], ["H", "L"], ["H", "HL"], ["IX", "IY"], ["ULT", "PROS"]].every(([a, b]) => S[a][0] === S[b][0]), "stessa scena per B e C, D ed E, H con L e HL, IX e IY, ultima e prossima istruzione");
  const p = await pagina(), storia = async n => { await p.click(`#regsProg [data-r="${n}"]`); await p.waitForTimeout(60); const t = await p.evaluate(() => [...document.querySelectorAll("#rgStoria p")].map(x => x.textContent)); await p.click("#rgX"); return t; }, diversi = [];
  for (const n of ["AF", "BC", "DE", "HL"]) { const a = await storia(n), b = await storia(n + "'"); if (a.length !== 1 || b.length !== 2 || a[0] !== b[0]) diversi.push(n); }
  ok(!diversi.length, "ogni registro ombra comincia con la scena del suo registro" + diversi.join(" ")); await p.context().close();
});
prova("registri: con la modalità didattica si spiegano anche i numeri dentro lo Z80", async () => {
  const p = await pagina(); await p.click("#esCarica"); await p.waitForTimeout(300); if (await p.isVisible("#impChiudi")) await p.click("#impChiudi");
  await p.evaluate(() => { for (let i = 0; i < 40 && document.querySelector("#intBox").hidden; i++) document.querySelector("#didPasso").click(); });
  for (const k of ["PC", "IR", "BA", "BD", "WZ"]) { await p.click(`#interni [data-r="${k}"]`); await p.waitForTimeout(60); ok(await p.isVisible("#rg") && !/undefined/.test(await p.innerText("#rg")), `${k}: ${await p.textContent("#rgTit")}`); await p.click("#rgX"); }
  await p.context().close();
});
prova("registri: i flag si vedono interi a ogni larghezza", async () => {
  const p = await pagina(), male = []; for (const l of [280, 320, 375, 520, 740, 861, 1000, 1181, 1280, 1366, 1440, 1920]) { await p.setViewportSize({width: l, height: 800}); await p.waitForTimeout(80); if (await p.evaluate(() => { const f = document.querySelector("#regs .fl"), r = f.getBoundingClientRect(); return f.scrollWidth > f.clientWidth || [...f.querySelectorAll("i")].some(i => i.getBoundingClientRect().right > r.right - 2 || i.scrollWidth > i.clientWidth + 1); })) male.push(l); }
  ok(!male.length, "otto flag dentro il riquadro" + (male.length ? ", tranne a " + male.join(", ") + " px" : "")); await p.context().close();
});
prova("memoria: il titolo dice se è la RAM o la EEPROM", async () => {
  for (const larga of [1440, 320]) {
    const p = await pagina({larga, alta: 800});
    for (const [ind, atteso] of [["8000", "RAM"], ["9000", "RAM"], ["0000", "EEPROM"], ["7000", "EEPROM"], ["7FF0", "EEPROM e RAM"], ["FFF0", "RAM e EEPROM"]]) {
      await p.fill("#addr", ind); await p.waitForTimeout(100); const t = await p.textContent("#memTit"); ok(t === "Memoria " + atteso, `${larga} px, ${ind}: ${t}`);
    }
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "niente scorrimento di lato");
  }
});
prova("memoria: toccando una cella si legge in decimale e in binario", async () => {
  await Promise.all([[1440, 900], [390, 760], [320, 568], [740, 360]].map(async ([larga, alta]) => {
    const tel = larga < 1000, p = await pagina({larga, alta, ...(tel ? {hasTouch: true, isMobile: true} : {})}), scrivi = (a, v) => p.evaluate(([a, v]) => schedaEmulata.writeMemory(a, v), [a, v]);
    const tocca = async a => { if (await p.isVisible("#cella") && await p.evaluate(() => Number(document.querySelector("#mem .scelta").dataset.c)) !== a) await p.click("#cellaX"); const c = p.locator(`#mem [data-c="${a}"]`); await p.waitForTimeout(60); await p.evaluate(a => document.querySelector(`#mem [data-c="${a}"]`).scrollIntoView({block: "nearest"}), a); await (tel ? c.tap() : c.click()); await p.waitForTimeout(100); }, valori = () => p.evaluate(() => ["T", "H", "D", "B"].map(x => document.querySelector("#cella" + x).textContent).join("|"));
    await p.fill("#addr", "9000"); await scrivi(0x9002, 0x3C); await p.waitForTimeout(100); await tocca(0x9002);
    ok(await p.isVisible("#cella") && await valori() === "Cella 9002|3C|60|0011 1100", `${larga} px: ${await valori()}`);
    await scrivi(0x9002, 0xFE); await p.waitForTimeout(150); ok(await valori() === "Cella 9002|FE|254|1111 1110", "la cella cambia e la finestrella si aggiorna");
    const testi = []; for (const v of [0x41, 0x61, 0x3C, 0x26, 0x7E, 0x20, 0x0A, 0x00, 0x7F, 0xC8]) { await scrivi(0x9002, v); await p.waitForTimeout(60); testi.push(await p.textContent("#cellaC")); } ok(testi.join("|") === "A|a|<|&|~|spazio|a capo|nessun carattere|nessun carattere|nessun carattere", "come testo: " + testi.join(" "));
    for (const a of [0x9000, 0x9007, 0x9038, 0x903F]) { await tocca(a); const v = await p.evaluate(() => { const f = document.querySelector("#cella").getBoundingClientRect(), q = document.querySelector("#cMem").getBoundingClientRect(), c = document.querySelector("#mem .scelta").getBoundingClientRect(); return {dentro: f.left >= q.left && f.right <= q.right && f.left >= 0 && f.right <= innerWidth, copre: f.top < c.bottom && f.bottom > c.top, sborda: document.documentElement.scrollWidth > innerWidth, una: document.querySelectorAll("#mem .scelta").length}; }); ok(v.dentro && !v.copre && !v.sborda && v.una === 1, `cella ${a.toString(16)}: finestrella dentro il riquadro e non copre il numero ${JSON.stringify(v)}`); }
    await tocca(0x903F); ok(!await p.isVisible("#cella"), "toccata di nuovo: si chiude"); await tocca(0x9001); await p.click("#cellaX"); ok(!await p.isVisible("#cella"), "la × chiude");
    await tocca(0x9001); await p.click("header h1"); ok(!await p.isVisible("#cella"), "toccando altrove si chiude");
    await tocca(0x9001); await p.fill("#addr", "8000"); await p.waitForTimeout(120); ok(!await p.isVisible("#cella"), "cambiando zona si chiude");
    if (!tel) { await p.fill("#addr", "9000"); await tocca(0x9001); await p.evaluate(() => document.activeElement.blur()); await p.evaluate(() => { window.resettata = false; const r = schedaEmulata.reset; schedaEmulata.reset = () => { window.resettata = true; r(); }; }); await p.keyboard.press("Escape"); await p.waitForTimeout(300); ok(!await p.isVisible("#cella") && !await p.evaluate(() => window.resettata), "Esc chiude e non fa RESET"); }
    await p.context().close();
  }));
});
prova("telefono stretto: le colonne dei registri del programma seguono la larghezza", async () => {
  await Promise.all([[280, 2], [320, 2], [360, 3], [390, 3], [480, 4]].map(async ([larga, col]) => {
    const p = await pagina({larga, alta: 760, hasTouch: true, isMobile: true}); await p.evaluate(() => { document.querySelector("#didOn").checked = false; document.querySelector("#didOn").dispatchEvent(new Event("change")); }); await p.waitForFunction(() => schedaEmulata.peek(0xFF56) === 1);
    await p.keyboard.down("z"); await p.waitForTimeout(1300); await p.keyboard.up("z"); await p.waitForTimeout(300);
    const v = await p.evaluate(() => { const d = [...document.querySelectorAll("#regsProg div")]; return {n: d.length, col: new Set(d.map(x => Math.round(x.getBoundingClientRect().left))).size, tagliati: d.filter(x => x.scrollWidth > x.clientWidth).length}; });
    ok(v.n === 12 && v.col === col && !v.tagliati, `${larga} px: ${v.n} registri su ${v.col} colonne, nessun numero tagliato`); await p.context().close();
  }));
});
prova("esempi nelle impostazioni: si aprono dalla guida e si caricano da ogni tab", async () => {
  for (const [larga, alta] of [[1440, 900], [390, 760], [740, 360]]) {
    const p = await pagina({larga, alta, ...(larga < 1000 ? {hasTouch: true, isMobile: true} : {})}); await p.locator("#gVuoto .b").click(); await p.waitForTimeout(100);
    ok(await p.isVisible("#esSel") && await p.evaluate(() => { const t = document.querySelector(".imptesto"); return t.scrollWidth <= t.clientWidth && document.documentElement.scrollWidth <= innerWidth; }), `${larga} px: «Scegli un esempio» apre il pannello agli esempi, niente esce di lato`);
    await p.selectOption("#esSel", "6"); ok(await p.isVisible("#esTesto") && await p.evaluate(() => { const t = document.querySelector(".imptesto"); return t.scrollWidth <= t.clientWidth; }), "anche con la frase"); await p.click("#impChiudi");
    await p.click("#tabFw"); await p.click("#impApri"); await p.click("#impTabEmu"); await p.click("#esCarica"); await p.waitForTimeout(300); ok(await p.isVisible("#vistaEmu") && await p.isVisible("#gFai") && !await p.isVisible("#imp"), "caricato dal tab Firmware: si torna alla scheda, con la guida");
    await p.locator('#gPasso [data-imp="tEs"]').click(); ok(await p.isVisible("#esSel"), "«Cambia esempio» riapre la lista"); await p.context().close();
  }
});
prova("impostazioni facili: il tempo dei registri in tempo reale", async () => {
  const p = await pagina(); await p.click("#tabFw"); await p.click("#fwtFacile"); ok(await p.inputValue("#fpVivo") === "50" && await p.inputValue("#fpRun") === "100" && await p.isEnabled("#fpRun"), "parte da mezzo secondo");
  await p.fill("#fpVivo", "20"); await p.click("#fpApplica"); await p.waitForTimeout(500); await p.waitForFunction(() => macchinaStati.stato === "ind", null, {timeout: 15000});
  const t = await p.evaluate(() => { schedaEmulata.writeMemory(0x8000, 0); return schedaEmulata.peek(0xFF16); }); ok(t === 20, `il monitor nuovo aspetta ${t} x 10 ms`);
  await p.click("#fpOrig"); await p.waitForTimeout(300); ok(await p.inputValue("#fpVivo") === "50", "«Valori originali» lo rimette"); await p.context().close();
});
prova("scheda collegata: ADDR tenuto apre i registri su tutte e due, e chi scrive in fretta non perde cifre", async () => {
  const p = await pagina(); await p.click("#impApri"); await p.click("#lgSimula"); await p.click("#impChiudi"); await p.waitForFunction(() => collegamento.attivo, null, {timeout: 20000});
  const calmo = async () => { await p.waitForTimeout(700); }, d = () => p.evaluate(() => schedaEmulata.testoDisplay() + " / " + collegamento.st.modoMon + " " + collegamento.st.regn);
  await p.waitForFunction(() => collegamento.st.stato === 1, null, {timeout: 15000}); await calmo();
  await p.keyboard.down("z"); await p.waitForTimeout(1300); await p.keyboard.up("z"); await calmo();
  ok(await d() === "PC.8000 / 2 0", "emulatore e scheda mostrano il PC: " + await d());
  // Z e poi 9 premuto prima di lasciare Z; lo stesso con X (DATA) e 5
  const accavalla = async (a, b) => { await p.keyboard.down(a); await p.waitForTimeout(60); await p.keyboard.down(b); await p.waitForTimeout(60); await p.keyboard.up(a); await p.waitForTimeout(60); await p.keyboard.up(b); await calmo(); };
  await accavalla("z", "9"); for (const c of "000") { await p.keyboard.press(c, {delay: 60}); await calmo(); }
  ok(/^9000/.test(await d()), "Z e 9 accavallati, poi 000: " + await d());
  await accavalla("x", "5"); ok(/^9000.5\. \/ 1/.test(await d()), "X e 5 accavallati: " + await d());
  await p.keyboard.down("n"); await p.waitForTimeout(1300); await p.keyboard.up("n"); await calmo(); ok(/^8FFF.*\/ 1/.test(await d()) && await p.evaluate(() => collegamento.st.indir) === 0x8FFF, "NEXT tenuto torna alla cella prima su tutte e due: " + await d());
  ok(!await p.isVisible("#indietro"), "collegati, «Un passo indietro» non c'è");
  ok(await p.evaluate(() => !collegamento.allarme), "scheda ed emulatore restano uguali");
  await p.context().close();
});
prova("macchina a stati: un monitor senza qualche etichetta non la blocca", async () => {
  const p = await pagina();
  await firmware(p, ["  nop", "inizio: nop", "  jr inizio"]); await p.waitForTimeout(200);
  await p.evaluate(() => macchinaStati.cambiato = true); await p.waitForTimeout(200);
  ok(await p.evaluate(() => macchinaStati.cambiato === false), "il diagramma continua ad aggiornarsi");
});

prova("firmware: un commento con HTML resta testo", async () => {
  const p = await pagina();
  await firmware(p, ["inizio: nop ; nota <b>grassa</b> <img src=x onerror=window.bucato=1>", "  jr inizio"]);
  const t = await spiega(p, "nop"); ok(/<img src=x/.test(t), "il commento si legge per intero nella spiegazione");
  await p.waitForTimeout(200);
  ok(!(await p.evaluate(() => window.bucato || document.querySelector(".fwdet img"))), "il codice nel commento non viene eseguito");
});

prova("firmware: spiegazioni giuste per righe scritte dall'utente", async () => {
  const p = await pagina();
  await firmware(p, ["; prova", "inizio: ld a,5", "  and a,3 ; terzo", "  xor a,5", "  or a,c", "  cp a,(hl)", "  jp m,inizio", "  jp pe,inizio",
    "  ld (ix+2),7", "  set 1,(iy+3)", "  cpd", "dati: defb \"CIAO, a te\",0"]);
  let t = await spiega(p, "and a,3"); ok(/numero 3\b/.test(t) && !/accesi anche nel registro A/.test(t), "and a,3: filtra con 3");
  t = await spiega(p, "xor a,5"); ok(/numero 5\b/.test(t) && !/metti 0/.test(t.split("\n")[0]), "xor a,5 non mette 0 nel registro A");
  t = await spiega(p, "or a,c"); ok(/accesi nel registro C/.test(t) && !/controlla se il registro A vale 0/.test(t), "or a,c accende i bit di C");
  t = await spiega(p, "cp a,(hl)"); ok(/confronta il registro A con la cella indicata dai registri HL/.test(t), "cp a,(hl): confronta con la cella");
  t = await spiega(p, "jp m,"); ok(/flag S\b/.test(t) && !/flag M\b/.test(t), "jp m guarda il flag S");
  t = await spiega(p, "jp pe,"); ok(/flag P\/V/.test(t) && !/flag PE\b/.test(t), "jp pe guarda il flag P/V");
  t = await spiega(p, "ld (ix+2),7"); ok(!/16 bit/.test(t) && /spostamento/.test(t), "ld (ix+2),7: spostamento e numero, non un numero da 16 bit");
  t = await spiega(p, "set 1,(iy+3)"); ok(!/16 bit/.test(t) && /spostamento/.test(t), "set 1,(iy+3): spostamento, non un numero da 16 bit");
  t = await spiega(p, "cpd"); ok(!/HL avanza/.test(t), "cpd: HL torna indietro");
  t = await spiega(p, "defb"); ok(/11 byte di dati/.test(t), "defb con un testo: 11 byte");
  // nella vista esadecimale, i byte di ld (ix+2),7
  await p.click("#fwtHex");
  const cella = async testo => p.evaluate(t => { const M = firmwareStudio.M, i = M.righe.findIndex(r => r.includes(t)), f = M.a.righe[i]; return f.byte.map((b, k) => { document.querySelector(`#hxDump [data-a="${f.ind + k}"]`).click(); return document.querySelector("#hxInfo").innerText; }); }, testo);
  let c = await cella("ld (ix+2),7"); ok(/spostamento/.test(c[2]) && /è il numero/.test(c[3]) && !/16 bit \d/.test(c.join()), "esadecimale: spostamento e numero di ld (ix+2),7");
  c = await cella("set 1,(iy+3)"); ok(/spostamento/.test(c[2]) && /codice dell'istruzione/.test(c[3]), "esadecimale: spostamento e codice di set 1,(iy+3)");
});

prova("firmware: ogni riga del monitor è spiegata a parole", async () => {
  const p = await pagina(); await p.click("#tabFw"); await p.click("#fwtStudia"); await p.click("#fwPausa");
  const r = await p.evaluate(() => { const M = firmwareStudio.M, senza = [], soli = [], rotte = [];
    for (const el of document.querySelectorAll("#fwLst .fr")) { const i = Number(el.dataset.i), q = M.parti[i]; if (!q.mn && !q.et) continue;
      el.click(); const t = [...el.querySelectorAll(".ft, .racc")].map(x => x.textContent).join("\n"), n = `riga ${i + 1} (${q.corpo || q.et})`, nostro = t.replace(/ha lasciato un appunto: .*/g, "");
      // i salti si spiegano da soli e la tabella delle lunghezze ha un testo suo: tutte le altre righe hanno il loro perché
      if (q.mn && !M.perche[i] && !/^(call|jp|jr|ret|djnz|org)$/.test(q.mn) && M.routine[i] !== "tab_lung") senza.push(n);
      if (/\b(in|di|da|con|a|al|copia|confronta|togli|aggiungi) (AF|BC|DE|HL|SP|IX|IY|[ABCDEHL])(?![\w'/.])/.test(nostro)) soli.push(n);
      if (/\b(undefined|NaN|null)\b|(^|\s)(in|di|da|a) (il|la|i) |\.\.(?!\.)/.test(t)) rotte.push(n);
      el.querySelector(".fb").click(); }
    return {senza, soli, rotte}; });
  ok(!r.senza.length, "ogni riga ha il suo perché" + (r.senza.length ? ", tranne " + r.senza.slice(0, 5).join(" ; ") : ""));
  ok(!r.soli.length, "i registri sono chiamati per intero" + (r.soli.length ? ", tranne " + r.soli.slice(0, 5).join(" ; ") : ""));
  ok(!r.rotte.length, "nessuna frase rotta" + (r.rotte.length ? ", tranne " + r.rotte.slice(0, 5).join(" ; ") : ""));
  // una riga cambiata dall'utente perde il suo perché, quella vicina lo tiene
  await p.click("#fwtModifica"); await p.evaluate(() => { const t = document.querySelector("#fwTxt"); t.value = t.value.replace("ld bc,1540", "ld bc,1000"); t.dispatchEvent(new Event("input", {bubbles: true})); });
  await p.click("#fwAssembla"); await p.waitForTimeout(300); await p.click("#fwtStudia");
  let t = await spiega(p, "ld bc,1000"); ok(/metti il numero 1000/.test(t) && !/1540/.test(t), "riga cambiata: spiegazione generale");
  t = await spiega(p, "p10:"); ok(/Toglie 1 dal contatore/.test(t), "riga vicina: il suo perché resta");
});

prova("dati salvati rovinati, memoria del browser piena o bloccata", async () => {
  const p = await pagina({salvati: {"z80pt-editor": '{"scala":0,"acapo":true}', "z80pt-es": "length", "z80pt-circ": '{"s":"toString"}'}});
  await p.click("#tabFw"); await p.click("#fwtModifica");
  ok(await p.textContent("#edDim") === "100%", "dimensione del testo non valida: si torna al 100%");
  await p.click("#tabCirc"); ok(await p.isVisible("#circuito"), "scheda salvata che non esiste: si apre quella principale");
  await p.click("#tabEmu"); ok(await p.inputValue("#esSel") === "0", "esempio salvato che non esiste: si parte dal primo");
  await p.click("#esCarica"); await p.waitForTimeout(200);
  ok(await p.evaluate(() => { const t = schedaEmulata.tStateCount; return new Promise(si => setTimeout(() => si(schedaEmulata.tStateCount > t), 200)); }), "l'emulatore gira");
  for (const [nome, prima] of [["piena", () => { Storage.prototype.setItem = () => { throw new DOMException("piena", "QuotaExceededError"); }; }],
                               ["bloccata", () => { Object.defineProperty(window, "localStorage", {get() { throw new DOMException("bloccata", "SecurityError"); }}); }]]) {
    const p = await browser.newPage(); p.on("pageerror", e => ok(false, "eccezione: " + e.message)); await p.addInitScript(prima); await p.goto(indirizzo);
    await p.click("#tabFw"); await p.click("#fwtModifica"); await p.fill("#fwTxt", "  nop"); await p.waitForTimeout(900);
    ok(/non.*salvat/i.test(await p.innerText("#fwBarra")), `memoria ${nome}: l'editor avvisa che il codice non è salvato`); await p.close();
  }
});

prova("tasti in attesa: Carica e RESET ripartono senza i tasti di prima", async () => {
  for (const [nome, bottone] of [["Rimetti il monitor", null], ["RESET", "#kReset"]]) {
    const p = await pagina();
    await p.evaluate(() => document.querySelector("#pausa").click());                       // in pausa la scheda non legge i tasti: restano in coda
    for (const t of ["ADDR", "9", "1", "2", "3"]) await p.click(`#keys [data-k="${t}"]`);
    if (bottone) await p.click(bottone); else await p.evaluate(() => rimettiMonitor());
    if (await p.evaluate(() => document.querySelector("#pausa").textContent) === "Riprendi") await p.evaluate(() => document.querySelector("#pausa").click());
    await p.waitForTimeout(2500);
    const r = await p.evaluate(() => ({d: schedaEmulata.testoDisplay(), giu: document.querySelectorAll("#keys .down").length, modo: schedaEmulata.peek(0xFF08) | schedaEmulata.peek(0xFF09) << 8}));
    ok(r.modo !== 0x9123, `${nome}: i tasti premuti in pausa non arrivano al monitor ripartito`);
    ok(r.giu === 0, `${nome}: nessun tasto resta disegnato premuto`);
  }
});

prova("«CALL tutta insieme» interrotta da un RESET: nessuna fermata dopo", async () => {
  for (const bottone of ["#kReset", "[data-monitor]"]) {
    const p = await pagina();
    await p.click("#tabFw"); await p.click("#fwtStudia"); await p.selectOption("#fwVel", "0.001"); await p.click("#fwPausa");
    await p.evaluate(() => { const passo = document.querySelector("#fwPasso"), op = () => schedaEmulata.peek(schedaEmulata.cpu.regs.pc);
      schedaEmulata.reset(); while (op() !== 0xCD) passo.click();
      const dopo = schedaEmulata.cpu.regs.pc + 3; while (schedaEmulata.cpu.regs.pc !== dopo) passo.click(); while (op() !== 0xCD) passo.click(); });   // la seconda CALL dura di più
    await p.click("#fwSopra"); await p.waitForTimeout(100);
    ok(await p.textContent("#fwPausa") === "Pausa", "il sottoprogramma sta girando");
    await p.evaluate(b => { document.querySelector(b).click(); document.querySelector("#vel").value = "1"; }, bottone); await p.waitForTimeout(1000);
    ok(await p.textContent("#pausa") === "Pausa", `dopo ${bottone === "#kReset" ? "RESET" : "Rimetti il monitor"} il monitor gira senza fermarsi`);
  }
});

prova("firmware: INI, OTIR e le altre istruzioni di blocco verso le porte", async () => {
  const p = await pagina();
  await firmware(p, ["  ini", "  inir", "  ind", "  indr", "  outi", "  otir", "  outd", "  otdr", "  ld a,i"]);
  for (const [m, dir, ripete] of [["ini", "dopo"], ["inir", "dopo", 1], ["ind", "prima"], ["indr", "prima", 1], ["outi", "dopo"], ["otir", "dopo", 1], ["outd", "prima"], ["otdr", "prima", 1]]) {
    const t = await spiega(p, "  " + m);
    ok(new RegExp("poi passa alla cella " + dir).test(t) && /toglie 1 al registro B/.test(t) && /Z è acceso|Z si accende/.test(t) && !/il resto è il numero/.test(t) && !!ripete === /finché il registro B arriva a 0/.test(t), `${m}: B, HL e flag Z spiegati giusti`);
  }
  const t = await spiega(p, "  ld a,i");
  ok(/eccezione LD A,I/.test(t) && !/il resto è il numero/.test(t), "ld a,i: cambia i flag, e i due byte sono solo il codice");
});

// scrive con la tastiera del PC, come farebbe una persona: Z = ADDR, X = DATA, N = NEXT
async function batti(p, tasti) { for (const t of tasti) { await p.keyboard.down(t); await p.waitForTimeout(70); await p.keyboard.up(t); await p.waitForTimeout(110); } await p.waitForTimeout(150); }
// solo le righe del programma, senza i numeri da 9000 in poi
const righeProg = async p => (await righeAsm(p)).filter(r => r.a < "9000");
const righeAsm = p => p.evaluate(() => [...document.querySelectorAll("#asmLst>li:not(.com)")].map(li => ({cl: li.className, a: li.querySelector(".testa span").textContent, by: [...li.querySelectorAll(".by")].map(x => x.textContent).join(" "), cod: li.querySelector("code").textContent, testo: [...li.querySelectorAll("p")].map(x => x.textContent).join(" ")})));

prova("«Lo scrivo io»: il programma in Assembly compare mentre lo scrivi", async () => {
  const p = await pagina(); await p.selectOption("#esSel", "0"); await p.click("#esMano"); await p.waitForTimeout(400); await p.evaluate(() => document.activeElement.blur());
  let r = await righeAsm(p); ok(r.length === 1 && r[0].by === "__" && /Qui va un numero/.test(r[0].testo), "all'inizio c'è solo il primo numero, ancora da scrivere");
  await batti(p, "z9000x25n17"); r = await righeAsm(p); ok(r[1].cod === "defb 17h" && /17 \(23 in decimale\)/.test(r[1].testo), "i numeri si scrivono per primi"); await p.waitForTimeout(1300);
  r = await righeAsm(p); ok(r.length === 3 && r[2].by === "__ __ __" && r[2].cod === "…", "poi tocca al programma: la prima riga è ancora vuota");
  await batti(p, "z8000x3"); r = await righeAsm(p); ok(r[2].by === "3_ __ __", "una cifra sola: il byte è a metà");
  await batti(p, "a"); r = await righeAsm(p); ok(r[2].cod === "ld a,(____h)" && /prima le ultime due: scrivi 0 0/.test(r[2].testo), "3A: si capisce l'istruzione e che cosa manca");
  await batti(p, "n00"); r = await righeAsm(p); ok(r[2].cod === "ld a,(__00h)", "00: metà bassa dell'indirizzo");
  await batti(p, "n91"); r = await righeAsm(p); ok(/male/.test(r[2].cl) && /cella 8002 hai scritto 91/.test(r[2].testo), "91 invece di 90: lo dice e spiega come correggere");
  await batti(p, "90"); r = await righeAsm(p); ok(r[2].cod === "ld a,(9000h)" && /copia nel registro A il primo numero/.test(r[2].testo) && !/male/.test(r[2].cl), "corretto: riga intera con la spiegazione");
  await p.waitForTimeout(1300); await batti(p, "n47"); r = await righeAsm(p); ok(r.length === 4 && r[3].cod === "ld b,a", "47: seconda riga");
  await p.waitForTimeout(1300); await batti(p, "n3an01n90"); await p.waitForTimeout(1300); await batti(p, "n80"); await p.waitForTimeout(1300);
  await batti(p, "n32n02n90"); await p.waitForTimeout(1300); await batti(p, "n3en00"); await p.waitForTimeout(1300); await batti(p, "ncen00"); await p.waitForTimeout(1300);
  await batti(p, "n32n03n90"); await p.waitForTimeout(1300); for (const c of ["n2an02n90", "n3en00", "ncdn3dn00", "ncdn46n00", "nff"]) { await batti(p, c); await p.waitForTimeout(1300); }
  r = await righeAsm(p); ok(r.length === 15 && r[14].cod === "rst 38h" && /completo/.test(await p.textContent("#asmStato")), "scritto anche il programma: tutto completo");
  ok(/registro A \+ registro B = 17 \+ 25 = 3C/.test(await p.textContent("#asmLst")), "sotto la somma c'è il conto con i numeri scelti");
  await p.click("#esCarica"); await p.waitForTimeout(300); ok((await righeAsm(p)).length === 15 && !/male/.test((await righeAsm(p)).map(r => r.cl).join()) && !await p.isVisible("#asmMano"), "«Carica nella RAM»: le righe ci sono già tutte");
});

prova("computer: le tre colonne finiscono alla stessa altezza", async () => {
  for (const larga of [1190, 1440, 1920]) {
    const p = await pagina({larga});
    const fondi = () => p.evaluate(() => [".info", ".centro", ".side"].map(c => Math.round([...document.querySelector("main>" + c).children].filter(e => e.offsetParent).pop().getBoundingClientRect().bottom + scrollY)));
    const pari = async quando => { const f = await fondi(); ok(Math.max(...f) - Math.min(...f) <= 1, `${larga} px, ${quando}: ${f.join(", ")}`); };
    await pari("all'inizio"); await p.click("#esCarica"); await p.waitForTimeout(200); await pari("esempio caricato");
    await p.click("#esMano"); await p.waitForTimeout(300); await p.evaluate(() => document.activeElement.blur());
    await batti(p, "z8000x3an00"); await pari("mentre si scrive");
    await p.evaluate(() => { const e = guidaEmulata.es; e.bin.forEach((b, k) => { schedaEmulata.sram[k] = b; }); }); await batti(p, "z8000"); await p.keyboard.down("r"); await p.waitForTimeout(1600); await p.keyboard.up("r"); await p.waitForTimeout(400);
    await p.click("#didPasso2"); await p.waitForTimeout(200); await pari("mentre il programma lavora");
    const r = await p.evaluate(() => { const s = document.querySelector("main>.info").lastElementChild, m = document.querySelector("#mem"); return {vuoto: s.clientHeight - s.lastElementChild.offsetTop - s.lastElementChild.offsetHeight + s.offsetTop, righe: m.textContent.trim().split("\n").length, taglia: m.scrollHeight - m.clientHeight, lista: document.querySelector("#asmLst").clientHeight}; });
    ok(r.vuoto < 40 && r.taglia <= 21 && r.lista >= 350, `${larga} px: comanda la sinistra (vuoto ${r.vuoto} px), memoria ${r.righe} righe, riquadro Assembly alto ${r.lista} px`);
    await p.click("#tAsm summary"); await pari("riquadro Assembly chiuso");
  }
});

prova("firmware: le due colonne finiscono alla stessa altezza in ogni sotto-scheda", async () => {
  for (const larga of [900, 1190, 1440, 1920]) {
    const p = await pagina({larga}); await p.click("#tabFw");
    const pari = async quando => { await p.waitForTimeout(150);
      const f = await p.evaluate(() => [...document.querySelectorAll("#firmware>.statidx")].map(c => Math.round([...c.children].filter(e => e.offsetParent).pop().getBoundingClientRect().bottom + scrollY)));
      ok(Math.abs(f[0] - f[1]) <= 1, `${larga} px, ${quando}: ${f.join(", ")}`); };
    for (const t of ["Studia", "Facile", "Modifica", "Hex", "Lezioni"]) { await p.click("#fwt" + t); await pari(t); }
    await p.evaluate(() => { for (const l of document.querySelectorAll("#fwLezioni .lez")) l.open = true; }); await pari("lezioni tutte aperte");
    ok(await p.evaluate(() => { const l = document.querySelector("#fwLezioni"); l.scrollTop = 1e6; return l.lastElementChild.getBoundingClientRect().bottom <= l.getBoundingClientRect().bottom + 1; }), `${larga} px: l'ultima lezione si raggiunge scorrendo`);
    await p.click("#fwtFacile"); await p.click("#fpApplica"); await p.waitForTimeout(400); await pari("impostazioni applicate");
    await p.click("#fwtModifica"); await pari("editor");
    const e = await p.evaluate(() => [fwTxt.clientHeight, document.querySelector("#fwModifica .fwedbox").clientHeight, fwTxt.scrollHeight]);
    ok(e[0] >= 300 && Math.abs(e[0] - e[1]) < 20 && e[2] > e[0], `${larga} px: l'editor riempie il suo spazio e scorre (${e[0]} px)`);
    await p.click("#fwModifica .impqui"); await p.click("#edPiu"); await p.click("#impChiudi"); await pari("editor, testo più grande");
  }
});

prova("debug: colonne alla stessa altezza e guida chiusa di serie", async () => {
  for (const larga of [900, 1190, 1440, 1920]) {
    const p = await pagina({larga}); await p.click("#tabDebug");
    const pari = async quando => { await p.waitForTimeout(150);
      const f = await p.evaluate(() => [...document.querySelectorAll("#debug>.statidx")].map(c => Math.round([...c.children].filter(e => e.offsetParent).pop().getBoundingClientRect().bottom + scrollY)));
      ok(Math.abs(f[0] - f[1]) <= 1, `${larga} px, ${quando}: ${f.join(", ")}`); };
    ok(!await p.evaluate(() => document.querySelector("#dbGuida").open), `${larga} px: la guida è chiusa`); await pari("guida chiusa");
    await p.click("#dbGuida>summary"); await pari("guida aperta");
    ok(await p.evaluate(() => { const l = document.querySelector(".dbguida"); for (const d of l.querySelectorAll("details")) d.open = true; l.scrollTop = 1e6; return l.lastElementChild.getBoundingClientRect().bottom <= l.getBoundingClientRect().bottom + 1 && document.querySelector("#dbTerm").clientHeight >= 200; }), `${larga} px: la guida scorre fino in fondo e il terminale resta visibile`);
    await p.click(".dbguida [data-db=dato]"); await p.waitForTimeout(1500); await pari("guasto scelto dalla guida");
    await p.click("#dbCerca"); await p.waitForTimeout(1500); await pari("diagnosi");
    ok(await p.evaluate(() => { const t = document.querySelector("#dbTerm"); return t.scrollHeight - t.scrollTop - t.clientHeight < 40; }), `${larga} px: il terminale segue l'ultima riga`);
    ok(await p.evaluate(() => { const c = document.querySelector("#dbCaccia"); return c.clientHeight < 500 && c.scrollHeight > c.clientHeight; }), `${larga} px: i passi del guasto scorrono nel loro riquadro`);
    await p.click("#dbPieno"); ok(await p.evaluate(() => document.querySelector("#dbTerm").clientHeight > innerHeight / 2), `${larga} px: a tutta finestra il terminale resta grande`);
    await p.keyboard.press("Escape"); await pari("tornato normale");
  }
});

prova("firmware: tanti errori nel codice non allungano la pagina", async () => {
  const p = await pagina({larga: 1440}); await p.click("#tabFw"); await p.click("#fwtModifica");
  await p.evaluate(() => { const r = fwTxt.value.split("\n"); for (let i = 300; i < 340; i++) r[i] = "  xyz a"; fwTxt.value = r.join("\n"); fwTxt.dispatchEvent(new Event("input", {bubbles: true})); });
  await p.waitForTimeout(800); await p.click("#fwAssembla"); await p.waitForTimeout(500);
  const e = await p.evaluate(() => [fwEsito.clientHeight, fwEsito.scrollHeight, document.documentElement.scrollHeight]);
  ok(e[0] <= 260 && e[1] > 1000 && e[2] < 1700, `gli errori scorrono nel loro riquadro: ${e[0]} px su ${e[1]}, pagina alta ${e[2]} px`);
});

prova("macchina a stati: colonne alla stessa altezza, che non cambia da uno stato all'altro", async () => {
  for (const larga of [900, 1190, 1440, 1920]) {
    const p = await pagina({larga}); await p.click("#tabStati"); await p.waitForTimeout(200);
    const f = await p.evaluate(() => [...document.querySelectorAll("#statiSvg .nodo")].map(n => { n.dispatchEvent(new MouseEvent("click", {bubbles: true}));
      const a = document.querySelector("#statoDet .asm"), d = document.querySelector("#statoDet").getBoundingClientRect(), b = document.querySelector("#statoDet .b");
      return [...[...document.querySelectorAll("#stati>.statidx")].map(c => Math.round(c.lastElementChild.getBoundingClientRect().bottom + scrollY)), a ? a.clientHeight : 999, b ? d.bottom - b.getBoundingClientRect().bottom : 9]; }));
    ok(f.every(x => Math.abs(x[0] - x[1]) <= 1), `${larga} px: pari in tutti i ${f.length} stati (${f[0][0]}, ${f[0][1]})`);
    ok(f.every(x => x[2] >= 150 && x[3] > 0), `${larga} px: il pezzo di codice si vede (almeno ${Math.min(...f.map(x => x[2]))} px) e il pulsante sta nel riquadro`);
    if (larga >= 1190) ok(new Set(f.map(x => x[0])).size === 1, `${larga} px: altezza sempre uguale`);
  }
});

prova("circuito: le due tendine sotto finiscono alla stessa altezza", async () => {
  for (const larga of [1010, 1190, 1440, 1920]) {
    const p = await pagina({larga}); await p.click("#tabCirc"); await p.waitForTimeout(600);
    const pari = async quando => { await p.waitForTimeout(200); const f = await p.evaluate(() => ["#ciInfoBox", "#ciListaBox"].flatMap(x => { const r = document.querySelector(x).getBoundingClientRect(); return [Math.round(r.top), Math.round(r.bottom)]; }));
      ok(Math.abs(f[0] - f[2]) <= 1 && Math.abs(f[1] - f[3]) <= 1, `${larga} px, ${quando}: alte ${f[1] - f[0]} e ${f[3] - f[2]} px`); };
    await pari("all'inizio");
    await p.fill("#ciCerca", "J2"); await p.waitForTimeout(200); await p.fill("#ciCerca", ""); await pari("componente scelto");
    ok(await p.evaluate(() => { const l = document.querySelector("#ciLista"), b = l.querySelector("[aria-pressed=true]"), r = b.getBoundingClientRect(), k = l.getBoundingClientRect(); return b.dataset.r === "J2" && r.top >= k.top && r.bottom <= k.bottom; }), `${larga} px: il pezzo scelto si vede nell'elenco`);
    await p.click("#ciSegnali"); await pari("con i segnali dal vivo"); await p.click("#ciSegnali");
    await p.click("#ciListaBox>summary"); await p.waitForTimeout(100);
    ok(await p.evaluate(() => document.querySelector("#ciListaBox").clientHeight < 90), `${larga} px: l'elenco chiuso resta una riga sola`);
    await p.click("#ciSchede button >> nth=1"); await p.click("#ciListaBox>summary"); await pari("programmatore ESP32");
  }
});

prova("finestra media, due colonne: la Porta di uscita non diventa un riquadro vuoto", async () => {
  const p = await pagina({larga: 1000});
  await p.click("#esMano"); await p.waitForTimeout(300);
  const alto = await p.evaluate(() => cPorta.getBoundingClientRect().height);
  ok(alto < 250, "il riquadro resta alto quanto quello che contiene: " + Math.round(alto) + " px");
});

prova("«Lo scrivo io»: l'avviso arriva solo a byte finito, e solo se è sbagliato", async () => {
  const p = await pagina(); await p.selectOption("#esSel", "0"); await p.click("#esMano"); await p.waitForTimeout(300);
  // segna ogni comparsa dell'avviso, anche se dura un fotogramma solo
  await p.evaluate(() => { document.activeElement.blur(); window.avvisi = []; const a = document.querySelector("#gAttento"); new MutationObserver(() => { if (!a.hidden) avvisi.push(a.textContent); }).observe(a, {attributes: true, childList: true}); });
  const avvisi = () => p.evaluate(() => avvisi.splice(0)), acceso = () => p.isVisible("#gAttento");
  await batti(p, "z9000x2"); await p.waitForTimeout(400); await batti(p, "5"); ok(!(await avvisi()).length, "25 giusto: l'avviso non compare mai");
  await batti(p, "n1"); await p.waitForTimeout(400); ok(!(await avvisi()).length, "prima cifra del byte dopo: niente avviso");
  await batti(p, "8"); await p.waitForTimeout(200); const v = await avvisi(); ok(await acceso() && v.length > 0 && v.every(x => /9001 c'è 18, ma ci va 17/.test(x)), "18 al posto di 17: avviso, e parla solo di 18");
  await batti(p, "1"); await p.waitForTimeout(300); ok(!await acceso(), "ricominci a scrivere: l'avviso si spegne"); await avvisi();
  await batti(p, "7"); await p.waitForTimeout(300); ok(!(await avvisi()).length && !await acceso(), "17 corretto: l'avviso non torna");
});

prova("«Lo scrivo io»: byte lasciato a metà e poi riscritto", async () => {
  const p = await pagina(), inizia = async () => { await p.selectOption("#esSel", "0"); await p.click("#esMano"); await p.waitForTimeout(300); await p.evaluate(() => document.activeElement.blur()); };
  const primo = async () => { const r = (await righeProg(p))[0]; return r.by.slice(0, 2) + (/male/.test(r.cl) ? " sbagliato" : ""); };
  await inizia(); await batti(p, "z8000x3z8000x4b"); ok(await primo() === "4B sbagliato", "una cifra, poi di nuovo ADDR e 4B: si legge 4B, " + await primo());
  await inizia(); await batti(p, "z8000x13bn"); ok(await primo() === "3B sbagliato", "tre cifre e NEXT: valgono le ultime due, " + await primo());
  await inizia(); await batti(p, "z8000x3"); await p.click("#kReset"); await p.waitForTimeout(500); await p.evaluate(() => document.activeElement.blur());
  await batti(p, "z8000x5c"); ok(await primo() === "5C sbagliato", "RESET a metà, poi 5C: si legge 5C, " + await primo());
});

prova("«Lo scrivo io»: la guida non salta i byte che la RAM contiene già per caso", async () => {
  const p = await pagina(); await p.selectOption("#esSel", "0"); await p.click("#esMano"); await p.waitForTimeout(300); await p.evaluate(() => { document.activeElement.blur(); schedaEmulata.sram[1] = 0; schedaEmulata.sram[2] = 0x90; });
  await batti(p, "z9000x25n17"); await p.waitForTimeout(1500);
  await batti(p, "z8000x3a"); await p.waitForTimeout(1500); ok(await p.evaluate(() => guidaEmulata.n) === 1, "scritto solo 3A: la guida aspetta gli altri due byte");
  await batti(p, "n00n90"); await p.waitForTimeout(1500); ok(await p.evaluate(() => guidaEmulata.n) === 2, "scritti tutti e tre: passo dopo");
});

prova("«Lo scrivo io»: collegando una scheda con altri byte in RAM il riquadro si aggiorna", async () => {
  const p = await pagina(); await p.selectOption("#esSel", "0"); await p.click("#esMano"); await p.waitForTimeout(300); await p.evaluate(() => document.activeElement.blur());
  await batti(p, "z8000x3an00");
  // la scheda ha 77 nella cella 8001, l'emulatore 00: al collegamento vale la RAM della scheda
  await p.evaluate(() => { const c = PonteZ80.Collegamento.prototype, vero = c.leggi; c.leggi = async function (da, n) { const r = await vero.call(this, da, n); if (da === 0x8000 && n > 2) { r[1] = 0x77; c.leggi = vero; } return r; }; });
  await p.click("#impApri"); await p.click("#lgSimula"); await p.click("#impChiudi"); await p.waitForFunction(() => schedaEmulata.sram[1] === 0x77, null, {timeout: 15000}); await p.waitForTimeout(500);
  const r = (await righeProg(p))[0]; ok(r.by === "3A __ __", "resta 3A, il 00 che non c'è più va riscritto: " + r.by);
});

prova("«Lo scrivo io»: la teoria e la sua lezione", async () => {
  const p = await pagina(); await p.selectOption("#esSel", "0"); await p.click("#esMano"); await p.waitForTimeout(300); await p.evaluate(() => document.activeElement.blur());
  await batti(p, "z9000x25n17"); await p.waitForTimeout(1300);
  ok(/Un programma è una lista di ordini/.test(await p.textContent("#asmLst .ora .teo")), "la teoria c'è già mentre si scrive la riga");
  await batti(p, "z8000x3a"); await p.click("#asmLst .ora .teo button"); await p.waitForTimeout(200);
  ok(await p.evaluate(() => document.querySelectorAll("#fwLezioni .lez")[3].open && !!document.querySelectorAll("#fwLezioni .lez")[3].offsetParent), "«Approfondisci» apre la lezione 4");
  await p.click("nav.tabs button"); ok((await righeProg(p))[0].by === "3A __ __", "tornando all'emulatore il programma è ancora lì");
});

prova("«Lo scrivo io»: frase vuota, spiegazione al singolare", async () => {
  const p = await pagina();
  await p.selectOption("#esSel", "6"); await p.fill("#esTesto", ""); await p.click("#esMano");
  // la frase è il primo passo: si comincia da lì
  const dove = await p.evaluate(() => { document.activeElement.blur(); return guidaEmulata.passi[0].mem[0][0].toString(16); });
  await batti(p, `z${dove}x00`);
  const t = await p.textContent("#asmLst"); ok(/Non è un ordine, ma il byte 00/.test(t) && !/Non sono ordini, ma il/.test(t), "un solo byte: «Non è un ordine»");
});

prova("«Lo scrivo io»: i conti sono giusti anche ai limiti", async () => {
  const p = await pagina();
  // il risultato scritto nel riquadro deve essere quello che il programma lascia in memoria
  for (const [i, n1, n2] of [[0, 37, 23], [0, 200, 100], [0, 255, 255], [0, 0, 0], [1, 5, 7], [1, 7, 5], [1, 0, 255], [2, 12, 10], [2, 255, 255], [2, 9, 0], [2, 0, 3], [3, 100, 7], [3, 5, 9], [3, 7, 0], [3, 255, 1]]) {
    if (!await p.evaluate(() => document.querySelector("#tEs").open)) await p.click("#tEs summary");
    await p.selectOption("#esSel", String(i)); await p.fill("#esN1", String(n1)); await p.fill("#esN2", String(n2)); await p.click("#esMano");
    const r = await p.evaluate(() => { const e = guidaEmulata.es, s = schedaEmulata, conti = contiAssembly().join("\n");
      e.bin.forEach((b, k) => { s.sram[k] = b; }); for (const [a, v] of e.dati) s.poke(a, v);
      s.cpu.regs.pc = 0x8000; s.cpu.regs.sp = 0xFE00; for (let k = 0; k < 9999 && s.peek(s.cpu.regs.pc) !== 0xFF; k++) s.cpu.step();
      return {conti, mem: [0x9002, 0x9003].map(a => s.peek(a).toString(16).toUpperCase().padStart(2, "0")), vuoti: righeSenzaRacconto()}; });
    ok(!r.vuoti.length && r.mem.every((v, k) => r.conti.includes(`cella 900${2 + k} = ${v}`)), `esempio ${i + 1} con ${n1} e ${n2}: in memoria ${r.mem.join(" ")}, come nei conti`);
  }
});

prova("«Lo scrivo io»: come si assembla ogni riga, e che cosa sono i registri", async () => {
  const p = await pagina();
  for (let i = 0; i < 7; i++) {
    await p.selectOption("#esSel", String(i)); await p.click("#esMano");
    const r = await p.evaluate(() => assemblaRighe()), tutto = r.flatMap(x => x.ass.map(a => a[1])).join(" "), chi = r.flatMap(x => x.chi);
    ok(r.length > 8 && r.every(x => x.ass.map(a => a[0]).join(" ") === x.bs), `esempio ${i + 1}: ${r.length} righe, ogni byte ha la sua spiegazione`);
    // i calcoli scritti: celle al contrario, salti all'indietro, numeri decimali
    const storti = r.filter(x => x.ass.some(([b, t]) => { const v = b.split(" "); let m;
      if (v.length === 2 && (m = /(?:cella|cioè) ([0-9A-F]{4})/.exec(t))) return m[1] !== v[1] + v[0] || !t.includes(`prima il secondo: ${v[0]}, poi ${v[1]}`);
      if (m = /256 − (\d+) = (\d+), cioè (..)/.exec(t)) return 256 - m[1] !== Number(m[2]) || Number(m[2]) !== parseInt(b, 16) || m[3] !== b;
      if (m = /numero (\d+), scritto in|è (\d+) cell[ae] più avanti/.exec(t)) return Number(m[1] || m[2]) !== parseInt(b, 16);
      return false; }));
    ok(!storti.length && !/undefined|NaN|\bnn?\b/.test(tutto), `esempio ${i + 1}: i calcoli tornano${storti.length ? ", tranne " + JSON.stringify(storti[0]) : ""}`);
    ok(chi.includes("A") && new Set(chi).size === chi.length, `esempio ${i + 1}: registri presentati una volta sola: ${chi.join(" ")}`);
  }
  await p.selectOption("#esSel", "0"); await p.click("#esMano"); await p.waitForTimeout(300); await p.evaluate(() => document.activeElement.blur());
  await batti(p, "z8000x3a"); let t = await p.textContent("#asmLst"); ok(/Che cos'è il registro A\?/.test(t) && !/Come si assembla/.test(t), "scritto 3A: dice già che cos'è A");
  await batti(p, "n00n90"); t = await p.textContent("#asmLst"); ok(/Come si assembla/.test(t) && /3Aè il comando\. Per lo Z80 vuol dire: «copia nel registro A il numero che c'è nella cella che ti dico adesso»/.test(t) && /00 90è la cella 9000, in due pezzi/.test(t), "riga finita: 3A è il comando, 00 90 è la cella");
  // la lezione: l'esercizio dà gli stessi byte dell'assemblatore della pagina
  await p.click("#asmMano button"); await p.waitForTimeout(200);
  ok(await p.evaluate(() => { const l = document.querySelectorAll("#fwLezioni .lez")[10]; return l.open && /Assemblare a mano/.test(l.textContent); }), "il pulsante apre la lezione 11");
  const v = await p.evaluate(() => [...document.querySelector("#tcProva").textContent.matchAll(/^((?:ld|rst) \S+) +([0-9A-F ]+)$/gm)].map(([, o, b]) => { const r = Z80Asm.assembla(" org 0\n " + o + "\n"); return [o, b.trim(), [...r.bin].map(n => n.toString(16).toUpperCase().padStart(2, "0")).join(" ")]; }));
  ok(v.length === 3 && v.every(x => x[1] === x[2]), "l'esercizio della lezione è giusto: " + v.map(x => x[2]).join(", "));
});

prova("tabella dei comandi: completa, giusta, e ogni comando porta alla sua riga", async () => {
  const p = await pagina({larga: 1440}); await p.selectOption("#esSel", "0"); await p.click("#esMano"); await p.waitForTimeout(300); await p.evaluate(() => document.activeElement.blur());
  await batti(p, "z8000x3an00n90");
  await p.click("#asmLst .tcvai"); await p.waitForTimeout(300);
  const scelta = () => p.evaluate(() => { const r = document.querySelectorAll("#tcTab tr.scelta"), q = r[0].getBoundingClientRect(), l = document.querySelector("#fwLezioni").getBoundingClientRect(); return {n: r.length, testo: [...r[0].cells].map(c => c.textContent).join(" | "), vista: q.height > 0 && q.top >= l.top && q.bottom <= l.bottom}; });
  let r = await scelta(); ok(r.n === 1 && r.vista && r.testo === "3A __ __ | ld a,(cella) | Copia nel registro A il numero che c'è nella cella scritta subito dopo.", "dal riquadro: riga 3A aperta e in vista");
  const t = await p.evaluate(() => { const righe = [...document.querySelectorAll("#tcTab tbody tr")], T = Z80Asm.TAB, hx = n => n.toString(16).toUpperCase().padStart(2, "0");
    return {n: righe.length, tutti: Object.keys(T).length, storti: righe.filter(x => { const c = T[x.dataset.com]; return !c || x.cells[0].textContent !== c.map(k => typeof k === "number" ? hx(k) : k === "nn" ? "__ __" : "__").join(" ") || x.cells[2].textContent.length < 8 || /undefined|NaN|ti dico/.test(x.textContent) || (c.some(k => typeof k !== "number") !== /subito dopo/.test(x.cells[2].textContent)); }).map(x => x.textContent)}; });
  ok(t.n === t.tutti && t.n === 700 && !t.storti.length, `${t.n} comandi, tutti con il numero giusto${t.storti.length ? ", tranne " + t.storti.slice(0, 3) : ""}`);
  const cerca = async q => { await p.fill("#tcCerca", q); return p.evaluate(() => [...document.querySelectorAll("#tcTab tbody tr")].filter(r => r.offsetParent).map(r => r.cells[0].textContent + " " + r.cells[1].textContent)); };
  ok((await cerca("3a")).join() === "3A __ __ ld a,(cella)", "cerca 3A: una riga"); ok((await cerca("ld a")).length > 9, "cerca «ld a»"); ok((await cerca("salta")).length === 6, "cerca «salta»");
  ok(!(await cerca("zzz")).length && /Nessun comando/.test(await p.textContent("#tcNota")), "cerca qualcosa che non c'è: lo dice"); await p.fill("#tcCerca", "");
  // le frasi devono valere per ogni numero, non solo per quelli comodi: 200 spostato a sinistra non diventa 400
  const frasi = await p.evaluate(() => Object.fromEntries(["sla b", "sra b", "srl b", "sli b", "rlc b", "rrca", "rl b", "rra", "daa", "rst 0", "rst 8"].map(t => [t, comandoZ80(t)])));
  const senzaSpia = ["sla b", "sra b", "srl b", "sli b", "rlc b", "rrca", "rl b", "rra"].filter(t => !/quello che esce .*va (anche )?nella spia C/.test(frasi[t]));
  ok(!senzaSpia.length, "spostare i bit: il bit che esce finisce nella spia C" + (senzaSpia.length ? ", manca in " + senzaSpia.join(", ") : ""));
  ok(/fino a 127/.test(frasi["sla b"]), "SLA raddoppia solo i numeri fino a 127"); ok(/sottrazione/.test(frasi.daa) && /ogni cifra/.test(frasi.daa), "DAA: anche dopo una sottrazione, cifra per cifra");
  ok(/riparte da capo/.test(frasi["rst 0"]) && /torna qui/.test(frasi["rst 8"]), "RST 0 fa ripartire il monitor, non torna indietro");
  await p.click("#tcTorna"); await p.waitForTimeout(200); ok(await p.isVisible("#asmLst") && (await righeProg(p))[0].by === "3A 00 90", "«Torna al mio programma»: è tutto lì");
  const soli = await p.evaluate(() => Object.keys(Z80Asm.TAB).filter(t => t !== "exx").map(t => [t, comandoZ80(t)]).filter(x => /(^|[^\wàèéìòù] |\b(?!registro|registri|spia|e|DE|BC,)[\wàèéìòù]+ )(AF|BC|DE|HL|SP|IX|IY|[ABCDEHLIR])(?![\w'\/])/.test(x[1])).map(x => x.join(": ")));
  ok(!soli.length, "ogni registro è chiamato «registro»" + (soli.length ? ", tranne " + soli.slice(0, 6).join(" ; ") : ""));
  // dal listato del monitor
  await p.click("#tabFw"); await p.click("#fwtStudia"); await p.click("#fwPausa");
  const m = await p.evaluate(async () => { const l = document.querySelector("#fwLst"); let n = 0, male = [];
    for (const r of [...l.querySelectorAll(".fr")].slice(0, 400)) { if (!r.querySelector(".mn")) continue; r.click(); const b = r.querySelector("[data-az=tab]"); if (b) { n++; const k = Z80Asm.TAB[b.dataset.com]; if (!k || !comandoZ80(b.dataset.com)) male.push(b.dataset.com); } r.click(); }
    return {n, male}; });
  ok(m.n > 20 && !m.male.length, `dal listato: ${m.n} righe con il loro comando`);
  await p.evaluate(() => { const r = [...document.querySelectorAll("#fwLst .fr")].find(r => { if (!r.querySelector(".mn")) return false; r.click(); return r.querySelector("[data-az=tab]"); }); r.querySelector("[data-az=tab]").click(); }); await p.waitForTimeout(300);
  r = await scelta(); ok(r.n === 1 && r.vista && await p.isHidden("#tcTorna"), "«Vedi il comando nella tabella»: " + r.testo);
});

prova("«Lo scrivo io»: prima i numeri e i testi, poi il programma, poi RUN", async () => {
  const p = await pagina({larga: 1440}), scegli = async i => { await p.selectOption("#esSel", String(i)); await p.click("#esMano"); await p.waitForTimeout(300); };
  const giro = () => p.evaluate(() => { const l = [...document.querySelectorAll("#asmGiro li")]; return [l.length, l.findIndex(x => x.className === "ora"), document.querySelector("#asmGiro").textContent]; });
  for (const [i, primo, passi] of [[0, 0x9000, 4], [1, 0x9000, 4], [2, 0x9000, 4], [3, 0x9000, 4], [4, 0x8000, 3], [5, 0x8000, 3], [6, 0x809F, 4]]) {
    await scegli(i);
    const r = await p.evaluate(() => { const A = asmProva(), P = A.righe.filter(r => r.bs), M = guidaEmulata.passi.filter(q => q.mem), e = guidaEmulata.es, ram = {}; for (const q of M) for (const [a, b] of q.mem) b.forEach((v, k) => ram[a + k] = v);
      const dato = P.map(r => /^def/.test(r.cod)), v = P.filter(r => r.viene), prima = v.map(r => r.viene.testo());
      for (const r of P) r.bs.forEach((b, k) => A.celle.set(r.a + k, b)); const dopo = v.map(r => r.viene.testo()); A.celle.clear();
      return {primo: M[0].mem[0][0], addr: document.querySelector("#addr").value, ordine: dato.lastIndexOf(true) < dato.indexOf(false), stessi: M.every((q, n) => { const s = P.filter(r => r.passo === n); return s.length && s[0].a === q.mem[0][0]; }) && P[P.length - 1].passo === M.length - 1,
        ram: e.bin.every((b, k) => ram[0x8000 + k] === b) && e.dati.every(([a, v]) => ram[a] === v), prima, dopo, conti: P.filter(r => /^ld a,\(0x900[01]/.test(r.cod)).map(r => r.conto[0]), testi: M.map(q => q.fai).join(" ")}; });
    ok(r.primo === primo && parseInt(r.addr, 16) === primo && r.ordine, `esempio ${i + 1}: si comincia da ${primo.toString(16).toUpperCase()}, le istruzioni vengono dopo`);
    ok(r.stessi && r.ram, `esempio ${i + 1}: guida e riquadro vanno insieme, e alla fine in memoria c'è tutto`);
    ok(r.prima.length === (passi === 4 ? 1 : 0) && r.prima.every(t => /prima di premere RUN/.test(t)) && r.dopo.every(t => /hai scritt[oa] tu.*all'inizio/.test(t)), `esempio ${i + 1}: dice da dove arrivano i dati`);
    ok(r.conti.length === (i < 4 ? 2 : 0) && r.conti.every(t => /^nella cella 900[01] c'è [0-9A-F]{2}, quindi registro A = /.test(t)), `esempio ${i + 1}: i conti partono dalla cella`);
    const g = await giro(); ok(g[0] === passi && g[1] === 0 && /ingredienti/.test(g[2]) === (passi === 4) && !/undefined/.test(g[2] + r.testi), `esempio ${i + 1}: il giro ha ${passi} passi`);
  }
  await scegli(0); await p.evaluate(() => document.activeElement.blur());
  await batti(p, "z9000x25n17"); let g = await giro(); ok(g[1] === 1 && /25 nella cella 9000 e 17 nella cella 9001/.test(g[2]), "scritti i numeri tocca al programma");
  await batti(p, "z8000x3an00n90"); ok(/Da dove arriva questo numero\? È il 25 che hai scritto tu nella cella 9000, all'inizio/.test(await p.textContent("#asmLst")), "sotto la prima riga: il numero l'hai scritto tu");
  await batti(p, "n47n3an01n90n80n32n02n90n3en00ncen00n32n03n90n2an02n90n3en00ncdn3dn00ncdn46n00nff"); await p.waitForFunction(() => !guidaEmulata.passi[guidaEmulata.n].mem, null, {timeout: 20000}); g = await giro(); ok(g[1] === 2, "finito il programma tocca a RUN");
  ok(await p.evaluate(() => !guidaEmulata.passi[guidaEmulata.n].mem && /ADDR/.test(document.querySelector("#gFai").textContent)), "e la guida dice di tornare a 8000");
});

prova("riquadro Assembly in grande: si legge, si scrive e si torna indietro", async () => {
  for (const [larga, alta] of [[1440, 900], [1100, 760], [390, 844], [844, 390]]) {
    const p = await pagina({larga}); await p.setViewportSize({width: larga, height: alta}); const nome = `${larga} × ${alta}`;
    ok(!await p.isVisible("#asmPieno"), `${nome}: senza esempio il tasto non c'è`);
    await p.selectOption("#esSel", "0"); await p.click("#esMano"); await p.waitForTimeout(300);
    const grande = () => p.evaluate(() => document.body.classList.contains("asmgrande"));
    const prima = await p.evaluate(() => document.querySelector("#asmLst").clientWidth); await p.click("#asmPieno"); ok(await grande(), `${nome}: ⛶ lo apre`);
    await batti(p, "z9000x25n17"); await p.waitForTimeout(1300); await batti(p, "z8000x3an00n90"); const r = (await righeProg(p))[0]; ok(r.by === "3A 00 90", `${nome}: si continua a scrivere`);
    // display, tasti, passo e programma stanno tutti nella finestra, senza coprirsi
    const v = await p.evaluate(() => { const R = ["#disp", "#keys", "#kReset", "#gFai", "#asmLst"].map(x => document.querySelector(x).getBoundingClientRect()), sopra = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
      const L = document.querySelector("#asmLst"), li = L.querySelector(".ora").getBoundingClientRect(), q = L.getBoundingClientRect();
      return {dentro: R.every(r => r.width > 0 && r.left >= 0 && r.top >= 0 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1), sopra: R.some((a, i) => R.some((b, j) => i < j && sopra(a, b))), alto: q.height, largo: q.width, riga: li.top < q.bottom && li.bottom > q.top}; });
    ok(v.dentro && !v.sopra && v.riga && v.alto >= 95, `${nome}: display, tasti, passo e programma si vedono tutti (programma alto ${Math.round(v.alto)} px)`);
    if (larga >= 1100) ok(v.largo > prima * 1.3, `${nome}: più largo di prima (${prima} → ${Math.round(v.largo)} px)`);
    await p.click("#asmLst .tcvai"); await p.waitForTimeout(300); ok(!await grande() && await p.isVisible("#tcTorna"), `${nome}: «Vedi 3A» porta alla tabella`);
    await p.click("#tcTorna"); await p.waitForTimeout(200); ok(await grande() && (await righeProg(p))[0].by === "3A 00 90", `${nome}: e si torna al riquadro grande`);
    const pc = await p.evaluate(() => schedaEmulata.peek(0x8000)); await p.keyboard.press("Escape"); ok(!await grande() && (await righeProg(p))[0].by === "3A 00 90" && pc === 0x3A, `${nome}: Esc lo rimpicciolisce e non fa RESET`);
    await p.click("#asmPieno"); await p.click("#asmPieno"); ok(!await grande() && await p.evaluate(() => document.querySelector("#tAsm").open), `${nome}: ✕ lo rimpicciolisce e il riquadro resta aperto`);
  }
  // finito il programma: RUN e «Prossima fase» si premono da lì
  const p = await pagina({larga: 1440}); await p.selectOption("#esSel", "0"); await p.click("#esMano"); await p.waitForTimeout(300); await p.click("#asmPieno"); ok(!await p.isVisible("#didPasso2"), "«Prossima fase» non c'è finché si scrive");
  await p.evaluate(() => { const e = guidaEmulata.es; e.bin.forEach((b, k) => { schedaEmulata.sram[k] = b; }); for (const [a, v] of e.dati) schedaEmulata.poke(a, v); });
  await batti(p, "z8000"); await p.keyboard.down("r"); await p.waitForTimeout(1600); await p.keyboard.up("r"); await p.waitForTimeout(800);
  ok(await p.isVisible("#didPasso2"), "premuto RUN compare «Prossima fase»"); const n = await p.evaluate(() => schedaEmulata.cpu.regs.pc);
  for (let i = 0; i < 12; i++) await p.click("#didPasso2"); ok(await p.evaluate(() => schedaEmulata.cpu.regs.pc) !== n, "e fa andare avanti il programma");
});

prova("«Lo scrivo io»: ogni riga di ogni esempio ha codice e spiegazione", async () => {
  const p = await pagina();
  for (let i = 0; i < 7; i++) {
    if (!await p.evaluate(() => document.querySelector("#tEs").open)) await p.click("#tEs summary");
    await p.selectOption("#esSel", String(i)); await p.click("#esMano");
    // la guida si sfoglia con «Avanti»: compare solo la riga del passo, e senza byte non dice che è scritta
    const e = await p.evaluate(async () => { const x = [], attendi = () => new Promise(si => requestAnimationFrame(() => requestAnimationFrame(si)));
      for (let n = guidaEmulata.passi.filter(q => q.mem).length; n--;) { await attendi(); const li = document.querySelector("#asmLst li.ora"); if (!li || !li.querySelector("p").textContent || /undefined|NaN/.test(li.textContent)) x.push(n); document.querySelector("#gAv").click(); }
      return x; });
    const senza = await p.evaluate(() => righeSenzaRacconto()); ok(!senza.length, `esempio ${i + 1}: ogni istruzione ha il suo racconto${senza.length ? ", tranne " + senza : ""}`);
    ok(!e.length, `esempio ${i + 1}: riga presente a ogni passo di scrittura${e.length ? ", tranne " + e : ""}`);
  }
});

prova("il programma riga per riga: completo, con i registri per intero, comodo sul telefono", async () => {
  for (const larga of [320, 375, 1440]) {
    const p = await pagina({larga, alta: 730, ...(larga < 600 ? {hasTouch: true, isMobile: true} : {})});
    for (let i = 0; i < 7; i++) {
      await p.selectOption("#esSel", String(i)); await p.click("#esCarica"); await p.waitForTimeout(150); await p.evaluate(() => { document.querySelector("#esDet").open = true; });
      const chiuse = await p.evaluate(() => { const L = document.querySelector("#esLst"), S = [...L.querySelectorAll("summary")]; return {n: L.children.length === guidaEmulata.es.righe.length && !L.querySelector("details[open]"), basse: S.filter(s => s.getBoundingClientRect().height < 44).length, mute: S.filter(s => s.querySelector(".rfrase").textContent.length < 12).length}; });
      ok(chiuse.n && !chiuse.basse && !chiuse.mute, `${larga} px, esempio ${i + 1}: tutte le righe, chiuse, facili da toccare, con la loro frase`);
      await p.click("#esTutte");
      const v = await p.evaluate(() => { const L = document.querySelector("#esLst"), T = [...L.querySelectorAll(".rfrase,.rdet>p,.rnome p,.conto:not(.ass)>div")].map(e => e.textContent);
        // un registro da solo: una lettera (o una coppia) senza «registro», «registri», «spia» davanti; fuori gli elenchi di lettere e di trattini, e i nomi dei comandi
        const nudo = /(?<!(registro|registri|spia|riporto|prestito|[Ll]a lettera|OR|XOR) )(?<![\w'])(HL|DE|BC|[ABCDEHL])(?![\w']| quella cella)/;
        return {nudi: T.filter(t => !/disegni di questi|codice ASCII: |trattini A|chiama(ta|no)? (HL|DE|[CZ])|registri (H|B|A) e|Si usano B e C|C maiuscola|«A» \(41\)|la E di/.test(t) && nudo.test(t)), rotti: T.filter(t => /undefined|NaN|null|flag/.test(t)),
          sborda: Math.max(document.documentElement.scrollWidth - innerWidth, ...[...L.querySelectorAll("*")].map(e => e.scrollWidth - e.clientWidth).filter((x, k) => getComputedStyle(L.querySelectorAll("*")[k]).display !== "inline")), aperte: L.querySelectorAll("details:not([open])").length}; });
      ok(!v.nudi.length && !v.rotti.length, `${larga} px, esempio ${i + 1}: sempre «registro A», mai solo «A»${[...v.nudi, ...v.rotti].slice(0, 4).map(x => "\n      " + x).join("")}`);
      ok(!v.aperte && v.sborda <= 1, `${larga} px, esempio ${i + 1}: aperte tutte, niente da scorrere di lato (${v.sborda})`);
    }
    await p.click("#esTutte"); ok(!await p.locator("#esLst details[open]").count(), `${larga} px: si richiudono`); await p.locator("#esLst summary").first().click(); ok(await p.locator("#esLst details[open]").count() === 1, `${larga} px: se ne apre una sola`);
  }
});

prova("racconto dello Z80 dentro il riquadro Assembly", async () => {
  const run = async p => { await batti(p, "z8000"); await p.keyboard.down("r"); await p.waitForTimeout(1600); await p.keyboard.up("r"); await p.waitForTimeout(500); };
  const dove = p => p.evaluate(() => { const b = document.querySelector("#faseBox"), li = b.closest("#asmLst>li"); return {vede: !b.hidden && b.open, riga: li && li.id !== "asmFuori" ? li.querySelector(".testa span").textContent : li && li.id, num: document.querySelector("#faseNum").textContent}; });
  await Promise.all([[1440, "#esCarica"], [390, "#esCarica"], [1440, "#esMano"]].map(async ([larga, modo]) => {
    const p = await pagina({larga}), nome = `${larga} px, ${modo}`; await p.selectOption("#esSel", "0"); await p.click(modo); await p.waitForTimeout(300);
    ok(!await p.isVisible("#faseBox") && !await p.isVisible("#didPasso2") && await p.locator("#diario").count() === 0, `${nome}: prima di partire niente racconto, e il diario non c'è più`);
    if (modo === "#esMano") { await batti(p, "z9000x2"); await p.waitForTimeout(300); ok(await p.isVisible("#faseTit") && !(await dove(p)).vede && (await dove(p)).riga === "9000", `${nome}: mentre scrivi il racconto del monitor è chiuso, sotto la riga`);
      await p.evaluate(() => { const e = guidaEmulata.es; e.bin.forEach((b, k) => { schedaEmulata.sram[k] = b; }); for (const [a, v] of e.dati) schedaEmulata.poke(a, v); }); }
    await run(p); let male = "", n = 0, premuto = false, viste = new Set();
    for (; n < 150 && await p.isVisible("#didPasso2"); n++) { if (!premuto && viste.has("801A") && await p.evaluate(() => schedaEmulata.peek(0xFF56) === 3)) { premuto = true; await batti(p, "1"); await p.waitForTimeout(300); } await p.evaluate(() => document.querySelector("#didPasso2").click()); await p.waitForTimeout(60); const d = await dove(p); viste.add(d.riga); if (!d.vede || !d.num.includes(d.riga + " ")) male += JSON.stringify(d); }
    ok(!male && viste.size === 13, `${nome}: ${n} fasi, sempre sotto la riga giusta (${viste.size} righe)${male}`);
    ok((await dove(p)).riga === "801D" && !await p.isVisible("#didPasso2"), `${nome}: finito il programma resta l'ultimo racconto e il tasto sparisce`);
    ok(await p.evaluate(() => !!document.querySelector("#cRegs #interni").offsetParent && document.querySelector("#regs").getBoundingClientRect().bottom <= document.querySelector("#intBox").getBoundingClientRect().top), `${nome}: «Dentro lo Z80» sta nel riquadro dei registri, sotto di essi`);
    if (modo === "#esCarica") { await p.click("#didTend summary").catch(() => {}); await p.evaluate(() => { document.querySelector("#didFasi").click(); }); await run(p); await p.evaluate(() => document.querySelector("#didPasso2").click()); await p.waitForTimeout(200);
      ok(/Fatto: ld a/.test(await p.textContent("#faseTit")) && /A: .* → 25/.test(await p.textContent("#faseTesto")) && !await p.isVisible("#intBox"), `${nome}: senza le fasi si racconta l'istruzione intera`); }
    await p.evaluate(() => rimettiMonitor()); await p.waitForTimeout(200); ok(!await p.isVisible("#faseBox") && !await p.isVisible("#intBox") && !await p.locator("#asmLst>li.male").count(), `${nome}: rimesso il monitor non resta niente a metà`);
  }));
  const p = await pagina(); await p.evaluate(() => document.querySelector("#impDid").click()); await p.evaluate(() => [0x3E, 0x42, 0xFF].forEach((b, i) => schedaEmulata.writeMemory(0x8000 + i, b))); await run(p); await p.click("#didPasso2"); await p.waitForTimeout(200);
  const d = await dove(p); ok(d.vede && d.riga === "asmFuori" && !await p.isVisible("#asmVuoto"), "programma tuo, senza esempio: il racconto sta in cima al riquadro da solo");
});

prova("carica .bin o .asm dal computer con un tasto solo", async () => {
  const DIR = path.join(__dirname, "..", "..", "firmware_di_esempi"), bin = path.join(DIR, "dante.bin"), asm = path.join(DIR, "dante.asm");
  const p = await pagina(); await p.click("#tabFw"); await p.click("#fwtModifica");
  const esito = () => p.textContent("#fwEsito"), stesso = f => p.evaluate(b => b.every((x, i) => schedaEmulata.eeprom[i] === x) && schedaEmulata.eeprom[b.length] === 0xFF, [...fs.readFileSync(f)]);
  const metti = async (pulsante, file) => { const [c] = await Promise.all([p.waitForEvent("filechooser"), p.click(pulsante)]); await c.setFiles(file); await p.waitForTimeout(400); };
  const display = () => p.evaluate(() => [0, 1, 2, 3, 4, 5].map(i => schedaEmulata.max.segmenti(i)).join());
  const originale = await p.inputValue("#fwTxt");
  await metti("#fwCarica", bin);
  ok(await stesso(bin) && /dante\.bin è partito/.test(await esito()), "dante.bin: è in EEPROM e lo dice");
  ok(await p.inputValue("#fwTxt") === originale, "il codice nell'editor non cambia");
  await p.waitForFunction(() => schedaEmulata.max.segmenti(5) === 0x77); ok(true, "sul display entra la A di Amor");
  await metti("#fwCarica", asm);
  ok(await stesso(bin) && /tuo firmware è partito/.test(await esito()) && !/delicate/.test(await esito()), "dante.asm: tradotto e in EEPROM, senza avvisi sul monitor");
  ok(await p.inputValue("#fwTxt") === fs.readFileSync(asm, "utf8") && await p.isEnabled("#fwScarica"), "il sorgente è nell'editor e si può scaricare il .bin");
  ok(!/modificat/.test(await p.textContent("#fwBarra")), "le righe non sono segnate come modificate");
  const d1 = await display(); await p.waitForTimeout(700); ok(await display() !== d1, "il testo scorre");
  for (const t of ["#fwtStudia", "#fwtHex", "#fwtFacile", "#tabStati", "#tabCirc", "#tabDebug", "#tabEmu"]) { await p.click(t); await p.waitForTimeout(150); }
  await p.reload(); await p.waitForFunction(() => window.schedaEmulata && schedaEmulata.tStateCount > 0); ok(await stesso(bin), "dopo aver ricaricato la pagina c'è ancora");
  await p.click("#tabFw"); await p.click("#fwtModifica");
  // codice cambiato a mano: prima di sostituirlo chiede
  await p.evaluate(() => { const t = document.querySelector("#fwTxt"); t.value += "\n; mio\n"; t.dispatchEvent(new Event("input")); });
  await metti("#fwCarica", asm); ok(/va perso/.test(await esito()) && /; mio/.test(await p.inputValue("#fwTxt")), "con codice modificato a mano chiede conferma");
  await p.click('[data-asm="no"]'); ok(/; mio/.test(await p.inputValue("#fwTxt")), "«Lascia com'è» non tocca niente");
  await metti("#fwCarica", asm); await p.click('[data-asm="si"]'); ok(!/; mio/.test(await p.inputValue("#fwTxt")), "«Sostituisci» mette il file");
  // file sbagliati: il programma in EEPROM resta quello
  const finto = (name, b) => ({name, mimeType: "application/octet-stream", buffer: Buffer.from(b)});
  for (const [n, puls, f, re] of [["byte in un file che si chiama .asm", "#fwCarica", finto("finto.asm", fs.readFileSync(bin)), /finisca con \.bin/],
    ["un .bin vuoto", "#fwCarica", finto("v.bin", []), /vuoto/], ["un .bin troppo grande", "#fwCarica", finto("g.bin", new Uint8Array(40000).fill(1)), /40000 byte/],
    ["un esempio per la RAM", "#fwCarica", path.join(__dirname, "..", "esempi", "1_somma.bin"), /Esempi spiegati/]]) {
    await metti(puls, f); ok(re.test(await esito()) && await stesso(bin), `${n}: spiegato, e non cambia niente`); }
  // nome senza .bin o .asm: decide il contenuto
  await metti("#fwCarica", finto("dante", fs.readFileSync(bin))); ok(/dante è partito/.test(await esito()), "byte senza estensione: caricati come .bin");
  await metti("#fwCarica", finto("dante.lst", fs.readFileSync(asm))); ok(/dante\.lst è nell'editor/.test(await esito()) && await stesso(bin), "testo con un'altra estensione: va nell'editor");
  await metti("#fwCarica", finto("errato.asm", " org 0\r\n ld a,300\r\n")); ok(/riga 2/.test(await esito()) && await stesso(bin), "un .asm con un errore: dice la riga, l'emulatore resta com'era");
  await p.click("#fwOriginale"); await p.click("#fwOriginale"); ok(await p.evaluate(() => FIRMWARE_MONITOR.every((b, i) => schedaEmulata.eeprom[i] === b)), "«Torna all'originale» rimette il monitor");
});

const riparti = p => p.waitForFunction(() => schedaEmulata.peek(0xFF56) === 1, null, {timeout: 15000});
const tasto = async (p, t, ms = 110) => { await p.keyboard.down(t); await p.waitForTimeout(ms); await p.keyboard.up(t); await p.waitForTimeout(280); };
const mostra = p => p.evaluate(() => schedaEmulata.testoDisplay()), celle = (p, a, n) => p.evaluate(([a, n]) => Array.from({length: n}, (_, i) => schedaEmulata.peek(a + i).toString(16).toUpperCase().padStart(2, "0")).join(" "), [a, n]);
const apriMiei = async p => { if (!await p.isVisible("#imp")) await p.evaluate(() => document.querySelector("#impApri").click()); await p.evaluate(() => { if (document.querySelector("#impEmu").hidden) document.querySelector("#impTabEmu").click(); }); if (!await p.evaluate(() => document.querySelector("#cMiei").open)) await p.click("#cMiei summary"); };
const traduci = async (p, testo) => { await apriMiei(p); if (!await p.isVisible("#mpTxt")) await p.click("#mpScrivi"); await p.fill("#mpTxt", testo); await p.click("#mpProva"); await p.waitForTimeout(100); await p.click(await p.isVisible("#mpVai") ? "#mpVai" : "#impChiudi"); await p.evaluate(() => document.activeElement.blur()); };

prova("velocità: torna quella di prima anche fermando, con RUN tenuto e con RESET", async () => {
  await Promise.all(["DATA", "ADDR", "RUN tenuto", "RESET", "luce"].map(async come => {
    const p = await pagina(); await traduci(p, "giro: inc a\n jr giro"); await riparti(p); await tasto(p, "z", 1300);
    const metti = v => p.evaluate(v => { document.querySelector("#vel").value = v; document.querySelector("#vel").dispatchEvent(new Event("change")); }, v); await metti("0.1");
    if (come === "luce") await tasto(p, "x", 1700);
    else { await tasto(p, "x", 160); await p.waitForFunction(() => schedaEmulata.peek(0xFF15) === 1, null, {timeout: 6000}); await p.waitForTimeout(300); if (come === "RESET") await p.click("#kReset"); else await tasto(p, {DATA: "x", ADDR: "z"}[come] || "r", come === "RUN tenuto" ? 1400 : 110); }
    await p.waitForFunction(() => document.querySelector("#vel").value === "0.1", null, {timeout: 9000}).catch(() => {});
    ok(await p.inputValue("#vel") === "0.1" && await p.evaluate(() => schedaEmulata.peek(0xFF15)) === 0 && !await p.isDisabled("#vel"), come + ": di nuovo a 1/10"); await p.context().close();
  }));
});

prova("un passo indietro: display, registri e memoria tornano com'erano", async () => {
  const p = await pagina(); ok(await p.isDisabled("#indietro"), "appena accesa non c'è niente da annullare");
  await traduci(p, " ld a,5\n ld (0x9000),a\n inc a\n halt"); await riparti(p); await p.evaluate(() => schedaEmulata.poke(0x9000, 0xEE));
  const foto = () => p.evaluate(() => { const s = schedaEmulata; return [s.testoDisplay(), ...Array.from({length: 0x7F50}, (_, i) => i + 0x8000).filter(a => !(a >= 0xFDF0 && a < 0xFF20) || a < 0xFE00).map(a => s.peek(a))].join(); }), viste = [await foto()], d = [await mostra(p)];
  for (let i = 0; i < 3; i++) { await tasto(p, "r"); viste.push(await foto()); d.push(await mostra(p)); }
  ok(await celle(p, 0x9000, 1) === "05", "tre passi: " + d.join(" "));
  await tasto(p, "r"); ok(/^HALt/i.test(await mostra(p)), "il quarto è HALT: non viene eseguito"); let uguali = 0;
  for (let i = 2; i >= 0; i--) { await p.click("#indietro"); await p.waitForTimeout(150); if (await foto() === viste[i]) uguali++; }
  ok(uguali === 3 && await p.isDisabled("#indietro") && await celle(p, 0x9000, 1) === "EE", `tre volte indietro: tutto com'era (${uguali} su 3), poi il tasto si spegne`);
  await tasto(p, "r"); await tasto(p, "r"); for (const c of "z8001x7") await tasto(p, c); await p.click("#indietro"); await p.waitForTimeout(150);
  ok(await celle(p, 0x8001, 1) === "57" && await celle(p, 0x9000, 1) === "EE", "un numero scritto dopo il passo resta, quello scritto dal programma no");
  await p.click("#kReset"); await p.waitForTimeout(100); ok(await p.isDisabled("#indietro"), "dopo RESET non c'è niente da annullare");
  await traduci(p, "giro: inc a\n jr giro"); await riparti(p); await tasto(p, "r", 1400); ok(await p.evaluate(() => { const c = schedaEmulata.cpu.regs.pc; return c >= 0x8000 && c < 0x8003; }), "un programma senza fine corre");
  await p.click("#indietro"); await p.waitForTimeout(200); ok(/^8000/.test(await mostra(p)), "e si torna a prima di RUN: " + await mostra(p));
  await tasto(p, "z", 1300); await tasto(p, "9"); await tasto(p, "x"); await p.waitForTimeout(500); await p.click("#indietro"); await p.waitForTimeout(200); const pc = await celle(p, 0xFF20, 2); await p.waitForTimeout(400);
  ok(await p.evaluate(() => schedaEmulata.peek(0xFF15)) === 0 && await celle(p, 0xFF20, 2) === pc, "dal tempo reale: si ferma e torna indietro"); await p.context().close();
});

prova("un passo indietro con la modalità didattica", async () => {
  const p = await pagina(); await p.selectOption("#esSel", "0"); await p.click("#esCarica"); await riparti(p); for (const c of "z8000") await tasto(p, c); await tasto(p, "r", 1500);
  await p.evaluate(() => document.querySelector("#didFasi").click()); const pc = () => p.evaluate(() => schedaEmulata.cpu.regs.pc.toString(16)), via = [await pc()];
  for (let i = 0; i < 4; i++) { await p.click("#didPasso2"); await p.waitForTimeout(120); via.push(await pc()); } const a = await p.evaluate(() => schedaEmulata.cpu.regs.a);
  const torna = []; for (let i = 0; i < 4; i++) { await p.click("#indietro"); await p.waitForTimeout(120); torna.push(await pc()); }
  ok(via.join() === "8000,8003,8004,8007,8008" && torna.join() === "8007,8004,8003,8000", `avanti ${via.join(" ")}, indietro ${torna.join(" ")}`);
  for (let i = 0; i < 4; i++) { await p.click("#didPasso2"); await p.waitForTimeout(120); } ok(await p.evaluate(() => schedaEmulata.cpu.regs.a) === a, "rifacendoli il risultato è lo stesso");
  await p.selectOption("#didVel", "500"); await p.waitForTimeout(700); await p.click("#indietro"); const fermo = await pc(); await p.waitForTimeout(1200); ok(await p.inputValue("#didVel") === "0" && await pc() === fermo, "se andava da solo si ferma, e si continua a mano");
  for (let i = 0; i < 9; i++) await p.evaluate(() => document.querySelector("#indietro").click()); await p.waitForTimeout(200); ok(/^8000/.test(await mostra(p)), "in fondo si torna al monitor, prima di RUN"); await p.context().close();
});

prova("i tuoi programmi: salvati, ritrovati, sostituiti e cancellati", async () => {
  for (const tel of [false, true]) {
    const p = await pagina(tel ? {larga: 390, alta: 760, hasTouch: true, isMobile: true} : {}); await riparti(p); for (const c of "z8000x3en42nff") await tasto(p, c); for (const c of "z9000x7") await tasto(p, c); await tasto(p, "7"); await p.waitForTimeout(1000);
    await apriMiei(p); ok(/scritto con i tasti/.test(await p.textContent("#mpLista")) && /4 byte, 8000-8002, 9000/.test(await p.textContent("#mpLista")), `${tel ? "telefono" : "computer"}: l'ultimo si è salvato da solo`);
    await p.click("#mpSalva"); ok(await p.inputValue("#mpCelle") === "8000-8002, 9000", "propone le celle scritte"); await p.click("#mpOk"); ok(/Manca il nome/.test(await p.textContent("#mpEsito")), "senza nome non salva");
    await p.fill("#mpNome", "prova <b>mia</b>"); for (const [x, m] of [["80", /quattro cifre/], ["8005-8001", /scambiale/], ["7FFF", /da 8000 a FDFF/], ["8000-FE00", /da 8000 a FDFF/], ["", /quali celle/]]) { await p.fill("#mpCelle", x); await p.click("#mpOk"); ok(m.test(await p.textContent("#mpEsito")), `celle «${x}»: ${(await p.textContent("#mpEsito")).slice(0, 60)}`); }
    await p.fill("#mpCelle", "8000-8002,9000"); await p.click("#mpOk"); ok(/Salvato «prova <b>mia<\/b>»/.test(await p.textContent("#mpEsito")), "salvato, e un nome con < resta testo");
    await p.reload(); await p.waitForFunction(() => window.schedaEmulata && schedaEmulata.tStateCount > 0); await riparti(p); await apriMiei(p); const v = p.locator("#mpLista li").nth(1);
    await v.locator('[data-fa="carica"]').click(); await riparti(p); ok(await celle(p, 0x8000, 3) === "3E 42 FF" && await celle(p, 0x9000, 1) === "77" && await mostra(p) === "8000.3E", "ricaricata la pagina: Carica lo rimette in memoria");
    await p.evaluate(() => document.activeElement.blur()); await tasto(p, "r"); await tasto(p, "n"); ok(await mostra(p) === "AF.4200", "e funziona: " + await mostra(p));
    await p.click("#mpSalva"); await p.fill("#mpNome", "prova <b>mia</b>"); await p.click("#mpOk"); ok(await p.textContent("#mpOk") === "Sostituisci" && await p.locator("#mpLista li").count() === 2, "stesso nome: prima chiede"); await p.click("#mpOk"); ok(await p.locator("#mpLista li").count() === 2, "poi lo sostituisce");
    const c = v.locator('[data-fa="togli"]'); await c.click(); ok(await p.locator("#mpLista li").count() === 2 && /Sicuro/.test(await c.textContent()), "Cancella: al primo tocco chiede"); await c.click(); ok(await p.locator("#mpLista li").count() === 1, "al secondo cancella");
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "niente esce di lato"); await p.context().close();
  }
  const p = await pagina({salvati: {"z80pt-miei": "{rotto", "z80pt-ultimo": "7", "z80pt-mio-testo": "[]"}}); await apriMiei(p); ok(await p.locator("#mpLista li").count() === 0 && await p.isEnabled("#mpSalva"), "dati salvati rovinati: la pagina parte lo stesso");
  await p.evaluate(() => { Storage.prototype.setItem = () => { throw new Error("pieno"); }; }); await p.click("#mpSalva"); await p.fill("#mpNome", "x"); await p.click("#mpOk"); ok(/non mi lascia salvare/.test(await p.textContent("#mpEsito")), "browser che non salva: lo dice"); await p.context().close();
});

prova("programmi in Assembly: tradotti, spiegati riga per riga, errori con la riga", async () => {
  const p = await pagina(); await riparti(p); await apriMiei(p); await p.click("#mpScrivi"); await p.click("#mpProva"); await riparti(p); ok(await celle(p, 0x8000, 4) === "3E 42 3C FF", "il programma già pronto funziona: " + await celle(p, 0x8000, 4));
  await traduci(p, "N: equ 3\ninizio: LD B,N ; quanti giri\n ld a,0\ngiro: add a,10h\n djnz giro\n ld (dati),a\n ld ix,dati\n ld (ix+1),7\n rst 0x38\ndati: defb \"ciao\",0"); await riparti(p);
  const r = await righeAsm(p), cod = r.map(x => x.cod).join(" | "); ok(r.length === 9 && /djnz giro/.test(cod) && /ld \(dati\),a/.test(cod) && !/male/.test(r.map(x => x.cl).join()), "righe spiegate: " + cod);
  ok(!/undefined|NaN|null/.test(await p.textContent("#asmLst")) && /Il tuo appunto: «quanti giri»/.test(await p.textContent("#asmLst")), "spiegazioni senza buchi, con l'appunto");
  await tasto(p, "r", 1500); ok(await celle(p, 0x8014, 2) === "30 07" && !/male/.test((await righeAsm(p)).map(x => x.cl).join()), "eseguito: il risultato è nei dati, e nessuna riga risulta sbagliata");
  await p.evaluate(() => document.querySelector("#impDid").click()); for (const c of "z8000") await tasto(p, c); await tasto(p, "r", 1500); await p.click("#didPasso2"); await p.waitForTimeout(150); ok(await p.evaluate(() => { const f = document.querySelector("#faseBox"); return !f.hidden && f.parentElement.classList.contains("qui"); }), "modalità didattica: il racconto è sotto la riga che lavora");
  await p.evaluate(() => document.querySelector("#impDid").click()); const prima = await celle(p, 0x8000, 16);
  for (const [t, m, riga] of [["\n ld a,300", /Riga 2: Il numero 300/, 2], [" foo", /Riga 1: «foo»/, 1], [" nop\n org 0x100\n nop", /Riga 3:.*EEPROM/, 3], [" org 0xFDFF\n ld a,1", /Riga 2:.*monitor/, 2], [" jp via", /«via» non esiste/, 1], ["; niente", /nessuna istruzione/, 0]]) {
    await traduci(p, t); const e = await p.textContent("#mpEsito"); ok(m.test(e) && await celle(p, 0x8000, 16) === prima, e.slice(0, 160)); if (riga) { await apriMiei(p); await p.click("#mpEsito .riga"); ok(await p.evaluate(() => mpTxt.value.slice(0, mpTxt.selectionStart).split("\n").length) === riga, "toccato, porta alla riga " + riga); } }
  await traduci(p, " org 0x9000\n nop"); ok(/ADDR e scrivi 9 0 0 0/.test(await p.textContent("#mpEsito")) && /non c'è rst 0x38/.test(await p.textContent("#mpEsito")), "da 9000 e senza fine: lo dice");
  await apriMiei(p); await p.fill("#mpTxt", " ld a,9\n rst 0x38"); await p.click("#mpSalvaTesto"); await p.fill("#mpNome", "nove"); await p.click("#mpOk"); await p.reload(); await p.waitForFunction(() => window.schedaEmulata && schedaEmulata.tStateCount > 0); await riparti(p); await apriMiei(p); await p.click('#mpLista [data-fa="carica"]'); await riparti(p); ok(await celle(p, 0x8000, 3) === "3E 09 FF" && await p.isVisible("#mpLista") && !await p.isVisible("#mpTxt"), "Carica dall'elenco, senza aprire l'editor"); await p.click('#mpLista [data-fa="modifica"]'); ok( await p.inputValue("#mpTxt") === " ld a,9\n rst 0x38", "testo salvato e ritrovato");
  await p.click("#mpChiudi"); const [d] = await Promise.all([p.waitForEvent("download"), p.click('#mpLista [data-fa="scarica"]')]); ok(d.suggestedFilename() === "nove.asm", "Scarica: " + d.suggestedFilename());
  await p.setInputFiles("#mpFile", {name: "x.asm", mimeType: "text/plain", buffer: Buffer.from(" inc b\n rst 0x38\n")}); await p.waitForTimeout(200); ok(/inc b/.test(await p.inputValue("#mpTxt")), "Apri un file"); await p.setInputFiles("#mpFile", {name: "x.bin", mimeType: "x/y", buffer: Buffer.from([0, 255, 1])}); await p.waitForTimeout(200); ok(/non sembra un testo/.test(await p.textContent("#mpEsito")) && /inc b/.test(await p.inputValue("#mpTxt")), "un .bin viene rifiutato");
  await p.selectOption("#esSel", "0"); await p.click("#esCarica"); ok(await p.isVisible("#gFai"), "poi un esempio si carica come sempre"); await traduci(p, " rst 0x38"); ok(!await p.isVisible("#gFai") && await p.isVisible("#gVuoto") && !await p.isVisible("#didTend"), "e caricando un tuo programma la guida dell'esempio si chiude"); await p.context().close();
});

prova("codice macchina accanto all'Assembly mentre scrivi", async () => {
  const TESTO = "giro:\n  ld a,0x42\n  ld (0x9000),a ; appunto\n  ld (ix+5),0x0A\n  jr giro\n  ld b\n\n  defb \"CIAO!!\"\n  rst 0x38";
  for (const [larga, alta, tel, largo] of [[1440, 900], [1440, 900, 0, 1], [390, 760, 1], [320, 568, 1], [740, 360, 1]]) {
    const p = await pagina({larga, alta, ...(tel ? {hasTouch: true, isMobile: true} : {})}); await apriMiei(p); await p.click("#mpScrivi"); if (largo) await p.click("#impPieno"); await p.fill("#mpTxt", TESTO);
    const righe = await p.evaluate(() => [...mpMac.children].map(d => [...d.children].map(x => x.textContent).join(" ")));
    ok(righe.join("|") === "8000|8000 3E 42|8002 32 00 90|8005 DD 36 05 0A|8009 18 F5||" + "|800B 43 49 41 +3|8011 FF", `${larga} x ${alta}${largo ? " a tutta finestra" : ""}: ${righe.join("|")}`);
    ok(await p.evaluate(() => [2, 5, 8].map(n => [...mpMac.children[n - 1].querySelectorAll("i")].map(x => x.className).join()).join("|")) === "cc,cu|cc,cn|ct,ct,ct,piu", "ogni tessera ha il colore della sua parola");
    const storte = () => p.evaluate(() => [...mpMac.children].filter((d, i) => { const a = d.getBoundingClientRect(), b = mpCol.children[i].getBoundingClientRect(); return Math.abs(a.top - b.top) > 1 || Math.abs(a.height - b.height) > .5; }).length);
    ok(await storte() === 0 && await p.evaluate(() => { const m = mpMac.getBoundingClientRect(), f = document.querySelector(".mpfoglio").getBoundingClientRect(); return m.left >= f.left && m.right <= f.right + 1 && mpMac.scrollWidth <= mpMac.clientWidth && mpTxt.clientWidth >= 150 && [...mpEditor.querySelectorAll(".row .b")].every(b => b.scrollWidth <= b.clientWidth + 1); }), "tessere in riga col testo, tutto dentro al foglio");
    await p.fill("#mpTxt", "  ld a,1\n".repeat(80) + "  rst 0x38"); for (const chi of ["mpTxt", "mpMac"]) { await p.evaluate(c => { document.getElementById(c).scrollTop = c === "mpTxt" ? 700 : 300; }, chi); await p.waitForTimeout(80); ok(await storte() === 0 && await p.evaluate(() => mpTxt.scrollTop > 200), `scorrendo ${chi} restano in riga`); }
    await p.fill("#mpTxt", TESTO); await p.locator("#mpMac>div").nth(2).click(); ok(/^32 è il comando, 00 90 è 9000 .* da 8002 a 8004\.$/.test(await p.textContent("#mpDice")) && await p.evaluate(() => mpMac.children[2].classList.contains("ora")), await p.textContent("#mpDice"));
    await p.locator("#mpMac>div").nth(4).click(); ok(/11 celle indietro/.test(await p.textContent("#mpDice")), "il salto è detto in celle");
    await p.click("#mpMacchina"); ok(!await p.isVisible("#mpMac"), "si nasconde"); await p.reload(); await p.waitForFunction(() => window.schedaEmulata); await apriMiei(p); if (!await p.isVisible("#mpTxt")) await p.click("#mpScrivi"); ok(!await p.isVisible("#mpMac"), "resta nascosto riaprendo la pagina"); await p.click("#mpMacchina"); ok(await p.isVisible("#mpMac"), "e torna");
    await p.click("#mpProva"); await p.fill("#mpTxt", " ld a,7\n rst 0x38"); await p.click("#mpProva"); await p.click("#mpVai"); ok(await celle(p, 0x8000, 3) === "3E 07 FF", "in memoria ci sono gli stessi numeri"); await p.context().close();
  }
});

prova("la gomma cancella tutto il foglio, e la freccia lo rimette", async () => {
  for (const [larga, alta, tel] of [[1440, 900], [900, 700], [390, 760, 1], [320, 568, 1], [740, 360, 1]]) {
    const p = await pagina({larga, alta, ...(tel ? {hasTouch: true, isMobile: true} : {})}), testo = () => p.inputValue("#mpTxt"), T = "  ld a,5\n  rst 0x38"; await apriMiei(p); if (!await p.isVisible("#mpTxt")) await p.click("#mpScrivi");
    await p.fill("#mpTxt", T); await p.click("#mpSalvaTesto"); await p.fill("#mpNome", "cinque"); await p.click("#mpOk"); if (!await p.isVisible("#mpTxt")) await p.click("#mpScrivi"); await p.click("#mpProva"); const mem = await celle(p, 0x8000, 3);
    ok(await p.evaluate(() => { const r = mpGomma.getBoundingClientRect(), i = imp.getBoundingClientRect(); return r.width >= 44 && Math.abs(r.width - mpApri.getBoundingClientRect().width) < 1 && r.right <= i.right && [...mpEditor.querySelectorAll(".row .b")].every(b => b.scrollWidth <= b.clientWidth + 1); }), `${larga} x ${alta}: grande come gli altri tasti, e dentro`);
    await p.click("#mpGomma"); ok(await testo() === "" && await p.isDisabled("#mpGomma") && /foglio è vuoto/.test(await p.textContent("#mpDice")) && await p.locator("#mpMac i").count() === 0 && !await p.isVisible("#mpEsito"), "foglio vuoto, e lo dice");
    ok(await celle(p, 0x8000, 3) === mem && await p.evaluate(() => JSON.parse(localStorage["z80pt-miei"])[0].src) === T, "memoria e programmi salvati non cambiano");
    ok(await p.isVisible("#mpIndietro"), "la freccia si vede"); await p.click("#mpIndietro"); ok(await testo() === T && !await p.isDisabled("#mpGomma"), "la freccia rimette tutto");
    if (!tel) { await p.click("#mpGomma"); await p.keyboard.press("Control+z"); ok(await testo() === T, "anche Ctrl Z"); }
    await p.click("#mpGomma"); await p.fill("#mpTxt", "  nop"); await p.click("#mpSalvaTesto"); ok(await p.inputValue("#mpNome") !== "cinque", "salvando non propone il nome di prima"); await p.context().close();
  }
});

prova("codice macchina: toccando «+3» si vedono tutti i byte", async () => {
  for (const [larga, alta, tel] of [[1440, 900], [390, 760, 1], [390, 430, 1], [320, 568, 1], [740, 360, 1]]) {
    const p = await pagina({larga, alta, ...(tel ? {hasTouch: true, isMobile: true} : {})}); await apriMiei(p); if (!await p.isVisible("#mpTxt")) await p.click("#mpScrivi"); const vedi = () => p.isVisible("#mpResto"), piu = n => p.locator("#mpMac .piu").nth(n);
    await p.fill("#mpTxt", "  ld a,1\n  defb 0x4E,0x06,0x77,0x05,0x7E,0x00\n  defb \"CIAO!!\",0\n  rst 0x38"); await p.locator("#mpMac>div").nth(0).click(); ok(!await vedi(), `${larga} x ${alta}: una riga corta non apre niente`);
    const dentro = () => p.evaluate(() => { const r = mpResto.getBoundingClientRect(), i = imp.getBoundingClientRect(), o = mpResto.querySelector("ol"); return r.left >= i.left && r.right <= i.right && r.top >= i.top && r.bottom <= i.bottom + 1 && r.height >= 100 && o.scrollWidth <= o.clientWidth; }), voci = () => p.evaluate(() => [...mpResto.querySelectorAll("li")].map(l => [...l.childNodes].map(x => x.textContent.trim()).filter(Boolean).join(" ")).join("|"));
    await piu(0).click(); ok(await vedi() && await dentro() && await voci() === "4E 8002|06 8003|77 8004|05 8005|7E 8006|00 8007", await voci()); await p.click("#mpResto button");
    await piu(1).click(); ok(await vedi() && await dentro() && /^43 C 8008\|49 I 8009\|.*\|00 800E$/.test(await voci()), await voci()); await piu(1).click(); ok(!await vedi(), "toccando di nuovo si chiude");
    await piu(0).click(); await p.click("#mpResto button"); ok(!await vedi(), "la croce chiude"); await piu(0).click(); await p.keyboard.press("Escape"); ok(!await vedi() && await p.isVisible("#mpTxt"), "Esc chiude solo la finestrella"); await piu(0).click(); await p.locator("#mpNum").click({position: {x: 5, y: 10}}); ok(!await vedi(), "un tocco fuori chiude");
    await p.fill("#mpTxt", "  ld a,1\n".repeat(30) + "  defs 3000\n  rst 0x38"); await p.evaluate(() => { mpTxt.scrollTop = 1e6; }); await p.waitForTimeout(100); await piu(0).click(); ok(await vedi() && await dentro() && /e altri 2488 byte/.test(await voci()), "in fondo al foglio, tremila byte: resta dentro e lo dice"); await p.context().close();
  }
});

prova("i tuoi programmi stanno nelle impostazioni, e l'editor ha tutto il posto", async () => {
  for (const [larga, alta, tel] of [[1440, 900], [390, 760, 1], [320, 568, 1], [740, 360, 1]]) {
    const p = await pagina({larga, alta, ...(tel ? {hasTouch: true, isMobile: true} : {})}), vedi = q => p.isVisible(q), foglio = async () => (await p.locator("#mpTxt").boundingBox()).height;
    ok(!await vedi("#mpSalva") && await p.evaluate(() => impEmu.contains(cMiei) && !cMiei.open), `${larga} x ${alta}: nelle impostazioni, chiuso`);
    await apriMiei(p); await p.click("#mpScrivi"); const a = await foglio(); ok(a >= (tel && alta > 700 ? 280 : alta > 700 ? 400 : 120) && !await vedi("#vel") && !await vedi("#mpLista") && await p.textContent("#impTit") === "Scrivi in Assembly", `si vede solo l'editor, foglio alto ${Math.round(a)} px`);
    ok(await p.evaluate(() => { const i = imp.getBoundingClientRect(), t = document.querySelector(".imptesto"); return i.left >= 0 && i.right <= innerWidth && i.top >= 0 && i.bottom <= innerHeight + 1 && t.scrollWidth <= t.clientWidth; }), "sta nello schermo");
    if (tel && alta > 700) { await p.setViewportSize({width: larga, height: 430}); await p.waitForTimeout(200); ok(await p.evaluate(() => mpProva.getBoundingClientRect().bottom <= innerHeight && mpTxt.offsetHeight >= 180 && getComputedStyle(mpTutti).display !== "none"), "con la tastiera aperta foglio e «Traduci» si vedono insieme"); await p.setViewportSize({width: larga, height: alta}); await p.waitForTimeout(200); }
    await p.fill("#mpTxt", " ld a,7\n rst 0x38"); if (tel) { await p.click("#mpChiudi"); await p.click("#impChiudi"); await p.click("#impApri"); await p.click("#mpScrivi"); } else { await p.click("#impChiudi"); await p.click("#impApri"); } ok(await vedi("#mpTxt") && await p.inputValue("#mpTxt") === " ld a,7\n rst 0x38", "chiuse e riaperte: il foglio è ancora lì");
    await p.click("#mpSalvaTesto"); ok(await vedi("#mpNome") && !await vedi("#mpTxt"), "Salva il testo: resta solo il nome"); await p.click("#mpNo"); ok(await vedi("#mpTxt"), "Annulla torna al foglio");
    await p.click("#mpProva"); await p.click("#mpVai"); ok(!await vedi("#imp") && await vedi("#disp") && await celle(p, 0x8000, 2) === "3E 07", "Vai alla scheda");
    await p.click("#impApri"); await p.click("#mpChiudi"); ok(await vedi("#mpLista,#mpSalva") && await vedi("#vel") && await p.textContent("#impTit") === "Impostazioni dell'emulatore", "Chiudi l'editor: tornano le impostazioni");
    await p.click("#mpScrivi"); if (tel) await p.click("#mpChiudi"); await p.click("#impChiudi"); await p.click("#gVuoto [data-imp]"); ok(await vedi("#esSel") && !await vedi("#mpTxt"), "«Scegli un esempio» porta agli esempi"); await p.click("#impChiudi");
    await p.click("#tabFw"); await p.click("#impApri"); ok(await vedi("#fwTrad") && !await vedi("#mpTxt"), "dal Firmware si aprono le sue"); await p.context().close();
  }
});

prova("Scrivi in Assembly dal tasto in alto: da ogni tab, su computer e telefono", async () => {
  const c = await pagina(), col = await c.evaluate(() => { const a = document.querySelector("#asmApri"), rgb = t => t.match(/rgb\([^)]*\)/g) || []; return {titolo: [...new Set([...document.querySelectorAll(".larco path")].map(x => getComputedStyle(x).fill))], anello: [...new Set(rgb(getComputedStyle(a).backgroundImage.split("linear-gradient").pop()))], righe: [...a.querySelectorAll(".r1,.r2,.r3")].map(x => getComputedStyle(x).stroke)}; });
  ok(col.titolo.length === 4 && col.anello.join() === col.titolo.join() && col.righe.every(x => col.titolo.includes(x)), "l'anello ha gli stessi quattro colori del titolo, nello stesso ordine: " + col.anello.join(" ")); await c.context().close();
  for (const [larga, alta, tel] of [[1440, 900], [880, 700], [800, 900, 1], [600, 800, 1], [599, 800, 1], [470, 800, 1], [430, 800, 1], [390, 760, 1], [375, 730, 1], [352, 700, 1], [320, 568, 1], [740, 360, 1]]) for (const scala of tel ? [2, 3] : [1]) {
    const p = await pagina({larga, alta, deviceScaleFactor: scala, ...(tel ? {hasTouch: true, isMobile: true} : {})}), vedi = q => p.isVisible(q), tocca = q => tel ? p.tap(q) : p.click(q), aperto = q => p.getAttribute(q, "aria-expanded");
    const m = await p.evaluate(() => ["h1 .logo", "#asmApri", "#impApri", "#gdApri"].map(q => { const b = document.querySelector(q).getBoundingClientRect(); return [b.left, b.right, b.width]; }));
    ok(m.every((b, i) => b[0] >= 0 && b[1] <= larga && (!i || b[0] >= m[i - 1][1] + 4)) && m.slice(1).every(b => b[2] >= (alta < 500 ? 40 : 44)), `${larga} x ${alta}, ${scala}x: titolo e tre tasti in fila, senza toccarsi`); if (larga < 600) ok(m[1][0] - m[0][1] <= 48, `il titolo usa lo spazio libero: ne restano ${Math.round(m[1][0] - m[0][1])} px`);
    if (scala === 3) { await p.context().close(); continue; }
    await tocca("#tabFw"); await tocca("#asmApri"); ok(await vedi("#mpTxt") && await aperto("#asmApri") === "true" && await aperto("#impApri") === "false", "dal tab Firmware si apre subito il foglio"); ok(await p.evaluate(() => { const b = imp.getBoundingClientRect(); return b.left === 0 && b.top === 0 && b.width === innerWidth && b.height === innerHeight; }), "a tutta la finestra");
    await p.fill("#mpTxt", " ld a,9\n rst 0x38"); await tocca("#mpChiudi"); ok(!await vedi("#imp") && await vedi("#firmware") && await aperto("#asmApri") === "false", "la freccia torna dove eri");
    await tocca("#tabEmu"); await tocca("#asmApri"); ok(await p.inputValue("#mpTxt") === " ld a,9\n rst 0x38", "riaperto: il testo c'è ancora");
    if (!tel) { await p.keyboard.press("Escape"); ok(await vedi("#mpTxt") && (await p.locator("#imp").boundingBox()).width < larga - 100, "Esc lo rimpicciolisce"); await p.click("#impApri"); ok(await vedi("#vel") && !await vedi("#mpTxt") && await aperto("#impApri") === "true", "l'ingranaggio passa alle impostazioni"); await p.click("#asmApri"); ok(await vedi("#mpTxt"), "e il foglio torna all'editor"); await p.keyboard.press("Escape"); await p.click("#asmApri"); ok(!await vedi("#imp"), "premuto di nuovo, chiude"); await p.click("#asmApri"); }
    await tocca("#mpProva"); await tocca("#mpVai"); ok(!await vedi("#imp") && await celle(p, 0x8000, 2) === "3E 09", "tradotto e in memoria");
    await tocca("#impApri"); ok(await vedi("#vel") && !await vedi("#mpTxt"), "poi l'ingranaggio apre le impostazioni"); await p.evaluate(() => { cMiei.open = true; }); await tocca("#mpScrivi"); ok(tel || (await p.locator("#imp").boundingBox()).width < larga - 100, "dalle impostazioni si apre nel riquadro"); await tocca("#mpChiudi"); ok(await vedi("#vel"), "il tasto nelle impostazioni c'è ancora, e la freccia torna lì"); await p.context().close();
  }
});
prova("aiuti in Assembly: ogni suggerimento porta a una riga giusta", async () => {
  const p = await pagina(); await apriMiei(p); await p.click("#mpScrivi");
  const r = await p.evaluate(() => { const male = [], nomi = [["giro", "la riga 1"]]; let righe = 0, brutte = 0;
    const segui = (t, k) => { const S = suggerimenti(t, nomi); if (k > 4) { male.push("non finisce: " + t); return; }
      for (const x of S.L) { if (!x.che || /undefined|NaN/.test(x.che)) brutte++; let n = t.slice(0, S.da) + x.ins; if (n === t) { male.push("uguale: " + t); continue; }
        if (/0x(\),?a?)?$/.test(n)) n = n.replace(/0x(\),?a?)?$/, (m, c) => "0x" + (/^ (ld (hl|de|bc|sp|ix|iy),|jp|call)/.test(n) || /^ ld .*\(0x/.test(n)  ? "9000" : "12") + (c || ""));
        const T = Z80Asm.assembla("org 0x8000\ngiro:\n" + n); if (!T.errori.length) { righe++; if (/,$/.test(n)) male.push(n); } else if (n !== t && /[ ,]$|^ \w+$/.test(n)) segui(n.replace(/^( [a-z]+)$/, "$1 "), k + 1); else male.push(n + ": " + T.errori[0].msg); } };
    for (const c of COMANDI) { segui(" " + c + " ", 0); if (!cheFa(c)) male.push("senza frase: " + c); } for (const v of A_PAROLE) segui(" " + v.parole[0], 0); segui(" ", 0); for (const c of ["ld ", "ld a,", "add a,", "bit 3,", "inc "]) segui(` ${c}(`, 1);
    return {male: [...new Set(male)], righe, brutte}; });
  ok(!r.male.length && r.righe > 500 && !r.brutte, `${r.righe} righe scritte solo con i suggerimenti${r.male.length ? ", sbagliate: " + r.male.slice(0, 12).join(" | ") : ""}`); await p.context().close();
});
prova("aiuti in Assembly: parole italiane, Tab, spiegazione della riga ed errori mentre scrivi", async () => {
  for (const [larga, alta, tel] of [[1440, 900], [375, 730, 1], [375, 430, 1], [320, 568, 1], [740, 360, 1]]) {
    const p = await pagina({larga, alta, ...(tel ? {hasTouch: true, isMobile: true} : {})}), dice = () => p.textContent("#mpDice"), tocca = i => p.locator("#mpSug .sug").nth(i).click(), testo = () => p.inputValue("#mpTxt"); await apriMiei(p); await p.click("#mpScrivi"); console.log(`  ${larga} x ${alta}`); if (tel) { ok(await p.evaluate(() => document.activeElement !== mpTxt), "la tastiera si apre solo quando tocchi il foglio"); await p.focus("#mpTxt"); }
    ok(/Aggiungi 1/.test(await dice()), "si parte prima della fine del programma: " + await dice()); await p.keyboard.press("Enter"); ok(/Che cosa vuoi fare/.test(await dice()) && await p.locator(".sug").count() >= 40 && await p.locator("#mpSug h4").count() >= 8, "riga nuova: dice da dove cominciare");
    await p.keyboard.type("somma"); await tocca(0); ok(/\n  add a,\n  rst/.test(await testo()), "«somma» diventa add a,"); await tocca(0); ok(/due cifre/.test(await dice()), await dice()); await p.keyboard.type("05"); ok(/aggiungi il numero 05 al registro A/i.test(await dice()), await dice());
    await p.keyboard.press("Enter"); await p.keyboard.type("jr nz,su"); ok(/«su» non c'è ancora/.test(await dice()), await dice()); await p.keyboard.press("Enter"); ok(await p.locator("#mpNum .no").count() === 0, "un nome che manca non è ancora un errore");
    await p.keyboard.type("ld a,300"); ok(/300/.test(await dice()) && await p.evaluate(() => mpAiuto.classList.contains("male")), await dice()); await p.keyboard.press("Enter"); ok(await p.textContent("#mpNum .no") === "9" && /errore alla riga 9/.test(await dice()), "passando oltre la riga 9 diventa rossa");
    const m = await p.evaluate(() => { const q = x => document.querySelector(x).getBoundingClientRect(), s = document.querySelector("#impScrivi"); return {foglio: q(".mpfoglio").height, tasto: q("#mpProva").bottom <= innerHeight, sopra: q("#mpAiuto").bottom <= q("#mpProva").top + 1 || q("#mpProva").bottom <= q(".mpfoglio").top + 1, separati: q(".mpfoglio").bottom <= q("#mpAiuto").top || q(".mpfoglio").right <= q("#mpAiuto").left, largo: s.scrollWidth <= s.clientWidth, dito: Math.min(...[...document.querySelectorAll(".sug,#mpPronti")].map(x => x.getBoundingClientRect().height))}; });
    ok(m.foglio >= 110 && m.tasto && m.sopra && m.separati && m.largo && m.dito >= 44, "foglio, aiuti e «Traduci» si vedono insieme " + JSON.stringify(m)); await p.context().close();
  }
  const p = await pagina(); await apriMiei(p); await p.click("#mpScrivi"); await p.fill("#mpTxt", ""); await p.keyboard.type("aspetta un tasto"); await p.keyboard.press("Tab"); ok(await p.inputValue("#mpTxt") === "call 0x0046", "Tab sceglie il primo"); await p.keyboard.press("Control+z"); ok(await p.inputValue("#mpTxt") === "aspetta un tasto", "Ctrl Z lo toglie");
  await p.fill("#mpTxt", " ld (0x"); ok(/quattro cifre/.test(await p.textContent("#mpDice")), "ld (0x: quattro cifre"); await p.fill("#mpTxt", " ld "); await p.locator(".sug", {hasText: "(0x)"}).click(); await p.keyboard.type("9000"); ok(await p.textContent(".sug code") === "avanti", "tra parentesi: avanti"); await p.click(".sug"); await p.keyboard.press("Tab"); ok(await p.inputValue("#mpTxt") === " ld (0x9000),a", "e si continua: " + await p.inputValue("#mpTxt"));
  await p.fill("#mpTxt", ""); await p.click("#mpPronti"); await p.click(".pezzo summary >> text=Ripeti per sempre"); await p.click(".pezzo[open] .b"); await p.locator(".sug", {hasText: "metti un numero nel registro A"}).first().click(); ok(/sempre:\n  ld a,\n  jr sempre/.test(await p.inputValue("#mpTxt")), "un suggerimento prende il posto di QUI");
  await p.fill("#mpTxt", " nop\n rst 0x38\n inc a"); ok(/non arriva fin qui/.test(await p.textContent("#mpDice")), "dopo la fine: lo dice"); await p.fill("#mpTxt", " call dopo\n rst 0x38\ndopo:\n inc a"); ok(/Aggiungi 1/.test(await p.textContent("#mpDice")), "ma non se un nome permette di arrivarci");
  await p.keyboard.type(" ; un appunto ld "); ok(/riga dopo/.test(await p.textContent("#mpTitSug")), "dopo un appunto si suggerisce solo la riga dopo"); await p.fill("#mpTxt", " nop\n"); await p.keyboard.press("Tab"); ok(await p.evaluate(() => document.activeElement.id !== "mpTxt"), "su una riga vuota Tab esce dal foglio, come sempre");
  await p.fill("#mpTxt", " foo"); await p.click("#mpProva"); ok(!await p.isVisible("#mpAiuto") && await p.isVisible("#mpEsito"), "gli errori prendono il posto degli aiuti"); await p.focus("#mpTxt"); await p.keyboard.type("x"); ok(await p.isVisible("#mpAiuto") && !await p.isVisible("#mpEsito"), "e quando riscrivi tornano"); await p.context().close();
});
prova("Scrivi in Assembly sul telefono: annulla, elenco senza tastiera, niente scheda dietro", async () => {
  for (const [larga, alta] of [[375, 650], [320, 460], [740, 340]]) {
    const p = await pagina({larga, alta, hasTouch: true, isMobile: true}), testo = () => p.inputValue("#mpTxt"), attivo = () => p.evaluate(() => document.activeElement === mpTxt); await apriMiei(p);
    ok(await p.evaluate(() => { const i = imp.getBoundingClientRect(); return i.top === 0 && i.height === innerHeight && i.width === innerWidth && getComputedStyle(document.body).overflow === "hidden"; }), `${larga} x ${alta}: impostazioni a tutto schermo`); await p.click("#mpScrivi");
    ok(await p.evaluate(() => { const T = document.querySelector("#imp .gdtesta"); return [mpChiudi, mpIndietro, mpPronti, mpProva].every(b => { const r = b.getBoundingClientRect(); return T.contains(b) && r.left >= 0 && r.right <= innerWidth && r.height >= 44; }) && T.scrollWidth <= T.clientWidth; }), "i quattro tasti stanno nella barra in alto");
    ok(await p.isDisabled("#mpIndietro"), "niente da annullare"); const prima = await testo();
    await p.evaluate(() => { mpTxt.value = ""; mpTxt.dispatchEvent(new Event("input")); }); await p.locator(".sug", {hasText: "metti un numero nel registro A"}).first().click(); await p.locator(".sug", {hasText: "registro B"}).first().click(); ok(/^\s*ld a,b$/.test(await testo()) && !await attivo(), "due tocchi nell'elenco scrivono una riga, e la tastiera resta chiusa: " + await testo());
    await p.click("#mpIndietro"); ok(/^\s*ld a,$/.test(await testo()), "annulla toglie l'ultimo tocco"); await p.locator(".sug", {hasText: "da 00 a FF"}).first().click(); ok(await attivo(), "se servono le cifre di un numero la tastiera si apre"); await p.keyboard.type("42"); await p.click("#mpIndietro"); ok(/^\s*ld a,0x$/.test(await testo()), "le cifre scritte di fila si annullano insieme");
    for (let i = 0; i < 9 && !await p.isDisabled("#mpIndietro"); i++) await p.click("#mpIndietro"); ok(await testo() === prima, "e si torna fino all'inizio");
    await p.evaluate(() => { mpTxt.value = " nop\n".repeat(60); mpTxt.dispatchEvent(new Event("input")); }); await p.focus("#mpTxt"); await p.evaluate(() => { mpTxt.setSelectionRange(150, 150); }); await p.keyboard.press("ArrowRight"); await p.setViewportSize({width: larga, height: alta - 90}); await p.waitForTimeout(200);
    ok(await p.evaluate(() => { const r = document.querySelector("#mpCol .ora").getBoundingClientRect(), f = document.querySelector(".mpfoglio").getBoundingClientRect(); return r.top >= f.top - 1 && r.bottom <= f.bottom + 1; }), "quando si apre la tastiera la riga che scrivi resta in vista");
    await p.click("#mpPronti"); ok(await p.textContent("#impTit") === "Pezzi pronti" && !await attivo(), "Pezzi pronti: il titolo lo dice"); await p.click("#mpChiudi"); ok(await p.isVisible("#mpTxt") && await p.textContent("#impTit") === "Scrivi in Assembly", "la freccia torna al foglio"); await p.context().close();
  }
  const p = await pagina(); await apriMiei(p); await p.click("#mpScrivi"); ok(await p.evaluate(() => mpAiuto.contains(mpPronti) && impScrivi.contains(mpProva)) && await p.isVisible("#mpIndietro") && await p.isVisible("#mpProva .lungo"), "sul computer i tasti restano dov'erano");
  await p.setViewportSize({width: 700, height: 900}); await p.waitForTimeout(100); ok(await p.evaluate(() => document.querySelector("#imp .gdtesta").contains(mpProva)), "stringendo la finestra vanno in alto"); await p.setViewportSize({width: 1440, height: 900}); await p.waitForTimeout(100); ok(await p.evaluate(() => mpAiuto.contains(mpPronti)), "allargandola tornano"); await p.context().close();
});
prova("Scrivi in Assembly sul telefono: aperta e chiusa la tastiera, l'elenco dei comandi c'è sempre", async () => {
  const p = await pagina({larga: 375, alta: 650, hasTouch: true, isMobile: true}); await apriMiei(p); await p.click("#mpScrivi"); const n = () => p.locator("#mpSug .sug").count(), testo = () => p.inputValue("#mpTxt");
  await p.tap("#mpTxt", {position: {x: 200, y: 250}}); await p.setViewportSize({width: 375, height: 300}); await p.waitForTimeout(150); ok(await n() >= 40 && await p.isVisible("#mpSug .sug"), "tocco sotto il programma: i suggerimenti ci sono");
  await p.tap("#mpTutti"); await p.setViewportSize({width: 375, height: 650}); await p.waitForTimeout(150); ok(await n() >= 40 && await p.isVisible("#mpSug .sug"), "«Tutti» chiude la tastiera e l'elenco c'è: " + await p.textContent("#mpDice"));
  await p.locator(".sug", {hasText: "metti un numero nel registro B"}).first().click(); ok(/inc a .*\n  ld b,\n  rst 0x38/.test(await testo()), "il comando va prima della fine");
  // in ogni punto di questi programmi: elenco mai vuoto, e il comando scelto non rovina le altre righe
  const r = await p.evaluate(() => { const male = []; let punti = 0; mpTxt.blur();
    for (const t of ["", "\n", "; appunto\n  ld a,0x42 ; metti\n  inc a\n  rst 0x38 ; fine\n\n", " nop", " ld a,300\n rst 0x38", "  jr z,su\nsu:\n  pippo", "  rst 0x38\n  inc a\ndati: defb 1,2\n"]) for (let i = 0; i <= t.length; i++) {
      const metti = () => { mpTxt.value = t; mpTxt.setSelectionRange(i, i); mpTxt.dispatchEvent(new Event("input")); }; metti(); punti++; const B = document.querySelector("#mpSug .sug"); if (!B) { male.push(JSON.stringify(t) + " " + i + " vuoto"); continue; }
      const R = t.split("\n"), giusta = Z80Asm.assembla(t).errori.length === 0, lungo = document.querySelectorAll("#mpSug .sug").length >= 40; if (!lungo) continue; [...document.querySelectorAll("#mpSug .sug")].find(b => b.querySelector("code").textContent === "nop" || b.querySelector("code").textContent === "inc a" || b.querySelector("code").textContent === "ret").click();
      const e = Z80Asm.assembla(mpTxt.value).errori; if (giusta && e.length) male.push(JSON.stringify(mpTxt.value) + " " + i + " " + e[0].msg); if (R.some(x => x.trim() && !mpTxt.value.includes(x.trim())) ) male.push(JSON.stringify(mpTxt.value) + " " + i + " riga persa"); mpTxt.blur(); }
    return {male, punti}; });
  ok(!r.male.length, `${r.punti} posizioni del cursore${r.male.length ? ", sbagliate " + r.male.length + ": " + r.male.slice(0, 8).join(" | ") : ""}`); await p.context().close();
});
prova("aiuti in Assembly: riga dopo, e colori proprio sotto le lettere", async () => {
  const p = await pagina(); await apriMiei(p); await p.click("#mpScrivi"); const testo = () => p.inputValue("#mpTxt");
  await p.fill("#mpTxt", "  cp 5"); ok(/riga dopo/.test(await p.textContent("#mpTitSug")) && await p.textContent("#mpSug h4") === "Spesso viene dopo" && await p.textContent(".sug code") === "jr z,", "dopo cp propone per primo jr z"); await p.click(".sug"); ok(await testo() === "  cp 5\n  jr z,", "e va a capo da solo");
  await p.fill("#mpTxt", "  ld b,3"); await p.click(".sug"); ok(await testo() === "  ld b,3\ngiro:", "un nome comincia dal margine"); await p.fill("#mpTxt", "giro:\n  ld b,3"); await p.click(".sug"); ok(/\ngiro2:$/.test(await testo()), "e se c'è già ne prende un altro");
  await p.fill("#mpTxt", "  ld a,5"); await p.locator(".sug", {hasText: "ld (0x),a"}).first().click(); await p.keyboard.type("9000"); await p.click(".sug"); ok(await testo() === "  ld a,5\n  ld (0x9000),a", "ld (0x),a: il cursore va tra le parentesi, e «avanti» ne esce"); await p.fill("#mpTxt", "  rst 0x38"); ok(/^Prima della fine/.test(await p.textContent("#mpTitSug")), "sulla fine si propone che cosa mettere prima"); await p.locator(".sug", {hasText: "aggiungi 1"}).first().click(); ok(/^  inc a?\n  rst 0x38$/.test(await testo()), "e il comando va prima di rst 0x38: " + JSON.stringify(await testo())); await p.fill("#mpTxt", "  rst 0x38");
  for (const [larga, alta, tel] of [[1440, 900], [375, 730, 1]]) for (const largo of tel ? [false] : [false, true]) { const t = await pagina({larga, alta, ...(tel ? {hasTouch: true, isMobile: true} : {})}); await apriMiei(t); await t.click("#mpScrivi"); if (largo) await t.click("#impPieno");
    await t.fill("#mpTxt", "fine: ld a,'x' ; <b>&amp;\n\tdefb \"a;b\",0x1F,10h\n" + "  ld hl,0x1234 ; una riga molto lunga che esce dal foglio, per vedere se scorre insieme al testo e non resta indietro, nemmeno in fondo\n".repeat(60)); await t.evaluate(() => { mpTxt.scrollTop = 700; mpTxt.scrollLeft = 90; }); await t.waitForTimeout(100);
    const m = await t.evaluate(() => { const c = document.querySelector("#mpCol"), s = getComputedStyle(mpTxt), d = getComputedStyle(c), a = c.getBoundingClientRect(), b = mpTxt.getBoundingClientRect(); return {uguale: [...c.children].map(x => x.textContent).join("") === mpTxt.value + "\n", font: s.fontSize === d.fontSize && s.lineHeight === d.lineHeight && s.fontFamily === d.fontFamily && s.tabSize === d.tabSize, x: a.left - b.left + mpTxt.scrollLeft, y: a.top - b.top + mpTxt.scrollTop, largo: Math.abs(c.scrollWidth - mpTxt.scrollWidth), alto: Math.abs(c.offsetHeight - mpTxt.scrollHeight), riga: c.children[5].offsetHeight, margine: parseFloat(d.marginLeft)}; });
    ok(m.uguale && m.font && Math.abs(m.x - m.margine) < 1 && Math.abs(m.y) < 1 && m.largo <= 10 && m.alto <= 1, `${larga} px${largo ? ", tutta la finestra" : ""}: colori allineati ${JSON.stringify(m)}`); await t.context().close(); }
  const rifatte = await p.evaluate(() => { let x = 7; const caso = n => (x = x * 1103515245 + 12345 & 0x7fffffff) % n, R = [" ld a,5", "giro: nop", "", " ; x", " rst 0x38"]; for (let k = 0; k < 400; k++) { const L = mpTxt.value.split("\n"); L.splice(caso(L.length + 1), caso(4), ...Array.from({length: caso(4)}, () => R[caso(5)])); mpTxt.value = L.join("\n"); mpTxt.dispatchEvent(new Event("input")); if ([...mpCol.children].map(d => d.textContent).join("") !== mpTxt.value + "\n" || mpCol.querySelectorAll(".ora").length !== 1) return "diverso dopo " + k; } return ""; }); ok(!rifatte, "400 modifiche a caso: il testo colorato è sempre quello vero " + rifatte);
  await p.evaluate(() => { mpTxt.value = " nop\n".repeat(9000); mpTxt.dispatchEvent(new Event("input")); }); ok(await p.evaluate(() => mpTxt.classList.contains("nudo") && getComputedStyle(mpTxt).color !== "rgba(0, 0, 0, 0)"), "testo lunghissimo: senza colori, ma si legge"); await p.context().close();
});
prova("pezzi pronti: la frase che scorre", async () => {
  const p = await pagina(); await riparti(p); const segm = q => q.evaluate(() => [0, 1, 2, 3, 4, 5].map(i => schedaEmulata.max.segmenti(i)).join());
  const apri = async q => { await apriMiei(q); if (!await q.isVisible("#mpTxt")) await q.click("#mpScrivi"); await q.fill("#mpTxt", ""); await q.click("#mpPronti"); const d = q.locator(".pezzo", {hasText: "Fai scorrere una frase"}); if (!await d.evaluate(x => x.open)) await d.locator("summary").click(); return d; };
  // quello che passa sul display, senza ripetizioni, finché il programma è fermo o passa il tempo
  const guarda = (q, ms) => q.evaluate(ms => new Promise(si => { const V = [], t0 = performance.now(), t = setInterval(() => { const x = [0, 1, 2, 3, 4, 5].map(i => schedaEmulata.max.segmenti(i)).join(); if (V[V.length - 1] !== x) V.push(x); if (performance.now() - t0 > ms) { clearInterval(t); si(V); } }, 15); }), ms);
  const via = async q => { await q.click("#mpProva"); await q.click("#mpVai"); await q.evaluate(() => document.activeElement.blur()); await riparti(q); await tasto(q, "r", 1300); };
  let d = await apri(p); const f = d.locator('[data-k="f"]');
  for (const [t, x] of [["", /Scrivi una frase/], ["ciao 😀", /non sa disegnare «😀»/], ["2+2", /non sa disegnare «\+»/]]) { await f.fill(t); ok(await d.locator(".b").isDisabled() && x.test(await d.locator(".bada").textContent()), `«${t}»: lo dice`); }
  await f.fill("Perché l’ora è…"); ok(!await d.locator(".b").isDisabled(), "accenti, apostrofo e puntini del telefono vanno bene");
  const prima = await d.locator(".anteprima").innerHTML(); await p.waitForTimeout(700); ok(await d.locator(".anteprima svg").count() === 6 && prima !== await d.locator(".anteprima").innerHTML(), "l'anteprima scorre");
  // le finestre attese: cinque cifre spente, la frase, sei cifre spente
  const attese = (q, t) => q.evaluate(t => { const e = ESEMPI.find(x => x.id === "7_scritta"), T = parseInt(e.righe.find(r => r[2] === "tabella")[0], 16) - 0x8000, S = [0, 0, 0, 0, 0, ...[...t.toUpperCase()].map(c => e.bin[T + c.charCodeAt(0) - 32]), 0, 0, 0, 0, 0, 0]; return Array.from({length: t.length + 6}, (_, i) => S.slice(i, i + 6).join()); }, t);
  await f.fill("Ciao a te"); await d.locator('[data-k="n"]').selectOption("15"); await d.locator(".b").click(); await via(p);
  let A = await attese(p, "Ciao a te"), V = (await guarda(p, 6500)).filter(x => A.includes(x)).filter((x, k, L) => x !== L[k - 1]), i = V.indexOf(A[1]), giro = Array.from({length: A.length + 3}, (_, k) => A[(k + 1) % A.length]); ok(i >= 0 && V.slice(i, i + giro.length).join("|") === giro.join("|"), "passano tutte le lettere, in ordine, poi ricomincia");
  await tasto(p, "5"); await p.waitForTimeout(500); const pc = await p.evaluate(() => schedaEmulata.cpu.regs.pc); ok(pc < 0x8000, "un tasto la ferma e si torna al monitor"); const fermo = await segm(p); await p.waitForTimeout(500); ok(fermo === await segm(p), "il display è fermo");
  d = await apri(p); await d.locator('[data-k="f"]').fill("OK 1"); await d.locator('[data-k="n"]').selectOption("15"); await d.locator('[data-k="q"]').selectOption("no"); await d.locator(".b").click(); await p.evaluate(() => { mpTxt.value = mpTxt.value.replace("  rst 0x38", "  ld a,0x77\n  ld (0x9000),a\n  rst 0x38"); mpTxt.dispatchEvent(new Event("input")); }); await via(p);
  await p.waitForTimeout(400); ok(await celle(p, 0x9000, 1) !== "77", "una volta sola: mentre scorre il programma aspetta"); await p.waitForTimeout(2600); ok(await celle(p, 0x9000, 1) === "77", "poi va avanti da solo");
  d = await apri(p); await d.locator('[data-k="f"]').fill("W".repeat(50) + " " + "A1".repeat(24) + "!"); await d.locator(".b").click(); ok(await p.evaluate(() => !traduciMio(mpTxt.value).err.length), "cento caratteri: si traduce"); await p.context().close();
  for (const [larga, alta] of [[320, 568], [375, 730], [740, 360]]) { const t = await pagina({larga, alta, hasTouch: true, isMobile: true}); d = await apri(t); await d.locator('[data-k="f"]').fill("BUON ANNO DALLO Z80"); ok(await t.evaluate(() => { const e = document.querySelector("#mpElenco"), a = document.querySelector(".pezzo[open] .anteprima"); return e.scrollWidth <= e.clientWidth && a.offsetHeight < 60 && document.querySelector(".pezzo[open] .b").offsetHeight >= 44; }), `${larga} x ${alta}: ci sta`); await d.locator(".b").click(); ok(/; i disegni di «BUON»/.test(await t.inputValue("#mpTxt")), "inserita"); await t.context().close(); }
});
prova("pezzi pronti: la moneta", async () => {
  const p = await pagina(); await riparti(p); await apriMiei(p); await p.click("#mpScrivi"); await p.fill("#mpTxt", ""); await p.click("#mpPronti"); const d = p.locator(".pezzo", {hasText: "Lancia una moneta"}); await d.locator("summary").click(); await d.locator(".b").click();
  // ogni riga dei due pezzi nuovi ha il suo commento
  ok(await p.evaluate(() => ["Fai scorrere una frase", "Lancia una moneta"].every(t => ["si", "no"].every(q => conPezzo("", 1, TUTTI_PEZZI.find(P => P.t === t), {f: "CIAO, SONO  LO Z80", n: "25", q}).righe.every(r => /; .{8}/.test(r))))), "ogni riga è commentata");
  await p.evaluate(() => { const i = mpTxt.value.indexOf("ld a,r"); mpTxt.focus(); mpTxt.setSelectionRange(i, i); mpTxt.dispatchEvent(new Event("click")); }); ok(await p.textContent("#mpDice") === "Copia nel registro A il numero che c'è nel contatore R proprio adesso.", "l'appunto lungo si legge intero sotto il foglio: " + await p.textContent("#mpDice"));
  const buono = await p.inputValue("#mpTxt"); await p.evaluate(() => { mpTxt.value = mpTxt.value.replace("jr z,mostra", "jr z,mostro"); mpTxt.dispatchEvent(new Event("input")); const i = mpTxt.value.indexOf("jr z,mostro"); mpTxt.setSelectionRange(i, i); mpTxt.dispatchEvent(new Event("click")); }); ok(/«mostro» non c'è ancora/.test(await p.textContent("#mpDice")), "se manca un nome lo dice, anche con l'appunto lungo: " + await p.textContent("#mpDice")); await p.fill("#mpTxt", buono);
  await p.click("#mpProva"); await p.click("#mpVai"); await p.evaluate(() => document.activeElement.blur()); await riparti(p); await tasto(p, "r", 1300);
  const scritta = () => p.evaluate(() => { const v = [0, 1, 2, 3, 4, 5].map(i => schedaEmulata.max.segmenti(i)).join(); return ["LANCIO", "TESTA", "CROCE"].find(w => disegniDi(w).join() === v) || v; });
  const E = []; let male = ""; for (let k = 0; k < 40; k++) { if (await scritta() !== "LANCIO") male = "prima del lancio: " + await scritta(); for (const _ of [0, 1]) { await p.keyboard.down("5"); await p.waitForTimeout(60 + Math.random() * 60); await p.keyboard.up("5"); await p.waitForTimeout(150); if (!_) E.push(await scritta()); } }
  const T = E.filter(x => x === "TESTA").length, C = E.filter(x => x === "CROCE").length; ok(!male && T + C === 40 && T >= 6 && C >= 6, `40 lanci: ${T} testa, ${C} croce ${male}`);
  await tasto(p, "5"); await tasto(p, "0"); await p.waitForTimeout(300); ok(await p.evaluate(() => schedaEmulata.cpu.regs.pc < 0x8000 && schedaEmulata.peek(0xFF56) === 1), "con 0 si torna al monitor"); await p.context().close();
});
prova("pezzi pronti: ognuno si inserisce, si traduce e fa quello che dice", async () => {
  const p = await pagina(); await riparti(p); await apriMiei(p); await p.click("#mpScrivi");
  const r = await p.evaluate(() => { const male = []; let n = 0; for (const [i, P] of TUTTI_PEZZI.entries()) for (const base of ["", " nop\n rst 0x38\n", "giro: nop\nparola: nop\nfine: rst 0x38\ndati: defb 1", " nop"]) for (let k = 1; k <= base.split("\n").length; k++) {
      const v = valoriPezzo(P, document.querySelector(`.pezzo[data-p="${i}"]`)); let x = conPezzo(base, k, P, v), y = conPezzo(x.testo, x.cursore, P, v); for (const t of [x.testo, y.testo]) { const T = traduciMio(t); n++; if (T.err.length && !(T.err[0].riga === 0)) male.push(P.t + ": " + T.err[0].msg); } const R = x.testo.split("\n"), f = R.findIndex(q => FINE_MIA.test(codiceDi(q))); if (P.t !== "Chiudi il programma" && base.includes("rst") && k >= base.split("\n").findIndex(q => /rst/.test(q)) + 1 && x.prima > f) male.push("dopo la fine: " + P.t); }
    return {male: [...new Set(male)], n}; }); ok(!r.male.length, `${r.n} inserimenti, uno anche dentro l'altro ${r.male.slice(0, 5).join(" | ")}`);
  const metti = async (t, v = {}) => { await p.click("#mpPronti"); const d = p.locator(".pezzo").filter({has: p.locator("summary", {hasText: new RegExp("^" + t.replace(/[?.]/g, "\\$&") + "$")})}); if (!await d.evaluate(x => x.open)) await d.locator("summary").click(); for (const k in v) { const c = d.locator(`[data-k="${k}"]`); if (await c.evaluate(x => x.tagName) === "SELECT") await c.selectOption(v[k]); else await c.fill(v[k]); } await d.locator(".b").click(); };
  const via = async () => { await p.click("#mpProva"); await p.click("#mpVai"); await p.evaluate(() => document.activeElement.blur()); await riparti(p); await tasto(p, "r", 1300); }, nuovo = async () => { await apriMiei(p); await p.fill("#mpTxt", ""); };
  await p.fill("#mpTxt", ""); await metti("Scrivi una parola", {w: "però"}); await p.waitForTimeout(100); ok(/parola: defb 0x67,0x4F,0x05,0x7E,0x00,0x00 ; pero/.test(await p.inputValue("#mpTxt")), "parola con l'accento: " + (await p.inputValue("#mpTxt")).split("\n").slice(-2)[0]); await via(); await p.waitForTimeout(500); ok(await p.evaluate(() => [0, 1, 2, 3, 4, 5].map(i => schedaEmulata.max.segmenti(i)).join()) === "103,79,5,126,0,0", "sul display c'è PERO"); await tasto(p, "5"); await p.waitForTimeout(300);
  await nuovo(); await metti("Scrivi in una cella"); await p.fill("#mpTxt", " ld a,0\n"); await metti("Ripeti tante volte", {n: "3"}); await metti("Ripeti tante volte", {n: "4"}); await p.keyboard.type("inc a"); ok(!/QUI/.test(await p.inputValue("#mpTxt")) && /pop bc[^]*pop bc/.test(await p.inputValue("#mpTxt")) && /giro2:/.test(await p.inputValue("#mpTxt")), "uno dentro l'altro, con nomi diversi");
  await p.evaluate(() => mpTxt.setSelectionRange(1e6, 1e6)); await metti("Scrivi in una cella"); await metti("Chiudi il programma"); await via(); await p.waitForTimeout(500); ok(await celle(p, 0x9000, 1) === "0C", "3 volte 4 giri fanno 12: " + await celle(p, 0x9000, 1));
  for (const [c, a] of [["z", [0, 1, 0]], ["nz", [1, 0, 1]], ["c", [1, 0, 0]], ["nc", [0, 1, 1]]]) for (const [i, v] of [4, 5, 6].entries()) { const n = await p.evaluate(([c, v]) => { const P = TUTTI_PEZZI.find(x => /solo se/.test(x.t)), x = conPezzo(` ld a,${v}\n`, 2, P, {c, n: 5}); const T = traduciMio(x.testo.replace(/ {2}; QUI.*/, "  ld b,1") + "  rst 0x38"); if (T.err.length) return "err"; mettiInMemoria(T.P, "x", T); const r = schedaEmulata.cpu.regs; r.pc = 0x8000; r.b = 0; r.sp = 0xFE00; for (let k = 0; k < 9 && schedaEmulata.peek(r.pc) !== 0xFF; k++) schedaEmulata.cpu.runInstruction ? schedaEmulata.cpu.runInstruction() : schedaEmulata.cpu.step(); return r.b; }, [c, v]); if (n !== a[i]) ok(false, `se ${c}, registro A = ${v}: ${n}`); } ok(true, "le quattro domande, con un numero minore, uguale e maggiore");
  await nuovo(); await p.click("#mpPronti"); await p.click(".pezzo summary >> text=Leggi una cella"); const c = p.locator('.pezzo[open] [data-k="x"]'); await c.fill("7000"); ok(await p.isDisabled(".pezzo[open] .b") && /da 8000 a FDFF/.test(await p.textContent(".pezzo[open] .bada")), "cella che non è tua: lo dice"); await p.keyboard.press("Escape"); ok(await p.isVisible("#mpTxt") && !await p.isVisible("#mpPezzi"), "Esc torna al foglio"); await p.click("#mpPronti"); await p.click("#mpChiudi"); ok(await p.isVisible("#mpTxt"), "anche la freccia"); await p.context().close();
  for (const [larga, alta] of [[375, 730], [320, 568], [375, 430], [740, 360]]) { const t = await pagina({larga, alta, hasTouch: true, isMobile: true}); await apriMiei(t); await t.click("#mpScrivi"); await t.click("#mpPronti"); for (const i of [0, 1, 9]) { await t.locator(".pezzo summary").nth(i).click(); await t.locator(".pezzo[open] .b").scrollIntoViewIfNeeded(); }
    ok(await t.evaluate(() => { const e = document.querySelector("#mpElenco"), i = document.querySelector("#imp").getBoundingClientRect(); return e.scrollWidth <= e.clientWidth && e.getBoundingClientRect().bottom <= i.bottom && document.querySelector(".pezzo[open] .b").offsetHeight >= 44; }), `${larga} x ${alta}: l'elenco sta nello schermo e scorre`); await t.click(".pezzo[open] .b"); ok(await t.isVisible("#mpTxt") && /QUI/.test(await t.inputValue("#mpTxt")), "inserito, di nuovo sul foglio"); await t.context().close(); }
});

prova("da numeri ad Assembly e ritorno: gli stessi byte per ogni comando", async () => {
  const p = await pagina(); const r = await p.evaluate(() => { const male = []; let n = 0;
    for (const c of Object.values(Z80Asm.TAB)) { const b = c.flatMap(x => x === "nn" ? [0x34, 0x92] : x === "n" ? [0x5A] : x === "d" ? [0x85] : x === "e" ? [0xF0] : [x]), h = [...b, 0xFF].map(v => v.toString(16).toUpperCase().padStart(2, "0")).join("");
      const T = traduciMio(testoDa([[0x8000, h], [0x9000, "0076FFCB"]])); n++; if (T.err.length || JSON.stringify(T.P) !== JSON.stringify([[0x8000, h], [0x9000, "0076FFCB"]])) male.push(h); const R = righeMie(T); if (/undefined|NaN/.test(JSON.stringify(R))) male.push("righe " + h); }
    const caso = []; for (let k = 0; k < 40; k++) { const h = Array.from({length: 60}, () => Math.floor(Math.random() * 256).toString(16).toUpperCase().padStart(2, "0")).join(""), T = traduciMio(testoDa([[0x8000, h]])); if (T.err.length || T.P[0][1] !== h) caso.push(h); }
    return {n, male, caso}; });
  ok(!r.male.length, `${r.n} comandi${r.male.length ? ", sbagliati: " + r.male.slice(0, 8) : ""}`); ok(!r.caso.length, "40 pezzi di memoria a caso" + (r.caso[0] || "")); await p.context().close();
});

prova("editor Assembly: nei tasti solo il simbolo, tranne «Traduci e metti in memoria»", async () => {
  for (const [larga, alta] of [[1440, 900], [700, 900], [390, 760], [320, 568]]) {
    const tel = larga < 861, p = await pagina({larga, alta}); await p.click("#asmApri"); await p.waitForTimeout(300);
    // si contano le lettere che si vedono davvero: quelle per i lettori di schermo stanno in un punto di 1 px
    const guarda = q => p.evaluate(q => q.map(i => { const b = document.getElementById(i), r = b.getBoundingClientRect(), s = b.querySelector("svg").getBoundingClientRect(), w = document.createTreeWalker(b, NodeFilter.SHOW_TEXT); let t = ""; while (w.nextNode()) if (w.currentNode.parentElement.getBoundingClientRect().width > 2) t += w.currentNode.data;
      return {i, t: t.trim(), nome: b.getAttribute("aria-label") || b.textContent.trim(), aiuto: b.title, centro: Math.abs(s.left + s.right - r.left - r.right) < 3 && Math.abs(s.top + s.bottom - r.top - r.bottom) < 3, dito: r.width >= 44 && r.height >= 44 && r.left >= 0 && r.right <= innerWidth}; }), q);
    const bene = L => L.filter(x => x.t || !x.nome || !x.aiuto || !x.centro || !x.dito).map(x => JSON.stringify(x)).join();
    const a = bene(await guarda(["mpApri", "mpSalvaTesto", "mpMacchina", "mpGomma", "mpPronti"])); ok(!a, `${larga} px: solo simboli, al centro, con il nome per chi non li vede ${a}`);
    ok((await guarda(["mpProva"]))[0].t === (tel ? "" : "Traduci e metti in memoria"), tel ? "Traduci resta l'icona rosa" : "Traduci tiene la scritta");
    await p.click("#mpPronti"); ok(await p.getAttribute("#mpChiudi", "title") === "Torna al foglio", "dai pezzi pronti la freccia in alto si chiama «Torna al foglio»");
    await p.click("#mpChiudi"); ok(await p.isVisible("#mpTxt") && await p.getAttribute("#mpChiudi", "title") === "Chiudi l'editor", "riporta al foglio e poi torna a chiudere l'editor");
    if (tel) { await p.setViewportSize({width: larga, height: 430}); await p.focus("#mpTxt"); await p.waitForTimeout(300); if (await p.isVisible("#mpTutti")) { const b = bene(await guarda(["mpTutti"])); ok(!b, "con la tastiera aperta anche i suggerimenti " + b); } }
    await p.context().close();
  }
});

prova("debug: «Copia» e «Pulisci» hanno solo il simbolo, e si vede se la copia è riuscita", async () => {
  for (const larga of [1440, 390, 320]) for (const riesce of [true, false]) {
    const p = await pagina({larga}); await p.click("#tabDebug"); await p.evaluate(si => { Object.defineProperty(navigator, "clipboard", {configurable: true, value: {writeText: async t => { if (!si) throw 0; window.copiato = t; }}}); document.execCommand = () => false; document.querySelector("#dbTerm").innerHTML = "<div>ciao</div>"; }, riesce);
    const g = () => p.evaluate(() => ["dbCopia", "dbPulisci"].map(i => { const b = document.getElementById(i), r = b.getBoundingClientRect(); return {nome: b.textContent, titolo: b.title, scritta: b.querySelector("span").getBoundingClientRect().width > 2, segni: [...b.querySelectorAll("path,use")].filter(x => x.getBoundingClientRect().width > 0).map(x => x.getAttribute("class") || "simbolo").join(), dito: r.width >= 44 && r.height >= 44 && r.right <= innerWidth}; }));
    const a = await g(); ok(a.every(x => !x.scritta && x.dito && x.segni === "simbolo" && x.nome === x.titolo), `${larga} px: solo il simbolo ` + a.map(x => x.nome));
    await p.click("#dbCopia"); await p.waitForTimeout(150); const b = (await g())[0]; ok(b.segni === (riesce ? "fatto" : "male") && b.nome === (riesce ? "Copiato" : "Copia non permessa") && (!riesce || await p.evaluate(() => window.copiato.includes("ciao"))), "dopo il clic: " + b.nome);
    await p.waitForTimeout(1600); ok((await g())[0].segni === "simbolo", "poi torna il simbolo"); await p.click("#dbPulisci"); ok(await p.textContent("#dbTerm") === "", "Pulisci svuota"); await p.context().close();
  }
});

prova("editor a tutta la finestra: la frase accanto ai tasti, i suggerimenti in una colonna, il resto al foglio", async () => {
  await Promise.all([[1920, 950], [1472, 711], [1101, 700], [900, 700]].map(async ([larga, alta]) => {
    const p = await pagina({larga, alta}); await p.click("#asmApri"); await p.fill("#mpTxt", "su:\n  ld hl,dati\n  jr su\ndati: defb 1"); await p.locator("#mpMac>div").nth(1).click(); await p.waitForTimeout(200);
    const g = () => p.evaluate(() => { const q = x => document.querySelector(x).getBoundingClientRect(), d = q("#mpDice"), t = q("#mpPronti"), f = q(".mpfoglio"), S = document.querySelector("#mpSug"), sin = new Set([...S.querySelectorAll(".sug")].map(x => Math.round(x.getBoundingClientRect().left)));
      return {accanto: d.top === t.top && d.bottom === t.bottom && d.left > t.right && d.right <= innerWidth && Math.abs(t.top - q("#mpApri").top) < 1, tutta: mpDice.scrollHeight <= mpDice.clientHeight, colonne: sin.size, scorre: S.scrollHeight > S.clientHeight && S.scrollWidth <= S.clientWidth, foglio: Math.round(f.width), parte: f.width / innerWidth, sotto: f.top > d.bottom && q("#mpProva").top > f.bottom && q("#mpProva").bottom <= innerHeight}; });
    const a = await g(); ok(a.accanto && a.tutta && /scambiate/.test(await p.textContent("#mpDice")), `${larga} px: la frase è accanto ai tasti e si legge tutta`); ok(a.colonne === 1 && a.scorre, "una colonna sola, che scorre"); ok(a.parte > .64 && a.sotto, `il foglio è largo ${a.foglio} px`);
    await p.click("#mpProva"); await p.waitForTimeout(150); const b = await g(); ok(b.foglio === a.foglio && b.accanto && await p.evaluate(() => mpEsito.getBoundingClientRect().left >= document.querySelector(".mpfoglio").getBoundingClientRect().right && mpEsito.getBoundingClientRect().right <= innerWidth), "la risposta prende il posto dei suggerimenti e il foglio non si muove");
    await p.click("#mpPronti"); ok(await p.isVisible("#mpElenco") && !await p.isVisible("#mpTxt"), "i pezzi pronti si aprono"); await p.click("#mpChiudi"); await p.click("#mpSalvaTesto"); ok(await p.isVisible("#mpNome") && !await p.isVisible("#mpTxt"), "e si può salvare"); await p.context().close();
  }));
});

// La guida (tasto col punto interrogativo) deve restare al passo con la pagina: se questa prova fallisce dopo una modifica
// all'emulatore, va aggiornato il testo nel <dialog id="gd"> di index.html
prova("carica .bin o .asm: un programma di un byte solo, frase al singolare", async () => {
  const p = await pagina({larga: 1440}); await p.click("#tabFw"); await p.click("#fwtModifica");
  for (const [nome, dati] of [["uno.bin", Buffer.from([0x76])], ["uno.asm", Buffer.from(" org 0\n halt\n")]]) {
    await p.setInputFiles("#fwFile", {name: nome, mimeType: "application/octet-stream", buffer: dati}); await p.waitForTimeout(700);
    const t = await p.textContent("#fwEsito"); ok(/È 1 byte, nella cella 0000/.test(t) && !/Sono 1 byte/.test(t), nome + ": " + t.slice(0, 110)); }
});
prova("guida: ogni tab e ogni tasto sono spiegati, con il nome giusto", async () => {
  const p = await pagina();
  await p.click("#tabCirc"); await p.waitForSelector("#ciSchede button"); await p.click("#tabFw"); await p.click("#fwPausa"); await p.waitForTimeout(200);
  const r = await p.evaluate(() => {
    const pul = t => t.replace(/\s+/g, " ").trim(), gd = document.querySelector("#gd"), piatto = e => { const c = e.cloneNode(true); c.querySelectorAll("small,.pillola,.lnum,[aria-hidden]").forEach(x => x.remove()); return pul(c.textContent); };
    const nomi = new Set([...document.querySelectorAll("button,summary,label,option,h2,h3,#imp b,#cella dt")].filter(e => !gd.contains(e)).map(e => piatto(e).replace(/^\d+\. /, "")));
    nomi.add(document.querySelector("#mpIndietro").getAttribute("aria-label")); nomi.add(document.querySelector("#mpGomma").getAttribute("aria-label")); nomi.add(document.querySelector("#mpTutti").getAttribute("aria-label"));      // i tasti dell'editor sul telefono
    document.querySelectorAll("#mpElenco label").forEach(l => nomi.add(pul(l.firstChild.textContent)));      // nei pezzi pronti dentro l'etichetta c'è anche il menu, con le sue voci
    nomi.add("Studia questo pezzo nella scheda Firmware"); nomi.add("Mostra tasti"); nomi.add("Fine"); nomi.add("Vai alla scheda");      // compare toccando un riquadro della mappa: controllato sotto
    nomi.add("Come si assembla").add("Vedi il comando nella tabella").add("Come funziona, dall'inizio alla fine");      // compare sotto ogni riga scritta a mano: controllato nella sua prova
    nomi.add("Carica").add("Modifica").add("Scarica").add("Cancella");      // accanto a ogni programma salvato: controllati nella loro prova
    const detti = new Set([...gd.querySelectorAll("section b")].map(e => pul(e.textContent)));
    // tasti che la guida non nomina apposta: copie di altri tasti, o che compaiono solo nel momento in cui servono
    const NO = new Set(["Riprendi", "Passo", "CALL", "Riprendi l'immagine", "Comando dopo ▶", "Torna alla guida", "◀ Torna al firmware", "⌨ Vai alla tastiera", "◀ Indietro", "Fai girare l'emulatore", "Vai al passo", "Apri il Debug"]);
    const pagina = [...document.querySelectorAll("button[id],button[data-v]")].filter(e => !gd.contains(e) && !e.closest("#keys,#ciSchede,.dbguida") && /[a-z]{3}/i.test(piatto(e)) && e.id !== "kReset" && !["ledScheda", "gMob"].includes(e.id)).map(piatto);
    return {inventati: [...detti].filter(x => !nomi.has(x)), taciuti: [...new Set(pagina)].filter(x => !detti.has(x) && !NO.has(x)),
      tab: [...document.querySelectorAll(".tabs button")].filter(b => !gd.querySelector(`section[data-tab="${b.id}"]`)).map(b => b.textContent),
      porte: [...gd.querySelectorAll("[data-va]")].filter(b => b.dataset.va.split(" ").slice(1).some(i => !document.getElementById(i))).map(b => b.dataset.va)};
  });
  ok(!r.inventati.length, `i nomi in grassetto esistono nella pagina${r.inventati.length ? ", tranne: " + r.inventati.join(" | ") : ""}`);
  ok(!r.taciuti.length, `ogni tasto della pagina è nella guida${r.taciuti.length ? ", tranne: " + r.taciuti.join(" | ") : ""}`);
  ok(!r.tab.length, `ogni tab ha il suo capitolo${r.tab.length ? ", tranne: " + r.tab : ""}`);
  ok(!r.porte.length, `ogni «Fammi vedere» porta a un riquadro che c'è${r.porte.length ? ", tranne: " + r.porte : ""}`);
  await p.click("#tabStati"); await p.locator("#statiSvg [data-s]").last().click();
  ok(await p.getByText("Studia questo pezzo nella scheda Firmware").first().count() > 0, "tasto verso il Firmware nella mappa");
});

prova("«Fine» chiude l'esempio", async () => {
  // [larghezza, esempio, scritto a mano, quando si preme Fine]
  await Promise.all([[1440, 0, 0, "seguito"], [390, 0, 0, "subito"], [1440, 5, 0, "corre"], [1440, 0, 0, "corre"], [390, 6, 1, "subito"], [1440, 1, 0, "grande"]].map(async ([larga, es, mano, come]) => {
    const p = await pagina({larga, alta: larga < 500 ? 760 : 900}), q = `${larga} px, esempio ${es + 1}, ${come}`; await p.selectOption("#esSel", String(es)); await p.click(mano ? "#esMano" : "#esCarica");
    await p.waitForFunction(() => schedaEmulata.peek(0xFF56) === 1, null, {timeout: 15000});
    const chiave = async (t, ms = 110) => { await p.keyboard.down(t); await p.waitForTimeout(ms); await p.keyboard.up(t); await p.waitForTimeout(280); };
    if (come === "seguito" || come === "corre") { await p.evaluate(() => { const d = document.querySelector("#didOn"); if (d.checked) d.click(); }); await chiave("r", 1300); }
    if (come === "seguito") { await p.waitForFunction(() => schedaEmulata.peek(0xFF56) === 3, null, {timeout: 15000}); await p.waitForTimeout(300); await chiave("1"); await p.waitForFunction(() => schedaEmulata.peek(0xFF56) === 1); }
    if (come === "grande") await p.click("#asmPieno");
    await p.evaluate(() => { while (guidaEmulata.n < guidaEmulata.passi.length - 1) document.querySelector("#gAv").click(); });
    ok(await p.textContent("#gAv") === "Fine", q + ": all'ultimo passo il tasto si chiama «Fine»");
    await p.evaluate(() => document.querySelector("#gAv").dispatchEvent(new MouseEvent("click", {bubbles: true, detail: 2}))); ok(await p.evaluate(() => !!guidaEmulata.es), q + ": il secondo clic di un doppio clic non chiude");
    const bin = await p.evaluate(() => guidaEmulata.es.bin); await p.click("#gAv"); await p.waitForTimeout(600);
    const r = await p.evaluate(() => ({es: guidaEmulata.es, chiuso: !document.querySelector("#tAsm").open, passo: document.querySelector("#gPasso").hidden, vuoto: document.querySelector("#gVuoto").offsetHeight > 0, titolo: document.querySelector("#gTitolo").textContent, did: document.querySelector("#didOn").checked || !document.querySelector("#didTend").hidden, asm: document.querySelector("#tAsm").classList.contains("pronto") || !document.querySelector("#asmPieno").hidden, grande: document.body.classList.contains("asmgrande"), mob: document.querySelector("#gMob").hidden}));
    ok(!r.es && r.chiuso && r.passo && r.vuoto && r.titolo === "Guida passo passo" && !r.did && !r.asm && !r.grande && r.mob, `${q}: chiuso tutto ${JSON.stringify(r)}`);
    ok(await p.evaluate(b => b.some((v, i) => schedaEmulata.peek(0x8000 + i) !== v), bin), q + ": anche la memoria riparte da capo");
    ok(await p.evaluate(() => macchinaStati.stato) === "scritta" && await p.evaluate(() => scrollY < 5 || innerWidth < 500), q + ": la scheda si riaccende con la sua scritta");
    await p.waitForFunction(() => schedaEmulata.peek(0xFF56) === 1, null, {timeout: 15000}); for (const c of "z9000") await chiave(c); ok(/^9000/.test(await p.evaluate(() => schedaEmulata.testoDisplay())), q + ": il monitor risponde ai tasti");
    await p.click("#gVuoto button"); await p.click("#esCarica"); ok(await p.evaluate(() => guidaEmulata.n === 0 && !!guidaEmulata.es) && await p.isVisible("#gFai"), q + ": se ne può caricare un altro"); await p.context().close();
  }));
});

prova("Ricomincia, spiegazione completa e «Apri tutte» seguono l'esempio giusto", async () => {
  const p = await pagina(), titolo = () => p.evaluate(() => guidaEmulata.es && guidaEmulata.es.titolo), testo = () => p.locator("#esLst").innerText();
  const apri = () => p.evaluate(() => { document.querySelector("#tEs").open = true; }); await apri();
  await p.click("#esCarica"); const primo = await titolo(), righe = await testo();
  await apri(); await p.selectOption("#esSel", {index: 3}); ok(await testo() === righe, "scelgo un altro esempio nella lista: la spiegazione resta quella dell'esempio caricato"); await p.click("#impChiudi");
  await p.click("#gRic"); ok(await titolo() === primo, `«Ricomincia» riparte da «${primo}»`);
  await p.evaluate(() => { for (let d = document.querySelector("#esLst"); d; d = d.parentElement) if (d.tagName === "DETAILS") d.open = true; });
  await p.evaluate(() => { for (const d of document.querySelectorAll("#esLst details")) d.open = true; }); await p.waitForTimeout(80);
  ok(/^Chiudi/.test(await p.textContent("#esTutte")), "righe aperte una per una: il tasto dice «Chiudi tutte»");
  await p.evaluate(() => { document.querySelector("#esLst details").open = false; }); await p.waitForTimeout(80);
  ok(/^Apri/.test(await p.textContent("#esTutte")), "una riga chiusa a mano: il tasto dice «Apri tutte»");
});

prova("velocità lentissime e pausa: l'esempio parte e «Prossima fase» risponde", async () => {
  const p = await pagina(); await p.evaluate(() => { document.querySelector("#tEs").open = true; });
  await p.click("#impApri"); await p.selectOption("#vel", "i1"); ok(await p.isVisible("#velNota"), "a un'istruzione al secondo una scritta avvisa che i tasti quasi non rispondono");
  await p.click("#impChiudi"); await p.click("#esCarica"); ok(await p.inputValue("#vel") === "1" && await p.evaluate(() => document.querySelector("#velNota").hidden), "caricando un esempio la velocità torna quella vera");
  await p.waitForTimeout(400); await p.keyboard.down("r"); await p.waitForTimeout(1500); await p.keyboard.up("r"); await p.waitForTimeout(700);
  const passo = () => p.textContent("#faseTesto"); await p.click("#didPasso2"); await p.waitForTimeout(150);
  const prima = await passo(); await p.evaluate(() => document.querySelector("#pausa").click()); await p.click("#didPasso2"); await p.waitForTimeout(200);
  ok(prima && await passo() !== prima, "in pausa «Prossima fase» riparte e va avanti");
});

prova("pagina ferma: niente ridisegni inutili, e il testo selezionato resta", async () => {
  const p = await pagina(); await p.waitForTimeout(300); await p.evaluate(() => document.querySelector("#pausa").click()); await p.waitForTimeout(200);
  const n = await p.evaluate(async () => { let n = 0; const o = new MutationObserver(l => { n += l.length; }); o.observe(document.body, {subtree: true, childList: true, characterData: true}); await new Promise(s => setTimeout(s, 1000)); o.disconnect(); return n; });
  ok(n < 10, `in pausa la pagina non si riscrive (${n} cambi in un secondo)`);
  for (const id of ["mem", "regs", "pc", "max"]) {
    const l = await p.evaluate(async id => { getSelection().selectAllChildren(document.getElementById(id)); const a = getSelection().toString().length; await new Promise(s => setTimeout(s, 300)); return [a, getSelection().toString().length]; }, id);
    ok(l[0] > 0 && l[0] === l[1], `#${id}: la selezione resta (${l.join(", ")})`);
  }
});

prova("spiegazioni: nessuna frase ripetuta mentre si scrive un esempio", async () => {
  const p = await pagina();
  for (let i = 0; i < 7; i++) {
    await p.selectOption("#esSel", {index: i}); await p.click("#esMano");
    const r = await p.evaluate(() => { const v = new Map(); for (const s of guidaEmulata.passi) for (const f of (s.perche + "\n" + s.dentro).split(/(?<=[.?!])\s+|\n/)) if (f.length > 70) v.set(f, (v.get(f) || 0) + 1); return [...v].filter(([, n]) => n > 2).map(([f, n]) => `${n} volte: ${f}`); });
    ok(!r.length, `esempio ${i + 1}${r.length ? ": " + r.join(" | ") : ": nessuna frase lunga detta più di due volte"}`);
  }
});

prova("«Come si usa» e «Come si collega» aprono la guida al punto giusto", async () => {
  const p = await pagina(); const cap = () => p.evaluate(() => [document.querySelector("#gd").open, document.querySelector("#gdCap [aria-current]").textContent].join());
  await p.click("#tabFw"); await p.click("#fwtModifica"); await p.click("#fwCome"); ok(await cap() === "true,Tab Firmware", "dal Firmware");
  ok(await p.evaluate(() => { const t = document.querySelector(".gdtesto").getBoundingClientRect(), h = [...document.querySelectorAll("#gd h4")].find(x => x.textContent === "Modifica il codice").getBoundingClientRect(); return h.top >= t.top - 2 && h.bottom <= t.bottom; }), "si vede subito «Modifica il codice»");
  await p.keyboard.press("Escape"); await p.click("#tabDebug"); await p.evaluate(() => { for (const d of document.querySelectorAll("#dbGuida,#dbGuida .lez")) d.open = true; });
  await p.click('[data-guida="Scheda vera"]'); ok(await cap() === "true,Scheda vera", "dal Debug");
});

prova("guida: si apre, si sfoglia, si chiude e non preme i tasti della scheda", async () => {
  for (const [larga, alta] of [[1440, 900], [360, 740]]) {
    const p = await pagina({larga, alta}); console.log(`  finestra ${larga} x ${alta}`);
    const h = await p.evaluate(() => { const r = document.createRange(); r.selectNodeContents(document.querySelector("h1")); return r.getBoundingClientRect().right <= document.querySelector("#gdApri").getBoundingClientRect().left; });
    ok(h, "il tasto non copre il titolo");
    await p.click("#gdApri"); ok(await p.evaluate(() => document.querySelector("#gd").open && !document.querySelector("#gd section").hidden), "si apre su «Per cominciare»");
    const quanti = await p.locator("#gdCap button").count(); let larghi = 0;
    for (let i = 1; i < quanti; i++) { await p.click("#gdDopo"); larghi += await p.evaluate(() => { const t = document.querySelector(".gdtesto"); return t.scrollWidth > t.clientWidth; }); }
    ok(await p.locator("#gdCap button").last().getAttribute("aria-current") === "true" && await p.isDisabled("#gdDopo"), `sfogliati ${quanti} capitoli`); ok(!larghi, "nessun capitolo esce di lato");
    await p.keyboard.down("5"); await p.waitForTimeout(150); ok(await premuti(p) === "", "5 dal computer: la scheda non lo riceve"); await p.keyboard.up("5");
    const prima = await p.evaluate(() => schedaEmulata.tStateCount);
    await p.keyboard.press("Escape"); await p.waitForTimeout(60);
    ok(await p.evaluate(t => !document.querySelector("#gd").open && schedaEmulata.tStateCount > t && !document.querySelector("#kReset").classList.contains("down"), prima), "Esc chiude la guida e non fa RESET");
    for (const [t, id] of [["#tabStati", "tabStati"], ["#tabFw", "tabFw"], ["#tabDebug", "tabDebug"], ["#tabCirc", "tabCirc"]]) {
      if (larga < 861 && await p.isVisible("#imp")) await p.click("#impChiudi");      // sul telefono le impostazioni coprono la pagina
      await p.click(t); await p.click("#gdApri");
      ok(await p.evaluate(id => document.querySelector("#gd section:not([hidden])").dataset.tab === id, id), `da ${id} si apre sul suo capitolo`);
      await p.click("#gd section:not([hidden]) [data-va]");
      ok(await p.waitForFunction(() => { const q = document.querySelector(".gdqui"); return !document.querySelector("#gd").open && q && q.getClientRects().length > 0; }, null, {timeout: 2000}).catch(() => false), "«Fammi vedere» chiude la guida e mostra il riquadro");
    }
    await p.click("#gdApri"); await p.click("#gdChiudi"); ok(!await p.evaluate(() => document.querySelector("#gd").open), "✕ chiude");
  }
});

prova("guida: «il tuo primo programma» funziona come c'è scritto", async () => {
  const p = await pagina();
  const batti = async t => { for (const x of t) { await p.keyboard.down(x); await p.waitForTimeout(130); await p.keyboard.up(x); await p.waitForTimeout(330); } };
  await batti("z8000x3en42nffz8000r");
  const r = await p.evaluate(() => [0x8000, 0x8001, 0x8002].map(a => schedaEmulata.peek(a)));
  ok(r.join() === "62,66,255", "in memoria 3E 42 FF");
  const cifre = () => p.evaluate(() => Array.from({length: 6}, (_, i) => [..."abcdefg"].filter(k => document.querySelector(`#s${i}${k}`).getAttribute("fill") !== "#150707").join("")).join(" "));
  const DIS = {0: "abcdef", 2: "abdeg", 4: "bcfg", 8: "abcdefg", A: "abcefg", F: "aefg", P: "abefg", C: "adef"}, scritto = t => [...t].map(c => DIS[c]).join(" ");
  ok(await cifre() === scritto("PC8002"), "dopo RUN il display mostra PC 8002"); await batti("n"); ok(await cifre() === scritto("AF4200"), "dopo NEXT mostra AF 4200");
});

prova("guida: «un programma che conta» funziona come c'è scritto", async () => {
  const p = await pagina(), d = () => p.evaluate(() => schedaEmulata.testoDisplay()), batti = async t => { for (const x of t) { await p.keyboard.down(x); await p.waitForTimeout(130); await p.keyboard.up(x); await p.waitForTimeout(330); } };
  // i tasti si leggono dalla guida: se il testo cambia, la prova batte quello nuovo
  const tasti = await p.evaluate(() => { const h = [...document.querySelectorAll("#gd h4")].find(x => /un programma che conta/.test(x.textContent)); return [...h.nextElementSibling.nextElementSibling.querySelectorAll("kbd")].map(k => k.textContent); });
  const M = {ADDR: "z", DATA: "x", NEXT: "n", RUN: "r"}, t = tasti.map(k => M[k] || k.toLowerCase()).join("");
  await batti(t.slice(0, -2)); ok(await d() === "PC.8002", `${t.slice(0, -2)}: ${await d()}`);
  await batti(t.slice(-2)); const visti = new Set(); for (let i = 0; i < 45; i++) { await p.waitForTimeout(100); visti.add((await d()).slice(0, 5)); }
  ok(["AF.01", "AF.02", "AF.03"].every(x => visti.has(x)), `il registro A sale: ${[...visti].join(" ")}`);
  await batti("x"); const f = await d(); await p.waitForTimeout(1200); ok(await d() === f, `DATA lo ferma: ${f}`); await p.context().close();
});
prova("guida: «il tuo primo programma» funziona anche dopo un esempio", async () => {
  const p = await pagina(); await p.click("#esCarica"); await p.waitForTimeout(200);
  await p.click("#kReset"); await p.uncheck("#didOn"); await p.waitForTimeout(500);      // come dice la guida
  ok(await p.evaluate(() => /RESET.*Registri dello Z80 apri Modalità didattica e spegni l'interruttore Accesa/.test(document.querySelector("#gd").textContent)), "la guida dice di togliere la modalità didattica");
  for (const x of "z8000x3en42nffz8000r") { await p.keyboard.down(x); await p.waitForTimeout(130); await p.keyboard.up(x); await p.waitForTimeout(330); }
  ok(await p.evaluate(() => schedaEmulata.max.segmenti(0) === 0x67 && schedaEmulata.max.segmenti(5) === 0x6D), "dopo RUN il display mostra PC 8002");
});

prova("guida: «Fammi vedere» fa vedere l'inizio del riquadro", async () => {
  const p = await pagina({larga: 390, alta: 800}), quanti = await p.locator("#gd [data-va]").count(); let male = [];
  for (let i = 0; i < quanti; i++) {
    await p.evaluate(i => { document.querySelector("#gdApri").click(); document.querySelectorAll("#gd [data-va]")[i].click(); }, i); await p.waitForTimeout(350);
    const r = await p.evaluate(i => { const e = document.querySelector(".gdqui"), q = e && e.getBoundingClientRect(); return e ? q.top >= 0 && q.top < innerHeight * .7 : false; }, i); if (!r) male.push(i + 1);
  }
  ok(!male.length, `telefono: ${quanti} tasti, il riquadro comincia nella finestra${male.length ? ", tranne " + male : ""}`);
  const premi = () => p.evaluate(() => { document.querySelector("#gdApri").click(); document.querySelector("#gd [data-va]").click(); });
  await premi(); await p.waitForTimeout(1500); await premi(); await p.waitForTimeout(1500);
  ok(await p.locator(".gdqui").count() === 1, "premuto due volte di seguito: il bordo resta per tutto il suo tempo");
});

prova("guida: toccare fuori la chiude, selezionare il testo no", async () => {
  const p = await pagina(), aperta = () => p.evaluate(() => document.querySelector("#gd").open);
  await p.click("#gdApri"); const r = await p.locator("#gd section:not([hidden]) h3").boundingBox();
  await p.mouse.move(r.x + 20, r.y + 10); await p.mouse.down(); await p.mouse.move(3, 300); await p.mouse.up(); ok(await aperta(), "testo selezionato fino a fuori: resta aperta");
  await p.mouse.click(5, 5); ok(!await aperta(), "tocco fuori: si chiude");
});

prova("carica .bin: dopo aver ricaricato la pagina c'è il monitor", async () => {
  const p = await pagina(); await p.click("#tabFw"); await p.click("#fwtModifica");
  await p.setInputFiles("#fwFile", path.join(__dirname, "..", "..", "firmware_di_esempi", "dante.bin")); await p.waitForFunction(() => /è partito/.test(document.querySelector("#fwEsito").textContent));
  await p.reload(); await p.waitForFunction(() => window.schedaEmulata && schedaEmulata.tStateCount > 0);
  ok(await p.evaluate(() => FIRMWARE_MONITOR.every((b, i) => schedaEmulata.eeprom[i] === b) && document.querySelector("#cMon").hidden), "il file va scelto di nuovo, intanto c'è il monitor");
});

prova("carica firmware: avvisi che dicono la cosa giusta", async () => {
  const p = await pagina(), DIR = path.join(__dirname, "..", ".."), esito = () => p.textContent("#fwEsito"), vai = async () => { await p.click("#tabFw"); await p.click("#fwtModifica"); };
  const metti = async f => { await p.setInputFiles("#fwFile", path.join(DIR, f)); await p.waitForTimeout(400); };
  await vai(); await metti("firmware_di_esempi/dante.asm"); await p.reload(); await p.waitForFunction(() => window.schedaEmulata && schedaEmulata.tStateCount > 0); await vai();
  await metti("sim/firmware/test_scheda.asm"); ok(/diverso dall'originale/.test(await esito()) && !/modificato da te/.test(await esito()), "codice arrivato da un file: non dice che l'hai modificato tu");
  await p.click('#fwEsito [data-asm="si"]'); await metti("sim/esempi/1_somma.asm"); ok(/deve cominciare da 0000/.test(await esito()), "programma per la RAM: dice da dove deve cominciare");
  // su iPhone un filtro con un'estensione sconosciuta rende grigi i file .asm
  ok(await p.getAttribute("#fwFile", "accept") === null, "nessun filtro sui file");
});

prova("tasti del computer dopo aver toccato una casella di spunta", async () => {
  const p = await pagina(); await p.evaluate(() => document.querySelector("#impDid").click()); await p.keyboard.down("5"); await p.waitForTimeout(150);
  ok(await premuti(p) === "5", "il 5 arriva alla scheda"); await p.keyboard.up("5"); await p.waitForTimeout(400); ok(await premuti(p) === "", "e si alza");
  await p.focus("#didVel"); await p.keyboard.down("5"); await p.waitForTimeout(150); ok(await premuti(p) === "", "dentro una lista a tendina no"); await p.keyboard.up("5");
});

prova("tab Emulatore: velocità senza «Programma in EEPROM», e «Rimetti il monitor» quando serve", async () => {
  const DIR = path.join(__dirname, "..", "..", "firmware_di_esempi"), monitor = p => p.evaluate(() => FIRMWARE_MONITOR.every((b, i) => schedaEmulata.eeprom[i] === b));
  for (const larga of [390, 1440]) {
    const p = await pagina({larga, salvati: {"z80pt-prog": '{"p":"hex","h":"3E 42 76"}'}});
    ok(await monitor(p) && !/Programma in EEPROM/.test(await p.innerText("#vistaEmu")), `${larga} px: riquadro tolto; chi aveva salvato «byte scritti da me» riparte dal monitor`);
    await p.click("#impApri"); ok(await p.isVisible("#vel") && await p.isVisible("#pausa") && !/Un.istruzione/.test(await p.innerText("#cVel")) && !await p.isVisible("#cMon"), "velocità e pausa nelle impostazioni, «Rimetti il monitor» non si vede"); await p.click("#impChiudi");
    for (const f of ["dante.bin", "dante.asm"]) for (const dove of ["#cMon", "#fwEsito"]) {
      await p.click("#tabFw"); await p.click("#fwtModifica"); await p.setInputFiles("#fwFile", path.join(DIR, f)); await p.waitForFunction(() => /è partito/.test(document.querySelector("#fwEsito").textContent));
      const prima = await p.inputValue("#fwTxt"); if (dove === "#cMon") await p.click("#tabEmu");
      const via = !await monitor(p); await p.click(dove + " [data-monitor]");
      ok(via && await monitor(p) && await p.inputValue("#fwTxt") === prima && await p.evaluate(() => document.querySelector("#cMon").hidden), `${f}, tasto in ${dove}: torna il monitor e l'editor non cambia`);
    }
    await p.click("#tabFw"); await p.click("#fwAssembla"); await p.reload(); await p.waitForFunction(() => window.schedaEmulata && schedaEmulata.tStateCount > 0);
    await p.click("#tabEmu"); ok(!await monitor(p) && await p.isVisible("#cMon"), "dopo aver ricaricato, il codice dell'editor è ancora in EEPROM e il tasto si vede");
  }
});

prova("modalità didattica: nascosta di serie, compare con un esempio o dalle impostazioni", async () => {
  for (const larga of [390, 1000, 1440]) {
    const p = await pagina({larga}), aperta = () => p.evaluate(() => document.querySelector("#didTend").open), vede = q => p.isVisible(q);
    const imp = async si => { await p.click("#impApri"); await p.click("#impTabEmu"); await p.setChecked("#impDid", si); await p.click("#impChiudi"); await p.waitForTimeout(200); };
    ok(!await vede("#didTend") && await vede("#regs"), `${larga} px: senza esempio non si vede, i registri sì`);
    await imp(true); ok(await aperta() && await p.isChecked("#didOn") && await vede("#didVel") && await p.isEnabled("#didPasso") && await vede("#didFasi") && !await vede("#didSpiega"), "accesa dalle impostazioni: compare aperta, con i comandi");
    await imp(false); ok(!await vede("#didTend"), "spenta dalle impostazioni, senza esempio: sparisce"); await imp(true); await p.uncheck("#didOn"); ok(!await vede("#didTend") && !await p.isChecked("#impDid"), "spenta dalla tendina: sparisce, e le impostazioni lo sanno");
    await p.click("#esCarica"); await p.waitForTimeout(200);
    ok(await aperta() && await p.isChecked("#didOn") && await vede("#didPasso"), "caricando un esempio compare aperta e accesa");
    await p.uncheck("#didOn"); ok(await aperta() && await vede("#didSpiega") && !await vede("#didVel"), "con un esempio, spunta tolta: la tendina resta e si può riaccendere"); await p.check("#didOn"); if (!await aperta()) await p.click("#didTend summary");
    await p.click("#didTend summary"); await p.click("#kReset"); await p.waitForTimeout(300); ok(!await aperta() && await vede("#didPill"), "chiusa durante l'esempio resta chiusa, e dice «accesa»");
    await p.evaluate(() => rimettiMonitor()); ok(!await vede("#didTend") && !await p.isChecked("#didOn") && !await p.isChecked("#impDid"), "finito l'esempio: spenta e nascosta");
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "niente scorrimento di lato");
  }
});
prova("modalità didattica con un programma scritto a mano", async () => {
  const p = await pagina(); await p.evaluate(() => document.querySelector("#impDid").click());
  await p.evaluate(() => [0x3E, 0x42, 0xFF].forEach((b, i) => schedaEmulata.writeMemory(0x8000 + i, b)));
  await p.waitForTimeout(400); for (const [x, ms] of [["z", 130], ["r", 1500]]) { await p.keyboard.down(x); await p.waitForTimeout(ms); await p.keyboard.up(x); await p.waitForTimeout(400); }
  await p.waitForFunction(() => /Prossima istruzione: 8000/.test(document.querySelector("#didNext").textContent));
  for (let i = 0; i < 4; i++) { await p.click("#didPasso"); await p.waitForTimeout(150); }      // LD A,42: quattro fasi
  ok(await p.isVisible("#faseBox") && /Scrive in A: .*42/.test(await p.textContent("#faseTesto")), "le fasi si spiegano anche senza un esempio");
});

(async () => {
  const srv = http.createServer((q, r) => {
    const f = path.join(__dirname, q.url === "/" ? "index.html" : decodeURIComponent(q.url.split("?")[0]));
    fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, {"content-type": TIPI[path.extname(f)] || "application/octet-stream"}); r.end(b); });
  });
  await new Promise(si => srv.listen(0, "127.0.0.1", si)); indirizzo = `http://127.0.0.1:${srv.address().port}/`;
  browser = await chromium.launch();
  const parte = /^(\d+)\/(\d+)$/.exec(process.argv[2] || ""), filtro = parte ? "" : (process.argv[2] || "").toLowerCase(); let n = 0;
  for (const [i, [nome, f]] of PROVE.entries()) if (nome.toLowerCase().includes(filtro) && (!parte || i % parte[2] === parte[1] - 1)) {
    n++; console.log(`\nProva ${n}: ${nome}`);
    try { await f(); } catch (e) { ok(false, "prova interrotta: " + e.message.split("\n")[0]); }
    for (const c of browser.contexts()) await c.close();
  }
  await browser.close(); srv.close();
  console.log(errori ? `\n${errori} verifiche FALLITE.` : "\nTutte le verifiche riuscite."); process.exit(errori ? 1 : 0);
})();
