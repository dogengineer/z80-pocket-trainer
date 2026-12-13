#!/usr/bin/env node
/*
 * prova.js - prove automatiche della scheda emulata (serve Node.js 18 o piu')
 *
 *   node sim/emulatore/prova.js
 *
 * Prova 1: il programma d'esempio della guida (3E 42 32 00 90 76)
 * Prova 2: il firmware di collaudo sim/firmware/test_scheda.bin
 * Prova 3: lo stesso firmware con un guasto simulato nella SRAM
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

console.log(falliti ? `\n${falliti} verifiche NON riuscite` : "\nTutte le verifiche riuscite.");
process.exit(falliti ? 1 : 0);
