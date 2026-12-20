# Programmatore EEPROM (rev. B)

Schedina che si monta **sotto** la scheda principale e scrive la EEPROM AT28C256 senza toglierla
dallo zoccolo. Usa un **Seeed XIAO ESP32-C3** con Wi-Fi: dall'emulatore premi «Invia alla scheda», oppure
apri la sua pagina web e carichi un file `.bin`.

![Schedina vista da sotto](render_sotto.png)

## Come funziona

1. L'ESP32 chiede il bus allo Z80 abbassando **/BUSREQ** e aspetta **/BUSACK** basso: da quel momento lo Z80
   ha staccato indirizzi, dati e segnali di controllo.
2. Due espansori **MCP23S17** (SPI) pilotano A0-A15 (U2) e D0-D7 più /MREQ, /RD, /WR, /IORQ e /WE della
   EEPROM (U3).
3. Il programma viene scritto a pagine da 64 byte (le pagine uguali vengono saltate), poi tutto viene riletto
   e confrontato.
4. L'ESP32 rilascia il bus e dà un RESET allo Z80, che riparte col nuovo firmware.

Un 74HCT125 alza a 5 V i segnali SPI che escono dall'ESP32 (che lavora a 3,3 V); il segnale che torna
(MISO) passa per un partitore 1k/2k. Le resistenze RN1 tengono alti /MREQ, /RD, /WR e /IORQ quando nessuno
li comanda, così il 74HCT244 della tastiera non si accende per sbaglio.

## Connettore PROG (J3 sulla principale, J1 sulla schedina)

Strip 2 x 20 a passo 2,54. Sulla principale è un pettine maschio saldato **dal lato saldature** (sotto),
tra i display e lo Z80; sulla schedina è una femmina a basso profilo (Samtec CES-120-01-L-D).

| Pin | Segnale | Pin | Segnale |
| --- | --- | --- | --- |
| 1 | A10 | 2 | A9 |
| 3 | A11 | 4 | A8 |
| 5 | A12 | 6 | A7 |
| 7 | A13 | 8 | A6 |
| 9 | A14 | 10 | A5 |
| 11 | A15 | 12 | A4 |
| 13 | D0 | 14 | A3 |
| 15 | D1 | 16 | A2 |
| 17 | D2 | 18 | A1 |
| 19 | D3 | 20 | A0 |
| 21 | D4 | 22 | GND |
| 23 | D5 | 24 | RST_RC (nodo del tasto RESET) |
| 25 | D6 | 26 | /ROMWE (scrittura EEPROM) |
| 27 | D7 | 28 | GND |
| 29 | GND | 30 | /BUSREQ |
| 31 | +5V | 32 | GND |
| 33 | +5V | 34 | /BUSACK |
| 35 | GND | 36 | /WR |
| 37 | /IORQ | 38 | /RD |
| 39 | GND | 40 | /MREQ |

Sulla principale /ROMWE ha una resistenza di pull-up (R18, 10k): **senza schedina la EEPROM è protetta in
scrittura**, come nella rev. A.

## Alimentazione dell'ESP32

Lo XIAO è sempre acceso insieme al trainer: prende i 5 V dal connettore (pin 31 e 33) attraverso il diodo D1
(1N5819) e li porta al suo piedino 5V. Dentro lo XIAO un regolatore li abbassa a 3,3 V per l'ESP32: non serve
un regolatore in più. Il diodo è quello che chiede Seeed quando si alimenta lo XIAO dal piedino 5V, e impedisce
che la USB dello XIAO (quando la colleghi per caricare il firmware) alimenti la scheda principale.

Il Wi-Fi dell'ESP32 fa picchi di circa 350 mA: per questo dopo il diodo c'è C5 (47 µF), che dà la corrente dei
picchi senza far scendere i 5 V dello XIAO. Consumo medio della schedina circa 80-100 mA: con la scheda
principale si resta sotto i 500 mA del fusibile. Gli MCP23S17 e il 74HCT125 sono alimentati a 5 V dalla scheda,
non dai 3,3 V dello XIAO (che alimentano solo R1 e R2).

## Ponticello JP1 (protezione)

JP1 è un **ponticello a filo**: un pezzetto di reoforo (il gambo tagliato di una resistenza) saldato nei due
fori. Un pettine con il cavallotto sarebbe alto 8,5 mm e non ci starebbe sotto la schedina.

- **Filo saldato**: scrittura abilitata (normale).
- **Filo tagliato**: l'ESP32 non può scrivere la EEPROM, può solo leggerla.

## Montaggio

Tutti i componenti (tranne la femmina J1) stanno sul **lato B**, cioè guardano verso il fondo del case:
le sigle in serigrafia sono su quel lato. Niente zoccoli: XIAO e integrati si saldano direttamente.

**Altezza massima sotto la schedina: 6 mm.** Tutto deve stare più basso, altrimenti tocca il fondo:

| Componente | Come montarlo |
| --- | --- |
| Resistenze, D1 | sdraiate, appoggiate alla scheda (2-3 mm) |
| U2, U3, U4 | saldati direttamente, ben appoggiati (circa 5 mm) |
| RN1 | dritta, appoggiata (5 mm) |
| C1, C2, C3 (100 nF) | se sono più alti di 5 mm, piegali e sdraiali sulla scheda |
| C4, C5 | elettrolitici **bassi, 5 mm** (Nichicon serie UMA): quelli normali sono alti 11 mm e non ci stanno |
| XIAO | **a raso**, appoggiato direttamente sulla schedina (circa 4,5 mm con la presa USB-C) |
| JP1 | ponticello a filo, niente pettine |

1. Resistenze, diodo D1 (la fascetta verso il segno sulla serigrafia), RN1 (il puntino è il pin 1), condensatori
   (C4 e C5: la gamba lunga, il +, nel foro col segno +).
2. U4 74HCT125, poi U2 e U3 MCP23S17 (tacca come in serigrafia).
3. XIAO a raso: metti un pezzetto di nastro isolante (o kapton) sulla schedina sotto il modulo, appoggia lo
   XIAO con la presa USB-C verso il bordo sinistro (deve affacciarsi sulla fessura del case) e infila nei 14 fori
   dei pin sfilati da una strip maschio (o 14 spezzoni di reoforo). Salda da tutti e due i lati e taglia a filo
   quello che sporge: sotto non deve restare niente più alto della presa USB-C.
4. JP1: salda un pezzetto di reoforo nei due fori.
5. J1 femmina 2 x 20 sul lato A (l'altro lato), ben dritta.
6. Sulla principale salda il pettine maschio 2 x 20 J3 **dal lato saldature**, con i pin rivolti verso il basso.
7. Prima di innestare, misura con il calibro: dalla faccia inferiore della principale alla faccia superiore
   della schedina devono esserci circa **7,1 mm** (altezza della femmina CES più la plastica del maschio).
   Se misuri un valore diverso, scrivilo in `alt_connettore` dentro `case/case.scad` e rigenera gli STL.
8. Avvita la schedina sulle due colonnine del fondo (fori H1 e H2, viti M2,5).

## Firmware dell'ESP32

Il programma è in `firmware/programmatore_eeprom/` (Arduino).

1. In Arduino IDE: **File > Preferenze**, in «URL aggiuntivi» aggiungi
   `https://espressif.github.io/arduino-esp32/package_esp32_index.json`.
2. **Strumenti > Scheda > Gestore schede**: installa «esp32» di Espressif.
3. Scegli la scheda **XIAO_ESP32C3**, collega il cavo USB-C dalla fessura nel fianco sinistro del case e premi
   Carica. (Se non si collega: tieni premuto il tastino BOOT dello XIAO mentre inserisci il cavo.)
4. Facoltativo: in cima al file scrivi nome e password del Wi-Fi di casa (`RETE_CASA`, `PASSWORD_CASA`).
   Senza, l'ESP32 crea una rete sua.

Il programma è stato compilato con il core esp32 2.0.9 (56% della memoria). Le versioni 3.x dovrebbero
andare uguale; se dà errori, nel Gestore schede scegli una 2.0.x.

### Come scrive (e perché è sicuro)

- Prende il bus solo dopo che lo Z80 ha risposto con /BUSACK; se non risponde entro 0,2 s rinuncia senza
  toccare niente (succede se tieni premuto RESET).
- Confronta ogni pagina da 64 byte con quella già presente e riscrive solo quelle diverse.
- Carica la pagina con gli interrupt spenti (circa 2 ms), così il Wi-Fi non può rallentarla: la AT28C256
  vuole meno di 150 µs tra un byte e l'altro.
- Aspetta la fine della scrittura (data polling, al massimo 20 ms), rilegge la pagina e, se non è giusta,
  riprova fino a 3 volte. Alla seconda prova toglie anche la protezione software (SDP), nel caso fosse attiva.
- Alla fine rilegge tutto il file. Poi tiene premuto RESET, rilascia il bus e fa ripartire lo Z80.
- Se durante la scrittura premi RESET, si ferma e te lo dice.

### Prova al computer

In `firmware/prova_simulata/` c'è una prova che fa girare il firmware su PC con MCP23S17, AT28C256 e Z80
simulati (scrittura di 4 KB e 32 KB, file di lunghezza dispari, EEPROM con SDP attiva, filo WP tagliato,
RESET premuto). Da terminale, in quella cartella: `sh prova.sh` (serve g++).

## Come si usa

- **Senza Wi-Fi di casa**: collegati alla rete **Z80-Trainer** (password `z80trainer`) e apri
  `http://192.168.4.1`.
- **Con il Wi-Fi di casa**: apri `http://z80.local` (o l'indirizzo che il router ha dato all'ESP32).

Dalla pagina puoi caricare un `.bin` (al massimo 32 KB) e scriverlo, oppure scaricare il contenuto attuale
della EEPROM. Dall'emulatore: scrivi l'indirizzo nella casella accanto a «Invia alla scheda» e premi il
pulsante; si apre la pagina dell'ESP32 e il programma parte da solo.

Perché si apre una finestra: l'emulatore sta su https e il browser non lascia una pagina https parlare
direttamente con un indirizzo http di casa. La pagina dell'ESP32 riceve il file dall'emulatore e lo scrive.

## Note

- Lo XIAO consuma circa 80-100 mA in Wi-Fi: con la scheda principale si resta sotto il fusibile da 500 mA.
- Mentre la EEPROM viene scritta lo Z80 è fermo: dopo la scrittura riparte da solo.
- Verifiche: ERC 0 errori, DRC 0 errori e 0 collegamenti mancanti.

## File

| File | Cosa contiene |
| --- | --- |
| `programmatore.kicad_pro`, `.kicad_sch`, `.kicad_pcb` | progetto KiCad 9 della schedina |
| `lib/` | simbolo e impronta dello XIAO ESP32-C3 |
| `gerber_JLCPCB_programmatore.zip` | Gerber e forature per JLCPCB |
| `schema_programmatore.pdf` | schema in PDF |
| `firmware/` | programma Arduino per l'ESP32 e la prova simulata |
