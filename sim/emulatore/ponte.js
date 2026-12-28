/*
 * ponte.js - collegamento tra la scheda vera e l'emulatore
 *
 * La scheda e l'emulatore eseguono lo stesso monitor e lo stesso programma. Si scambiano solo
 * i tasti e il «via» per il passo successivo; a ogni passo si confrontano i registri e le celle scritte.
 * Lo scambio passa dalla «cassetta della posta» in FF50-FF6F (vedi sim/firmware/monitor.asm):
 * la schedina ESP32 ferma lo Z80 per un attimo con /BUSREQ e la legge o la scrive.
 *
 * Messaggi (testo, numeri in esadecimale):
 *   verso la scheda   M0/M1/M2 modo · T05 tasto · P05/PFF passo (con il tasto) · F fine programma
 *                     R reset · Laaaa nnnn leggi · Waaaa bb.. scrivi in RAM · S chiedi lo stato
 *                     Caaaa bb.. prova la RAM (scrive, rilegge, rimette a posto) · A prova le linee A0-A14
 *   dalla scheda      S + 68 byte: FF50-FF6F, FF00-FF0B, FF20-FF37 · Daaaa bb.. dati letti
 *                     Caaaa bb.. riletti dalla prova · Axxxx linee A0-A14 guaste (un bit per linea)
 *                     Kaaaa scrittura fatta · N05 tasto non letto da nessuno · E testo: errore
 *
 * SchedinaSimulata fa la parte dell'ESP32 (stesso comportamento di programmatore/firmware/.../ponte.h),
 * Collegamento e' la parte dell'emulatore. Funziona nel browser e in Node.js.
 */
(function (root) {
  "use strict";
  const P = {FIRMA: 0xFF50, AVVII: 0xFF52, MODO: 0xFF53, CMD: 0xFF54, ARG: 0xFF55, STATO: 0xFF56, SEQ: 0xFF57,
    PASSI: 0xFF58, ESITO: 0xFF59, TPASSO: 0xFF5A, CODA: 0xFF60};
  const PEZZO = 256;                       // byte per messaggio di lettura o scrittura
  const RAM = 0x8000, FINE_RAM = 0xFE00;   // la zona dei programmi: il resto e' del monitor
  // programmi di prova per la scheda: sorgente in sim/firmware/diagnosi.asm, copiati da crea_diagnosi.py
  /*DIAGNOSI*/const PROVE = {"veloce":{"bin":[1,0,0,33,0,0,221,33,0,0,94,22,0,221,25,35,11,120,177,32,245,221,34,240,129,33,0,130,221,33,0,0,126,95,47,119,87,126,115,186,32,4,126,187,40,8,120,177,32,3,229,221,225,3,35,124,254,252,32,228,237,67,242,129,221,34,244,129,33,0,0,62,55,6,90,128,205,245,128,206,145,205,245,128,214,35,205,245,128,152,205,245,128,230,126,205,245,128,238,195,205,245,128,246,16,205,245,128,62,25,198,40,39,205,245,128,7,205,245,128,31,205,245,128,14,150,203,33,121,205,245,128,203,57,203,24,120,205,245,128,203,89,205,245,128,203,241,203,137,121,237,68,205,245,128,6,13,175,198,11,16,252,205,245,128,229,33,52,18,17,204,15,183,237,90,237,82,235,8,217,33,170,85,125,217,8,8,130,225,205,245,128,229,33,0,128,17,224,129,1,8,0,237,176,33,224,129,17,0,128,6,8,14,0,26,190,40,1,12,35,19,16,247,121,225,205,245,128,237,75,242,129,221,42,244,129,253,42,240,129,17,0,0,175,255,245,245,209,123,230,215,95,229,41,227,25,209,25,241,201],"fine":33012},"schermo":{"bin":[33,19,128,205,76,0,205,70,0,33,25,128,205,76,0,205,70,0,255,255,255,255,255,255,255,48,109,121,51,91,95],"fine":32786},"tasti":{"bin":[175,33,0,0,205,64,0,205,70,0,24,245],"fine":0}};/*FINE*/
  const h2 = v => (v & 0xFF).toString(16).toUpperCase().padStart(2, "0");
  const h4 = v => (v & 0xFFFF).toString(16).toUpperCase().padStart(4, "0");
  const esa = b => Array.from(b, h2).join("");
  const byteDa = t => Uint8Array.from(t.match(/../g) || [], x => parseInt(x, 16));

  // ------------------------------------------------------------------ la parte dell'ESP32, simulata
  class SchedinaSimulata {
    constructor(scheda, ritardo = 25) {
      this.s = scheda; this.ritardo = ritardo; this.suMessaggio = () => {};
      this.arrivo = []; this.partenza = []; this.comandi = []; this.inviato = null; this.modoDopo = null;
      this.ora = 0; this.ultimaLettura = -1e9; this.ultimoStato = -1e9; this.prima = ""; this.aperta = false;
    }
    apri() { this.aperta = true; this.prima = ""; }
    chiudi() {                              // l'emulatore se ne va: la scheda torna libera
      this.aperta = false; this.arrivo = []; this.partenza = []; this.comandi = []; this.inviato = null; this.modoDopo = null;
      this.poke(P.MODO, 0); this.poke(P.CMD, 0);
    }
    manda(testo) { this.arrivo.push([this.ora + this.ritardo, testo]); }
    peek(a) { return this.s.peek(a); }
    poke(a, v) { this.s.writeMemory(a, v); }   // passa dalla SRAM vera, guasti compresi
    rispondi(testo) { this.partenza.push([this.ora + this.ritardo, testo]); }
    tick(ora) {
      this.ora = ora;
      if (!this.aperta) return;
      while (this.arrivo.length && this.arrivo[0][0] <= ora) this.esegui(this.arrivo.shift()[1]);
      if (ora - this.ultimaLettura >= 15) { this.ultimaLettura = ora; this.guarda(); }
      while (this.partenza.length && this.partenza[0][0] <= ora) this.suMessaggio(this.partenza.shift()[1]);
    }
    esegui(m) {
      const c = m[0], r = m.slice(1);
      if (c === "M") {                       // un passo o una fine ancora da prendere: il modo cambia dopo
        if (this.passoInAttesa()) this.modoDopo = Number(r); else { this.modoDopo = null; this.poke(P.MODO, Number(r)); this.prima = ""; }
      }
      else if (c === "T" || c === "P" || c === "F") this.comandi.push([{T: 1, P: 2, F: 3}[c], c === "F" ? 0 : parseInt(r, 16)]);
      else if (c === "R") { this.comandi = []; this.inviato = null; this.modoDopo = null; this.s.reset(); }
      else if (c === "S") this.prima = "";
      else if (c === "L") { const [a, n] = r.split(" ").map(x => parseInt(x, 16)); this.rispondi("D" + h4(a) + " " + esa(Array.from({length: Math.min(n, PEZZO)}, (_, i) => this.peek((a + i) & 0xFFFF)))); }
      else if (c === "W") { const [a, b] = r.split(" "), ind = parseInt(a, 16); if (ind & 0x8000) { byteDa(b).forEach((v, i) => this.poke(ind + i, v)); this.rispondi("K" + a); } else this.rispondi("E in EEPROM non scrivo"); }
      else if (c === "C") {                   // tutto senza ridare il bus: lo Z80 non se ne accorge
        const [a, b] = r.split(" "), ind = parseInt(a, 16), nuovi = byteDa(b), prima = nuovi.map((_, i) => this.peek(ind + i));
        nuovi.forEach((v, i) => this.poke(ind + i, v)); const letti = nuovi.map((_, i) => this.peek(ind + i));
        prima.forEach((v, i) => this.poke(ind + i, v)); this.rispondi("C" + a + " " + esa(letti));
      }
      else if (c === "A") {
        let m = 0;
        for (let n = 0; n < 15; n++) {
          const o = RAM | 1 << n, p = this.peek(RAM), q = this.peek(o);
          this.poke(RAM, 0x55); this.poke(o, 0xAA);
          if (this.peek(RAM) === this.peek(o)) m |= 1 << n;
          this.poke(RAM, p); this.poke(o, q);
        }
        this.rispondi("A" + h4(m));
      }
    }
    passoInAttesa() { return !!(this.inviato && this.inviato.k > 1) || this.comandi.some(([k]) => k > 1); }
    guarda() {
      let cmd = this.peek(P.CMD);
      if (this.inviato && (cmd === 0 || this.ora - this.inviato.t > 2000)) {
        if (cmd === 1) { this.poke(P.CMD, 0); this.rispondi("N" + h2(this.inviato.arg)); }
        if (this.peek(P.CMD) === 0) this.inviato = null;
      }
      if (cmd > 1 && this.peek(P.MODO) !== 2) { this.poke(P.CMD, 0); this.inviato = null; cmd = 0; }   // nessuno lo prenderebbe
      if (this.modoDopo !== null && !this.inviato && cmd === 0 && !this.passoInAttesa()) { this.poke(P.MODO, this.modoDopo); this.modoDopo = null; }
      if (!this.inviato && cmd === 0 && this.comandi.length) {
        const [k, arg] = this.comandi.shift();
        this.poke(P.ARG, arg); this.poke(P.CMD, k); this.inviato = {t: this.ora, arg, k};
      }
      const chiave = [P.FIRMA, P.FIRMA + 1, P.AVVII, P.MODO, P.STATO, P.SEQ, P.PASSI].map(a => this.peek(a)).join();
      if (chiave !== this.prima || this.ora - this.ultimoStato > 1000) {
        this.prima = chiave; this.ultimoStato = this.ora;
        const b = [];
        for (const [da, n] of [[0xFF50, 32], [0xFF00, 12], [0xFF20, 24]]) for (let i = 0; i < n; i++) b.push(this.peek(da + i));
        this.rispondi("S" + esa(b));
      }
    }
  }

  // ------------------------------------------------------------------ la parte dell'emulatore
  // registri salvati dal monitor in FF20-FF37: nome sul display, nome nel core Z80
  const REG = [["PC", "pc"], ["AF", "af"], ["BC", "bc"], ["DE", "de"], ["HL", "hl"], ["SP", "sp"], ["IX", "ix"], ["IY", "iy"],
    ["AF'", "afPrime"], ["BC'", "bcPrime"], ["DE'", "dePrime"], ["HL'", "hlPrime"]];
  // i bit 3 e 5 di F non sono documentati e cambiano da un modello di Z80 all'altro: non sono un guasto
  const MASCHERA = n => n[0] === "A" ? 0xFFD7 : 0xFFFF;
  const PIN_Z80 = [14, 15, 12, 8, 7, 9, 10, 13], PIN_RAM = [11, 12, 13, 15, 16, 17, 18, 19];
  // A0-A14: SRAM (U3) ed EEPROM (U2) hanno gli stessi piedini
  const PIN_AZ80 = [30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 1, 2, 3, 4], PIN_AMEM = [10, 9, 8, 7, 6, 5, 4, 3, 25, 24, 21, 23, 2, 26, 1];
  // firma dei conti di diagnosi.asm su uno Z80 sano (la controlla prova.js)
  const FIRMA_Z80 = 0x0244;
  const NOMI = [..."0123456789ABCDEF", "ADDR", "DATA", "NEXT", "RUN"];
  const PARTI = {z80: "Z80 acceso", eeprom: "Firmware nella EEPROM", linee: "RAM: linee degli indirizzi", celle: "RAM: linee dei dati e celle", veloce: "Lavoro a 4 MHz", display: "Display", tastiera: "Tastiera", reset: "Tasto RESET"};
  const bin8 = v => v.toString(2).padStart(8, "0");
  const bitDi = x => Array.from({length: 16}, (_, n) => n).filter(n => x >> n & 1);
  // i byte usati per provare la RAM: diversi da una cella all'altra, e poi il loro contrario
  const campione = (a, giro) => ((a * 167 + (a >> 8) * 59 + 0x35) ^ (giro ? 0xFF : 0)) & 0xFF;

  // che cosa non va nella EEPROM: atteso = tutta la EEPROM dell'emulatore, a e b = due letture di quella vera
  function esameEeprom(atteso, a, b, dove) {
    const n = a.length, div = []; let x = 0, e1 = 0xFF, o1 = 0;
    const cambia = a.reduce((k, v, i) => k + (v !== b[i]), 0);
    if (cambia) return {tipo: "instabile", testo: `La EEPROM (U2) dà valori diversi a ogni lettura (${cambia} byte su ${n}).`, rimedio: "È un contatto incerto: premi bene U2 nello zoccolo e controlla le saldature e i 5 V (piedino 28)."};
    for (let i = 0; i < n; i++) { e1 &= a[i]; o1 |= a[i]; if (a[i] !== atteso[i]) { div.push(i); x |= a[i] ^ atteso[i]; } }
    if (!div.length) return null;
    if (e1 === o1) return e1 === 0xFF
      ? {tipo: "vuota", testo: "La EEPROM (U2) contiene solo FF: è vuota, oppure non risponde.", rimedio: "Scrivi il monitor con «Invia alla scheda». Se dopo è ancora tutta FF, controlla che U2 sia nello zoccolo per il verso giusto, poi /ROMCS (piedino 20) e /RD (piedino 22)."}
      : {tipo: "muta", testo: `La EEPROM (U2) risponde sempre ${h2(e1)}: non sta lavorando.`, rimedio: "Controlla che U2 sia nello zoccolo per il verso giusto, i 5 V (piedino 28), /ROMCS (piedino 20) e /RD (piedino 22)."};
    const bit = bitDi(x);
    if (bit.length === 1 && div.length > 20 && (e1 >> bit[0] & 1) === (o1 >> bit[0] & 1))
      return {tipo: "dato", n: bit[0], testo: `Nella EEPROM (U2) il bit ${bit[0]} vale sempre ${e1 >> bit[0] & 1}: la linea D${bit[0]} non arriva bene.`, rimedio: `Controlla la linea D${bit[0]} al piedino ${PIN_RAM[bit[0]]} di U2: zoccolo e saldatura.`};
    for (let k = 0; k < 15; k++) for (const v of [0, 1])
      if (a.every((y, i) => y === atteso[v ? i | 1 << k : i & ~(1 << k)]))
        return {tipo: "indirizzo", n: k, testo: `La EEPROM (U2) si comporta come se la linea A${k} fosse sempre a ${v}.`, rimedio: `Controlla la linea A${k} al piedino ${PIN_AMEM[k]} di U2: zoccolo e saldatura.`};
    const pag = div[0] & ~63;
    if (n - pag > 64 && a.slice(pag).every(v => v === 0xFF))
      return {tipo: "meta", testo: `Il monitor è scritto solo fino a ${h4(pag - 1)}: da ${h4(pag)} in poi la EEPROM contiene FF. La scrittura si è interrotta a metà.`, rimedio: "Riscrivilo con «Invia alla scheda»."};
    if (div.length <= 16)
      return {tipo: "byte", celle: div, testo: `Il monitor nella EEPROM ha ${div.length === 1 ? "un byte sbagliato" : div.length + " byte sbagliati"}: ` +
        div.slice(0, 4).map(i => `in ${h4(i)} c'è ${h2(a[i])} invece di ${h2(atteso[i])}${dove(i)}`).join("; ") + (div.length > 4 ? "…" : "") + ".",
        rimedio: "Riscrivilo con «Invia alla scheda». Se torna sbagliato nello stesso punto, la EEPROM è rovinata."};
    return {tipo: "diverso", testo: `Nella EEPROM c'è un altro programma, o un'altra versione del monitor: ${div.length} byte diversi su ${n}, il primo in ${h4(div[0])}${dove(div[0])}.`, rimedio: "Carica lo stesso monitor su tutti e due: scheda Firmware, «Invia alla scheda»."};
  }

  function leggiStato(t) {
    const b = byteDa(t.slice(1)), w = i => b[i] | b[i + 1] << 8;
    return {firma: b[0] === 0x5A && b[1] === 0xC1, avvii: b[2], modo: b[3], cmd: b[4], stato: b[6], seq: b[7], passi: b[8], esito: b[9],
      coda: b.slice(16, 32), disp: b.slice(32, 38), indir: w(40), modoMon: b[42], regn: b[43], reg: REG.map((_, i) => w(44 + 2 * i)), grezzo: b};
  }
  // che cosa fa pensare la differenza (o0 = emulatore, o1 = scheda)
  function indizio(celle, registri) {
    if (celle.length) {
      const x = celle.reduce((o, c) => o | (c.emu ^ c.scheda), 0), bit = [0, 1, 2, 3, 4, 5, 6, 7].filter(n => x >> n & 1);
      if (bit.length === 1) {
        const n = bit[0], v = new Set(celle.map(c => c.scheda >> n & 1));
        if (celle.length === 1) return `È sbagliato soltanto il bit ${n}. Premi «Diagnosi»: se la cella sbagliata è una sola è un difetto della SRAM (U3); se sono tante, controlla la linea D${n}, tra il piedino ${PIN_Z80[n]} dello Z80 (U1) e il piedino ${PIN_RAM[n]} della SRAM.`;
        return `È sbagliato soltanto il bit ${n}` + (v.size === 1 ? `, che sulla scheda vale sempre ${[...v][0]}` : "") +
          `. Controlla la linea D${n}: piedino ${PIN_Z80[n]} dello Z80 (U1) e piedino ${PIN_RAM[n]} della SRAM (U3). Può essere una saldatura, lo zoccolo o la SRAM stessa.`;
      }
      if (celle.length > 1) return "Sono sbagliati più bit: guarda prima gli zoccoli della SRAM (U3), poi le linee degli indirizzi e /WR.";
      return "La cella non contiene quello che lo Z80 doveva scrivere: controlla la SRAM (U3) e il suo zoccolo.";
    }
    if (registri.some(r => r.nome === "PC")) return "La scheda ha preso un'altra strada nel programma: di solito vuol dire che ha letto un byte diverso dalla RAM. Premi «Diagnosi».";
    return "I registri non tornano: può essere un dato letto male dalla RAM. Premi «Diagnosi».";
  }

  class Collegamento {
    // ospite: {s, aPassi(), tastoVisto(codice), cambiato(), avviso(testo), registro(tipo, testo), dove(indirizzo),
    //         domanda({titolo, testo, scelte, tasti}) -> promessa col numero della risposta, chiudiDomanda()}
    constructor(ospite) { this.o = ospite; this.s = ospite.s; this.fineProva = FINE_RAM; this.azzera(); }
    // una riga per il terminale di debug. tipo: titolo, ok, male, info, causa, cmd
    nota(tipo, testo) { if (this.o.registro) this.o.registro(tipo, testo); }
    azzera() {
      this.fase = "no"; this.testo = ""; this.t = null; this.st = null; this.seq = 0; this.modo = null;
      this.daIniettare = []; this.mandati = []; this.inCorso = null; this.letture = []; this.scritture = []; this.attesaReset = null;
      this.passi = false; this.pend = null; this.libera = false; this.finendo = false; this.tempo = false; this.ultimo = null;
      this.allarme = null; this.confrontati = 0; this.fattoSeq = null; this.controllo = null;
      this.esame = false; this.inComando = false; this.cause = null; this.regPrima = null; this.strano = false;
      this.provando = false; this.suTasto = this.suReset = null; this.salvata = null; this.esiti = null;
    }
    get attivo() { return this.fase === "attivo"; }
    // collegata ma non allineata (guasta, o con un altro firmware): le si possono solo mandare comandi
    get soloComandi() { return this.fase === "comandi"; }
    get occupato() { return this.fase === "preparo"; }       // l'emulatore sta fermo mentre ci si allinea
    v(a) { return this.s.sram[a & 0x7FFF]; }
    metti(a, x) { this.s.sram[a & 0x7FFF] = x; }
    stato(fase, testo) { this.fase = fase; this.testo = testo; if (testo) this.nota("info", testo); this.o.cambiato(); }

    // --- collegarsi e staccarsi
    async collega(trasporto) {
      this.azzera(); this.t = trasporto;
      trasporto.suMessaggio = m => { if (this.t === trasporto) this.ricevi(m); };
      this.nota("titolo", "Collegamento");
      this.stato("preparo", "Aspetto la scheda…");
      try {
        await this.primoStato();
        await this.allinea();
      } catch (e) {
        if (this.t !== trasporto) return;
        this.nota("male", e.message);
        let c = [];
        if (!trasporto.simulata) {            // scheda vera: si cerca subito il perche' (l'ESP32 legge le memorie anche se lo Z80 e' fermo)
          this.testo = "Non riesco ad allinearmi: cerco il problema…"; this.o.cambiato();
          c = await this.diagnosi(false);
          if (this.t !== trasporto) return;
          if (c.some(x => x.dove === "collegamento")) { this.stacca(c[0].testo + " " + c[0].rimedio); return; }
        }
        this.nota("info", "La scheda resta collegata, ma l'emulatore non può andare insieme a lei. Puoi mandarle comandi da qui, o premere «Diagnosi».");
        this.stato("comandi", ""); this.testo = c.length ? c[0].testo : e.message; this.o.cambiato();
      }
    }
    stacca(motivo = "") {
      const t = this.t, aperto = this.fase !== "no";
      const err = new Error(motivo || "scollegato"); if (this.o.chiudiDomanda) this.o.chiudiDomanda();
      for (const l of [...this.letture, ...this.scritture]) { clearTimeout(l.timer); l.no(err); }
      if (this.attesaReset) { clearTimeout(this.attesaReset.timer); this.attesaReset.no(err); }
      if (this.attesaStato) { clearTimeout(this.attesaStato.timer); this.attesaStato.no(err); this.attesaStato = null; }
      if (aperto) this.nota("info", "Scollegata.");
      this.azzera(); this.testo = motivo;
      this.metti(P.CMD, 0); this.metti(P.MODO, 0);
      if (t && aperto) { t.suMessaggio = () => {}; t.chiudi(); }
      this.o.cambiato();
    }
    promessa(ms, errore) { const p = {}; p.p = new Promise((si, no) => { p.si = si; p.no = no; }); p.timer = setTimeout(() => p.no(new Error(errore)), ms); return p; }
    primoStato() {
      this.attesaStato = this.promessa(this.t.attesa || 8000, "La scheda non risponde. È accesa, e la schedina ESP32 è innestata?");
      this.t.manda("S"); return this.attesaStato.p;
    }
    async allinea() {
      if (!this.st.firma) throw new Error("Il monitor della scheda non risponde: è una versione vecchia, oppure non è partito.");
      if (await this.chiedi("A", "A")) throw new Error("La RAM della scheda confonde alcuni indirizzi tra loro.");
      this.stato("preparo", "Confronto il monitor nelle due EEPROM…");
      const n = this.o.lunghezzaMonitor(), rom = await this.leggi(0, n);
      for (let i = 0; i < n; i++) if (rom[i] !== this.s.eeprom[i])
        throw new Error(`Il monitor sulla scheda è diverso da quello dell'emulatore (prima differenza in ${h4(i)}). Carica lo stesso su tutti e due: scheda Firmware, «Invia alla scheda».`);
      await this.reset();                               // la scheda e' ferma nel monitor: la RAM dei programmi non cambia
      this.stato("preparo", "Copio la RAM della scheda nell'emulatore…");
      this.s.sram.set(await this.leggi(RAM, FINE_RAM - RAM));
      const luce = await this.leggi(0xFF40, 2); this.metti(0xFF40, luce[0]); this.metti(0xFF41, luce[1]);
      await this.reset(); this.riparti();
    }
    // dopo un RESET della scheda riparte anche l'emulatore
    riparti() {
      this.seq = this.st.seq; this.daIniettare = []; this.mandati = []; this.inCorso = null; this.passi = false; this.pend = null; this.allarme = null;
      this.libera = false; this.finendo = false; this.tempo = false; this.ultimo = null; this.fattoSeq = null; this.modo = null; this.controllo = null;
      this.s.reset(); this.o.ripartito();
      this.stato("attivo", "");
    }
    reset() { this.attesaReset = this.promessa(5000, "La scheda non è ripartita dopo il RESET."); this.t.manda("R"); return this.attesaReset.p; }
    async leggi(da, n) {
      const pezzi = [];
      for (let i = 0; i < n; i += PEZZO) {
        const l = this.promessa(15000, "La scheda ha smesso di rispondere."); l.k = "D" + h4(da + i);
        this.letture.push(l); this.t.manda(`L${h4(da + i)} ${h4(Math.min(PEZZO, n - i))}`); pezzi.push(l.p);
      }
      const tutti = new Uint8Array(n); (await Promise.all(pezzi)).forEach((b, i) => tutti.set(b, i * PEZZO)); return tutti;
    }
    async scrivi(da, byte) {
      const p = [];
      for (let i = 0; i < byte.length; i += PEZZO) {
        const l = this.promessa(15000, "La scheda ha smesso di rispondere."); l.k = "K" + h4(da + i);
        this.scritture.push(l); this.t.manda(`W${h4(da + i)} ${esa(byte.slice(i, i + PEZZO))}`); p.push(l.p);
      }
      await Promise.all(p);
    }
    // un esempio appena caricato nell'emulatore va anche nella RAM della scheda, e si rilegge per controllo
    async carica(pezzi) {
      const t = this.t;
      this.stato("preparo", "Scrivo il programma nella RAM della scheda…");
      try {
        await this.reset();
        const celle = [];
        for (const [a, b] of pezzi) {
          await this.scrivi(a, b);
          (await this.leggi(a, b.length)).forEach((v, i) => { if (v !== b[i]) celle.push({a: a + i, emu: b[i], scheda: v}); });
        }
        await this.reset(); this.riparti();
        if (celle.length) this.segnala({titolo: "La RAM della scheda non ha tenuto il programma", registri: [], celle});
      } catch (e) { if (this.t === t) this.stacca(e.message); }
    }

    // --- messaggi dalla scheda
    ricevi(m) {
      const c = m[0];
      if (c === "S") this.nuovoStato(leggiStato(m));
      else if ("DKCA".includes(c)) {
        const coda = c === "K" ? this.scritture : this.letture, k = c === "A" ? c : m.slice(0, 5), i = coda.findIndex(l => l.k === k);
        if (i >= 0) { const [l] = coda.splice(i, 1); clearTimeout(l.timer); l.si(c === "A" ? parseInt(m.slice(1), 16) : c === "K" ? null : byteDa(m.slice(6))); }
      }
      else if (c === "N") { this.mandati.shift(); this.o.avviso("Il programma sulla scheda non sta leggendo la tastiera: tasto non preso."); }
      else if (c === "E") {
        const x = m.slice(1).trim(); this.o.avviso("La scheda dice: " + x);
        if (this.esame || this.inComando) { for (const l of this.letture) { clearTimeout(l.timer); l.no(new Error(x)); } this.letture = []; }
      }
    }
    nuovoStato(st) {
      const prima = this.st; this.st = st;
      if (this.attesaStato) { clearTimeout(this.attesaStato.timer); this.attesaStato.si(); this.attesaStato = null; }
      if (prima && st.avvii !== prima.avvii) {
        if (this.attesaReset) { clearTimeout(this.attesaReset.timer); this.attesaReset.si(); this.attesaReset = null; }
        else if (this.provando) { if (this.suReset) this.suReset(); }
        else if (this.attivo) this.riparti();              // RESET premuto sulla scheda
        return;
      }
      if (this.provando) {                                 // i tasti servono alla prova, non all'emulatore
        const n = prima ? (st.seq - prima.seq) & 0xFF : 0;
        for (let i = Math.max(0, n - 16); i < n; i++) { const g = st.coda[(prima.seq + i) & 15]; if (this.suTasto) this.suTasto(g & 0x3F); }
        return;
      }
      if (!this.attivo) return;
      const nuovi = (st.seq - this.seq) & 0xFF;
      for (let i = Math.max(0, nuovi - 16); i < nuovi; i++) this.tastoPreso(st.coda[(this.seq + i) & 15]);
      this.seq = st.seq;
    }
    // un tasto preso dalla scheda (vero, o mandato da qui): ora lo riceve anche l'emulatore
    tastoPreso(grezzo) {
      const codice = grezzo & 0x3F, mio = this.mandati[0] === codice; if (mio) this.mandati.shift();
      this.controllo = null;
      if (grezzo & 0x40 && !this.passi) this.tempo = true;      // preso da LEGGI: il risultato dipende dall'istante
      this.ultimo = codice; if (codice === 20 && !this.passi) this.libera = this.st.modo !== 2;
      this.daIniettare.push(grezzo); this.nota("info", `Tasto ${this.nomeTasto(codice)}${mio ? " dall'emulatore" : " dalla scheda"}`); this.o.tastoVisto(codice);
    }
    // un tasto premuto nell'emulatore
    tasto(codice) {
      if (!this.attivo || this.provando) return;
      if (this.passi) { this.daIniettare.push(codice); this.o.tastoVisto(codice); }   // tra due passi decide l'emulatore
      else { this.mandati.push(codice); this.t.manda("T" + h2(codice)); }
    }

    // --- a ogni giro della pagina
    tick() {
      if (!this.attivo || this.provando) return;
      const st = this.st;
      // modo: a passi solo se la scheda e' nel monitor; libera in qualunque momento
      const vuole = this.o.aPassi() ? 2 : 1;
      if (vuole !== this.modo && (vuole === 1 || st.stato === 1 || this.modo === null)) {
        this.modo = vuole; this.t.manda("M" + vuole);
        if (this.passi) { this.passi = false; this.pend = null; this.libera = true; this.daIniettare = []; this.metti(P.SEQ, st.seq); }
      }
      // tasti per lo Z80 emulato, uno alla volta
      if (this.inCorso !== null && this.v(P.CMD) === 0) this.inCorso = null;
      this.metti(P.MODO, 1);                               // cosi' anche il monitor emulato aspetta il via per i registri in tempo reale
      const vivo = this.daIniettare[0] === 23 && this.v(P.STATO) !== 1;   // un passo del tempo reale lo prende solo il monitor, mai il programma
      if (this.inCorso === null && this.daIniettare.length && !vivo && this.v(P.CMD) === 0) {
        this.inCorso = this.daIniettare.shift(); this.metti(P.ARG, this.inCorso); this.metti(P.CMD, 1);
      }
      if (this.pend && this.pend.pronto && !this.pend.verifica && st.passi === this.pend.passi && st.stato === 2) this.verificaPasso();
      // tutti e due fermi nel monitor, con gli stessi tasti presi: devono essere identici
      if (st.stato === 1 && this.v(P.STATO) === 1 && !this.passi) {
        if (this.finendo) { this.finendo = false; this.metti(P.CMD, 0); this.inCorso = null; this.metti(P.SEQ, st.seq); }
        if (this.inCorso === null && !this.daIniettare.length && this.v(P.SEQ) === st.seq && this.fattoSeq !== st.seq) {
          this.fattoSeq = st.seq; this.libera = false;
          if (this.tempo) { this.tempo = false; this.adottaMonitor(); this.o.avviso("Il programma ha usato LEGGI: il momento esatto del tasto cambia il risultato, quindi ho preso i valori della scheda."); this.copiaRam(); }
          else this.verificaMonitor();
          this.fermiDa = Date.now();
        }
        // registri in tempo reale: il passo dopo parte da qui, quando tutti e due hanno finito quello prima e sono uguali
        else if (this.fattoSeq === st.seq && !this.allarme && !this.mandati.length && !this.daIniettare.length && this.v(0xFF15) === 1 && this.v(0xFF0A) === 2 && Date.now() - this.fermiDa >= 10 * this.v(0xFF16)) this.tasto(23);
      }
    }

    // --- passo-passo insieme alla scheda
    // l'emulatore puo' eseguire la prossima istruzione del programma?
    puoPartire() {
      if (!this.attivo) return !this.occupato;
      const st = this.st;
      if (this.passi) return !this.pend && !this.allarme && st.stato === 2;
      if (this.libera || this.ultimo !== 20) return true;      // la scheda corre da sola, o e' un passo singolo del monitor
      if (st.modo === 2 && st.stato === 2) { this.passi = true; this.fattoSeq = null; this.confronta("Partenza del programma", []); return !this.allarme; }
      return false;
    }
    // l'istruzione e' stata spiegata: ora la fa la scheda. info: {ist, op, op2, scritture, tasto, pronto}
    passo(info) {
      if (!this.passi || this.pend) return;
      if (info.op === 0x76) { this.halt(); return; }           // HALT non e' un passo: vedi halt()
      this.controllo = null; this.pend = {...info, passi: (this.st.passi + 1) & 0xFF, dal: Date.now()};
      this.t.manda("P" + h2(info.tasto === undefined ? 0xFF : info.tasto)); this.o.cambiato();
    }
    pronto() { if (this.pend) this.pend.pronto = true; }
    fine() { if (this.passi) { this.controllo = null; this.passi = false; this.finendo = true; this.fattoSeq = null; this.daIniettare = []; this.t.manda("F"); } }
    // HALT: la scheda torna libera e si ferma da sola, come l'emulatore. Un passo «P» su 76 non parte mai
    // (e il monitor lo rifiuterebbe), se no resterebbe in attesa di una risposta che non arriva.
    halt() { if (this.passi) { this.passi = false; this.libera = true; this.modo = 1; this.t.manda("M1"); } }

    async verificaPasso() {
      const p = this.pend; p.verifica = true;
      if (this.st.esito) {
        this.segnala({titolo: p.ist, limite: true, registri: [], celle: [], indizio: "Questa istruzione il monitor non può eseguirla un passo alla volta (salto a se stessa, RST o HALT). Premi RESET."});
        return;
      }
      const celle = [], st = this.st;
      try {
        const ind = [...new Set(p.scritture || [])].filter(a => a & 0x8000);
        for (const a of ind) { const [v] = await this.leggi(a, 1); if (v !== this.v(a)) celle.push({a, emu: this.v(a), scheda: v}); }
      } catch { return; }
      if (this.pend !== p) return;
      // IN e LD A,R / LD A,I dipendono dall'istante: vale quello che ha letto la scheda
      const x = p.op2 >> 6, z = p.op2 & 7;
      if (p.op === 0xDB || p.op === 0xED && (x === 1 && z === 0 || p.op2 === 0x5F || p.op2 === 0x57)) this.adottaRegistri(st);
      // TASTO e LEGGI non promettono niente sui flag (qui il tasto arriva per due strade diverse): valgono quelli della scheda
      if (p.tasto !== undefined) this.s.cpu.regs.f = st.reg[1] & 0xFF;
      this.pend = null; this.confronta(p.ist, celle);
    }
    confronta(titolo, celle) {
      const r = this.s.cpu.regs, registri = [];
      REG.forEach(([nome, k], i) => { const m = MASCHERA(nome); if ((r[k] ^ this.st.reg[i]) & m) registri.push({nome, emu: r[k], scheda: this.st.reg[i]}); });
      if (registri.length || celle.length) this.segnala({titolo, registri, celle});
      else {
        const p = this.regPrima, st = this.st, c = REG.map(([n], i) => n !== "PC" && p && p[i] !== st.reg[i] ? `${n}=${h4(st.reg[i])}` : "").filter(Boolean);
        this.regPrima = st.reg; this.nota("ok", `${titolo.trim().replace(/\s+/g, " ")} · uguali${c.length ? " · " + c.join(" ") : ""}`);
        this.adottaRegistri(st); this.confrontati++; this.o.cambiato();      // solo i due bit di F non documentati
      }
    }
    verificaMonitor() {
      const st = this.st, w = a => this.v(a) | this.v(a + 1) << 8, registri = [], celle = [];
      REG.forEach(([nome], i) => { const e = w(0xFF20 + 2 * i); if ((e ^ st.reg[i]) & MASCHERA(nome)) registri.push({nome, emu: e, scheda: st.reg[i]}); });
      if (w(0xFF08) !== st.indir) registri.push({nome: "indirizzo mostrato", emu: w(0xFF08), scheda: st.indir});
      if (!registri.length && this.v(0xFF0A) !== 2) {
        // la cella mostrata: il monitor ne ha messo le due cifre nel display
        const e = [4, 5].map(i => this.v(0xFF00 + i) & 0x7F), v = [4, 5].map(i => st.disp[i] & 0x7F), F = [0x7E, 0x30, 0x6D, 0x79, 0x33, 0x5B, 0x5F, 0x70, 0x7F, 0x7B, 0x77, 0x1F, 0x4E, 0x3D, 0x4F, 0x47];
        const n = d => F.indexOf(d[0]) << 4 | F.indexOf(d[1]);
        if (n(e) >= 0 && n(v) >= 0 && n(e) !== n(v)) celle.push({a: st.indir, emu: n(e), scheda: n(v)});
      }
      if (registri.length || celle.length) this.segnala({titolo: "Monitor fermo ad aspettare un tasto", registri, celle, monitor: true});
      else { if (this.v(0xFF0A) !== 2 || this.v(0xFF0B) !== 1) this.adottaMonitor(); this.confrontati++; this.nota("ok", `Monitor in attesa · uguali · indirizzo ${h4(st.indir)}, PC=${h4(st.reg[0])}`); this.o.cambiato(); }
    }
    segnala(a) {
      a.indizio = a.indizio || indizio(a.celle, a.registri); this.allarme = a; this.strano = this.strano || !a.limite;
      this.nota("male", (a.limite ? "Passo impossibile: " : "DIVERSI: ") + a.titolo.trim().replace(/\s+/g, " "));
      for (const r of a.registri) this.nota("male", `  ${r.nome}: emulatore ${h4(r.emu)}, scheda ${h4(r.scheda)}`);
      for (const c of a.celle.slice(0, 8)) this.nota("male", `  RAM ${h4(c.a)}: emulatore ${h2(c.emu)}, scheda ${h2(c.scheda)}`);
      if (a.celle.length > 8) this.nota("male", `  …e altre ${a.celle.length - 8} celle`);
      this.nota("info", a.indizio); this.o.cambiato();
    }
    nomeTasto(c) { return c < 16 ? c.toString(16).toUpperCase() : ["ADDR", "DATA", "NEXT", "RUN", "RUN tenuto", "DATA tenuto", "ADDR tenuto", "del tempo reale: un passo", "NEXT tenuto"][c - 16] || "?"; }

    // --- terminale di debug: cercare la causa. Prova EEPROM, linee e RAM senza rovinare niente.
    // Lavora l'ESP32, quindi funziona anche se il monitor non parte. Risponde con l'elenco delle cause.
    chiedi(messaggio, chiave) { const l = this.promessa(8000, "La scheda non risponde."); l.k = chiave; this.letture.push(l); this.t.manda(messaggio); return l.p; }
    // tutto: false = solo le memorie (quando la scheda non riesce a collegarsi)
    async diagnosi(tutto = true) {
      if (this.esame || this.fase === "no") return [];
      const t = this.t, cause = [], causa = (dove, testo, rimedio) => cause.push({dove, testo, rimedio});
      this.esame = true; this.cause = null; this.esiti = Object.fromEntries(Object.keys(PARTI).map(k => [k, "attesa"]));
      this.nota("titolo", "Diagnosi"); this.o.cambiato();
      try {
        this.esito("z80", "corso"); await this.chiedi("L0000 0010", "D0000");
        this.nota("ok", "Lo Z80 (U1) cede il bus quando l'ESP32 lo chiede: è acceso e riceve il clock."); this.esito("z80", "bene");
        this.esito("eeprom", "corso"); const eep = await this.provaEeprom(causa); this.esito("eeprom", eep ? "male" : "bene");
        await this.provaRam(eep, causa);
        if (!cause.length && tutto) await this.provaLavoro(causa);
        else if (!cause.length && !this.attivo) {
          let parte = false; try { await this.reset(); parte = this.st && this.st.firma; } catch { /* non riparte */ }
          if (parte) this.nota("ok", "Dopo il RESET il monitor parte.");
          else causa("Z80", "Le memorie sono a posto, ma il monitor non parte.", "Lo Z80 (U1) non esegue bene il programma: controlla che sia ben inserito nello zoccolo, /M1, /RD, /MREQ e la linea /RESET.");
        } else if (tutto) this.nota("info", "Le altre prove le faccio quando le memorie sono a posto: senza, lo Z80 non riesce a lavorare.");
      } catch (e) {
        if (this.t !== t) return [];
        if (/bus/.test(e.message)) causa("Z80", "Lo Z80 (U1) non lascia il bus.", "Controlla che RESET non sia premuto, che U1 sia nello zoccolo per il verso giusto, che il quarzo oscilli (CLK, piedino 6) e la linea /BUSREQ (piedino 25).");
        else causa("collegamento", "La schedina ESP32 non risponde.", "Controlla che il trainer sia acceso, che il computer sia sulla sua stessa rete Wi-Fi e che la finestra della scheda sia aperta.");
        this.nota("male", e.message);
        for (const k in this.esiti) if (this.esiti[k] === "corso") this.esiti[k] = "male";
      }
      if (this.t !== t) return [];
      for (const k in this.esiti) if (["attesa", "corso"].includes(this.esiti[k])) this.esiti[k] = "salto";
      this.nota("titolo", "Risultato");
      if (cause.length) for (const c of cause) { this.nota("causa", `Causa probabile (${c.dove}): ${c.testo}`); this.nota("info", "Che cosa fare: " + c.rimedio); }
      else if (this.strano) this.nota("causa", "Adesso è tutto a posto, ma prima c'è stata una differenza. Può essere un contatto che va e viene (premi bene U1, U2 e U3 negli zoccoli): ripeti la prova più volte.");
      else this.nota("ok", "Nessun guasto trovato nelle parti provate. Se il programma non fa quello che vuoi, l'errore è nel programma: scheda ed emulatore lo eseguono allo stesso modo.");
      const saltate = Object.keys(PARTI).filter(k => this.esiti[k] === "salto"); if (saltate.length) this.nota("info", "Non provate: " + saltate.map(k => PARTI[k]).join(", ") + ".");
      this.esame = false; this.strano = false; this.cause = cause; this.o.cambiato(); return cause;
    }
    esito(parte, come) { if (this.esiti) { this.esiti[parte] = come; this.o.cambiato(); } }
    async provaEeprom(causa) {
      const n = this.o.lunghezzaMonitor(), dove = a => { const d = this.o.dove && this.o.dove(a); return d ? ` (${d})` : ""; };
      this.nota("info", `Leggo due volte il monitor nella EEPROM (${n} byte) e lo confronto con quello dell'emulatore…`);
      const eep = esameEeprom(this.s.eeprom, await this.leggi(0, n), await this.leggi(0, n), dove);
      if (eep) { this.nota("male", eep.testo); causa("EEPROM", eep.testo, eep.rimedio); } else this.nota("ok", "EEPROM: il monitor è identico, byte per byte.");
      return eep;
    }

    // --- prove in cui lavora la scheda: un programmino (sim/firmware/diagnosi.asm) va in 8000 e lo esegue lo Z80 vero.
    // Intanto l'emulatore sta da parte; alla fine la RAM torna com'era e si riparte insieme.
    async provaLavoro(causa, quali = ["veloce", "display", "tastiera"]) {
      const t = this.t;
      this.provando = true;
      try {
        this.salvata = await this.leggi(RAM, 0x200);
        for (const q of quali) {
          if (this.t !== t) return;
          if (q !== "veloce" && !this.o.domanda) continue;
          this.esito(q, "corso");
          const come = await (q === "veloce" ? this.provaVeloce(causa) : q === "display" ? this.provaDisplay(causa) : this.provaTastiera(causa));
          if (this.t !== t) return;
          this.esito(q, come); if (q === "veloce" && come === "male") break;
        }
      } finally {
        if (this.t === t) {
          this.suTasto = this.suReset = null; if (this.o.chiudiDomanda) this.o.chiudiDomanda();
          try { await this.reset(); await this.scrivi(RAM, this.salvata); if (this.attivo) { await this.reset(); this.riparti(); } } catch (e) { this.nota("male", e.message); }
          this.provando = false; this.modo = null;
        }
      }
    }
    async attendi(cosa, ms) { for (const fine = Date.now() + ms; Date.now() < fine;) { if (!this.t) return false; if (cosa(this.st)) return true; await new Promise(si => setTimeout(si, 30)); } return false; }
    async lancia(nome) {
      const b = Uint8Array.from(PROVE[nome].bin);
      if (nome === "veloce") { const n = this.o.lunghezzaMonitor(); b[1] = n & 0xFF; b[2] = n >> 8; }
      await this.reset(); this.t.manda("M1"); await this.scrivi(RAM, b);
      for (const c of [16, 8, 0, 0, 0, 20]) this.t.manda("T" + h2(c));
    }
    async provaVeloce(causa) {
      this.nota("info", "Mando un programma di prova: lo Z80 legge la EEPROM, prova la RAM e fa dei conti, tutto a 4 MHz…");
      await this.lancia("veloce");
      if (!await this.attendi(st => st.stato === 1 && st.reg[0] === PROVE.veloce.fine, 9000)) {
        this.nota("male", "Il programma di prova non è tornato al monitor.");
        causa("Z80", "Le memorie lette con calma sono giuste, ma a 4 MHz lo Z80 si perde.", "Controlla zoccolo e saldature di U1, U2 e U3, i 5 V e i condensatori da 100 nF vicino ai chip. Una memoria troppo lenta o un clock sporco danno lo stesso effetto.");
        return "male";
      }
      const r = this.st.reg, n = this.o.lunghezzaMonitor(), somma = this.s.eeprom.subarray(0, n).reduce((a, b) => a + b & 0xFFFF, 0), prima = causa; let male = false;
      causa = (...x) => { male = true; this.nota("male", x[1]); prima(...x); };
      if (r[2]) causa("RAM", `A 4 MHz ${r[2] === 1 ? "una cella" : r[2] + " celle"} della RAM ${r[2] === 1 ? "sbaglia" : "sbagliano"} (la prima è ${h4(r[6])}), ma lette con calma vanno bene.`, "È un difetto di velocità: la SRAM (U3) è troppo lenta o sta cedendo. Prova con un'altra, e controlla i 5 V e il condensatore vicino a U3.");
      if (r[7] !== somma) causa("EEPROM", `A 4 MHz la EEPROM (U2) viene letta male: somma ${h4(r[7])} invece di ${h4(somma)}.`, "Lette con calma le celle sono giuste, quindi è la velocità: serve una EEPROM da 150 ns o meno, ben inserita nello zoccolo.");
      if (r[4] !== FIRMA_Z80) causa("Z80", `Lo Z80 (U1) sbaglia i conti: firma ${h4(r[4])} invece di ${h4(FIRMA_Z80)}.`, "Se le altre prove vanno bene, il sospetto è lo Z80: provane un altro.");
      if (!male) this.nota("ok", "A 4 MHz: EEPROM letta giusta, 31232 celle di RAM a posto, conti e flag dello Z80 giusti. Anche i tasti mandati dall'emulatore arrivano.");
      return male ? "male" : "bene";
    }
    async provaDisplay(causa) {
      this.nota("info", "Prova del display: guarda la scheda e rispondi."); await this.lancia("schermo");
      if (!await this.attendi(st => st.stato === 3, 4000)) { causa("Z80", "Il programma che prova il display non è partito.", "Ripeti la diagnosi."); return "male"; }
      const chiedi = (testo, scelte, titolo = "Display") => this.o.domanda({titolo, testo, scelte});
      const a = await chiedi("Sul display della scheda vedi sei 8, ognuno con il suo punto acceso?", ["Sì, tutti", "No", "Salta"], "Display, prova 1 di 2");
      if (a === null || a === 2) { this.nota("info", "Display: prova saltata."); return "salto"; }
      const male = (testo, rimedio) => { this.nota("male", testo); causa("display", testo, rimedio); return "male"; };
      if (a === 1) {
        const b = await chiedi("Che cosa vedi di sbagliato?", ["È tutto spento", "Una cifra intera è spenta", "Lo stesso segmento manca in tutte le cifre", "Manca un segmento in una cifra sola", "È molto debole"]);
        const x = [["Il display è tutto spento.", "Controlla il MAX7219 (U8): 5 V al piedino 19, massa ai piedini 4 e 9, R11 sul piedino 18, e le linee MAX_DIN (1), MAX_LOAD (12) e MAX_CLK (13) che arrivano da U6."],
          ["Una cifra intera è spenta.", "Controlla la linea DIG di quella cifra. Da sinistra, sul MAX7219 (U8): piedini 2, 11, 6, 7, 3 e 10. Guarda anche le saldature di quel display (da DS1 a DS6)."],
          ["Lo stesso segmento manca in tutte le cifre.", "Controlla quella linea SEG sul MAX7219 (U8): A 14, B 16, C 20, D 23, E 21, F 15, G 17, punto 22."],
          ["Manca un segmento in una cifra sola.", "Le linee sono buone, perché le altre cifre lo accendono: controlla la saldatura di quel display, oppure il segmento è bruciato."],
          ["Il display è molto debole.", "Prima tieni premuto DATA per un secondo e scegli la luminosità. Se non cambia, controlla R11 sul piedino 18 del MAX7219 (U8)."]][b === null ? 0 : b];
        return b === null ? "salto" : male(...x);
      }
      this.t.manda("T00"); await new Promise(si => setTimeout(si, 500));
      const c = await chiedi("E adesso leggi 123456, nell'ordine giusto?", ["Sì", "No", "Salta"], "Display, prova 2 di 2");
      if (c === null || c === 2) return "salto";
      if (c === 1) return male("I segmenti si accendono, ma le cifre sono sbagliate o fuori posto.", "Due linee DIG o SEG sono scambiate o in corto tra loro: cerca un ponte di stagno vicino al MAX7219 (U8) e ai display.");
      this.nota("ok", "Display: 48 segmenti accesi e cifre al loro posto."); return "bene";
    }
    async provaTastiera(causa) {
      this.nota("info", "Prova della tastiera: premi i tasti sulla scheda."); await this.lancia("tasti");
      if (!await this.attendi(st => st.stato === 3, 4000)) { causa("Z80", "Il programma che prova i tasti non è partito.", "Ripeti la diagnosi."); return "male"; }
      const presi = new Set(); let tutti; const completi = new Promise(si => { tutti = si; });
      this.suTasto = c => { presi.add(NOMI[c]); if (this.o.tastiPresi) this.o.tastiPresi(presi); if (presi.size === 20) tutti(0); };
      const a = await Promise.race([completi, this.o.domanda({titolo: "Tastiera", testo: "Premi uno alla volta tutti i 20 tasti della scheda, in qualsiasi ordine. Quelli arrivati diventano verdi.", scelte: ["Gli altri non rispondono", "Salta"], tasti: presi})]);
      this.suTasto = null; if (this.o.chiudiDomanda) this.o.chiudiDomanda();
      if (a === null || a === 1) { this.nota("info", "Tastiera: prova saltata."); return "salto"; }
      const manca = NOMI.filter(n => !presi.has(n)); let come = "bene";
      if (manca.length) {
        come = "male"; const righe = [0, 1, 2, 3, 4].filter(q => [0, 1, 2, 3].every(c => manca.includes(NOMI[q * 4 + c]))), col = [0, 1, 2, 3].filter(c => [0, 1, 2, 3, 4].every(q => manca.includes(NOMI[q * 4 + c])));
        const [testo, rimedio] = manca.length === 20 ? ["Nessun tasto della scheda risponde.", "Controlla U7 (74HCT244), che legge le colonne, e U6 (74HCT273), che accende le righe."]
          : righe.length ? [`Non rispondono tutti i tasti di una riga: ${manca.join(", ")}.`, `Controlla la linea ${righe.map(q => "ROWQ" + q).join(", ")}, che parte da U6 (74HCT273).`]
          : col.length ? [`Non rispondono tutti i tasti di una colonna: ${manca.join(", ")}.`, `Controlla la linea ${col.map(c => "COL" + c).join(", ")}, che arriva a U7 (74HCT244), e la sua resistenza ${col.map(c => "R" + (5 + c)).join(", ")}.`]
          : [`${manca.length === 1 ? "Non risponde il tasto" : "Non rispondono i tasti"} ${manca.join(", ")}.`, "Gli altri della stessa riga e colonna funzionano, quindi le linee sono buone: controlla le saldature del tasto, o cambialo."];
        this.nota("male", testo); causa("tastiera", testo, rimedio);
      } else this.nota("ok", "Tastiera: arrivati tutti i 20 tasti.");
      this.esito("tastiera", come); this.esito("reset", "corso");
      const visto = new Promise(si => { this.suReset = () => si(9); });
      const b = await Promise.race([visto, this.o.domanda({titolo: "Tasto RESET", testo: "Per ultimo, premi RESET sulla scheda.", scelte: ["L'ho premuto e non succede niente", "Salta"]})]);
      this.suReset = null;
      if (b === 9) { this.nota("ok", "RESET: la scheda è ripartita."); this.esito("reset", "bene"); }
      else if (b === 0) { this.esito("reset", "male"); this.nota("male", "Il tasto RESET non fa ripartire la scheda."); causa("RESET", "Il tasto RESET non fa ripartire la scheda.", "L'ESP32 riesce a farla ripartire sulla stessa linea, quindi controlla il tasto SW21 e le sue saldature."); }
      else this.esito("reset", "salto");
      return come;
    }
    async provaRam(eep, causa) {
      const comune = (tipo, n) => eep && eep.tipo === tipo && eep.n === n;
      this.nota("info", "Provo le linee degli indirizzi della RAM…");
      this.esito("linee", "corso");
      const linee = bitDi(await this.chiedi("A", "A")); this.esito("linee", linee.length && linee.length < 15 ? "male" : linee.length ? "salto" : "bene");
      if (linee.length > 0 && linee.length < 15) {
        for (const k of linee) {
          const x = `La RAM (U3) non distingue gli indirizzi che cambiano solo per A${k}: la linea A${k} è staccata o in corto.`;
          this.nota("male", x);
          causa("RAM", x, comune("indirizzo", k) ? `Anche la EEPROM ha lo stesso problema, quindi il guasto è nella parte comune della linea A${k}: connettore della schedina (J3) o pista.`
            : `Controlla la linea A${k} al piedino ${PIN_AMEM[k]} di U3 (sullo Z80 è il piedino ${PIN_AZ80[k]}): zoccolo, saldatura, o un ponte di stagno col piedino vicino.`);
        }
        this.nota("info", "Le celle si provano dopo aver sistemato gli indirizzi: adesso il risultato non vorrebbe dire niente."); return;
      }
      if (!linee.length) this.nota("ok", "Linee A0-A14 della RAM: tutte a posto.");
      this.nota("info", `Provo ogni cella della RAM, da 8000 a ${h4(this.fineProva - 1)}, con due valori opposti. Il contenuto viene rimesso a posto…`);
      this.esito("celle", "corso");
      const tot = this.fineProva - RAM, sb = [], conta = new Array(8).fill(0), uni = new Array(8).fill(0); let primo = null, fisso = true;
      for (let i = 0; i < tot; i += 4 * PEZZO) {        // pochi pezzi per volta: l'ESP32 non deve accumulare messaggi
        const pezzi = []; for (let j = i; j < Math.min(tot, i + 4 * PEZZO); j += PEZZO) pezzi.push(RAM + j);
        const letti = await Promise.all(pezzi.flatMap(a => [0, 1].map(g => this.chiedi(`C${h4(a)} ` + esa(Array.from({length: PEZZO}, (_, q) => campione(a + q, g))), "C" + h4(a)))));
        pezzi.forEach((a, p) => { for (let q = 0; q < PEZZO; q++) {
          const v = letti[2 * p][q], w = letti[2 * p + 1][q], e = (v ^ campione(a + q, 0)) | (w ^ campione(a + q, 1));
          if (primo === null) primo = v; if (v !== primo || w !== primo) fisso = false;
          if (e) { sb.push({a: a + q, e}); for (const b of bitDi(e)) { conta[b]++; if (v & w & 1 << b) uni[b]++; } }
        } });
        const fatto = Math.min(tot, i + 4 * PEZZO); if (fatto % 0x2000 === 0 || fatto === tot) this.nota("info", `  ${Math.round(100 * fatto / tot)}% · ${sb.length ? sb.length + (sb.length === 1 ? " cella sbagliata" : " celle sbagliate") : "nessun errore"}`);
      }
      this.esito("celle", sb.length ? "male" : "bene");
      if (!sb.length) { this.nota("ok", `RAM: ${tot} celle provate, tutte a posto.`); return; }
      const righe = bitDi(conta.reduce((o, c, b) => o | (c > 0.9 * tot ? 1 << b : 0), 0));
      if (fisso) {
        const x = `La RAM (U3) non risponde: legge sempre ${h2(primo)}.`; this.nota("male", x);
        causa("RAM", x, "Controlla che U3 sia nello zoccolo per il verso giusto, i 5 V (piedino 28), /RAMCS (piedino 20, viene da U5) e /RD (piedino 22).");
      } else if (righe.length) {
        for (const b of righe) {
          const fermo = uni[b] === conta[b] ? "1" : uni[b] === 0 ? "0" : null, x = `Il bit ${b} è sbagliato in quasi tutta la RAM${fermo ? `, vale sempre ${fermo}` : ""}: la linea D${b} non arriva alla RAM (U3).`;
          this.nota("male", x);
          causa("RAM", x, comune("dato", b) ? `Anche la EEPROM ha lo stesso problema, quindi il guasto è nella parte comune della linea D${b}: connettore della schedina (J3) o pista.`
            : `Controlla la linea D${b} al piedino ${PIN_RAM[b]} di U3 (sullo Z80 è il piedino ${PIN_Z80[b]}): zoccolo e saldatura.`);
        }
      } else {
        const x = sb.length === 1 ? `Una sola cella della RAM è difettosa: ${h4(sb[0].a)}, bit ${bitDi(sb[0].e).join(", ")}.` : `${sb.length} celle della RAM sono difettose: ${sb.slice(0, 6).map(c => h4(c.a)).join(", ")}${sb.length > 6 ? "…" : ""}`;
        this.nota("male", x);
        causa("RAM", x, sb.length < 200 ? "Le linee sono a posto, quindi è il chip: cambia la SRAM (U3)." : "Tanti errori sparsi: prima premi bene U3 nello zoccolo e controlla i 5 V, poi prova con un'altra SRAM.");
      }
    }
    adottaRegistri(st) { const r = this.s.cpu.regs; REG.forEach(([, k], i) => { r[k] = st.reg[i]; }); }
    adottaMonitor() {
      const st = this.st;
      for (let i = 0; i < 24; i++) this.metti(0xFF20 + i, st.grezzo[44 + i]);
      for (let i = 0; i < 6; i++) { this.metti(0xFF00 + i, st.disp[i]); this.s.max.cifre[i] = st.disp[i]; }
      this.metti(0xFF08, st.indir & 0xFF); this.metti(0xFF09, st.indir >> 8); this.metti(0xFF0A, st.modoMon); this.metti(0xFF0B, st.regn);
    }
    // dopo un avviso: l'emulatore prende i valori della scheda e si va avanti
    continua() {
      const a = this.allarme; if (!a) return;
      this.allarme = null; this.pend = null;
      for (const c of a.celle) this.metti(c.a, c.scheda);
      if (a.limite) { this.o.cambiato(); return; }
      if (this.passi) this.adottaRegistri(this.st); else if (this.st.stato === 1 && this.v(P.STATO) === 1) this.adottaMonitor();
      this.o.cambiato();
    }
    async copiaRam() { try { this.s.sram.set(await this.leggi(RAM, FINE_RAM - RAM)); } catch { /* scollegato */ } }
    // a richiesta: confronta tutta la RAM dei programmi. Sotto lo stack ci sono avanzi del monitor: non contano
    async controllaRam() {
      if (!this.attivo || this.controllo === "corso") return;
      if (this.st.stato !== 1 && this.st.stato !== 2 || this.pend) { this.o.avviso("Per controllare la RAM il programma deve essere fermo."); return; }
      this.controllo = "corso"; this.o.cambiato();
      try {
        const b = await this.leggi(RAM, FINE_RAM - RAM), celle = [], sp = this.st.reg[5];
        for (let i = 0; i < b.length; i++) { const a = RAM + i; if (b[i] !== this.s.sram[i] && !(a >= 0xFD00 && a < sp)) celle.push({a, emu: this.s.sram[i], scheda: b[i]}); }
        this.controllo = {uguali: !celle.length}; if (!celle.length) this.nota("ok", `RAM confrontata: ${b.length} celle, tutte uguali.`);
        if (celle.length) this.segnala({titolo: "Controllo di tutta la RAM", registri: [], celle}); else this.o.cambiato();
      } catch { this.controllo = null; }
    }
  }

  // ------------------------------------------------------------------ i comandi scritti nel terminale di debug
  const AIUTO = [["leggi 9000 16", "legge 16 byte dalla scheda, da 9000 in poi (anche dalla EEPROM: 0000-7FFF)"], ["scrivi 9000 3C 42", "scrive i byte nella RAM della scheda"],
    ["prova 9000 55", "scrive 55, lo rilegge e rimette il valore di prima, senza che lo Z80 possa intromettersi"], ["prova 9000 fila", "fa lo stesso con 32 celle, scrivendo 00, 01, 02…"],
    ["confronta 9000 16", "confronta la memoria della scheda con quella dell'emulatore"], ["confronta eeprom", "confronta tutto il monitor"], ["linee", "prova le linee degli indirizzi A0-A14 della RAM"],
    ["tasto NEXT", "fa premere un tasto alla scheda (0-F, ADDR, DATA, NEXT, RUN)"], ["esegui 8000", "avvia il programma che sta in 8000"], ["registri", "mostra i registri salvati dal monitor"],
    ["reset", "riavvia la scheda e dice se il monitor parte"], ["prova z80", "manda un programma che prova Z80 e memorie a 4 MHz"], ["prova display", "accende tutto il display e ti chiede che cosa vedi"], ["prova tastiera", "ti fa premere tutti i tasti"],
    ["diagnosi", "fa tutte le prove, una dopo l'altra"], ["collega", "riprova ad andare insieme all'emulatore"]];
  Object.assign(Collegamento.prototype, {
    async comando(riga) {
      const p = riga.trim().replace(/\s+/g, " ").split(" "), c = p[0].toLowerCase(), x = (p[1] || "").toLowerCase();
      if (!c) return;
      this.nota("cmd", riga.trim());
      if (c === "aiuto" || c === "?") { for (const [a, b] of AIUTO) this.nota("info", `${a.padEnd(18)} ${b}`); return; }
      if (this.fase === "no" || this.fase === "preparo") { this.nota("male", this.fase === "no" ? "Nessuna scheda collegata: collegala dal tab Emulatore, o scegli un guasto finto." : "Aspetta: mi sto collegando."); return; }
      if (this.esame || this.inComando) { this.nota("male", "Aspetta: sto finendo il comando di prima."); return; }
      const ind = v => /^[0-9a-f]{1,4}h?$/i.test(v || "") ? parseInt(v, 16) : null;
      const byte = l => l.length && l.every(v => /^[0-9a-f]{1,2}h?$/i.test(v)) ? Uint8Array.from(l, v => parseInt(v, 16)) : null;
      const righe = (a, b, cosa = "") => { for (let i = 0; i < b.length; i += 8) this.nota("info", `${h4(a + i)}: ${Array.from(b.slice(i, i + 8), h2).join(" ")}${b.length === 1 ? `  (in binario ${bin8(b[0])})` : ""}${cosa}`); };
      const ram = (a, n) => { if (a === null || a < RAM || a + n > FINE_RAM) { this.nota("male", "Serve un indirizzo tra 8000 e FDFF: più su lavora il monitor, più giù c'è la EEPROM."); return false; } return true; };
      this.inComando = true; this.celle = null;      // celle: quello che il comando ha scritto e riletto, per il tastierino
      try {
        if (c === "leggi") {
          const a = ind(p[1]), n = p[2] === undefined ? 1 : Number(p[2]);
          if (a === null || !(n >= 1 && n <= 256) || a + n > 0x10000) this.nota("male", "Scrivi per esempio: leggi 9000 16 (l'indirizzo è esadecimale, il numero di byte decimale, fino a 256).");
          else { const v = await this.leggi(a, n); this.celle = {a, letti: v}; righe(a, v); }
        } else if (c === "scrivi") {
          const a = ind(p[1]), b = byte(p.slice(2));
          if (!b) this.nota("male", "Scrivi per esempio: scrivi 9000 3C 42");
          else if (ram(a, b.length)) { await this.scrivi(a, b); if (this.attivo) b.forEach((v, i) => this.metti(a + i, v)); this.nota("info", `Scritto da ${h4(a)}: ${Array.from(b, h2).join(" ")}`); this.celle = {a, scritti: b, letti: await this.leggi(a, b.length)}; }
        } else if (c === "prova" && ["z80", "display", "tastiera"].includes(x)) await this.provaSola(x === "z80" ? "veloce" : x);
        else if (c === "prova") {
          const a = ind(p[1]), b = p[2] === "fila" ? Uint8Array.from({length: 32}, (_, i) => i) : byte(p.slice(2));
          if (!b) this.nota("male", "Scrivi per esempio: prova 9000 55 oppure prova 9000 fila");
          else if (ram(a, b.length)) {
            const v = await this.chiedi(`C${h4(a)} ${esa(b)}`, "C" + h4(a)), e = b.reduce((k, y, i) => k | (y ^ v[i]), 0);
            this.celle = {a, scritti: b, letti: v};
            if (b.length === 1) this.nota(e ? "male" : "ok", `${h4(a)}: scritto ${h2(b[0])} (${bin8(b[0])}), riletto ${h2(v[0])} (${bin8(v[0])})${e ? ` · sbagliato il bit ${bitDi(e).join(", ")}` : " · giusto"}`);
            else { for (let i = 0; i < b.length; i += 8) { const s = b.slice(i, i + 8), l = v.slice(i, i + 8), ok = s.every((y, q) => y === l[q]); this.nota(ok ? "ok" : "male", `${h4(a + i)}: scritto ${Array.from(s, h2).join(" ")}\n        riletto ${Array.from(l, h2).join(" ")}`); } }
          }
        } else if (c === "confronta") {
          const tutto = x === "eeprom", a = tutto ? 0 : ind(p[1]), n = tutto ? this.o.lunghezzaMonitor() : p[2] === undefined ? 1 : Number(p[2]);
          if (a === null || !(n >= 1 && n <= 4096 || tutto) || a + n > 0x10000) this.nota("male", "Scrivi per esempio: confronta 9000 16 oppure confronta eeprom");
          else {
            const v = await this.leggi(a, n), d = []; v.forEach((y, i) => { const e = a + i & 0x8000 ? this.v(a + i) : this.s.eeprom[a + i]; if (e !== y) d.push([a + i, e, y]); });
            if (d.length && d[0][0] - a > 15) this.celle = {a: d[0][0], letti: [d[0][2]]};
            else if (d.length || !tutto) this.celle = {a, letti: v.slice(0, d.length ? d[0][0] - a + 1 : 16)};
            for (const [q, e, y] of d.slice(0, 8)) { const w = q < RAM && this.o.dove && this.o.dove(q); this.nota("male", `${h4(q)}: emulatore ${h2(e)}, scheda ${h2(y)}${w ? ` (${w})` : ""}`); }
            this.nota(d.length ? "male" : "ok", d.length ? `${d.length} byte ${d.length === 1 ? "diverso" : "diversi"} su ${n}.` : `${n} byte, tutti uguali.`);
          }
        } else if (c === "linee") { const g = bitDi(await this.chiedi("A", "A")); this.nota(g.length ? "male" : "ok", !g.length ? "A0-A14: tutte distinte, funzionano." : g.length === 15 ? "Nessuna linea risponde: la RAM non sta lavorando." : `Non funziona ${g.map(k => "A" + k).join(", ")}: due celle che cambiano solo per quella linea sono la stessa cella.`); }
        else if (c === "tasto" || c === "esegui") {
          const k = c === "tasto" ? NOMI.indexOf((p[1] || "").toUpperCase()) : 0, a = ind(p[1]);
          if (c === "tasto" ? k < 0 : a === null) this.nota("male", c === "tasto" ? "Scrivi per esempio: tasto 7 oppure tasto NEXT" : "Scrivi per esempio: esegui 8000");
          else if (!this.st || !this.st.firma) this.nota("male", "Il monitor della scheda non sta lavorando: non può prendere i tasti.");
          else {
            const codici = c === "tasto" ? [k] : [16, a >> 12, a >> 8 & 15, a >> 4 & 15, a & 15, 20], prima = this.st.seq;
            for (const q of codici) if (this.attivo) this.tasto(q); else this.t.manda("T" + h2(q));
            const preso = this.passi || await this.attendi(st => (st.seq - prima & 0xFF) >= codici.length, 2500);
            await new Promise(si => setTimeout(si, 150));
            this.nota(preso ? "ok" : "male", preso ? "La scheda l'ha preso." : "La scheda non l'ha preso.");
          }
        } else if (c === "registri") {
          if (!this.st || !this.st.firma) this.nota("male", "Il monitor della scheda non sta lavorando: i registri non sono salvati.");
          else for (let i = 0; i < 12; i += 4) this.nota("info", REG.slice(i, i + 4).map(([n], q) => `${n}=${h4(this.st.reg[i + q])}`).join("  "));
        } else if (c === "reset") {
          if (this.attivo) { this.t.manda("R"); this.nota("info", "RESET mandato: ripartono tutti e due."); }
          else { let parte = false; try { await this.reset(); parte = this.st.firma; } catch { /* non riparte */ } this.nota(parte ? "ok" : "male", parte ? "Il monitor è ripartito." : "Dopo il RESET il monitor non parte."); }
        } else if (c === "diagnosi") { this.inComando = false; await this.diagnosi(); }
        else if (c === "collega") {
          if (this.attivo) this.nota("ok", "Scheda ed emulatore vanno già insieme.");
          else { this.inComando = false; try { await this.allinea(); } catch (e) { this.nota("male", e.message); this.stato("comandi", ""); this.testo = e.message; this.o.cambiato(); } }
        } else this.nota("male", `Non conosco «${p[0]}». Scrivi «aiuto» per l'elenco dei comandi.`);
      } catch (e) { if (this.fase !== "no") this.nota("male", e.message); }
      this.inComando = false;
    },
    // una prova sola, chiesta con un comando
    async provaSola(quale) {
      if (!this.st || !this.st.firma) { this.nota("male", "Il monitor della scheda non sta lavorando: questa prova non può partire. Usa leggi, prova e confronta."); return; }
      const cause = []; this.esame = true; this.esiti = null; this.o.cambiato();
      await this.provaLavoro((dove, testo, rimedio) => cause.push({dove, testo, rimedio}), [quale]);
      this.esame = false; for (const c of cause) this.nota("info", "Che cosa fare: " + c.rimedio); this.cause = cause; this.o.cambiato();
    }});

  const esporta = {PROVE, FIRMA_Z80, PARTI, AIUTO, esameEeprom, SchedinaSimulata, Collegamento, leggiStato, P, h2, h4};
  if (typeof module !== "undefined" && module.exports) module.exports = esporta;
  else root.PonteZ80 = esporta;
})(typeof globalThis !== "undefined" ? globalThis : this);
