# Ordinare la scheda a JLCPCB con i componenti già montati (PCBA)

Per spendere meno di assemblaggio JLCPCB monta solo i pezzi lunghi da saldare: **tutti gli zoccoli** degli integrati, **le strip di rialzo dei 6 display**, **i 21 pulsanti** e **C11**. In tutto 43 pezzi, 350 saldature. Restano a te:

- **Saldare i pezzi piccoli**: resistenze R1-R11 e R14-R18, condensatori C1-C10 e C12-C15, diodi D1-D6 (la fascetta come in serigrafia), LED L1 e L2, quarzo Y1 e pettine J2. Sono 84 punti, si infilano da sopra e si saldano da sotto anche con gli zoccoli già montati.
- **Inserire gli integrati negli zoccoli** (Z80, EEPROM, SRAM, MAX7219 e i cinque 74HCT/HCU). JLC monta solo gli zoccoli vuoti.
- **Infilare i 6 display** nelle strip, con il punto decimale in basso a destra. LCSC, il magazzino di JLC, non ha il Kingbright: usa i SC39-11EWA dell'ordine Mouser.
- **Saldare il pettine J3** (2 x 20 maschio, 40 saldature), che sta **sul lato sotto** della scheda e si infila nella schedina con la batteria. Farlo montare a JLC obbliga al montaggio su due lati, circa 60 $ in più. Si salda dal lato sopra: comincia dalla fila vicina ai display, tenendo il saldatore dalla parte opposta per non toccare la plastica delle strip.

La presa USB-C J1, il suo fusibile F1 e le resistenze R12 e R13 non si montano: la scheda prende i 5 V dalla schedina con la batteria.

## File da caricare

| File | Cosa contiene |
| --- | --- |
| `gerber_JLCPCB_z80_pocket_trainer.zip` (cartella principale della repo) | Il circuito stampato. Rifatto il 25/12/2026 dopo la revisione: **non usare Gerber, BOM o CPL scaricati prima** di quella data, C1 e C8 si sono spostati e la lista dei pezzi è cambiata |
| `produzione/jlcpcb_pcba/BOM_JLCPCB.csv` | La distinta: 9 righe, 43 componenti, ognuno con il suo codice LCSC. I display compaiono come DS1A e DS1B: sono le due strip di DS1 |
| `produzione/jlcpcb_pcba/CPL_JLCPCB.csv` | La posizione di ogni componente, nelle stesse coordinate dei Gerber |

I due CSV si rigenerano con `python3 produzione/jlcpcb_pcba/genera_bom_cpl.py` se cambia la PCB. I codici LCSC sono scritti nello script, non nello schema KiCad. Per far montare altri pezzi aggiungi il loro nome a `MONTA`, in cima allo script.

## Passo passo sul sito

1. Vai su **jlcpcb.com**, accedi e premi **Order now**.
2. **Add gerber file**: carica `gerber_JLCPCB_z80_pocket_trainer.zip`. Il sito legge da solo 120 x 100 mm e 2 strati.
3. Opzioni PCB: lascia i valori proposti (spessore 1,6 mm, colore verde, HASL). Quantità: **5**.
4. Scorri in basso fino a **PCB Assembly** e attiva l'interruttore. Scegli:
   - **PCBA Type: Economic**, che costa meno. JLCPCB scrive che monta anche i pezzi a foro passante su un lato solo. Se il sito non lo accetta per questa scheda scegli Standard (circa 25 $ in più).
   - **Assembly Side: Top Side**.
   - **PCBA Qty: 2**. È il minimo: bastano per provare. Le altre 3 PCB arrivano nude.
   - **Tooling holes**: lascia il valore proposto. Se il sito chiede di aggiungere fori sul bordo, scrivimi prima di confermare.
   - **Confirm Parts Placement: Yes**. Un tecnico ti manda una foto del posizionamento da approvare prima di saldare: costa pochi centesimi ed evita errori.
5. Premi **Next**. Nella pagina successiva carica:
   - **Add BOM File** → `BOM_JLCPCB.csv`
   - **Add CPL File** → `CPL_JLCPCB.csv`
6. Premi **Process BOM & CPL**. Compare la tabella dei componenti:
   - Ogni riga deve avere la spunta e il codice LCSC. Se una riga è rossa o dice *shortfall* (scorta insufficiente), premi la lente sulla riga e scegli un componente equivalente: stessa forma (THT), stesso valore e stesso passo dei piedini.
   - È normale che resistenze, condensatori, diodi, LED, quarzo, J1, J2, J3 e F1 non compaiano: non li monta JLC.
7. Premi **Next**. Appare l'anteprima 3D della scheda con i componenti:
   - Controlla che ogni componente stia sulla sua impronta. I versi nel file sono già adattati alla libreria di JLC, ma l'anteprima resta la prova finale. Se un pezzo è girato, cliccalo e ruotalo con il pulsante di rotazione finché la tacca o il segno coincidono con la serigrafia.
   - Controlla in particolare la tacca degli zoccoli, il segno meno dell'elettrolitico C11 e che ogni display abbia **due** strip verticali, una per colonna di fori.
8. Premi **Next**, indica che è un prodotto per uso personale o didattico (*DIY / Education*), poi **Save to cart**.
9. Nel carrello scegli la spedizione (DHL o FedEx per l'Italia; l'IVA viene già incassata da JLC) e paga. Prima di pagare puoi fermarti al carrello e vedere il prezzo esatto senza impegno.

## Quanto costa (stima del 25/12/2026)

Tariffe pubblicate da JLCPCB. Il preventivo esatto lo vedi al punto 9 prima di pagare.

| Voce | 2 schede montate, Economic |
| --- | --- |
| 5 PCB 120 x 100 mm, 2 strati | circa 8-15 $ |
| Avvio montaggio e stencil | 8,18 $ + 1,53 $ |
| Manodopera saldatura a mano | 3,58 $ |
| Saldature: 350 per scheda x 0,0164 $ | 11,48 $ |
| Componenti LCSC (con i minimi d'ordine) | circa 5-10 $ |
| **Totale prima della spedizione** | **circa 40-50 $** |

Con Standard l'avvio sale a 25,56 $ e lo stencil a 8,21 $. Spedizione e IVA sono a parte: conviene mettere nello stesso carrello la schedina.

## Cosa non serve comprare da Mouser

Zoccoli e strip dei display li mette JLC, quindi non sono più in `ordini/mouser_ordine.txt`. **Paga Mouser solo dopo aver visto che il sito di JLC
li ha tutti**: dello zoccolo di U8 (C5289490) LCSC ne aveva solo 20 il 13/12/2026. Se manca, lascia U8 non montato e aggiungi
al carrello Mouser il 110-43-324-41-001000.

Restano su Mouser i 6 display SC39-11EWA, il MAX7219, le EEPROM, la SRAM e i cinque 74HCT/HCU. La CPU resta da eBay.

## Note sui componenti scelti

- Gli zoccoli LCSC sono a lamella (economici), non a tulipano come i Mill-Max. Vanno bene; per la EEPROM, che estrarrai spesso, puoi sempre aggiungere sopra uno zoccolo a tulipano o a leva (ZIF).
- Se un giorno vuoi usare la scheda principale da sola, togli il ponticello JP2 della schedina (o non usarla proprio) e salda a mano J1 (GCT USB4085-GF-A), F1 (Bourns MF-RHT050, 500 mA) e R12/R13 (5,1 kΩ): sono nella lista acquisti come facoltativi.
- I pulsanti sono 6 x 6 mm alti **6 mm** (XUNPU TS-1002-06026, C455093), come li vuole il case. Se sono esauriti cerca "6x6x6" e prendine altri a 4 piedini passanti (THT, non SMD). Quelli alti 5 mm (C110153) vanno bene solo se prima di stampare i tasti scrivi `altezza_pulsante = 5` in `case/case.scad`: altrimenti sporgono appena 0,2 mm.
- Le scorte LCSC cambiano ogni giorno: i codici sono stati controllati il 13/12/2026, ma il sito al punto 6 mostra la situazione vera.
