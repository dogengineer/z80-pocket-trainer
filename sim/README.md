# Prove digitali della scheda (prima di produrla)

Questa cartella contiene tre modi di provare lo Z80 Pocket Trainer rev. B senza
averlo ancora in mano. Nessuno di questi file serve a JLCPCB: sono solo per noi.

| Cartella / file | Cosa fa | Cosa ti serve |
|---|---|---|
| `verifica_netlist.py` | Legge la netlist dallo schema e controlla, chip per chip, che ogni piedino vada al segnale giusto; ricava la mappa di memoria e I/O, la tastiera e il display | Python 3 e KiCad 9 (usa `kicad-cli`) |
| `emulatore/index.html` | La scheda emulata: display, tasti, LED HALT, registri, memoria | Solo un browser (doppio clic sul file) |
| `emulatore/prova.js` | Prove automatiche dell'emulatore e degli esempi (più di 130 verifiche) | Node.js 18 o più |
| `emulatore/prova_interfaccia.js` | Prove automatiche dell'interfaccia in un browser vero | Node.js e Playwright con Chromium |
| `firmware/monitor.asm` | Firmware monitor: guardi e scrivi la memoria, vedi i registri, esegui i programmi un'istruzione alla volta | `z80asm` per riassemblarlo |
| `firmware/test_scheda.asm` | Firmware di collaudo: prova la RAM, scrive sul display, legge i tasti. Va bene anche sulla scheda vera | `z80asm` per riassemblarlo |
| `esempi/` | Sette programmi spiegati passo passo (somma, sottrazione, moltiplicazione, divisione, contatore, tasti, scritta) | `z80asm` per riassemblarli |
| `spice/` | Simulazione elettrica di oscillatore a quarzo e circuito di reset | ngspice (già incluso in KiCad 9) |

## 1. Verifica dei collegamenti

Dalla cartella della repo:

```
python3 sim/verifica_netlist.py
```

Le piedinature degli integrati sono scritte nello script prese dai datasheet,
non dai simboli KiCad: così, se un simbolo avesse un piedino sbagliato, lo
script se ne accorgerebbe. Alla fine deve dire
`RISULTATO: nessun errore di collegamento trovato.`

## 2. Emulatore

Apri `sim/emulatore/index.html` con Firefox o Chrome (doppio clic), oppure
usalo online: <https://dogengineer.github.io/z80-pocket-trainer/>. Parte
con il monitor. Per provare un altro programma nella EEPROM (per esempio
`firmware/test_scheda.bin`): tab **Firmware**, **Modifica il codice**,
**Carica .bin o .asm**.

Tasti del computer: `0`-`9` e `A`-`F`, `Z` = ADDR, `X` = DATA, `N` = NEXT,
`R` = RUN, `Esc` = RESET.

Prove automatiche (facoltative):

```
node sim/emulatore/prova.js
```

Il core Z80 è [z80-emulator](https://github.com/lkesteloot/trs80) di Lawrence
Kesteloot (licenza MIT, file `LICENZA-z80-emulator.txt`), che supera la suite
di test z80-test. Il resto della scheda (memorie, porte, tastiera, MAX7219) è
in `emulatore/scheda.js`.

La scheda **Firmware** della pagina mostra il sorgente del monitor riga per
riga in italiano, con breakpoint e passo-passo, e permette di modificarlo:
l'assemblatore dentro la pagina (`emulatore/assembler.js`) produce gli stessi
byte di z80asm, poi il nuovo monitor si prova nell'emulatore e si scarica come
.bin da scrivere nella EEPROM. **Carica .bin o .asm** fa partire un
programma dal computer, già tradotto o in Assembly: per provarlo ci sono
`dante.bin` e `dante.asm` in [firmware_di_esempi](../firmware_di_esempi/).

Il tasto rotondo con l'ingranaggio apre le impostazioni: velocità, pausa e **Collega la scheda vera**, che fa andare insieme emulatore e scheda e li confronta a ogni passo
(`emulatore/ponte.js`). Il tab **Debug** cerca la causa di
un guasto e ne simula alcuni. Si prova anche senza hardware, con la scheda simulata: vedi
[programmatore/COLLEGAMENTO.md](../programmatore/COLLEGAMENTO.md).

Il tasto rotondo col punto interrogativo, in alto a destra, apre la **guida** all'uso,
un capitolo per tab. Il testo sta nel `<dialog id="gd">` di `index.html`: chi
cambia l'emulatore aggiorna anche quello, con spiegazioni complete, semplici e
naturali (a che cosa serve, che cosa premere, che cosa si vede). In grassetto
solo i nomi scritti davvero sulla pagina. `node sim/emulatore/prova_interfaccia.js guida`
fallisce se un tasto non è spiegato o se la guida ne nomina uno che non c'è.

## 3. Firmware di collaudo

```
sudo apt install z80asm
cd sim/firmware
z80asm -i test_scheda.asm -o test_scheda.bin
z80asm -i monitor.asm -o monitor.bin
python3 crea_js.py        # copia i .bin dentro emulatore/index.html
```

Nel tab **Firmware** ogni riga di `monitor.asm` ha la sua spiegazione in parole
semplici. I testi sono nella costante `PERCHE` di `emulatore/index.html`: chi
cambia il monitor aggiorna anche quelli. `node sim/emulatore/prova_interfaccia.js "ogni riga del monitor"`
dice quali righe sono rimaste senza.

Sulla scheda vera: si scrive `test_scheda.bin` nella EEPROM AT28C256 col
programmatore, a partire dall'indirizzo 0000. All'accensione deve comparire
`PASS` (scritto `PA55` dai 7 segmenti), poi `000000`; ogni tasto 0-F entra da
destra. Se la RAM ha un guasto compare `Er` + l'indirizzo e si accende il LED HALT.

## 4. Firmware monitor

È il programma che resterà nella EEPROM. Il display mostra `AAAA DD`
(indirizzo e contenuto); il punto decimale indica cosa stai modificando.

All'accensione e dopo RESET scorre la scritta «Z80 MAIErOn» (circa 3,6
secondi, una volta sola). Un tasto qualsiasi la interrompe e vale già come
primo tasto. Sul display a 7 segmenti la Z ha la stessa forma del 2, la M è
approssimata, r e n sono minuscole.

| Tasto | In modo memoria | In modo registri |
|---|---|---|
| ADDR | scrivi l'indirizzo con 0-F | torna alla memoria, sul PC |
| DATA | scrivi il byte con 0-F | avvia e ferma i **registri in tempo reale** |
| NEXT | cella successiva | registro successivo: PC AF bC dE HL SP, `IH` = IX, `IY`, poi i registri ombra con due punti `A.F.` `b.C.` `d.E.` `H.L.` |
| RUN | esegue **una** istruzione dall'indirizzo mostrato e mostra i registri | un altro passo |
| RUN tenuto 1 s | esegue il programma a piena velocità | continua a piena velocità |
| NEXT tenuto 1 s | cella precedente | registro precedente |
| 0-9 | cifre dell'indirizzo o del byte | velocità del tempo reale: 1 lenta, 5 mezzo secondo, 9 veloce, 0 quella di partenza |
| ADDR tenuto 1 s | apre i registri, senza eseguire niente | torna al primo registro, PC |
| DATA tenuto 1 s | cambia la luminosità del display | cambia la luminosità del display |

Con ADDR tenuto premuto i registri si rivedono quando vuoi, purché nessun programma stia correndo. Nella pagina
il riquadro «Registri dello Z80» mostra sia quelli del programma, gli stessi del display, sia quelli in uso adesso, che
a programma fermo sono del monitor. PC è il punto in
cui il programma si è fermato, non la cella che stavi guardando: RUN riprende da lì, e ADDR torna alla
memoria in quella cella.

**Registri in tempo reale**: con i registri sul display, DATA fa andare avanti il programma da solo, un'istruzione ogni
mezzo secondo, e il valore si aggiorna ogni volta. NEXT cambia registro senza fermarlo. DATA lo ferma, RUN lo ferma e fa
un passo, ADDR torna alla memoria. Alla fine del programma compare «FinE»; su HALT «HALt» e, se il passo non si può
fare, «Err». I tasti 1-9 cambiano la velocità, da 2,5 secondi a 5 centesimi per istruzione, e il
display scrive `UEL` e il numero. Il tempo di partenza è `VIVO_T` in `monitor.asm`. A piena velocità non si può: lo Z80 è tutto occupato dal programma.

Esempio: `DATA 3E NEXT 42 NEXT 32 NEXT 00 NEXT 90 NEXT FF`, poi `ADDR 8000` e
`RUN` tre volte. I programmi vanno in RAM (da 8000h) e finiscono con `FF`
(RST 38h) invece di `76` (HALT): così il monitor riprende il controllo e mostra
i registri. Il RESET non cancella la RAM.

Il passo-passo mette un `FF` temporaneo dopo l'istruzione (e sulla
destinazione di un salto), esegue, poi rimette i byte originali. Per questo
funziona solo in RAM; le CALL a routine in EEPROM vengono eseguite in un passo
solo; `JR $` e `JP $` (salto su se stessi) non si possono fare passo-passo: il display mostra `Err`.

Se premi RESET quando un passo non è finito (per esempio una `CALL 0046` che aspetta un tasto), il monitor toglie gli `FF`
temporanei e rimette i byte originali: il programma in RAM resta com'era.

### Servizi del monitor (per i tuoi programmi)

Routine a indirizzi fissi nella EEPROM, da chiamare con `CALL`. Non cambiano
BC, DE e HL.

| Indirizzo | Nome | Cosa fa |
|---|---|---|
| `003Dh` | RISULTATO | scrive `=` e il numero di HL in decimale, per esempio `= 42`. Se non sta nelle 6 cifre scorre una volta, poi resta fermo l'inizio. A = 0 numero intero, 1 con segno, 2 con la virgola (D = resto, E = divisore, al massimo 8 cifre dopo la virgola) |
| `0040h` | MOSTRA | display = HL (4 cifre) e A (2 cifre) in esadecimale |
| `0043h` | PAUSA | aspetta A × 10 ms |
| `0046h` | TASTO | aspetta un tasto e il suo rilascio; A = codice (0-F, 10h ADDR, 11h DATA, 12h NEXT, 13h RUN) |
| `0049h` | LEGGI | A = tasto premuto in questo momento, oppure FFh |
| `004Ch` | SEGM | mostra 6 byte di segmenti presi da (HL) (bit 7 = punto, 6 = A … 0 = G) |

### Esempi spiegati

In `esempi/` ci sono sette programmi; nelle righe `;;` in cima a ogni file
c'è la spiegazione (cosa fa, la matematica, l'uso pratico) e le righe
`;;passo TASTI ~ DISPLAY ~ COSA FARE ~ PERCHÉ ~ COSA SUCCEDE DENTRO` della guida (`_` = cifra spenta,
`*` = qualsiasi). Nell'emulatore, tasto con l'ingranaggio, «Esempi spiegati», il pulsante
«Carica nella RAM» carica il monitor, mette il programma da 8000h e i dati di
prova; accanto alla scheda compare la guida, che passa al passo successivo quando
hai premuto i tasti giusti e il display mostra quello atteso. Dopo aver
modificato un esempio:

```
python3 sim/esempi/crea_esempi.py   # assembla gli esempi e li copia in index.html
node sim/emulatore/prova.js         # li prova tutti
```

Quando carichi un esempio compare, già accesa, la **modalità didattica**
(riquadro Registri, si può spegnere; per un programma tuo si accende dalle
impostazioni): il programma in RAM va al rallentatore, da 1
passo ogni 3 secondi fino a 20 al secondo, oppure a mano con «Prossima fase» (scelta predefinita), oppure a 4 MHz reali: in quel caso fasi e diagramma del bus non si vedono. Il monitor e i
suoi servizi vanno invece a velocità piena. A ogni istruzione si illuminano i
registri, le celle di memoria e la porta che sono cambiati. Che cosa sta
facendo lo Z80 è scritto nel riquadro «Il tuo programma in Assembly step by
step», sotto la riga che sta eseguendo; «Dentro lo Z80» (PC, IR, bus) sta nel
riquadro dei registri, sotto di essi.
Con «Mostra le fasi» ogni istruzione è divisa nelle sue fasi (prelievo
dell'opcode, decodifica, byte successivi, letture e scritture in memoria,
risultato), ricostruite dagli accessi al bus, con PC, IR, bus indirizzi, bus
dati e registro temporaneo WZ. Nelle fasi che usano il bus c'è anche il
diagramma dei tempi (come nel datasheet Z80): CLK, A0-15, /M1, /MREQ, /RD,
/WR, /RFSH e D0-7 con i valori veri, a 4 MHz (250 ns per colpo di clock: un
ciclo M1 dura 1 µs, una lettura o una scrittura 750 ns).

**Numeri e frase a scelta.** Per somma, sottrazione, moltiplicazione e
divisione si scelgono i due numeri in decimale (da 0 a 255): l'emulatore li
mette in 9000h e 9001h e la guida spiega la conversione decimale →
esadecimale (divisioni per 16) e il conto fatto in colonna in esadecimale,
con riporti e prestiti. Per la scritta si scrive una frase normale (massimo
100 caratteri): le lettere vanno in RAM come codici ASCII e il programma Z80
le traduce in segmenti con una tabella di 64 byte (ASCII 20h-5Fh; minuscole
come maiuscole; K M V W X Z sono approssimate, le lettere accentate diventano
senza accento). La guida mostra lettera → codice ASCII decimale →
esadecimale → segmenti.

Sulla scheda vera gli stessi `.bin` si scrivono in RAM da 8000h con DATA e
NEXT, un byte alla volta.

## 5. SPICE

```
cd sim/spice
ngspice -b reset.cir
ngspice -b oscillatore.cir      # circa 1 minuto, file di uscita grande (~200 MB)
python3 analizza.py oscillatore.dat
ngspice -b rneg.cir             # margine di innesco del quarzo
```

Il grafico dei risultati è `spice/risultati.png`.

## Cosa queste prove NON garantiscono

Controllano la logica dello schema e che il programma "giri" su quei
collegamenti. Non possono vedere: saldature, chip difettosi o falsi, impronte
con piedini numerati diversamente dal componente reale (soprattutto display e
connettore USB), disturbi e cadute sull'alimentazione, il quarzo reale.
