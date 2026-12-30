/*
 * scheda.js - modello digitale dello Z80 Pocket Trainer rev. B
 *
 * Ogni parte segue i collegamenti dello schema (vedi sim/verifica_netlist.py,
 * che controlla che la netlist sia proprio questa):
 *
 *   U1 Z80 a 4 MHz (quarzo Y1)        -> core Z80 di z80-emulator (MIT)
 *   U5A 74HCT139: /MREQ + A15         -> A15=0 EEPROM U2, A15=1 SRAM U3
 *   U2 EEPROM 0000-7FFF, /WE tirato a +5V da R18 -> per lo Z80 e' sola lettura
 *   U3 SRAM   8000-FFFF               -> contenuto casuale all'accensione
 *   U5B 74HCT139: /IORQ + /RD + /WR   -> nessun indirizzo: ogni porta va bene
 *   U6 74HCT273 (OUT)                 -> D0-D4 righe, D5 DIN, D6 CLK, D7 LOAD
 *                                        azzerato da /RESET (pin /MR)
 *   U7 74HCT244 (IN)                  -> D0-D3 colonne, D4-D7 = 0
 *   SW1-SW20 + diodi D1-D5            -> matrice 5 righe x 4 colonne
 *   U8 MAX7219 + DS1..DS6             -> DIG0 = DS1 (a sinistra) ... DIG5 = DS6
 *   U4 74HCT14 pin 9->8               -> LED HALT acceso quando /HALT e' basso
 *
 * Funziona sia nel browser (script normale) sia in Node.js.
 */
(function (root) {
  "use strict";

  const CLOCK_HZ = 4000000;

  // Tasti: [riga = uscita Q del 273][colonna = bit letto con IN]
  const TASTI = [
    ["0", "1", "2", "3"],
    ["4", "5", "6", "7"],
    ["8", "9", "A", "B"],
    ["C", "D", "E", "F"],
    ["ADDR", "DATA", "NEXT", "RUN"],
  ];

  // Font "Code B" del MAX7219 (registro decode mode): 0-9 - E H L P spazio
  const CODE_B = [0x7E, 0x30, 0x6D, 0x79, 0x33, 0x5B, 0x5F, 0x70,
                  0x7F, 0x7B, 0x01, 0x4F, 0x37, 0x0E, 0x67, 0x00];

  class MAX7219 {
    constructor() { this.accensione(); }
    // Stato del datasheet all'accensione: shutdown, display test spento
    accensione() {
      this.shift = 0;
      this.cifre = new Array(8).fill(0);
      this.decode = 0;
      this.intensita = 0;
      this.scanLimit = 0;
      this.shutdown = true;
      this.test = false;
      this.clk = 0;
      this.load = 0;
      this.comandi = 0;
      this.bitDaLoad = 0;
      this.avvisi = [];
    }
    // Livelli dei tre piedini (dalle uscite Q5-Q7 del 273)
    piedini(din, clk, load) {
      if (clk && !this.clk) {              // fronte di salita di CLK
        this.shift = ((this.shift << 1) | din) & 0xFFFF;
        this.bitDaLoad++;
      }
      if (load && !this.load) this.memorizza(); // fronte di salita di LOAD
      this.clk = clk;
      this.load = load;
    }
    memorizza() {
      if (this.bitDaLoad !== 16 && this.avvisi.length < 20) {
        this.avvisi.push(`LOAD dopo ${this.bitDaLoad} bit invece di 16`);
      }
      this.bitDaLoad = 0;
      this.comandi++;
      const reg = (this.shift >> 8) & 0x0F;
      const dato = this.shift & 0xFF;
      if (reg >= 1 && reg <= 8) this.cifre[reg - 1] = dato;
      else if (reg === 0x9) this.decode = dato;
      else if (reg === 0xA) this.intensita = dato & 0x0F;
      else if (reg === 0xB) this.scanLimit = dato & 0x07;
      else if (reg === 0xC) this.shutdown = (dato & 1) === 0;
      else if (reg === 0xF) this.test = (dato & 1) === 1;
    }
    // Segmenti accesi della cifra i (bit 7..0 = DP A B C D E F G)
    segmenti(i) {
      if (this.test) return 0xFF;
      if (this.shutdown || i > this.scanLimit) return 0;
      const d = this.cifre[i];
      if (this.decode & (1 << i)) return CODE_B[d & 0x0F] | (d & 0x80);
      return d;
    }
  }

  // Generatore pseudo-casuale ripetibile (contenuto SRAM all'accensione)
  function casuale(seme) {
    let s = seme >>> 0 || 1;
    return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) & 0xFF; };
  }

  class Scheda {
    constructor(Z80Lib) {
      this.eeprom = new Uint8Array(0x8000).fill(0xFF); // EEPROM vergine = FF
      this.sram = new Uint8Array(0x8000);
      this.max = new MAX7219();
      this.premuti = new Set();      // tasti tenuti premuti, es. "A", "RUN"
      this.tStateCount = 0;           // richiesto dall'interfaccia Hal
      this.cpu = new Z80Lib.Z80(this);
      // per i «segnali dal vivo»: quanti cicli di bus di ogni tipo (0 M1, 1 lettura, 2 scrittura,
      // 3 IN, 4 OUT, 5 accessi alla RAM) e, se attiva, la traccia degli ultimi cicli
      this.conta = new Float64Array(6);
      this.traccia = null;
      this.m1 = false;
      // guasto simulato (null = nessuno): {cella, bit} bit bloccato a 1, {dato: n} linea Dn staccata,
      // {indirizzo: n} linea An staccata, {muta: true} il chip non risponde, {lenta} cella che sbaglia solo a 4 MHz,
      // {tasto: "7"} tasto che non fa contatto, {cifra: n} cifra del display spenta (da 0)
      this.guasto = null;
      const passo = this.cpu.step.bind(this.cpu);
      // contano solo i cicli fatti dallo Z80 (non le letture dell'interfaccia per mostrare la memoria)
      this.dentro = false;
      this.cpu.step = () => { this.m1 = true; this.dentro = true; try { return passo(); } finally { this.dentro = false; } };
      this.accendi();
    }

    // traccia degli ultimi n cicli di bus (per l'analizzatore logico); null = spenta
    tracciaBus(n) {
      this.traccia = n ? {t: new Uint8Array(n), a: new Uint16Array(n), v: new Uint8Array(n), ts: new Float64Array(n), n: 0, N: n} : null;
    }
    ciclo(t, a, v) {
      if (!this.dentro) return;
      this.conta[t]++;
      const r = this.traccia;
      if (r) { const i = r.n++ % r.N; r.t[i] = t; r.a[i] = a; r.v[i] = v; r.ts[i] = this.tStateCount; }
    }

    // --- caricamento del programma nella EEPROM (come col programmatore) ---
    caricaEeprom(byte, indirizzo = 0) {
      this.eeprom.fill(0xFF);
      for (let i = 0; i < byte.length; i++) this.eeprom[(indirizzo + i) & 0x7FFF] = byte[i];
    }

    accendi(seme = 12345) {
      const r = casuale(seme);
      for (let i = 0; i < this.sram.length; i++) this.sram[i] = r();
      this.max.accensione();
      this.reset();
    }

    // Tasto RESET: /RESET basso azzera Z80 e 74HCT273 (non la SRAM, non il MAX7219)
    reset() {
      this.cpu.reset();
      this.latch = 0x00;
      this.max.piedini(0, 0, 0);
      this.scrittureEeprom = 0;
      this.outEseguiti = 0;
      this.inEseguiti = 0;
      this.tStateCount = 0;
      this.avanzo = 0;
    }

    // un byte della memoria come si vede sul bus, guasti compresi (senza contare un ciclo di bus)
    peek(a) {
      a &= 0xFFFF;
      if (!(a & 0x8000)) return this.eeprom[a];
      const g = this.guasto; if (!g) return this.sram[a & 0x7FFF];
      if (g.muta) return 0xFF;                       // nessuno guida il bus dati
      const v = this.sram[(g.indirizzo === undefined ? a : a & ~(1 << g.indirizzo)) & 0x7FFF];
      return g.dato !== undefined ? v | 1 << g.dato : a === g.cella ? v | 1 << g.bit : v;
    }
    poke(a, v) {                                     // solo SRAM
      const g = this.guasto; if (g && g.muta) return;
      if (g && a === g.lenta) this.scrittaA = this.tStateCount;
      this.sram[(g && g.indirizzo !== undefined ? a & ~(1 << g.indirizzo) : a) & 0x7FFF] = v & 0xFF;
    }

    // --- interfaccia Hal del core Z80 ---
    readMemory(a) {
      a &= 0xFFFF;
      let v = this.peek(a);
      const g = this.guasto;                         // appena scritta, la cella lenta da' ancora un bit vecchio
      if (g && a === g.lenta && this.dentro && this.tStateCount - this.scrittaA < 40) v ^= 0x10;
      if ((a & 0x8000) && this.dentro) this.conta[5]++;
      this.ciclo(this.m1 ? 0 : 1, a, v); this.m1 = false;
      return v;
    }
    writeMemory(a, v) {
      a &= 0xFFFF;
      this.ciclo(2, a, v & 0xFF);
      if (a & 0x8000) { if (this.dentro) this.conta[5]++; this.poke(a, v); }
      else this.scrittureEeprom++;      // lo Z80 non comanda /WE della EEPROM (R18 lo tiene a +5V)
    }
    readPort(a) {
      const v = this.leggiPorta();
      this.ciclo(3, a & 0xFFFF, v);
      return v;
    }
    leggiPorta() {
      this.inEseguiti++;
      let col = 0x0F;                  // pull-up R5-R8: colonne alte
      for (let q = 0; q < 5; q++) {
        if ((this.latch >> q) & 1) continue;    // riga non selezionata
        for (let c = 0; c < 4; c++) {
          if (this.premuti.has(TASTI[q][c]) && !(this.guasto && this.guasto.tasto === TASTI[q][c])) col &= ~(1 << c);
        }
      }
      return col;                       // 2A0-2A3 a massa: D4-D7 = 0
    }
    writePort(a, v) {
      this.ciclo(4, a & 0xFFFF, v & 0xFF);
      this.outEseguiti++;
      this.latch = v & 0xFF;            // fronte di salita di /IOWR sul 273
      this.max.piedini((v >> 5) & 1, (v >> 6) & 1, (v >> 7) & 1);
    }
    contendMemory() {}
    contendPort() {}

    get haltAcceso() { return !!this.cpu.regs.halted; }
    get secondi() { return this.tStateCount / CLOCK_HZ; }

    // Esegue per un certo tempo (in secondi di "tempo scheda"). Un'istruzione non si ferma a meta': i cicli fatti in piu'
    // (avanzo) si tolgono dal giro dopo, se no a velocita' 1/1000, con 67 cicli per giro, il tempo corre troppo
    esegui(secondi, fermo = () => false) {
      const fine = this.tStateCount + secondi * CLOCK_HZ - this.avanzo;
      while (this.tStateCount < fine && !fermo()) this.cpu.step();
      this.avanzo = Math.max(0, this.tStateCount - fine);
    }

    // Testo del display, con le lettere che i segmenti formano
    testoDisplay() {
      let s = "";
      for (let i = 0; i < 6; i++) {
        const seg = this.max.segmenti(i) & 0x7F;
        s += LETTERE[seg] !== undefined ? LETTERE[seg] : "?";
        if (this.max.segmenti(i) & 0x80) s += ".";
      }
      return s;
    }
  }

  const LETTERE = {
    0x00: " ", 0x7E: "0", 0x30: "1", 0x6D: "2", 0x79: "3", 0x33: "4",
    0x5B: "5", 0x5F: "6", 0x70: "7", 0x7F: "8", 0x7B: "9", 0x77: "A",
    0x1F: "b", 0x4E: "C", 0x3D: "d", 0x4F: "E", 0x47: "F", 0x67: "P",
    0x05: "r", 0x15: "n", 0x1C: "u", 0x0F: "t", 0x37: "H", 0x0E: "L",
    0x01: "-", 0x1D: "o", 0x06: "I", 0x3B: "Y", 0x3E: "U", 0x5E: "G",
    0x3C: "J", 0x57: "K", 0x76: "M", 0x73: "q", 0x2A: "W", 0x08: "_", 0x09: "=",
  };

  const esporta = { Scheda, MAX7219, TASTI, CLOCK_HZ };
  if (typeof module !== "undefined" && module.exports) module.exports = esporta;
  else root.SchedaZ80 = esporta;
})(typeof globalThis !== "undefined" ? globalThis : this);
