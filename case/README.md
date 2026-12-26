# Case stampabile in 3D

Case in due pezzi (coperchio e fondo) più 21 cappucci per i tasti, disegnato in OpenSCAD partendo dalle
posizioni reali dei componenti nel file `z80_pocket_trainer.kicad_pcb`.

![Case montato](render/montato.png)

| | |
| --- | --- |
| Misure esterne | 125,4 x 105,4 mm alla giunzione, 126,2 x 106,3 mm in cima (i fianchi si allargano di 2° salendo), alto circa **39,9 mm** con programmatore e batteria della rev. B (34,2 mm con `con_batteria = false`, 25,1 mm senza programmatore) |
| Display | coperchio **tutto piatto**: i display sono alzati su zoccoli (strip femmina alte 8,5 mm) e la loro faccia è a raso con il piano |
| Z80 | finestra sopra la CPU, solo estetica |
| EEPROM | finestra con 5 mm liberi alle estremità dello zoccolo: si estrae con l'estrattore o con un cacciavite piatto senza aprire il case |
| Forma | pensato **da tenere in mano**: il fondo ha i bordi in basso molto arrotondati (**24 mm sul fianco destro**, il massimo possibile, dove la mano lo regge e il pollice arriva ai tasti anche con una mano piccola; 12 mm a sinistra, 14 mm dietro e 14 mm davanti, così visto di fianco è simmetrico), fianchi inclinati di 2° (il case si allarga salendo, con la stessa linea su coperchio e fondo), angoli e bordo superiore del coperchio arrotondati (5 mm a destra, 3 mm altrove), finestre con gli angoli arrotondati e il bordo smussato, fori dei tasti e dei LED smussati, tocco anni '80 (tre righe incise tutto intorno al fianco del coperchio e strisce di spessore crescente accanto alla finestra della EEPROM), solco sottile dove si incontrano coperchio e fondo, cornice incisa attorno ai display |
| Tasti | cappucci più grandi (8,2 mm) con la cima smussata e la scritta incisa; le cifre 0-F e i comandi (ADDR, DATA, NEXT, RUN, RESET) sono in due file separati, così li stampi in **due colori**; il RESET sporge meno per non premerlo per sbaglio. Sotto il coperchio una **griglia di guide** allunga i fori dei 20 tasti di 4,5 mm (guida totale 6,5 mm): il tasto scorre dritto e non balla |
| Altro | fori per i LED PWR e HALT, fessura per l'header DEBUG (9 piedini). La presa USB-C della scheda principale non è più montata: niente apertura (si rimette con `usb_principale = true`) |
| Batteria (rev. B) | **vano per una 18650 stampato nel fondo**, sotto i tasti 0/4/8/C: culla con le sponde, due testate con le sedi per i contatti (molla e piastrina), la cella affonda 1,2 mm nel pavimento. Sulla parete davanti: presa **USB-C di ricarica** al centro della parete, come sui telefoni, alla stessa altezza dell'interruttore (modulino a 2 poli su un piedistallo) e foro per l'**interruttore** KCD11 |
| Programmatore (rev. B) | sotto la PCB ci sono 20,8 mm (15,1 senza la batteria) per la schedina con lo XIAO ESP32-C3: due colonnine per avvitarla, uno **sportellino a scatto** nel fondo proprio sotto lo XIAO e una fessura nel fianco sinistro per il cavo USB-C. Si spegne tutto con `con_programmatore = false` |
| Sotto | senza programmatore restano 6 mm liberi sotto la PCB. Il vano per un power bank piatto c'è già nel disegno ma è spento: si accende con `con_powerbank = true` |

![Fascia dei display](render/display.png)

## I file

| File | Cosa contiene |
| --- | --- |
| `case.scad` | il disegno, con tutte le misure modificabili in cima al file (anche le scritte: `titolo`, `firma`) |
| `quote_pcb.scad` | posizioni dei componenti lette dalla PCB (generato, non modificarlo a mano) |
| `genera_quote.py` | rilegge la PCB e riscrive `quote_pcb.scad` (da lanciare se sposti componenti in KiCad) |
| `genera_stl.sh` | rifà quote, STL e immagini in un colpo solo |
| `stl/coperchio.stl`, `stl/fondo.stl`, `stl/sportellino.stl` | i pezzi del case, già orientati |
| `stl/tasti_cifre.stl`, `stl/tasti_comandi.stl` | i 16 tasti 0-F e i 5 tasti di comando (stampali in due colori) |
| `stl/assieme.stl` | tutto montato in un pezzo solo: case, tasti, batteria e le **due schede vere con tutti i componenti** (esportate da KiCad con `genera_assieme.py`). **Solo da guardare** lo stile e gli ingombri, non si stampa |
| `stl/prova.stl` | piastrina di prova (15 minuti di stampa) per scegliere il gioco giusto dei display |
| `render/` | immagini di anteprima |

## Zoccoli dei display

I display sono alti solo 7 mm, mentre i componenti più alti della scheda (fusibile, elettrolitico, quarzo)
arrivano a circa 13 mm. Per avere un coperchio piatto i display stanno su due **strip femmina 1 x 5 a passo
2,54 mm** ciascuno (12 in tutto), alte 8,5 mm: la faccia del display arriva così a 15,5 mm dalla PCB, che è
anche la quota del piano del coperchio. Le impronte della PCB non cambiano: le strip si saldano nei fori dei
display e i display si infilano nelle strip. Codice: Sullins PPTC051LFBN-RC o equivalente
(le monta JLCPCB); va bene anche una strip femmina comune da tagliare, purché alta 8,5 mm.

Sotto il piano restano 13,5 mm. Sopra fusibile, elettrolitico e quarzo il piano ha una tasca da sotto di
1,2 mm, che da fuori non si vede.

Se un giorno preferisci saldare i display direttamente sulla scheda, metti `zoccoli_display = false`: il
coperchio torna alto con la fascia dei display ribassata.

![Zoccoli in KiCad](render/kicad_zoccoli_display.png)

## Batteria, presa USB-C e interruttore

- **Cella**: una 18650 **protetta** (lunga circa 69-70 mm; se la tua è diversa cambia `batt_lung`). Il vano è
  fatto per celle da 69 a 70 mm, larghe fino a 19 mm.
- **Contatti**: Keystone **5201** (molla, per il −) e **5223** (piastrina col bottone, per il +). Prima di montarli salda il filo
  sulla linguetta e piegala a 90 gradi all'indietro, dalla parte opposta alla molla o al bottone. Poi cala i contatti dall'alto, con la
  linguetta in alto: la molla nella fessura dietro, la piastrina nella sede davanti, con una goccia di colla a caldo sulla linguetta
  perché non cada finché non c'è la cella. Copri le due linguette con guaina termorestringente. I fili vanno al connettore J2 BATT
  della schedina (cavetto JST XH, passo 2,5 mm: rosso al +).
- **Verso della cella**: accanto al vano sono incisi **+** (davanti, dalla parte dell'interruttore) e **−** (dietro). La piastrina va dalla
  parte del +, la molla dalla parte del −.
- **LED di ricarica**: forellino da 3,1 mm a sinistra della presa USB-C, alla stessa altezza, con un piccolo
  smusso fuori. Il LED da 3 mm entra da dentro finché la sua flangia tocca la parete (una goccia di colla a
  caldo lo tiene); due fili lo collegano ai forellini J6 della schedina (la resistenza R9 è già lì). Si toglie con `led_carica = false`.
- **Presa USB-C**: il modulino a 2 poli si appoggia sul piedistallo dietro la parete davanti (al centro) con la
  presa nel foro; fermalo con una goccia di colla a caldo. I suoi due fili vanno a J3 USB IN della schedina.
- **Interruttore**: il KCD11 si infila da fuori nel foro accanto (la parete lì è assottigliata a 1,5 mm per lo
  scatto). I due fili vanno a J4 ON/OFF.
- **Pulsante ACCENDI**: a sinistra dell'interruttore, in fondo a un incavo tondo così non si preme per sbaglio. È un pulsantino 6 x 6 mm alto 6,
  uguale a quelli della tastiera: calalo da sopra nella sua sede con il pistoncino verso il foro. Dietro, ai lati del montante, escono i quattro
  piedini: salda i due fili di J5 su due piedini **in diagonale** e ferma tutto con una goccia di colla a caldo. Si toglie con `pulsante_accendi = false`.
- Con l'interruttore spento la batteria si ricarica lo stesso dalla USB-C.

- **Fessure per il calore**: sette sotto la sezione batteria e undici in alto nella parete dietro. L'aria entra da sotto ed esce da dietro;
  non coprirle durante la ricarica. Si tolgono con `fessure_aria = false`.

## Sportellino e programmatore

Lo sportellino si infila nella battuta da sotto e si chiude a scatto con i due dentini; per aprirlo infila
l'unghia nella tacca. Da lì si vede lo XIAO (tastini RESET e BOOT). Il cavo USB-C entra invece dalla
fessura nel fianco sinistro, senza aprire nulla. Il parametro `alt_connettore` (di serie 7,1 mm) è la
distanza tra le due schede: misurala col calibro quando hai i connettori e, se è diversa, cambiala e
rigenera gli STL. Il gioco dello sportellino è `gioco_sportellino` (0,2 mm).

## Prima di stampare: tre misure col calibro

Prima di tutto misura la distanza tra le due schede innestate (`alt_connettore`, vedi sopra): col pettine della lista acquisti può
venire circa 8,9 mm invece di 7,1, e le colonnine del fondo dipendono da questa misura.

Le altre misure di serie vanno bene per i componenti della lista acquisti, ma tre cose conviene controllarle quando
arrivano i pezzi. Si cambiano in cima a `case.scad`.

1. **Altezza di display e zoccoli** (`altezza_display`, di serie 7,0 mm, e `altezza_zoccolo_display`, di
   serie 8,5 mm). Misura il display dalla base del corpo nero alla faccia rossa, e la plastica della strip
   femmina. Il datasheet Kingbright SC39-11 dice 7 mm: se il tuo misura 6,8 scrivi 6.8, e il piano si abbassa
   della stessa quantità. Sono queste due misure che rendono il display a raso.
2. **Altezza dei pulsanti** (`altezza_pulsante`, di serie 6 mm). Misura dalla base del pulsante alla cima del
   pistoncino. Se è più alta del valore scritto, i tasti restano sempre premuti; se è più bassa
   scendono della differenza: con pulsanti da 5 mm sporgono solo 0,2 mm, con quelli da 4,3 mm finiscono sotto
   il piano. Se i tuoi non sono da 6 mm scrivi qui l'altezza giusta e rigenera i tasti. Quelli scelti per il montaggio JLCPCB sono da 6 mm.
3. **Power bank** (solo se un giorno lo vuoi): metti `con_powerbank = true` e scrivi in `powerbank`,
   `powerbank_porta_x` e `powerbank_porta_z` larghezza, profondità, spessore e posizione della sua presa. Il fondo
   diventa più alto di 10,8 mm.

Poi stampa `stl/prova.stl`: ha tre finestre con gioco 0,10, 0,15 e 0,25 mm per lato. Infila un display in
ognuna: quella in cui entra senza forzare e senza ballare è il valore da mettere in `gioco_display`. Nella
stessa piastrina c'è un foro con la sua guida, uguale a quella del coperchio, per provare come scorre un cappuccio dei tasti.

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
| Fondo | così com'è (pavimento sul piatto) | **sì, solo dal piatto** (meglio supporti ad albero) | i raccordi in basso sono morbidi e arrivano tangenti al piatto: i supporti toccano solo la curva esterna e si staccano facilmente. Se preferisci stampare senza supporti metti `fondo_morbido = false`: la parte bassa della curva diventa uno smusso a 45 gradi |
| Tasti (due file) | già capovolti (scritta sul piatto) | no | 0,12-0,16 mm per scritte nitide; per esempio cifre arancioni e comandi grigio scuro. Puoi ripassare le scritte con un pennarello o colore acrilico |
| Prova | così com'è | no | |

**Per il fondo usa il PETG**: durante la ricarica il chip della batteria scalda, e il PLA si ammorbidisce già verso i 55-60 °C. Anche un'auto al
sole basta a deformarlo. Per coperchio e tasti PLA o PETG vanno bene. Il coperchio misura 126 x 106 mm e sta su qualsiasi piatto da 180 mm in su.

## Montaggio

Servono i 4 distanziali M2,5 maschio-femmina da 10 mm e 4 viti M2,5 da 6 mm (sono nel kit della lista acquisti).

1. Salda le 12 strip femmina ben appoggiate sulla PCB (salda un piedino, controlla che la strip sia dritta e
   a contatto, poi salda gli altri) e infila i display fino in fondo: l'altezza del "raso" conta da lì.
2. (Rev. B, con la batteria) Infila i contatti, già saldati ai fili e con la linguetta piegata, nelle testate del vano: la piastrina dalla parte del **+** inciso nel fondo, la molla dalla
   parte del **−**. Fissa la presa USB-C, il LED, l'interruttore e il pulsante ACCENDI sulla parete davanti. **Non mettere ancora la cella.**
3. (Rev. B, con il programmatore) Collega i cavetti a J2, J3 e J4 della schedina, poi appoggiala sulle sue 2 colonnine del fondo,
   componenti verso il basso e connettore femmina verso l'alto, con la USB-C dello XIAO davanti alla fessura del fianco. Fissala con
   2 viti M2,5 da 6 mm (si fanno il filetto nella plastica).
   (Solo con il vano power bank attivo, al posto dei passi 2 e 3: metti il power bank nel fondo, con la presa verso l'apertura sul davanti.)
4. Appoggia la PCB sulle 4 colonnine del fondo: il suo pettine J3 si innesta nella femmina della schedina, spingi piano e dritto. Poi
   avvita i distanziali da sopra: il filetto maschio passa nel foro della scheda e si avvita nella colonnina (la prima volta fa un po'
   di fatica perché crea il filetto nella plastica). I distanziali tengono ferma la scheda.
5. La prima volta fermati qui e segui [PRIMA_ACCENSIONE.md](../PRIMA_ACCENSIONE.md): 5 volt con gli zoccoli vuoti, poi i chip a gruppi, poi
   la batteria. La cella si mette per ultima, a cavo USB-C staccato, col + verso il segno +: per arrivare al vano togli un momento la
   scheda principale.
6. Infila i 21 cappucci nei fori del coperchio, da sotto (la flangia resta all'interno). Quello più basso è il RESET, in alto a destra.
7. Tieni il coperchio a testa in giù perché i cappucci non cadano, appoggialo sulla scheda e giralo; poi avvita
   le 4 viti M2,5 da 6 mm nei distanziali.
8. Accendi con l'interruttore (se resta spento, premi ACCENDI per mezzo secondo); per ricaricare collega un caricatore USB-C alla presa davanti. (Senza batteria
   della rev. B: alimenta la scheda dalla sua presa USB-C con il caricatore del telefono.) Con il vano power bank attivo, invece,
   colleghi il power bank alla presa della scheda con un cavo USB-C corto con gli spinotti a 90 gradi.
9. Sotto il fondo ci sono 4 sedi da 10 mm per piedini adesivi in gomma: con i piedini l'aria passa meglio anche sul tavolo.

![Vista esplosa](render/esploso.png)

## Come è fatto (per chi vuole modificarlo)

- Il piano del coperchio sta alla quota della faccia dei display (zoccolo + display = 15,5 mm sopra la PCB).
  Senza zoccoli (`zoccoli_display = false`) il coperchio è alto `interno` + 2 mm e sopra i display c'è una
  fascia ribassata alla loro quota.
- La forma esterna (angoli, bordo arrotondato, arrotondamenti del fondo, solco) si cambia nel gruppo **Forma
  ed ergonomia** del Customizer. Con arrotondamenti del fondo più grandi lo sportellino dello XIAO si
  restringe, perché deve stare nella parte piatta. Gli angoli non vanno oltre 4,5 mm di raggio: la PCB ha gli angoli vivi e la parete
  lì diventerebbe troppo sottile.
- A destra il raccordo del fondo è al massimo (`raggio_fondo_destra = 24`): la curva parte dall'appoggio e
  finisce appena sotto la PCB, che deve restare dentro la parete. Il bordo superiore a destra (5 mm) è al
  massimo perché i fori dei tasti arrivano a 5 mm dal bordo. La batteria è spostata di 1,8 mm a destra
  (`batt_cx = 77`) per lasciare la presa USB-C al centro: oltre toccherebbe le colonnine sotto la tastiera.
- I tasti sono cappucci separati che passano in fori quadrati (non ruotano) e premono il pulsante con uno
  stelo. Una flangia sotto il coperchio impedisce che escano. Il piano è spesso solo 2 mm, quindi sotto c'è
  una griglia (`guida_tasti = 4,5`, pareti `parete_guida = 1,2`) che prolunga i fori: il tasto scorre in una
  guida lunga 6,5 mm e resta dritto. 4,5 mm è il massimo: sotto la griglia devono stare la flangia del tasto
  e 1 mm di aria sopra i condensatori C4, C9 e C13. Il RESET non ha la griglia, perché sotto c'è lo zoccolo
  della RAM.
- Gli angoli del fondo in basso sono raccordi morbidi (`fondo_morbido`). A sinistra la curva è alta 12 mm ma
  rientra solo di 7 (`larghezza_raccordo_sinistra`), così lo sportellino resta largo abbastanza per i tastini
  dello XIAO.
- Sotto la zona dei tasti il fondo ha 4 colonnine sottili che reggono la PCB quando premi i tasti. Sono messe
  a metà tra quattro pulsanti, ad almeno 1 mm da piazzole e via.
- La PCB non viene toccata: se in futuro sposti un componente in KiCad, lancia `python3 genera_quote.py` e
  rigenera gli STL.
