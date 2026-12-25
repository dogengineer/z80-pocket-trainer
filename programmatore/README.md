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

## Batteria, ricarica e accensione

Il trainer va a batteria: una cella **18650 protetta** (3,7 V) sta nel vano stampato nel case, con le
mollette, ed è collegata con due cavetti al connettore **J2 BATT** della schedina. Sulla scheda, accanto a J2 e J3, sono stampati
**+** e **−**; nel fondo del case ci sono gli stessi segni accanto al vano.

- **Quale cella**: deve accettare una ricarica di almeno **2,1 A** (sulla scheda tecnica «maximum charge current»). La Samsung
  INR18650-30Q arriva a 4 A e va bene; la Panasonic NCR18650B si ferma a 1,6 A e **non va usata**. Il circuito non misura la
  temperatura della cella: ricarica in casa, tra 0 e 45 °C, mai al sole o in un'auto calda.
- **U5 IP5306** fa tutto da solo: carica la cella quando colleghi la USB-C (fino a 2,1 A) e alza la sua
  tensione a 5 V per tutto il trainer. Lo montano già i robot di JLCPCB insieme alla bobina L1 e ai
  condensatori C6-C10 e C13 e ai fusibili F1-F2 (sono SMD, vedi `jlcpcb_pcba/`). C8 (22 µF) e C13 (100 nF) stanno a pochi millimetri dal
  piedino di uscita: tengono bassi i picchi di tensione.
- **J3 USB IN**: due cavetti dalla presa USB-C al centro della parete davanti del case (un modulino «USB-C
  femmina 2 pin»). Il modulino deve avere **due resistenze da 5,1k** (sigla 512) già montate, una per CC1 e una per CC2: senza, molti
  caricatori USB-C non danno corrente. J3 ha **3 poli** (1 = +5 V, 2 vuoto, 3 = massa), J2 ne ha 2: così le spine non si possono scambiare.
- **R14 + C12** e **R15 + C14** (2 Ω e 10 µF in serie, SMD) smorzano le oscillazioni della tensione: i primi sull'ingresso USB quando
  infili il cavo, i secondi sui fili della batteria.
- **LED di ricarica (R9, J6 e D3)**: la resistenza R9 da 1k (SMD, montata da JLCPCB) prende i 5 V della USB
  subito dopo J3 e li porta ai due forellini di **J6 LED**. Lì saldi due fili verso un LED verde da 3 mm (D3,
  fuori scheda): forellino 1 alla gamba lunga, forellino 2 alla gamba corta. Il LED entra nel forellino del case
  accanto alla presa USB-C e si accende quando il caricatore è collegato, anche a trainer spento.
- **J4 ON/OFF**: due cavetti verso l'interruttore sul case. Interrompe i 5 V che escono dall'IP5306.
- **F1 e F2**: due fusibili ripristinabili (PTC 1812, 3 A di tenuta, scattano verso 5 A; Ruilon SMD1812P300TF,
  LCSC C21004), montati da JLCPCB. F1 è sull'ingresso USB (subito dopo J3), F2 sul + della batteria (subito
  dopo J2). Se un cavetto o la presa vanno in corto si scaldano e quasi bloccano la corrente; quando si
  raffreddano tornano a funzionare da soli. La cella protetta ha comunque anche la sua protezione interna.
- **D5** (TVS SMF5.0A, SMD, LCSC C19077497, montato da JLCPCB) sta subito dopo F1, tra i 5 V del caricatore e la massa: taglia i
  picchi di tensione quando infili il cavo USB-C e le scariche elettrostatiche. U5 regge al massimo 5,5 V. Riduce i picchi, non protegge da
  un caricatore che dà una tensione sbagliata: usane uno da 5 V.
- **Q2** (AO3401A, SMD, montato da JLCPCB) protegge la schedina se la cella è messa **al contrario**: in quel caso resta chiuso e non
  passa corrente. Funziona solo a caricatore staccato: **inserisci la cella sempre con il cavo USB-C scollegato** e dopo aver controllato il
  verso con il tester. Con il caricatore collegato e la cella girata Q2 può condurre circa 100 mA e scaldarsi molto (mezzo watt).
- **R10-R13** (1k, SMD, montate da JLCPCB) stanno sulle quattro linee tra lo XIAO e U4. Se lo XIAO è acceso dal suo cavo USB e il trainer è
  spento, impediscono allo XIAO di alimentare U4 attraverso i segnali.
- **D4** (B5819W, SMD, montato da JLCPCB) porta i 5 V allo XIAO partendo subito dopo l'interruttore. Impedisce al cavo USB dello XIAO di
  alimentare il resto.
- Batteria, ricarica e uscita a 5 V passano in **zone di rame larghe** sul lato B, non in piste sottili: scaldano meno e la
  tensione cala meno quando la corrente è alta.
- **JP2 «5V»** è un ponticello a filo e porta i 5 V alla scheda principale. Ha preso il posto del diodo D2, che si mangiava circa 0,3 V:
  con il cavo USB inserito la scheda rischiava di restare sotto i 4,5 V.
  **Attenzione: con JP2 saldato non montare mai J1 e F1 sulla scheda principale.** Senza il diodo le due alimentazioni si troverebbero unite.
  Le impronte di J1, F1, R12 e R13 restano solo per chi usa la principale da sola, senza schedina.
- **R6/R7** dimezzano la tensione della batteria per l'ESP32 (piedino D2): la pagina web mostra la carica.
- **Q1** (2N7002): l'ESP32, dal piedino D5, «preme» il tasto KEY dell'IP5306. Un tocco ogni 20 s lo tiene
  acceso anche quando il trainer consuma poco (sotto i 45 mA si spegnerebbe da solo dopo 32 s); una pressione
  di 2,5 secondi lo spegne (pulsante «Spegni il trainer» nella pagina). Se il chip montato è un compatibile che si spegne con due
  tocchi brevi, il programma se ne accorge e prova anche così. 
- **J5 ACCENDI**: due fili verso il pulsante sulla parete davanti del case, in parallelo a Q1. Serve ad accendere l'IP5306 quando è spento e lo
  XIAO è senza corrente: dopo aver messo la cella, o dopo «Spegni il trainer». Basta **una pressione di mezzo secondo**; più di 2 secondi
  spegne, e due colpi rapidi sono il comando della torcia.

Durata: la scheda consuma circa 100-150 mA a 5 V; una 18650 da 3000 mAh dura circa **15-20 ore** (meno con
il Wi-Fi sempre acceso e i display al massimo).

## Alimentazione dell'ESP32

Lo XIAO è sempre acceso insieme al trainer. Con la batteria prende i 5 V subito dopo l'interruttore, attraverso il
diodo **D4**, e li riceve sul suo piedino 5V (circa 4,7 V). Se invece la scheda principale è alimentata dalla sua USB-C
J1, i 5 V arrivano dai pin 31 e 33 del connettore attraverso il diodo **D1** (1N5819). Dentro lo XIAO un regolatore li abbassa a 3,3 V per l'ESP32: non serve
un regolatore in più. Un diodo su questa strada lo chiede Seeed quando si alimenta lo XIAO dal piedino 5V, e impedisce
che la USB dello XIAO (quando la colleghi per caricare il firmware) alimenti la scheda principale.

Il Wi-Fi dell'ESP32 fa picchi di circa 350 mA: per questo dopo i diodi c'è C5 (47 µF), che dà la corrente dei
picchi senza far scendere i 5 V dello XIAO. Consumo medio della schedina circa 80-100 mA: con la scheda
principale si resta largamente sotto i 3 A dei fusibili. Gli MCP23S17 e il 74HCT125 sono alimentati a 5 V dalla scheda,
non dai 3,3 V dello XIAO (che alimentano solo R1 e R2).

## Ponticello JP1 (protezione)

JP1 è un **ponticello a filo**: un pezzetto di reoforo (il gambo tagliato di una resistenza) saldato nei due
fori. Un pettine con il cavallotto sarebbe alto 8,5 mm e non ci starebbe sotto la schedina.

- **Filo saldato**: scrittura abilitata (normale).
- **Filo tagliato**: l'ESP32 non può scrivere la EEPROM, può solo leggerla.

**JP2 «5V»** si fa allo stesso modo, ma con un filo più grosso (il gambo di un 1N5819): ci passa tutta la corrente della scheda. Saldalo solo dopo
aver provato la schedina da sola, come spiega [PRIMA_ACCENSIONE.md](../PRIMA_ACCENSIONE.md).

## Montaggio

Tutti i componenti (tranne la femmina J1) stanno sul **lato B**, cioè guardano verso il fondo del case:
le sigle in serigrafia sono su quel lato. Niente zoccoli: XIAO e integrati si saldano direttamente.

**Altezza massima sotto la schedina: 6,2 mm.** Con il vano della batteria ci sono circa 12 mm, ma restando bassi i cavetti hanno posto e
la schedina entra anche nel case senza batteria:

| Componente | Come montarlo |
| --- | --- |
| Resistenze, D1 | sdraiate, appoggiate alla scheda (2-3 mm) |
| U2, U3, U4 | saldati direttamente, ben appoggiati (circa 5 mm) |
| RN1 | dritta, appoggiata (5 mm), la monta JLCPCB |
| C1, C2, C3 (100 nF) | se sono più alti di 5 mm, piegali e sdraiali sulla scheda |
| C4, C5 | elettrolitici **bassi** (C4 5 mm, C5 7 mm), li monta JLCPCB. Quelli normali sono alti 11 mm e non ci stanno. Per il case **senza** batteria C5 deve essere alto 5 mm (Nichicon UMA0J470MDD) |
| XIAO | **a raso**, appoggiato direttamente sulla schedina (circa 4,5 mm con la presa USB-C) |
| JP1, JP2 | ponticelli a filo, niente pettine |
| U5, L1, C6-C14, R6-R15, Q1, Q2, D4, D5, F1, F2 | SMD, li monta JLCPCB ([guida per l'ordine](jlcpcb_pcba/GUIDA_ORDINE_SCHEDINA.md)) |
| J2, J3 | JST **XH** orizzontali (passo 2,5 mm, 3 A, alti 6,1 mm): J2 a 2 poli, J3 a 3 poli, con l'apertura verso il bordo. Li monta JLCPCB. Il filo rosso va sul **+** stampato |
| J4 | JST **PH** orizzontale (passo 2 mm, circa 5 mm), con l'apertura verso il bordo. Lo monta JLCPCB |
| J5, J6 | niente connettore: due fili saldati direttamente nei forellini, verso il pulsante ACCENDI (J5) e il LED (J6) nel case |

JLCPCB consegna la schedina con i pezzi SMD, C4, C5, J2, J3, J4 e RN1 già saldati. **Prima di aggiungere altro** provala da sola, come spiega
[PRIMA_ACCENSIONE.md](../PRIMA_ACCENSIONE.md) ai passi 1 e 2. Poi:

1. Resistenze R1-R5, diodo D1 (la fascetta verso il segno sulla serigrafia), condensatori C1-C3.
2. U4 74HCT125, poi U2 e U3 MCP23S17 (tacca come in serigrafia).
3. **Prima di saldare lo XIAO** collegalo al computer con il suo cavo e carica il programma una volta (vedi sotto): sul banco si vede subito
   se funziona, e la resistenza R10 sulla schedina può disturbare il primo caricamento. Gli aggiornamenti dopo si fanno a trainer acceso.
   Poi montalo a raso: metti un pezzetto di nastro isolante (o kapton) sulla schedina sotto il modulo, appoggia lo
   XIAO con la presa USB-C verso il bordo sinistro (deve affacciarsi sulla fessura del case) e infila nei 14 fori
   dei pin sfilati da una strip maschio (o 14 spezzoni di reoforo). Salda da tutti e due i lati e taglia a filo
   quello che sporge: sotto non deve restare niente più alto della presa USB-C.
4. JP1: salda un pezzetto di reoforo nei due fori. JP2 lascialo aperto per ora.
5. J1 femmina 2 x 20 sul lato A (l'altro lato), ben dritta.
6. Sulla principale salda il pettine maschio 2 x 20 J3 **dal lato saldature**, con i pin rivolti verso il basso.
7. Prima di innestare, misura con il calibro: dalla faccia inferiore della principale alla faccia superiore
   della schedina devono esserci circa **7,1 mm** (altezza della femmina CES più la plastica del maschio).
   È facile che siano di più: i pin del pettine Amphenol sono lunghi 5,84 mm, ma la femmina CES li accetta solo fino a 4,06 mm. Se il
   pettine non arriva a battuta non forzarlo: le due schede restano a circa **8,9 mm**. Scrivi il valore misurato in
   `alt_connettore` dentro `case/case.scad` e rigenera gli STL (nel fondo c'è posto). Fallo **prima di stampare il fondo**.
8. Taglia corti i piedini saldati che sporgono tra le due schede e metti in mezzo un **foglio isolante** (cartoncino, o plastica sottile): R18 della
   principale sta proprio sopra il piedino 27 di U3. Senza, un piedino lungo può fare corto.
9. Avvita la schedina sulle due colonnine del fondo (fori H1 e H2, viti M2,5).

Prima di dare corrente segui [PRIMA_ACCENSIONE.md](../PRIMA_ACCENSIONE.md): si parte con gli zoccoli vuoti e senza batteria.
Nei cavetti JST già pronti i colori non sono sempre gli stessi: controlla il + con il tester prima di infilare la spina in J2 o J3.

## Firmware dell'ESP32

Il programma è in `firmware/programmatore_eeprom/` (Arduino).

1. In Arduino IDE: **File > Preferenze**, in «URL aggiuntivi» aggiungi
   `https://espressif.github.io/arduino-esp32/package_esp32_index.json`.
2. **Strumenti > Scheda > Gestore schede**: installa «esp32» di Espressif.
3. Scegli la scheda **XIAO_ESP32C3**, collega il cavo USB-C dalla fessura nel fianco sinistro del case e premi
   Carica. **Accendi prima il trainer** con l'interruttore, poi collega il cavo. (Se non si collega: tieni premuto il tastino BOOT dello XIAO mentre inserisci il cavo.)
4. Facoltativo: in cima al file scrivi nome e password del Wi-Fi di casa (`RETE_CASA`, `PASSWORD_CASA`).
   Senza, l'ESP32 crea una rete sua.

Il programma si compila sia con il core esp32 2.0.17 sia con il 3.3.13; se una versione più nuova dà errori,
nel Gestore schede scegli una di queste.

### Come scrive (e perché è sicuro)

- Prende il bus solo dopo che lo Z80 ha risposto con /BUSACK; se non risponde entro 0,2 s rinuncia senza
  toccare niente (succede se tieni premuto RESET).
- Confronta ogni pagina da 64 byte con quella già presente e riscrive solo quelle diverse.
- Carica la pagina con gli interrupt spenti (circa 2 ms), così il Wi-Fi non può rallentarla: la AT28C256
  vuole meno di 150 µs tra un byte e l'altro.
- Aspetta la fine della scrittura (data polling, al massimo 20 ms), rilegge la pagina e, se non è giusta,
  riprova fino a 3 volte. Alla seconda prova toglie anche la protezione software (SDP), nel caso fosse attiva.
- Alla fine rilegge tutto il file. Poi tiene premuto RESET, rilascia il bus e fa ripartire lo Z80.
- Se durante la scrittura premi RESET, si ferma e te lo dice, anche a metà pagina.
- Se il trainer è spento e l'ESP32 è acceso solo dal suo cavo, te lo dice subito invece di dare la colpa alla EEPROM.
- Se l'ESP32 si riavvia mentre tiene fermo lo Z80, alla ripartenza gli dà un RESET. Se stavi scrivendo la EEPROM, scrivila di nuovo.
- Alla fine scrive quanto tempo è passato tra un byte e l'altro («un byte ogni … us, limite 150»): se supera i 100 µs scrivimelo.
- **Non scrivere la EEPROM mentre la batteria si ricarica** finché non hai misurato che con il cavo USB inserito i 5 V restano sopra 4,5 V.

### Prova al computer

In `firmware/prova_simulata/` c'è una prova che fa girare il firmware su PC con MCP23S17, AT28C256 e Z80
simulati (scrittura di 4 KB e 32 KB, file di lunghezza dispari, EEPROM con SDP attiva, filo WP tagliato,
RESET premuto anche a metà pagina, trainer spento, ESP32 che si riavvia con il bus in mano), poi la rete di casa che va e viene, la password e gli indirizzi ammessi. Da terminale, in quella cartella: `sh prova.sh` (serve g++).

## Come si usa

- **Senza Wi-Fi di casa**: collegati alla rete **Z80-Trainer** (password di fabbrica `z80trainer`) e apri
  `http://192.168.4.1`. La prima volta, in fondo alla pagina, scegli una password tua: vale dalla prossima
  accensione.
- **Con il Wi-Fi di casa**: apri `http://z80.local` (o l'indirizzo che il router ha dato all'ESP32). Se la rete
  di casa cade per più di 20 secondi l'ESP32 crea la rete Z80-Trainer; poi, se nessuno la usa, ogni 2 minuti
  cerca di nuovo quella di casa e ci rientra da solo.

Dalla pagina puoi caricare un `.bin` (al massimo 32 KB) e scriverlo, oppure scaricare il contenuto attuale
della EEPROM. Dall'emulatore: scrivi l'indirizzo nella casella accanto a «Invia alla scheda» e premi il
pulsante; si apre la pagina dell'ESP32 con il file già pronto e lì premi «Scrivi nella EEPROM».

Perché si apre una finestra: l'emulatore sta su https e il browser non lascia una pagina https parlare
direttamente con un indirizzo http di casa. La pagina dell'ESP32 riceve il file dall'emulatore e lo scrive.

### Protezioni

- **Password dimenticata:** collega il cavo USB-C allo XIAO, apri il monitor seriale di Arduino (115200 baud, fine
  riga «A capo»), scrivi `password` e premi Invio. Torna quella di fabbrica.
- **Altri siti:** un sito aperto nel browser non può scrivere la EEPROM, leggerla, spegnere il trainer o cambiare la
  password. L'ESP32 accetta questi comandi solo dalla sua pagina, e la scrittura parte solo se premi tu il pulsante.
- **Collegamento con l'emulatore:** l'emulatore pubblicato e quello aperto dal tuo computer (`localhost`) si collegano
  subito. Per ogni altro indirizzo la finestrella chiede prima il permesso.
- Chi è collegato alla stessa rete Wi-Fi può comunque aprire la pagina: per questo conviene cambiare la password.

## Collegamento con l'emulatore

La stessa schedina può far andare insieme la scheda vera e l'emulatore: tasti nei due sensi, esempi fermi a ogni
passo finché la spiegazione è finita, confronto di registri e RAM. Istruzioni, limiti e dettagli sono in
[COLLEGAMENTO.md](COLLEGAMENTO.md).

## Spegnere e riaccendere

- **Interruttore**: stacca tutto subito, è il modo normale.
- **«Spegni il trainer»** nella pagina: il chip della batteria si spegne in circa 3 secondi. Per riaccendere premi per mezzo
  secondo il pulsante **ACCENDI** davanti.
- Se in quel momento lo XIAO è collegato al computer con il suo cavo, resta acceso solo lui e si mette a dormire, così non riaccende il
  trainer. Per svegliarlo stacca e riattacca il suo cavo, oppure premi il suo tastino RESET.

## Note

- Lo XIAO consuma circa 80-100 mA in Wi-Fi. Il Wi-Fi resta acceso 10 minuti dall'accensione (o dall'ultimo
  uso della pagina; resta acceso finché l'emulatore è collegato), poi si spegne per far durare di più la batteria: per riaverlo spegni e riaccendi il
  trainer.
- Piedini dello XIAO: D8 SCK, D10 MOSI, D1 MISO, D3 /CS di U2, **D4 /CS di U3**, D2 batteria, D5 tasto KEY.
- Mentre la EEPROM viene scritta lo Z80 è fermo: dopo la scrittura riparte da solo.
- Verifiche: ERC 0 errori, DRC 0 errori e 0 collegamenti mancanti. Mai provata su hardware vero.

## File

| File | Cosa contiene |
| --- | --- |
| `programmatore.kicad_pro`, `.kicad_sch`, `.kicad_pcb` | progetto KiCad 9 della schedina |
| `lib/` | simbolo e impronta dello XIAO ESP32-C3 |
| `gerber_JLCPCB_programmatore.zip` | Gerber e forature per JLCPCB |
| `schema_programmatore.pdf` | schema in PDF (con i fili, diviso in blocchi) |
| `jlcpcb_pcba/` | BOM, CPL e [guida passo passo](jlcpcb_pcba/GUIDA_ORDINE_SCHEDINA.md) per far montare a JLCPCB le parti SMD (rigenera i due file con `genera_bom_cpl.py`) |
| `firmware/` | programma Arduino per l'ESP32 (`ponte.h` è il collegamento con l'emulatore, `rete.h` il Wi-Fi e le protezioni) e le prove al computer |
| `COLLEGAMENTO.md` | come collegare la scheda vera all'emulatore |
