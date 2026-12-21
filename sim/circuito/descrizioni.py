# Descrizioni dei componenti per la scheda «Circuito scheda» dell'emulatore.
# Ogni voce: riferimento -> (nome breve, spiegazione). I paragrafi sono separati da una riga vuota.

TASTI = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'A', 'B', 'C', 'D', 'E', 'F', 'ADDR', 'DATA', 'NEXT', 'RUN']
FUNZIONE_TASTO = {
    'ADDR': "Con ADDR dici al monitor che le cifre che scrivi dopo sono un indirizzo: compaiono sui quattro display di sinistra.",
    'DATA': "Con DATA passi a scrivere il dato: le cifre che premi dopo vanno nei due display di destra e finiscono nella cella di memoria mostrata.",
    'NEXT': "NEXT conferma il dato e passa alla cella successiva (indirizzo + 1): è il tasto che usi di più quando scrivi un programma byte per byte.",
    'RUN': "RUN fa eseguire il programma: una pressione breve esegue una sola istruzione (passo passo, per vedere cosa succede), tenuto premuto per un secondo lo fa partire a piena velocità.",
}

def principale():
    d = {}
    d['U1'] = ("CPU Zilog Z80 (Z84C00, 40 piedini)",
        "È il cervello della scheda: legge le istruzioni dalla memoria una dopo l'altra e le esegue. Ha 16 fili di indirizzo (A0-A15), "
        "con cui sceglie una delle 65.536 celle di memoria, e 8 fili di dati (D0-D7), su cui viaggia il byte letto o scritto.\n\n"
        "Per dire agli altri chip cosa sta facendo usa i segnali di controllo: /MREQ (sto usando la memoria), /IORQ (sto parlando con una "
        "porta di ingresso/uscita), /RD (leggo), /WR (scrivo). La barra davanti al nome vuol dire «attivo basso»: il segnale conta quando è a 0 V.\n\n"
        "Il ritmo glielo dà il clock a 4 MHz (piedino 6): ogni istruzione dura da 4 a una ventina di questi colpi. /RESET la fa ripartire da "
        "0000h, /HALT si accende quando esegue l'istruzione HALT. Nella rev. B i piedini /BUSREQ e /BUSACK servono al programmatore: quando lui "
        "chiede il bus, lo Z80 si ferma e «stacca» i suoi fili, così l'ESP32 può scrivere la EEPROM.")
    d['U2'] = ("EEPROM AT28C256 (32 KB, la memoria del firmware)",
        "Contiene il monitor, il programma che fa funzionare la scheda appena la accendi: legge la tastiera, scrive sui display, esegue i tuoi "
        "programmi. È una memoria che non si cancella togliendo la corrente, come una chiavetta USB.\n\n"
        "Occupa gli indirizzi da 0000h a 7FFFh: lo Z80 all'accensione parte proprio da 0000h, cioè da qui. Si attiva con /ROMCS (che arriva dal "
        "decodificatore U5) e mette il dato sul bus quando /RD è basso.\n\n"
        "Nella rev. B il piedino /WE (scrittura) non è più fisso a 5 V: arriva al connettore PROG, così la schedina con l'ESP32 può riscriverla "
        "senza toglierla dallo zoccolo. Senza schedina, la resistenza R18 tiene /WE alto e la memoria resta protetta.")
    d['U3'] = ("RAM statica AS6C62256 (32 KB)",
        "È la memoria di lavoro: qui scrivi i tuoi programmi con la tastiera e qui lo Z80 tiene i dati mentre lavora. Si legge e si scrive "
        "velocissima, ma si svuota quando togli la corrente.\n\n"
        "Occupa gli indirizzi da 8000h a FFFFh. Il decodificatore U5 la sceglie quando A15 è a 1. I programmi vanno da 8000h in su; l'ultima "
        "parte (FE00h-FFFFh) la usa il monitor per le sue variabili e per lo stack.")
    d['U4'] = ("74HCT14: sei porte NOT con trigger di Schmitt",
        "Ogni porta inverte il segnale (0 diventa 1 e viceversa), ma con il «trigger di Schmitt»: cambia uscita solo quando l'ingresso supera "
        "una soglia alta o scende sotto una soglia bassa. Così un segnale lento o sporco diventa un gradino netto.\n\n"
        "Sulla scheda ne usiamo quattro: una squadra il segnale del quarzo prima che diventi il clock dello Z80; due, una dopo l'altra, "
        "trasformano la carica lenta di C10 nel /RESET pulito; una accende il LED HALT quando lo Z80 è fermo. Le due porte avanzate hanno "
        "gli ingressi a massa, così non oscillano per conto loro.")
    d['U5'] = ("74HCT139: doppio decodificatore 2 su 4",
        "Decide chi deve rispondere allo Z80. Ha due metà indipendenti.\n\n"
        "La prima metà guarda /MREQ e il filo A15: se lo Z80 chiede la memoria e A15 è 0 attiva la EEPROM (/ROMCS), se A15 è 1 attiva la RAM "
        "(/RAMCS). Così la EEPROM sta nella metà bassa degli indirizzi e la RAM in quella alta.\n\n"
        "La seconda metà guarda /IORQ, /RD e /WR: se lo Z80 scrive su una porta genera /IOWR (che fa memorizzare il dato a U6), se legge genera "
        "/IORD (che accende U7 e fa arrivare i tasti sul bus).")
    d['U6'] = ("74HCT273: porta di uscita a 8 bit",
        "È un registro di 8 «memorie» da un bit: quando lo Z80 esegue un OUT, il dato sul bus viene copiato qui (sul fronte di /IOWR) e "
        "resta fermo sulle uscite finché non ne arriva un altro.\n\n"
        "Cinque uscite (Q0-Q4) scelgono quale riga della tastiera leggere, mettendola a 0 V attraverso i diodi D1-D5. Le altre tre (DIN, CLK, "
        "LOAD) parlano con il MAX7219: il monitor le muove una alla volta per mandargli i comandi bit per bit. Il /RESET lo azzera all'accensione.")
    d['U7'] = ("74HCT244: buffer di ingresso a tre stati",
        "Fa da «porta» tra la tastiera e il bus dei dati. Normalmente le sue uscite sono scollegate (terzo stato), così non disturbano. "
        "Quando lo Z80 esegue un IN, il segnale /IORD le accende e i quattro fili delle colonne della tastiera finiscono su D0-D3.\n\n"
        "Se in quel momento la riga scelta da U6 ha un tasto premuto, la colonna di quel tasto è a 0: il monitor capisce così quale tasto hai premuto.")
    d['U8'] = ("MAX7219: driver dei display",
        "Accende i sei display a sette segmenti al posto dello Z80. Li accende uno alla volta, velocissimo (centinaia di volte al secondo): "
        "l'occhio non se ne accorge e li vede tutti accesi.\n\n"
        "Riceve i comandi in serie su tre fili (DIN, CLK, LOAD) che arrivano dalla porta di uscita U6: per ogni cifra il monitor gli manda "
        "16 bit, cioè quale display e quali segmenti. La resistenza R11 sul piedino ISET fissa la corrente dei LED, cioè la luminosità massima.")
    d['U9'] = ("74HCU04: inverter non bufferizzato per il quarzo",
        "Insieme al quarzo Y1, ai condensatori C13 e C14 e alle resistenze R16 e R17 forma l'oscillatore «Pierce» che produce i 4 MHz.\n\n"
        "Serve proprio la versione «U» (unbuffered): ha un guadagno più dolce, che fa partire e oscillare il quarzo in modo stabile. Con un "
        "74HC04 normale l'oscillatore può non partire o oscillare male. Delle sei porte se ne usa una sola; le altre hanno gli ingressi a massa.")
    for i in range(1, 7):
        ruolo = ("indirizzo" if i <= 4 else "dato")
        cifra = ["la cifra più a sinistra dell'indirizzo (le migliaia in esadecimale)", "la seconda cifra dell'indirizzo",
                 "la terza cifra dell'indirizzo", "l'ultima cifra dell'indirizzo", "la cifra alta del dato", "la cifra bassa del dato"][i - 1]
        d['DS%d' % i] = ("Display a 7 segmenti DS%d (%s)" % (i, ruolo),
            "Display LED rosso da 0,39 pollici a catodo comune: sette segmenti (a-g) più il punto. Mostra %s.\n\n"
            "Tutti i display hanno i segmenti collegati insieme (fili SEG_A ... SEG_DP); il MAX7219 sceglie quale accendere collegando a massa il "
            "suo catodo comune (filo DIG%d). Sulla scheda stanno su due strip femmina alte 8,5 mm, così la loro faccia è a raso con il coperchio del case." % (cifra, i - 1))
    d['J1'] = ("Presa USB-C (solo alimentazione)",
        "Da qui entrano i 5 V che alimentano tutta la scheda: va bene il caricatore del telefono o la porta USB del computer. I fili dei dati "
        "USB non sono collegati: la scheda non parla con il computer da questa presa.\n\n"
        "Le resistenze R12 e R13 sui piedini CC1 e CC2 dicono al caricatore «sono un dispositivo, dammi 5 V»: senza, molti caricatori USB-C "
        "non darebbero corrente.")
    d['J2'] = ("Connettore DEBUG (8 piedini)",
        "Porta all'esterno i segnali più interessanti per guardarli con un oscilloscopio o un analizzatore logico: GND, CLK, /MREQ, /IORQ, /RD, "
        "/WR, /HALT e /RESET. Con un analizzatore logico economico puoi vedere davvero i cicli di bus che l'emulatore disegna nella modalità didattica.")
    d['J3'] = ("Connettore PROG 2 x 20 (rev. B, sotto la scheda)",
        "È saldato dal lato delle saldature, rivolto verso il basso: qui si innesta la schedina programmatore con l'ESP32. Porta tutti gli "
        "indirizzi A0-A15, i dati D0-D7, i segnali /MREQ /RD /WR /IORQ, /BUSREQ e /BUSACK, il /WE della EEPROM, il nodo del RESET e i 5 V.\n\n"
        "Senza schedina non fa niente: la scheda funziona esattamente come la rev. A.")
    pullup = {'R1': ('/INT', "l'interrupt mascherabile"), 'R2': ('/NMI', "l'interrupt non mascherabile"),
              'R3': ('/WAIT', "la richiesta di attesa"), 'R4': ('/BUSREQ', "la richiesta del bus")}
    for r, (seg, cosa) in pullup.items():
        testo = ("Tiene il segnale %s dello Z80 a 5 V (cioè «non attivo»), perché %s non è usato da nessun chip della scheda. Un ingresso "
                 "lasciato scollegato potrebbe captare disturbi e far fare cose strane alla CPU." % (seg, cosa))
        if r == 'R4':
            testo += ("\n\nNella rev. B /BUSREQ arriva anche al connettore PROG: quando la schedina programmatore lo porta a 0 V, lo Z80 si ferma "
                      "e lascia il bus. R4 lo riporta a 5 V quando la schedina lo lascia andare.")
        d[r] = ("Resistenza 10 kΩ di pull-up su %s" % seg, testo)
    for k, r in enumerate(['R5', 'R6', 'R7', 'R8']):
        d[r] = ("Resistenza 10 kΩ di pull-up sulla colonna %d della tastiera" % k,
            "Tiene a 5 V il filo della colonna %d (COL%d) quando nessun tasto di quella colonna è premuto. Quando premi un tasto della riga "
            "scelta da U6, il tasto collega la colonna alla riga, che è a 0 V: la colonna scende a 0 e U7 lo riporta allo Z80." % (k, k))
    d['R9'] = ("Resistenza 33 Ω sul clock",
        "Sta tra l'uscita della porta U4A e il piedino CLK dello Z80. Smorza i fronti troppo ripidi del clock e le riflessioni sulla pista, "
        "che altrimenti farebbero «suonare» il segnale con piccole oscillazioni.")
    d['R10'] = ("Resistenza 100 kΩ del RESET",
        "Insieme a C10 (1 µF) forma il circuito di reset all'accensione: quando dai corrente C10 si carica lentamente attraverso R10, in circa "
        "un decimo di secondo. Finché la tensione è bassa lo Z80 resta in reset, così parte solo quando l'alimentazione è stabile.")
    d['R11'] = ("Resistenza 62 kΩ della luminosità (ISET)",
        "Collegata al piedino ISET del MAX7219, fissa la corrente massima di ogni segmento dei display (circa 10 mA). Una resistenza più "
        "piccola darebbe display più luminosi ma più consumo; la luminosità fine la regola poi il monitor via software.")
    d['R12'] = ("Resistenza 5,1 kΩ su CC1 della USB-C",
        "Collega a massa il piedino CC1 della presa USB-C. È il segnale standard con cui un dispositivo dice al caricatore «ho bisogno dei "
        "5 V»: senza questa resistenza, i caricatori USB-C non accendono l'uscita.")
    d['R13'] = ("Resistenza 5,1 kΩ su CC2 della USB-C",
        "Uguale a R12 ma sul piedino CC2: serve perché la spina USB-C si può infilare in tutti e due i versi, e a seconda del verso il "
        "caricatore guarda CC1 o CC2.")
    d['R14'] = ("Resistenza 1 kΩ del LED PWR", "Limita la corrente del LED verde PWR a pochi milliampere: senza, il LED si brucerebbe.")
    d['R15'] = ("Resistenza 1 kΩ del LED HALT", "Limita la corrente del LED rosso HALT, che si accende quando lo Z80 esegue l'istruzione HALT ed è fermo.")
    d['R16'] = ("Resistenza 1 MΩ dell'oscillatore",
        "Collega l'uscita dell'inverter U9 al suo ingresso: lo polarizza a metà tensione, nella zona in cui amplifica. È quello che permette "
        "all'oscillatore con il quarzo di partire da solo all'accensione.")
    d['R17'] = ("Resistenza 1 kΩ dell'oscillatore",
        "Sta tra l'uscita dell'inverter U9 e il quarzo: limita la potenza che arriva al quarzo (che è delicato) e insieme a C14 aiuta a "
        "fare oscillare il circuito proprio alla frequenza del quarzo.")
    d['R18'] = ("Resistenza 10 kΩ di pull-up su /WE della EEPROM (rev. B)",
        "Tiene alto il piedino di scrittura /WE della EEPROM: così la memoria non può essere scritta per sbaglio. Nella rev. A /WE era "
        "collegato fisso ai 5 V; ora arriva anche al connettore PROG, e la schedina programmatore lo abbassa solo quando deve scrivere.")
    for i, u in enumerate(['U1', 'U2', 'U3', 'U4', 'U5', 'U6', 'U7', 'U8', 'U9']):
        c = 'C%d' % (i + 1)
        d[c] = ("Condensatore 100 nF di disaccoppiamento di %s" % u,
            "Sta vicinissimo al piedino di alimentazione di %s. Quando il chip commuta assorbe impulsi di corrente brevissimi: il condensatore "
            "glieli fornisce subito, prima che la tensione sulla pista di alimentazione abbia il tempo di abbassarsi. Senza, i disturbi "
            "passerebbero da un chip all'altro e la scheda potrebbe bloccarsi a caso." % u)
    d['C10'] = ("Condensatore 1 µF del RESET",
        "Si carica attraverso R10 quando accendi la scheda e tiene lo Z80 in reset per circa un decimo di secondo. Il tasto RESET (SW21) "
        "lo scarica di colpo, e quando lo lasci la carica ricomincia: per questo il reset dura sempre lo stesso tempo, anche se premi velocissimo.")
    d['C11'] = ("Condensatore elettrolitico 10 µF",
        "È la riserva di energia della scheda, subito dopo il fusibile: copre i picchi di corrente quando i display si accendono e filtra i "
        "disturbi che arrivano dal cavo USB. Ha una polarità: la gamba + va verso i 5 V.")
    d['C12'] = ("Condensatore 1 µF di filtro", "Aiuta C11 a tenere pulita l'alimentazione da 5 V, soprattutto contro i disturbi veloci che un elettrolitico filtra male.")
    d['C13'] = ("Condensatore 22 pF del quarzo",
        "Uno dei due condensatori di carico del quarzo, dal lato dell'ingresso dell'inverter. Insieme a C14 fa sì che il quarzo oscilli "
        "esattamente alla sua frequenza, 4 MHz. Deve essere un ceramico NP0, stabile con la temperatura.")
    d['C14'] = ("Condensatore 22 pF del quarzo",
        "Il secondo condensatore di carico del quarzo, dal lato dell'uscita. Con C13 forma, insieme al quarzo, il «circuito risonante» dell'oscillatore Pierce.")
    for i in range(1, 6):
        d['D%d' % i] = ("Diodo 1N5819 della riga %d della tastiera" % (i - 1),
            "Collega l'uscita Q%d di U6 alla riga %d della tastiera. U6 mette a 0 V una riga alla volta: il diodo lascia passare quello 0 verso "
            "i tasti, ma blocca la corrente nell'altro verso. Così, se premi due tasti insieme su righe diverse, le uscite di U6 non si "
            "scontrano (una a 5 V e una a 0 V) e nessun chip si rovina." % (i - 1, i - 1))
    d['D6'] = ("Diodo 1N4148 del RESET",
        "Quando spegni la scheda, scarica in fretta C10 verso i 5 V che stanno sparendo. Così, se la riaccendi subito, il condensatore è già "
        "scarico e il reset all'accensione funziona di nuovo.")
    d['L1'] = ("LED verde PWR", "Si accende quando la scheda è alimentata. La corrente la limita R14.")
    d['L2'] = ("LED rosso HALT",
        "Si accende quando lo Z80 esegue l'istruzione HALT e si ferma ad aspettare un interrupt o un reset. Lo pilota una porta di U4, perché il "
        "piedino /HALT dello Z80 da solo non avrebbe abbastanza corrente per accendere un LED.")
    d['F1'] = ("Fusibile ripristinabile 500 mA (PTC)",
        "Protegge la scheda e la porta USB: se per un errore (un corto, un integrato montato al contrario) la corrente supera circa 1 A, il "
        "fusibile si scalda e diventa una resistenza alta, staccando quasi del tutto l'alimentazione. Quando si raffredda torna normale, "
        "non va sostituito.")
    d['Y1'] = ("Quarzo 4 MHz", "Un piccolo cristallo che vibra a una frequenza precisissima, 4 milioni di volte al secondo. Con U9 forma l'oscillatore che dà il ritmo a tutta la scheda.")
    for i, t in enumerate(TASTI):
        sw = 'SW%d' % (i + 1)
        riga, col = i // 4, i % 4
        if t in FUNZIONE_TASTO:
            testo = FUNZIONE_TASTO[t]
        else:
            testo = ("Tasto della cifra esadecimale %s. Lo usi per scrivere indirizzi e dati: ogni pressione fa scorrere le cifre a sinistra e "
                     "mette %s in fondo." % (t, t))
        testo += ("\n\nElettricamente collega la riga %d (ROW%d) con la colonna %d (COL%d). Il monitor mette a 0 V una riga alla volta tramite "
                  "U6 e poi legge le colonne con U7: se trova la colonna %d a 0 mentre è attiva la riga %d, sa che è premuto proprio questo tasto." % (riga, riga, col, col, col, riga))
        d[sw] = ("Tasto %s" % t, testo)
    d['SW21'] = ("Tasto RESET",
        "Scarica il condensatore C10: lo Z80 va in reset e, quando lo lasci, riparte da 0000h, cioè dall'inizio del monitor. I programmi in RAM "
        "non si cancellano. Nella rev. B lo stesso nodo (RST_RC) lo può abbassare anche la schedina programmatore, dopo aver scritto la EEPROM.")
    for i in range(1, 5):
        d['H%d' % i] = ("Foro di fissaggio M2,5", "Foro per il distanziale che fissa la scheda al case. Non è collegato a niente.")
    return d


def programmatore():
    d = {}
    d['U1'] = ("Seeed XIAO ESP32-C3 (Wi-Fi)",
        "Un microcontrollore piccolissimo con il Wi-Fi: crea la rete «Z80-Trainer» (o si collega a quella di casa) e mostra una pagina web "
        "dove mandi il file .bin, anche direttamente dall'emulatore con «Invia alla scheda».\n\n"
        "Lavora a 3,3 V: i 5 V della scheda entrano nel suo piedino 5V passando per D1, e il suo regolatore interno li abbassa. Comanda "
        "i due MCP23S17 con il bus SPI (quattro fili: SCK, MOSI, MISO e i due /CS), che passano per U4 per diventare segnali a 5 V.")
    d['U2'] = ("MCP23S17: espansore per gli indirizzi",
        "Un chip con 16 piedini di ingresso/uscita comandati via SPI. Qui i 16 piedini sono collegati ai fili A0-A15 del bus: quando "
        "il programmatore ha preso il bus, li usa per scegliere la cella della EEPROM da leggere o scrivere. Quando non lavora li lascia "
        "come ingressi, cioè scollegati, e lo Z80 usa il bus normalmente.")
    d['U3'] = ("MCP23S17: espansore per dati e controlli",
        "Gli 8 piedini della porta A vanno su D0-D7 (il dato da scrivere, o quello letto). Quelli della porta B comandano i segnali del "
        "bus: /MREQ, /RD, /WR, /IORQ, il /WE della EEPROM, /BUSREQ per chiedere il bus allo Z80, il RESET per farlo ripartire e, come "
        "ingresso, /BUSACK, con cui lo Z80 risponde «il bus è tuo».")
    d['U4'] = ("74HCT125: traduttore da 3,3 V a 5 V",
        "L'ESP32 dà segnali a 3,3 V, gli MCP23S17 sono alimentati a 5 V e vogliono ingressi più alti. Le quattro porte del 74HCT125 "
        "(versione HCT, che riconosce già 2 V come «1») ricevono SCK, MOSI e i due /CS dall'ESP32 e li rimandano a 5 V.")
    d['J1'] = ("Strip femmina 2 x 20 a basso profilo",
        "Si innesta nel connettore PROG (J3) della scheda principale e porta qui tutti i fili del bus dello Z80, il nodo del RESET e i 5 V. "
        "È una Samtec CES alta solo 4,6 mm, così la schedina sta vicina alla principale e il case resta basso.")
    d['D1'] = ("Diodo 1N5819 di alimentazione dello XIAO",
        "Porta i 5 V della scheda al piedino 5V dello XIAO, come chiede Seeed quando lo si alimenta da fuori. Blocca anche la corrente "
        "nell'altro verso: quando colleghi la USB dello XIAO per caricare il firmware, il computer non alimenta tutta la scheda principale.")
    d['R1'] = ("Resistenza 10 kΩ sul /CS di U2", "Tiene alto (non selezionato) il /CS dell'espansore degli indirizzi mentre l'ESP32 si avvia e i suoi piedini non sono ancora configurati.")
    d['R2'] = ("Resistenza 10 kΩ sul /CS di U3", "Come R1, per l'espansore dei dati e dei controlli: all'accensione nessuno dei due MCP23S17 riceve comandi per sbaglio.")
    d['R3'] = ("Resistenza 1 kΩ del partitore MISO",
        "Con R4 forma un partitore: il segnale MISO che esce dagli MCP23S17 a 5 V arriva all'ESP32 a circa 3,3 V, che è il massimo che i "
        "suoi piedini sopportano.")
    d['R4'] = ("Resistenza 2 kΩ del partitore MISO", "La parte bassa del partitore con R3: 5 V × 2k / (1k + 2k) = 3,3 V.")
    d['R5'] = ("Resistenza 330 Ω del RESET",
        "Collega l'uscita RESET di U3 al nodo del tasto RESET della scheda principale. Quando l'ESP32 ha finito di scrivere abbassa "
        "quel nodo per 50 ms, come se premessi il tasto, e lo Z80 riparte con il firmware nuovo. La resistenza limita la corrente che "
        "scarica C10 della scheda principale.")
    d['RN1'] = ("Rete di 4 resistenze 10 kΩ",
        "Quattro resistenze in un solo pezzo, con un capo in comune sui 5 V. Tengono alti /MREQ, /RD, /WR e /IORQ nel breve momento in cui "
        "lo Z80 ha lasciato il bus e il programmatore non li comanda ancora: così nessun chip si attiva per sbaglio (per esempio il "
        "74HCT244 della tastiera).")
    d['JP1'] = ("Ponticello WP (a filo)",
        "Collega l'uscita WE di U3 al /WE della EEPROM. Con il filo saldato il programmatore può scrivere; tagliando il filo la EEPROM "
        "resta protetta e il programmatore può solo leggerla. È un filo e non un pettine perché sotto la schedina ci sono solo 6 mm.")
    d['C1'] = ("Condensatore 100 nF", "Disaccoppiamento vicino a U2: dà al chip gli impulsi di corrente quando commuta, senza disturbare l'alimentazione.")
    d['C2'] = ("Condensatore 100 nF", "Disaccoppiamento vicino a U3.")
    d['C3'] = ("Condensatore 100 nF", "Disaccoppiamento vicino a U4, il traduttore di livelli.")
    d['C4'] = ("Condensatore elettrolitico 10 µF (basso, 5 mm)", "Piccola riserva sui 5 V che arrivano dal connettore, per tutta la schedina. È un modello alto solo 5 mm perché sotto la schedina lo spazio è poco.")
    d['C5'] = ("Condensatore elettrolitico 47 µF (basso, 5 mm)",
        "Sta dopo il diodo D1, proprio sull'alimentazione dello XIAO. Quando il Wi-Fi trasmette l'ESP32 chiede picchi di circa 350 mA: "
        "C5 li fornisce subito, così la tensione dello XIAO non crolla e l'ESP32 non si riavvia.")
    d['H1'] = ("Foro di fissaggio M2,5", "Con una vite la schedina si fissa a una colonnina del fondo del case.")
    d['H2'] = ("Foro di fissaggio M2,5", "Secondo foro di fissaggio al fondo del case.")
    return d
