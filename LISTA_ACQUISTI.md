# Lista componenti da acquistare - Z80 Pocket Trainer rev. A

Quantità esatte per una scheda. Per resistenze, condensatori e diodi conviene comprarne qualche pezzo in più. I codici sono del costruttore: li trovi uguali su Mouser, DigiKey, Farnell o LCSC.

**Da comprare subito:** Zilog ha messo fuori produzione la famiglia Z84C00 nel 2024. Le scorte dei distributori calano, quindi meglio prendere 2 CPU.


## Integrati

| Rif. | Qtà | Descrizione | Codice | Note |
| --- | --- | --- | --- | --- |
| U1 | 1 | CPU Z80 CMOS 20 MHz, DIP-40 | Zilog Z84C0020PEC | Fuori produzione dal 2024: compra subito, meglio 2 pezzi |
| U2 | 1 | EEPROM 32K x 8, 150 ns, DIP-28 | Microchip AT28C256-15PU | Va programmata con un programmatore esterno |
| U3 | 1 | SRAM 32K x 8, 55 ns, DIP-28 | Alliance AS6C62256-55PCN |  |
| U4 | 1 | 6 inverter Schmitt trigger HCT, DIP-14 | TI SN74HCT14N |  |
| U5 | 1 | Doppio decoder 2-4 HCT, DIP-16 | TI CD74HCT139E |  |
| U6 | 1 | Registro 8 bit con clear HCT, DIP-20 | TI SN74HCT273N |  |
| U7 | 1 | Buffer 8 bit tre stati HCT, DIP-20 | TI SN74HCT244N |  |
| U8 | 1 | Driver LED 8 cifre, DIP-24 stretto | Analog Devices MAX7219CNG+ | Evita i cloni economici |
| U9 | 1 | 6 inverter NON bufferizzati, DIP-14 | TI SN74HCU04N | Serve proprio la versione "U" (unbuffered): un 74HC04 normale fa oscillare male il quarzo |

## Display e LED

| Rif. | Qtà | Descrizione | Codice | Note |
| --- | --- | --- | --- | --- |
| DS1-DS6 | 6 | Display 7 segmenti 0,39" rosso, catodo comune | Kingbright SC39-11SRWA | Un altro modello solo se ha la stessa piedinatura |
| L1 | 1 | LED 3 mm verde | Generico |  |
| L2 | 1 | LED 3 mm rosso | Generico |  |

## Diodi

| Rif. | Qtà | Descrizione | Codice | Note |
| --- | --- | --- | --- | --- |
| D1-D5 | 5 | Diodo Schottky 1 A, DO-41 | 1N5819 | Li hai gia' |
| D6 | 1 | Diodo segnale, DO-35 | 1N4148 |  |

## Resistenze

| Rif. | Qtà | Descrizione | Codice | Note |
| --- | --- | --- | --- | --- |
| R1-R8 | 8 | 10 kohm, 1/4 W, film metallico 1% | Generico | Corpo 6,3 mm, passo 7,62 mm |
| R9 | 1 | 33 ohm, 1/4 W | Generico |  |
| R10 | 1 | 100 kohm, 1/4 W | Generico |  |
| R11 | 1 | 62 kohm, 1/4 W | Generico | Corrente segmenti MAX7219; prendi anche un 33k se i display sono poco luminosi |
| R12-R13 | 2 | 5,1 kohm, 1/4 W | Generico | Necessarie perche' il caricatore USB-C fornisca i 5 V |
| R14, R15, R17 | 3 | 1 kohm, 1/4 W | Generico | R17 limita la potenza sul quarzo |
| R16 | 1 | 1 Mohm, 1/4 W | Generico | Polarizzazione dell'oscillatore |

## Condensatori

| Rif. | Qtà | Descrizione | Codice | Note |
| --- | --- | --- | --- | --- |
| C1-C9 | 9 | 100 nF ceramico multistrato, 50 V, radiale passo 5 mm | Generico (X7R) |  |
| C10, C12 | 2 | 1 uF ceramico multistrato, 50 V, radiale passo 5 mm | Generico (X7R) |  |
| C13, C14 | 2 | 22 pF ceramico NP0 (C0G), 50 V, radiale passo 5 mm | Generico (NP0/C0G) | Condensatori del quarzo: NP0, non X7R |
| C11 | 1 | 10 uF elettrolitico, 16 V o piu', diametro 5 mm, passo 2 mm | Generico | Rispetta la polarita' |

## Quarzo

| Rif. | Qtà | Descrizione | Codice | Note |
| --- | --- | --- | --- | --- |
| Y1 | 1 | Quarzo 4 MHz, HC-49 a 2 pin (basso o alto) | Kit BOJACK | Ce l'hai gia' |

## Elettromeccanici

| Rif. | Qtà | Descrizione | Codice | Note |
| --- | --- | --- | --- | --- |
| SW1-SW21 | 21 | Pulsante tattile 6 x 6 mm, THT 4 pin | Omron B3F-1000 o equivalente | Altezza a scelta; 16 esadecimali, 4 funzione, 1 RESET |
| J1 | 1 | Connettore USB-C 2.0, THT, 16 pin | GCT USB4085-GF-A |  |
| J2 | 1 | Pin header 1 x 8, passo 2,54 mm | Generico | Si ricava da una strip da 40 |
| F1 | 1 | Fusibile PTC 500 mA hold, radiale | Bourns MF-RHT050 |  |

## Zoccoli

| Rif. | Qtà | Descrizione | Codice | Note |
| --- | --- | --- | --- | --- |
| U1 | 1 | Zoccolo DIP-40, 600 mil (15,24 mm) | Generico | Tulipano se vuoi qualita' migliore |
| U2, U3 | 2 | Zoccolo DIP-28, 600 mil (15,24 mm) | Generico | Per U2 un tulipano regge meglio le estrazioni |
| U8 | 1 | Zoccolo DIP-24, 300 mil (7,62 mm, stretto) | Generico | Attenzione: stretto, non 600 mil |
| U6, U7 | 2 | Zoccolo DIP-20, 300 mil | Generico |  |
| U5 | 1 | Zoccolo DIP-16, 300 mil | Generico |  |
| U4, U9 | 2 | Zoccolo DIP-14, 300 mil | Generico |  |

## Meccanica

| Rif. | Qtà | Descrizione | Codice | Note |
| --- | --- | --- | --- | --- |
| H1-H4 | 4 | Distanziale M2,5 maschio-femmina, 8-10 mm | Generico | Uno per foro |
| H1-H4 | 4 | Vite M2,5 x 6 mm | Generico |  |
| H1-H4 | 4 | Dado M2,5 o piedino in gomma | Generico |  |

## PCB

| Rif. | Qtà | Descrizione | Codice | Note |
| --- | --- | --- | --- | --- |
|  | 5 | PCB 120 x 100 mm, 2 strati, 1,6 mm | JLCPCB | Minimo ordinabile 5 pezzi, Gerber nel progetto |

## Attrezzi

| Rif. | Qtà | Descrizione | Codice | Note |
| --- | --- | --- | --- | --- |
|  | 1 | Programmatore di EEPROM compatibile AT28C256 | XGecu T48 (TL866-3G) o simile | Indispensabile per caricare il firmware |
|  | 1 | Alimentatore USB-C 5 V (anche un caricatore da telefono) e cavo | Generico |  |

Pulsanti in totale: 21. Zoccoli in totale: 10. Il display e la CPU sono i componenti da controllare prima: il display deve avere la stessa piedinatura del SC39-11SRWA.
