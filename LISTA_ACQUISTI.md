# Lista della spesa - Z80 Pocket Trainer rev. B

Solo i pezzi **da comprare**, per una scheda completa con schedina e batteria. Aggiornata il 25/12/2026. Prezzi indicativi con IVA,
da ricontrollare nel carrello.

**Non sono in questa lista:**

- i pezzi che monta JLCPCB. Principale: tutti gli zoccoli, le strip di rialzo dei display, i 21 pulsanti e C11. Schedina: tutti gli SMD, C4, C5, J2, J3, J4 e RN1;
- resistenze, condensatori ceramici piccoli e quarzo, che hai già o prendi dai tuoi kit. I valori sono nella tabella in fondo;
- i diodi 1N5819 (D1-D5 della principale e D1 della schedina: 6 pezzi), che hai già;
- J1, F1, R12 e R13 della principale, che non si montano.

| Carrello | Cosa ci metti | Totale indicativo |
| --- | --- | --- |
| **Mouser** (mouser.it) | integrati, display, C15, J3 e i pezzi della schedina | circa 105-125 EUR, spedizione gratuita sopra 75 EUR |
| **Amazon** | LED, 1N4148, strip di pin, viti, cavetti, presa USB-C, interruttore, pulsantino, cella | circa 60-85 EUR (molti sono kit che avanzano) |
| **eBay** | CPU Z80 | circa 12-25 EUR |
| **JLCPCB** | le due schede con i pezzi montati | vedi le guide [principale](produzione/jlcpcb_pcba/GUIDA_JLCPCB_PCBA.md) e [schedina](programmatore/jlcpcb_pcba/GUIDA_ORDINE_SCHEDINA.md) |

**Paga Mouser solo dopo aver visto che JLCPCB ha tutti gli zoccoli**: se ne manca uno lo aggiungi al carrello. I codici degli zoccoli Mill-Max
sono: 40 pin 110-43-640-41-001000, 28 pin largo 110-43-628-41-001000, 24 pin stretto 110-43-324-41-001000, 20 pin 110-43-320-41-001000,
16 pin 110-43-316-41-001000, 14 pin 110-43-314-41-001000. Strip dei display: PPTC051LFBN-RC (12 pezzi).

## Integrati della scheda principale

| Rif. | Qtà | Descrizione | Codice | Dove | EUR | Note |
| --- | --- | --- | --- | --- | --- | --- |
| U1 | 2 | CPU Z80 CMOS DIP-40 (1 + 1 di ricambio) | Zilog Z84C00xxPEC (xx = 04, 06, 08, 10 o 20) | [eBay](https://www.ebay.it/itm/181421810117) | 12-25 per 2 | Fuori produzione: a 4 MHz va bene qualsiasi Z84C00 |
| U2 | 2 | EEPROM 32K x 8, 150 ns, DIP-28 (1 + 1 di ricambio) | AT28C256-15PU | Mouser | 15,70 l'una |  |
| U3 | 1 | SRAM 32K x 8, 55 ns, DIP-28 | AS6C62256-55PCN | Mouser | 15,95 |  |
| U4 | 1 | 6 inverter Schmitt trigger, DIP-14 | SN74HCT14N | Mouser | 1,00 |  |
| U5 | 1 | Doppio decoder 2-4, DIP-16 | CD74HCT139E | Mouser | 1-4 |  |
| U6 | 1 | Registro 8 bit, DIP-20 | SN74HCT273N | Mouser | 1,15 |  |
| U7 | 1 | Buffer 8 bit tre stati, DIP-20 | SN74HCT244N | Mouser | 1,20 |  |
| U8 | 1 | Driver dei display, DIP-24 stretto | MAX7219CNG+ | Mouser | 24,35 | Clone economico: 6-8 EUR per 2 su Amazon, B06XKVL4PH |
| U9 | 1 | 6 inverter NON bufferizzati, DIP-14 | SN74HCU04N | Mouser | 0,90 | Serve la versione U: un 74HC04 normale fa oscillare male il quarzo |

## Altri pezzi della scheda principale

| Rif. | Qtà | Descrizione | Codice | Dove | EUR | Note |
| --- | --- | --- | --- | --- | --- | --- |
| DS1-DS6 | 6 | Display 7 segmenti 0,39" rosso, catodo comune | SC39-11EWA | Mouser | 13,70 per 6 | Si infilano nelle strip montate da JLCPCB |
| L1, L2 | 2 | LED 3 mm, uno verde e uno rosso | generico | [Amazon](https://www.amazon.it/dp/B074RHJW4S) | 8-10 il kit | Un altro verde serve per D3 della schedina |
| D6 | 1 | Diodo 1N4148, DO-35 | 1N4148 | [Amazon](https://www.amazon.it/dp/B079KJ91JZ) | 5-6 per 100 |  |
| C15 | 1 | 10 uF ceramico 25 V, passo 5 mm (sigla 106) | FG28X5R1E106MRT06 | Mouser | circa 0,50 | Non è nei kit comuni: se ce l'hai già, togli la riga |
| J2 | 1 | Pettine maschio 1 x 9, passo 2,54 mm | generico | [Amazon](https://www.amazon.it/dp/B01MQ5HJYQ) | 6-8 | Si taglia da una strip da 40 |
| J3 | 1 | Pettine maschio 2 x 20, passo 2,54 mm, dritto | 10129381-940002BLF | Mouser | 1-2 | Si salda sul lato sotto |

## Schedina programmatore

| Rif. | Qtà | Descrizione | Codice | Dove | EUR | Note |
| --- | --- | --- | --- | --- | --- | --- |
| U1 | 1 | Seeed Studio XIAO ESP32-C3, con le sue strip di pin | 113991054 | Mouser | 5-8 |  |
| U2, U3 | 2 | Espansore 16 I/O SPI, DIP-28 stretto | MCP23S17-E/SP | Mouser | 2-3 l'uno |  |
| U4 | 1 | 4 buffer tre stati, DIP-14 | SN74HCT125N | Mouser | 0,70 |  |
| J1 | 1 | Femmina 2 x 20 a basso profilo | CES-120-01-L-D | Mouser | 6-9 | Non sostituirla con una femmina normale: è troppo alta |

## Batteria e case

| Rif. | Qtà | Descrizione | Codice | Dove | EUR | Note |
| --- | --- | --- | --- | --- | --- | --- |
| cella | 1 | Cella 18650 protetta, circa 3000 mAh | es. Samsung INR18650-30Q protetta | negozi di batterie, Amazon | 8-12 | Ricarica ammessa almeno 2,1 A: non la Panasonic NCR18650B. Lunga 69-70 mm |
| contatti | 1 | Coppia di contatti per 18650 (molla per il -, piastrina per il +) | Keystone 209 + 5204 | Mouser, Amazon | 1-2 | Vanno bene quelli di un portapile |
| cavetti J2 e J3 | 2 | Cavetti JST XH 2,5 mm crimpati, filo 22 AWG: uno a 2 poli e uno a 3 poli | spine XHP-2 e XHP-3 | Amazon | 5-8 il kit | Controlla il + con il tester prima di collegarli |
| cavetto J4 | 1 | Cavetto JST PH 2,0 mm a 2 poli crimpato | spina PHR-2 | Amazon | 5-8 il kit | Va all'interruttore |
| presa USB-C | 1 | Modulino presa USB-C femmina a 2 poli con DUE resistenze da 5,1k (sigla 512) | «USB-C 2 pin modulo» | Amazon | 3-5 per 5 | Va su J3 |
| interruttore | 1 | Interruttore a bilanciere piccolo, foro 13 x 8,7 mm | KCD11 | Amazon | 3-5 per 5 | Va su J4 |
| J5 | 1 | Pulsantino 6 x 6 mm alto 6 mm, 4 piedini (ACCENDI) | generico | [Amazon](https://www.amazon.it/dp/B08MTRP6QS) | 6-8 la busta | Nella parete davanti del case. I pulsanti della tastiera li monta JLCPCB: basta una bustina piccola |
| viteria | 1 | Kit M2,5: 4 distanziali maschio-femmina da 10 mm e 6 viti da 6 mm | generico | [Amazon](https://www.amazon.it/dp/B08DN2T748) | 9-12 il kit | 4 viti per il case e 2 per la schedina |

## Carrello Mouser pronto

Su mouser.it apri **Strumento BOM** (oppure "Ordine rapido") e incolla queste righe: codice, virgola, quantità.
Sono le stesse del file [ordini/mouser_ordine.txt](ordini/mouser_ordine.txt). Prima di pagare controlla che ogni riga sia "disponibile".

```
AT28C256-15PU,2
AS6C62256-55PCN,1
SN74HCT14N,1
CD74HCT139E,1
SN74HCT273N,1
SN74HCT244N,1
MAX7219CNG+,1
SN74HCU04N,1
SC39-11EWA,6
FG28X5R1E106MRT06,1
10129381-940002BLF,1
113991054,1
MCP23S17-E/SP,2
SN74HCT125N,1
CES-120-01-L-D,1
```

Perché non prendere gli integrati su Amazon o eBay: spesso sono rimarcati o di provenienza incerta.

## Farnell (alternativa per una parte dei pezzi)

Il file [ordini/farnell_ordine.txt](ordini/farnell_ordine.txt) contiene solo i display e gli integrati della principale (senza la CPU). I pezzi della schedina,
C15 e J3 restano da prendere su Mouser. Farnell chiede una partita IVA: per un privato conviene Mouser. Due codici sono diversi, con la stessa piedinatura:
U7 è CD74HCT244E e U5 è CD74AC139E.

## Cosa ti serve dai tuoi kit

| Scheda | Pezzi |
| --- | --- |
| Principale, resistenze 1/4 W 1% | R1-R8 e R18 10k (9 pezzi), R9 33 ohm, R10 100k, R11 62k (o 68k), R14, R15 e R17 1k (3), R16 1M |
| Principale, ceramici passo 5 mm | C1-C9 100 nF (9), C10 e C12 1 uF (2), C13 e C14 22 pF (2) |
| Principale, altro | Y1 quarzo 4 MHz HC-49, D1-D5 1N5819 |
| Schedina, resistenze 1/4 W | R1 e R2 10k, R3 1k, R4 2k (o 2,2k), R5 330 ohm |
| Schedina, altro | C1-C3 100 nF ceramici alti al massimo 5 mm, D1 1N5819, JP1 e JP2 ponticelli a filo |
| Altro | fili per J5 e J6, un foglio isolante sottile da mettere tra le due schede |
