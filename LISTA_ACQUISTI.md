# Lista della spesa - Z80 Pocket Trainer rev. B

Quantità per **2 trainer completi** (principale, schedina e batteria). Aggiornata il 26/12/2026.

**Da comprare restano: 2 modulini USB-C, 2 celle 18650 protette, 2 coppie di contatti per la cella e 2 cavetti JST PH per J4.** I pezzi
dell'ordine DigiKey qui sotto sono ordinati, gli altri ci sono già.

Zoccoli, strip dei display, pulsanti della tastiera, C11, tutti gli SMD, C4, C5, J2, J3, J4 e RN1 della schedina li monta JLCPCB:
vedi le guide della [principale](produzione/jlcpcb_pcba/GUIDA_JLCPCB_PCBA.md) e della [schedina](programmatore/jlcpcb_pcba/GUIDA_ORDINE_SCHEDINA.md).
J1, F1, R12 e R13 della principale non si montano.

## Ordine DigiKey (fatto)

Merce 171,79 EUR, spedizione gratuita sopra 75 EUR. Per rifarlo, su digikey.it apri il carrello e incolla nel riquadro **Aggiungi sfusi** le righe
del file [ordini/digikey_ordine.txt](ordini/digikey_ordine.txt): quantità, virgola, codice DigiKey.

### Integrati della scheda principale

| Rif. | Qtà | Descrizione | Codice produttore | Codice DigiKey | Note |
| --- | --- | --- | --- | --- | --- |
| U2 | 3 | EEPROM 32K x 8, 150 ns, DIP-28 (2 + 1 di ricambio) | AT28C256-15PU | AT28C256-15PU-ND |  |
| U3 | 2 | SRAM 32K x 8, 55 ns, DIP-28 | AS6C62256-55PCN | 1450-1033-ND |  |
| U4 | 2 | 6 inverter Schmitt trigger, DIP-14 | SN74HCT14N | 296-8394-5-ND |  |
| U5 | 2 | Doppio decoder 2-4, DIP-16 | SN74HCT139N | 296-8390-5-ND | Equivalente del CD74HCT139E, stessi piedini |
| U6 | 2 | Registro 8 bit, DIP-20 | CD74HCT273E | 296-2110-5-ND | Equivalente del SN74HCT273N, stessi piedini |
| U7 | 2 | Buffer 8 bit tre stati, DIP-20 | CD74HCT244E | 296-2104-5-ND | Equivalente del SN74HCT244N, stessi piedini |
| U8 | 2 | Driver dei display, DIP-24 stretto | MAX7219CNG+ | MAX7219CNG+-ND |  |
| U9 | 2 | 6 inverter NON bufferizzati, DIP-14 | SN74HCU04N | 296-9820-5-ND | Serve la versione U: un 74HC04 normale fa oscillare male il quarzo |

### Altri pezzi della scheda principale

| Rif. | Qtà | Descrizione | Codice produttore | Codice DigiKey | Note |
| --- | --- | --- | --- | --- | --- |
| DS1-DS6 | 12 | Display 7 segmenti 0,39" rosso, catodo comune | SC39-11EWA | 754-2295-ND | Si infilano nelle strip montate da JLCPCB |
| C15 | 2 | 10 uF ceramico 25 V, passo 5 mm (sigla 106) | FG28X5R1E106MRT06 | 445-181284-1-ND |  |
| J3 | 2 | Pettine maschio 2 x 20, passo 2,54 mm, dritto | 10129381-940002BLF | 10129381-940002BLF-ND | Si salda sul lato sotto |

### Diodi (principale e schedina)

| Rif. | Qtà | Descrizione | Codice produttore | Codice DigiKey | Note |
| --- | --- | --- | --- | --- | --- |
| D1-D5 della principale, D1 della schedina | 15 | Diodo Schottky 1 A, DO-41 | 1N5819-T | 1N5819DICT-ND | Ne servono 12, avanzano 3 |
| D6 della principale | 5 | Diodo di segnale, DO-35 | 1N4148 | 1N4148FS-ND | Ne servono 2, avanzano 3 |

### Schedina programmatore

| Rif. | Qtà | Descrizione | Codice produttore | Codice DigiKey | Note |
| --- | --- | --- | --- | --- | --- |
| U1 | 2 | Seeed Studio XIAO ESP32-C3, con le sue strip di pin | 113991054 | 1597-113991054-ND |  |
| U2, U3 | 4 | Espansore 16 I/O SPI, DIP-28 stretto | MCP23S17-E/SP | MCP23S17-E/SP-ND |  |
| U4 | 2 | 4 buffer tre stati, DIP-14 | SN74HCT125N | 296-8386-5-ND |  |
| J1 | 2 | Femmina 2 x 20 a basso profilo | CES-120-01-L-D | CES-120-01-L-D-ND | Non sostituirla con una femmina normale: è troppo alta |

U5, U6 e U7 hanno una sigla diversa da quella prevista all'inizio. Sono sempre 74HCT139, 74HCT273 e 74HCT244 di Texas Instruments, a 5 volt e con
gli stessi piedini: cambia solo il nome della serie. Schema, PCB e zoccoli restano uguali.

## Altri pezzi

| Pezzo | Qtà | Descrizione | Stato | Note |
| --- | --- | --- | --- | --- |
| modulino USB-C | 2 | Presa USB-C femmina a 2 contatti con DUE resistenze da 5,1k (sigla 512) | **DA COMPRARE** | Cerca «USB-C 2 pin modulo» su Amazon, circa 3-5 EUR per 5. Va su J3 della schedina e serve a ricaricare la batteria |
| U1 della principale | 2 | CPU Z80 CMOS DIP-40, Zilog Z84C00xxPEC | ce l'hai | A 4 MHz va bene qualsiasi Z84C00 |
| L1, L2 e D3 | 6 | LED 3 mm: per ogni trainer 2 verdi (L1 e D3) e 1 rosso (L2) | ce l'hai | D3 è il LED di ricarica, fuori scheda |
| J2 della principale | 2 | Pettine maschio 1 x 9, passo 2,54 mm | ce l'hai | Si taglia da una strip da 40 |
| cella | 2 | 18650 protetta 3000 mAh, [KeepPower P1830R su Akkuteile](https://www.akkuteile.de/en/keeppower-r-18650-3000mah-3-6v-3-7v-li-ion-battery-pcb-protected_12032_2167) | **DA COMPRARE** | Deve accettare almeno 2,1 A di ricarica: la Panasonic NCR18650B no. Lunga 69 mm. Se è esaurita: [KeepPower P1831R](https://www.akkuteile.de/en/keeppower-r-18650-3120mah-3-6v-3-7v-li-ion-battery-protected-positive-terminal-elevated_12034_2168) |
| contatto - | 2 | Molla per 18650 Keystone 5201 | **DA COMPRARE** | DigiKey 36-5201-ND. Lamella 11,2 x 12 x 0,5 mm |
| contatto + | 2 | Piastrina col bottone per 18650 Keystone 5223 | **DA COMPRARE** | DigiKey 36-5223-ND. Lamella 11,2 x 12 x 0,5 mm |
| cavetti J2 e J3 | 4 | Cavetti JST XH 2,5 mm: per ogni trainer uno a 2 poli e uno a 3 poli | ce l'hai | Si fanno col kit Parkside PCZF 2012 B1 (gusci XH-2Y e XH-3Y). Serve filo 22 AWG (0,33 mm²). Controlla il + con il tester prima di collegarli |
| cavetto J4 | 2 | Cavetto JST **PH 2,0 mm** a 2 poli, femmina, con i fili | **DA COMPRARE** | Il kit XH non va bene: ha il passo da 2,5 mm. Va all'interruttore, quindi il verso non conta |
| interruttore | 2 | A bilanciere piccolo KCD11, foro 13 x 8,7 mm | ce l'hai | Va su J4 |
| J5 | 2 | Pulsantino 6 x 6 mm alto 6 mm, 4 piedini (ACCENDI) | ce l'hai | Nella parete davanti del case |
| viteria | 2 | Per ogni trainer: 4 distanziali M2,5 maschio-femmina da 10 mm e 6 viti M2,5 da 6 mm | ce l'hai |  |

## Cosa prendere dai kit

Quantità per **un** trainer: per due raddoppia.

| Scheda | Pezzi |
| --- | --- |
| Principale, resistenze 1/4 W 1% | R1-R8 e R18 10k (9 pezzi), R9 33 ohm, R10 100k, R11 62k (o 68k), R14, R15 e R17 1k (3), R16 1M |
| Principale, ceramici passo 5 mm | C1-C9 100 nF (9), C10 e C12 1 uF (2), C13 e C14 22 pF (2) |
| Principale, altro | Y1 quarzo 4 MHz HC-49 |
| Schedina, resistenze 1/4 W | R1 e R2 10k, R3 1k, R4 2k (o 2,2k), R5 330 ohm |
| Schedina, altro | C1-C3 100 nF ceramici alti al massimo 5 mm, JP1 e JP2 ponticelli a filo |
| Altro | fili per J5 e J6, un foglio isolante sottile da mettere tra le due schede |

## Farnell (alternativa, per un trainer)

[ordini/farnell_ordine.txt](ordini/farnell_ordine.txt) contiene solo i display e gli integrati della principale, senza la CPU. Farnell chiede una partita IVA:
per un privato conviene DigiKey.
