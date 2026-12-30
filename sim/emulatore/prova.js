#!/usr/bin/env node
/*
 * prova.js - prove automatiche della scheda emulata (serve Node.js 18 o piu')
 *
 *   node sim/emulatore/prova.js
 *
 * Prova 1: il programma d'esempio della guida (3E 42 32 00 90 76)
 * Prova 2: il firmware di collaudo sim/firmware/test_scheda.bin
 * Prova 3: lo stesso firmware con un guasto simulato nella SRAM
 * Prova 4: il firmware monitor sim/firmware/monitor.bin
 * Prova 5: gli esempi spiegati (sim/esempi), presi da index.html come li usa la pagina
 * Prova 6: la luminosita' del display
 * Prova 7: il programma di prova della diagnosi
 * Prova 8: RST nel passo-passo (solo FF si puo' eseguire, gli altri danno "Err")
 * Prova 9: assemblatore della pagina, casi delicati
 * Prova 10: prefissi DD e FD che non servono, ED 70
 * Prova 11: collegamento con la scheda: passo e cambio di modo insieme
 * Prova 16: il firmware di prova firmware_di_esempi/dante (.asm e .bin)
 * Prova 17: ADDR tenuto premuto apre i registri
 * Prova 18: il passo non mette trappole nella memoria del monitor
 * Prova 19: un passo del monitor contro la stessa istruzione eseguita da sola, per tutti i codici
 * Prova 20: registri in tempo reale (DATA nei registri)
 * Prova 21: NEXT tenuto premuto torna indietro
 * Prova 22: i tasti 0-9 scelgono la velocita' del tempo reale
 * Prova 23: il servizio RISULTATO (003Dh): numeri in decimale, col meno, con la virgola, numeri lunghi che scorrono
 * Prova 15: RESET a meta' di un passo (il programma in RAM resta com'era) e passo su HALT
 */
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const QUI = __dirname;
vm.runInThisContext(fs.readFileSync(path.join(QUI, "z80-emulator.js"), "utf8"));
const { Scheda, TASTI } = require("./scheda.js");
const Z80Lib = globalThis.Z80Lib;

let falliti = 0;
function verifica(cond, testo) {
  console.log(`  ${cond ? "OK  " : "NO  "} ${testo}`);
  if (!cond) falliti++;
}
const hex = (v, n = 2) => v.toString(16).toUpperCase().padStart(n, "0");

// ---------------------------------------------------------------------------
console.log("Prova 1: programma d'esempio 3E 42 32 00 90 76");
console.log("         LD A,42h / LD (9000h),A / HALT");
{
  const s = new Scheda(Z80Lib);
  s.caricaEeprom([0x3E, 0x42, 0x32, 0x00, 0x90, 0x76]);
  s.accendi();
  s.esegui(0.001);
  verifica(s.sram[0x9000 - 0x8000] === 0x42,
    `SRAM[9000h] = ${hex(s.sram[0x1000])}h (atteso 42h)`);
  verifica(s.cpu.regs.a === 0x42, `registro A = ${hex(s.cpu.regs.a)}h`);
  verifica(s.haltAcceso, "LED HALT acceso");
  verifica(s.cpu.regs.pc === 0x0006 || s.cpu.regs.pc === 0x0005,
    `CPU ferma all'indirizzo ${hex(s.cpu.regs.pc, 4)}h`);
}

// ---------------------------------------------------------------------------
console.log("\nProva 2: firmware di collaudo (test_scheda.bin)");
const fw = fs.readFileSync(path.join(QUI, "..", "firmware", "test_scheda.bin"));
{
  const s = new Scheda(Z80Lib);
  s.caricaEeprom(fw);
  s.accendi();
  s.esegui(1.2);
  verifica(s.testoDisplay() === "PA55  ", `dopo 1,2 s il display mostra "${s.testoDisplay()}"`);
  verifica(!s.max.shutdown && s.max.scanLimit === 5, "MAX7219 acceso, 6 cifre");
  verifica(s.max.avvisi.length === 0, `protocollo MAX7219 corretto (${s.max.comandi} comandi da 16 bit)`);
  s.esegui(1.0);
  verifica(s.testoDisplay() === "000000", `poi "${s.testoDisplay()}"`);

  const premi = (tasto) => {
    s.premuti.add(tasto); s.esegui(0.05);
    s.premuti.delete(tasto); s.esegui(0.05);
  };
  for (const t of ["1", "2", "3", "A", "B", "C"]) premi(t);
  verifica(s.testoDisplay() === "123AbC", `tasti 1 2 3 A B C -> "${s.testoDisplay()}"`);
  premi("F"); premi("0");
  verifica(s.testoDisplay() === "3AbCF0", `poi F 0 -> "${s.testoDisplay()}"`);
  premi("DATA");
  verifica(s.testoDisplay() === "dAtA  ", `DATA -> "${s.testoDisplay()}"`);
  premi("RUN");
  verifica(s.testoDisplay() === "run   ", `RUN -> "${s.testoDisplay()}"`);
  premi("NEXT");
  verifica(s.testoDisplay() === "nE    ", `NEXT -> "${s.testoDisplay()}"`);
  premi("ADDR");
  verifica(s.testoDisplay() === "000000", `ADDR -> "${s.testoDisplay()}"`);

  // Ogni tasto della matrice, uno alla volta
  const glifo = { B: "b", D: "d" };
  let tuttiOk = true;
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
    const t = TASTI[r][c];
    premi("ADDR"); premi(t);
    if (s.testoDisplay() !== "00000" + (glifo[t] || t)) {
      tuttiOk = false; console.log(`     tasto ${t} -> "${s.testoDisplay()}"`);
    }
  }
  verifica(tuttiOk, "tutti i 16 tasti 0-F riconosciuti nella posizione giusta");

  // Due tasti insieme (stessa colonna, righe diverse): i diodi evitano il corto
  s.premuti.add("1"); s.premuti.add("5");
  s.latch = 0x1E; const lettura = s.readPort();
  s.premuti.clear();
  verifica(lettura === 0x0D, `riga 0 selezionata, tasti 1 e 5 premuti: IN = ${hex(lettura)}h (atteso 0Dh, solo il tasto 1)`);
  verifica(s.scrittureEeprom === 0, "nessuna scrittura nella zona EEPROM");
  console.log(`  (tempo scheda simulato: ${s.secondi.toFixed(2)} s, OUT eseguiti: ${s.outEseguiti})`);
}

// ---------------------------------------------------------------------------
console.log("\nProva 3: stesso firmware con un guasto nella SRAM a C123h");
{
  const s = new Scheda(Z80Lib);
  s.caricaEeprom(fw);
  s.accendi();
  const orig = s.writeMemory.bind(s);
  s.writeMemory = (a, v) => orig(a, (a & 0xFFFF) === 0xC123 ? (v | 0x08) : v); // bit 3 bloccato a 1
  s.esegui(1.5);
  verifica(s.testoDisplay() === "ErC123", `display "${s.testoDisplay()}"`);
  verifica(s.haltAcceso, "LED HALT acceso (programma fermo)");
}

// ---------------------------------------------------------------------------
console.log("\nProva 4: firmware monitor (monitor.bin)");
{
  const s = new Scheda(Z80Lib);
  s.caricaEeprom(fs.readFileSync(path.join(QUI, "..", "firmware", "monitor.bin")));
  s.accendi();
  const d = () => s.testoDisplay();
  const visti = [];
  for (let i = 0; i < 45; i++) { s.esegui(0.1); visti.push(d()); }   // 4,5 s: la scritta di presentazione scorre
  verifica(visti.some(x => /280/.test(x)) && visti.some(x => /MAIEr0/.test(x)) && visti.some(x => /AIEr0n/.test(x)), `all'accensione scorre "Z80 MAIErOn": ${[...new Set(visti)].join("|")}`);
  { const s2 = new Scheda(Z80Lib);   // un tasto interrompe la scritta, e conta subito
    s2.caricaEeprom(fs.readFileSync(path.join(QUI, "..", "firmware", "monitor.bin")));
    s2.accendi(); s2.esegui(0.5); s2.premuti.add("DATA"); s2.esegui(0.1); s2.premuti.delete("DATA"); s2.esegui(0.1);
    verifica(/^8000\.?[0-9A-Fb-d]{2}\.?$/i.test(s2.testoDisplay()) && s2.readMemory(0xFF0A) === 1, `un tasto durante la scritta la salta e funziona subito (DATA): "${s2.testoDisplay()}"`); }
  const premi = (t, durata = 0.05) => {
    s.premuti.add(t); s.esegui(durata);
    s.premuti.delete(t); s.esegui(0.05);
  };
  const scrivi = (testo) => { for (const c of testo.replace(/\s/g, "")) premi(c.toUpperCase()); };
  const reg = (nome) => {           // legge un registro dal display del monitor
    for (let i = 0; i < 13; i++) { if (d().startsWith(nome + ".")) return d().slice(nome.length + 1); premi("NEXT"); }
    return "?";
  };
  verifica(/^8000\.[0-9A-Fb-d]{2}$/i.test(d()), `all'accensione mostra l'indirizzo 8000: "${d()}"`);

  // Inserimento del programma della guida, con FF finale al posto di HALT
  premi("DATA");
  const prog = ["3E", "42", "32", "00", "90", "FF"];
  prog.forEach((b, i) => { scrivi(b); if (i < prog.length - 1) premi("NEXT"); });
  const ram = Array.from(s.sram.slice(0, 6)).map(v => hex(v)).join(" ");
  verifica(ram === "3E 42 32 00 90 FF", `programma scritto con DATA/NEXT: ${ram}`);
  verifica(d() === "8005FF.", `display "${d()}"`);

  // Passo-passo
  premi("ADDR"); scrivi("8000");
  premi("RUN");
  verifica(d() === "PC.8002", `RUN (un passo): "${d()}"`);
  premi("NEXT");
  verifica(d().startsWith("AF.42"), `NEXT -> registro AF: "${d()}"`);
  premi("RUN");
  verifica(s.sram[0x1000] === 0x42, "secondo passo: 42h scritto in 9000h");
  premi("ADDR");
  verifica(d() === "8005.FF", `ADDR torna alla memoria sul PC: "${d()}"`);
  verifica(s.sram[0] === 0x3E && s.sram[3] === 0x00 && s.sram[5] === 0xFF,
    "dopo i passi il programma e' intatto (breakpoint tolti)");

  // Esecuzione completa con RUN tenuto premuto
  s.sram[0x1000] = 0;
  premi("ADDR"); scrivi("8000");
  premi("RUN", 1.3);
  verifica(s.sram[0x1000] === 0x42 && d() === "PC.8005", `RUN tenuto 1 s: programma eseguito, "${d()}"`);

  // Ciclo con DJNZ, CALL e RET, passo per passo
  // 8100: LD B,3 / LD A,0 / INC A / DJNZ -3 / CALL 8200 / FF     8200: INC A / RET
  const ciclo = [0x06, 0x03, 0x3E, 0x00, 0x3C, 0x10, 0xFD, 0xCD, 0x00, 0x82, 0xFF];
  ciclo.forEach((b, i) => s.sram[0x100 + i] = b);
  s.sram[0x200] = 0x3C; s.sram[0x201] = 0xC9;
  premi("ADDR"); scrivi("8100");
  const pcs = [];
  for (let i = 0; i < 13; i++) { premi("RUN"); pcs.push(reg("PC")); }
  const attesi = "8102 8104 8105 8104 8105 8104 8105 8107 8200 8201 810A 810A 810A";
  verifica(pcs.join(" ") === attesi, `PC passo per passo: ${pcs.join(" ")}`);
  verifica(reg("AF").startsWith("04"), `A alla fine = ${reg("AF").slice(0, 2)} (atteso 04)`);
  verifica(s.sram[0x105] === 0x10 && s.sram[0x200] === 0x3C, "programma intatto dopo 13 passi");

  // IX, IY e registri ombra
  // 8400: LD IX,1234 / LD IY,5678 / LD A,99 / EX AF,AF' / LD BC,ABCD / EXX / LD A,11 / LD BC,2222 / FF
  const ombra = [0xDD,0x21,0x34,0x12, 0xFD,0x21,0x78,0x56, 0x3E,0x99, 0x08, 0x01,0xCD,0xAB, 0xD9, 0x3E,0x11, 0x01,0x22,0x22, 0xFF];
  for (const modo of ["tutto", "passi"]) {
    ombra.forEach((b, i) => s.sram[0x400 + i] = b);
    premi("ADDR"); scrivi("8400");
    if (modo === "tutto") premi("RUN", 1.3);
    else for (let i = 0; i < 9; i++) premi("RUN");
    const r = ["PC", "IH", "IY", "A.F", "b.C", "AF", "bC"].map(n => n + "=" + reg(n)).join(" ");
    const ok = reg("PC") === "8414" && reg("IH") === "1234" && reg("IY") === "5678" &&
      reg("A.F").startsWith("99") && reg("b.C") === "AbCd" && reg("AF").startsWith("11") && reg("bC") === "2222";
    verifica(ok, `IX, IY e registri ombra (${modo === "tutto" ? "RUN tenuto" : "9 passi"}): ${r}`);
  }

  // Programma in EEPROM: niente passo-passo
  premi("ADDR"); scrivi("0000"); premi("RUN");
  verifica(d() === "Err   ", `passo su indirizzo in EEPROM -> "${d()}"`);

  // HALT
  s.sram[0x300] = 0x76;
  premi("ADDR"); scrivi("8300"); premi("RUN");
  verifica(d() === "HALt  ", `passo su HALT -> "${d()}"`);
}

console.log("\nProva 5: esempi spiegati (ESEMPI dentro index.html)");
{
  const html = fs.readFileSync(path.join(QUI, "index.html"), "utf8");
  const m = html.match(/<!--ESEMPI--><script>([\s\S]*?)<\/script><!--\/ESEMPI-->/);
  const ctx = {}; vm.runInNewContext(m[1], ctx);
  const ES = Object.fromEntries(ctx.ESEMPI.map(e => [e.id, e]));
  const mon = fs.readFileSync(path.join(QUI, "..", "firmware", "monitor.bin"));
  const s = new Scheda(Z80Lib);
  const d = () => s.testoDisplay();
  const premi = (t, durata = 0.05) => { s.premuti.add(t); s.esegui(durata); s.premuti.delete(t); s.esegui(0.05); };
  const scrivi = (testo) => { for (const c of testo) premi(c); };
  // come il pulsante "Carica nella RAM": monitor, accensione, programma e dati
  const carica = (id, dati) => {
    const e = ES[id];
    s.caricaEeprom(mon); s.accendi();
    e.bin.forEach((b, i) => s.sram[i] = b);
    for (const [a, v] of (dati || e.dati)) s.writeMemory(a, v);
    s.esegui(0.2);
    premi("ADDR"); scrivi("8000"); premi("RUN", 1.3);
  };
  const m2 = (a) => hex(s.readMemory(a)) + hex(s.readMemory(a + 1));
  const conti = [
    ["1_somma", null, "3C00", "  = 60"], ["1_somma", [[0x9000,0xF0],[0x9001,0x20]], "1001", " = 272"],
    ["2_sottrazione", null, "FE01", "  = -2"], ["2_sottrazione", [[0x9000,0x30],[0x9001,0x12]], "1E00", "  = 30"],
    ["3_moltiplicazione", null, "7800", " = 120"], ["3_moltiplicazione", [[0x9000,0xFF],[0x9001,0xFF]], "01FE", "=65025"],
    ["3_moltiplicazione", [[0x9000,0x05],[0x9001,0x00]], "0000", "   = 0"],
    ["4_divisione", null, "0E02", "=14.285"], ["4_divisione", [[0x9000,0x64],[0x9001,0x00]], "EEEE", "PC.8033"],
  ];
  for (const [id, dati, atteso, disp] of conti) {
    carica(id, dati);
    s.esegui(9); const visto = d(); if (!visto.startsWith("PC.")) premi("1");     // un numero lungo scorre, poi il risultato resta fino a un tasto
    const ok = m2(0x9002) === atteso && visto === disp && d().startsWith("PC.");
    verifica(ok, `${id} ${dati ? dati.map(([a, v]) => hex(v)).join(",") : "dati del pulsante"}: 9002-9003 = ${m2(0x9002)} (atteso ${atteso}), display "${visto}", poi "${d()}"`);
  }

  carica("5_contatore");
  s.esegui(0.25 * 10 - 0.15);         // lontano dal momento in cui cambia il numero
  const c1 = d();
  verifica(/^00[0-9A-F]{2}[0-9]{2}$/i.test(c1) && parseInt(c1.slice(0, 4), 16) >= 8 && parseInt(c1.slice(0, 4), 16) === Number(c1.slice(4)),
    `contatore: a sinistra esadecimale, a destra decimale: "${c1}"`);
  premi("5"); s.esegui(0.3);          // tocco breve: 50 ms
  verifica(d().startsWith("PC."), `contatore: un tasto torna al monitor: "${d()}"`);

  carica("6_tasti");
  const visti = [d()];
  for (const t of ["5", "F", "DATA"]) { premi(t); visti.push(d()); }
  premi("ADDR"); s.esegui(0.1);
  verifica(visti.join(" ") === "000000 000105 00020F 000311" && d().startsWith("PC."),
    `tasti: ${visti.join(" ")}, poi ADDR -> "${d()}"`);

  carica("7_scritta");
  const scorre = [];
  for (let i = 0; i < 12; i++) { scorre.push(d()); s.esegui(0.25); }
  verifica(scorre.some(t => /CIA0/.test(t)),
    `scritta che scorre: ${scorre.map(t => JSON.stringify(t)).join(" ")}`);
  premi("1"); s.esegui(0.3);
  verifica(d().startsWith("PC."), `scritta: un tasto torna al monitor: "${d()}"`);
}

// ---------------------------------------------------------------------------
console.log("\nProva 6: luminosita' del display (DATA tenuto premuto 1 s)");
{
  const s = new Scheda(Z80Lib);
  s.caricaEeprom(fs.readFileSync(path.join(QUI, "..", "firmware", "monitor.bin")));
  s.accendi();
  s.esegui(4.5);
  verifica(s.max.intensita === 8, `all'accensione intensita' 8 (luce 3 di 4): ${s.max.intensita}`);
  const tieni = (t, durata) => { s.premuti.add(t); s.esegui(durata); };
  const lascia = (t) => { s.premuti.delete(t); s.esegui(0.1); };
  const livelli = [];
  for (let i = 0; i < 4; i++) {
    tieni("DATA", 1.2); livelli.push(s.testoDisplay() + "/" + s.max.intensita); lascia("DATA");
  }
  verifica(livelli.join(" ") === "Lu   4/15 Lu   1/1 Lu   2/4 Lu   3/8", `livelli: ${livelli.join(" ")}`);
  verifica(/^8000[0-9A-F]{2}$/i.test(s.testoDisplay().replace(".", "")) && s.readMemory(0xFF0A) === 0,
    `dopo il rilascio torna al monitor senza cambiare modo: "${s.testoDisplay()}"`);
  tieni("DATA", 1.2); lascia("DATA");          // livello 4 (15)
  s.reset(); s.esegui(0.2);
  verifica(s.max.intensita === 15, `dopo RESET la luce resta quella scelta: ${s.max.intensita}`);
  s.premuti.add("DATA"); s.esegui(0.1); s.premuti.delete("DATA"); s.esegui(0.1);
  verifica(s.readMemory(0xFF0A) === 1 && s.max.intensita === 15, "DATA breve funziona come prima (modo dato)");
}

// ------------------------------------------------------------------
console.log("\nProva 7: programma di prova della diagnosi, su uno Z80 sano");
{
  const { PROVE, FIRMA_Z80 } = require("./ponte.js"), rom = fs.readFileSync(path.join(QUI, "..", "firmware", "monitor.bin"));
  const s = new Scheda(Z80Lib); s.caricaEeprom(rom); s.accendi(); s.sram.set(PROVE.veloce.bin);
  s.sram[1] = rom.length & 0xFF; s.sram[2] = rom.length >> 8;
  const prima = s.sram.slice(0x200, 0x7C00), r = s.cpu.regs; r.pc = 0x8000; r.sp = 0xFE00;
  for (let i = 0; i < 2e6 && r.pc !== PROVE.veloce.fine; i++) s.cpu.step();
  verifica(r.pc === PROVE.veloce.fine && r.bc === 0 && r.iy === (rom.reduce((a, b) => a + b, 0) & 0xFFFF), "nessuna cella sbagliata, somma della EEPROM giusta");
  verifica(r.hl === FIRMA_Z80, `firma dei conti ${r.hl.toString(16)}`);
  verifica(prima.every((v, i) => v === s.sram[0x200 + i]), "la RAM provata resta com'era");
}

// ------------------------------------------------------------------
console.log("\nProva 8: RST nel passo-passo");
{
  const rom = fs.readFileSync(path.join(QUI, "..", "firmware", "monitor.bin"));
  for (let op = 0xC7; op <= 0xFF; op += 8) {
    const s = new Scheda(Z80Lib); s.caricaEeprom(rom); s.accendi(); s.esegui(4.5);
    s.sram[0] = op; s.sram[1] = 0;
    s.premuti.add("RUN"); s.esegui(0.1); s.premuti.delete("RUN"); s.esegui(0.05);
    const d = s.testoDisplay(), err = /Err/i.test(d);
    verifica(op === 0xFF ? !err : err, `${hex(op)} (RST ${hex(op & 0x38)}h): "${d}"`);
  }
}

// ------------------------------------------------------------------
console.log("\nProva 9: assemblatore, casi delicati");
{
  const { assembla } = require("./assembler.js");
  const da = t => { const a = assembla(t); return a.errori.length ? "errore" : [...a.bin].map(b => hex(b)).join(" "); };
  // un numero o un'etichetta non devono diventare il registro E
  for (const t of ["inc 5", "ld 5,a", "out (c),3", "in 3,(c)", "ld f,3", "adc 5", "sub b,a", "sub a,b,c", "ld a,(3)+", "X: equ 5\n inc X", "defs 0x7FFFFFFF"]) verifica(da(t) === "errore", `«${t.replace("\n", " / ")}» rifiutato`);
  verifica(da("inc e") === "1C" && da("ld e,a") === "5F", "inc e / ld e,a");
  verifica(da("Q: jr Q") === "18 FE" && da("Q: djnz Q") === "10 FE" && da("Q: jr nz,Q") === "20 FE" && da("Q: jr c,Q") === "38 FE", "jr e djnz verso un'etichetta");
  // forme che z80asm accetta: la A scritta o sottintesa, parentesi che non sono un indirizzo, le due porte rare
  const uguali = {"sub a,b": "90", "and a,3": "E6 03", "or a,c": "B1", "xor a,(ix+3)": "DD AE 03", "cp a,(hl)": "BE", "sub a": "97", "add b": "80", "add 5": "C6 05",
    "ld a,(3)+(4)": "3E 07", "ld a,(3+4)": "3A 07 00", "ld a,((3)+(4))": "3A 07 00", "ld hl,(3)*(4)": "21 0C 00", "cp ')'": "FE 29", "in f,(c)": "ED 70", "out (c),0": "ED 71"};
  for (const [t, b] of Object.entries(uguali)) verifica(da(t) === b, `«${t}» = ${b}${da(t) === b ? "" : " invece di " + da(t)}`);
}

// ---------------------------------------------------------------------------
console.log("\nProva 10: prefissi DD e FD che non servono, come sullo Z80 vero");
{
  const fai = (byte, n) => {          // esegue n istruzioni dalla RAM e ridà la scheda
    const s = new Scheda(Z80Lib); s.caricaEeprom([0xC3, 0x00, 0x80]); s.accendi();
    byte.forEach((b, i) => s.writeMemory(0x8000 + i, b)); s.cpu.step(); s.cpu.regs.sp = 0xF000;
    for (let i = 0; i < n; i++) s.cpu.step(); return s;
  };
  let r = fai([0xDD, 0x06, 0x42], 1).cpu.regs; verifica(r.b === 0x42 && r.pc === 0x8003, "DD 06 42 = LD B,42h");
  r = fai([0xFD, 0x3E, 0x11, 0xDD, 0xC6, 0x22], 2).cpu.regs; verifica(r.a === 0x33 && r.pc === 0x8006, "FD 3E 11 / DD C6 22: A = 33h");
  r = fai([0xDD, 0xC3, 0x34, 0x92], 1).cpu.regs; verifica(r.pc === 0x9234, "DD C3 34 92 = JP 9234h");
  r = fai([0xDD, 0xFD, 0x21, 0x34, 0x12], 1).cpu.regs; verifica(r.iy === 0x1234 && r.ix !== 0x1234, "DD FD 21: vale l'ultimo prefisso (LD IY)");
  let s = new Scheda(Z80Lib), nonGestiti = 0; const log = console.log; console.log = t => { if (String(t).startsWith("Unhandled")) nonGestiti++; };
  for (const p of [0xDD, 0xFD]) for (let o = 0; o < 256; o++) if (o !== 0xCB && o !== 0xED && o !== 0xDD && o !== 0xFD) fai([p, o, 0, 0], 1);
  console.log = log; verifica(nonGestiti === 0, "nessun codice con prefisso resta senza istruzione");
  s = fai([0x01, 0x90, 0x5A, 0xED, 0x70], 2); verifica(s.cpu.regs.b === 0x5A && s.cpu.regs.c === 0x90 && s.cpu.regs.pc === 0x8005, "ED 70 (IN F,(C)): legge la porta, cambia solo i flag e lascia C com'era");
}

// ---------------------------------------------------------------------------
console.log("\nProva 11: un passo seguito subito da «non piu' a passi» non blocca i tasti");
{
  const { SchedinaSimulata } = require("./ponte.js");
  for (const attesa of [0, 10, 60]) {
    const v = new Scheda(Z80Lib); v.caricaEeprom(fs.readFileSync(path.join(QUI, "../firmware/monitor.bin"))); v.accendi(7);
    const t = new SchedinaSimulata(v, 25); t.suMessaggio = () => {}; t.apri(); let ora = 0;
    const vai = ms => { for (let i = 0; i < ms; i++) { v.esegui(0.001); t.tick(++ora); } };
    const manda = (m, ms) => { t.manda(m); vai(ms); };
    vai(200); manda("T05", 1500); manda("W8000 3E053D3D3DFF", 100); manda("M2", 100); manda("T10", 300);
    for (const k of "8000") manda("T0" + k, 300);
    manda("T14", 500); const aPassi = v.peek(0xFF56); manda("PFF", attesa); manda("M1", 3000);
    const seq = v.peek(0xFF57); manda("T10", 0); manda("T07", 3000);
    verifica(aPassi === 2 && v.peek(0xFF54) === 0 && ((v.peek(0xFF57) - seq) & 255) === 2, `cambio di modo ${attesa} ms dopo il passo: i due tasti dopo vengono presi`);
  }
}

console.log("\nProva 12: tempo giusto anche a velocita' ridotta (60 giri al secondo)");
for (const v of [1, 0.1, 0.001]) {
  const s = new Scheda(Z80Lib); s.caricaEeprom(fs.readFileSync(path.join(QUI, "../firmware/monitor.bin"))); s.accendi(7);
  for (let i = 0; i < 1200; i++) s.esegui(v / 60);
  const attesi = 20 * v * 4e6;
  verifica(Math.abs(s.tStateCount - attesi) < 30, `velocita' ${v}: ${s.tStateCount} cicli in 20 s (attesi ${Math.round(attesi)})`);
}

console.log("\nProva 13: assemblatore, numeri troppo grandi e casi trovati confrontandolo con z80asm");
{
  const { assembla } = require("./assembler.js");
  const h = r => Array.from(r.bin, b => hex(b)).join(" ");
  const avvisa = (src, byte) => { const r = assembla(src); verifica(!r.errori.length && r.avvisi && r.avvisi.length === 1 && r.avvisi[0].riga === 1 && h(r) === byte, `«${src.trim()}» = ${byte}, con un avviso`); };
  avvisa(" dw 70000", "70 11"); avvisa(" dw -40000", "C0 63"); avvisa(" defs 2,300", "2C 2C");
  const da = (src, byte) => { const r = assembla(src); verifica(!r.errori.length && h(r) === byte, `«${src.trim().replace(/\n/g, " / ")}» = ${byte}`); };
  const no = (src, perche) => { const r = assembla(src); verifica(r.errori.some(e => perche.test(e.msg)), `«${src.trim().replace(/\n/g, " / ")}» rifiutato`); };
for (const x of [" db", " dw", " defm", " ds", " db 1,", " dw 1,,2", " ld a,", " org", " ds 2,", "x: equ", " ld a,5+"]) no(x, /manca un numero o un nome/);   // un valore dimenticato si dice in italiano
    da(' defm "A  B"', "41 20 20 42"); da(' defb "a;  b",0', "61 3B 20 20 62 00"); da(' defb "a"+1', "62"); no(' defb "a"+"b"+300', /non sta in un byte/); da(' defb "a"-"b"+2', "01"); no(" defb 1,", /manca un numero o un nome/);
  no(" dw 1/0", /divisione per zero/); no(" db 5%0", /divisione per zero/); no("Z: equ 0\n dw 7/Z", /divisione per zero/); da(" db 6/Z\nZ: equ 2", "03");
  no(" ld a,toString", /non esiste/); da("constructor: jp constructor", "C3 00 00");
  da("A: equ B\nB: equ C\nC: equ 5\n db A", "05"); da(" defs N\nQUI: nop\n jp QUI\nN: equ 3", "00 00 00 00 C3 03 00"); da(" bit N,a\nQUI: jp QUI\nN: equ 1", "CB 4F C3 02 00"); no("A: equ B+1\nB: equ A", /dipende da se stesso/);
  { const r = assembla(" org 1\n db 1,2\n org 2\n db 9"); verifica(!r.errori.length && r.avvisi.length === 1 && r.avvisi[0].riga === 4, "codice scritto sopra altro codice: avviso"); }
  avvisa(' defm "però"', "70 65 72 F2"); avvisa(' ld a,"è"', "3E E8");       // il display conosce solo i codici ASCII
  for (const x of [" dw 65535", " dw -32768", " defs 2,255"]) { const r = assembla(x); verifica(!r.errori.length && r.avvisi && !r.avvisi.length, `«${x.trim()}» senza avvisi`); }
}

console.log("\nProva 14: registro R, contano solo i 7 bit bassi (il bit 7 cambia solo con LD R,A)");
for (const [a, atteso] of [[0x00, 0x02], [0x80, 0x82]]) {
  const s = new Scheda(Z80Lib); s.accendi(); s.sram.fill(0);
  [0x3E, a, 0xED, 0x4F].forEach((b, i) => s.eeprom[i] = b); s.eeprom.fill(0, 4);      // LD A,n / LD R,A / NOP...
  for (let i = 0; i < 132; i++) s.cpu.step();
  verifica(s.cpu.regs.r === atteso, `LD R,A con ${hex(a)} e 130 NOP: R = ${hex(s.cpu.regs.r)} (atteso ${hex(atteso)})`);
}

console.log("\nProva 15: RESET a meta' di un passo, e passo su HALT");
{
  const rom = fs.readFileSync(path.join(QUI, "..", "firmware", "monitor.bin"));
  const avvia = (riempi, codice, da = 0x8000) => {
    const s = new Scheda(Z80Lib); s.caricaEeprom(rom); s.accendi(3); if (riempi !== null) s.sram.fill(riempi);
    s.esegui(4.5); codice.forEach((b, i) => s.writeMemory(da + i, b)); return s;
  };
  const premi = (s, t, n = 0.1) => { s.premuti.add(t); s.esegui(n); s.premuti.delete(t); s.esegui(0.05); };
  const vedi = (s, n, da = 0x8000) => Array.from({length: n}, (_, i) => hex(s.readMemory(da + i))).join(" ");
  // istruzioni che non finiscono da sole: salto a se stesse, attesa di un tasto, ciclo stretto, salto indietro
  for (const [nome, c, dentro] of [["JR NZ,$", [0x20, 0xFE, 0x3E, 0x55], [0x8000, 0x8001]], ["CALL 0046 (TASTO)", [0xCD, 0x46, 0x00, 0x3E, 0x55], null]]) {
    const s = avvia(null, c), prima = vedi(s, c.length); premi(s, "RUN"); s.esegui(0.1);
    const durante = vedi(s, c.length), pc = s.cpu.regs.pc; s.reset(); s.esegui(4.5);
    verifica(durante !== prima && vedi(s, c.length) === prima && (!dentro || dentro.includes(pc)), `${nome}: durante il passo ${durante}, dopo RESET ${vedi(s, c.length)}`);
    verifica(s.peek(0xFF0C) === 0 && /^8000/.test(s.testoDisplay()), `   e il monitor riparte pulito: "${s.testoDisplay()}"`);
  }
  for (const [nome, c] of [["JR $", [0x18, 0xFE, 0x3E, 0x55]], ["JP $", [0xC3, 0x00, 0x80, 0x3E, 0x55]]]) {   // non finirebbero mai: «Err», e niente trappole
    const s = avvia(null, c), prima = vedi(s, c.length); premi(s, "RUN"); s.esegui(0.1);
    verifica(/^Err/i.test(s.testoDisplay()) && vedi(s, c.length) === prima, `${nome}: "${s.testoDisplay()}", il programma resta ${vedi(s, c.length)}`);
  }
  { // due trappole insieme: JP NZ mai finito perche' il RESET arriva subito dopo averle messe
    const c = [0xC2, 0x10, 0x80, 0x3E, 0x55], s = avvia(null, c); s.writeMemory(0x8010, 0x77); s.premuti.add("RUN"); s.esegui(0.02); s.premuti.delete("RUN");
    for (let i = 0; i < 4e6 && !(s.peek(0x8003) === 0xFF && s.peek(0x8010) === 0xFF); i++) s.cpu.step();
    const due = s.peek(0x8003) === 0xFF && s.peek(0x8010) === 0xFF; s.reset(); s.esegui(4.5);
    verifica(due && vedi(s, 5) === "C2 10 80 3E 55" && s.peek(0x8010) === 0x77, "JP NZ con due trappole: RESET le toglie tutte e due");
  }
  { // RESET dopo ognuna delle istruzioni con cui il monitor prepara il passo, le esegue e toglie le trappole
    const E = require("./assembler.js").assembla(fs.readFileSync(path.join(QUI, "..", "firmware", "monitor.asm"), "utf8")).etichette;
    for (const [nome, c] of [["LD A,n", [0x3E, 0x42, 0x06, 0x07]], ["JP NZ", [0xC2, 0x10, 0x80, 0x3E, 0x55]], ["LD A,n prima di un FF", [0x3E, 0x42, 0xFF]]]) {
      const s = avvia(null, c); s.writeMemory(0x8010, 0x77); const ram = Uint8Array.from(s.sram), regs = {...s.cpu.regs}, male = [];
      const riparti = () => { s.sram.set(ram); Object.assign(s.cpu.regs, regs, {pc: E.t_passo, sp: 0xFF00}); };
      let n = 0; for (riparti(); s.cpu.regs.pc !== E.principale && n < 5000; n++) s.cpu.step();
      for (let k = 0; k <= n; k++) {
        riparti(); for (let i = 0; i < k; i++) s.cpu.step(); const pc = s.cpu.regs.pc; s.reset(); for (let i = 0; i < 5000 && s.cpu.regs.pc !== E.max_init; i++) s.cpu.step();
        if (c.some((b, i) => s.peek(0x8000 + i) !== b) || s.peek(0x8010) !== 0x77) male.push(hex(pc, 4));
      }
      verifica(n < 5000 && !male.length, `${nome}: RESET in ognuno dei ${n} punti del passo, il programma resta intatto${male.length ? ": rovinato in " + male.join(" ") : ""}`);
    }
  }
  { // il programma riscrive la cella con la trappola: il suo valore non va perso
    const c = [0x32, 0x03, 0x80, 0x00, 0x00, 0x00], s = avvia(null, c); s.writeMemory(0xFF23, 0x21); premi(s, "RUN"); s.reset(); s.esegui(4.5);
    verifica(s.peek(0x8003) === 0x21, `cella della trappola riscritta dal programma: resta ${hex(s.peek(0x8003))}`);
  }
  for (const v of [0x00, 0x55, 0xFF]) {      // accensione con la RAM tutta uguale: niente firma, niente da rimettere
    const s = avvia(v, []); let tutte = true; for (let a = 0x8000; a < 0xFD00; a++) if (s.peek(a) !== v) tutte = false;
    premi(s, "ADDR"); verifica(tutte && /^8000/.test(s.testoDisplay()), `accensione con la RAM piena di ${hex(v)}: parte bene e non tocca i programmi`);
  }
  { // passo su HALT chiesto dalla schedina: il monitor lo rifiuta e lo Z80 resta acceso
    const { SchedinaSimulata } = require("./ponte.js"), v = avvia(null, [0x76, 0x00]);
    const t = new SchedinaSimulata(v, 25); t.suMessaggio = () => {}; t.apri(); let ora = 0;
    const manda = (m, ms) => { t.manda(m); for (let i = 0; i < ms; i++) { v.esegui(0.001); t.tick(++ora); } };
    manda("M2", 100); manda("T14", 600); const fermo = v.peek(0xFF56), n = v.peek(0xFF58); manda("PFF", 200);
    verifica(fermo === 2 && !v.haltAcceso && v.peek(0xFF59) === 1 && v.peek(0xFF58) === ((n + 1) & 255) && v.peek(0xFF56) === 2, "passo su HALT dalla schedina: rifiutato, lo Z80 non si blocca");
    manda("F", 300); verifica(v.testoDisplay().startsWith("PC."), `   e si torna al monitor senza RESET: "${v.testoDisplay()}"`);
  }
}

console.log("\nProva 16: firmware di prova dante.asm e dante.bin");
{
  const { assembla } = require("./assembler.js"), DIR = path.join(QUI, "..", "..", "firmware_di_esempi");
  const sorgente = fs.readFileSync(path.join(DIR, "dante.asm"), "utf8"), a = assembla(sorgente), bin = fs.readFileSync(path.join(DIR, "dante.bin"));
  verifica(!a.errori.length && !a.avvisi.length && Buffer.from(a.bin).equals(bin), `dante.asm e dante.bin sono lo stesso programma (${bin.length} byte)`);
  // il testo e la tabella presi dal binario: tolgo dal display una finestra alla volta e la confronto
  const E = a.etichette, frase = [...bin.slice(E.versi, bin.length - 1)], seg = c => bin[E.tabella + (c >= 0x61 ? c - 0x40 : c - 0x20)];
  const s = new Scheda(Z80Lib); s.caricaEeprom(bin); s.accendi(5);
  const viste = []; let prima = 0;
  while (viste.length < frase.length + 20 && s.tStateCount < 4e6 * 200) {
    s.cpu.step();
    if (s.cpu.regs.pc === E.attesa) { viste.push([0, 1, 2, 3, 4, 5].map(i => s.max.segmenti(i)).join()); if (viste.length === 2) prima = s.tStateCount; if (viste.length === 3) prima = (s.tStateCount - prima) / 4e6; }
  }
  const giro = frase.length - 5, attesa = k => frase.slice(k % giro, k % giro + 6).map(seg).join();
  verifica(viste.length === frase.length + 20 && viste.every((v, k) => v === attesa(k)), `${viste.length} finestre giuste: tutto il testo, poi si ricomincia`);
  verifica(prima > 0.24 && prima < 0.27, `una lettera ogni ${prima.toFixed(3)} secondi, un giro in ${Math.round(giro * prima)} secondi`);
  verifica(!s.max.avvisi.length && /Amor, ch'al cor gentil/.test(String.fromCharCode(...frase)), "comandi al MAX7219 sempre di 16 bit");
}

console.log("\nProva 17: ADDR tenuto premuto 1 s apre i registri, senza eseguire niente");
{
  const rom = fs.readFileSync(path.join(QUI, "..", "firmware", "monitor.bin")), s = new Scheda(Z80Lib); s.caricaEeprom(rom); s.accendi(3); s.esegui(4.5);
  const d = () => s.testoDisplay(), premi = (t, n = 0.06) => { s.premuti.add(t); s.esegui(n); const visto = d(); s.premuti.delete(t); s.esegui(0.06); return visto; };
  const scrivi = x => { for (const c of x) premi(c); }, salvati = () => Array.from({length: 24}, (_, i) => hex(s.readMemory(0xFF20 + i))).join("");
  premi("ADDR", 1.3); verifica(d() === "PC.8000", `appena accesa: "${d()}"`);
  [0x3E, 0x42, 0x06, 0x07, 0xFF].forEach((b, i) => s.writeMemory(0x8000 + i, b));
  premi("ADDR"); scrivi("8000"); premi("RUN"); verifica(d() === "PC.8002", `un passo: "${d()}"`);
  premi("ADDR"); scrivi("9000"); verifica(/^9000\./.test(d()), `si guarda un'altra cella: "${d()}"`);
  const prima = salvati(), ram = Buffer.from(s.sram.slice(0, 0x7E00)), giu = premi("ADDR", 1.3);
  verifica(giu === "PC.8002" && d() === "PC.8002", `ADDR tenuto: i registri compaiono col tasto ancora premuto ("${giu}") e restano ("${d()}")`);
  verifica(salvati() === prima && ram.equals(Buffer.from(s.sram.slice(0, 0x7E00))), "registri salvati e programma non cambiano");
  premi("NEXT"); verifica(d().startsWith("AF.42"), `NEXT: "${d()}"`);
  premi("ADDR", 1.3); verifica(d() === "PC.8002", `ADDR tenuto dai registri torna al PC: "${d()}"`);
  premi("RUN"); verifica(d() === "PC.8004" && s.readMemory(0xFF25) === 7, `RUN riprende dal PC: "${d()}"`);
  premi("ADDR"); verifica(d() === "8004.FF", `ADDR breve torna alla memoria: "${d()}"`);
  premi("DATA"); premi("ADDR", 0.8); verifica(d() === "8004.FF", `ADDR per 0,8 s è ancora una pressione breve: "${d()}"`);
  premi("DATA"); premi("ADDR", 1.3); verifica(d() === "PC.8004", `anche dal modo dato: "${d()}"`);
  premi("ADDR"); scrivi("0000"); premi("RUN"); const err = d(); premi("ADDR", 1.3); verifica(/^Err/.test(err) && d().startsWith("PC."), `anche dopo «Err»: "${d()}"`);
  // lo stesso tasto mandato dalla schedina ESP32
  premi("ADDR"); const seq = s.peek(0xFF57); s.writeMemory(0xFF55, 22); s.writeMemory(0xFF54, 1); s.esegui(0.1);
  verifica(d().startsWith("PC.") && s.peek(0xFF57) === ((seq + 1) & 255) && s.peek(0xFF60 + (seq & 15)) === 22, `dalla schedina (codice 22): "${d()}"`);
}

console.log("\nProva 18: il passo non mette trappole nella memoria del monitor");
{
  // RET Z che non torna: sullo stack, ancora vuoto, può esserci qualunque numero, anche l'indirizzo di una variabile del monitor
  const rom = fs.readFileSync(path.join(QUI, "..", "firmware", "monitor.bin")), s = new Scheda(Z80Lib); s.caricaEeprom(rom); s.accendi(3); s.esegui(4.5);
  const ram = Uint8Array.from(s.sram), regs = {...s.cpu.regs}, male = [];
  for (let a = 0xFE00; a <= 0xFFFF; a++) {
    s.sram.set(ram); Object.assign(s.cpu.regs, regs); [0xC8, 0x3E, 0x55, 0xFF].forEach((b, i) => s.writeMemory(0x8000 + i, b));
    s.writeMemory(0xFE00, a & 255); s.writeMemory(0xFE01, a >> 8);
    s.premuti.add("RUN"); s.esegui(0.05); s.premuti.delete("RUN"); s.esegui(0.04);
    if (s.testoDisplay() !== "PC.8001" || [0xC8, 0x3E, 0x55, 0xFF].some((b, i) => s.sram[i] !== b)) male.push(hex(a, 4));
  }
  verifica(!male.length, `RET Z con ognuno dei 512 indirizzi da FE00 a FFFF sullo stack${male.length ? ": sbagliati " + male.join(" ") : ""}`);
}

console.log("\nProva 19: un passo del monitor fa le stesse cose dell'istruzione eseguita da sola");
{
  const { assembla } = require("./assembler.js"), rom = fs.readFileSync(path.join(QUI, "..", "firmware", "monitor.bin"));
  const a = assembla(fs.readFileSync(path.join(QUI, "..", "firmware", "monitor.asm"), "utf8")), E = a.etichette;
  verifica(Buffer.from(a.bin).equals(rom), "monitor.asm e monitor.bin sono lo stesso programma");
  const REG = ["pc", "af", "bc", "de", "hl", "sp", "ix", "iy", "afPrime", "bcPrime", "dePrime", "hlPrime"];
  let seme = 2024; const caso = n => { seme = (Math.imul(seme, 1103515245) + 12345) >>> 0; return (seme >>> 8) % n; };
  const s = new Scheda(Z80Lib), r = new Scheda(Z80Lib); for (const x of [s, r]) { x.caricaEeprom(rom); x.accendi(1); } s.esegui(4.6);
  const base = Uint8Array.from(s.sram), male = []; let fatti = 0, rifiutati = 0;
  const metti = (a, v) => { s.writeMemory(a, v & 255); s.writeMemory(a + 1, v >> 8); };
  const prova = (cod, volte) => { for (let k = 0; k < volte; k++) {
    const PC = 0x9000 + caso(256), j = cod[0] === 0xDD || cod[0] === 0xFD ? 1 : 0, o = cod[j], v = {}; s.sram.set(base);
    for (let i = 0; i < 6; i++) s.writeMemory(PC + i, cod[i] ?? caso(256));
    for (const x of REG) v[x] = 0x8100 + caso(0x5C00); v.pc = PC; v.sp = 0xE000 + caso(0x1000); v.af = caso(65536);
    if (cod[0] === 0xED && cod[1] >= 0xB0) { v.bc = cod[1] & 2 ? caso(20) + 1 << 8 : caso(20) + 1; v.hl = 0xA000; v.de = 0xB000; }
    metti(v.sp, 0x8000 + caso(0x7D00));                                   // indirizzo di ritorno per RET
    if (o === 0x31) metti(PC + j + 1, 0xC000 + caso(0x1000));             // LD SP: lo stack resta in RAM
    if (cod[0] === 0xED && cod[1] === 0x7B) { metti(PC + 2, 0xB000); metti(0xB000, 0xC000 + caso(0x1000)); }
    if (o === 0xC3 || o === 0xCD || (o & 0xC7) === 0xC2 || (o & 0xC7) === 0xC4) metti(PC + j + 1, 0xA000 + caso(0x4000));
    if (o === 0x18 || o === 0x10 || (o & 0xE7) === 0x20) s.writeMemory(PC + j + 1, 5 + caso(110));   // JR in avanti: su se stessa non finirebbe
    REG.forEach((x, i) => metti(0xFF20 + 2 * i, v[x])); s.writeMemory(0xFF0A, 2); s.writeMemory(0xFF0C, 0);
    r.sram.set(s.sram); r.latch = 0x1F; for (const x of REG) r.cpu.regs[x] = v[x]; r.cpu.regs.halted = 0;
    const prima = Uint8Array.from(s.sram), nome = cod.map(x => x === undefined ? "d" : hex(x)).join(" ");
    let n = 0; do r.cpu.step(); while (r.cpu.regs.pc === PC && ++n < 300);
    s.cpu.regs.pc = E.t_passo; s.cpu.regs.sp = 0xFF00; s.cpu.regs.halted = 0;
    for (n = 0; n < 60000 && s.cpu.regs.pc !== E.principale && s.cpu.regs.pc !== E.pr_tasto; n++) s.cpu.step();
    if (s.cpu.regs.pc === E.pr_tasto) {                                   // «Err» o «HALt»: solo per HALT, RST e prefissi doppi
      rifiutati++; if (!(o === 0x76 || (o & 0xC7) === 0xC7 && o !== 0xFF || j && (o === 0xDD || o === 0xFD)) || prima.some((b, i) => i < 0x7E00 && b !== s.sram[i])) male.push(nome + " rifiutata"); continue; }
    fatti++; const w = a => s.peek(a) | s.peek(a + 1) << 8, sp = [v.sp, r.cpu.regs.sp], bit = cod[0] === 0xCB && (cod[1] & 0xC7) === 0x46 ? 0xFFD7 : 0xFFFF,
      dif = REG.filter((x, i) => (w(0xFF20 + 2 * i) ^ r.cpu.regs[x]) & (x === "af" ? bit : 0xFFFF));   // BIT n,(HL): i bit 3 e 5 dei flag, non documentati, dipendono da un registro nascosto
    for (let i = 0; i < 0x7E00; i++) if (s.sram[i] !== r.sram[i] && !sp.some(p => 0x8000 + i >= p - 6 && 0x8000 + i < p)) dif.push(hex(0x8000 + i, 4));
    if (dif.length || s.cpu.regs.pc !== E.principale) male.push(`${nome}: ${dif.slice(0, 4).join(" ")}`);
  } };
  const log = console.log; console.log = t => { if (!String(t).startsWith("Unhandled")) log(t); };
  for (let o = 0; o < 256; o++) {
    if (![0xCB, 0xDD, 0xED, 0xFD, 0xFF].includes(o)) prova([o], 6);       // FF è la fine del programma: vedi Prova 8
    prova([0xCB, o], 2); if (o !== 0x4F && o !== 0x5F) prova([0xED, o], 3);  // il registro R conta i cicli: non può essere uguale
    for (const p of [0xDD, 0xFD]) { if (o !== 0xCB && o !== 0xED && o !== 0xFF) prova([p, o], 3); prova([p, 0xCB, undefined, o], 1); }
  }
  console.log = log;
  verifica(!male.length, `${fatti} passi uguali, ${rifiutati} rifiutati come si deve${male.length ? "; diversi: " + male.slice(0, 8).join(" | ") : ""}`);
}

console.log("\nProva 20: registri in tempo reale (DATA mentre guardi i registri)");
{
  const rom = fs.readFileSync(path.join(QUI, "..", "firmware", "monitor.bin")), w = (s, a) => s.peek(a) | s.peek(a + 1) << 8;
  const avvia = codice => { const s = new Scheda(Z80Lib); s.caricaEeprom(rom); s.accendi(3); s.esegui(4.5); codice.forEach((b, i) => s.writeMemory(0x8000 + i, b)); return s; };
  const premi = (s, t, n = 0.06) => { s.premuti.add(t); s.esegui(n); s.premuti.delete(t); s.esegui(0.05); }, d = s => s.testoDisplay();
  const intatto = (s, c) => c.every((b, i) => s.peek(0x8000 + i) === b);
  { // conta: LD A,0 / LD B,3 / giro: INC A / DJNZ giro / FF
    const c = [0x3E, 0x00, 0x06, 0x03, 0x3C, 0x10, 0xFD, 0xFF], s = avvia(c), visti = [];
    premi(s, "ADDR", 1.3); premi(s, "NEXT"); premi(s, "DATA"); verifica(d(s).startsWith("AF.") && s.peek(0xFF15) === 1, `DATA avvia, il registro resta quello: "${d(s)}"`);
    let t0 = 0, t1 = 0, pc = w(s, 0xFF20);
    for (let i = 0; i < 800; i++) { s.esegui(0.01); const x = d(s); if (visti.at(-1) !== x) visti.push(x); if (w(s, 0xFF20) !== pc) { pc = w(s, 0xFF20); t0 = t0 || i; if (!t1 && i > t0) t1 = i; } }
    const a = visti.filter(x => x.startsWith("AF.")).map(x => x.slice(3, 5)).filter((x, i, v) => x !== v[i - 1]).join(" ");
    verifica(a === "00 01 02 03", `il registro A cambia sotto gli occhi: ${a}`);
    verifica(t1 - t0 >= 48 && t1 - t0 <= 60, `un'istruzione ogni ${(t1 - t0) / 100} secondi`);
    verifica(visti.some(x => /^F.nE/i.test(x)) && visti.at(-1).startsWith("AF.03") && s.peek(0xFF15) === 0, `alla fine: "${visti.at(-2)}" e poi "${visti.at(-1)}"`);
    verifica(w(s, 0xFF20) === 0x8007 && intatto(s, c), "il PC è sul byte FF, il programma è intatto");
    premi(s, "DATA"); s.esegui(0.8); verifica(/^F.nE/i.test(d(s)), "DATA a programma finito: lo dice di nuovo"); s.esegui(1.5); verifica(d(s).startsWith("AF."), "e torna il registro");
  }
  const LUNGO = [0x06, 0x00, 0x04, 0x18, 0xFD];                    // LD B,0 / giro: INC B / JR giro: non finisce mai
  const corre = () => { const s = avvia(LUNGO); premi(s, "ADDR", 1.3); premi(s, "NEXT"); premi(s, "NEXT"); premi(s, "DATA"); s.esegui(2.4); return s; };
  const fermo = s => { const a = w(s, 0xFF24), p = w(s, 0xFF20); s.esegui(1.5); return a === w(s, 0xFF24) && p === w(s, 0xFF20) && s.peek(0xFF15) === 0 && intatto(s, LUNGO); };
  { const s = corre(); premi(s, "NEXT"); const n = d(s), b = s.peek(0xFF25); s.esegui(2.2); verifica(n.startsWith("dE.") && d(s).startsWith("dE.") && s.peek(0xFF25) > b, `NEXT cambia registro e non ferma: "${n}", B da ${b} a ${s.peek(0xFF25)}`);
    premi(s, "5"); s.esegui(0.7); verifica(s.peek(0xFF15) === 1 && d(s).startsWith("dE."), "la cifra 5 non ferma niente");
    s.premuti.add("DATA"); s.esegui(1.3); const luce = d(s); s.premuti.delete("DATA"); s.esegui(0.8); verifica(/^Lu/i.test(luce) && s.peek(0xFF15) === 1 && d(s).startsWith("dE."), `DATA tenuto cambia la luce ("${luce}") e poi si continua`);
    premi(s, "DATA"); verifica(fermo(s) && d(s).startsWith("dE."), `DATA ferma: "${d(s)}"`); const b2 = s.peek(0xFF25); premi(s, "DATA"); s.esegui(2.2); verifica(s.peek(0xFF25) > b2, "DATA riprende da lì"); }
  { const s = corre(), p = w(s, 0xFF20); premi(s, "RUN"); verifica(w(s, 0xFF20) !== p && d(s).startsWith("PC.") && fermo(s), `RUN ferma e fa un passo: "${d(s)}"`); }
  { const s = corre(); premi(s, "ADDR"); verifica(/^800[2-4]\./.test(d(s)) && fermo(s), `ADDR torna alla memoria: "${d(s)}"`); premi(s, "DATA"); s.esegui(1); verifica(s.peek(0xFF0A) === 1 && s.peek(0xFF15) === 0, "e nella memoria DATA scrive il byte, come sempre"); }
  { const s = corre(); premi(s, "ADDR", 1.3); verifica(d(s).startsWith("PC.") && fermo(s), "ADDR tenuto torna al PC e ferma"); }
  { const s = corre(); premi(s, "RUN", 1.4); s.esegui(0.2); const pc = s.cpu.regs.pc; verifica(pc >= 0x8002 && pc < 0x8005 && s.peek(0xFF15) === 0, "RUN tenuto: a piena velocità"); }
  { const s = corre(); s.reset(); s.esegui(4.5); verifica(s.peek(0xFF15) === 0 && /^8000/.test(d(s)) && intatto(s, LUNGO), "RESET lo spegne e il programma resta"); }
  for (const [nome, c, scritta] of [["HALT", [0x00, 0x76], /^HALt/i], ["JR $", [0x00, 0x18, 0xFE], /^Err/], ["RST 10", [0x00, 0xD7], /^Err/]]) {
    const s = avvia(c); premi(s, "ADDR", 1.3); premi(s, "DATA"); s.esegui(2); const x = d(s); s.esegui(1); verifica(scritta.test(x) && d(s) === x && s.peek(0xFF15) === 0 && !s.haltAcceso && intatto(s, c), `${nome}: "${x}", e si ferma`); }
  { // un programma che aspetta un tasto: CALL TASTO / LD B,A / FF
    const s = avvia([0xCD, 0x46, 0x00, 0x47, 0xFF]); premi(s, "ADDR", 1.3); premi(s, "DATA"); s.esegui(1); premi(s, "7"); s.esegui(3); verifica(s.peek(0xFF25) === 7 && w(s, 0xFF20) === 0x8004, "il tasto chiesto dal programma arriva a lui"); }
  { // collegata: senza il via dell'emulatore non si muove, con il codice 23 fa un passo
    const s = avvia(LUNGO); premi(s, "ADDR", 1.3); s.writeMemory(0xFF53, 1); premi(s, "DATA"); s.esegui(2); const p = w(s, 0xFF20), q = s.peek(0xFF57);
    s.writeMemory(0xFF55, 23); s.writeMemory(0xFF54, 1); s.esegui(0.1); verifica(p === 0x8000 && w(s, 0xFF20) === 0x8002 && s.peek(0xFF57) === ((q + 1) & 255), "collegata all'emulatore: un passo solo quando arriva il via"); }
  for (const [t, n, scritta] of [["ADDR", 0.06, /^800[2-4]\./], ["ADDR", 1.3, /^PC\./], ["DATA", 0.06, /^PC\./], ["RUN", 0.06, /^PC\./]]) {   // il via partito un attimo prima del tasto che ferma
    const s = avvia(LUNGO); premi(s, "ADDR", 1.3); s.writeMemory(0xFF53, 1); premi(s, "DATA"); s.writeMemory(0xFF55, 23); s.writeMemory(0xFF54, 1); s.esegui(0.1);
    premi(s, t, n); const p = w(s, 0xFF20), prima = d(s); s.writeMemory(0xFF55, 23); s.writeMemory(0xFF54, 1); s.esegui(0.1);
    verifica(scritta.test(prima) && d(s) === prima && w(s, 0xFF20) === p && s.peek(0xFF54) === 0, `collegata, ${t}${n > 1 ? " tenuto" : ""} ferma: un via arrivato in ritardo non fa niente ("${prima}", poi "${d(s)}")`); }
}

console.log("\nProva 21: NEXT tenuto premuto 1 s torna indietro");
{
  const rom = fs.readFileSync(path.join(QUI, "..", "firmware", "monitor.bin")), s = new Scheda(Z80Lib); s.caricaEeprom(rom); s.accendi(3); s.esegui(4.5);
  const d = () => s.testoDisplay(), premi = (t, n = 0.06) => { s.premuti.add(t); s.esegui(n); const visto = d(); s.premuti.delete(t); s.esegui(0.06); return visto; }, scrivi = x => { for (const c of x) premi(c); };
  premi("ADDR"); scrivi("8000"); premi("DATA"); scrivi("3E"); premi("NEXT"); scrivi("41"); premi("NEXT"); scrivi("FF");
  const giu = premi("NEXT", 1.3); verifica(giu === d() && d() === "800141.", `cella prima, già col tasto premuto: "${giu}", poi "${d()}"`);
  scrivi("42"); verifica(s.peek(0x8001) === 0x42 && s.peek(0x8000) === 0x3E && s.peek(0x8002) === 0xFF, "si corregge il byte sbagliato, gli altri restano");
  premi("NEXT", 0.8); verifica(/^8002/.test(d()), `per 0,8 s è ancora una pressione breve: "${d()}"`);
  premi("NEXT", 3); verifica(/^8001/.test(d()), `tenuto 3 s: indietro di una sola cella: "${d()}"`);
  premi("ADDR"); scrivi("8000"); premi("NEXT", 1.3); verifica(/^7FFF\./.test(d()), `da 8000 si torna a 7FFF, restando sull'indirizzo: "${d()}"`);
  scrivi("0000"); premi("NEXT", 1.3); verifica(/^FFFF\./.test(d()), `da 0000 a FFFF: "${d()}"`);
  premi("ADDR", 1.3); const giri = []; for (let i = 0; i < 12; i++) { premi("NEXT", 1.3); giri.push(s.peek(0xFF0B)); }
  verifica(giri.join() === "11,10,9,8,7,6,5,4,3,2,1,0" && d().startsWith("PC."), `nei registri: ${giri.join(" ")}`);
  const salvati = Array.from({length: 24}, (_, i) => s.peek(0xFF20 + i)).join(); premi("NEXT", 1.3); verifica(salvati === Array.from({length: 24}, (_, i) => s.peek(0xFF20 + i)).join(), "i registri del programma non cambiano");
  premi("ADDR"); scrivi("9005"); const seq = s.peek(0xFF57); s.writeMemory(0xFF55, 24); s.writeMemory(0xFF54, 1); s.esegui(0.1);
  verifica(/^9004\./.test(d()) && s.peek(0xFF57) === ((seq + 1) & 255) && s.peek(0xFF60 + (seq & 15)) === 24, `dalla schedina (codice 24): "${d()}"`);
}

console.log("\nProva 22: i tasti 0-9 scelgono la velocita' del tempo reale");
{
  const rom = fs.readFileSync(path.join(QUI, "..", "firmware", "monitor.bin")), w = (s, a) => s.peek(a) | s.peek(a + 1) << 8, PROG = [0x06, 0x00, 0x04, 0x18, 0xFD];
  const avvia = () => { const s = new Scheda(Z80Lib); s.caricaEeprom(rom); s.accendi(3); s.esegui(4.5); PROG.forEach((b, i) => s.writeMemory(0x8000 + i, b)); return s; };
  const premi = (s, t, n = 0.06) => { s.premuti.add(t); s.esegui(n); s.premuti.delete(t); s.esegui(0.05); };
  const passo = s => { const n = []; let pc = w(s, 0xFF20), t = 0; while (n.length < 3 && t < 900) { s.esegui(0.01); t++; if (w(s, 0xFF20) !== pc) { pc = w(s, 0xFF20); n.push(t); } } return (n[2] - n[1]) / 100; };
  const ATTESI = {1: 2.5, 2: 2, 3: 1.5, 4: 1, 5: .5, 6: .35, 7: .2, 8: .1, 9: .05, 0: .5};
  { const s = avvia(); premi(s, "ADDR", 1.3); premi(s, "NEXT"); premi(s, "DATA"); const misure = [];
    for (const k of "1234567890") { premi(s, k); const x = passo(s); misure.push(k + "=" + x); if (Math.abs(x - ATTESI[k]) > .02 + ATTESI[k] * .12) misure.push("SBAGLIATO"); }
    verifica(!misure.includes("SBAGLIATO") && s.peek(0xFF15) === 1 && s.testoDisplay().startsWith("AF."), `secondi per istruzione: ${misure.join(" ")}, senza fermarsi`); }
  { const s = avvia(); premi(s, "ADDR", 1.3); premi(s, "3"); verifica(/^UEL {2}3$/i.test(s.testoDisplay()) && w(s, 0xFF20) === 0x8000 && s.peek(0xFF15) === 0, `da fermi: "${s.testoDisplay()}", e il programma non parte`);
    premi(s, "NEXT"); verifica(s.testoDisplay().startsWith("AF."), `poi NEXT funziona subito: "${s.testoDisplay()}"`); premi(s, "DATA"); const x = passo(s); verifica(Math.abs(x - 1.5) < .2, `e parte alla velocità scelta: ${x} s`);
    const r = s.peek(0xFF17); for (const k of "ABCDEF") premi(s, k); verifica(s.peek(0xFF17) === r && s.peek(0xFF15) === 1, "le lettere non fanno niente");
    premi(s, "ADDR"); for (const k of "9000") premi(s, k); verifica(/^9000/.test(s.testoDisplay()) && s.peek(0xFF17) === r, "nella memoria le cifre scrivono come sempre");
    s.reset(); s.esegui(4.5); verifica(s.peek(0xFF17) === 50 && PROG.every((b, i) => s.peek(0x8000 + i) === b), "RESET rimette la velocità di partenza"); }
}

console.log("\nProva 23: il servizio RISULTATO (003Dh)");
{
  const rom = fs.readFileSync(path.join(QUI, "..", "firmware", "monitor.bin"));
  const s = new Scheda(Z80Lib); s.caricaEeprom(rom); s.accendi(); s.esegui(5);
  // CALL 003D e poi HALT; con un tasto premuto si arriva subito al numero fermo
  const chiama = (hl, a, de = 0, salta = true) => {
    [0xCD, 0x3D, 0x00, 0x76].forEach((b, i) => s.poke(0x8000 + i, b));
    const r = s.cpu.regs; r.halted = false; r.iff1 = r.iff2 = 0; r.pc = 0x8000; r.sp = 0xFE00; r.hl = hl; r.a = a; r.de = de; r.bc = 0x1234; r.ix = 0x5678; r.iy = 0x9ABC;
    if (salta) s.premuti.add("1"); const visti = [], t0 = s.tStateCount;
    while (!r.halted && s.tStateCount - t0 < 4e6 * 20) { s.cpu.step(); const x = s.testoDisplay(); if (s.cpu.regs.pc < 0x8000 && !salta && x !== visti[visti.length - 1] && s.peek(0xFF00) !== undefined) visti.push(x); }
    s.premuti.clear();
    return {fermo: s.testoDisplay(), visti, secondi: (s.tStateCount - t0) / 4e6, intatti: r.halted && r.hl === hl && r.de === de && r.bc === 0x1234 && r.a === a && r.ix === 0x5678 && r.iy === 0x9ABC && r.sp === 0xFE00};
  };
  // «= 42» a destra; da 5 cifre in su senza spazio, e se sono di più le prime 5 (il punto sta insieme alla sua cifra)
  const atteso = x => { const c = x.match(/[-\d]\.?/g); return " ".repeat(Math.max(0, 4 - c.length)) + (c.length < 5 ? "= " : "=") + c.slice(0, 5).join(""); };
  const divisione = (a, b) => { let x = String(Math.floor(a / b)), r = a % b; if (r) x += "."; for (let i = 0; r && i < 8; i++) { x += Math.floor(r * 10 / b); r = r * 10 % b; } return x; };
  let no = [], n = 0;
  const prova = (x, hl, a, de) => { n++; const q = chiama(hl, a, de); if (q.fermo !== atteso(x) || !q.intatti) no.push(`${x}: "${q.fermo}"${q.intatti ? "" : ", registri cambiati"}`); };
  for (let v = 0; v < 65536; v += v < 1100 ? 1 : 97) prova(String(v), v, 0);
  for (const v of [9999, 10000, 10001, 60000, 65025, 65535]) prova(String(v), v, 0);
  verifica(!no.length, `numeri interi: ${n} provati ${no.slice(0, 3)}`); no = []; n = 0;
  for (let v = -300; v <= 300; v++) prova(String(v), v & 0xFFFF, 1); prova("-32768", 0x8000, 1); prova("32767", 0x7FFF, 1);
  verifica(!no.length, `numeri con segno: ${n} provati ${no.slice(0, 3)}`); no = []; n = 0;
  for (let b = 1; b < 256; b++) for (const a of [0, 1, b - 1, b, 100, 200, 254, 255]) prova(divisione(a, b), Math.floor(a / b), 2, (a % b) << 8 | b);
  verifica(!no.length, `divisioni con la virgola: ${n} provate ${no.slice(0, 3)}`);
  verifica(chiama(7, 2, 0x0500).fermo === "   = 7", "divisore zero: non si blocca, mostra la parte intera");
  const corto = chiama(42, 0, 0, false), lungo = chiama(14, 2, 0x0207, false);
  const dopo = (v, x) => v.visti.includes(x);
  // un'istruzione alla volta: il monitor scrive PC sopra al risultato, e mentre si aspetta il tasto il risultato torna
  { const p = (t, d = .05) => { s.premuti.add(t); s.esegui(d); s.premuti.delete(t); s.esegui(.06); }, metti = b => { s.reset(); s.esegui(5); b.forEach((x, i) => s.poke(0x8000 + i, x)); p("ADDR"); for (const c of "8000") p(c); };
    metti([0x21, 42, 0, 0x3E, 0, 0xCD, 0x3D, 0, 0xCD, 0x46, 0, 0xCD, 0x46, 0, 0xFF]); const v = []; for (let i = 0; i < 4; i++) { p("RUN"); v.push(s.testoDisplay()); } p("1"); v.push(s.testoDisplay());
    verifica(v.join() === "PC.8003,PC.8005,PC.8008,  = 42,PC.800b", `un passo alla volta: ${v.join(" | ")}`);
    metti([0xCD, 0x46, 0, 0xFF]); p("RUN"); verifica(s.testoDisplay() === "8000Cd" || !/=/.test(s.testoDisplay()), `in un programma nuovo il risultato di prima non torna: "${s.testoDisplay()}"`); }
  verifica(corto.fermo === "  = 42" && corto.secondi < 0.1, `un numero corto compare subito: "${corto.fermo}"`);
  verifica(dopo(lungo, "     =") && dopo(lungo, "571428") && lungo.fermo === "=14.285", `14.28571428 scorre per intero, poi resta l'inizio (${lungo.secondi.toFixed(1)} s)`);
}

console.log(falliti ? `\n${falliti} verifiche NON riuscite` : "\nTutte le verifiche riuscite.");
process.exit(falliti ? 1 : 0);
