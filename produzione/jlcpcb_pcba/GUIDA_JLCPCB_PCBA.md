# Ordinare la scheda a JLCPCB con i componenti già montati (PCBA)

JLCPCB può saldare quasi tutto: zoccoli, resistenze, condensatori, diodi, LED, pulsanti, quarzo e connettore J2. La presa USB-C J1, il suo fusibile F1 e le resistenze R12 e R13 non si montano: la scheda prende i 5 V dalla schedina con la batteria (le impronte restano, se un giorno vuoi usare la scheda da sola). Restano a te tre cose:

- **Inserire gli integrati negli zoccoli** (Z80, EEPROM, SRAM, MAX7219 e i cinque 74HCT/HCU). JLC monta solo gli zoccoli vuoti.
- **Saldare gli zoccoli dei 6 display** DS1-DS6: 12 strip femmina 1 x 5 alte 8,5 mm (60 saldature), poi infilarci i display. LCSC, il magazzino di JLC, non ha il Kingbright SC39 a scorta: usa i SC39-11EWA e le strip PPTC051LFBN-RC dell'ordine Mouser.
- **Saldare il pettine J3** (2 x 20 maschio, 40 saldature), che sta **sul lato sotto** della scheda e si infila nella schedina con la batteria. Il montaggio scelto qui è solo sul lato sopra, quindi JLC non lo monta.

## File da caricare

| File | Cosa contiene |
| --- | --- |
| `gerber_JLCPCB_z80_pocket_trainer.zip` (cartella principale della repo) | Il circuito stampato. Rifatto il 25/12/2026 dopo la revisione: **non usare Gerber, BOM o CPL scaricati prima** di quella data, C1 e C8 si sono spostati |
| `produzione/jlcpcb_pcba/BOM_JLCPCB.csv` | La distinta: 24 righe, 71 componenti, ognuno con il suo codice LCSC |
| `produzione/jlcpcb_pcba/CPL_JLCPCB.csv` | La posizione di ogni componente, nelle stesse coordinate dei Gerber |

I due CSV si rigenerano con `python3 produzione/jlcpcb_pcba/genera_bom_cpl.py` se cambia la PCB. I codici LCSC sono scritti nello script, non nello schema KiCad.

## Passo passo sul sito

1. Vai su **jlcpcb.com**, accedi e premi **Order now**.
2. **Add gerber file**: carica `gerber_JLCPCB_z80_pocket_trainer.zip`. Il sito legge da solo 120 x 100 mm e 2 strati.
3. Opzioni PCB: lascia i valori proposti (spessore 1,6 mm, colore verde, HASL). Quantità: **5**.
4. Scorri in basso fino a **PCB Assembly** e attiva l'interruttore. Scegli:
   - **PCBA Type: Standard**. L'opzione Economic non fa il montaggio a foro passante.
   - **Assembly Side: Top Side**.
   - **PCBA Qty: 2**. È il minimo: bastano per provare. Le altre 3 PCB arrivano nude.
   - **Tooling holes**: lascia il valore proposto. Se il sito chiede di aggiungere fori sul bordo, scrivimi prima di confermare.
   - **Confirm Parts Placement: Yes**. Un tecnico ti manda una foto del posizionamento da approvare prima di saldare: costa pochi centesimi ed evita errori.
5. Premi **Next**. Nella pagina successiva carica:
   - **Add BOM File** → `BOM_JLCPCB.csv`
   - **Add CPL File** → `CPL_JLCPCB.csv`
6. Premi **Process BOM & CPL**. Compare la tabella dei componenti:
   - Ogni riga deve avere la spunta e il codice LCSC. Se una riga è rossa o dice *shortfall* (scorta insufficiente), premi la lente sulla riga e scegli un componente equivalente: stessa forma (THT), stesso valore e stesso passo dei piedini.
   - Il sito segnala DS1-DS6, H1-H4, J1, J3, F1, R12 e R13 come non montati: è giusto così.
7. Premi **Next**. Appare l'anteprima 3D della scheda con i componenti:
   - Controlla che ogni componente stia sulla sua impronta. I versi nel file sono già adattati alla libreria di JLC, ma l'anteprima resta la prova finale. Se un pezzo è girato, cliccalo e ruotalo con il pulsante di rotazione finché la tacca o il segno coincidono con la serigrafia.
   - Controlla in particolare la tacca degli zoccoli, il lato piatto dei LED (L1 era girato nell'anteprima del 24/12: nel file nuovo è già corretto), la striscia dei diodi (D1-D5: verso il **basso**, cioè verso i tasti; D6: a **sinistra**) e il segno meno dell'elettrolitico C11.
8. Premi **Next**, indica che è un prodotto per uso personale o didattico (*DIY / Education*), poi **Save to cart**.
9. Nel carrello scegli la spedizione (DHL o FedEx per l'Italia; l'IVA viene già incassata da JLC) e paga. Prima di pagare puoi fermarti al carrello e vedere il prezzo esatto senza impegno.

## Quanto costa (stima del 13/12/2026)

Prezzi di listino JLCPCB per il montaggio Standard. Il preventivo esatto lo vedi al punto 9 prima di pagare.

| Voce | 2 schede montate |
| --- | --- |
| 5 PCB 120 x 100 mm, 2 strati | circa 8-15 $ |
| Avvio montaggio (setup) | 25,56 $ |
| Manodopera saldatura a mano | 3,58 $ |
| Saldature: 377 per scheda x 0,0164 $ | 12,37 $ |
| Componenti LCSC (con i minimi d'ordine) | circa 10-15 $ |
| Possibili voci extra (stencil, caricamento componenti) | 0-40 $ |
| **Totale prima della spedizione** | **circa 60-110 $** |
| Spedizione DHL e IVA | circa 25-40 $ |

Con 5 schede montate le saldature diventano 30,91 $ e i componenti circa 20-25 $; il resto non cambia.

## Cosa non serve più comprare da Mouser

Se JLC monta gli zoccoli, dal carrello Mouser (`ordini/mouser_ordine.txt`) si possono togliere gli zoccoli Mill-Max 110-43-* (7 righe, circa 25-30 EUR). Fallo solo dopo aver visto
che il sito li ha tutti: dello zoccolo di U8 (C5289490) LCSC ne aveva solo 20 il 13/12/2026. Se manca, lascia U8 non montato e tieni nel
carrello Mouser il 110-43-324-41-001000.

Restano su Mouser i 6 display SC39-11EWA, il MAX7219, le EEPROM, la SRAM e i cinque 74HCT/HCU. La CPU resta da eBay.

## Note sui componenti scelti

- Gli zoccoli LCSC sono a lamella (economici), non a tulipano come i Mill-Max. Vanno bene; per la EEPROM, che estrarrai spesso, puoi sempre aggiungere sopra uno zoccolo a tulipano o a leva (ZIF).
- Se un giorno vuoi usare la scheda principale da sola, togli il ponticello JP2 della schedina (o non usarla proprio) e salda a mano J1 (GCT USB4085-GF-A), F1 (Bourns MF-RHT050, 500 mA) e R12/R13 (5,1 kΩ): sono nella lista acquisti come facoltativi.
- I pulsanti sono 6 x 6 mm alti **6 mm** (XUNPU TS-1002-06026, C455093), come li vuole il case. Se sono esauriti cerca "6x6x6" e prendine altri a 4 piedini passanti (THT, non SMD). Quelli alti 5 mm (C110153) vanno bene solo se prima di stampare i tasti scrivi `altezza_pulsante = 5` in `case/case.scad`: altrimenti sporgono appena 0,2 mm.
- Il quarzo Y1 lo monta JLC (HC-49S 4 MHz). Quello del kit ti resta come ricambio.
- Le scorte LCSC cambiano ogni giorno: i codici sono stati controllati il 13/12/2026, ma il sito al punto 6 mostra la situazione vera.
