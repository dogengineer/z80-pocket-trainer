# Descrizioni dei componenti per la scheda «Circuito scheda» dell'emulatore.
# Ogni voce: riferimento -> (nome breve, spiegazione).
# La spiegazione è scritta per chi non sa nulla di elettronica. È divisa in tre parti:
#   «In parole semplici» (un paragone con cose di tutti i giorni), «Cosa fa sulla scheda»,
#   «Per i curiosi» (i dettagli tecnici). I paragrafi sono separati da una riga vuota;
#   un paragrafo che comincia con «## » è un titoletto.

TASTI = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'A', 'B', 'C', 'D', 'E', 'F', 'ADDR', 'DATA', 'NEXT', 'RUN']
FUNZIONE_TASTO = {
    'ADDR': ("Premi ADDR quando vuoi dire alla scheda «adesso ti scrivo un indirizzo», cioè il numero della casella di memoria che vuoi "
             "guardare o cambiare. Le cifre che premi dopo compaiono sui quattro display di sinistra."
            " Tenuto premuto per un secondo apre invece i registri, i cassetti dentro lo Z80, senza eseguire niente."),
    'DATA': ("Premi DATA quando vuoi scrivere il contenuto di quella casella. Le cifre che premi dopo vanno nei due display di destra e "
             "vengono scritte subito nella memoria, nella casella mostrata a sinistra."),
    'NEXT': ("NEXT vuol dire «avanti»: conferma quello che hai scritto e passa alla casella successiva. È il tasto che usi di più quando "
             "scrivi un programma un numero alla volta."),
    'RUN': ("RUN fa partire il programma. Una pressione breve esegue una sola istruzione, così puoi vedere con calma cosa succede passo "
            "dopo passo; tenuto premuto per un secondo fa correre il programma a piena velocità."),
}


def voce(titolo, semplice, scheda, curiosi=None):
    """Mette insieme le tre parti della spiegazione."""
    t = "## In parole semplici\n\n" + semplice + "\n\n## Cosa fa sulla scheda\n\n" + scheda
    if curiosi:
        t += "\n\n## Per i curiosi\n\n" + curiosi
    return (titolo, t)


def _aggiungi(d, refs, scheda=None, curiosi=None):
    """Allunga la spiegazione di uno o più componenti: un paragrafo in «Cosa fa sulla scheda» e/o in «Per i curiosi»."""
    for r in refs:
        t, testo = d[r]
        if scheda:
            if "\n\n## Per i curiosi" in testo:
                testo = testo.replace("\n\n## Per i curiosi", "\n\n" + scheda + "\n\n## Per i curiosi", 1)
            else:
                testo += "\n\n" + scheda
        if curiosi:
            testo += ("\n\n" if "## Per i curiosi" in testo else "\n\n## Per i curiosi\n\n") + curiosi
        d[r] = (t, testo)


def principale():
    d = {}
    # ---------------------------------------------------------------- integrati
    d['U1'] = voce("CPU Zilog Z80 (il «cervello», 40 piedini)",
        "È il cervello della scheda, come il processore di un computer ma molto più semplice: lo stesso tipo di chip che c'era nei "
        "computer di casa degli anni '80. Da solo non sa fare niente: legge dalla memoria un'istruzione alla volta («somma questi due "
        "numeri», «salta più avanti», «scrivi questo numero sul display») e la esegue, milioni di volte al secondo.",
        "Tutti gli altri chip lavorano per lui. Per parlare con la memoria usa due gruppi di linee chiamati «bus»: 16 linee di indirizzo "
        "(A0-A15), con cui sceglie quale casella di memoria vuole (ce ne sono 65.536), e 8 linee di dati (D0-D7), su cui viaggia il "
        "numero letto o scritto.\n\n"
        "Altre linee servono ad avvisare gli altri chip di cosa sta facendo: /MREQ vuol dire «sto usando la memoria», /IORQ «sto parlando "
        "con la tastiera o i display», /RD «sto leggendo», /WR «sto scrivendo». La barra davanti al nome indica che il segnale «vale» "
        "quando la linea è a 0 volt, cioè spento.\n\n"
        "Il ritmo glielo dà il clock, un segnale che batte 4 milioni di volte al secondo (piedino 6). Il tasto RESET lo fa ripartire "
        "dall'inizio, e il LED HALT si accende quando si ferma ad aspettare.",
        "Ogni istruzione dura da 4 a una ventina di colpi di clock. Nella rev. B i piedini /BUSREQ e /BUSACK servono al programmatore "
        "ESP32: quando lui chiede il bus, lo Z80 finisce l'istruzione, si ferma e «stacca» le sue linee, così la schedina può scrivere la "
        "EEPROM senza litigare con la CPU. Allo stesso modo, quando colleghi l'emulatore, legge e scrive qualche cella di RAM tra "
        "un'istruzione e l'altra.")
    d['U2'] = voce("EEPROM AT28C256 (32 KB, la memoria del programma di base)",
        "È come una chiavetta USB piccolissima: conserva le informazioni anche quando togli la corrente. Dentro c'è il «monitor», il "
        "programma che fa funzionare la scheda appena la accendi.",
        "Il monitor legge la tastiera, scrive sui display, ti fa scrivere i tuoi programmi e li esegue. Senza questo chip la scheda "
        "si accenderebbe ma non farebbe niente.\n\n"
        "Lo Z80 la vede nella prima metà della memoria (indirizzi da 0000h a 7FFFh). Quando si accende parte proprio dall'indirizzo "
        "0000h, cioè dall'inizio di questo chip. Il chip risponde solo quando il decodificatore U5 lo sceglie (linea /ROMCS) e lo Z80 sta "
        "leggendo (linea /RD).",
        "Nella rev. B il piedino di scrittura /WE non è più fisso: arriva al connettore PROG, così la schedina con l'ESP32 può "
        "riscrivere il monitor senza togliere il chip dallo zoccolo. Quando la schedina non c'è, la resistenza R18 tiene /WE alto e la "
        "memoria è protetta: nessuno può scriverci per sbaglio.")
    d['U3'] = voce("RAM statica AS6C62256 (32 KB, la memoria di lavoro)",
        "È la «lavagna» della scheda: ci si scrive e si cancella velocissimo, ma quando togli la corrente si svuota tutta. È come la "
        "RAM di un computer.",
        "Qui finiscono i programmi che scrivi con la tastiera, e qui lo Z80 tiene i numeri su cui sta lavorando. Lo Z80 la vede nella "
        "seconda metà della memoria (indirizzi da 8000h a FFFFh): il decodificatore U5 la sceglie quando la linea di indirizzo A15 è a 1.\n\n"
        "I tuoi programmi cominciano a 8000h. L'ultimo pezzetto (da FE00h a FFFFh) lo usa il monitor per i suoi appunti: lì tiene i "
        "valori dei registri e lo «stack», una pila di promemoria per ricordarsi dove tornare.",
        "«Statica» vuol dire che non ha bisogno di essere rinfrescata di continuo come le RAM dei computer moderni: tiene il dato finché "
        "c'è corrente. È molto più veloce di quanto serva a uno Z80 a 4 MHz.")
    d['U4'] = voce("74HCT14: sei «invertitori» con trigger di Schmitt",
        "Ogni porta di questo chip fa il contrario di quello che riceve: se entra «acceso» esce «spento», e viceversa. In più "
        "«ripulisce» i segnali: un segnale lento o tremolante, come la tensione di un condensatore che si carica piano, in uscita "
        "diventa un gradino netto, come un interruttore che scatta.",
        "Dentro ci sono sei porte uguali; sulla scheda ne usiamo quattro:\n\n"
        "U4A squadra il segnale del quarzo, che esce un po' arrotondato, e lo trasforma nel clock preciso per lo Z80.\n\n"
        "U4B e U4C, una dopo l'altra, trasformano la carica lenta di C10 nel segnale /RESET pulito: così lo Z80 parte bene "
        "all'accensione e quando premi RESET.\n\n"
        "U4D accende il LED rosso HALT quando lo Z80 si ferma: il piedino dello Z80 da solo non avrebbe forza per accendere un LED.",
        "Il «trigger di Schmitt» ha due soglie diverse, una per salire e una per scendere: per questo non si confonde quando l'ingresso "
        "sta a metà strada. Le due porte che avanzano (U4E e U4F) hanno l'ingresso collegato a massa, perché un ingresso lasciato "
        "libero potrebbe oscillare da solo e consumare corrente.")
    d['U5'] = voce("74HCT139: il «vigile» che decide chi risponde",
        "Sul bus sono collegati tanti chip, ma deve parlare uno alla volta, come in una riunione. Questo chip fa da vigile: guarda cosa "
        "chiede lo Z80 e dà la parola al chip giusto.",
        "Dentro ha due metà indipendenti.\n\n"
        "La prima metà sceglie la memoria: se lo Z80 vuole la memoria e la linea A15 è a 0 attiva la EEPROM (linea /ROMCS), se A15 è a 1 "
        "attiva la RAM (linea /RAMCS). Così la EEPROM sta nella prima metà degli indirizzi e la RAM nella seconda.\n\n"
        "La seconda metà sceglie le «porte» verso il mondo esterno: se lo Z80 scrive (istruzione OUT) dà il via a U6, che comanda "
        "tastiera e display; se legge (istruzione IN) accende U7, che porta allo Z80 lo stato dei tasti.",
        "Il nome «2 su 4» vuol dire che con 2 linee di ingresso sceglie una tra 4 uscite. Alcune uscite non servono e sono lasciate libere "
        "(la croce blu nello schema).\n\n"
        "Il chip montato è un SN74HCT139N di Texas Instruments. Il CD74HCT139E ha gli stessi piedini e va bene lo stesso.")
    d['U6'] = voce("74HCT273: porta di uscita a 8 bit (comanda tastiera e display)",
        "È come una fila di 8 interruttori che lo Z80 può accendere e spegnere con un comando, e che restano nella posizione scelta "
        "finché non arriva il comando successivo.",
        "Quando il programma esegue un'istruzione OUT, il numero che lo Z80 mette sul bus viene «fotografato» qui e resta fermo sulle "
        "uscite.\n\n"
        "Cinque uscite (Q0-Q4) scelgono quale riga della tastiera controllare. Le altre tre parlano con il MAX7219 dei display: il monitor "
        "le accende e spegne una alla volta per mandargli i comandi, un bit dopo l'altro.\n\n"
        "Quando premi RESET tutte le uscite tornano a 0.",
        "Il dato viene memorizzato sul fronte di salita di /IOWR, cioè nell'istante in cui il segnale passa da 0 a 1. Dentro ci sono "
        "otto «flip-flop», le memorie elettroniche più piccole che esistano: un bit ciascuno.\n\n"
        "Il chip montato è un CD74HCT273E di Texas Instruments. Il SN74HCT273N ha gli stessi piedini e va bene lo stesso.")
    d['U7'] = voce("74HCT244: la «porta» che legge la tastiera",
        "È come un cancello tra la tastiera e il bus dei dati. Di solito è chiuso, così la tastiera non disturba gli altri chip. Si "
        "apre solo per un attimo, quando lo Z80 chiede di leggere i tasti.",
        "Quando il programma esegue un'istruzione IN, il vigile U5 apre questo cancello e le quattro linee delle colonne della tastiera "
        "arrivano allo Z80 sulle linee di dati D0-D3.\n\n"
        "Se nella riga scelta da U6 c'è un tasto premuto, la sua colonna è a 0: così il monitor capisce quale tasto hai premuto.",
        "Le uscite di questo chip hanno «tre stati»: 0, 1 oppure «scollegato». Il terzo stato è il trucco che permette a tanti chip di "
        "stare sulle stesse linee del bus senza fare cortocircuito. Gli ingressi che non servono sono collegati a massa, così sul bus "
        "arrivano sempre degli zeri al posto delle colonne mancanti.\n\n"
        "Il chip montato è un CD74HCT244E di Texas Instruments. Il SN74HCT244N ha gli stessi piedini e va bene lo stesso.")
    d['U8'] = voce("MAX7219: il chip che accende i display",
        "È un aiutante specializzato: lo Z80 gli dice cosa mostrare e lui si occupa di tenere accesi i sei display, così la CPU è libera "
        "di fare altro.",
        "Accende i display uno alla volta, velocissimo, centinaia di volte al secondo: l'occhio non se ne accorge e li vede tutti accesi "
        "insieme. Si chiama «multiplexing» ed è lo stesso trucco dei vecchi tabelloni luminosi.\n\n"
        "Riceve i comandi su tre linee (DIN, CLK e LOAD) che arrivano dalla porta di uscita U6. Per ogni cifra il monitor gli manda 16 "
        "bit: quale display e quali segmenti accendere.",
        "La resistenza R11 sul piedino ISET decide quanta corrente passa nei segmenti, cioè la luminosità massima. La luminosità fine "
        "la regola poi il monitor con un comando. Le uscite DIG_6 e DIG_7 non servono, perché i display sono sei e non otto.")
    d['U9'] = voce("74HCU04: l'«amplificatore» del quarzo",
        "Un quarzo da solo non vibra: ha bisogno di qualcuno che gli dia una spinta continua, come un'altalena. Questo chip è chi spinge.",
        "Insieme al quarzo Y1, ai condensatori C13 e C14 e alle resistenze R16 e R17 forma l'oscillatore che produce il battito a 4 "
        "milioni di colpi al secondo: è il «metronomo» di tutta la scheda. Delle sei porte del chip se ne usa solo una (U9A).",
        "Serve proprio la versione con la «U» (unbuffered, «senza stadio finale»): amplifica in modo più dolce e fa partire il quarzo in "
        "modo affidabile. Con un 74HC04 normale l'oscillatore potrebbe non partire o funzionare male. Gli ingressi delle porte "
        "inutilizzate sono a massa.")
    # ---------------------------------------------------------------- display
    for i in range(1, 7):
        ruolo = ("indirizzo" if i <= 4 else "dato")
        cifra = ["la prima cifra dell'indirizzo (quella più a sinistra)", "la seconda cifra dell'indirizzo",
                 "la terza cifra dell'indirizzo", "l'ultima cifra dell'indirizzo", "la prima cifra del dato", "la seconda cifra del dato"][i - 1]
        d['DS%d' % i] = voce("Display a 7 segmenti DS%d (%s)" % (i, ruolo),
            "È un numero luminoso fatto di sette lineette rosse (i «segmenti») più un puntino, come sulle sveglie digitali. "
            "Accendendo le lineette giuste si disegnano le cifre da 0 a 9 e le lettere da A a F.",
            "Mostra %s. I quattro display di sinistra mostrano l'indirizzo, cioè quale casella di memoria stai guardando; i due di "
            "destra il numero che c'è dentro.\n\n"
            "Tutti e sei i display hanno i segmenti collegati insieme (le linee SEG_A ... SEG_DP). Il MAX7219 sceglie quale display "
            "accendere attivando la sua linea comune (DIG%d)." % (cifra, i - 1),
            "È un display «a catodo comune»: tutti i LED dei segmenti hanno un piedino in comune che va verso massa. Sulla scheda i "
            "display stanno su due file di prese alte 8,5 mm, così la loro faccia arriva a filo del coperchio del case.")
    # ---------------------------------------------------------------- connettori
    d['J1'] = voce("Presa USB-C (predisposta, di solito non montata)",
        "È il posto per una presa USB-C, come quella del telefono. Sulla scheda c'è già tutto il necessario, ma la presa normalmente "
        "non si salda: la corrente arriva dalla batteria della schedina programmatore.",
        "Se la saldi, la scheda principale funziona anche da sola, senza la schedina: basta il caricatore del telefono o una porta USB "
        "del computer. Da qui entrerebbero i 5 volt per tutta la scheda. Le linee dei dati USB non sono collegate: la presa serve solo "
        "per l'alimentazione.\n\n"
        "Subito dopo la presa ci sono il fusibile F1, che protegge da guasti, e i condensatori C11 e C12, che tengono la tensione "
        "pulita e stabile. C11 e C12 restano montati comunque, perché servono anche con la batteria.",
        "Nell'elenco dei componenti è segnata «non montare» (DNP), e con lei anche il fusibile F1 e le resistenze R12 e R13 sui piedini "
        "CC1 e CC2: le impronte ci sono, quindi se un giorno vuoi usare la scheda da sola saldi tutti e quattro i pezzi. R12 e R13 "
        "dicono al caricatore «sono un dispositivo, dammi 5 V»: senza di loro molti caricatori USB-C non darebbero corrente. "
        "Attenzione: J1 e F1 non vanno mai montati se usi la schedina programmatore con il ponticello JP2 chiuso. I 5 volt della presa e "
        "quelli della batteria si troverebbero uniti sulla stessa pista e potrebbero rovinare il chip U5. È scritto anche sulla scheda, "
        "accanto a J1. Se vuoi usare J1, togli prima JP2.")
    d['J2'] = voce("Connettore DEBUG (9 piedini)",
        "È una fila di piedini dove puoi attaccare uno strumento di misura per «spiare» cosa succede dentro la scheda mentre lavora.",
        "Porta fuori i segnali più interessanti: massa, clock, /MREQ, /IORQ, /RD, /WR, /HALT, /RESET e /M1. Con un oscilloscopio o un "
        "analizzatore logico (ce ne sono di economici da pochi euro) puoi vedere davvero gli stessi cicli che l'emulatore disegna "
        "nella modalità didattica. L'ultimo piedino, /M1, segna l'inizio di ogni istruzione: è il riferimento giusto per far partire "
        "la registrazione dell'analizzatore.",
        "Non serve per far funzionare la scheda: se non ci colleghi niente, resta lì senza fare nulla.")
    d['J3'] = voce("Connettore PROG 2 x 20 (rev. B, sotto la scheda)",
        "È la «presa» dove si innesta, da sotto, la schedina programmatore con l'ESP32: permette di riscrivere il programma della "
        "scheda via Wi-Fi, senza togliere chip, e di collegare la scheda all'emulatore.",
        "È saldato dal lato delle saldature, rivolto verso il basso. Porta alla schedina tutte le linee del bus dello Z80 (indirizzi "
        "A0-A15 e dati D0-D7), i segnali di controllo (/MREQ, /RD, /WR, /IORQ), /BUSREQ e /BUSACK per chiedere il bus alla CPU, la linea "
        "di scrittura della EEPROM, il nodo del RESET e i 5 volt.\n\n"
        "Se la schedina non c'è, non fa niente: la scheda funziona esattamente come la rev. A.",
        "Molti piedini sono di massa e si alternano ai segnali: aiuta a tenere i segnali puliti su una connessione così lunga.")
    # ---------------------------------------------------------------- resistenze
    pullup = {'R1': ('/INT', "la richiesta di interruzione (un modo per «chiamare» la CPU)"),
              'R2': ('/NMI', "l'interruzione che non si può ignorare"),
              'R3': ('/WAIT', "la richiesta di aspettare (per memorie lente)"),
              'R4': ('/BUSREQ', "la richiesta del bus da parte di un altro dispositivo")}
    for r, (seg, cosa) in pullup.items():
        sch = ("Tiene la linea %s dello Z80 a 5 volt, cioè «a riposo». Questo ingresso serve per %s, ma nessun chip della scheda lo usa. "
               "Lasciato scollegato potrebbe captare disturbi come un'antenna e far fare cose strane alla CPU." % (seg, cosa))
        if r == 'R4':
            sch += ("\n\nNella rev. B /BUSREQ arriva anche al connettore PROG: quando la schedina programmatore lo porta a 0 volt, lo Z80 "
                    "si ferma e le lascia il bus. Quando la schedina ha finito, R4 lo riporta a 5 volt e lo Z80 riprende.")
        d[r] = voce("Resistenza 10 kΩ che tiene a riposo %s" % seg,
            "Una resistenza è un componente che «frena» la corrente. Questa, chiamata «pull-up» (tira su), tiene una linea a 5 volt "
            "quando nessuno lo comanda, come una molla che tiene chiusa una porta.",
            sch,
            "10 kΩ (diecimila ohm) è abbastanza da tenere la linea alta, ma abbastanza poco forte da lasciare che un altro chip la "
            "porti a 0 senza fatica. Le strisce colorate sul corpo indicano il valore.")
    for k, r in enumerate(['R5', 'R6', 'R7', 'R8']):
        d[r] = voce("Resistenza 10 kΩ della colonna %d della tastiera" % k,
            "È una resistenza «pull-up»: tiene una linea a 5 volt quando nessun tasto lo tocca, come una molla che riporta su un "
            "interruttore.",
            "Tiene a 5 volt la linea della colonna %d (COL%d). Il monitor mette a 0 volt una riga di tasti alla volta: se premi un tasto "
            "di quella riga e di questa colonna, il tasto collega le due linee e la colonna scende a 0. Il chip U7 porta questa "
            "informazione allo Z80, che così sa quale tasto hai premuto." % (k, k),
            "Senza questa resistenza la colonna, con nessun tasto premuto, sarebbe «per aria»: né 0 né 1, e il monitor leggerebbe "
            "tasti fantasma.")
    d['R9'] = voce("Resistenza 33 Ω sul clock",
        "È una resistenza piccolissima che fa da «ammortizzatore» per il segnale del clock.",
        "Sta tra l'uscita della porta U4A e il piedino del clock dello Z80. Il clock è un segnale che cambia velocissimo: senza questa "
        "resistenza, a ogni cambio il segnale «rimbalzerebbe» lungo la pista con piccole oscillazioni, che potrebbero confondere la CPU.",
        "Si chiama resistenza «serie» di terminazione: smorza i fronti troppo ripidi e le riflessioni sulla pista.")
    d['R10'] = voce("Resistenza 100 kΩ del RESET",
        "Insieme al condensatore C10 fa da «timer»: quando accendi la scheda conta circa un decimo di secondo prima di lasciare partire "
        "lo Z80.",
        "Quando dai corrente, C10 si riempie lentamente passando attraverso questa resistenza. Finché è quasi vuoto lo Z80 resta "
        "fermo in reset; quando si è riempito abbastanza, U4 dà il via e la CPU parte. Così parte solo quando l'alimentazione è "
        "stabile.",
        "Il tempo dipende da resistenza × capacità: 100.000 Ω × 0,000001 F = 0,1 secondi.")
    d['R11'] = voce("Resistenza 62 kΩ della luminosità dei display",
        "Decide quanto possono essere luminosi, al massimo, i display.",
        "È collegata al piedino ISET del MAX7219 e fissa la corrente che passa in ogni segmento, circa 10 milliampere. Una resistenza "
        "più piccola farebbe display più luminosi, ma consumerebbe di più e scalderebbe di più.",
        "La luminosità che vedi di solito la regola il monitor con un comando al MAX7219 (anche dalle «Impostazioni facili» del "
        "firmware): R11 fissa solo il massimo.")
    d['R12'] = voce("Resistenza 5,1 kΩ su CC1 della USB-C (non montata)",
        "È il «biglietto da visita» della scheda per il caricatore USB-C.",
        "Collega a massa il piedino CC1 della presa USB-C. Il caricatore la «sente» e capisce che dall'altra parte c'è un dispositivo "
        "che vuole i 5 volt: solo allora accende l'uscita.",
        "È il valore stabilito dallo standard USB-C per i dispositivi che ricevono corrente.")
    d['R13'] = voce("Resistenza 5,1 kΩ su CC2 della USB-C (non montata)",
        "È uguale a R12, ma sull'altro piedino della presa.",
        "Serve perché la spina USB-C si può infilare in tutti e due i versi: a seconda del verso, il caricatore controlla CC1 oppure CC2. "
        "Con una resistenza su ciascuno, funziona sempre.")
    d['R14'] = voce("Resistenza 1 kΩ del LED verde PWR",
        "Un LED da solo prenderebbe tutta la corrente che può e si brucerebbe in un attimo: questa resistenza lo frena.",
        "Lascia passare nel LED verde PWR solo pochi milliampere, abbastanza per vederlo acceso senza rovinarlo.")
    d['R15'] = voce("Resistenza 1 kΩ del LED rosso HALT",
        "Frena la corrente del LED rosso HALT, così non si brucia.",
        "Il LED si accende quando lo Z80 esegue l'istruzione HALT e resta fermo ad aspettare; a comandarlo è la porta U4D.")
    d['R16'] = voce("Resistenza 1 MΩ dell'oscillatore",
        "Dà la «prima spinta» all'oscillatore del quarzo, così parte da solo appena accendi.",
        "Collega l'uscita della porta U9A al suo ingresso. In questo modo la porta sta a metà strada tra 0 e 1, nella zona in cui "
        "amplifica: basta il minimo disturbo per far partire l'oscillazione, che il quarzo poi tiene alla frequenza giusta.",
        "1 MΩ vuol dire un milione di ohm: è molto alta, quindi «spinge» pochissimo e non disturba il quarzo.")
    d['R17'] = voce("Resistenza 1 kΩ dell'oscillatore",
        "Protegge il quarzo, che è delicato, dal ricevere troppa energia.",
        "Sta tra l'uscita della porta U9A e il quarzo: limita la potenza che arriva al cristallo e, insieme a C14, aiuta il circuito a "
        "oscillare proprio alla frequenza del quarzo.")
    d['R18'] = voce("Resistenza 10 kΩ che protegge la EEPROM (rev. B)",
        "È un «lucchetto» per la EEPROM: tiene chiusa la possibilità di scriverci, così il programma non si cancella per sbaglio.",
        "Tiene a 5 volt il piedino di scrittura /WE della EEPROM. Nella rev. A /WE era collegato fisso ai 5 volt; ora arriva anche al "
        "connettore PROG, e la schedina programmatore lo porta a 0 solo nel momento in cui deve scrivere.")
    # ---------------------------------------------------------------- condensatori
    for i, u in enumerate(['U1', 'U2', 'U3', 'U4', 'U5', 'U6', 'U7', 'U8', 'U9']):
        c = 'C%d' % (i + 1)
        d[c] = voce("Condensatore 100 nF vicino a %s" % u,
            "Un condensatore è come un piccolo serbatoio di corrente. Questo fa da «borraccia» per il chip %s: gli dà subito un sorso "
            "di energia quando ne ha bisogno, senza aspettare che arrivi da lontano." % u,
            "Ogni volta che un chip cambia stato chiede un impulso di corrente brevissimo. Il condensatore, messo vicinissimo al "
            "piedino di alimentazione di %s, glielo fornisce al volo. Senza, la tensione sulla pista calerebbe per un istante e il "
            "disturbo passerebbe agli altri chip: la scheda potrebbe bloccarsi a caso." % u,
            "Si chiama condensatore «di disaccoppiamento». 100 nF (nanofarad) è il valore classico per questo lavoro: ce n'è uno per "
            "ogni chip.")
    d['C10'] = voce("Condensatore 1 µF del RESET",
        "Insieme a R10 fa da «clessidra»: quando accendi la scheda, conta un decimo di secondo prima di lasciare partire lo Z80.",
        "Si riempie lentamente attraverso R10. Il tasto RESET (SW21) lo svuota di colpo; quando lo lasci, ricomincia a riempirsi. Per "
        "questo il reset dura sempre lo stesso tempo, anche se premi il tasto velocissimo.",
        "La tensione del condensatore sale lentamente: la porta U4B, con il trigger di Schmitt, la trasforma in un segnale netto.")
    d['C11'] = voce("Condensatore elettrolitico 10 µF",
        "È la riserva di energia di tutta la scheda, come un piccolo serbatoio d'acqua subito dopo il rubinetto.",
        "Sta subito dopo il fusibile: copre i picchi di corrente, per esempio quando si accendono molti segmenti dei display, e "
        "filtra i disturbi che arrivano dall'alimentazione, sia dalla batteria della schedina sia dalla presa USB-C, se la monti.",
        "È «elettrolitico» e ha un verso: la gamba + va verso i 5 volt (sul corpo c'è una striscia dalla parte del −). Se lo monti "
        "al contrario si rovina.")
    d['C12'] = voce("Condensatore 1 µF di filtro",
        "Aiuta C11 a tenere pulita la corrente che alimenta la scheda.",
        "C11 è bravo con i disturbi lenti, questo con quelli veloci: insieme tengono i 5 volt stabili.",
        "È un condensatore ceramico: non ha verso, si può montare come si vuole.")
    d['C15'] = voce("Condensatore 10 µF accanto al MAX7219",
        "È la riserva di energia personale del chip che accende i display.",
        "Il MAX7219 (U8) accende le sei cifre una alla volta, circa 800 volte al secondo per ciascuna, e a ogni cambio chiede uno strappo di corrente. C15 sta a "
        "pochi millimetri dal suo piedino dei 5 volt e glielo dà subito, così la tensione non balla e i numeri restano fermi e puliti.\n\n"
        "Lavora in coppia con C8 o C9, i condensatori piccoli da 100 nF: quelli coprono gli strappi velocissimi, C15 quelli più grandi.",
        "È il costruttore del MAX7219 a chiedere due condensatori vicino al chip, uno da 10 µF e uno da 100 nF. È ceramico: non ha un verso.")
    d['C13'] = voce("Condensatore 22 pF del quarzo (lato ingresso)",
        "È uno dei due piccoli condensatori che aiutano il quarzo a vibrare alla frequenza giusta.",
        "Sta dal lato dell'ingresso della porta U9A. Insieme a C14 fa sì che il quarzo oscilli esattamente a 4 MHz.",
        "Deve essere un ceramico di tipo NP0 (o C0G), che non cambia valore con il caldo e il freddo: così il clock resta preciso.")
    d['C14'] = voce("Condensatore 22 pF del quarzo (lato uscita)",
        "È il secondo dei due condensatori che aiutano il quarzo a vibrare alla frequenza giusta.",
        "Sta dal lato dell'uscita della porta U9A. Con C13 e il quarzo forma il «circuito risonante» dell'oscillatore.",
        "Questo tipo di oscillatore si chiama «Pierce»: è quello usato in quasi tutti gli orologi e i circuiti digitali.")
    # ---------------------------------------------------------------- diodi, LED, fusibile, quarzo
    for i in range(1, 6):
        d['D%d' % i] = voce("Diodo 1N5819 della riga %d della tastiera" % (i - 1),
            "Un diodo è come una valvola a senso unico: lascia passare la corrente in un verso e la blocca nell'altro.",
            "Collega l'uscita Q%d di U6 alla riga %d della tastiera. Il monitor mette a 0 volt una riga alla volta: il diodo lascia "
            "arrivare quello 0 ai tasti, ma blocca la corrente nell'altro verso.\n\n"
            "Così, se premi due tasti insieme su righe diverse, le uscite di U6 non si «scontrano» (una a 5 volt e una a 0) e nessun "
            "chip si rovina." % (i - 1, i - 1),
            "È un diodo Schottky: fa cadere pochissima tensione, quindi lo 0 arriva ai tasti quasi intatto. La striscia sul corpo "
            "indica il verso.")
    d['D6'] = voce("Diodo 1N4148 del RESET",
        "È una valvola a senso unico che svuota in fretta il condensatore del reset quando spegni la scheda.",
        "Quando togli la corrente, scarica C10 verso i 5 volt che stanno sparendo. Così, se riaccendi subito, il condensatore è già vuoto "
        "e il reset all'accensione funziona di nuovo bene.",
        "Senza questo diodo C10 si scaricherebbe lentamente attraverso R10 e, con uno spegni-accendi veloce, lo Z80 potrebbe partire male.")
    d['L1'] = voce("LED verde PWR",
        "È una piccola luce: ti dice che la scheda è accesa.",
        "Si accende appena la scheda riceve i 5 volt: dalla batteria della schedina programmatore, quando accendi l'interruttore, "
        "oppure dalla presa USB-C J1, se l'hai montata. La resistenza R14 limita la sua corrente.\n\n"
        "Se resta spento, il primo controllo è l'alimentazione: batteria carica, interruttore acceso, schedina ben innestata.",
        "LED vuol dire «diodo che emette luce»: anche lui lascia passare la corrente in un solo verso. La gamba più lunga è il +.")
    d['L2'] = voce("LED rosso HALT",
        "È una spia: si accende quando lo Z80 si è fermato.",
        "Si accende quando la CPU esegue l'istruzione HALT («fermati») e resta in attesa di un'interruzione o di un reset. Lo comanda "
        "la porta U4D, perché il piedino /HALT dello Z80 da solo non avrebbe abbastanza forza per accendere un LED.")
    d['F1'] = voce("Fusibile ripristinabile 500 mA (non montato)",
        "È una protezione, come il «salvavita» di casa: se passa troppa corrente, stacca.",
        "Se per un errore (un cortocircuito, un chip montato al contrario) la corrente supera circa un ampere, il fusibile si scalda e "
        "quasi blocca la corrente, proteggendo la scheda e il caricatore.\n\n"
        "Protegge la strada che parte dalla presa USB-C J1. Per questo, come J1, normalmente non si monta (nell'elenco è segnato "
        "«non montare», DNP): resta solo il suo posto. La batteria ha i suoi fusibili, F1 e F2 della schedina programmatore.\n\n"
        "A differenza dei fusibili normali non si brucia: quando si raffredda torna a funzionare da solo, non va cambiato.",
        "Tecnicamente è un PTC: un componente la cui resistenza sale molto quando si scalda.")
    d['Y1'] = voce("Quarzo 4 MHz (il «metronomo»)",
        "Dentro c'è un pezzetto di cristallo che, spinto dal circuito, vibra a una velocità precisissima: 4 milioni di volte al secondo. "
        "È lo stesso principio degli orologi al quarzo.",
        "Insieme alla porta U9A forma l'oscillatore che dà il ritmo a tutta la scheda: ogni colpo è un passo in avanti per lo Z80. "
        "Dopo il quarzo, il segnale passa per U4A che lo squadra e per R9, e arriva al piedino del clock dello Z80.",
        "Lo Z84C00 andrebbe anche più veloce, ma 4 MHz è la velocità classica degli Z80 degli anni '80, ed è quella che usa "
        "l'emulatore.")
    # ---------------------------------------------------------------- tasti
    for i, t in enumerate(TASTI):
        sw = 'SW%d' % (i + 1)
        riga, col = i // 4, i % 4
        if t in FUNZIONE_TASTO:
            semplice = FUNZIONE_TASTO[t]
        else:
            semplice = ("È il tasto della cifra %s. Le cifre vanno da 0 a 9 e poi da A a F, perché la scheda conta in «esadecimale», "
                        "cioè in base 16: dopo il 9 vengono A (dieci), B (undici) e così via fino a F (quindici). Ogni volta che lo "
                        "premi le cifre sul display scorrono a sinistra e %s compare in fondo." % (t, t))
        d[sw] = voce("Tasto %s" % t, semplice,
            "Il tasto collega due linee quando lo premi: la riga %d (ROW%d) e la colonna %d (COL%d). I 20 tasti sono disposti in una "
            "griglia di 5 righe per 4 colonne.\n\n"
            "Il monitor mette a 0 volt una riga alla volta (con U6) e guarda le colonne (con U7): se trova la colonna %d a 0 mentre è "
            "attiva la riga %d, sa che hai premuto proprio questo tasto." % (riga, riga, col, col, col, riga),
            "Questo modo di leggere i tasti si chiama «matrice»: con 9 linee si leggono 20 tasti invece di usare una linea per ogni tasto.")
    d['SW21'] = voce("Tasto RESET",
        "È il tasto «ricomincia da capo»: fa ripartire la scheda come se l'avessi appena accesa.",
        "Svuota il condensatore C10: lo Z80 va in reset e, quando lasci il tasto, riparte dall'indirizzo 0000h, cioè dall'inizio del "
        "monitor. I programmi che hai scritto nella RAM non si cancellano: puoi farli ripartire.",
        "Nella rev. B la stessa pista (RST_RC) lo può abbassare anche la schedina programmatore, quando ha finito di scrivere la "
        "EEPROM: così lo Z80 riparte da solo con il programma nuovo.")
    for i in range(1, 5):
        d['H%d' % i] = voce("Foro di fissaggio M2,5",
            "È un buco per la vite che tiene ferma la scheda nel case.",
            "Qui passa un distanziale M2,5 che fissa la scheda al fondo del case. Il foro non è collegato a nessun circuito.")
    # ---------------------------------------------------------------- spiegazioni più complete
    _aggiungi(d, ['H1', 'H2', 'H3', 'H4'],
        "Ci sono quattro fori, uno vicino a ogni angolo, ma non sono messi in modo simmetrico: così la scheda entra nel case in un "
        "solo verso e non puoi montarla girata per sbaglio.",
        "Intorno al foro non ci sono piste per qualche millimetro: la testa della vite e il distanziale non devono toccare il rame. "
        "Nel case ogni foro corrisponde a una colonnina del fondo.")
    _aggiungi(d, ['R14', 'R15'],
        "Senza resistenza il LED prenderebbe tutta la corrente che può e si brucerebbe in un attimo. Con 1 kΩ passano circa 3 "
        "milliampere: la spia si vede bene e consuma pochissimo.",
        "Il conto si fa così: (5 volt − circa 2 volt del LED) diviso 1000 ohm = 3 milliampere. Con una resistenza più grande la "
        "spia sarebbe più fioca.")
    _aggiungi(d, ['R12', 'R13'],
        "Come la presa J1, normalmente non si monta (nell'elenco è segnata «non montare», DNP): con la batteria della schedina non "
        "servirebbe a niente. Sulla scheda resta il suo posto con i due fori: la saldi solo se monti anche J1 e F1.")
    _aggiungi(d, ['R13'], None, "R12 e R13 sono due perché la spina USB-C si infila in tutti e due i versi: a seconda del verso il "
        "caricatore «sente» l'una o l'altra.")
    _aggiungi(d, ['R17'], None,
        "Se la togli e metti un ponticello, l'oscillatore di solito funziona lo stesso, ma il quarzo lavora più «stressato». 1 kΩ "
        "è un valore prudente per i quarzi HC-49 come questo.")
    _aggiungi(d, ['C12'],
        "Sta vicino a C11, subito dopo il fusibile: i due condensatori di tipo diverso si completano.",
        "Sui condensatori ceramici il valore è scritto con un codice: «105» vuol dire 10 seguito da 5 zeri picofarad, cioè 1 µF.")
    _aggiungi(d, ['C13', 'C14'], None,
        "Il valore giusto dipende dal quarzo: il costruttore indica una «capacità di carico» (qui 18-20 pF), e i due condensatori "
        "più le piste la raggiungono. Sul corpo è scritto «22» o «220» (22 pF).")
    _aggiungi(d, ['L2'], None,
        "Se lo vedi acceso mentre provi un tuo programma, vuol dire che è arrivato a un'istruzione HALT (codice 76h). Premi RESET "
        "per tornare al monitor.")
    _aggiungi(d, ['R18'], None,
        "10 kΩ è abbastanza «debole» da lasciare che la schedina porti la linea a 0 quando serve, e abbastanza «forte» da tenerla a "
        "1 contro i disturbi. Le resistenze messe così si chiamano «pull-up».")
    return d


def programmatore():
    d = {}
    d['U1'] = voce("Seeed XIAO ESP32-C3 (Wi-Fi)",
        "È un piccolo computer grande come un francobollo, con il Wi-Fi. È lui che riceve il nuovo programma dal telefono o dal "
        "computer e lo scrive nella memoria della scheda.",
        "Crea una sua rete Wi-Fi chiamata «Z80-Trainer» (oppure si collega a quella di casa, e se cade crea la sua) e mostra una pagina web dove mandi il file "
        ".bin. Puoi mandarlo anche direttamente dall'emulatore, con il pulsante «Invia alla scheda».\n\n"
        "Fa anche da ponte tra la scheda e l'emulatore: circa 60 volte al secondo ferma lo Z80 per un attimo, legge nella RAM i tasti "
        "premuti e i registri salvati dal monitor, e li manda all'emulatore. Nell'altro senso scrive nella RAM i tasti premuti "
        "nell'emulatore e il «via» per il passo successivo.\n\n"
        "Per scrivere la EEPROM comanda i due chip U2 e U3 con quattro linee (si chiama bus SPI): uno per il ritmo (SCK), uno per i "
        "dati in andata (MOSI), uno per quelli di ritorno (MISO) e uno per scegliere con quale dei due chip parlare (CS1 e CS2).",
        "Lavora a 3,3 volt, mentre la scheda è a 5. I 5 volt della scheda entrano nel suo piedino 5V passando per un diodo (D4 con la batteria, D1 con la presa della principale), e il suo "
        "regolatore interno li abbassa. I segnali che manda passano per U4, che li alza a 5 volt. Non ha un modello 3D in KiCad: nella "
        "foto della scheda è disegnato a parte.\n\n"
        "Piedini usati: D8 SCK, D10 MOSI, D1 MISO, D3 CS1, D4 CS2; D2 legge la tensione della batteria (BAT_ADC, tramite R6 e R7); "
        "D5 «preme» il tasto del chip di ricarica U5 attraverso Q1, per tenere accesa la scheda o spegnerla dalla pagina web. Se per "
        "10 minuti nessuno usa il Wi-Fi, il firmware lo spegne per consumare meno.")
    d['U2'] = voce("MCP23S17: le «mani» che scelgono l'indirizzo",
        "È un chip che dà all'ESP32 16 «mani» in più: 16 piedini che può accendere e spegnere a comando. L'ESP32 da solo non ne avrebbe "
        "abbastanza.",
        "I suoi 16 piedini sono collegati alle linee di indirizzo A0-A15 della scheda. Quando il programmatore ha preso il controllo, li "
        "usa per scegliere la casella della EEPROM o della RAM da scrivere o da leggere.\n\n"
        "Quando non lavora, lascia i piedini «scollegati» e lo Z80 usa le sue linee come sempre.",
        "Si chiama «espansore di I/O». Riceve i comandi dall'ESP32 sul bus SPI. Gli ingressi di indirizzo A0-A2 sono collegati a massa: "
        "è il suo «numero civico» sul bus.")
    d['U3'] = voce("MCP23S17: le «mani» per dati e comandi",
        "È un secondo chip con 16 «mani» in più per l'ESP32, uguale a U2 ma usato per i dati e per i comandi.",
        "Gli 8 piedini della porta A vanno sulle linee di dati D0-D7: da qui passa il numero da scrivere nella EEPROM, o quello letto per "
        "controllare.\n\n"
        "Gli 8 piedini della porta B comandano le linee di controllo: /MREQ, /RD, /WR e /IORQ, la linea di scrittura della EEPROM, "
        "/BUSREQ per chiedere il bus allo Z80 e RESET per farlo ripartire alla fine. Uno è un ingresso: /BUSACK, con cui lo Z80 "
        "risponde «va bene, il bus è tuo».",
        "La sequenza è sempre la stessa: chiede il bus, aspetta il via, scrive la memoria a blocchi di 64 byte, controlla, lascia il "
        "bus e fa ripartire lo Z80. Per parlare con l'emulatore invece usa la RAM (con /WR al posto di /ROMWE) e lascia il bus subito, "
        "senza RESET: lo Z80 riprende da dove era.")
    d['U4'] = voce("74HCT125: il «traduttore» da 3,3 a 5 volt",
        "L'ESP32 «parla piano» (3,3 volt), gli altri chip sono abituati a «sentire forte» (5 volt). Questo chip fa da traduttore: "
        "riceve i segnali deboli e li ripete forti.",
        "Le sue quattro porte ricevono dall'ESP32, attraverso le resistenze R10-R13, i segnali SCK, MOSI, CS1 e CS2 e li mandano ai due "
        "MCP23S17 a 5 volt.",
        "È della famiglia «HCT», che riconosce come «1» già 2 volt: per questo capisce bene i 3,3 volt dell'ESP32. Il segnale che "
        "torna indietro (MISO) va nel verso opposto e lo abbassano invece R3 e R4.")
    d['J1'] = voce("Presa 2 x 20 a basso profilo",
        "È la «spina» della schedina: si infila nel connettore PROG della scheda principale.",
        "Porta qui tutte le linee del bus dello Z80, la linea del RESET e i 5 volt che alimentano la schedina. Così la schedina non ha "
        "bisogno di un'altra alimentazione.",
        "È un modello Samtec CES alto solo 4,6 mm: così la schedina sta vicina alla principale e il case resta basso.")
    d['D1'] = voce("Diodo 1N5819 che alimenta lo XIAO",
        "È una valvola a senso unico per la corrente: la lascia andare dalla scheda allo XIAO, ma non al contrario.",
        "Porta i 5 volt della scheda al piedino 5V dello XIAO, come chiede il costruttore quando lo si alimenta da fuori. Lavora insieme al suo gemello D4, che prende la corrente un passo prima; "
        "da solo serve quando la scheda principale è alimentata dalla sua presa USB-C J1, senza batteria e con il ponticello JP2 tolto.\n\n"
        "Se colleghi lo XIAO al computer con il suo cavo USB (per caricargli il programma), il diodo impedisce che il computer provi ad "
        "alimentare tutta la scheda principale.",
        "È uno Schottky: fa cadere poca tensione (circa 0,3 volt), quindi allo XIAO arrivano quasi 5 volt pieni.")
    d['R1'] = voce("Resistenza 10 kΩ sulla linea CS1",
        "Tiene «a riposo» la linea con cui l'ESP32 chiama il chip U2.",
        "All'accensione, finché l'ESP32 non è pronto, i suoi piedini sono «per aria». Questa resistenza tiene alta la linea CS1, così U2 "
        "non riceve comandi per sbaglio.")
    d['R2'] = voce("Resistenza 10 kΩ sulla linea CS2",
        "Tiene «a riposo» la linea con cui l'ESP32 chiama il chip U3.",
        "Come R1, ma per il secondo chip: all'accensione nessuno dei due MCP23S17 riceve comandi per sbaglio.")
    d['R3'] = voce("Resistenza 1 kΩ (abbassa il segnale MISO)",
        "Insieme a R4 fa da «riduttore»: abbassa un segnale da 5 a 3,3 volt, perché l'ESP32 non sopporta di più.",
        "Il segnale MISO esce dagli MCP23S17 a 5 volt e deve tornare all'ESP32. Le due resistenze in fila dividono la tensione: "
        "all'ESP32 arrivano circa 3,3 volt.",
        "Si chiama «partitore di tensione»: 5 V × 2k / (1k + 2k) = 3,3 V.")
    d['R4'] = voce("Resistenza 2 kΩ (abbassa il segnale MISO)",
        "È la seconda metà del «riduttore» con R3.",
        "Collega il segnale verso massa: insieme a R3 fa arrivare all'ESP32 circa 3,3 volt invece di 5.")
    d['R5'] = voce("Resistenza 330 Ω del RESET",
        "È il «dito» che preme il tasto RESET della scheda principale al posto tuo, quando il programmatore ha finito.",
        "Collega l'uscita RESET di U3 alla pista del tasto RESET della scheda principale. Quando l'ESP32 ha finito di scrivere, porta quella "
        "pista a 0 per un attimo: lo Z80 riparte con il programma nuovo.",
        "La resistenza limita la corrente con cui si svuota C10 della scheda principale, così U3 non si sforza.")
    d['RN1'] = voce("Rete di 4 resistenze 10 kΩ",
        "Sono quattro resistenze chiuse in un solo pezzo, con un piedino in comune. Fanno da «molle» che tengono a riposo quattro linee.",
        "Tengono alti /MREQ, /RD, /WR e /IORQ nel breve momento in cui lo Z80 ha lasciato il bus ma il programmatore non li comanda "
        "ancora. Così nessun chip della scheda si attiva per sbaglio, per esempio il 74HCT244 della tastiera.")
    d['JP1'] = voce("Ponticello WP (un filo da tagliare)",
        "È un «interruttore di sicurezza» fatto con un pezzetto di filo.",
        "Collega l'uscita di scrittura di U3 alla linea di scrittura della EEPROM. Con il filo saldato il programmatore può scrivere. Se "
        "tagli il filo, la EEPROM è protetta e il programmatore può solo leggerla.",
        "È un filo e non un ponticello a pettine perché sotto la schedina ci sono solo 6 mm di spazio.")
    d['C1'] = voce("Condensatore 100 nF vicino a U2",
        "È una piccola «borraccia» di energia per il chip U2.",
        "Quando U2 cambia stato chiede un impulso di corrente brevissimo: il condensatore glielo dà subito, senza disturbare gli altri.")
    d['C2'] = voce("Condensatore 100 nF vicino a U3",
        "È una piccola «borraccia» di energia per il chip U3.",
        "Come C1, ma per il secondo espansore: tiene pulita la sua alimentazione.")
    d['C3'] = voce("Condensatore 100 nF vicino a U4",
        "È una piccola «borraccia» di energia per il traduttore U4.",
        "Tiene pulita l'alimentazione del 74HCT125, che commuta velocissimo con i segnali SPI.")
    d['C4'] = voce("Condensatore elettrolitico 10 µF (basso, 5 mm)",
        "È una piccola riserva di energia per tutta la schedina.",
        "Sta sui 5 volt che arrivano dal connettore e copre i picchi di corrente della schedina.",
        "È un modello alto solo 5 mm, perché sotto la schedina lo spazio è poco. Ha un verso: la gamba + va verso i 5 volt.")
    d['C5'] = voce("Condensatore elettrolitico 47 µF (basso, 7 mm)",
        "È la riserva di energia dello XIAO: serve quando il Wi-Fi trasmette e chiede tanta corrente tutta in una volta.",
        "Sta dopo i diodi D1 e D4, proprio sull'alimentazione dello XIAO. Quando il Wi-Fi trasmette, l'ESP32 chiede picchi di circa 350 "
        "milliampere: C5 li fornisce subito, così la tensione non crolla e l'ESP32 non si riavvia.",
        "Anche lui è basso, 7 mm, e ha un verso: la gamba + va verso il piedino 5V dello XIAO.")
    # ------------------------------------------------- batteria, ricarica, accensione
    d['U5'] = voce("IP5306: caricabatterie e «alzatensione»",
        "È il chip che si occupa della batteria: la ricarica quando colleghi il cavo USB-C e, quando sei senza cavo, trasforma i "
        "3,7 volt della batteria nei 5 volt che servono alla scheda. Fa lo stesso lavoro della scheda dentro un power bank.",
        "Dal piedino VIN riceve i 5 volt della presa USB-C (J3, passando dal fusibile F1) e ricarica la pila 18650 collegata a J2 "
        "(piedino BAT, passando dal fusibile F2 e dal transistor Q2). Dal piedino VOUT "
        "esce la tensione per la scheda, che passa per l'interruttore J4 e il ponticello JP2. Funziona anche mentre ricarica: puoi usare la "
        "scheda con il cavo attaccato.",
        "Ricarica fino a 2,1 A con la curva giusta per il litio (prima corrente costante, poi tensione costante a 4,2 V) e protegge "
        "la pila da scarica eccessiva, cortocircuiti e calore. Per alzare la tensione accende e spegne velocissimo (circa 500 mila "
        "volte al secondo) la corrente nella bobina L1. Il tasto KEY: una pressione breve accende l'uscita, una più lunga di 2 secondi la spegne (due "
        "brevi invece comandano la torcia, che qui non c'è); se la scheda consuma meno di 45 mA per 32 secondi l'uscita si spegne da sola, per questo lo XIAO «preme» KEY ogni 20 secondi. "
        "Dopo aver infilato la pila l'uscita può restare spenta: la accende il pulsante ACCENDI (J5). "
        "Sotto il chip c'è una piazzola di rame con fori pieni di stagno (vias) che porta via il calore. È montato da JLCPCB.")
    d['L1'] = voce("Bobina 1 µH (il «volano» dell'alzatensione)",
        "È un filo avvolto a spirale che accumula energia per un attimo e poi la restituisce, come un volano.",
        "Lavora insieme a U5: quando U5 chiude il suo interruttore interno la bobina si «carica», quando lo apre la bobina spinge la "
        "corrente verso l'uscita con una tensione più alta. Così dai 3,7 volt della batteria si ottengono 5 volt.",
        "È una bobina schermata Sunlord MWSA0518S da 1 µH, adatta a correnti di alcuni ampere; è il valore indicato dal costruttore "
        "dell'IP5306.")
    d['C6'] = voce("Condensatore 10 µF sull'ingresso USB",
        "È una piccola riserva di energia sui 5 volt che arrivano dal cavo USB-C.",
        "Sta sul piedino VIN di U5 e tiene ferma la tensione di ricarica anche se il cavo è lungo o il caricatore è debole. Il suo aiutante "
        "C12, con la resistenza R14, spegne le oscillazioni che nascono quando infili il cavo.")
    d['C7'] = voce("Condensatore 22 µF sulla batteria",
        "È una piccola riserva di energia vicino al piedino della batteria.",
        "Sta sul piedino BAT di U5 e assorbe i rapidi sbalzi di corrente dell'alzatensione, così i fili lunghi della batteria non "
        "disturbano. La coppia R15 e C14, lì accanto, fa smettere subito le oscillazioni.")
    for i, ref in enumerate(['C8', 'C9', 'C10']):
        d[ref] = voce("Condensatore 22 µF sull'uscita 5 V (%d di 3)" % (i + 1),
            "È una riserva di energia sull'uscita a 5 volt. Ce ne sono tre uguali, vicino al chip U5.",
            "Insieme agli altri due livella i 5 volt che escono da U5: l'alzatensione dà la corrente «a colpetti» e questi "
            "condensatori la rendono continua, così Z80 e display ricevono una tensione pulita." + ("" if i else
            "\n\nC8 è il più importante: sta a pochi millimetri dal piedino VOUT di U5, insieme al piccolo C13. Più la strada è corta, "
            "più bassi sono i picchi di tensione sull'uscita."),
            "Tre da 22 µF in parallelo invece di uno grande: insieme hanno una resistenza interna più bassa. Sono ceramici 0805 "
            "montati da JLCPCB.")
    d['C11'] = voce("Condensatore 100 nF sulla misura della batteria",
        "Tiene ferma la tensione che lo XIAO legge per sapere quanto è carica la batteria.",
        "Sta sulla pista BAT_ADC, tra R6/R7 e il piedino D2 dello XIAO: toglie i disturbi dell'alzatensione, così il numero letto non "
        "«balla».")
    d['R6'] = voce("Resistenza 100 kΩ (misura della batteria, in alto)",
        "Insieme a R7 fa da «riduttore»: dimezza la tensione della batteria per farla leggere allo XIAO.",
        "La batteria arriva fino a 4,2 volt, troppo per l'ESP32. R6 e R7 in fila la dividono a metà (al massimo 2,1 volt) e lo XIAO "
        "la legge sul piedino D2. La pagina web mostra la percentuale di carica.",
        "Valori alti (100 kΩ) perché il partitore consuma sempre: così prende solo circa 20 milionesimi di ampere.")
    d['R7'] = voce("Resistenza 100 kΩ (misura della batteria, in basso)",
        "È la seconda metà del «riduttore» con R6.",
        "Va verso massa: insieme a R6 porta allo XIAO metà della tensione della batteria.")
    d['R8'] = voce("Resistenza 100 kΩ sul comando di Q1",
        "Tiene «a riposo» il comando del transistor Q1.",
        "Finché lo XIAO non è acceso e pronto, tiene il gate di Q1 a massa: così Q1 non «preme» per sbaglio il tasto KEY di U5.")
    d['Q1'] = voce("Transistor 2N7002: il «dito» sul tasto KEY",
        "È un interruttore comandato dalla corrente: lo XIAO lo usa per premere il tasto di accensione del chip U5, come faresti tu "
        "con il dito.",
        "Quando il piedino D5 dello XIAO va alto, Q1 collega KEY a massa: per U5 è come una pressione del tasto. Una pressione ogni 20 "
        "secondi tiene accesa l'uscita anche quando la scheda consuma poco; una pressione di 2 secondi e mezzo (pulsante «Spegni il "
        "trainer» nella pagina web) la spegne.",
        "È un MOSFET canale N piccolo (SOT-23), montato da JLCPCB.")
    d['Q2'] = voce("Transistor AO3401A: la guardia contro la pila al contrario",
        "È una porta che si apre solo se la pila è messa nel verso giusto. Se la infili girata, la porta resta chiusa e non si rompe "
        "niente.",
        "Sta sul + della pila, tra il fusibile F2 e il chip U5. Con la pila nel verso giusto il transistor si accende da solo e lascia "
        "passare la corrente in tutti e due i versi: dalla pila quando usi il trainer, verso la pila quando la ricarichi. Con la pila "
        "girata resta spento.\n\n"
        "Metti sempre la pila con il cavo USB-C scollegato, dopo aver controllato il verso con il tester: con il caricatore attaccato U5 dà "
        "già tensione al transistor, e con la pila girata Q2 potrebbe condurre circa 100 milliampere e scaldarsi molto.",
        "È un MOSFET canale P in SOT-23 montato da JLCPCB (LCSC C15127): gate a massa, drain verso la pila, source verso U5. Acceso ha "
        "una resistenza di circa 0,06 ohm, quindi con 1 A perde solo 0,06 volt: un diodo al suo posto ne perderebbe 0,3 e non "
        "lascerebbe ricaricare la pila.")
    for ref, seg, chi in (('R10', 'SCK', 'il ritmo'), ('R11', 'MOSI', 'i dati'), ('R12', 'CS1', 'la «chiamata» di U2'), ('R13', 'CS2', 'la «chiamata» di U3')):
        d[ref] = voce("Resistenza 1 kΩ sulla linea %s" % seg,
            "Lascia passare il segnale %s (%s) ma frena la corrente, per proteggere lo XIAO e il chip U4." % (seg, chi),
            "Sta tra lo XIAO e l'ingresso di U4. Se colleghi solo il cavo USB dello XIAO e il trainer è spento, lo XIAO è acceso ma U4 no: "
            "senza la resistenza la corrente entrerebbe in U4 dal piedino del segnale e proverebbe ad alimentare mezza scheda. Così ne "
            "passano solo pochi millesimi di ampere.",
            "Quando tutto è acceso non cambia niente: l'ingresso di U4 non assorbe corrente e il segnale arriva uguale, in ritardo di "
            "circa 10 miliardesimi di secondo.")
    d['JP2'] = voce("Ponticello 5V (un filo saldato)",
        "È un pezzetto di filo che porta i 5 volt della batteria alla scheda principale, come un ponte tra due sponde.",
        "Collega i 5 volt che arrivano dall'interruttore J4 alla pista +5V, quella che passa dal connettore e alimenta Z80, memorie e "
        "display. Prima qui c'era un diodo (D2), che però si «mangiava» circa 0,3 volt: con il cavo USB inserito alla scheda ne "
        "restavano pochi. Con il filo non si perde quasi niente.\n\n"
        "Il filo però lascia passare la corrente nei due versi, mentre il diodo no. Per questo, con JP2 chiuso, sulla scheda "
        "principale non vanno mai montati la presa J1 e il fusibile F1: due alimentazioni unite insieme potrebbero rovinare U5.",
        "Si salda un filo corto e grosso, per esempio la gamba tagliata di un diodo o di una resistenza. È un filo e non un pettine "
        "perché sotto la schedina c'è poco spazio. Per provare la schedina da sola basta non saldarlo: la scheda principale resta "
        "scollegata.")
    d['C13'] = voce("Condensatore 100 nF sull'uscita di U5",
        "È il più piccolo e il più veloce dei condensatori sull'uscita a 5 volt.",
        "Sta attaccato al piedino VOUT di U5. L'alzatensione accende e spegne la corrente in pochi miliardesimi di secondo: C13 prende "
        "su di sé questi scatti velocissimi, C8, C9 e C10 si occupano del resto.",
        "È un ceramico 0603 montato da JLCPCB. Funziona solo se è vicinissimo al chip: anche un centimetro di pista, a queste "
        "velocità, si comporta come una piccola bobina e lascia passare i picchi.")
    smorza = ("Una resistenza e un condensatore messi così, in fila, si chiamano «smorzatore» (in inglese snubber). La resistenza da 2 ohm trasforma "
              "in un po' di calore l'energia che altrimenti farebbe su e giù. In corrente continua non passa niente, quindi non "
              "consumano la batteria.")
    d['R14'] = voce("Resistenza 2 Ω che smorza l'ingresso USB",
        "È come l'ammortizzatore di un'automobile: quando arriva un colpo, evita che si continui a rimbalzare.",
        "Lavora in coppia con C12, tra i 5 volt del caricatore e la massa. Quando infili il cavo USB-C la corrente parte di scatto e, per "
        "colpa del cavo lungo, la tensione può rimbalzare ben sopra i 5 volt. U5 ne sopporta al massimo 5,5: R14 e C12 "
        "frenano il rimbalzo prima che arrivi al chip.",
        smorza)
    d['C12'] = voce("Condensatore 10 µF dello smorzatore USB",
        "È il compagno di R14: insieme fanno da ammortizzatore quando infili il cavo USB-C.",
        "Sta tra R14 e la massa, vicino a C6. Quando la tensione prova a saltare in alto, la corrente in più entra in C12 passando dalla "
        "resistenza, e il salto si spegne subito.",
        smorza)
    d['R15'] = voce("Resistenza 2 Ω che smorza la batteria",
        "È un altro ammortizzatore, uguale a R14, ma dalla parte della batteria.",
        "Lavora in coppia con C14, tra il + della pila e la massa. I fili che vanno al vano della pila sono lunghi: a ogni strappo di "
        "corrente dell'alzatensione la tensione potrebbe oscillare. R15 e C14 la fermano.",
        smorza)
    d['C14'] = voce("Condensatore 10 µF dello smorzatore della batteria",
        "È il compagno di R15: insieme fanno da ammortizzatore dalla parte della batteria.",
        "Sta tra R15 e la massa, vicino al piedino BAT di U5, e raccoglie le oscillazioni che arrivano dai fili della pila.",
        smorza)
    d['D4'] = voce("Diodo B5819W che alimenta lo XIAO dalla batteria",
        "È una valvola a senso unico: porta la corrente della batteria allo XIAO per la strada più corta.",
        "Prende i 5 volt subito dopo l'interruttore J4 e li porta al piedino 5V dello XIAO. Un diodo si «mangia» circa 0,3 volt, quindi "
        "allo XIAO ne arrivano circa 4,7: abbastanza anche quando il Wi-Fi trasmette.\n\n"
        "Come D1, impedisce che il cavo USB dello XIAO alimenti il resto della scheda.",
        "È lo stesso diodo 1N5819 in versione SMD (SOD-123), montato da JLCPCB. Con il ponticello JP2 saldato D1 e D4 ricevono "
        "gli stessi 5 volt e si dividono la corrente: non si danno fastidio.")
    d['D5'] = voce("Diodo di protezione dai picchi della presa USB (TVS)",
        "È una valvola di sfogo: se dalla presa USB arriva un colpo di tensione troppo alto, lo scarica a massa invece di farlo arrivare "
        "al chip della batteria.",
        "Sta tra i 5 volt del caricatore, subito dopo il fusibile F1, e la massa. Con 5 volt normali è come se non ci fosse. Quando infili il "
        "cavo, o se tocchi la presa con una scossa elettrostatica, la tensione può saltare in alto per un attimo: D5 si apre da "
        "solo e taglia il picco. U5 sopporta al massimo 5,5 volt, quindi più il picco è basso e corto, meglio sta. "
        "Lo aiutano R14 e C12, che spengono le oscillazioni.\n\n"
        "Aiuta anche se i fili di J3 vengono scambiati: la corrente passa in D5, il fusibile F1 si scalda e la blocca quasi tutta.",
        "È un SMF5.0A (contenitore SOD-123FL, codice LCSC C19077497), montato da JLCPCB. Comincia a condurre verso i 6,4-7 volt e con "
        "picchi molto forti tiene la tensione sotto i 9,2: riduce i picchi, non li annulla. Non è fatto per una tensione sbagliata che dura: "
        "usa sempre un caricatore da 5 volt.")
    d['R9'] = voce("Resistenza 1 kΩ del LED di ricarica",
        "Fa da «rubinetto» per il LED di ricarica: lascia passare solo un filo di corrente, così il LED non si brucia.",
        "È una resistenza piccolissima (SMD) montata da JLCPCB vicino al connettore J3 USB IN. Prende i 5 volt del caricatore e li "
        "manda, «frenati», al forellino 1 di J6, da cui parte il filo verso il LED. Con il caricatore collegato passano circa "
        "3 milliampere, abbastanza per vedere bene il LED.",
        "Conto: (5 V − 2 V che «mangia» il LED) / 1000 Ω = 3 mA. Sta prima del fusibile F1, ma non è un problema: anche se i "
        "fili del LED si toccassero, R9 lascerebbe passare al massimo 5 mA.")
    d['J6'] = voce("Due forellini per il LED di ricarica (J6)",
        "Sono due buchini nella schedina dove saldi i due fili che vanno al LED di ricarica, nel forellino del case accanto "
        "alla presa USB-C.",
        "Forellino 1: filo verso la gamba lunga del LED (anodo, +), che riceve la corrente da R9. Forellino 2: filo verso la gamba "
        "corta (catodo, −), che va a massa.",
        "Non serve montare un connettore: i fili si saldano direttamente. Sono a passo 2,54 mm, quindi se preferisci puoi "
        "metterci un pettine a 2 pin e usare un cavetto con la femmina.")
    d['D3'] = voce("LED di ricarica (fuori scheda)",
        "È la lucina accanto alla presa USB-C: si accende quando colleghi il caricatore.",
        "Sta nel forellino da 3 mm della parete davanti del case, a sinistra della presa. È collegato con due fili ai forellini "
        "di J6 e riceve la corrente attraverso R9, quindi si accende anche a trainer spento, mentre la batteria si ricarica.",
        "Dice solo che il caricatore è collegato, non se la batteria è già piena. La gamba lunga (anodo, +) va al forellino 1 "
        "di J6, quella corta (catodo, −) al forellino 2.")
    d['F1'] = voce("Fusibile ripristinabile 3 A sull'ingresso USB",
        "È una protezione, come il «salvavita» di casa: se passa troppa corrente, stacca. Questo protegge la strada che arriva dalla "
        "presa USB-C al centro della parete davanti del case.",
        "Sta subito dopo il connettore J3, prima del chip di ricarica U5. Se i cavetti o la presa USB-C vanno in corto, o se U5 si "
        "guasta, la corrente sale: il fusibile si scalda in un attimo e quasi la blocca, così non si scaldano i fili e il caricatore "
        "non si rovina.\n\n"
        "Non si brucia come i fusibili delle auto: quando il guasto sparisce e si raffredda, torna a far passare la corrente da solo.",
        "È un PTC in formato 1812 (4,5 x 3,2 mm), montato da JLCPCB: Ruilon SMD1812P300TF, codice LCSC C21004. Fa passare senza "
        "problemi 3 A (la ricarica ne chiede circa 2) e scatta verso i 5 A. Normalmente ha una resistenza piccolissima, qualche "
        "centesimo di ohm.")
    d['F2'] = voce("Fusibile ripristinabile 3 A sulla batteria",
        "È il «salvavita» della batteria: se dalla pila esce troppa corrente, per esempio per un corto nei fili, stacca.",
        "Sta sul + della pila, subito dopo il connettore J2. Una 18650 carica può dare moltissima corrente: se i cavetti si "
        "schiacciassero o un pezzo andasse in corto, senza protezione i fili si scalderebbero molto. F2 si scalda per primo e "
        "quasi blocca la corrente.\n\n"
        "Anche lui si riarma da solo quando si raffredda. È una protezione in più: la pila «protetta» ha già un circuito interno che "
        "la stacca, e U5 controlla la corrente.",
        "Stesso modello di F1 (PTC 1812, 3 A di tenuta, scatta verso 5 A, LCSC C21004). Lascia passare la corrente in tutti e due i "
        "versi: verso la pila quando si ricarica (circa 2 A), dalla pila quando la scheda è accesa (qualche centinaio di mA).")
    d['J2'] = voce("Connettore della batteria (BATT)",
        "È la presa dove si attaccano i due fili che vengono dal vano della pila nel case.",
        "Porta alla schedina il + e il − della pila 18650, che sta nel vano stampato nel fondo del case con due mollette. Il + passa "
        "subito dal fusibile F2 e poi dal transistor Q2, che protegge la schedina se la pila è messa al contrario.",
        "È un JST XH a 2 poli (passo 2,5 mm), adatto a 3 A. Attenzione al verso: il filo rosso (+) va sul piedino 1, dove sulla scheda "
        "c'è scritto +. Usa una 18650 «protetta» (con la "
        "schedina di protezione incorporata).")
    d['J3'] = voce("Connettore dell'USB-C di ricarica (USB IN)",
        "Qui arriva, con due fili, la presa USB-C fissata al centro della parete davanti del case. È da lì che si ricarica la batteria.",
        "I 5 volt del caricatore entrano dalla presa sul case, arrivano qui con un cavetto, passano dal fusibile F1 e vanno al "
        "piedino VIN di U5. Il diodo D5 taglia i picchi di tensione.",
        "La presa sul case è una schedina USB-C a 2 poli con le sue due resistenze da 5,1 kΩ già montate, incollata su un supporto del fondo. "
        "Il connettore è un JST XH a 3 poli (passo 2,5 mm, 3 A) con quello in mezzo vuoto: il filo rosso (+) va sul piedino 1, dove sulla "
        "scheda c'è scritto +, il nero sul 3. Ha 3 poli apposta: lo spinotto della batteria (J2, 2 poli) non ci entra, così non "
        "puoi scambiarli.")
    d['J4'] = voce("Connettore dell'interruttore (ON/OFF)",
        "Qui si collega, con due fili, l'interruttore di accensione sulla parete davanti del case.",
        "L'interruttore sta tra l'uscita di U5 e il resto della scheda: spento, la scheda non riceve corrente, ma la batteria si "
        "ricarica lo stesso se colleghi il cavo.",
        "Interruttore a bilanciere piccolo (tipo KCD11, foro 13 x 8,7 mm). Connettore JST PH a 2 poli (passo 2 mm), più piccolo di J2 e J3: così "
        "non puoi scambiarli.")
    d['J5'] = voce("Pulsante di accensione (ACCENDI)",
        "Qui si collega, con due fili, il pulsantino sulla parete davanti del case: è il tasto di accensione della batteria, come quello di "
        "un power bank.",
        "Una pressione breve sveglia il chip U5, che comincia a dare i 5 volt. Serve la prima volta che metti la pila, o quando U5 si "
        "è spento da solo: in quei momenti lo XIAO è senza corrente e non può premere il tasto al posto tuo. Poi, con il "
        "trainer acceso, ci pensa lui.\n\n"
        "Se lo tieni premuto più di 2 secondi, U5 si spegne.",
        "È collegato in parallelo a Q1, tra la linea KEY e la massa: chi dei due «preme» non importa. Due piazzole a passo 2,54 mm "
        "senza verso; va bene qualsiasi pulsante normalmente aperto. Non dare due colpi rapidi: per U5 sono il comando della torcia.")
    d['H1'] = voce("Foro di fissaggio M2,5",
        "È un buco per la vite che tiene ferma la schedina.",
        "Con una vite la schedina si fissa a una colonnina del fondo del case. Non è collegato a nessun circuito. Intorno al foro non "
        "c'è rame per 3 millimetri, così la testa della vite non può toccare niente.")
    d['H2'] = voce("Foro di fissaggio M2,5",
        "È il secondo buco per la vite che tiene ferma la schedina.",
        "Anche questo va su una colonnina del fondo del case. Non è collegato a nessun circuito, e intorno non c'è rame per 3 "
        "millimetri.")
    # ---------------------------------------------------------------- spiegazioni più complete
    _aggiungi(d, ['H1', 'H2'],
        "Qui passa una vite che tiene la schedina ferma sotto la scheda principale, così il connettore non deve reggere da solo "
        "il peso della batteria e dei cavetti.")
    _aggiungi(d, ['R6', 'R7'], None,
        "Il partitore consuma sempre un pochino (circa 20 milionesimi di ampere): per questo i valori sono alti. La batteria ci "
        "metterebbe anni a scaricarsi solo per questo.")
    _aggiungi(d, ['R7'],
        "Se R6 e R7 sono uguali la tensione si divide esattamente a metà: con la pila carica (4,2 volt) lo XIAO legge 2,1 volt, "
        "con la pila scarica (3,0 volt) legge 1,5 volt.")
    _aggiungi(d, ['C1', 'C2', 'C3'], None,
        "Va montato il più vicino possibile al piedino di alimentazione del chip: più è lontano, meno è utile. Si chiama condensatore «di disaccoppiamento». 100 nF è il valore classico: ce n'è uno per ogni chip.")
    _aggiungi(d, ['R3', 'R4'], None,
        "Funziona bene finché il segnale non è troppo veloce: per i pochi milioni di bit al secondo dello SPI va benissimo.")
    _aggiungi(d, ['R1', 'R2'],
        "Quando l'ESP32 è acceso e pronto comanda lui la linea, e la resistenza non dà fastidio: è «debole», 10 kΩ, e l'ESP32 la vince "
        "facilmente.",
        "Le resistenze messe così, verso i 5 volt, si chiamano «pull-up». Sui chip SPI la linea CS è attiva bassa: a 1 vuol dire "
        "«non sto parlando con te».")
    _aggiungi(d, ['R8'], None,
        "I piedini dell'ESP32, appena acceso, per qualche istante non sono né alti né bassi. Senza R8 il gate di Q1 potrebbe "
        "caricarsi da solo e spegnere la batteria proprio mentre si accende.")
    _aggiungi(d, ['C6', 'C7'], None,
        "Sono condensatori ceramici piccoli (0805) montati da JLCPCB. Il costruttore dell'IP5306 chiede condensatori come "
        "questi vicino ai suoi piedini.")
    _aggiungi(d, ['C11'], None,
        "Insieme a R6 e R7 forma anche un piccolo filtro: la lettura cambia lentamente, ed è proprio quello che serve per una "
        "batteria.")
    _aggiungi(d, ['C4'], None,
        "Si somma a C5 e ai condensatori da 22 µF: in tutto, sulla schedina c'è un bel serbatoio per i picchi del Wi-Fi.")
    _aggiungi(d, ['RN1'], None,
        "Il piedino in comune è segnato da un puntino: va verso i 5 volt. Gli altri quattro vanno alle quattro linee.")
    return d


# ---------------------------------------------------------------------------------------------
# Spiegazione delle piste (reti) che si possono toccare nello schema. Per i piedini dello Z80 la
# scheda «Circuito scheda» aggiunge anche la scheda del PINout. Il nome è quello di KiCad
# (~{X} = segnale attivo basso, scritto /X). Stesso formato dei componenti: «In parole semplici»,
# «Cosa fa sulla scheda», «Per i curiosi».
def _rete(titolo, semplice, scheda, curiosi=None):
    return voce(titolo, semplice, scheda, curiosi)


BARRA = ("La barra davanti al nome (/) vuol dire che il segnale è «attivo basso»: fa il suo lavoro quando la linea è a 0 volt, "
         "e a riposo sta a 5 volt. È una scelta comune nei chip digitali perché a riposo la linea, tenuta alta, è più al sicuro dai "
         "disturbi.")


def reti_principale():
    d = {}
    # ------------------------------------------------------------------ bus indirizzi e dati
    for n in range(16):
        peso = 2 ** n
        extra = ""
        if n == 15:
            extra = ("\n\nQuesta linea ha un compito in più: entra nel 74HCT139 (U5), che la usa per decidere chi risponde. Se A15 è a 0 "
                     "l'indirizzo sta tra 0000h e 7FFFh e risponde la EEPROM; se è a 1 sta tra 8000h e FFFFh e risponde la RAM. Per "
                     "questo la memoria della scheda è divisa esattamente a metà.")
        elif n < 8:
            extra = ("\n\nNelle istruzioni IN e OUT lo Z80 mette su A0-A7 il numero della porta. Sulla scheda c'è una sola porta, la "
                     "numero 0, e il decodificatore non guarda gli indirizzi: per questo le linee basse qui contano solo per la memoria.")
        d['A%d' % n] = _rete("Bus indirizzi, linea A%d" % n,
            "Immagina la memoria come un enorme palazzo con 65.536 cassette della posta. Per dire quale cassetta vuole aprire, lo Z80 "
            "usa 16 linee, ognuna accesa (1) o spenta (0): è il numero della cassetta scritto in binario. A%d è una di queste 16 linee." % n,
            "Parte dal piedino dello Z80 e arriva, con lo stesso nome, alla EEPROM (U2), alla RAM (U3) e al connettore PROG, dove la "
            "schedina programmatore può comandarlo quando ha preso il bus. Ogni volta che lo Z80 legge o scrive una casella, su "
            "queste linee c'è il suo indirizzo." + extra,
            "Questa linea «vale» %d quando è a 1 (è il bit %d dell'indirizzo). Sommando i valori delle linee accese si ottiene il "
            "numero della casella: per esempio 8000h vuol dire che è acceso solo A15. Nello schema le 16 linee viaggiano insieme in un "
            "«bus», la linea spessa con scritto A[0..15]." % (peso, n))
    for n in range(8):
        d['D%d' % n] = _rete("Bus dati, linea D%d" % n,
            "Se le linee di indirizzo dicono quale cassetta aprire, le 8 linee di dati portano quello che c'è dentro: un numero da 0 a "
            "255 (un «byte»). D%d è una di queste 8 linee. Sono linee a doppio senso: a volte parla lo Z80, a volte gli rispondono." % n,
            "Collega lo Z80 alla EEPROM, alla RAM, al 74HCT273 (U6, che con l'istruzione OUT tiene il byte per tastiera e display), "
            "al 74HCT244 (U7, che con l'istruzione IN porta qui lo stato dei tasti) e al connettore PROG.\n\n"
            "Quando lo Z80 legge, è la memoria (o U7) a mettere il byte su queste linee; quando scrive, è lo Z80. Il decodificatore "
            "U5 fa in modo che parli sempre un chip alla volta, altrimenti due chip «litigherebbero» sulla stessa linea.",
            "Questa linea vale %d quando è a 1 (bit %d del byte). Quando nessuno parla le linee di dati restano «per aria» (alta "
            "impedenza): l'emulatore li disegna in giallo quando cambiano spesso." % (2 ** n, n))
    # ------------------------------------------------------------------ segnali di controllo dello Z80
    controllo = {
        'MREQ': ("Segnale /MREQ (richiesta di memoria)",
                 "È il modo in cui lo Z80 dice «adesso parlo con la memoria». Come quando in una riunione alzi la mano per dire "
                 "che il prossimo discorso riguarda proprio te.",
                 "Lo Z80 lo porta a 0 quando sul bus indirizzi c'è l'indirizzo di una casella di memoria valida: sia quando legge "
                 "un'istruzione, sia quando legge o scrive un dato. La linea entra nel 74HCT139 (U5), che insieme ad A15 decide se "
                 "accendere la EEPROM o la RAM. Arriva anche ai connettori DEBUG e PROG.",
                 "Va a 0 anche nei cicli di «refresh» (rinfresco delle memorie dinamiche), che lo Z80 fa dopo ogni istruzione: in "
                 "quel momento però /RD e /WR restano a 1, quindi nessuna memoria parla davvero. " + BARRA),
        'IORQ': ("Segnale /IORQ (richiesta di ingresso/uscita)",
                 "È il cugino di /MREQ: invece di «parlo con la memoria» vuol dire «parlo con il mondo esterno», cioè con la tastiera "
                 "e i display.",
                 "Va a 0 solo con le istruzioni IN (leggi da una porta) e OUT (scrivi su una porta). Entra nel 74HCT139 (U5): con "
                 "IN accende il 74HCT244 che legge i tasti, con OUT dà il via al 74HCT273 che comanda righe della tastiera e "
                 "display. Arriva anche ai connettori DEBUG e PROG.",
                 "Lo Z80 lo porta a 0 anche quando risponde a un'interruzione (insieme a /M1), ma su questa scheda le interruzioni "
                 "non sono usate. Sulla schedina programmatore una resistenza lo tiene a 1 mentre lo Z80 ha lasciato il bus, così il "
                 "74HCT244 non si accende per sbaglio. " + BARRA),
        'RD': ("Segnale /RD (lettura)",
               "Vuol dire «adesso leggo»: lo Z80 sta aspettando che qualcuno gli dia un numero.",
               "Va a 0 quando lo Z80 vuole ricevere un byte sul bus dati: un'istruzione o un dato dalla memoria, oppure lo stato dei "
               "tasti con IN. Arriva al piedino /OE della EEPROM e della RAM (il permesso di parlare) e al 74HCT139, che con /IORQ "
               "ricava /IORD.",
               "Una memoria parla solo se è scelta (/ROMCS o /RAMCS a 0) e se /RD è a 0: servono tutte e due le condizioni. " + BARRA),
        'WR': ("Segnale /WR (scrittura)",
               "Vuol dire «adesso scrivo»: lo Z80 ha messo un numero sul bus dati e vuole che qualcuno lo conservi.",
               "Va a 0 quando lo Z80 scrive un byte: nella RAM (con le istruzioni che salvano in memoria) oppure sulla porta di "
               "uscita con OUT. Arriva al piedino /WE della RAM e al 74HCT139, che con /IORQ ricava /IOWR.",
               "Alla EEPROM /WR non arriva: la sua scrittura ha una linea a parte (/ROMWE), così un programma sbagliato non può "
               "cancellare il monitor. " + BARRA),
        'M1': ("Segnale /M1 (inizio di un'istruzione)",
               "È lo Z80 che dice «adesso comincio un'istruzione nuova», come chi volta pagina ad alta voce mentre legge.",
               "Va a 0 ogni volta che lo Z80 legge dalla memoria il primo byte di un'istruzione. Esce sul piedino 9 del connettore DEBUG: "
               "se lo colleghi a un analizzatore logico vedi subito dove comincia ogni istruzione. Sulla scheda non lo usa nessun chip.",
               "Nella vecchia versione della scheda questo piedino non era collegato. Le istruzioni con prefisso (CB, DD, ED, FD) fanno due cicli "
               "/M1 di fila. " + BARRA),
        'RESET': ("Segnale /RESET (ripartenza)",
                  "È il «tasto riavvia» della scheda: quando è attivo, tutto torna allo stato iniziale, come quando riaccendi un "
                  "telefono bloccato.",
                  "Finché è a 0, lo Z80 è fermo; quando torna a 1 riparte dall'indirizzo 0000h, cioè dall'inizio del monitor. Azzera "
                  "anche il 74HCT273, così righe della tastiera e linee del display partono da uno stato conosciuto.\n\n"
                  "Nasce dal circuito R10/C10 (che all'accensione aspetta un attimo) e dal tasto RESET, passa per due porte del "
                  "74HCT14 che lo rendono netto, ed esce sui connettori DEBUG e PROG.",
                  "Lo Z80 vuole che /RESET resti basso per almeno 3 colpi di clock; il circuito RC lo tiene basso per molti "
                  "millisecondi, più che abbastanza. " + BARRA),
        'HALT': ("Segnale /HALT (CPU ferma)",
                 "È la spia con cui lo Z80 dice «ho finito, sto aspettando».",
                 "Lo Z80 lo porta a 0 quando esegue l'istruzione HALT e resta fermo (in realtà continua a ripetere istruzioni «vuote» "
                 "per tenere vive le memorie). Passa per una porta del 74HCT14, che ha abbastanza forza per accendere il LED rosso "
                 "HALT, ed esce sul connettore DEBUG.",
                 "Dallo stato di HALT si esce solo con un'interruzione o con il RESET. " + BARRA),
        'INT': ("Segnale /INT (interruzione)",
                "Un'interruzione è come il campanello di casa: chi suona chiede allo Z80 di lasciare un attimo quello che sta "
                "facendo per occuparsi di lui.",
                "Su questa scheda nessuno suona questo campanello: la tastiera viene controllata dal monitor a intervalli. La "
                "resistenza R1 tiene la linea a 1, cioè «nessuno chiama».",
                "Se un giorno vorrai aggiungere un timer o un'altra periferica, questa è la linea da usare. Una linea d'ingresso lasciata "
                "senza collegamento potrebbe cambiare da sola con i disturbi: per questo c'è la resistenza. " + BARRA),
        'NMI': ("Segnale /NMI (interruzione che non si può ignorare)",
                "È un campanello d'emergenza: a differenza di /INT, lo Z80 non può fingere di non sentirlo.",
                "Qui non è usato: la resistenza R2 lo tiene a 1. Se andasse a 0, lo Z80 salterebbe all'indirizzo 0066h.",
                BARRA),
        'WAIT': ("Segnale /WAIT (aspetta)",
                 "Serve a dire allo Z80 «aspetta un attimo, non sono ancora pronto». È utile con memorie o periferiche lente.",
                 "Le memorie della scheda sono abbastanza veloci per i 4 MHz del clock, quindi non serve: la resistenza R3 lo tiene "
                 "a 1, cioè «tutto pronto».",
                 "Se fosse a 0, lo Z80 allungherebbe il ciclo in corso di un colpo di clock alla volta. " + BARRA),
        'BUSREQ': ("Segnale /BUSREQ (richiesta del bus)",
                   "È come chiedere la parola in una riunione: qualcuno dice allo Z80 «fermati un momento, adesso le linee le uso io».",
                   "Lo usa la schedina programmatore con l'ESP32: lo porta a 0 quando deve scrivere la EEPROM, oppure per un attimo "
                   "quando la scheda è collegata all'emulatore e serve leggere la RAM. Lo Z80 finisce il ciclo in corso, si stacca dalle linee e lo conferma con /BUSACK. Quando la schedina non c'è, la resistenza "
                   "R4 lo tiene a 1.",
                   "Mentre ha ceduto il bus, lo Z80 non esegue niente: il tuo programma riprende dopo, oppure il programmatore "
                   "fa un RESET per partire con il firmware nuovo. " + BARRA),
        'BUSACK': ("Segnale /BUSACK (bus ceduto)",
                   "È la risposta a /BUSREQ: lo Z80 dice «va bene, ho lasciato le linee, sono tue».",
                   "Lo Z80 lo porta a 0 dopo aver messo le sue linee di indirizzo, dati e controllo in «alta impedenza», cioè come se "
                   "non ci fossero. Va solo al connettore PROG: la schedina aspetta questo segnale prima di toccare il bus.",
                   BARRA),
    }
    for k, (t, a, b, c) in controllo.items():
        d['~{%s}' % k] = _rete(t, a, b, c)
    d['~{ROMCS}'] = _rete("Scelta della EEPROM (/ROMCS)",
        "È la «chiamata per nome» della EEPROM: quando questa linea è a 0, tocca a lei rispondere.",
        "Esce dal 74HCT139 (U5) ed entra nel piedino /CE della EEPROM. Va a 0 quando lo Z80 usa la memoria (/MREQ a 0) con un "
        "indirizzo tra 0000h e 7FFFh (A15 a 0). È qui che sta il monitor: all'accensione lo Z80 parte da 0000h, quindi la prima "
        "linea a muoversi è proprio questa.",
        "Con /ROMCS a 0 la EEPROM è sveglia, ma mette il byte sul bus solo se c'è anche /RD a 0. Quando è a 1 consuma pochissimo "
        "e non disturba il bus.")
    d['~{RAMCS}'] = _rete("Scelta della RAM (/RAMCS)",
        "È la «chiamata per nome» della RAM, la lavagna dove scrivi i tuoi programmi.",
        "Esce dal 74HCT139 (U5) ed entra nel piedino /CE della RAM. Va a 0 quando lo Z80 usa la memoria con un indirizzo tra 8000h e "
        "FFFFh (A15 a 1). Quando fai partire un tuo programma lo Z80 lo legge da qui, quindi questa linea si muove continuamente.",
        "Anche il monitor usa la RAM, in fondo (FE00h-FFFFh), per lo stack e le sue variabili: per questo /RAMCS si muove anche "
        "quando non c'è nessun tuo programma in esecuzione.")
    d['~{IORD}'] = _rete("Lettura dalla porta (/IORD)",
        "È il permesso, per il chip della tastiera, di parlare allo Z80.",
        "Esce dal 74HCT139 (U5): va a 0 quando lo Z80 esegue un'istruzione IN (/IORQ e /RD a 0 insieme). Accende il 74HCT244 (U7), "
        "che copia sul bus dati lo stato delle quattro colonne della tastiera: 0 vuol dire tasto premuto.",
        "Dura meno di un milionesimo di secondo: il tempo che basta allo Z80 per leggere il byte.")
    d['~{IOWR}'] = _rete("Scrittura sulla porta (/IOWR)",
        "È il «clic» della macchina fotografica: quando scatta, il 74HCT273 si ricorda il numero che lo Z80 gli sta mostrando.",
        "Esce dal 74HCT139 (U5): va a 0 quando lo Z80 esegue un'istruzione OUT (/IORQ e /WR a 0 insieme). Quando torna a 1, il "
        "74HCT273 (U6) «fotografa» il bus dati e tiene quel byte sulle sue uscite finché non arriva il prossimo OUT.",
        "I bit 0-4 del byte scelgono la riga della tastiera da controllare, i bit 5-7 comandano le tre linee del MAX7219 (dati, ritmo "
        "e «esegui»). Il 273 reagisce al fronte di salita del segnale, cioè all'istante in cui torna da 0 a 1.")
    d['~{ROMWE}'] = _rete("Scrittura della EEPROM (/ROMWE)",
        "È il «lucchetto» della EEPROM: finché è chiuso, il monitor non si può cancellare per sbaglio.",
        "Va al piedino /WE della EEPROM. Normalmente la resistenza R18 lo tiene a 1 e la memoria si può solo leggere. Lo porta a 0 "
        "soltanto la schedina programmatore, attraverso il connettore PROG, quando scrive un firmware nuovo.",
        "La AT28C256 scrive a pagine di 64 byte e ha anche una protezione via software (SDP): il firmware dell'ESP32 la gestisce. "
        "Sulla schedina c'è anche il ponticello JP1: se lo tagli, la linea resta sempre a 1.")
    # ------------------------------------------------------------------ tastiera
    for r in range(5):
        d['ROWQ%d' % r] = _rete("Riga %d, uscita del 74HCT273 (ROWQ%d)" % (r, r),
            "Per sapere quale tasto premi, il monitor «chiama» una riga di tasti alla volta, come un insegnante che fa l'appello "
            "fila per fila. Questa linea è la chiamata della riga %d." % r,
            "È l'uscita Q%d del 74HCT273 (U6), comandata dal bit %d dell'istruzione OUT. Quando il monitor vuole controllare la riga "
            "%d la porta a 0 e lascia le altre a 1; poi legge le colonne con IN. Passa dal diodo D%d e diventa ROW%d."
            % (r, r, r, r + 1, r),
            "Il controllo di tutte e 5 le righe richiede pochi millesimi di secondo e si ripete continuamente: per questo, con "
            "«Segnali dal vivo», vedi queste linee cambiare in fretta.")
        d['ROW%d' % r] = _rete("Riga %d della tastiera (ROW%d)" % (r, r),
            "È la linea comune a una fila di 4 tasti: tocca un lato di ciascuno.",
            "Arriva dal diodo D%d e va a un piedino dei 4 tasti della riga %d. Quando il monitor chiama questa riga la linea va a 0: se "
            "premi uno dei suoi tasti, quello 0 passa attraverso il tasto e arriva sulla colonna corrispondente." % (r + 1, r),
            "Il diodo serve se premi due tasti insieme su righe diverse: senza, una riga a 0 e una a 1 finirebbero collegate "
            "attraverso i tasti, e due uscite del 74HCT273 si metterebbero in corto.")
    for c in range(4):
        d['COL%d' % c] = _rete("Colonna %d della tastiera (COL%d)" % (c, c),
            "È la linea che «risponde all'appello»: tocca l'altro lato di 5 tasti, uno per ogni riga.",
            "La resistenza R%d lo tiene a 1. Se premi un tasto della colonna %d mentre la sua riga è chiamata (a 0), il tasto chiude "
            "il contatto e la colonna scende a 0. Il 74HCT244 (U7) porta questa linea sul bus dati come bit D%d quando lo Z80 esegue "
            "IN: il monitor capisce così riga e colonna, cioè quale tasto è." % (c + 5, c, c),
            "Dopo aver visto un tasto il monitor aspetta 10 millesimi di secondo e poi aspetta che tu lo lasci: i contatti di un "
            "pulsante «saltellano» un po', e così ogni pressione conta una volta sola.")
    # ------------------------------------------------------------------ display
    d['MAX_DIN'] = _rete("Dati per il MAX7219 (MAX_DIN)",
        "Il MAX7219 riceve i comandi «a voce», una lettera alla volta, invece che tutti insieme. Questa è la linea su cui arrivano le "
        "lettere: un bit (0 o 1) alla volta.",
        "È l'uscita Q5 del 74HCT273 (bit 5 dell'istruzione OUT). Per ogni comando il monitor manda 16 bit: 8 dicono «cosa» (per "
        "esempio «cifra 3» o «luminosità») e 8 dicono «quanto» (quali segmenti accendere, o il livello di luce).",
        "Si chiama comunicazione «seriale»: costa solo tre linee invece di sedici, ma serve più tempo. Il MAX7219 poi tiene accesi "
        "i display da solo, senza che lo Z80 debba più occuparsene.")
    d['MAX_CLK'] = _rete("Ritmo per il MAX7219 (MAX_CLK)",
        "È il «battito di mani» che dice al MAX7219 «adesso leggi il bit».",
        "È l'uscita Q6 del 74HCT273 (bit 6 dell'istruzione OUT). Il monitor mette un bit su MAX_DIN, poi porta questa linea a 1: in "
        "quell'istante il MAX7219 prende il bit. Poi lo riporta a 0 e passa al bit successivo.",
        "Il MAX7219 può ricevere fino a 10 milioni di bit al secondo; qui il ritmo è molto più lento, perché ogni bit costa allo "
        "Z80 qualche istruzione OUT.")
    d['MAX_LOAD'] = _rete("«Esegui» per il MAX7219 (MAX_LOAD)",
        "È il tasto «invio»: dopo aver ricevuto le 16 lettere del comando, il MAX7219 lo esegue.",
        "È l'uscita Q7 del 74HCT273 (bit 7 dell'istruzione OUT). Quando sale da 0 a 1, il MAX7219 esegue il comando appena ricevuto: "
        "accendere i segmenti di una cifra, cambiare la luminosità, accendersi o spegnersi.",
        "Il firmware usa anche questo per la luminosità: tieni premuto DATA per un secondo e il monitor manda il comando 0Ah con "
        "uno dei quattro livelli.")
    for s in ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'DP']:
        nome = "del punto decimale" if s == 'DP' else s
        d['SEG_' + s] = _rete("Segmento %s dei display (SEG_%s)" % (nome if s == 'DP' else s, s),
            ("È la linea che accende il puntino in basso a destra di ogni cifra." if s == 'DP' else
             "Ogni cifra è disegnata da 7 lineette, chiamate con le lettere da A a G (A in alto, poi in senso orario, G in mezzo). "
             "Questa linea accende la lineetta %s." % s),
            "Esce dal MAX7219 (U8) e arriva al segmento %s di tutte e 6 le cifre insieme. Il MAX7219 accende una cifra alla volta "
            "(linee DIG0-DIG5) e, mentre quella cifra è accesa, mette su queste linee i suoi segmenti. Poi passa alla cifra dopo, "
            "centinaia di volte al secondo: l'occhio non se ne accorge e vede tutte le cifre accese." % nome,
            "Si chiama «multiplex». Senza, servirebbero 48 linee (8 segmenti per 6 cifre) invece di 8 + 6 = 14.")
    for k in range(6):
        d['DIG%d' % k] = _rete("Cifra %d (DIG%d)" % (k + 1, k),
            "È l'interruttore generale della cifra %d: quando è attivo, quella cifra si può accendere." % (k + 1),
            "Va al piedino comune (catodo) del display DS%d. Il MAX7219 lo porta a 0 quando tocca a quella cifra: la corrente "
            "passa dalle linee dei segmenti, attraverso i LED, ed esce da qui. Poi lo rimette a 1 e passa alla cifra successiva." % (k + 1),
            "Le cifre 1-4 mostrano l'indirizzo, le cifre 5-6 il dato. Ogni cifra resta accesa circa un sesto del tempo, ma così in "
            "fretta che non si vede lo sfarfallio.")
    d['ISET'] = _rete("Corrente dei segmenti (ISET)",
        "È la «manopola» di fabbrica della luce dei display: stabilisce quanto possono essere luminosi al massimo.",
        "La resistenza R11 (62 kΩ) collegata qui decide la corrente massima che il MAX7219 manda a ogni segmento. Dentro questo "
        "limite, il firmware sceglie quattro livelli di luminosità (DATA tenuto premuto un secondo).",
        "Con 62 kΩ la corrente è circa 10 milliampere per segmento: abbastanza per vedere bene i display, senza scaldare il chip "
        "né scaricare in fretta la batteria.")
    # ------------------------------------------------------------------ clock
    d['XTAL_IN'] = _rete("Quarzo, lato ingresso (XTAL_IN)",
        "Il quarzo è come il diapason di un musicista: vibra sempre alla stessa nota. Questa è una delle sue due piste.",
        "Collega un lato del quarzo Y1 all'ingresso della porta invertitrice U9A (74HCU04) e al condensatore C13. La resistenza "
        "R16 da 1 MΩ lo collega anche all'uscita della porta, così il circuito parte da solo all'accensione.",
        "Su questa pista c'è un'onda quasi a forma di sinusoide, piccola e delicata: anche toccarla con la sonda dell'oscilloscopio "
        "può spostare un po' la frequenza.")
    d['XTAL_OUT'] = _rete("Quarzo, lato uscita (XTAL_OUT)",
        "È l'altra pista del quarzo, quella da cui riceve la «spinta» per continuare a vibrare.",
        "Collega l'altro lato del quarzo al condensatore C14 e, attraverso la resistenza R17, all'uscita della porta U9A. Ad ogni "
        "giro la porta dà una piccola spinta e il quarzo, come un'altalena, oscilla sempre allo stesso ritmo: 4 milioni di volte al "
        "secondo.",
        "R17 limita la spinta, così il cristallo non si affatica. Questo schema si chiama oscillatore «Pierce».")
    d['OSC_OUT'] = _rete("Uscita dell'oscillatore (OSC_OUT)",
        "Qui il battito del quarzo diventa un segnale vero e proprio, ma ancora un po' «tondo».",
        "È l'uscita della porta U9A: un'onda a 4 MHz con i fianchi un po' smussati. Entra in una porta del 74HCT14 (U4), che la "
        "rende perfettamente quadrata.",
        "Il 74HCU04 è la versione «non bufferizzata» (la U nel nome): amplifica in modo più dolce ed è quella adatta ai quarzi.")
    d['CLK_BUF'] = _rete("Clock squadrato (CLK_BUF)",
        "È il battito della scheda già pulito, prima dell'ultimo passaggio.",
        "Esce dalla porta del 74HCT14 (U4) che ha squadrato l'onda: sale e scende in pochi miliardesimi di secondo. Passa per la "
        "resistenza R9 e diventa CLK.",
        "Il «trigger di Schmitt» del 74HCT14 cambia stato solo quando il segnale supera una soglia ben precisa, così piccoli "
        "disturbi non creano battiti doppi.")
    d['CLK'] = _rete("Clock dello Z80 (CLK)",
        "È il cuore che batte: a ogni battito lo Z80 fa un piccolo passo del suo lavoro. Qui batte 4 milioni di volte al secondo.",
        "Arriva al piedino 6 dello Z80 ed esce anche sul connettore DEBUG. Ogni istruzione dura da 4 a una ventina di battiti, "
        "quindi lo Z80 esegue circa un milione di istruzioni al secondo.",
        "La resistenza R9 da 33 Ω addolcisce un po' i fronti, così il segnale non «rimbalza» sulle linee. Nell'analizzatore logico "
        "dell'emulatore ogni colonna è un colpo di clock (250 miliardesimi di secondo).")
    # ------------------------------------------------------------------ reset e LED
    d['RST_RC'] = _rete("Reset lento (RST_RC)",
        "È il «conto alla rovescia» dell'accensione: aspetta che tutto sia pronto prima di dare il via allo Z80.",
        "All'accensione il condensatore C10 si carica piano attraverso R10: per circa un decimo di secondo questa pista resta bassa "
        "e la scheda resta in reset. Il tasto RESET lo collega a massa e lo svuota di colpo. Arriva anche al connettore PROG: "
        "la schedina programmatore lo usa per far ripartire lo Z80 dopo aver scritto la EEPROM.",
        "Il diodo D6 svuota C10 quando togli la corrente, così anche uno spegni-riaccendi veloce fa un reset pulito.")
    d['RST_INV'] = _rete("Reset rovesciato (RST_INV)",
        "È il passaggio intermedio del reset: il segnale lento viene reso netto.",
        "Esce dalla prima porta del 74HCT14 (U4): è RST_RC rovesciato (1 quando il reset è attivo) e con fronti puliti. Una seconda "
        "porta lo rovescia ancora e diventa /RESET, che va a Z80 e 74HCT273.",
        "Senza il trigger di Schmitt, la tensione che sale piano su C10 farebbe esitare lo Z80 tra «reset» e «via» per qualche "
        "istante.")
    d['HALT_DRV'] = _rete("Comando del LED HALT (HALT_DRV)",
        "È la linea che accende la spia rossa quando lo Z80 si ferma.",
        "Esce dalla porta del 74HCT14 (U4) che riceve /HALT: quando lo Z80 si ferma, questa uscita va a 1 e manda corrente al LED "
        "attraverso R15.",
        "Il piedino /HALT dello Z80 non ha abbastanza forza per accendere un LED: la porta fa da «muscolo».")
    d['HALT_LED_A'] = _rete("LED HALT (HALT_LED_A)",
        "È il tratto di pista tra la resistenza e la spia rossa.",
        "Collega la resistenza R15 al piedino + (anodo) del LED rosso HALT. R15 limita la corrente a qualche milliampere.",
        "Senza la resistenza il LED prenderebbe tutta la corrente che può e si brucerebbe in un attimo.")
    d['PWR_LED_A'] = _rete("LED di accensione (PWR_LED_A)",
        "È il tratto di pista tra la resistenza e la spia verde.",
        "Collega R14 al piedino + del LED verde PWR, che è acceso sempre quando la scheda riceve i 5 volt.",
        "Se il LED verde non si accende, il primo controllo è l'alimentazione: batteria carica, interruttore acceso, connettore "
        "PROG ben innestato.")
    # ------------------------------------------------------------------ alimentazione
    d['VBUS'] = _rete("5 V dalla presa USB-C (VBUS)",
        "È la pista dell'energia che entrerebbe dalla presa USB-C della scheda principale.",
        "Va dalla presa J1 al fusibile F1. Normalmente J1 non si monta (la corrente arriva dalla batteria della schedina), quindi "
        "questa pista resta senza tensione. Se un giorno saldi J1, la scheda principale funziona anche da sola con un caricatore "
        "da telefono.",
        "Meglio non usare insieme J1 e la batteria accesa: una sola alimentazione alla volta.")
    d['CC1'] = _rete("Piedino CC1 della USB-C",
        "È la pista con cui la scheda si presenta al caricatore USB-C.",
        "La resistenza R12 da 5,1 kΩ lo collega a massa. Il caricatore la «sente» e capisce che c'è un dispositivo che vuole i 5 "
        "volt: solo allora accende l'uscita.",
        "È una regola dello standard USB-C: senza questa resistenza molti caricatori non danno corrente.")
    d['CC2'] = _rete("Piedino CC2 della USB-C",
        "È il gemello di CC1, per quando la spina è infilata girata.",
        "La resistenza R13 da 5,1 kΩ fa lo stesso lavoro di R12: la spina USB-C si infila in tutti e due i versi, e a seconda del "
        "verso il caricatore usa CC1 o CC2.",
        None)
    d['+5V'] = _rete("Alimentazione +5 V",
        "È il «tubo dell'acqua» di tutta la scheda: porta l'energia a ogni chip, ai display e ai LED.",
        "Arriva dalla schedina programmatore (batteria, interruttore, ponticello JP2) attraverso il connettore PROG. In alternativa può "
        "arrivare dalla presa USB-C J1, ma solo se non usi la batteria: mai tutte e due insieme. Accanto a ogni chip c'è un condensatore da 100 nF che fa da piccola riserva.",
        "La maggior parte della corrente la usano i display: abbassare la luminosità dal firmware allunga la durata della "
        "batteria.")
    d['GND'] = _rete("Massa (GND)",
        "È il «pavimento» elettrico: il punto a 0 volt da cui si misurano tutte le altre tensioni. La corrente parte dai 5 volt, "
        "fa il suo lavoro e torna qui.",
        "Ogni chip ha un piedino collegato a massa. Nello schema la massa è disegnata con un simbolo a righe in tanti punti, ma è "
        "tutta la stessa pista: sulla scheda è quasi tutto un piano di rame sul lato inferiore.",
        "Un piano di massa largo tiene bassi i disturbi: le correnti tornano per la strada più corta.")
    return d


def reti_programmatore():
    d = {}
    for n in range(16):
        d['A%d' % n] = _rete("Bus indirizzi, linea A%d" % n,
            "È la stessa linea A%d della scheda principale, che arriva qui attraverso il connettore. Con questa e le altre 15 il "
            "programmatore sceglie la casella della EEPROM da scrivere." % n,
            "Lo comanda U2 (il primo MCP23S17), ma solo dopo che lo Z80 ha ceduto il bus (/BUSACK a 0). Il resto del tempo le "
            "uscite di U2 sono spente e la linea è tutta dello Z80.",
            "L'ESP32 manda a U2 l'indirizzo con due byte sul bus SPI; U2 lo mette sui suoi 16 piedini in pochi milionesimi di "
            "secondo.")
    for n in range(8):
        d['D%d' % n] = _rete("Bus dati, linea D%d" % n,
            "È la stessa linea D%d della scheda principale: porta il byte da scrivere nella EEPROM." % n,
            "Lo comanda U3 (il secondo MCP23S17). Durante la scrittura U3 mette qui il byte; poi rilegge la casella per controllare "
            "che sia stato scritto bene.",
            "Le 8 linee di dati sono sulla porta A di U3, i segnali di controllo sulla porta B.")
    for k, desc in {'MREQ': "richiesta di memoria", 'RD': "lettura", 'WR': "scrittura", 'IORQ': "richiesta di ingresso/uscita"}.items():
        d['~{%s}' % k] = _rete("Segnale /%s (%s)" % (k, desc),
            "È lo stesso segnale /%s della scheda principale." % k,
            "Mentre il programmatore scrive o legge la EEPROM lo comanda U3, come farebbe lo Z80. Il resto del tempo le uscite di U3 "
            "sono spente e una delle resistenze di RN1 tiene la linea a 1, cioè «a riposo».",
            "Le resistenze servono nel breve momento tra il «ti cedo il bus» dello Z80 e l'accensione delle uscite di U3: senza, la "
            "linea resterebbe per aria e qualche chip della principale potrebbe attivarsi per sbaglio.")
    d['~{BUSREQ}'] = _rete("Richiesta del bus (/BUSREQ)",
        "È la «mano alzata» del programmatore: chiede allo Z80 di lasciargli le linee.",
        "U3 lo porta a 0 quando deve scrivere la EEPROM o scambiare dati con l'emulatore attraverso la RAM. Lo Z80 finisce l'istruzione in corso e risponde con /BUSACK.",
        "Sulla scheda principale la resistenza R4 lo tiene a 1 quando il programmatore non lo usa.")
    d['~{BUSACK}'] = _rete("Risposta dello Z80 (/BUSACK)",
        "È il «prego, tocca a te» dello Z80.",
        "Lo Z80 lo porta a 0 quando ha staccato le sue linee. U3 lo legge e solo allora il programmatore accende le sue uscite su "
        "indirizzi, dati e comandi.",
        "Se non arriva entro 0,2 secondi, il firmware rinuncia e scrive l'errore nella pagina web.")
    d['~{ROMWE}'] = _rete("Scrittura della EEPROM (/ROMWE)",
        "È la chiave del «lucchetto» della EEPROM.",
        "Arriva al piedino /WE della EEPROM sulla scheda principale. Il programmatore lo porta a 0 per un attimo per ogni byte da "
        "scrivere. Passa dal ponticello JP1: se tagli il filo del ponticello la EEPROM resta protetta.",
        "Dopo una pagina di 64 byte la EEPROM lavora da sola per qualche millesimo di secondo; il firmware aspetta e poi controlla.")
    d['WE_OUT'] = _rete("Uscita di scrittura di U3 (WE_OUT)",
        "È il comando di scrittura, prima del ponticello di sicurezza.",
        "Esce da U3 e va al ponticello JP1; dopo il ponticello diventa /ROMWE.",
        None)
    d['RST_RC'] = _rete("Reset della scheda principale (RST_RC)",
        "È la stessa pista del tasto RESET della scheda principale.",
        "Quando ha finito di scrivere, il programmatore lo porta a 0 per un attimo: è come premere RESET, e lo Z80 riparte con il "
        "firmware nuovo.",
        "Passa dalla resistenza R5, così U3 non deve svuotare di colpo il condensatore C10 della principale.")
    d['RST_OUT'] = _rete("Uscita di reset di U3 (RST_OUT)",
        "È il «dito» che preme RESET, prima della resistenza.",
        "Esce da U3 e, attraverso R5 da 330 Ω, va a RST_RC.",
        None)
    spi = {'SCK': ("il ritmo", "Ogni volta che sale, gli espansori leggono un bit."),
           'MOSI': ("i dati verso gli espansori", "Porta i comandi e i byte dall'ESP32 agli MCP23S17, un bit alla volta."),
           'CS1': ("la «chiamata» di U2", "Quando è a 0, U2 ascolta; U3 ignora tutto."),
           'CS2': ("la «chiamata» di U3", "Quando è a 0, U3 ascolta; U2 ignora tutto.")}
    for k, (cosa, dett) in spi.items():
        res = {'SCK': 'R10', 'MOSI': 'R11', 'CS1': 'R12', 'CS2': 'R13'}[k]
        d['%s_3V3' % k] = _rete("%s a 3,3 V" % k,
            "È una delle quattro linee con cui l'ESP32 «parla» agli espansori: porta %s. Qui è ancora alla tensione dell'ESP32, 3,3 volt." % cosa,
            "Esce dallo XIAO e arriva alla resistenza %s, che sta subito prima del traduttore U4. " % res + dett,
            "Il bus si chiama SPI: è veloce (qui alcuni milioni di bit al secondo) e serve per scrivere la EEPROM in pochi secondi.")
        d['%s_U4' % k] = _rete("%s all'ingresso di U4" % k,
            "È lo stesso segnale %s, dopo la resistenza %s." % (k, res),
            "Va dalla resistenza %s all'ingresso del traduttore U4 (74HCT125), che lo ripete a 5 volt. " % res + dett,
            "La resistenza serve quando il trainer è spento e lo XIAO è acceso dal suo cavo USB: ferma la corrente che entrerebbe in U4.")
        d['%s_5V' % k] = _rete("%s a 5 V" % k,
            "È lo stesso segnale %s, «alzato» a 5 volt." % k,
            "Esce da U4 e va ai due MCP23S17. " + dett,
            None)
    d['MISO_5V'] = _rete("MISO a 5 V",
        "È la linea su cui gli espansori «rispondono» all'ESP32.",
        "Esce dagli MCP23S17 a 5 volt, per esempio quando il programmatore rilegge la EEPROM per controllarla. Va al partitore R3/R4.",
        "Parla solo l'espansore che ha il suo CS a 0: l'altro lascia la linea libera.")
    d['MISO_3V3'] = _rete("MISO a 3,3 V",
        "È la risposta degli espansori, abbassata a una tensione che l'ESP32 sopporta.",
        "Le resistenze R3 e R4 dividono i 5 volt: allo XIAO arrivano circa 3,3 volt, sul piedino D1.",
        "Un ingresso dell'ESP32 a 5 volt potrebbe rovinarsi col tempo: due resistenze bastano a evitarlo.")
    d['5V_XIAO'] = _rete("5 V dello XIAO",
        "È l'alimentazione privata dello XIAO.",
        "Sono i 5 volt dopo un diodo solo: D4 quando la scheda va a batteria, D1 quando è alimentata dalla presa della principale. C5 da "
        "47 µF è la riserva per i picchi di corrente del Wi-Fi.",
        "I due diodi impediscono che, collegando lo XIAO al computer con il suo cavo, il computer alimenti tutta la scheda.")
    d['+3V3'] = _rete("3,3 V dello XIAO",
        "È la tensione «bassa» con cui lavora l'ESP32.",
        "La produce il regolatore dentro lo XIAO a partire dai suoi 5 volt. Alimenta il lato a 3,3 V dei segnali.",
        None)
    d['+5V'] = _rete("Alimentazione +5 V",
        "È il «tubo dell'acqua» comune alle due schede.",
        "Nasce dalla batteria: U5 alza la tensione a 5 volt, poi passa per l'interruttore (J4) e il ponticello JP2. Da qui va alla scheda "
        "principale attraverso il connettore e alimenta anche gli espansori. Lo XIAO ha il suo diodo, D4, che parte subito dopo l'interruttore.",
        "Con l'interruttore spento questa pista resta a 0 volt, ma la batteria si ricarica lo stesso se colleghi il cavo USB-C.")
    d['GND'] = _rete("Massa (GND)",
        "È il «pavimento» elettrico, a 0 volt, comune a tutte e due le schede.",
        "Ci sono collegati il − della batteria, tutti i chip e molti piedini del connettore, che si alternano ai segnali.",
        None)
    d['VBUS_J3'] = _rete("5 V dal connettore USB IN (VBUS_J3)",
        "È l'energia che arriva dal caricatore del telefono, collegato alla presa USB-C al centro della parete davanti del case, prima del fusibile.",
        "Va dal piedino 1 del connettore J3 al fusibile F1. È un tratto cortissimo: il fusibile sta subito dopo il connettore, così "
        "protegge tutto quello che viene dopo.",
        "Qui il rame è una zona larga, non una pista sottile, perché durante la ricarica passano circa 2 A.")
    d['LED_CARICA'] = _rete("Pista tra R9 e il LED di ricarica (LED_CARICA)",
        "È il pezzetto di pista che porta la corrente, già «frenata» da R9, al LED D3.",
        "Va da R9 al forellino 1 di J6 e da lì, con un filo, alla gamba lunga del LED nel case. Con il caricatore collegato qui ci "
        "sono circa 2 volt e il LED è acceso.",
        None)
    d['VBUS_IN'] = _rete("5 V del caricatore (VBUS_IN)",
        "È l'energia del caricatore, dopo il fusibile F1.",
        "Esce dal fusibile F1, passa accanto a D5, R14 e C12, che tagliano e smorzano i picchi, ed entra nel piedino VIN di U5, che la usa per ricaricare la batteria (e intanto "
        "alimentare la scheda, se è accesa).",
        "Mentre carica, U5 si regola da solo e si ferma quando la pila è piena (4,2 volt).")
    d['VBAT_J2'] = _rete("+ della pila, prima del fusibile (VBAT_J2)",
        "È il + della pila 18650, così come arriva dai cavetti.",
        "Va dal piedino 1 del connettore J2 al fusibile F2, che sta subito accanto.",
        "Se c'è un corto dopo F2, su questo tratto resta la tensione della pila ma la corrente viene quasi bloccata.")
    d['VBAT_F'] = _rete("+ della pila, dopo il fusibile (VBAT_F)",
        "È il + della pila 18650, tra il fusibile F2 e il transistor Q2.",
        "Va da F2 a Q2, che lo lascia passare verso il chip U5 solo se la pila è messa nel verso giusto.",
        "Con la pila girata qui ci sarebbe una tensione negativa: Q2 resta chiuso e la ferma.")
    d['VBAT'] = _rete("Batteria (VBAT)",
        "È il + della pila 18650, dopo il fusibile F2 e il transistor di protezione Q2.",
        "Va da Q2 al piedino BAT di U5 e al partitore R6/R7 che misura la carica. R15 e C14 smorzano le oscillazioni. La tensione va da circa 3,0 volt "
        "(scarica) a 4,2 volt (carica).",
        "Usa una 18650 «protetta»: ha dentro un piccolo circuito che la stacca se si scarica troppo o va in corto.")
    d['SW_L'] = _rete("Interruttore interno di U5 (SW_L)",
        "È il punto in cui U5 «pompa» l'energia per alzare la tensione.",
        "Qui U5 collega e stacca la bobina L1 circa mezzo milione di volte al secondo. A ogni colpo la bobina accumula energia e "
        "poi la spinge verso l'uscita a una tensione più alta: così dai 3,7 volt della batteria si ottengono 5 volt.",
        "È una pista «rumorosa»: sulla scheda è corta e lontana dai segnali delicati.")
    d['VOUT_BAT'] = _rete("5 V della batteria (VOUT_BAT)",
        "Sono i 5 volt appena usciti dall'alzatensione.",
        "È l'uscita di U5, livellata dai tre condensatori C8-C10 da 22 µF e dal piccolo C13. Va all'interruttore tramite il connettore J4.",
        None)
    d['VOUT_ON'] = _rete("5 V dopo l'interruttore (VOUT_ON)",
        "Sono i 5 volt che passano solo se l'interruttore è acceso.",
        "Tornano dall'interruttore sul connettore J4 e prendono due strade: il ponticello JP2, che li porta alla pista +5V di tutte e due le schede, e il "
        "diodo D4, che li porta dritti allo XIAO.",
        None)
    d['BAT_ADC'] = _rete("Misura della batteria (BAT_ADC)",
        "È la pista con cui lo XIAO «guarda» quanto è carica la batteria.",
        "R6 e R7 dimezzano la tensione della pila (al massimo 2,1 volt) e C11 la tiene ferma. Lo XIAO la legge sul piedino D2 e la "
        "pagina web mostra la percentuale.",
        "La tensione di una pila al litio scende poco per gran parte della scarica: la percentuale è una stima, più precisa quando "
        "la batteria è quasi piena o quasi vuota.")
    d['KEY'] = _rete("Tasto KEY di U5",
        "È il «tasto di accensione» del chip della batteria, come quello di un power bank.",
        "Portarlo a 0 per un attimo equivale a premere il tasto. Lo fa il transistor Q1, comandato dallo XIAO: una pressione ogni 20 "
        "secondi tiene accesa l'uscita anche quando la scheda consuma poco; una pressione più lunga di 2 secondi la spegne.",
        "Su J5 c'è un pulsante vero, sulla parete davanti del case, che fa la stessa cosa: serve per accendere quando lo XIAO è senza "
        "corrente.")
    d['VBUS_RC'] = _rete("Punto in mezzo allo smorzatore USB (VBUS_RC)",
        "È il pezzetto di pista tra la resistenza R14 e il condensatore C12.",
        "Collega solo questi due pezzi. Quando infili il cavo, qui passa la corrente che altrimenti farebbe rimbalzare la tensione "
        "del caricatore; dopo un attimo resta fermo a 5 volt.",
        None)
    d['VBAT_RC'] = _rete("Punto in mezzo allo smorzatore della batteria (VBAT_RC)",
        "È il pezzetto di pista tra la resistenza R15 e il condensatore C14.",
        "Collega solo questi due pezzi e raccoglie le oscillazioni che arrivano dai fili della pila. A riposo ha la stessa tensione "
        "della batteria.",
        None)
    d['KEY_CTL'] = _rete("Comando di Q1 (KEY_CTL)",
        "È la linea con cui lo XIAO «preme» il tasto KEY.",
        "Esce dal piedino D5 dello XIAO e va al gate di Q1: quando è a 1, Q1 conduce e collega KEY a massa. R8 lo tiene a 0 finché "
        "lo XIAO non è pronto.",
        None)
    return d
