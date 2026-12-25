# Lista componenti da acquistare - Z80 Pocket Trainer rev. B

Quantità esatte per una scheda, con i negozi dove comprarli (link controllati il 13/12/2026).
Prezzi indicativi IVA inclusa: i prezzi degli integrati sono letti dal sito Farnell (su Mouser sono simili); quelli Amazon ed eBay
cambiano spesso e vanno controllati prima di ordinare.

> **Cosa monta JLCPCB** (scelta del 25/12/2026). Principale: zoccoli U1-U9, strip dei display, pulsanti SW1-SW21 e C11. Schedina: tutti gli SMD, C4, C5, J2, J3, J4 e RN1.
> Questi pezzi **non vanno comprati**: le tabelle li riportano solo per chi salda tutto a mano. I codici LCSC sono nei file BOM.

## Come conviene ordinare (3 carrelli)

| Carrello | Cosa ci metti | Totale indicativo |
| --- | --- | --- |
| **A. Mouser Italia** (mouser.it) | Integrati originali (compreso il 74HCT139), display, pezzi della schedina | circa 80-95 EUR, spedizione gratuita sopra 75 EUR; dazi e IVA già compresi |
| **B. Amazon.it** | Kit di resistenze, condensatori, LED, diodi, distanziali, strip di pin (zoccoli e pulsanti li mette JLCPCB) | circa 50-65 EUR (restano tanti pezzi per i prossimi progetti) |
| **C. eBay** | CPU Z80 (non si trova più dai distributori) | circa 12-25 EUR |
| PCB JLCPCB | 5 schede 120 x 100 mm | circa 15-25 EUR con spedizione economica |

**Totale stimato per la prima scheda: circa 180-215 EUR**, di cui circa 75 EUR sono kit che ti
restano per altri progetti. Il programmatore T48, il quarzo e i 1N5819 li hai già.

Perché non tutto su Amazon/eBay: integrati come la EEPROM, la SRAM, il MAX7219 e i 74HCT su
Amazon/eBay sono spesso rimarcati o di provenienza incerta, e il display Kingbright con questa
piedinatura non si trova. Dai distributori sono originali e arrivano in pochi giorni.

Farnell Italia vende solo ad aziende con partita IVA: i codici Farnell nelle tabelle servono solo come riferimento. Per un privato il carrello A va fatto su **Mouser** (in alternativa DigiKey, che accetta gli stessi codici costruttore).

## Novità importanti emerse dalla ricerca

1. **Il display Kingbright SC39-11SRWA è fuori produzione** (DigiKey lo segna "Obsolete", LCSC
   esaurito). Si compra il **Kingbright SC39-11EWA** (su Mouser; in alternativa SC39-11SURKWA):
   stessa famiglia SC39-11 (0,39", catodo comune, punto a destra), stesso contenitore e stessa
   impronta KiCad `Display_7Segment:Sx39-1xxxxx`, cambia solo il chip LED. Nello schema il valore
   è già "SC39-11EWA"; la PCB non cambia.
2. **CPU Z80**: Zilog ha chiuso la produzione e Farnell, Mouser e DigiKey non la vendono più.
   Resta eBay (o Amazon da venditori cinesi). Siccome la scheda va a 4 MHz, va bene **qualsiasi
   Z84C00 CMOS**: Z84C0004, 06, 08, 10 o 20 (le cifre dopo "Z84C00" sono i MHz massimi). Anche un
   chip rimarcato di solito funziona a 4 MHz. Compra 2 pezzi, se uno è difettoso hai il ricambio.
3. **MAX7219**: l'originale costa circa 24 EUR; i cloni su Amazon costano 3-4 EUR al pezzo e in
   genere funzionano. Visto che sta su zoccolo, puoi provare un clone e passare all'originale solo
   se i display sfarfallano. Nel carrello A è indicato l'originale, che aiuta anche a superare i 75 EUR per la spedizione gratuita.

## Integrati

| Rif. | Qtà | Descrizione | Codice | Dove comprare | Prezzo indicativo |
| --- | --- | --- | --- | --- | --- |
| U1 | 2 | CPU Z80 CMOS DIP-40 (1 + 1 ricambio) | Zilog Z84C00xxPEC (xx = 04...20) | eBay: [2 pz Z84C0020PEC](https://www.ebay.it/itm/181421810117), [ricerca eBay Z84C00 in Europa](https://www.ebay.it/sch/i.html?_nkw=Z84C00+PEC&LH_PrefLoc=3); alternativa [Amazon 5 pz](https://www.amazon.it/dp/B09TRYN6XN) | 12-25 EUR per 2 |
| U2 | 1 | EEPROM 32K x 8, 150 ns, DIP-28 | Microchip AT28C256-15PU | [Farnell 1095782](https://it.farnell.com/microchip/at28c256-15pu/eeprom-parallelo-256kbit-dip-28/dp/1095782) | 15,70 EUR |
| U3 | 1 | SRAM 32K x 8, 55 ns, DIP-28 | Alliance AS6C62256-55PCN | [Farnell 4260906](https://it.farnell.com/alliance-memory/as6c62256-55pcn/sram-256kbit-0-to-70deg-c-dip/dp/4260906) | 15,95 EUR |
| U4 | 1 | 6 inverter Schmitt trigger HCT, DIP-14 | TI SN74HCT14N | [Farnell 3120502](https://it.farnell.com/texas-instruments/sn74hct14n/hex-schmitt-trigger-inv-74hct14/dp/3120502) | 1,00 EUR |
| U5 | 1 | Doppio decoder 2-4 HCT, DIP-16 | TI CD74HCT139E | Farnell non ha la versione DIP: [ricerca eBay 74HCT139 DIP](https://www.ebay.it/sch/i.html?_nkw=74HCT139+DIP) oppure [DigiKey CD74HCT139E](https://www.digikey.it/en/products/detail/texas-instruments/CD74HCT139E/38264) | 1-4 EUR |
| U6 | 1 | Registro 8 bit con clear HCT, DIP-20 | TI SN74HCT273N | [Farnell 3120049](https://it.farnell.com/texas-instruments/sn74hct273n/octal-d-type-flip-flop-74hct273/dp/3120049) | 1,15 EUR |
| U7 | 1 | Buffer 8 bit tre stati HCT, DIP-20 | TI SN74HCT244N | [Farnell 1470754](https://it.farnell.com/texas-instruments/sn74hct244n/ic-buffer-driver-receiver/dp/1470754) | circa 1,20 EUR |
| U8 | 1 | Driver LED 8 cifre, DIP-24 stretto | Analog Devices MAX7219CNG+ | Originale: [Farnell 2519433](https://it.farnell.com/analog-devices/max7219cng/led-driver-8-digit-cc-7219-dip24/dp/2519433); economico: [Amazon 2 pz](https://www.amazon.it/dp/B06XKVL4PH) | 24,35 EUR originale, 6-8 EUR per 2 cloni |
| U9 | 1 | 6 inverter NON bufferizzati, DIP-14 | TI SN74HCU04N | [Farnell 3120512](https://it.farnell.com/texas-instruments/sn74hcu04n/ic-hex-inverter-pdip14-7v/dp/3120512) | 0,90 EUR |

Attenzione a U9: serve proprio la versione "U" (unbuffered). Un 74HC04 normale fa oscillare male il quarzo.

## Display e LED

| Rif. | Qtà | Descrizione | Codice | Dove comprare | Prezzo indicativo |
| --- | --- | --- | --- | --- | --- |
| DS1-DS6 | 6 | Display 7 segmenti 0,39" rosso, catodo comune | **Kingbright SC39-11EWA** su Mouser (310 disponibili il 13/12/2026); in alternativa SC39-11SURKWA. Entrambi sostituiscono SC39-11SRWA, fuori produzione, con la stessa impronta. Non mescolare i due tipi: hanno luminosità diverse | [Farnell 2080053](https://it.farnell.com/kingbright/sc39-11surkwa/display-0-39-cmn-cathode-red/dp/2080053) | 2,28 EUR l'uno, 13,70 EUR per 6 |
| L1, L2 | 2 | LED 3 mm, uno verde e uno rosso | Generico | [Amazon kit 500 LED 3 mm](https://www.amazon.it/dp/B074RHJW4S) | 8-10 EUR |

## Diodi

| Rif. | Qtà | Descrizione | Codice | Dove comprare | Prezzo indicativo |
| --- | --- | --- | --- | --- | --- |
| D1-D5 | 5 | Diodo Schottky 1 A, DO-41 | 1N5819 | Li hai già | - |
| D6 | 1 | Diodo segnale, DO-35 | 1N4148 | [Amazon 100 pz Chanzon](https://www.amazon.it/dp/B079KJ91JZ) | 5-6 EUR |

## Resistenze (un kit copre tutto)

| Rif. | Qtà | Valore | Note |
| --- | --- | --- | --- |
| R1-R8 | 8 | 10 kohm | Pull-up |
| R9 | 1 | 33 ohm | |
| R10 | 1 | 100 kohm | |
| R11 | 1 | 62 kohm | Corrente segmenti MAX7219. Se il kit non ha 62k va bene 68k (un po' meno luminoso) |
| R12-R13 | 2 | 5,1 kohm | **Non montate** (come J1): servono solo se monti la presa USB-C per usare la principale da sola |
| R14, R15, R17 | 3 | 1 kohm | R17 limita la potenza sul quarzo |
| R16 | 1 | 1 Mohm | Polarizzazione dell'oscillatore |

Tutte da 1/4 W, film metallico 1%, corpo lungo circa 6,3 mm (passo fori 7,62 mm).

**Dove comprare:** [Amazon kit Weytoll 2000 pz, 100 valori da 1 ohm a 1 Mohm](https://www.amazon.it/dp/B09B4VTYCH), circa 12-15 EUR.
Con 100 valori della serie E24 ci sono tutti i valori della lista. Prima di comprare controlla
nella foto con la tabella dei valori che ci siano 33, 5,1k e 62k. Alternativa più piccola:
[BOJACK 50 valori](https://www.amazon.it/dp/B07PP87M8F) (circa 10 EUR), ma lì il 62k probabilmente manca e useresti il 68k.

## Condensatori

| Rif. | Qtà | Descrizione | Note |
| --- | --- | --- | --- |
| C1-C9 | 9 | 100 nF (sigla "104") ceramico multistrato, 50 V, passo 5 mm | |
| C10, C12 | 2 | 1 uF (sigla "105") ceramico multistrato, 50 V, passo 5 mm | |
| C13, C14 | 2 | 22 pF (sigla "22" o "220") ceramico, 50 V, passo 5 mm | Condensatori del quarzo: meglio NP0/C0G |
| C15 | 1 | 10 uF (sigla "106") ceramico multistrato, 16 V o più, passo 5 mm | Riserva del MAX7219. Lo saldi tu e nei kit di solito non c'è: **FG28X5R1E106MRT06** è già nella lista Mouser |
| C11 | 1 | 10 uF elettrolitico, 16 V o più, diametro 5 mm, passo 2 mm | Rispetta la polarità |

**Dove comprare:**

- Ceramici: [Amazon kit 18 valori x 10 pz, da 20 pF a 1 uF, passo 5,08 mm](https://www.amazon.it/dp/B0CG8WHZJD), circa 8-10 EUR. Contiene 22 pF, 100 nF e 1 uF in versione multistrato con passo 5 mm, ma **non** il 10 uF di C15: va preso a parte (cerca "106 ceramico multistrato passo 5 mm"). Nei kit a 10 pezzi per valore i 100 nF sono solo 10: ne servono 9, quindi bastano. Se vuoi una scorta: [100 pz 1 uF](https://www.amazon.it/dp/B0F3CV8XGH).
- Elettrolitico: [Amazon kit 100 pz da 10 uF a 470 uF](https://www.amazon.it/dp/B07TC9GXNH), circa 7-9 EUR. Controlla che il 10 uF sia da 5 mm di diametro: i kit di solito usano 5 x 11 mm, che va bene.

## Quarzo

| Rif. | Qtà | Descrizione | Note |
| --- | --- | --- | --- |
| Y1 | 1 | Quarzo 4 MHz, HC-49 | Ce l'hai già (kit BOJACK) |

## Elettromeccanici

| Rif. | Qtà | Descrizione | Codice | Dove comprare | Prezzo indicativo |
| --- | --- | --- | --- | --- | --- |
| SW1-SW21 | 21 | Pulsante tattile 6 x 6 mm, THT 4 pin | Generico alto **6 mm** in tutto. L'Omron B3F-1000 è alto solo 4,3 mm: funziona sulla scheda ma i tasti del case resterebbero sotto il piano (vedi sotto) | [Amazon 100 pz 6 x 6 x 6 mm](https://www.amazon.it/dp/B08MTRP6QS) | 6-8 EUR |
| J1 (facoltativa, **non montata**: la scheda prende i 5 V dalla schedina con la batteria; serve solo per usare la principale da sola) | 1 | Connettore USB-C 2.0, THT, 16 pin | GCT USB4085-GF-A | [Farnell 2924867](https://it.farnell.com/gct-global-connector-technology/usb4085-gf-a/usb-connector-2-0-type-c-rcpt/dp/2924865) | 1,15 EUR |
| J2 | 1 | Pin header 1 x 9, passo 2,54 mm | Generico | [Amazon strip da 40 pin](https://www.amazon.it/dp/B01MQ5HJYQ) (si taglia un pezzo da 9) | 6-8 EUR |
| F1 (facoltativo, **non montato** come J1) | 1 | Fusibile PTC 500 mA, radiale, passo 5,1 mm | Bourns MF-RHT050-0 | [Farnell 2671596](https://it.farnell.com/bourns/mf-rht050-0/x/dp/2671596) (confezione minima 5 pz) | 3,95 EUR per 5 |

Pulsanti: i kit "10 altezze x 20 pezzi" non bastano (servono 21 pulsanti uguali), meglio una busta da 100 della stessa altezza. Il case è disegnato per pulsanti alti 6 mm; se ne monti di un'altra altezza (per esempio i B3F-1000, da 4,3 mm) scrivila in `altezza_pulsante` dentro `case/case.scad` prima di stampare i tasti.

## Zoccoli

| Rif. | Qtà | Descrizione | Note |
| --- | --- | --- | --- |
| U1 | 1 | DIP-40, largo 600 mil (15,24 mm) | |
| U2, U3 | 2 | DIP-28, largo 600 mil (15,24 mm) | |
| U8 | 1 | DIP-24, **stretto** 300 mil (7,62 mm) | Attenzione: stretto, non largo |
| U6, U7 | 2 | DIP-20, 300 mil | |
| U5 | 1 | DIP-16, 300 mil | |
| U4, U9 | 2 | DIP-14, 300 mil | |
| DS1-DS6 | 12 | Strip femmina 1 x 5, passo 2,54 mm, plastica alta **8,5 mm** (2 per display) | Alzano i display perché la loro faccia sia a raso col coperchio piatto del case (vedi [case/README.md](case/README.md)). Codice Sullins PPTC051LFBN-RC. Va bene anche una strip femmina comune 1 x 40 da tagliare, purché alta 8,5 mm |

**Dove comprare:**

- **Mouser** (insieme al resto del carrello A): zoccoli Mill-Max a tulipano serie 110-43, già nelle righe del riepilogo Mouser. 40 pin largo 110-43-640-41-001000, 28 pin largo 110-43-628-41-001000 (x2), 24 pin stretto 110-43-324-41-001000, 20 pin 110-43-320-41-001000 (x2), 16 pin 110-43-316-41-001000, 14 pin 110-43-314-41-001000 (x2). Ottima qualità, in tutto circa 25-30 EUR. Per i display: Sullins PPTC051LFBN-RC (x12), circa 0,5-1 EUR l'uno (prezzo e disponibilità da controllare nel carrello).
- Alternativa economica: [Amazon kit 66 zoccoli da 6 a 28 pin (Jenor)](https://www.amazon.it/dp/B07HYPVLFB), circa 8-10 EUR: copre DIP-14, 16, 20 e di solito anche DIP-24 stretto e DIP-28. Nella foto controlla quali DIP-24 e DIP-28 sono stretti o larghi: per la EEPROM e la RAM servono i DIP-28 **larghi**.
- Lo zoccolo DIP-40 nei kit non c'è: [ricerca Amazon zoccolo 40 pin](https://www.amazon.it/s?k=zoccolo+DIP+40+pin), 2-5 EUR (molte CPU su eBay arrivano già con zoccolo).
- Se nel kit mancano i DIP-28 larghi: [ricerca Amazon zoccolo DIP 28 largo](https://www.amazon.it/s?k=zoccolo+DIP+28+pin+600mil).

## Meccanica

| Rif. | Qtà | Descrizione | Dove comprare | Prezzo indicativo |
| --- | --- | --- | --- | --- |
| H1-H4 | 4 + 4 + 4 | Distanziali M2,5 maschio-femmina 8-10 mm, viti M2,5 x 6, dadi | [Amazon kit QLOUNI 180 pz M2,5](https://www.amazon.it/dp/B08DN2T748) | 9-12 EUR |

## PCB

| Rif. | Qtà | Descrizione | Dove comprare | Note |
| --- | --- | --- | --- | --- |
| | 5 | PCB 120 x 100 mm, 2 strati, 1,6 mm | [JLCPCB](https://jlcpcb.com) | Minimo 5 pezzi; carica il file gerber_JLCPCB_z80_pocket_trainer.zip. Le schede oltre 100 x 100 mm costano un po' più del prezzo promo |

## Rev. B: programmatore EEPROM (schedina sotto la scheda)

Componenti in più per la rev. B (controllati il 20/12/2026; prezzi indicativi, da verificare nel carrello).
Se non monti la schedina, della rev. B servono solo R18 (10k, già nel kit) e niente altro: J3 si può lasciare vuoto.

| Rif. | Qtà | Descrizione | Codice | Dove comprare | Prezzo indicativo |
| --- | --- | --- | --- | --- | --- |
| J3 (principale) | 1 | Pettine maschio 2 x 20 passo 2,54 dritto | qualsiasi (es. Amphenol 10129381-940002BLF) | Mouser, Amazon (strip 2 x 40 da tagliare) | 1-2 EUR |
| R18 (principale) | 1 | Resistenza 10k 1/4 W | | kit resistenze | - |
| U1 | 1 | Seeed Studio XIAO ESP32-C3 (con le sue strip di pin) | Seeed 113991054 | Mouser, DigiKey ([Farnell 4060379](https://it.farnell.com/seeed-studio/113991054/development-board-risc-arduino/dp/4060379)) o Amazon | 5-8 EUR |
| U2, U3 | 2 | Espansore 16 I/O SPI, DIP-28 stretto | Microchip MCP23S17-E/SP | Mouser ([Farnell 1292238](https://it.farnell.com/microchip/mcp23s17-e-sp/ic-16bit-i-o-expander-spi-23s17/dp/1292238)) | 2-3 EUR l'uno |
| U4 | 1 | 4 buffer tre stati HCT, DIP-14 | TI SN74HCT125N | Mouser | circa 0,70 EUR |
| J1 | 1 | Femmina 2 x 20 a basso profilo (circa 4,6 mm) | Samtec CES-120-01-L-D | Mouser, DigiKey | 6-9 EUR |
| RN1 | 1 | Rete 4 resistenze 10k bussate, SIP-5 | Bourns 4605X-101-103LF | Mouser | circa 0,30 EUR |
| R1, R2 | 2 | 10k 1/4 W | | kit resistenze | - |
| R3 | 1 | 1k 1/4 W | | kit resistenze | - |
| R4 | 1 | 2k (o 2,2k) 1/4 W | | kit resistenze | - |
| R5 | 1 | 330 ohm 1/4 W | | kit resistenze | - |
| C1-C3 | 3 | 100 nF ceramico passo 5 mm (alto al massimo 5 mm, oppure da montare sdraiato) | | kit condensatori | - |
| C4 | 1 | 10 uF 16 V elettrolitico **basso, 5 x 5 mm**, passo 2 mm | Nichicon UMA1C100MDD | Mouser | circa 0,20 EUR |
| C5 | 1 | 47 uF 6,3 V o più, elettrolitico **basso, 5 x 5 mm**, passo 2 mm (riserva per il Wi-Fi). JLCPCB ne monta uno 5 x 7 mm | Nichicon UMA0J470MDD | Mouser | circa 0,20 EUR |
| D1 | 1 | 1N5819 | | li hai già | - |
| JP1 | 1 | Ponticello a filo (un reoforo tagliato): il pettine sarebbe troppo alto | | - | - |
| | 2 | Viti M2,5 x 6 mm per fissare la schedina al fondo | | kit viti | - |
| U5, L1, C6-C14, R6-R15, Q1, Q2, D4, D5, F1, F2 | 1 serie | IP5306, bobina 1 uH, condensatori e resistenze SMD, 2N7002, AO3401A (protezione dalla cella al contrario), diodo B5819W, diodo SMF5.0A (picchi della presa USB, LCSC C19077497), due fusibili ripristinabili 3 A 1812 (Ruilon SMD1812P300TF, LCSC C21004) sull'ingresso USB e sulla batteria (sezione batteria) | [guida e file](programmatore/jlcpcb_pcba/GUIDA_ORDINE_SCHEDINA.md) | **montati da JLCPCB** (PCBA, lato sotto) | circa 3-5 EUR di parti + montaggio |
| JP2 | 1 | Ponticello a filo grosso (il gambo di un 1N5819): ha preso il posto del diodo D2 | | - | - |
| J2 | 1 | Connettore JST **XH** 2 poli orizzontale, passo 2,5 mm, 3 A (batteria) | JST S2B-XH-A(LF)(SN) | Mouser | circa 0,20 EUR |
| J3 | 1 | Connettore JST **XH** 3 poli orizzontale, passo 2,5 mm, 3 A (USB-C) | JST S3B-XH-A(LF)(SN) | Mouser | circa 0,25 EUR |
| J4 | 1 | Connettore JST **PH** 2 poli orizzontale, passo 2 mm (interruttore) | JST S2B-PH-K-S | Mouser | circa 0,15 EUR |
| | 1 + 1 | Cavetti JST **XH** 2,5 mm già crimpati, filo **22 AWG**: uno a 2 poli (spina XHP-2) per la batteria, uno a 3 poli (spina XHP-3, il filo in mezzo non si usa) per la USB-C | | Amazon | 5-8 EUR il kit |
| | 1 | Cavetto JST **PH** 2,0 mm a 2 poli già crimpato (con la spina PHR-2) | | Amazon | 5-8 EUR il kit |
| | 1 | Cella 18650 **protetta** 3,7 V circa 3000 mAh (con la protezione è lunga circa 69-70 mm) | es. Samsung INR18650-30Q **protetta**. Deve accettare una ricarica di almeno **2,1 A** («max charge current»): **non** la Panasonic NCR18650B, che si ferma a 1,6 A | negozi di batterie, Amazon | 8-12 EUR |
| | 1 coppia | Contatti a molla per il vano 18650 stampato (molla per il -, piastrina per il +) | Keystone 209 + 5204 (o contatti da portapile) | Mouser, Amazon | 1-2 EUR |
| | 1 | Modulo presa USB-C femmina a 2 poli con **due** resistenze da 5,1k (sigla 512; solo ricarica e alimentazione) | «USB-C 2 pin modulo» | Amazon | 3-5 EUR (5 pezzi) |
| | 1 | Interruttore a bilanciere piccolo (foro 13 x 8,7 mm) | KCD11 | Amazon | 3-5 EUR (5 pezzi) |
| D3 | 1 | LED verde 3 mm per la ricarica, **fuori scheda**: due fili dai forellini di J6 (la resistenza R9 da 1k la monta JLCPCB), il LED entra nel forellino accanto alla presa | | kit LED | - |
| J5 | 1 | Pulsantino ACCENDI 6 x 6 mm alto 6, 4 piedini, uguale a quelli della tastiera (**fuori scheda**, nella parete davanti del case) e due fili | | dalla busta dei pulsanti | - |
| | 1 | Foglio isolante sottile da mettere tra le due schede (cartoncino o plastica) | | in casa | - |
| PCB | 5 | Schedina programmatore (circa 62 x 67 mm) | JLCPCB, Gerber `programmatore/gerber_JLCPCB_programmatore.zip` | JLCPCB | 5-10 EUR |

Totale in più: circa 30-40 EUR. Con la rev. B il programmatore T48 non serve più: anche la prima scrittura del monitor
su una EEPROM vuota si fa con la schedina, perché lo Z80 viene fermato e non deve eseguire nulla.

## Attrezzi

| Qtà | Descrizione | Note |
| --- | --- | --- |
| 1 | Programmatore EEPROM XGecu T48 | Ce l'hai già |
| 1 | Alimentatore USB-C 5 V e cavo | Va bene un caricatore da telefono |

## Riepilogo carrello Mouser (A)

Su mouser.it apri **Strumento BOM** (oppure "Ordine rapido") e incolla queste righe: codice del costruttore, virgola, quantità. Mouser riconosce i codici del costruttore. Le stesse righe sono nel file [ordini/mouser_ordine.txt](ordini/mouser_ordine.txt), pronto da copiare.

```
SC39-11EWA,6
MAX7219CNG+,1
AT28C256-15PU,2
AS6C62256-55PCN,1
SN74HCT14N,1
CD74HCT139E,1
SN74HCT273N,1
SN74HCT244N,1
SN74HCU04N,1
FG28X5R1E106MRT06,1
10129381-940002BLF,1
113991054,1
MCP23S17-E/SP,2
SN74HCT125N,1
CES-120-01-L-D,1
```

Contenuto: 6 display SC39-11EWA (dei SURKWA Mouser ne aveva solo 2 a magazzino), MAX7219, 2 EEPROM (la seconda è il ricambio e porta il totale sopra i 75 EUR della spedizione gratuita), SRAM, i cinque integrati 74HCT/HCU e il condensatore C15. Zoccoli e strip dei display li monta JLCPCB: **paga Mouser solo dopo aver visto che JLCPCB li ha tutti**.
Le ultime cinque righe sono i pezzi della schedina programmatore: il pettine J3 da saldare sulla scheda principale, lo XIAO ESP32-C3, i due MCP23S17, il 74HCT125, e la presa bassa 2 x 20. Se non monti la schedina, toglile.
I contatti della pila (Keystone 209 e 5204) non sono nel file: mettili solo se non usi quelli di un portapile.
Totale circa 75-85 EUR IVA esclusa, circa 90-105 EUR con IVA (di cui circa 20-25 EUR per la schedina). Prima di pagare controlla nel carrello che ogni riga sia "disponibile" e che i codici siano stati riconosciuti.

## Riepilogo carrello Farnell Italia (alternativa al carrello A)

Tutto tranne la CPU Z80 (eBay/AliExpress), il quarzo e i 1N5819 (li hai già). Su it.farnell.com apri
**Ordine rapido > Incolla un elenco** e incolla le righe del file [ordini/farnell_ordine.txt](ordini/farnell_ordine.txt)
(codice Farnell, virgola, quantità). Disponibilità controllata il 17/12/2026 per quasi tutte le righe.

Sostituzioni rispetto allo schema (stessa piedinatura):

- U7: **CD74HCT244E** (3119307), stesso 74HCT244 di Texas Instruments con un altro prefisso (lo SN74HCT244N in DIP Farnell non lo vende più). Scorte basse: se è esaurito, comprane uno su Mouser (SN74HCT244N). Non usare SN74LVC244AN: è per 3,3 V.
- U5: **CD74AC139E** (3006305) al posto di CD74HCT139E, che Farnell non ha in DIP: va bene a 5 V perché i suoi ingressi arrivano dalla Z84C00, che è CMOS.

Quantità minime imposte da Farnell: pulsanti B3F-1000 a multipli di 10 (30 per 21; sono alti 4,3 mm, vedi la nota sui pulsanti),
resistenze 10 pezzi per valore, zoccoli 24 e 20 pin 10 pezzi, zoccoli 16 e 14 pin 5 pezzi. La SRAM ha poche
scorte (15 pezzi il 17/12). Il condensatore KEMET 1457699 (100 nF) è in arretrato fino ad aprile 2027:
nel file c'è il Vishay 1141777. J1 (2924867) e F1 (2671596) non sono nel file perché non si montano: aggiungili solo se
vuoi usare la scheda principale da sola.

Non nel file (codice Farnell non trovato, da prendere su Amazon o Mouser, vedi sopra): diodo 1N4148, LED 3 mm, strip di pin 1 x 9, distanziali M2,5 e le 12 strip femmina 1 x 5 alte 8,5 mm per i display (Sullins PPTC051LFBN-RC, su Mouser).

Totale indicativo circa 110 EUR IVA esclusa (circa 135 EUR con IVA), spedizione gratuita sopra 50 EUR.
Attenzione: dal 1/7/2026 Farnell chiede una partita IVA UE; senza, l'ordine può subire ritardi o essere rifiutato.
Se succede, usa il carrello Mouser (A).
