# Debug dell'emulatore

Partenza: `a0531fc`. Le righe `file:riga` si riferiscono a quella versione.

## 1. Sintesi

Trovati e corretti 24 bug: 2 critici, 12 alti, 8 medi, 2 bassi. Cinque erano già noti.
I più seri: un commento nel sorgente poteva eseguire codice nella pagina, e un dato salvato rovinato fermava l'emulatore.
Molti altri insegnavano una cosa falsa: flag, stack, istruzioni con IX e IY, byte prodotti dall'assemblatore.
Ogni correzione ha una prova che prima falliva e adesso passa: 134 verifiche in `prova.js`, 76 in `prova_interfaccia.js`.
Restano 5 osservazioni minori non corrette (sezione 2) e alcune cose non verificate (sezione 5).

## 2. Tabella

| ID | Gravità | Area | Titolo | Stato |
|---|---|---|---|---|
| B01 | Critica | Sicurezza | Un commento con HTML nel sorgente viene eseguito nella pagina | corretto |
| B02 | Critica | Dati salvati | Un esempio salvato non valido ferma l'emulatore; a memoria piena il codice si perde senza avviso | corretto |
| B03 | Alta | Tempo | Velocità ridotta: a 1/1000 il 15% di cicli in più (già noto) | corretto |
| B04 | Alta | Assemblatore | `dw 70000` tagliato senza avviso (già noto) | corretto |
| B05 | Alta | Assemblatore | Spazi doppi tra virgolette persi; virgola in fondo accettata | corretto |
| B06 | Alta | Assemblatore | La divisione per zero dà 00 invece di un errore | corretto |
| B07 | Alta | Assemblatore | Nomi definiti più in basso sbagliati in `equ`, `defs`, `bit` | corretto |
| B08 | Alta | CPU | Il registro R conta anche sul bit 7 | corretto |
| B09 | Alta | Didattica | Programmi scritti o cambiati a mano spiegati male | corretto |
| B10 | Alta | Didattica | Flag, riporti e salti `jp pe`/`jp po` spiegati male | corretto |
| B11 | Alta | Didattica | PUSH spiegato come una CALL; un FF scritto dall'utente preso per un breakpoint | corretto |
| B12 | Alta | Firmware | Spiegazioni sbagliate per `and a,n`, `jp m`, IX+d, `cpd`, testi in `defb` | corretto |
| B13 | Alta | Firmware | INI, OTIR e simili spiegate come IN e OUT; «il resto è il numero» dove non c'è un numero | corretto |
| B14 | Alta | Macchina a stati | Un monitor senza un'etichetta blocca il diagramma | corretto |
| B15 | Media | Tastiera | Tasto bloccato se si rilascia in un campo (già noto) | corretto |
| B16 | Media | Telefono | Riquadri stretti sotto 860 px (già noto) | corretto |
| B17 | Media | Telefono | Scorrimento di lato a 360 px (già noto) | corretto |
| B18 | Media | Ciclo principale | I tasti in attesa arrivano al programma nuovo dopo Carica e RESET | corretto |
| B19 | Media | Firmware | «CALL tutta insieme» interrotta da RESET ferma l'emulatore più tardi | corretto |
| B20 | Media | Assemblatore | Due pezzi di codice allo stesso indirizzo, nessun avviso | corretto |
| B21 | Media | Assemblatore | Lettere accentate tra virgolette, nessun avviso | corretto |
| B22 | Media | Assemblatore | `ld a,toString` accettato, `constructor:` rifiutato | corretto |
| B23 | Bassa | Editor | Dimensione del testo salvata non valida: «NaN%» | corretto |
| B24 | Bassa | Circuito | Scheda salvata con un nome come `toString`: errore all'apertura | corretto |
| N01 | Bassa | Accessibilità | Contrasto tra 3,6 e 4,4 (consigliato 4,5) su etichette del listato, numeri e registri ombra | confermato |
| N02 | Bassa | Memoria | Un indirizzo non esadecimale nel riquadro Memoria mostra 0000 senza dirlo | corretto (sezione 9) |
| N03 | Bassa | Macchina a stati | Con un monitor modificato il testo mostrato resta quello originale | confermato |
| N04 | Bassa | Debug | La guida del tasto rotto non dice che dopo la tastiera arriva anche la domanda sul RESET | corretto (sezione 9) |
| N05 | Bassa | Collegamento | Un tasto della scheda simulata ripremuto entro 90 ms può perdersi | sospetto |

N02 e N04 sono state corrette nel quinto giro. N01 è una scelta di stile; N03 e N05 non bloccano e non cambiano i risultati.

## 3. I bug corretti

Le prove senza altra indicazione stanno in `sim/emulatore/prova_interfaccia.js`. Il testo tra virgolette dopo «Prova» è il nome da passare allo script.

**B01. HTML eseguito da un commento** (`b6a9a75`)
- Passi: nel sorgente scrivi il commento `; <b>x</b><img src=x onerror=...>` e apri la spiegazione della riga.
- Atteso: il commento si legge come testo. Ottenuto: il codice viene eseguito.
- Causa: `index.html:3752`: bastava un `<b>` nel testo per saltare la protezione.
- Correzione: solo le spiegazioni scritte dal programma possono contenere HTML. Corretto anche l'indirizzo della schedina, che aveva lo stesso schema.
- Prova: «commento con HTML».

**B02, B23, B24. Dati salvati rovinati** (`766ef63`)
- Passi: metti nella memoria del browser `z80pt-es = "length"`, `z80pt-editor = {"scala":0}`, `z80pt-circ = {"s":"toString"}`, poi ricarica. Oppure riempi o blocca la memoria e modifica il sorgente.
- Atteso: valori di serie, e un avviso se non si può salvare. Ottenuto: emulatore fermo, «NaN%», errore nel Circuito, codice perso alla ricarica senza dirlo.
- Causa: `index.html:4947`, `3954`, `4709` e `3980`: il valore salvato veniva usato senza controllarlo; gli errori di scrittura erano ignorati.
- Correzione: si accettano solo valori esistenti; l'editor scrive che il codice non è salvato.
- Prova: «dati salvati».

**B03. Velocità ridotta** (`1a59aff`)
- Passi: velocità 1/1000 per 20 secondi. Atteso: 80000 cicli. Ottenuto: 91717.
- Causa: `scheda.js:216` e `index.html:2045`: l'ultima istruzione di ogni fotogramma sfora, e lo sforo non veniva tolto.
- Correzione: i cicli in più si sottraggono dal fotogramma dopo. Adesso l'errore è sotto 1 su 1000.
- Prova: `prova.js` prova 12 e «velocita'».

**B04. `dw` e `defs` troppo grandi** (`aa38001`)
- Passi: `dw 70000`. Atteso: un avviso. Ottenuto: 70 11 in silenzio. Lo stesso per `defs 2,300`.
- Causa: `assembler.js:166` e `168`: i bit in più venivano tolti senza dirlo.
- Correzione: i byte restano quelli di z80asm, con un avviso nell'editor e nell'esito.
- Prova: `prova.js` prova 13 e «editor».

**B05. Testi tra virgolette** (`2fac769`, prova aggiunta in `fa8acc9`)
- Passi: `defm "A  B"` con due spazi. Atteso: 41 20 20 42. Ottenuto: un solo spazio. Anche `defb 1,` era accettato.
- Causa: `assembler.js:148` e `23`: la riga si divideva sugli spazi e i pezzi vuoti si scartavano.
- Correzione: gli spazi tra virgolette restano; la virgola in fondo è un errore.
- Prova: `prova.js` prova 13.

**B06. Divisione per zero** (`4e635bb`)
- Passi: `dw 1/0` o `db 5%0`. Atteso: errore. Ottenuto: 00.
- Causa: `assembler.js:79`. Correzione: messaggio d'errore. Prova: `prova.js` prova 13.

**B07. Nomi definiti dopo** (`2b4a2be`)
- Passi: `bit N,a` con `N: equ 1` più in basso. Atteso: CB 4F. Ottenuto: un altro bit, e con `defs N` le etichette seguenti spostate.
- Causa: `assembler.js:139`: due passaggi non bastano se un nome cambia nel secondo.
- Correzione: si ripete finché i nomi non cambiano più; se non si fermano mai è un errore.
- Prova: `prova.js` prova 13.

**B08. Registro R** (`e9ca3b7`)
- Passi: `ld r,a` con A = 80, poi 130 NOP. Atteso (manuale Zilog): il bit 7 resta com'era, R = 82. Ottenuto: il conteggio passava anche al bit 7.
- Causa: `z80-emulator.js:6`, incremento di R. Correzione: contano solo i 7 bit bassi. Prova: `prova.js` prova 14.

**B09. Programmi cambiati a mano** (`58f5d62`)
- Passi: carica un esempio, cambia un byte in memoria, vai avanti passo passo.
- Atteso: la spiegazione dell'istruzione nuova. Ottenuto: quella vecchia, oppure «(byte xx)».
- Causa: `index.html:1542`: si confrontava solo il primo byte col listato.
- Correzione: si confrontano tutti, e se sono diversi l'istruzione si ricava dai byte in memoria.
- Prova: «programma cambiato».

**B10. Flag, riporti e salti** (`58f5d62`)
- Passi: esegui a mano `bit 0,a`, `rla`, `adc a,0` con riporto, `ld (ix-3),7`, `jp pe,9000`.
- Atteso: gli effetti del manuale Zilog. Ottenuto: riporti ignorati, Z spiegato da istruzioni che non lo toccano, lo spostamento di IX letto come numero a 16 bit, errore con `jp pe`.
- Causa: `index.html:1779` e `1851`: regole uguali per istruzioni diverse e condizioni `pe`/`po` mancanti.
- Correzione: regole per famiglia di istruzioni.
- Prova: «tutte le istruzioni».

**B11. Stack e byte FF** (`36f0f3c`)
- Passi: esegui un PUSH; metti FF subito dopo un'istruzione. Atteso: «mette da parte il registro»; fine del programma. Ottenuto: «indirizzo a cui tornare»; breakpoint del passo singolo.
- Causa: `index.html:1649` e `1543`, che guardava solo il valore FF.
- Correzione: il testo dipende dall'istruzione; i breakpoint si leggono dalle variabili del monitor.
- Prova: «scritture nello stack».

**B12. Spiegazioni del Firmware** (`eec01ae`)
- Passi: scrivi `and a,3`, `jp m,x`, `set 1,(iy+3)`, `cpd`, `defb "CIAO, a te",0` e apri le spiegazioni.
- Atteso: operando, flag S, spostamento, HL che torna indietro, 11 byte. Ottenuto: A con se stesso, un «flag M» che non esiste, numero a 16 bit, HL che avanza, conteggio sbagliato.
- Causa: `index.html:3317` e `3680`: gli operandi si dividevano a ogni virgola e le forme meno comuni non erano previste.
- Correzione: stessa divisione dell'assemblatore e testi per ogni forma.
- Prova: «righe scritte».

**B13. Istruzioni di blocco verso le porte** (`dc11218`)
- Passi: scrivi `otir` o `ld a,i` e apri la scheda. Atteso: che cosa succede a B, HL e Z. Ottenuto: la scheda di OUT con «flag: nessuno», e «il resto è il numero da usare» anche per `ldir` e `push ix`, che non hanno numeri.
- Causa: `index.html:3313-3314` e `3754`. Correzione: schede proprie e frase giusta per i codici di due byte.
- Prova: «INI, OTIR».

**B14. Macchina a stati** (`31f9e18`)
- Passi: togli un'etichetta dal monitor, premi «Assembla e prova», apri «Macchina a stati». Atteso: il diagramma continua. Ottenuto: errore e diagramma fermo.
- Causa: `index.html:3201`. Correzione: l'indirizzo mancante non si scrive. Prova: «macchina a stati».

**B15. Tasto bloccato** (`ae05f9e`)
- Passi: tieni premuto 5, clicca in un campo, rilascia. Atteso: il tasto si alza. Ottenuto: resta premuto.
- Causa: `index.html:1356` e `1370`: il rilascio dipendeva da dove stava il fuoco. Lo stesso succedeva con Maiusc e con Invio su un pulsante.
- Correzione: si ricorda il tasto fisico premuto. Prova: «tasto della tastiera».

**B16, B17. Finestre strette** (`fccd98c`)
- Passi: finestra da 700 px, poi 360 px. Atteso: riquadri larghi come la scheda e niente scorrimento di lato. Ottenuto: riquadri stretti, pagina che sborda.
- Causa: `index.html:25`, una sola per tutti e due: mancava la larghezza degli elementi in colonna. Per questo il commit è uno.
- Prova: «telefono» (320, 360, 500, 700, 860 px).

**B18. Tasti in attesa** (`5580238`)
- Passi: in pausa premi ADDR 9 1 2 3, poi Carica o RESET, poi riprendi. Atteso: il monitor riparte pulito. Ottenuto: riceve i tasti di prima. Se c'era RUN, il programma parte da solo.
- Causa: `index.html:2182` e `1430`: la coda dei tasti non si svuotava.
- Correzione: i tasti già lasciati si scordano, quelli ancora tenuti giù restano. Prova: «tasti in attesa».

**B19. «CALL tutta insieme»** (`f41cac1`)
- Passi: a velocità ridotta avvia una CALL con quel pulsante, poi RESET. Atteso: il monitor gira. Ottenuto: si ferma più tardi con «Sottoprogramma finito».
- Causa: `index.html:3817`: la fermata in attesa non si cancellava. Correzione: RESET e Carica la annullano. Prova: «CALL tutta».

**B20. Codice sovrapposto** (`dce5e11`)
- Passi: ` org 1`, ` db 1,2`, ` org 2`, ` db 9`. Atteso: un avviso. Ottenuto: niente.
- Causa: `assembler.js:191`. Correzione: avviso con l'indirizzo. Prova: `prova.js` prova 13.

**B21. Lettere accentate** (`5fa0ea0`)
- Passi: `defm "però"`. Atteso: un avviso, perché il display usa solo i codici ASCII. Ottenuto: F2 in silenzio, mentre z80asm ne scrive due.
- Causa: `assembler.js:161`. Correzione: avviso; i byte non cambiano. Prova: `prova.js` prova 13.

**B22. Nomi speciali** (`75a0586`)
- Passi: `ld a,toString`, oppure un'etichetta `constructor:`. Atteso: errore nel primo caso, etichetta valida nel secondo. Ottenuto: il contrario.
- Causa: `assembler.js:137`: la tabella dei nomi ereditava quelli di JavaScript. Correzione: tabella vuota. Prova: `prova.js` prova 13.

## 4. Controllato senza trovare altri problemi

| Area | Come |
|---|---|
| CPU | FUSE: 1354 prove su 1356 (le 2 diverse riguardano solo i bit 3 e 5 dei flag, non documentati, in SCF e CCF). 3.718.048 casi di calcolo contro un riferimento indipendente: 0 errori. Cicli di 2086 forme di istruzione contro le tabelle Zilog |
| Assemblatore | Monitor, collaudo e 7 esempi identici ai `.bin`. 2500 programmi casuali contro z80asm: restano 2 differenze, stranezze di z80asm |
| Esempi e guida | 64 percorsi completi seguendo la guida alla lettera: numeri 0, 1, 127, 128, 255, divisione per zero, frase vuota, 100 e 101 caratteri, accenti, emoji, `<b>`. Risultati e conti scritti nei testi tutti giusti |
| Combinazioni | 50 sequenze di 90-100 comandi casuali (tasti, pausa, passo, RESET, esempi, viste, velocità). Dopo la correzione di B18 l'emulatore torna sempre a funzionare |
| Tempo | 30, 60, 120 e 144 Hz, 5 velocità, con e senza didattica: errore sotto 1 su 1000. In secondo piano si ferma e riparte senza recuperare di colpo |
| Diagnosi | Gli 11 guasti e la scheda sana: diagnosi giusta e guida uguale a quello che si vede |
| Collegamento simulato | 60 casi di scollegamento, RESET, Carica o cambio guasto durante passi, prove e diagnosi: si ricollega sempre |
| Browser | Chromium e Firefox: larghezze da 360 a 1440, esempio, assemblatore, Debug. WebKit: larghezze da 447 px in su, esempio e assemblatore |
| Accessibilità | Nomi, `aria-selected`, ordine del fuoco, movimento ridotto, spazio di uno zoom al 200% |
| Prestazioni | Da 2 a 7 minuti di fotogrammi per vista: memoria e numero di elementi stabili, da 1,5 a 5 ms per fotogramma |

## 5. Non verificato

- **ZEXDOC e ZEXALL**, e il confronto con un secondo emulatore: non eseguiti. Al loro posto ci sono FUSE e il riferimento di calcolo.
- **Scheda ed ESP32 veri**: mai collegati. La finestra della scheda vera (`schedaVera`) è stata solo letta: controlla da quale finestra arrivano i messaggi, ma spedisce con destinazione `"*"`.
- **Diagnosi in WebKit**: non completata, perché qui il browser era troppo lento. WebKit è quello per Linux, non Safari su un iPhone.
- **Tocco con più dita su un telefono vero**: provato solo in emulazione.
- **10 minuti pieni in ogni vista**: ci si è fermati prima (2,4 minuti nella vista esadecimale, circa 7 nelle altre più leggere), a memoria ferma.

## 6. Secondo giro: riquadro Assembly (2026-12-26)

Controllate tutte le modifiche che hanno aggiunto il riquadro «Il tuo programma in Assembly step by step» e le tre colonne alte uguali.
Trovati e corretti 5 difetti, uno per commit, ognuno con la sua prova in `prova_interfaccia.js`.

| ID | Gravità | Che cosa succedeva | Correzione | Stato |
|---|---|---|---|---|
| C01 | Media | Byte lasciato a metà (o RESET nel mezzo) e poi riscritto: il riquadro mostrava le cifre sbagliate | `a29be1d` | corretto |
| C02 | Media | Se la RAM conteneva già per caso i byte giusti, la guida andava avanti prima che fossero scritti (c'era già prima del riquadro) | `b8a9900` | corretto |
| C03 | Media | Collegando una scheda con altri byte in RAM, il riquadro mostrava ancora quelli vecchi | `61d26ec` | corretto |
| C04 | Bassa | Finestra larga da 861 a 1180 px: «Porta di uscita» diventava un riquadro vuoto lunghissimo | `adda16d` | corretto |
| C05 | Bassa | Frase vuota: «Non sono ordini» per un solo byte | `8e228af` | corretto |

Controllato senza trovare altri problemi:

- i 7 esempi scritti per intero con i tasti, fino a «Programma completo»;
- circa 1200 byte giusti e sbagliati negli esempi: mai un testo vuoto o rotto;
- gli arrivi dei salti scritti nei conti, uguali agli indirizzi delle etichette;
- 15 coppie di numeri ai limiti: il risultato scritto è quello che il programma lascia in memoria;
- 3 sequenze di 110 comandi casuali: i byte mostrati alla fine sono quelli della RAM;
- tasti velocissimi, modalità didattica spenta, scheda simulata collegata mentre si scrive;
- frasi con HTML e da 100 caratteri, larghezze da 900 a 1920 px.

Non verificato: la scheda vera. Firefox è stato provato nel giro dopo (sezione 7).

## 7. Terzo giro: colonne pari in tutti i tab (2026-12-26)

Controllate le modifiche ai tab Firmware, Debug, Macchina a stati e Circuito scheda, e di nuovo quelle della sezione 6.

| ID | Gravità | Che cosa succedeva | Correzione | Stato |
|---|---|---|---|---|
| D01 | Bassa | Con tanti errori nel codice (per esempio 40) la pagina diventava alta più di 3000 px, con la colonna sinistra quasi vuota | `651eccd` | corretto |

Controllato senza trovare altri problemi:

- 800 azioni a caso su tutti i tab (pulsanti, tasti, tendine, stati) a 1000, 1440 e 1920 px: colonne sempre pari, nessun errore, nessuno scorrimento di lato;
- Firefox 162: tutti i tab a 1010, 1440 e 1920 px, scrittura guidata, editor con testo ingrandito;
- finestre basse (480 px) e larghe (2560 px), finestra allargata e stretta mentre si usa;
- telefono: tutti i tab alti come prima, tranne Debug che è più corto perché la guida è chiusa;
- diagnosi completa con la scheda sana e con una cella rovinata: il terminale resta sull'ultima riga;
- monitor modificato, esempio caricato, breakpoint, viste a tutta finestra.

Scelte fatte apposta: sotto 1181 px il tab Emulatore ha due colonne e non finisce pari. In «Circuito scheda» le due tendine sotto sono pari quando sono aperte tutte e due.

Non verificato: la scheda vera.

## 8. Quarto giro: guida all'uso, «Carica .bin» e «Carica firmware» (2026-12-26)

Controllate la guida che si apre dal tasto con l'ingranaggio, i due tasti di caricamento e il firmware di prova di Dante.

| ID | Gravità | Che cosa succedeva | Correzione | Stato |
|---|---|---|---|---|
| E01 | Media | Il «primo programma» della guida, provato dopo un esempio, sembrava bloccato: la modalità didattica restava accesa | `5c3b754` | corretto |
| E02 | Media | Dopo aver toccato una casella di spunta, i tasti del computer non arrivavano più alla scheda (c'era già prima) | `fe504cc` | corretto |
| E03 | Bassa | Sul telefono «Fammi vedere» mostrava la metà dei riquadri alti, non l'inizio | `07f5f4a` | corretto |
| E04 | Bassa | Selezionando il testo della guida e lasciando il mouse fuori, la guida si chiudeva | `83f512a` | corretto |
| E05 | Bassa | Dopo «Carica .bin», ricaricando la pagina partiva il firmware di collaudo invece del monitor | `55ee4d7` | corretto |
| E06 | Bassa | «Carica firmware»: avvisi poco chiari, e filtro che su iPhone può rendere grigi i file .asm | `7134a5c` | corretto, iPhone non provato |

Controllato senza trovare altri problemi:

- le istruzioni della guida su primo programma, `Err`, HALT ed EEPROM, eseguite nell'emulatore;
- file vuoti, troppo grandi, di testo al posto di byte e viceversa, UTF-16, codifica Windows, fine riga Windows e Mac, nomi con HTML;
- caricamento in pausa, con un esempio in corso, con i breakpoint, con la scheda simulata collegata (si scollega e lo dice);
- «Scarica .bin» dopo «Carica firmware»: identico a `dante.bin`; `dante.asm` tradotto con il vero z80asm 1.8: identico;
- Firefox 153, misura computer e telefono; azioni a caso su tutta la pagina, file compresi.

Lasciato com'è: caricando un file mentre segui un esempio, la guida dell'esempio resta aperta. «Ricomincia l'esempio» rimette tutto a posto.

Non verificato: iPhone e telefoni veri, Safari, scheda vera, «Invia alla scheda».

## 9. Quinto giro: tutto l'emulatore, funzioni nuove e spiegazioni comprese (2026-12-26)

Partenza: `ea348eb`. CPU, assemblatore e scheda (`z80-emulator.js`, `assembler.js`, `scheda.js`) non sono cambiati dal primo giro, quindi per loro valgono le verifiche della sezione 4.

| ID | Gravità | Che cosa succedeva | Correzione | Stato |
|---|---|---|---|---|
| F01 | Media | Tabella dei comandi e «Come si assembla»: per SLA «il numero raddoppia» sempre, ma 200 diventa 144. Per SLA, SRA, SRL, SLI, RLC e RRC non si diceva che il bit che esce va nella spia C | `5a75e98`, `7e3f0da` | corretto |
| F02 | Bassa | DAA: «dopo una somma» e «un numero da 0 a 9». Vale anche dopo una sottrazione, e riguarda ogni cifra | `5a75e98` | corretto |
| F03 | Bassa | RST 0: «poi torna qui». Su questa scheda invece il monitor riparte da capo | `5a75e98` | corretto |
| F04 | Bassa | Riquadro Memoria: un indirizzo sbagliato («ciao», «90G0», vuoto) mostrava le celle di un altro indirizzo senza dirlo (era N02) | `0d870e9` | corretto |
| F05 | Bassa | Guasto del tasto 7: la guida non diceva che dopo i tasti arriva la domanda sul RESET (era N04) | `0d870e9` | corretto |
| F06 | Bassa | Caricando un programma di un byte: «Sono 1 byte, da 0000 a 0000» | `a3f68d9` | corretto |

Ogni correzione ha una prova che prima falliva. Nella guida è spiegato da dove comincia la lista delle celle.

Controllato senza trovare altri problemi:

- i testi della tabella dei 700 comandi, letti forma per forma; le undici lezioni e la teoria, con costanti e righe confrontate col monitor; il «primo programma» e i pulsanti «Fammi vedere» della guida, eseguiti;
- 64 percorsi degli esempi e tutti i conti scritti nei testi; «Lo scrivo io» con cifre sbagliate, NEXT saltati e RESET a metà;
- 19 file da caricare, normali e strani; dati salvati rovinati, memoria del browser piena o bloccata;
- 14 sequenze di 90 comandi a caso; 60 interruzioni della scheda simulata a metà di un esame; gli 11 guasti finti e la scheda sana;
- velocità a 30, 60, 120 e 144 Hz; 12 larghezze da 320 a 1920 px; 60 fotogrammi al secondo in ogni vista, memoria stabile;
- Firefox 153 e WebKitGTK 2.52: riquadro Assembly, tabella, caricamento, guida, scheda simulata.

Non verificato: scheda vera, «Invia alla scheda», iPhone e telefoni veri, Safari.

## 10. Versione per il telefono

Partenza: `158c08b`. Da computer non cambia niente: posizione e misura di ogni elemento sono uguali a prima (1440, 1100 e 900 px, tutti i tab e il riquadro Assembly in grande).

| ID | Gravità | Che cosa succedeva | Correzione |
|---|---|---|---|
| G01 | Alta | Riquadro Assembly in grande: la spiegazione aveva un quarto dello schermo, e la riga con i numeri da scrivere poteva restare tagliata | Titolo corto, tasti su quattro righe, «Nascondi tasti», riga sempre in cima |
| G02 | Media | Il tab «Circuito scheda» restava fuori dallo schermo | Cinque tab sempre in vista, fermi in alto |
| G03 | Media | Usando i tasti, il passo della guida non si vedeva più | Resta scritto in basso; toccandolo si torna alla guida |
| G04 | Media | Macchina a stati, Firmware e Debug: la scheda riempiva lo schermo, e in Debug stava sotto anche se il testo diceva «qui sopra» | Scheda compatta, anche nel tab Emulatore, e sempre per prima |
| G05 | Media | Telefono di lato: il display era enorme e i tasti non si vedevano | Display accanto ai tasti |
| G06 | Bassa | Mappa degli stati tagliata a destra; spiegazione dei componenti fuori dallo schermo; sotto-schede del Firmware nascoste | Si portano in vista da sole; sotto-schede su più righe |
| G07 | Alta | Seguendo un esempio, alla prima cifra di un byte la pagina scorreva giù, al racconto di che cosa fa il monitor (trovato da Davide sul suo iPhone; c'era anche prima) | La pagina si sposta solo quando lavora il programma, o a passo finito se non si preme altro |

Prove: quattro nuove, che cominciano con «telefono». Controllato anche con WebKitGTK 2.52, il motore di Safari per Linux. Non verificato: iPhone vero.

## 11. Pulizia: difetti, spiegazioni doppie, lavoro inutile

Partenza: `4a4ee3d`. Letta tutta la pagina e provata a mano; ogni difetto è stato riprodotto prima di correggerlo.

| ID | Gravità | Che cosa succedeva | Correzione |
|---|---|---|---|
| H01 | Alta | A «1 istruzione al secondo» caricare un esempio bloccava tutto | Con un esempio la velocità torna quella vera; alle velocità lentissime una scritta avvisa che i tasti quasi non rispondono |
| H02 | Media | «Ricomincia l'esempio» caricava quello scelto nella lista, non quello in corso | Riparte l'esempio in corso, con gli stessi numeri |
| H03 | Media | In pausa «Prossima fase» non faceva niente | Toglie la pausa e va avanti |
| H04 | Media | Il testo di memoria, registri e PC non si poteva selezionare né copiare: la pagina lo riscriveva 60 volte al secondo | Si riscrive solo quello che cambia |
| H05 | Bassa | Scegliendo un altro esempio nella lista, la spiegazione cambiava solo in parte | Resta quella dell'esempio in corso |
| H06 | Bassa | «Apri tutte le spiegazioni» sbagliava nome se le righe si aprivano a mano | Il nome segue le righe |
| H07 | Bassa | La tabella dei comandi diceva «Che cos'è A?» | «Che cos'è il registro A?» |
| H08 | Bassa | Il disegno del bus e l'analizzatore non andavano d'accordo sul rinfresco dopo M1 | Scritto che l'analizzatore non lo disegna |

Spiegazioni doppie tolte: nei passi di «Lo scrivo io» (le ripeteva il riquadro Assembly), in che cos'è un registro, nei colori dei segnali e nelle parole del tab Circuito, nelle istruzioni dell'editor del Firmware e nel collegamento della scheda (ora un tasto apre la guida al punto giusto). La memoria ha sempre «celle», lo Z80 «cassetti».

Lavoro della pagina: da circa 4150 a circa 620 modifiche al secondo nel tab Emulatore col monitor acceso, circa 60 in pausa.

Prove: cinque nuove. Non verificato: iPhone vero, Safari, scheda vera.

## 12. Firmware: ADDR tenuto premuto e controllo del monitor

Partenza: `8a430a9`. Novità: ADDR tenuto premuto per un secondo apre i registri, senza eseguire niente. Il monitor passa da 2166 a 2201 byte.

| ID | Gravità | Che cosa succedeva | Correzione |
|---|---|---|---|
| I01 | Media | Passo singolo su un salto o un RET con condizione: se l'indirizzo di arrivo cadeva nella memoria del monitor, la trappola FF ci finiva dentro. Il display mostrava registri sbagliati o il programma restava rovinato. Capita per esempio con `RET Z` a stack vuoto, dove c'è un numero a caso: 5 indirizzi su 512 facevano danni | Da FE00 in su le trappole non si mettono più |
| I03 | Media | A programma fermo il display mostrava il PC del programma e il riquadro «Registri dello Z80» quello del monitor, senza dirlo (trovato da Davide) | Due gruppi con scritto di chi sono: «Registri del tuo programma», uguali al display, e «Registri in uso adesso» |
| I02 | Media | Scheda collegata: premendo una cifra prima di aver lasciato DATA o RUN, la cifra si perdeva. Con la scorciatoia nuova sarebbe successo anche con ADDR | Il tasto precedente parte subito, poi la cifra |

Controllato senza trovare altri problemi (tutto in simulazione):

- ogni codice dello Z80, prefissi compresi, eseguito con un passo del monitor e poi da solo: registri e memoria uguali; HALT, RST e prefissi doppi rifiutati come previsto;
- migliaia di tasti a caso, brevi e lunghi, veri o mandati dalla schedina, confrontati con un modello del monitor;
- 1500 chiamate ai cinque servizi con registri a caso; 400 RESET in un momento qualsiasi di un passo; 400 pressioni con rimbalzi del tasto.

Limiti che restano: un salto con condizione su se stesso (`JR NZ,$`) nel passo singolo può non finire, e serve RESET; lo stack del programma deve stare in RAM, perché a ogni passo il monitor scrive 4 byte sotto SP.

Prove: 17, 18 e 19 in `prova.js`, tre in `prova_interfaccia.js`. Non verificato: scheda vera.

## 13. Registri in tempo reale e impostazioni divise per tab

Nel monitor, con i registri sul display, DATA fa andare avanti il programma da solo: un'istruzione ogni mezzo secondo. Prima DATA tornava alla memoria, cosa che ora fa solo ADDR. Il monitor passa da 2201 a 2304 byte. Il passo è lo stesso di RUN, quindi valgono gli stessi limiti.

Con la scheda collegata ogni passo parte solo quando scheda ed emulatore hanno finito quello prima e sono uguali: se c'è una differenza si fermano.

Le impostazioni dei riquadri del tab Firmware stanno nel pannello dell'ingranaggio, divise per tab, e l'indirizzo della schedina ESP32 è uno solo. Difetto trovato intanto: a tutta finestra, Esc chiudeva il riquadro invece delle impostazioni aperte sopra.

Prove: 20 in `prova.js`, tre in `prova_interfaccia.js`. Non verificato: scheda vera.

## 14. Tempo reale più comodo e memoria leggibile

Quando partono i registri in tempo reale l'emulatore passa da solo a 4 MHz e mette da parte la modalità didattica. Alla fine di un esempio la guida salta ai passi che mostrano il risultato, ma solo se in memoria c'è davvero quello atteso. «Esempi spiegati» sta nelle impostazioni. Nel riquadro Memoria, toccando una cella si legge il valore in esadecimale, decimale e binario.

Difetti corretti: dopo un passo singolo in modalità didattica, il tasto premuto subito dopo restava in attesa finché non si finivano le fasi a mano; sui telefoni stretti i registri del programma stavano uno sotto l'altro, ora le colonne sono 4, 3 o 2 secondo la larghezza.

Prove: quattro in `prova_interfaccia.js`. Non verificato: scheda vera, iPhone vero.

## 15. Controllo esteso del monitor e dell'emulatore

Partenza: `e9e0c9a`, con tutte le novità del 28 dicembre. Il monitor passa da 2304 a 2314 byte.

| ID | Gravità | Che cosa succedeva | Correzione |
|---|---|---|---|
| K01 | Media | Scheda collegata, registri in tempo reale: premendo ADDR sulla scheda per uscire, circa una volta su cinque il display tornava da solo nei registri. Il via per il passo dopo era già partito, e il monitor lo eseguiva anche se il tasto aveva fermato tutto | Il monitor controlla che il tempo reale sia ancora acceso prima di fare il passo |
| K02 | Bassa | RESET premuto proprio mentre il monitor prepara un passo (qualche decina di milionesimi di secondo): nel programma restava un FF al posto di un byte. Capitava in 6 punti su 218, 9 su 257 con un salto | Prima si salvano i byte e si segna il passo, poi si mettono gli FF: ora ogni punto è sicuro |
| K03 | Bassa | Modalità didattica accesa e registri in tempo reale: premendo RUN le istruzioni eseguite in quel fotogramma non venivano spiegate. Un esempio corto arrivava in fondo subito | L'emulatore si ferma nel punto in cui il tempo reale si spegne |

Limite scritto nel monitor e nella guida: durante un passo la cella dopo l'istruzione contiene FF, quindi un programma che legge o copia le proprie istruzioni un passo alla volta trova FF.

Controllato senza trovare altri problemi (in simulazione): circa 2,3 milioni di passi su programmi a caso confrontati con lo Z80 da solo, tolti i limiti già scritti; RESET dopo ognuna delle istruzioni di un passo; 145 fermate del tempo reale con la scheda simulata collegata, dopo la correzione K01; circa 7500 azioni a caso sulla pagina, a misura di computer e di telefono, senza errori; le 64 celle della memoria e il pannello delle impostazioni a cinque misure di schermo; i sette esempi in tempo reale.

Prove: 15 e 20 in `prova.js`, una in `prova_interfaccia.js`. Non verificato: scheda vera, iPhone vero.

## 16. Sei migliorie al monitor e all'emulatore

Il monitor passa da 2314 a 2437 byte: la EEPROM della scheda va riscritta.

- **NEXT tenuto premuto** torna alla cella prima, e nei registri al registro prima (codice tasto 24).
- **Tasti da 1 a 9 nei registri**: velocità del tempo reale, da un passo ogni 2,5 secondi a 20 al secondo; 0 rimette quella di partenza. Si azzera con RESET.
- **Velocità dello Z80**: quando il tempo reale finisce torna quella scelta prima.
- **Un passo indietro**: annulla l'ultima istruzione, fino a 200. Non c'è con la scheda vera collegata, perché lì non si può.
- **I tuoi programmi**, nelle impostazioni: salva nel browser, riprende l'ultimo programma scritto con i tasti, scarica e apre file.
- **Programmi in Assembly**: si scrivono nella pagina, che li traduce e li mette in memoria da 8000.

Prove: 21 e 22 in `prova.js`, sei in `prova_interfaccia.js`. Non verificato: scheda vera, iPhone vero.

## 17. Aiuti per scrivere in Assembly

In «Scrivi in Assembly», sotto il foglio:

- **La riga a parole**: che cosa fa, che cosa manca o che cosa non va, mentre si scrive.
- **Suggerimenti**: ricavati dalla tabella dell'assemblatore, quindi solo operandi che esistono. Si trovano anche con parole italiane («somma», «ripeti»).
- **Pezzi pronti**: 14 gruppi di righe con i numeri da scegliere. I nomi dei punti non si ripetono, e un pezzo non finisce mai dopo la fine del programma.

Prove: tre in `prova_interfaccia.js`. Non verificato: iPhone vero.

## 18. Suggerimenti nuovi e controllo di tutto il software

Novità in «Scrivi in Assembly»: una quarantina di comandi divisi per lavoro, suggerimenti anche per la riga dopo, codice a colori, grafica nuova su computer e telefono.

| ID | Gravità | Che cosa succedeva | Correzione |
|---|---|---|---|
| L01 | Bassa | Un valore dimenticato era spiegato male: `ds` da solo dava un messaggio in inglese, `ld a,` diceva «non capisco «»», `db` da solo non diceva niente e non metteva niente in memoria | Il messaggio dice che manca un numero o un nome |
| L02 | Bassa | `crea_js.py` con un errore in `monitor.asm` si fermava senza dire quale; lanciato da amministratore, z80asm cancellava `/dev/null` | Usa una cartella provvisoria e mostra l'errore di z80asm |

Controllato senza trovare altri difetti, tutto in simulazione:

- **Z80**: 44.500 istruzioni a caso confrontate con un secondo emulatore, tempi compresi. Resta diverso solo un dettaglio non documentato di `BIT n,(HL)`: i bit 3 e 5 dei flag.
- **Assemblatore**: 14.000 righe a caso confrontate con z80asm. Dove tutti e due accettano la riga i byte sono uguali, tranne due scritture che z80asm legge a modo suo (`and a,b` e `10%3` dentro una parentesi) e i blocchi `ds` che vanno oltre la cella FFFF, che nel trainer non esiste.
- **Firmware**: monitor, collaudo, diagnosi, esempi e `dante` riassemblati da zero, uguali ai file della repo e a quelli dentro la pagina.
- **Monitor**: circa 2700 tasti a caso, anche tenuti premuti o due insieme. RESET ha sempre fatto ripartire il monitor.
- **Editor**: circa 1600 azioni a caso su quattro misure di schermo, senza errori e con i colori sempre sopra le lettere giuste.
- **ESP32**: prove complete con i controlli di memoria del compilatore, più 172.000 messaggi a caso: nessun errore, bus sempre rilasciato.
- **Script**: quello che prepara i file per JLCPCB della scheda principale rifà gli stessi file.

Non verificato: scheda vera, ESP32 vero, iPhone vero, e lo script di produzione della schedina programmatore, che ha bisogno di KiCad.

## 19. Telefono: «Scrivi in Assembly» rifatto e impostazioni a tutto schermo

Partenza: due foto dall'iPhone di Davide. Con la tastiera aperta del programma si vedevano 4 righe, dietro spuntava la scheda e «Traduci» era coperto.

- **Barra in alto**: indietro, annulla, «Pezzi pronti» e «Traduci», sempre in vista. «Annulla» torna indietro fino a 100 modifiche.
- **Con la tastiera aperta**: circa 6 righe di programma, una frase corta e una riga di suggerimenti da scorrere. «Tutti» chiude la tastiera.
- **Con la tastiera chiusa**: i suggerimenti sono un elenco con la spiegazione accanto. Toccandoli la tastiera resta chiusa, a meno che servano le cifre di un numero.
- **Impostazioni**: tutto lo schermo. Lo sfondo copre la pagina anche dietro la tastiera, che su iPhone è trasparente.

| ID | Gravità | Che cosa succedeva | Correzione |
|---|---|---|---|
| M01 | Bassa | Su uno schermo largo 320 e basso (iPhone SE vecchio) la pagina usava la disposizione da telefono di lato e usciva di 9 px | Quella disposizione serve almeno 480 px di larghezza |
| M02 | Bassa | Nei suggerimenti i registri da soli (`a,`) avevano il colore dei comandi | Hanno il verde dei registri |

Prove: una nuova in `prova_interfaccia.js`, sei aggiornate. Non verificato: iPhone vero dopo la modifica.

## 20. L'elenco dei comandi che spariva, e un'icona per «Traduci»

| ID | Gravità | Che cosa succedeva | Correzione |
|---|---|---|---|
| O01 | Media | Sul telefono, toccando sotto il programma, il cursore finiva sulla riga di `rst 0x38` o dopo. Lì l'elenco dei comandi restava vuoto, anche chiudendo la tastiera o premendo «Tutti» | L'elenco c'è sempre. Il comando scelto va da solo prima della fine del programma, e una frase lo dice |
| O02 | Bassa | Se il testo cominciava con una riga vuota, scegliere un comando con il cursore in cima dava un errore | La posizione della prima riga ora è giusta |

Sul telefono «Traduci» è un'icona: una freccia che entra in un chip. Sul computer la stessa icona sta accanto alla scritta «Traduci e metti in memoria». Il tasto fa quello che faceva prima.

Prove: una nuova in `prova_interfaccia.js`, che mette il cursore in ogni posizione di sette programmi. Non verificato: iPhone vero.

## 21. Toccare un registro per sapere a che cosa serve

In «Registri dello Z80» ogni riquadro si può toccare. La spiegazione dice il compito del registro, come si usa in Assembly e che cosa conviene sapere; in cima c'è il numero che contiene, aggiornato di continuo. Sul computer sta accanto ai registri, sul telefono sale dal basso.

- **Quali**: i registri singoli, le coppie, i registri ombra, le spie una per una e i cinque numeri di «Dentro lo Z80».
- **Dove sono i testi**: `REG_SPIEGA` e `SPIE_F` in `index.html`.
- **Aggiunti dopo il confronto con lo Z80 Simulator IDE**: IFF1, IFF2 e IM, le spie X e Y, le spie del registro F', i colpi di clock e le istruzioni del programma, l'ultima istruzione e la prossima. I pulsanti NMI e INT non ci sono: sulla scheda quei due segnali non sono usati.
- **Che cosa contano i contatori**: le istruzioni tra 8000 e FDFF, senza il monitor e senza le trappole del passo-passo. `LDIR` e simili valgono una istruzione, con tutti i loro colpi di clock.
- **Mentre il numero cambia**: il riquadro del registro ora resta lo stesso elemento della pagina e cambia solo il testo dentro. Prima veniva rifatto a ogni cambio, e un tocco poteva andare perso.

Prove: tre nuove in `prova_interfaccia.js`, a cinque misure di schermo. Non verificato: iPhone vero.

## 22. Il codice macchina accanto all'Assembly

In «Scrivi in Assembly», accanto a ogni riga, compaiono i byte che finiranno in memoria, mentre si scrive.

- **Tessere**: una per byte, con lo stesso colore della parola da cui viene (comando, numero, nome, testo). L'assemblatore ora dice da dove viene ogni byte.
- **Computer**: la colonna sta a sinistra delle righe, con la cella del primo byte. **Telefono**: sta a destra, senza la cella, per lasciare posto al testo.
- **Toccando le tessere** una frase dice che cos'è ogni byte e in che celle va. Spiega anche i numeri di due byte, che lo Z80 vuole con le metà scambiate.
- **Toccando «+3»** si apre una finestrella con tutti i byte della riga, ognuno con la sua cella e, se è un testo, la sua lettera.
- **Gomma**: cancella tutto il foglio; la freccia curva, ora anche sul computer, lo rimette. Memoria e programmi salvati non cambiano.
- **Tasto «Codice macchina»**: mostra o nasconde la colonna, e la scelta resta salvata.

Prove: una nuova in `prova_interfaccia.js`, su cinque misure di schermo. Non verificato: iPhone vero.

## 23. «Scrivi in Assembly» con un tasto suo

Accanto all'ingranaggio c'è un tasto con un foglio, dentro un anello con i colori del titolo. Apre l'editor da qualunque tab, subito a tutta la finestra. Il tasto nelle impostazioni resta.

- **Chiudendo** si torna da dove si era partiti: alla scheda, oppure alle impostazioni.
- **Telefono**: i tre tasti stanno a destra e il titolo a sinistra, grande quanto lo spazio che resta.

Prove: una nuova in `prova_interfaccia.js`, su dodici misure di schermo. Non verificato: iPhone vero.

## 24. La memoria come sui display

Nel riquadro della memoria, accanto all'indirizzo, c'è l'interruttore «Come sui display». Spento, come all'inizio, a destra dei numeri c'è il testo ASCII. Acceso, ogni cella è disegnata con i segmenti che accenderebbe su una cifra: bit 6 = A, fino a bit 0 = G, e bit 7 = punto.

- **Finestrella**: la riga «Testo» diventa «Display», con il disegno e le lettere dei segmenti accesi.
- **Da FF00 a FF05** ci sono le sei cifre che il monitor sta mostrando.
- La scelta resta salvata nel browser.

Prove: una nuova in `prova_interfaccia.js`, che confronta i disegni con il display della scheda, su undici misure di schermo. Non verificato: iPhone vero.

## 25. La guida segue chi preme subito RUN

Con il display già su 8000 (appena caricato un esempio) il passo 1 chiedeva lo stesso di scrivere 8000. Chi premeva subito RUN faceva partire il programma, ma la guida restava al passo 1.

- **Ora** se il display è già sulla cella chiesta e si preme il tasto del passo dopo, il passo vale come fatto. Vale anche durante la scritta iniziale e con i registri aperti sul PC giusto.
- **Con RUN breve** la guida dice che si sta andando un'istruzione alla volta e fino a dove continuare. Da un'altra cella la guida resta ferma, come prima.

Prove: una nuova in `prova_interfaccia.js`, su computer e telefono, con e senza modalità didattica. Non verificato: iPhone vero, scheda collegata.

## 26. «Fine» chiude l'esempio

All'ultimo passo della guida il tasto «Fine» cambiava solo una scritta, «Esempio finito»: l'esempio restava aperto. Era così per tutti gli esempi.

- **Ora** tutto torna come appena aperta la pagina: si chiudono i passi, il riquadro dell'Assembly (anche a tutta la finestra) e la modalità didattica, la scheda si riaccende con la memoria da capo, e torna «Scegli un esempio».
- Funziona anche se il programma sta ancora andando o aspetta un tasto. Con la scheda vera collegata la memoria resta quella della scheda, che riceve un RESET.
- Il secondo clic di un doppio clic su «Avanti» non chiude l'esempio.

Prove: una nuova in `prova_interfaccia.js`, su computer e telefono. Non verificato: iPhone vero, scheda collegata.

## 27. Nei tasti dell'editor solo il simbolo

In «Scrivi in Assembly» i tasti hanno solo il simbolo, su computer e telefono. «Traduci e metti in memoria» tiene la scritta sul computer; sul telefono era già un'icona.

- **Il nome** compare fermandosi col mouse sul tasto, e resta per chi usa un lettore di schermo. La guida ha un elenco con tutti i simboli.
- **«Torna al foglio»** non c'è più: dai pezzi pronti ci riporta la freccia in alto a sinistra.

- **Nel tab Debug** hanno solo il simbolo anche «Copia» e «Pulisci». Dopo la copia compare per un momento una spunta verde, o una croce rossa se il browser non la permette.

Prove: due nuove in `prova_interfaccia.js`, su più misure di schermo. Non verificato: iPhone vero.

## 28. Una frase che scorre e una moneta, tra i pezzi pronti

In «Pezzi pronti» c'è «Fai scorrere una frase»: fino a 100 caratteri, tre velocità, e la scelta se ricominciare o passare una volta sola. Un tasto la ferma sempre.

- **Anteprima**: la frase scorre già nel riquadro, alla velocità scelta. Se un segno non si può disegnare, la pagina dice quale.
- **Nel programma** i disegni delle lettere stanno in fondo, una riga per parola. Il monitor non cambia.
- **«Lancia una moneta»**: esce TESTA o CROCE secondo l'ultimo bit del registro R, letto quando si lascia il tasto. Il giro con cui il monitor aspetta il tasto legge 81 comandi, un numero dispari: a ogni giro R passa da pari a dispari e viceversa. Se un giorno quel giro cambia, bisogna ricontare.
- Ogni riga dei due pezzi ha il suo commento. Un commento lungo esce dal foglio: toccando la riga si legge intero nella frase sotto.

Prove: due nuove in `prova_interfaccia.js`. Una confronta con la frase tutto quello che passa sul display, l'altra fa 40 lanci. Non verificato: iPhone vero, scheda vera.

## 29. Gli esempi sul telefono a tutto schermo

Seguire un esempio sul telefono era macchinoso: il passo era scritto in due posti, la pagina saltava di 1500 px quando il programma partiva, e per andare avanti c'erano tre comandi diversi in punti diversi.

- **Ora** l'esempio si apre in una schermata sola, che non scorre: display in alto, e in basso che cosa fare con un unico tasto, «Avanti». Preme i tasti della scheda al posto di chi guarda, oppure fa eseguire la prossima riga del programma.
- Chi vuole preme i tasti da solo: quello giusto è illuminato. Se il display è altrove, «Avanti» torna prima alla cella giusta.
- Quattro linguette scelgono che cosa guardare: spiegazione, programma, registri, memoria. La freccia in alto riduce l'esempio e torna la pagina di prima.
- La versione per computer non cambia.

Prove: cinque nuove in `prova_interfaccia.js`: interi esempi solo con «Avanti» a quattro misure di schermo, e tutti i comandi uno per uno. Non verificato: iPhone vero, scheda collegata.

## 30. Più spazio al foglio dell'editor

Sul computer, con «Scrivi in Assembly» a tutta la finestra:

- **La frase** che spiega la riga è in alto, accanto ai tasti, insieme a «Pezzi pronti».
- **I suggerimenti** stanno in una colonna sola a destra. Il foglio prende tutto il resto, e non cambia misura quando arriva la risposta di «Traduci».

Prove: una nuova in `prova_interfaccia.js`, da 900 a 1920 px. Il riquadro piccolo e il telefono restano com'erano.

## 31. L'avviso giallo solo a byte finito

Con «Lo scrivo io», premendo la seconda cifra di un byte giusto l'avviso «Attento» compariva per un attimo.

- **Perché**: la pagina contava i tasti premuti, ma il monitor salva la cifra qualche centesimo di secondo dopo. In quell'attimo le cifre risultavano due e in memoria ce n'era ancora una sola.
- **Ora** contano le cifre che il monitor ha salvato davvero. L'avviso compare solo quando il byte è finito ed è sbagliato, e si spegne appena si ricomincia a scriverlo.

Prova: una nuova in `prova_interfaccia.js`, che si accorge dell'avviso anche se dura un fotogramma solo.

## 32. Controllo delle novità del 31 dicembre

Controllati «Fine», gli esempi a tutto schermo sul telefono, i due pezzi pronti nuovi, i tasti con il simbolo, l'editor largo e l'avviso giallo. Sette difetti, tutti corretti:

- **M01** Sul telefono contatore e scritta non finivano mai con «Avanti»: mentre correvano spariva la frase «Premi un tasto». Ora si legge, e «Avanti» preme il tasto.
- **M02** «Avanti» teneva premuto RUN per 4 secondi. Ora lo lascia appena compare «run», dopo poco più di uno.
- **M03** Toccando «indietro» mentre RUN era premuto, il tasto restava giù e il programma partiva lo stesso.
- **M04** Riducendo o chiudendo l'esempio mentre correva veloce, quello dopo partiva a velocità vera.
- **M05** «Ricomincia l'esempio» non tornava a «Una riga alla volta».
- **M06** Nell'editor, se una riga saltava a un nome che non c'è e aveva un appunto lungo, si leggeva l'appunto e non il problema.
- **M07** Nei browser senza `::details-content` (iPhone prima di iOS 18.4) la linguetta «Programma» era tagliata e non scorreva. Provato togliendo quella regola in Chromium, non su un iPhone vero.

Prove: due nuove in `prova_interfaccia.js` e una allungata; M07 è stato provato a mano. Non verificato: iPhone vero, scheda collegata.

## 33. Registri spiegati con una scena di casa («Canovaccio»)

Ogni spiegazione comincia con una scena in cui mamma Luisa fa la parte dello Z80, poi «Chi è chi» collega la scena ai termini tecnici. I testi sono in `SCENE`, accanto a `REG_SPIEGA`, in `index.html`: un registro nuovo ha bisogno di una voce in tutti e due. Al posto di «pezzo esterno» ora c'è «periferica».

Nella scena ci sono solo cose che possono capitare in casa: le parole tecniche cominciano da «Chi è chi». I registri con lo stesso compito hanno la stessa scena, e ogni registro ombra riprende quella del suo registro con una frase in più (`SCENE_OMBRA`).

Prove: quella dei registri in `prova_interfaccia.js` controlla che ogni riquadro abbia la sua scena, un'altra che nelle scene non ci siano parole tecniche. Non verificato: iPhone vero.

## Rilanciare le prove

```
node sim/emulatore/prova.js
node sim/emulatore/prova_interfaccia.js     # serve Playwright con Chromium; 1/3, 2/3 e 3/3 insieme fanno prima
```
