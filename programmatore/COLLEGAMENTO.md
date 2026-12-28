# Collegare la scheda vera all'emulatore

La scheda e l'emulatore eseguono lo stesso programma nello stesso momento. I tasti passano da una parte
all'altra e, a ogni istruzione, l'emulatore confronta i propri registri e le celle scritte con quelli dello
Z80 vero. Se qualcosa è diverso si fermano tutti e due e l'emulatore dice che cosa non torna.

Il circuito è quello della rev. B, senza modifiche. Il collegamento è stato provato **solo in simulazione**,
non ancora su una scheda vera.

## Cosa serve

1. Il nuovo `sim/firmware/monitor.bin` nella EEPROM: con quello vecchio l'emulatore avvisa e non si collega.
2. Il nuovo programma nell'ESP32 (cartella `firmware/programmatore_eeprom/`, si carica come spiegato nel
   [README](README.md)).
3. Computer (o telefono) ed ESP32 sulla stessa rete Wi-Fi.

## Come si usa

1. Nell'emulatore premi il tasto con l'ingranaggio e, in **«Collega la scheda vera»**, scrivi l'indirizzo della schedina e premi
   «Collega la scheda vera (Wi-Fi)». Si apre una finestrella: lasciala aperta, fa da tramite.
2. L'emulatore copia **dalla scheda** la RAM da 8000 a FDFF: i programmi scritti sulla scheda restano, e da lì
   in poi le due RAM partono uguali. Quando carichi un esempio, invece, le sue celle vengono scritte anche
   nella RAM della scheda.
3. Carica un esempio e usa i tasti dell'emulatore o quelli della scheda, è lo stesso.
4. Con la modalità didattica la scheda fa una istruzione e poi aspetta: riparte quando l'emulatore ha finito
   la spiegazione. Il display resta acceso, perché il MAX7219 lo rinfresca da solo.
5. Con i registri in tempo reale (DATA nei registri) la scheda non va avanti da sola: ogni passo lo chiede
   l'emulatore, con il codice 23, solo dopo aver controllato che quello prima sia uguale.
6. Se qualcosa non torna, apri il tab **Debug** (vedi sotto).

Senza scheda si può provare tutto con **«Prova con una scheda simulata»**. La spia SCHEDA accanto a HALT è verde
quando scheda ed emulatore sono uguali, rossa se c'è una differenza (e le impostazioni si aprono da sole). Toccandola si
va al tab Debug.

## Il tab Debug

Il terminale scrive tutto quello che succede: tasti, passi, registri cambiati, differenze. ⛶ lo allarga a tutta la
finestra. Nel tab c'è anche una guida passo passo.

- **«Diagnosi»** prova, nell'ordine: Z80, firmware nella EEPROM, linee A0-A14 e celle della RAM da 8000 a FDFF. Se sono
  a posto manda alla scheda dei programmini (`sim/firmware/diagnosi.asm`): uno prova Z80 e memorie a 4 MHz, uno accende
  tutto il display, uno legge i tasti. Per display, tastiera e RESET chiede a te che cosa vedi e ti fa premere i tasti.
  Alla fine dice la causa più probabile e che cosa controllare. La RAM torna com'era; un programma in corso viene fermato.
- **Se la scheda non riesce ad allinearsi** resta collegata in «solo comandi»: si può comunque provarla, perché le
  memorie le legge l'ESP32 anche quando il monitor non parte. Con la scheda vera la ricerca della causa parte da sola.
- **La riga dei comandi** sotto il terminale: `leggi`, `scrivi`, `prova`, `confronta`, `linee`, `tasto`, `esegui`,
  `registri`, `reset`, `prova z80`, `prova display`, `prova tastiera`, `diagnosi`, `collega`. «aiuto» li spiega.
- **I comandi si vedono anche sul tastierino**: si illuminano i tasti equivalenti (per esempio ADDR 9002 DATA 3C) e il
  display mostra la risposta della scheda. È una dimostrazione: solo `tasto`, `esegui` e `reset` premono davvero.
- **«Confronta la RAM»** rilegge le 32256 celle e le confronta con quelle dell'emulatore, senza scrivere.
- **«Guasto da simulare»** mette un difetto in una scheda simulata (RAM, firmware, display o tastiera) e propone, passo
  per passo, i comandi per scoprirlo.

La causa indicata è la più probabile, non una certezza: un contatto che va e viene può comportarsi bene proprio durante
la prova. FE00-FFFF è del monitor e non viene provata cella per cella.

Dopo aver cambiato `diagnosi.asm`: `python3 sim/firmware/crea_diagnosi.py`, poi `node sim/emulatore/prova.js`.

## Limiti

- A piena velocità un programma non si può fermare a metà: il confronto si fa quando torna al monitor.
- Non si vede ciò che succede *durante* un'istruzione sulla scheda vera: le fasi mostrate sono quelle
  dell'emulatore.
- LEGGI dipende dall'istante in cui si preme il tasto, e il registro R conta i cicli: per questi valori
  l'emulatore prende quelli della scheda invece di segnalare una differenza. Fa lo stesso con `IN` e con i bit
  3 e 5 dei flag, che non sono documentati.
- Tutto passa dalla RAM: se la zona FF50-FF6F o le linee dei dati sono guaste, il collegamento non parte.

## Che cosa arriva davvero dalla scheda

- **Dalla scheda**: i tasti, i registri a ogni passo del programma, le celle scritte, la RAM quando la controlli.
- **Calcolati dall'emulatore**: la riga evidenziata nella scheda Firmware, le fasi delle istruzioni, i «Segnali
  dal vivo» nello schema e l'analizzatore logico. Mostrano come dovrebbe andare: l'ESP32 è troppo lento per
  seguire quelle linee. Per vedere i segnali veri serve un analizzatore logico sul connettore DEBUG (J2): il piedino 9 porta /M1, che segna l'inizio di ogni istruzione.
- Breakpoint e pausa della scheda Firmware fermano solo l'emulatore.

## La cassetta della posta (FF50-FF6F)

L'ESP32 non può leggere i registri dentro lo Z80. Ogni 15 ms chiede il bus con /BUSREQ, legge o scrive
queste celle in meno di un millisecondo e lo restituisce. I registri li salva il monitor (FF20-FF37).

| Cella | Nome | Chi la scrive | Cosa contiene |
| --- | --- | --- | --- |
| FF50-51 | P_FIRMA | monitor | `5A C1`: questo monitor sa usare il collegamento |
| FF52 | P_AVVII | monitor | aumenta a ogni RESET |
| FF53 | P_MODO | ESP32 | 0 scollegato, 1 collegato, 2 a passi |
| FF54 | P_CMD | ESP32 | 1 tasto, 2 passo, 3 fine; il monitor rimette 0 quando lo prende |
| FF55 | P_ARG | ESP32 | codice del tasto (FF = nessuno; 23 = passo dei registri in tempo reale) |
| FF56 | P_STATO | monitor | 0 al lavoro, 1 aspetta un tasto, 2 fermo tra due passi, 3 dentro TASTO |
| FF57 | P_SEQ | monitor | quanti tasti sono stati presi |
| FF58 | P_PASSI | monitor | quanti passi sono stati fatti |
| FF59 | P_ESITO | monitor | ultimo passo: 0 fatto, 1 non si può fare (RST, salto a se stesso, HALT) |
| FF5A-5C | | monitor | uso interno |
| FF60-6F | P_CODA | monitor | ultimi 16 tasti; bit 7 = premuto sulla scheda, bit 6 = preso da LEGGI |

## I messaggi tra finestrella ed ESP32

WebSocket sulla porta 81, testo, numeri in esadecimale.

| Verso la scheda | | Dalla scheda | |
| --- | --- | --- | --- |
| `M0` `M1` `M2` | modo | `S` + 68 byte | FF50-FF6F, FF00-FF0B, FF20-FF37 |
| `T05` | tasto | `Daaaa bb..` | dati letti |
| `P05` / `PFF` | passo, con o senza tasto | `Kaaaa` | scrittura fatta |
| `F` | fine programma | `N05` | tasto non preso da nessuno |
| `R` | RESET | `E testo` | errore |
| `Laaaa nnnn` | leggi (al massimo 256 byte) | | |
| `Waaaa bb..` | scrivi, solo in RAM | | |
| `Caaaa bb..` | prova la RAM: scrive, rilegge e rimette a posto | `Caaaa bb..` | i byte riletti |
| `A` | prova le linee A0-A14 | `Axxxx` | linee guaste, un bit per linea |
| `S` | chiedi lo stato | | |

## Dove sta il codice

- `sim/firmware/monitor.asm`: le routine `ponte_...` dentro il monitor.
- `firmware/programmatore_eeprom/ponte.h`: la parte dell'ESP32.
- `sim/emulatore/ponte.js`: la parte dell'emulatore e la scheda simulata.
- `firmware/prova_ponte/`: prova sul computer il programma vero dell'ESP32 con uno Z80 simulato. Serve g++ e
  Node.js; da quella cartella `sh prova.sh` (circa due minuti).
