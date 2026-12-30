// Lo Z80, la RAM, i tasti e il display della scheda finta (vedi prova.sh). Il firmware dell'ESP32 e' il programma ./prova.
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), http = require("http"), {spawn} = require("child_process");
const SIM = path.join(__dirname, "../../../sim");
vm.runInThisContext(fs.readFileSync(path.join(SIM, "emulatore/z80-emulator.js"), "utf8"));
const {Scheda, TASTI} = require(path.join(SIM, "emulatore/scheda.js"));
const {Collegamento} = require(path.join(SIM, "emulatore/ponte.js"));
const MON = fs.readFileSync(path.join(SIM, "firmware/monitor.bin"));
const vera = new Scheda(Z80Lib); vera.caricaEeprom(MON); vera.accendi(777);

const WS = process.env.PORTA_WS || "81";
const esp = spawn(path.join(__dirname, "prova"), [], {stdio: ["pipe", "pipe", "inherit"], env: {...process.env, PORTA_WS: WS}});
let resto = "", pronto = null; const acceso = new Promise(si => { pronto = si; });
let dorme = null; const addormentato = new Promise(si => { dorme = si; });
esp.stdout.on("data", d => {
  resto += d; let i;
  while ((i = resto.indexOf("\n")) >= 0) {
    const [c, a, b] = resto.slice(0, i).split(" "); resto = resto.slice(i + 1); let r = 0;
    if (c === "R") r = vera.peek(Number(a));
    else if (c === "W") vera.writeMemory(Number(a), Number(b));
    else if (c === "Z") vera.reset();
    else if (c === "X") vera.esegui(Math.min(Number(a), 50000) / 1e6);
    else if (c === "PRONTO") pronto();
    else if (c === "DORME") dorme(a || "spenta");
    esp.stdin.write(r + "\n");
  }
});
esp.on("exit", c => { console.log("il firmware si e' fermato, codice", c); process.exit(c || 0); });
const premi = (t, ms = 80) => new Promise(si => { vera.premuti.add(t); setTimeout(() => { vera.premuti.delete(t); setTimeout(si, 60); }, ms); });
const aspetta = ms => new Promise(si => setTimeout(si, ms));

// tasti e display della scheda finta, per provare a mano
if (process.argv[2] === "spegni") provaSpegni(process.argv[3]).catch(e => { console.error(e); fine(1); });
else if (process.argv[2] !== "prova") http.createServer(async (q, r) => {
  const u = new URL(q.url, "http://x");
  if (u.pathname === "/tasto") { await premi(u.searchParams.get("k"), Number(u.searchParams.get("ms") || 80)); r.end("ok"); }
  else if (u.pathname === "/reset") { vera.reset(); r.end("ok"); }
  else if (u.pathname === "/display") r.end(vera.testoDisplay());
  else { r.setHeader("Content-Type", "text/html; charset=utf-8"); r.end(`<title>Scheda finta</title><h1 id=d style="font:60px monospace;white-space:pre"></h1>${TASTI.map(x => x.map(t => `<button style="font-size:22px;margin:4px;width:90px" onclick="fetch('/tasto?k=${t}')" oncontextmenu="fetch('/tasto?k=${t}&ms=1200');return false">${t}</button>`).join("")).join("<br>")}<p>Tasto destro = tenuto 1 secondo. <button onclick="fetch('/reset')">RESET</button><script>setInterval(async()=>{d.textContent=await(await fetch('/display')).text()},200)</script>`); }
}).listen(8090, "127.0.0.1", () => console.log("Scheda finta: http://127.0.0.1:8090  -  pagina dell'ESP32: http://127.0.0.1:8080"));
else prova().catch(e => { console.error(e); fine(1); });
function fine(c) { esp.removeAllListeners("exit"); esp.kill(); process.exit(c); }

// ---------------- lo spegnimento, con l'ESP32 che resta acceso dal suo cavo USB ----------------
async function provaSpegni(attesa) {
  await acceso;
  const chiama = (via, metodo) => new Promise(si => { const q = http.request({host: "127.0.0.1", port: 8080, path: via, method: metodo, headers: {"X-Trainer": "1", "Content-Length": 0}}, r => { r.resume(); r.on("end", () => si(r.statusCode)); }); q.on("error", () => si(0)); q.end(); });
  const accettato = await chiama("/spegni", "POST") === 200, esito = await Promise.race([addormentato, aspetta(9000).then(() => "sveglia")]);
  const bene = accettato && esito === attesa && (attesa !== "sveglia" || await chiama("/stato", "GET") === 200);
  console.log(`  ${bene ? "OK  " : "NO  "} /spegni con IP5306 ${process.env.CHIP}: ${esito === "spenta" ? "5 V tolti, l'ESP32 dorme e non riaccende il trainer" : esito === "sveglia" ? "non si spegne, l'ESP32 resta sveglio" : esito}`);
  fine(bene ? 0 : 1);
}

// ---------------- prova automatica: un emulatore senza pagina, collegato al firmware vero ----------------
async function prova() {
  await acceso;
  let falliti = 0; const ok = (c, t) => { console.log(`  ${c ? "OK  " : "NO  "} ${t}`); if (!c) falliti++; };
  const apri = origine => new Promise(si => { const w = new WebSocket(`ws://127.0.0.1:${WS}/`, {headers: {Origin: origine}}); w.onopen = () => si(w); w.onerror = () => si(null); });
  ok(await apri("https://un-altro-sito.it") === null, "un altro sito non riesce a collegarsi");
  // le protezioni della pagina: solo l'indirizzo della schedina, e per i comandi solo la sua pagina
  const chiama = (via, metodo, intestazioni = {}, corpo = "") => new Promise(si => {
    const q = http.request({host: "127.0.0.1", port: 8080, path: via, method: metodo, headers: {"Content-Length": Buffer.byteLength(corpo), ...intestazioni}}, r => {
      let t = ""; r.on("data", d => { t += d; }); r.on("end", () => si([r.statusCode, t])); });
    q.on("error", () => si([0, ""])); q.end(corpo);
  });
  const mia = {"X-Trainer": "1"};
  ok((await chiama("/", "GET"))[0] === 200, "la pagina si apre");
  ok((await chiama("/", "GET", {Host: "un-altro-sito.it"}))[0] === 403 && (await chiama("/stato", "GET", {Host: "127.0.0.1.un-altro-sito.it"}))[0] === 403, "con il nome di un altro sito no");
  ok((await chiama("/stato", "GET", {Host: "z80.local"}))[0] === 200, "http://z80.local va bene");
  for (const [via, m] of [["/scrivi", "POST"], ["/spegni", "POST"], ["/password", "POST"], ["/leggi", "GET"]]) ok((await chiama(via, m, {}, "p=qualcosa1"))[0] === 403, `${via} da un altro sito: rifiutato`);
  ok((await chiama("/password", "POST", mia, "p=corta"))[0] === 400 && JSON.parse((await chiama("/stato", "GET"))[1]).password === false, "password troppo corta: rifiutata");
  ok((await chiama("/password", "POST", mia, "p=lamiapassword"))[0] === 200 && JSON.parse((await chiama("/stato", "GET"))[1]).password === true, "password nuova: salvata");
  const ws = await apri("http://127.0.0.1:8080"); ok(!!ws, "stretta di mano del WebSocket");
  const s = new Scheda(Z80Lib); s.caricaEeprom(MON); s.accendi(1);
  let passi = false; const visti = [], avvisi = [], righe = [];
  const L = new Collegamento({s, aPassi: () => passi, lunghezzaMonitor: () => MON.length, tastoVisto: c => visti.push(c), ripartito() {}, avviso: x => avvisi.push(x), registro: (t, x) => righe.push(x), cambiato() {}});
  const t = {manda: m => ws.send(m), chiudi: () => ws.close(), suMessaggio: null}; ws.onmessage = e => t.suMessaggio && t.suMessaggio(e.data);
  // l'emulatore: corre a velocita' reale, ma se si va a passi esegue un'istruzione del programma alla volta
  let prima = performance.now(), servizio = null;
  const giro = setInterval(() => {
    const ora = performance.now(), fine = s.tStateCount + (ora - prima) * 4000; prima = ora; L.tick(); if (L.occupato) return;
    const r = s.cpu.regs;                     // dopo un RESET e' un oggetto nuovo
    while (s.tStateCount < fine) {
      if (servizio && r.pc === servizio.ritorno) { if (servizio.tasto) L.passo({...servizio, tasto: r.a, pronto: true}); else L.pronto(); servizio = null; }
      const pc = r.pc;
      if (passi && !servizio && pc >= 0x8000 && pc < 0xFE00) {
        if (!L.puoPartire()) return;
        const op = s.readMemory(pc), scritture = [], w = s.writeMemory; s.writeMemory = (a, v) => { scritture.push(a); w.call(s, a, v); };
        s.cpu.step(); delete s.writeMemory;
        if (op === 0xFF) L.fine();
        else if (r.pc < 0x8000) { servizio = {ist: "call", op, ritorno: pc + 3, tasto: r.pc === 0x46 || r.pc === 0x49}; if (!servizio.tasto) L.passo(servizio); }
        else L.passo({ist: pc.toString(16), op, op2: s.readMemory(pc + 1), scritture, pronto: true});
      } else s.cpu.step();
    }
  }, 4);
  const calmo = async (ms = 6000) => { for (const f = Date.now() + ms; Date.now() < f;) { await aspetta(50); if (L.allarme || L.attivo && L.st.stato === 1 && L.v(0xFF56) === 1 && L.v(0xFF57) === L.st.seq && L.fattoSeq === L.st.seq) return true; } return false; };
  const uguali = () => vera.testoDisplay() === s.testoDisplay() && !L.allarme;
  await L.collega(t); ok(L.attivo, "collegati e allineati" + (L.testo ? ": " + L.testo : ""));
  ok(vera.sram.slice(0, 0x7E00).every((v, i) => v === s.sram[i]), "RAM della scheda copiata nell'emulatore");
  await calmo(); ok(uguali(), `dopo la scritta iniziale: "${vera.testoDisplay()}" e "${s.testoDisplay()}"`);
  for (const k of ["ADDR", "9", "1", "0", "0", "DATA"]) await premi(k);
  await calmo(); L.tasto(5); await calmo(); L.tasto(10); await calmo();
  ok(uguali() && vera.testoDisplay() === "91005A." && vera.sram[0x1100] === 0x5A && s.sram[0x1100] === 0x5A, `tasti veri e tasti dell'emulatore mescolati: "${vera.testoDisplay()}"`);
  const avviaA = async () => { for (const k of ["ADDR", "8", "0", "0", "0"]) await premi(k); await calmo(); };
  // tutti gli esempi a passi, e lo stesso programma senza passi
  const PROVE = {"1_somma": [[0x9000, 0x1E], [0x9001, 0x1E]], "3_moltiplicazione": [[0x9000, 7], [0x9001, 9]], "4_divisione": [[0x9000, 100], [0x9001, 7]]};
  const RISULTATI = {"1_somma": "  = 60", "3_moltiplicazione": "  = 63", "4_divisione": "=14.285"};
  for (const [nome, dati] of Object.entries(PROVE)) for (const modo of ["a passi", "a piena velocita'"]) {
    passi = modo === "a passi";
    const bin = new Uint8Array(fs.readFileSync(path.join(SIM, "esempi", nome + ".bin"))); s.sram.set(bin); for (const [a, v] of dati) s.sram[a & 0x7FFF] = v;
    await L.carica([[0x8000, bin], ...dati.map(([a, v]) => [a, Uint8Array.of(v)])]); await calmo(); await avviaA();
    const n = L.confrontati, t0 = Date.now(); L.tasto(20); await aspetta(400);
    for (const f = Date.now() + 30000; Date.now() < f && !L.allarme && !(s.peek(0xFF56) === 3 && (passi || vera.peek(0xFF56) === 3));) await aspetta(50);   // il risultato resta sul display finché non si preme un tasto
    await aspetta(400); const fermo = vera.testoDisplay(), pari = uguali(); await premi("1"); await aspetta(600); await calmo(30000);
    ok(pari && fermo === RISULTATI[nome] && uguali() && vera.testoDisplay().startsWith("PC.") && (!passi || L.confrontati - n > 5), `${nome} ${modo}: "${fermo}", poi "${vera.testoDisplay()}", ${L.confrontati - n} confronti in ${((Date.now() - t0) / 1000).toFixed(1)} s${L.allarme ? " " + JSON.stringify(L.allarme) : ""}`);
  }
  passi = true;                             // tasti dati al programma mentre va a passi, dalla scheda e dall'emulatore
  { const bin = new Uint8Array(fs.readFileSync(path.join(SIM, "esempi/6_tasti.bin"))); s.sram.set(bin); await L.carica([[0x8000, bin]]); await calmo(); await avviaA(); L.tasto(20); await aspetta(1200);
    await premi("5"); await aspetta(500); L.tasto(15); await aspetta(500); ok(uguali() && vera.testoDisplay() === "00020F", `esempio dei tasti a passi: "${vera.testoDisplay()}"`);
    await premi("ADDR"); await aspetta(600); await calmo(); ok(uguali() && vera.testoDisplay().startsWith("PC."), `uscita con ADDR: "${vera.testoDisplay()}"`); }
  await L.controllaRam(); ok(L.controllo && L.controllo.uguali, "controllo di tutta la RAM: uguale");
  vera.sram[0x1234] ^= 0x10; await L.controllaRam();
  ok(L.allarme && L.allarme.celle.length === 1 && L.allarme.celle[0].a === 0x9234, "una cella rovinata viene trovata: " + (L.allarme && L.allarme.indizio)); L.continua();
  // terminale di debug: ogni guasto finto deve essere riconosciuto, e la RAM deve restare com'era
  const esame = async (nome, dove, frase, metti, togli, impazzito) => {   // impazzito: lo Z80 non segue piu' il monitor e scrive a caso
    metti(); const vista = () => Array.from({length: 0x7E00}, (_, i) => vera.peek(0x8000 + i)), prima = vista(), t0 = Date.now(), c = await L.diagnosi(false), secondi = ((Date.now() - t0) / 1000).toFixed(1), dopo = vista(), intatta = impazzito || prima.every((v, i) => v === dopo[i]); togli();
    ok(intatta && (dove ? c.length === 1 && c[0].dove === dove && c[0].testo.includes(frase) : !c.length), `diagnosi, ${nome}: ${c.map(x => x.testo).join(" ") || "nessun guasto"} (${secondi} s${intatta ? "" : ", RAM ROVINATA"})`);
  };
  const g = x => () => { vera.guasto = x; }, sano = g(null), rom = f => () => f(vera.eeprom), rimetti = () => vera.caricaEeprom(MON);
  await esame("scheda sana", "", "", sano, sano);
  L.fineProva = 0x9400;                     // tutta la RAM si prova una volta sola: qui bastano le prime celle
  await esame("cella rovinata", "RAM", "9002", g({cella: 0x9002, bit: 0}), sano);
  await esame("un byte del monitor", "EEPROM", "0700", rom(e => { e[0x700] ^= 4; }), rimetti);
  await esame("linea D3 della RAM", "RAM", "linea D3", g({dato: 3}), sano, true);
  await esame("linea A4 della RAM", "RAM", "A4", g({indirizzo: 4}), sano);
  await esame("RAM che non risponde", "RAM", "non risponde", g({muta: true}), sano);
  await esame("EEPROM scritta a meta'", "EEPROM", "a metà", rom(e => e.fill(0xFF, 0x400)), rimetti, true);
  await esame("EEPROM vuota", "EEPROM", "vuota", rom(e => e.fill(0xFF)), rimetti, true);
  await esame("linea D5 della EEPROM", "EEPROM", "D5", rom(e => e.forEach((v, i) => { e[i] = v | 0x20; })), rimetti, true);
  await esame("linea A3 della EEPROM", "EEPROM", "A3", rom(e => { const o = e.slice(); e.forEach((_, i) => { e[i] = o[i | 8]; }); }), rimetti, true);
  // la diagnosi completa, con le risposte alle domande e i tasti veri; poi i comandi del terminale
  L.allarme = null; vera.accendi(778); s.sram.set(vera.sram.subarray(0, 0x7E00)); await aspetta(500); await calmo();
  const programma = vera.sram.slice(0, 0x200), chieste = [];
  L.o.chiudiDomanda = () => {}; L.o.domanda = q => { chieste.push(q.titolo);
    if (q.tasti) { (async () => { for (const k of TASTI.flat()) await premi(k); })(); return new Promise(() => {}); }
    if (/RESET/.test(q.titolo)) { setTimeout(() => vera.reset(), 200); return new Promise(() => {}); }
    return new Promise(si => setTimeout(() => si(0), 300)); };
  const causeD = await L.diagnosi(); await calmo();
  ok(!causeD.length && Object.values(L.esiti).every(x => x === "bene"), `diagnosi completa: ${JSON.stringify(L.esiti)} ${causeD.map(x => x.testo).join(" ")}`);
  ok(L.attivo && !L.allarme && programma.every((v, i) => v === vera.sram[i]), "dopo la diagnosi si riparte insieme e il programma in RAM c'e' ancora");
  vera.guasto = {lenta: 0x9100}; const lente = await L.diagnosi(); vera.guasto = null; await calmo();
  ok(lente.length === 1 && /4 MHz.*9100/.test(lente[0].testo), "cella che sbaglia solo a 4 MHz: " + lente.map(x => x.testo).join(" "));
  const di = async (c, atteso) => { righe.length = 0; await L.comando(c); ok(atteso.test(righe.join(" ")), `comando «${c}»: ${righe.slice(1).join(" / ")}`); };
  await di("scrivi 9000 3C 42", /Scritto/); await di("leggi 9000 2", /3C 42/); await di("prova 9000 55", /giusto/); await di("confronta eeprom", /tutti uguali/);
  await di("linee", /funzionano/); await di("tasto NEXT", /preso/); await di("leggi zz", /per esempio/); await di("registri", /HL=/);
  L.allarme = null; vera.accendi(778); await aspetta(500); await calmo();
  vera.reset(); await aspetta(300); ok(L.attivo && /^ /.test(s.testoDisplay()), "RESET sulla scheda: riparte anche l'emulatore"); await calmo();
  const modoPrima = vera.sram[0x7F53]; ws.close(); await aspetta(300); ok(modoPrima > 0 && vera.sram[0x7F53] === 0, "chiusa la finestra la scheda torna libera");
  // un passo ancora nella cassetta e subito dopo «non piu' a passi»: la scheda non deve restare bloccata
  const w2 = await apri("http://127.0.0.1:8080"), manda2 = async (m, ms) => { w2.send(m); await aspetta(ms); };
  const manda80 = async m => { await manda2("T0" + m, 250); };
  await manda2("W8000 3E053D3D3DFF", 100); await manda2("M2", 100); await manda2("T10", 250); for (const k of "8000") await manda80(k); await manda2("T14", 500);
  const aPassi = vera.peek(0xFF56); await manda2("PFF", 0); await manda2("M1", 2500);
  const seq = vera.peek(0xFF57); await manda2("T10", 0); await manda2("T07", 1500);
  ok(aPassi === 2 && vera.peek(0xFF54) === 0 && ((vera.peek(0xFF57) - seq) & 255) === 2, "passo e cambio di modo insieme: i tasti dopo vengono presi"); w2.close();
  clearInterval(giro); if (avvisi.length) console.log("  avvisi:", avvisi);
  console.log(falliti ? `${falliti} verifiche NON riuscite` : "Tutte le verifiche riuscite."); fine(falliti ? 1 : 0);
}
