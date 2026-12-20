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

## Ponticello JP1 (protezione)

- **Aperto**: l'ESP32 non può scrivere la EEPROM (può solo leggerla). Comodo se vuoi stare sicuro.
- **Chiuso**: scrittura abilitata. Di serie va chiuso.

## Montaggio

Tutti i componenti (tranne la femmina J1) stanno sul **lato B**, cioè guardano verso il fondo del case:
le sigle in serigrafia sono su quel lato. Niente zoccoli: XIAO e integrati si saldano direttamente.

1. Resistenze, diodo D1 (la fascetta verso il segno sulla serigrafia), RN1 (il puntino è il pin 1), condensatori.
2. U4 74HCT125, poi U2 e U3 MCP23S17 (tacca come in serigrafia).
3. XIAO: salda due strip maschio 1 x 7 sotto il modulo, poi salda il modulo sulla schedina con la presa
   USB-C verso il bordo sinistro (deve affacciarsi sulla fessura del case).
4. J1 femmina 2 x 20 sul lato A (l'altro lato), ben dritta.
5. Sulla principale salda il pettine maschio 2 x 20 J3 **dal lato saldature**, con i pin rivolti verso il basso.
6. Prima di innestare, misura con il calibro: dalla faccia inferiore della principale alla faccia superiore
   della schedina devono esserci circa **7,1 mm** (altezza della femmina CES più la plastica del maschio).
   Se misuri un valore diverso, scrivilo in `alt_connettore` dentro `case/case.scad` e rigenera gli STL.
7. Avvita la schedina sulle due colonnine del fondo (fori H1 e H2, viti M2,5).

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
| `firmware/` | programma Arduino per l'ESP32 |
