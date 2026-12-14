# Case stampabile in 3D

Case in due pezzi (coperchio e fondo) più 21 cappucci per i tasti, disegnato in OpenSCAD partendo dalle
posizioni reali dei componenti nel file `z80_pocket_trainer.kicad_pcb`.

![Case montato](render/montato.png)

| | |
| --- | --- |
| Misure esterne | 125,4 x 105,4 mm, alto 26,6 mm (37,4 mm se attivi il vano power bank) |
| Display | i 6 display escono da 6 finestre e la loro faccia è **a raso** con la fascia ribassata in alto a sinistra |
| Z80 | finestra sopra la CPU, solo estetica |
| EEPROM | finestra con 5 mm liberi alle estremità dello zoccolo: si estrae con l'estrattore o con un cacciavite piatto senza aprire il case |
| Tasti | cappucci stampati con la scritta incisa (0-F, ADDR, DATA, NEXT, RUN, RESET); il RESET sporge meno per non premerlo per sbaglio |
| Altro | fori per i LED PWR e HALT, fessura per l'header DEBUG, apertura per la spina USB-C |
| Sotto | fondo basso, 6 mm liberi sotto la PCB. Il vano per un power bank piatto c'è già nel disegno ma è spento: si accende con `con_powerbank = true` |

![Fascia dei display](render/display.png)

## I file

| File | Cosa contiene |
| --- | --- |
| `case.scad` | il disegno, con tutte le misure modificabili in cima al file |
| `quote_pcb.scad` | posizioni dei componenti lette dalla PCB (generato, non modificarlo a mano) |
| `genera_quote.py` | rilegge la PCB e riscrive `quote_pcb.scad` (da lanciare se sposti componenti in KiCad) |
| `genera_stl.sh` | rifà quote, STL e immagini in un colpo solo |
| `stl/coperchio.stl`, `stl/fondo.stl`, `stl/tasti.stl` | i pezzi da stampare, già orientati |
| `stl/prova.stl` | piastrina di prova (15 minuti di stampa) per scegliere il gioco giusto dei display |
| `render/` | immagini di anteprima |

## Prima di stampare: tre misure col calibro

Le misure di serie vanno bene per i componenti della lista acquisti, ma tre cose conviene controllarle quando
arrivano i pezzi. Si cambiano in cima a `case.scad`.

1. **Altezza dei display** (`altezza_display`, di serie 7,0 mm). Misura il display dalla base del corpo nero
   alla faccia rossa. Il datasheet Kingbright SC39-11 dice 7 mm: se il tuo misura 6,8 scrivi 6.8, e la fascia
   si abbassa della stessa quantità. È questa misura che rende il display a raso.
2. **Altezza dei pulsanti** (`altezza_pulsante`, di serie 6 mm). Misura dalla base del pulsante alla cima del
   pistoncino. Se è più alta del valore scritto, i tasti restano sempre premuti; se è più bassa hanno solo un
   po' di gioco. Per questo il valore di serie è quello alto (6 mm): se i tuoi sono da 5 mm, scrivi 5.
3. **Power bank** (solo se un giorno lo vuoi): metti `con_powerbank = true` e scrivi in `powerbank`,
   `powerbank_porta_x` e `powerbank_porta_z` larghezza, profondità, spessore e posizione della sua presa. Il fondo
   diventa più alto di 10,8 mm.

Poi stampa `stl/prova.stl`: ha tre finestre con gioco 0,10, 0,15 e 0,25 mm per lato. Infila un display in
ognuna: quella in cui entra senza forzare e senza ballare è il valore da mettere in `gioco_display`. Nella
stessa piastrina c'è un foro per provare un cappuccio dei tasti.

## Come rigenerare gli STL

1. Installa OpenSCAD: `sudo apt install openscad` (oppure l'AppImage più recente da openscad.org).
2. Apri `case/case.scad` con OpenSCAD. A destra c'è il pannello **Customizer** con tutte le misure divise per
   gruppi: cambiale lì e premi F5 per vedere l'anteprima.
3. Nel menu a tendina `parte` scegli `coperchio`, premi **F6** (calcolo completo, qualche secondo) e poi
   **File > Esporta > Esporta come STL**. Ripeti per `fondo`, `tasti` e `prova`.

In alternativa, da terminale nella cartella `case`: `sh genera_stl.sh` (rifà tutto).

## Impostazioni di stampa consigliate

| Pezzo | Come metterlo sul piatto | Supporti | Note |
| --- | --- | --- | --- |
| Coperchio | così com'è (bordi sul piatto, faccia superiore in alto) | sì, **ad albero**, solo dal piatto: servono sotto il soffitto interno | così le facce che si vedono escono lisce; 0,2 mm, 3 perimetri |
| Fondo | così com'è (pavimento sul piatto) | no | |
| Tasti | già capovolti (scritta sul piatto) | no | 0,12-0,16 mm per scritte nitide; puoi ripassarle con un pennarello o colore acrilico |
| Prova | così com'è | no | |

PLA o PETG vanno bene. Il coperchio misura 125 x 105 mm e sta su qualsiasi piatto da 180 mm in su.

## Montaggio

Servono i 4 distanziali M2,5 maschio-femmina da 10 mm e 4 viti M2,5 da 6 mm (sono nel kit della lista acquisti).

1. Saldando la scheda, appoggia bene i display sulla PCB (corpo a contatto con la scheda): l'altezza del
   "raso" conta da lì.
2. (Solo con il vano power bank attivo) Metti il power bank nel fondo, con la presa verso l'apertura sul davanti.
3. Appoggia la PCB sulle 4 colonnine del fondo e avvita i distanziali da sopra: il filetto maschio passa nel
   foro della scheda e si avvita nella colonnina (la prima volta fa un po' di fatica perché crea il filetto
   nella plastica). I distanziali tengono ferma la scheda.
4. Infila i 21 cappucci nei fori del coperchio, da sotto (la flangia resta all'interno). Quello più basso è il
   RESET, in alto a destra.
5. Tieni il coperchio a testa in giù perché i cappucci non cadano, appoggialo sulla scheda e giralo; poi avvita
   le 4 viti M2,5 da 6 mm nei distanziali.
6. Alimenta la scheda dalla presa USB-C con il caricatore del telefono. Con il vano power bank attivo, invece,
   colleghi il power bank alla presa della scheda con un cavo USB-C corto con gli spinotti a 90 gradi.
7. Sotto il fondo ci sono 4 sedi da 10 mm per piedini adesivi in gomma.

![Vista esplosa](render/esploso.png)

## Come è fatto (per chi vuole modificarlo)

- I componenti più alti (quarzo HC-49/U e fusibile, circa 13,5 mm) decidono l'altezza del coperchio:
  `interno = 15` mm sopra la PCB. I display sono alti solo 7 mm, per questo la loro zona è una **fascia
  ribassata**: la parte del coperchio sopra i display è più bassa di 10 mm e la sua faccia è alla quota dei
  display. A destra della fascia c'è il MAX7219, che è più alto, e lì il coperchio torna alto.
- I tasti sono cappucci separati che passano in fori quadrati (non ruotano) e premono il pulsante con uno
  stelo. Una flangia sotto il coperchio impedisce che escano.
- Sotto la zona dei tasti il fondo ha 4 colonnine sottili che reggono la PCB quando premi i tasti. Sono messe
  a metà tra quattro pulsanti, ad almeno 1 mm da piazzole e via.
- La PCB non viene toccata: se in futuro sposti un componente in KiCad, lancia `python3 genera_quote.py` e
  rigenera gli STL.
