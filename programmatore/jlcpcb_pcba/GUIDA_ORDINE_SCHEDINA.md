# Ordinare la schedina a JLCPCB con i pezzi già montati

La schedina programmatore ha 27 componenti piccolissimi (SMD): li monta JLCPCB, insieme a sei pezzi a foro passante: C4, C5, J2, J3, J4 e RN1. Stanno tutti sul
**lato sotto** (Bottom). Il resto (XIAO, integrati DIP, la femmina J1, D1, R1-R5, C1-C3) lo saldi tu, vedi [README](../README.md#montaggio).

È un ordine **separato** da quello della scheda principale. Per la prima volta ordina la quantità minima: è un prototipo.

## File da caricare

| File | Cosa contiene |
| --- | --- |
| `programmatore/gerber_JLCPCB_programmatore.zip` | Il circuito stampato, 62,5 x 67,5 mm, 2 strati. Rifatto il 25/12/2026 dopo la revisione: **butta gli zip scaricati prima**, e anche BOM e CPL |
| `programmatore/jlcpcb_pcba/BOM_JLCPCB.csv` | La distinta: 19 righe, 33 componenti, ognuno con il suo codice LCSC |
| `programmatore/jlcpcb_pcba/CPL_JLCPCB.csv` | Posizione e angolo di ogni componente |

I due CSV si rigenerano con `python3 programmatore/jlcpcb_pcba/genera_bom_cpl.py`.

## Passo passo sul sito

1. Su **jlcpcb.com** premi **Order now**, poi **Add gerber file** e carica `gerber_JLCPCB_programmatore.zip`.
2. Lascia i valori proposti (2 strati, 1,6 mm, HASL). Quantità: **5**, il minimo.
3. In basso attiva **PCB Assembly** e scegli:
   - **PCBA Type**: Economic se il sito lo accetta, altrimenti Standard. Qui i pezzi montati stanno tutti su un lato.
   - **Assembly Side: Bottom Side**. È il punto più importante: di serie è scelto Top.
   - **PCBA Qty**: il minimo che il sito propone (di solito 2).
   - **Confirm Parts Placement: Yes**. Un tecnico controlla la posizione dei pezzi e ti chiede conferma prima di saldare.
4. Premi **Next** e carica `BOM_JLCPCB.csv` e `CPL_JLCPCB.csv`, poi **Process BOM & CPL**.
5. Nella tabella ogni riga deve avere il suo codice LCSC e la spunta. Se una riga è esaurita (*shortfall*) non cambiare a caso:
   il pezzo nuovo deve avere la stessa forma e gli stessi valori. Per **U5** serve proprio l'IP5306 in contenitore ESOP-8. Per R14 e R15 va
   bene qualsiasi resistenza da 2 Ω (o 2,2 Ω) 0805; per C7-C10 un ceramico 22 µF 0805 X5R da almeno 10 V.
   Il sito dice che J1, J5, J6, U1-U4, D1, JP1, JP2, C1-C3 e R1-R5 non sono montati: è giusto. J1 sta sul lato opposto: farla
   montare obbliga al montaggio su due lati, circa 60 $ in più.
6. Premi **Next** e guarda l'anteprima **dal lato sotto**. Confrontala con questa immagine:

![Schedina vista da sotto](../render_sotto.png)

| Pezzo | Che cosa controllare |
| --- | --- |
| **U5** (IP5306) | il pallino del piedino 1 è in basso a destra, dalla parte del triangolino bianco vicino a F1 |
| **D4** | la fascetta chiara (catodo) è a destra, verso R15 |
| **D5** | la fascetta chiara (catodo) è a destra, verso J3 |
| **Q1** e **Q2** | il lato con due piedini è a destra, dove c'è il triangolino bianco; il piedino singolo è a sinistra |
| **J2, J3, J4** | l'apertura per la spina guarda **fuori**, verso il bordo in basso. Se è girata verso il centro ruotali di 180 gradi: nell'anteprima del 25/12/2026 erano al contrario, nel file nuovo sono corretti |
| **RN1** | il puntino del piedino 1 è a **destra** |
| **C4** e **C5** | la striscia del meno sta dalla parte opposta al **+** stampato. C4 ha le gambe a 1,5 mm su fori a 2 mm: si allargano, è normale |
| Tutti gli altri | non hanno un verso: basta che stiano sulle loro piazzole |

   Se un pezzo è girato cliccalo e ruotalo finché coincide. Gli angoli del file sono già convertiti nella convenzione di JLCPCB, ma
   il sito l'ha cambiata più volte in passato: **quello che conta è l'anteprima**. Non confermare se U5, D4, D5, Q1, Q2, C4, C5 o i connettori sono girati.
7. **Next**, uso personale o didattico (*DIY / Education*), **Save to cart**. Dal carrello vedi il prezzo esatto prima di pagare.

Puoi mettere nello stesso carrello la scheda principale (vedi la sua
[guida](../../produzione/jlcpcb_pcba/GUIDA_JLCPCB_PCBA.md)) e pagare una spedizione sola.

Quando arrivano le schede, prima di dare corrente segui [PRIMA_ACCENSIONE.md](../../PRIMA_ACCENSIONE.md).
