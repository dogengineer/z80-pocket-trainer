# Descrizioni dei componenti per la scheda «Circuito scheda» dell'emulatore.
# Ogni voce: riferimento -> (nome breve, spiegazione).
# La spiegazione è scritta per chi non sa nulla di elettronica. È divisa in tre parti:
#   «In parole semplici» (un paragone con cose di tutti i giorni), «Cosa fa sulla scheda»,
#   «Per i curiosi» (i dettagli tecnici). I paragrafi sono separati da una riga vuota;
#   un paragrafo che comincia con «## » è un titoletto.

TASTI = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'A', 'B', 'C', 'D', 'E', 'F', 'ADDR', 'DATA', 'NEXT', 'RUN']
FUNZIONE_TASTO = {
    'ADDR': ("Premi ADDR quando vuoi dire alla scheda «adesso ti scrivo un indirizzo», cioè il numero della casella di memoria che vuoi "
             "guardare o cambiare. Le cifre che premi dopo compaiono sui quattro display di sinistra."),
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


def principale():
    d = {}
    # ---------------------------------------------------------------- integrati
    d['U1'] = voce("CPU Zilog Z80 (il «cervello», 40 piedini)",
        "È il cervello della scheda, come il processore di un computer ma molto più semplice: lo stesso tipo di chip che c'era nei "
        "computer di casa degli anni '80. Da solo non sa fare niente: legge dalla memoria un'istruzione alla volta («somma questi due "
        "numeri», «salta più avanti», «scrivi questo numero sul display») e la esegue, milioni di volte al secondo.",
        "Tutti gli altri chip lavorano per lui. Per parlare con la memoria usa due gruppi di fili chiamati «bus»: 16 fili di indirizzo "
        "(A0-A15), con cui sceglie quale casella di memoria vuole (ce ne sono 65.536), e 8 fili di dati (D0-D7), su cui viaggia il "
        "numero letto o scritto.\n\n"
        "Altri fili servono ad avvisare gli altri chip di cosa sta facendo: /MREQ vuol dire «sto usando la memoria», /IORQ «sto parlando "
        "con la tastiera o i display», /RD «sto leggendo», /WR «sto scrivendo». La barra davanti al nome indica che il segnale «vale» "
        "quando il filo è a 0 volt, cioè spento.\n\n"
        "Il ritmo glielo dà il clock, un segnale che batte 4 milioni di volte al secondo (piedino 6). Il tasto RESET lo fa ripartire "
        "dall'inizio, e il LED HALT si accende quando si ferma ad aspettare.",
        "Ogni istruzione dura da 4 a una ventina di colpi di clock. Nella rev. B i piedini /BUSREQ e /BUSACK servono al programmatore "
        "ESP32: quando lui chiede il bus, lo Z80 finisce l'istruzione, si ferma e «stacca» i suoi fili, così la schedina può scrivere la "
        "EEPROM senza litigare con la CPU.")
    d['U2'] = voce("EEPROM AT28C256 (32 KB, la memoria del programma di base)",
        "È come una chiavetta USB piccolissima: conserva le informazioni anche quando togli la corrente. Dentro c'è il «monitor», il "
        "programma che fa funzionare la scheda appena la accendi.",
        "Il monitor legge la tastiera, scrive sui display, ti fa scrivere i tuoi programmi e li esegue. Senza questo chip la scheda "
        "si accenderebbe ma non farebbe niente.\n\n"
        "Lo Z80 la vede nella prima metà della memoria (indirizzi da 0000h a 7FFFh). Quando si accende parte proprio dall'indirizzo "
        "0000h, cioè dall'inizio di questo chip. Il chip risponde solo quando il decodificatore U5 lo sceglie (filo /ROMCS) e lo Z80 sta "
        "leggendo (filo /RD).",
        "Nella rev. B il piedino di scrittura /WE non è più fisso: arriva al connettore PROG, così la schedina con l'ESP32 può "
        "riscrivere il monitor senza togliere il chip dallo zoccolo. Quando la schedina non c'è, la resistenza R18 tiene /WE alto e la "
        "memoria è protetta: nessuno può scriverci per sbaglio.")
    d['U3'] = voce("RAM statica AS6C62256 (32 KB, la memoria di lavoro)",
        "È la «lavagna» della scheda: ci si scrive e si cancella velocissimo, ma quando togli la corrente si svuota tutta. È come la "
        "RAM di un computer.",
        "Qui finiscono i programmi che scrivi con la tastiera, e qui lo Z80 tiene i numeri su cui sta lavorando. Lo Z80 la vede nella "
        "seconda metà della memoria (indirizzi da 8000h a FFFFh): il decodificatore U5 la sceglie quando il filo di indirizzo A15 è a 1.\n\n"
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
        "La prima metà sceglie la memoria: se lo Z80 vuole la memoria e il filo A15 è a 0 attiva la EEPROM (filo /ROMCS), se A15 è a 1 "
        "attiva la RAM (filo /RAMCS). Così la EEPROM sta nella prima metà degli indirizzi e la RAM nella seconda.\n\n"
        "La seconda metà sceglie le «porte» verso il mondo esterno: se lo Z80 scrive (istruzione OUT) dà il via a U6, che comanda "
        "tastiera e display; se legge (istruzione IN) accende U7, che porta allo Z80 lo stato dei tasti.",
        "Il nome «2 su 4» vuol dire che con 2 fili di ingresso sceglie una tra 4 uscite. Alcune uscite non servono e sono lasciate libere "
        "(la croce blu nello schema).")
    d['U6'] = voce("74HCT273: porta di uscita a 8 bit (comanda tastiera e display)",
        "È come una fila di 8 interruttori che lo Z80 può accendere e spegnere con un comando, e che restano nella posizione scelta "
        "finché non arriva il comando successivo.",
        "Quando il programma esegue un'istruzione OUT, il numero che lo Z80 mette sul bus viene «fotografato» qui e resta fermo sulle "
        "uscite.\n\n"
        "Cinque uscite (Q0-Q4) scelgono quale riga della tastiera controllare. Le altre tre parlano con il MAX7219 dei display: il monitor "
        "le accende e spegne una alla volta per mandargli i comandi, un bit dopo l'altro.\n\n"
        "Quando premi RESET tutte le uscite tornano a 0.",
        "Il dato viene memorizzato sul fronte di salita di /IOWR, cioè nell'istante in cui il segnale passa da 0 a 1. Dentro ci sono "
        "otto «flip-flop», le memorie elettroniche più piccole che esistano: un bit ciascuno.")
    d['U7'] = voce("74HCT244: la «porta» che legge la tastiera",
        "È come un cancello tra la tastiera e il bus dei dati. Di solito è chiuso, così la tastiera non disturba gli altri chip. Si "
        "apre solo per un attimo, quando lo Z80 chiede di leggere i tasti.",
        "Quando il programma esegue un'istruzione IN, il vigile U5 apre questo cancello e i quattro fili delle colonne della tastiera "
        "arrivano allo Z80 sui fili di dati D0-D3.\n\n"
        "Se nella riga scelta da U6 c'è un tasto premuto, la sua colonna è a 0: così il monitor capisce quale tasto hai premuto.",
        "Le uscite di questo chip hanno «tre stati»: 0, 1 oppure «scollegato». Il terzo stato è il trucco che permette a tanti chip di "
        "stare sugli stessi fili del bus senza fare cortocircuito. Gli ingressi che non servono sono collegati a massa, così sul bus "
        "arrivano sempre degli zeri al posto delle colonne mancanti.")
    d['U8'] = voce("MAX7219: il chip che accende i display",
        "È un aiutante specializzato: lo Z80 gli dice cosa mostrare e lui si occupa di tenere accesi i sei display, così la CPU è libera "
        "di fare altro.",
        "Accende i display uno alla volta, velocissimo, centinaia di volte al secondo: l'occhio non se ne accorge e li vede tutti accesi "
        "insieme. Si chiama «multiplexing» ed è lo stesso trucco dei vecchi tabelloni luminosi.\n\n"
        "Riceve i comandi su tre fili (DIN, CLK e LOAD) che arrivano dalla porta di uscita U6. Per ogni cifra il monitor gli manda 16 "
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
            "Tutti e sei i display hanno i segmenti collegati insieme (i fili SEG_A ... SEG_DP). Il MAX7219 sceglie quale display "
            "accendere attivando il suo filo comune (DIG%d)." % (cifra, i - 1),
            "È un display «a catodo comune»: tutti i LED dei segmenti hanno un piedino in comune che va verso massa. Sulla scheda i "
            "display stanno su due file di prese alte 8,5 mm, così la loro faccia arriva a filo del coperchio del case.")
    # ---------------------------------------------------------------- connettori
    d['J1'] = voce("Presa USB-C (solo alimentazione)",
        "È la presa da cui la scheda prende la corrente, come un telefono. Va bene il caricatore del telefono oppure una porta USB del "
        "computer.",
        "Da qui entrano i 5 volt che alimentano tutta la scheda. I fili dei dati USB non sono collegati: la scheda non parla con il "
        "computer attraverso questa presa, la usa solo per alimentarsi.\n\n"
        "Subito dopo la presa ci sono il fusibile F1, che protegge da guasti, e i condensatori C11 e C12, che tengono la tensione "
        "pulita e stabile.",
        "Le resistenze R12 e R13 sui piedini CC1 e CC2 dicono al caricatore «sono un dispositivo, dammi 5 V»: senza di loro molti "
        "caricatori USB-C non darebbero corrente. La calza metallica della presa (SHIELD) è collegata a massa.")
    d['J2'] = voce("Connettore DEBUG (8 piedini)",
        "È una fila di piedini dove puoi attaccare uno strumento di misura per «spiare» cosa succede dentro la scheda mentre lavora.",
        "Porta fuori i segnali più interessanti: massa, clock, /MREQ, /IORQ, /RD, /WR, /HALT e /RESET. Con un oscilloscopio o un "
        "analizzatore logico (ce ne sono di economici da pochi euro) puoi vedere davvero gli stessi cicli che l'emulatore disegna "
        "nella modalità didattica.",
        "Non serve per far funzionare la scheda: se non ci colleghi niente, resta lì senza fare nulla.")
    d['J3'] = voce("Connettore PROG 2 x 20 (rev. B, sotto la scheda)",
        "È la «presa» dove si innesta, da sotto, la schedina programmatore con l'ESP32: permette di riscrivere il programma della "
        "scheda via Wi-Fi, senza togliere chip.",
        "È saldato dal lato delle saldature, rivolto verso il basso. Porta alla schedina tutti i fili del bus dello Z80 (indirizzi "
        "A0-A15 e dati D0-D7), i segnali di controllo (/MREQ, /RD, /WR, /IORQ), /BUSREQ e /BUSACK per chiedere il bus alla CPU, il filo "
        "di scrittura della EEPROM, il nodo del RESET e i 5 volt.\n\n"
        "Se la schedina non c'è, non fa niente: la scheda funziona esattamente come la rev. A.",
        "Molti piedini sono di massa e si alternano ai segnali: aiuta a tenere i segnali puliti su una connessione così lunga.")
    # ---------------------------------------------------------------- resistenze
    pullup = {'R1': ('/INT', "la richiesta di interruzione (un modo per «chiamare» la CPU)"),
              'R2': ('/NMI', "l'interruzione che non si può ignorare"),
              'R3': ('/WAIT', "la richiesta di aspettare (per memorie lente)"),
              'R4': ('/BUSREQ', "la richiesta del bus da parte di un altro dispositivo")}
    for r, (seg, cosa) in pullup.items():
        sch = ("Tiene il filo %s dello Z80 a 5 volt, cioè «a riposo». Questo ingresso serve per %s, ma nessun chip della scheda lo usa. "
               "Lasciato scollegato potrebbe captare disturbi come un'antenna e far fare cose strane alla CPU." % (seg, cosa))
        if r == 'R4':
            sch += ("\n\nNella rev. B /BUSREQ arriva anche al connettore PROG: quando la schedina programmatore lo porta a 0 volt, lo Z80 "
                    "si ferma e le lascia il bus. Quando la schedina ha finito, R4 lo riporta a 5 volt e lo Z80 riprende.")
        d[r] = voce("Resistenza 10 kΩ che tiene a riposo %s" % seg,
            "Una resistenza è un componente che «frena» la corrente. Questa, chiamata «pull-up» (tira su), tiene un filo a 5 volt "
            "quando nessuno lo comanda, come una molla che tiene chiusa una porta.",
            sch,
            "10 kΩ (diecimila ohm) è abbastanza da tenere il filo alto, ma abbastanza poco forte da lasciare che un altro chip lo "
            "porti a 0 senza fatica. Le strisce colorate sul corpo indicano il valore.")
    for k, r in enumerate(['R5', 'R6', 'R7', 'R8']):
        d[r] = voce("Resistenza 10 kΩ della colonna %d della tastiera" % k,
            "È una resistenza «pull-up»: tiene un filo a 5 volt quando nessun tasto lo tocca, come una molla che riporta su un "
            "interruttore.",
            "Tiene a 5 volt il filo della colonna %d (COL%d). Il monitor mette a 0 volt una riga di tasti alla volta: se premi un tasto "
            "di quella riga e di questa colonna, il tasto collega i due fili e la colonna scende a 0. Il chip U7 porta questa "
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
    d['R12'] = voce("Resistenza 5,1 kΩ su CC1 della USB-C",
        "È il «biglietto da visita» della scheda per il caricatore USB-C.",
        "Collega a massa il piedino CC1 della presa USB-C. Il caricatore la «sente» e capisce che dall'altra parte c'è un dispositivo "
        "che vuole i 5 volt: solo allora accende l'uscita.",
        "È il valore stabilito dallo standard USB-C per i dispositivi che ricevono corrente.")
    d['R13'] = voce("Resistenza 5,1 kΩ su CC2 della USB-C",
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
        "filtra i disturbi che arrivano dal cavo USB.",
        "È «elettrolitico» e ha un verso: la gamba + va verso i 5 volt (sul corpo c'è una striscia dalla parte del −). Se lo monti "
        "al contrario si rovina.")
    d['C12'] = voce("Condensatore 1 µF di filtro",
        "Aiuta C11 a tenere pulita la corrente che alimenta la scheda.",
        "C11 è bravo con i disturbi lenti, questo con quelli veloci: insieme tengono i 5 volt stabili.",
        "È un condensatore ceramico: non ha verso, si può montare come si vuole.")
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
        "Si accende appena la scheda riceve corrente dalla presa USB-C. La resistenza R14 lo protegge.",
        "LED vuol dire «diodo che emette luce»: anche lui lascia passare la corrente in un solo verso. La gamba più lunga è il +.")
    d['L2'] = voce("LED rosso HALT",
        "È una spia: si accende quando lo Z80 si è fermato.",
        "Si accende quando la CPU esegue l'istruzione HALT («fermati») e resta in attesa di un'interruzione o di un reset. Lo comanda "
        "la porta U4D, perché il piedino /HALT dello Z80 da solo non avrebbe abbastanza forza per accendere un LED.")
    d['F1'] = voce("Fusibile ripristinabile 500 mA",
        "È una protezione, come il «salvavita» di casa: se passa troppa corrente, stacca.",
        "Se per un errore (un cortocircuito, un chip montato al contrario) la corrente supera circa un ampere, il fusibile si scalda e "
        "quasi blocca la corrente, proteggendo la scheda e la porta USB.\n\n"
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
            "Il tasto collega due fili quando lo premi: la riga %d (ROW%d) e la colonna %d (COL%d). I 20 tasti sono disposti in una "
            "griglia di 5 righe per 4 colonne.\n\n"
            "Il monitor mette a 0 volt una riga alla volta (con U6) e guarda le colonne (con U7): se trova la colonna %d a 0 mentre è "
            "attiva la riga %d, sa che hai premuto proprio questo tasto." % (riga, riga, col, col, col, riga),
            "Questo modo di leggere i tasti si chiama «matrice»: con 9 fili si leggono 20 tasti invece di usare un filo per ogni tasto.")
    d['SW21'] = voce("Tasto RESET",
        "È il tasto «ricomincia da capo»: fa ripartire la scheda come se l'avessi appena accesa.",
        "Svuota il condensatore C10: lo Z80 va in reset e, quando lasci il tasto, riparte dall'indirizzo 0000h, cioè dall'inizio del "
        "monitor. I programmi che hai scritto nella RAM non si cancellano: puoi farli ripartire.",
        "Nella rev. B lo stesso filo (RST_RC) lo può abbassare anche la schedina programmatore, quando ha finito di scrivere la "
        "EEPROM: così lo Z80 riparte da solo con il programma nuovo.")
    for i in range(1, 5):
        d['H%d' % i] = voce("Foro di fissaggio M2,5",
            "È un buco per la vite che tiene ferma la scheda nel case.",
            "Qui passa un distanziale M2,5 che fissa la scheda al fondo del case. Il foro non è collegato a nessun circuito.")
    return d


def programmatore():
    d = {}
    d['U1'] = voce("Seeed XIAO ESP32-C3 (Wi-Fi)",
        "È un piccolo computer grande come un francobollo, con il Wi-Fi. È lui che riceve il nuovo programma dal telefono o dal "
        "computer e lo scrive nella memoria della scheda.",
        "Crea una sua rete Wi-Fi chiamata «Z80-Trainer» (oppure si collega a quella di casa) e mostra una pagina web dove mandi il file "
        ".bin. Puoi mandarlo anche direttamente dall'emulatore, con il pulsante «Invia alla scheda».\n\n"
        "Per scrivere la EEPROM comanda i due chip U2 e U3 con quattro fili (si chiama bus SPI): uno per il ritmo (SCK), uno per i "
        "dati in andata (MOSI), uno per quelli di ritorno (MISO) e uno per scegliere con quale dei due chip parlare (CS1 e CS2).",
        "Lavora a 3,3 volt, mentre la scheda è a 5. I 5 volt della scheda entrano nel suo piedino 5V passando per il diodo D1, e il suo "
        "regolatore interno li abbassa. I segnali che manda passano per U4, che li alza a 5 volt. Non ha un modello 3D in KiCad: nella "
        "foto della scheda è disegnato a parte.")
    d['U2'] = voce("MCP23S17: le «mani» che scelgono l'indirizzo",
        "È un chip che dà all'ESP32 16 «mani» in più: 16 piedini che può accendere e spegnere a comando. L'ESP32 da solo non ne avrebbe "
        "abbastanza.",
        "I suoi 16 piedini sono collegati ai fili di indirizzo A0-A15 della scheda. Quando il programmatore ha preso il controllo, li "
        "usa per scegliere la casella della EEPROM da scrivere o da leggere.\n\n"
        "Quando non lavora, lascia i piedini «scollegati» e lo Z80 usa i suoi fili come sempre.",
        "Si chiama «espansore di I/O». Riceve i comandi dall'ESP32 sul bus SPI. Gli ingressi di indirizzo A0-A2 sono collegati a massa: "
        "è il suo «numero civico» sul bus.")
    d['U3'] = voce("MCP23S17: le «mani» per dati e comandi",
        "È un secondo chip con 16 «mani» in più per l'ESP32, uguale a U2 ma usato per i dati e per i comandi.",
        "Gli 8 piedini della porta A vanno sui fili di dati D0-D7: da qui passa il numero da scrivere nella EEPROM, o quello letto per "
        "controllare.\n\n"
        "Gli 8 piedini della porta B comandano i fili di controllo: /MREQ, /RD, /WR e /IORQ, il filo di scrittura della EEPROM, "
        "/BUSREQ per chiedere il bus allo Z80 e RESET per farlo ripartire alla fine. Uno è un ingresso: /BUSACK, con cui lo Z80 "
        "risponde «va bene, il bus è tuo».",
        "La sequenza è sempre la stessa: chiede il bus, aspetta il via, scrive la memoria a blocchi di 64 byte, controlla, lascia il "
        "bus e fa ripartire lo Z80.")
    d['U4'] = voce("74HCT125: il «traduttore» da 3,3 a 5 volt",
        "L'ESP32 «parla piano» (3,3 volt), gli altri chip sono abituati a «sentire forte» (5 volt). Questo chip fa da traduttore: "
        "riceve i segnali deboli e li ripete forti.",
        "Le sue quattro porte ricevono dall'ESP32 i segnali SCK, MOSI, CS1 e CS2 e li mandano ai due MCP23S17 a 5 volt.",
        "È della famiglia «HCT», che riconosce come «1» già 2 volt: per questo capisce bene i 3,3 volt dell'ESP32. Il segnale che "
        "torna indietro (MISO) va nel verso opposto e lo abbassano invece R3 e R4.")
    d['J1'] = voce("Presa 2 x 20 a basso profilo",
        "È la «spina» della schedina: si infila nel connettore PROG della scheda principale.",
        "Porta qui tutti i fili del bus dello Z80, il filo del RESET e i 5 volt che alimentano la schedina. Così la schedina non ha "
        "bisogno di un'altra alimentazione.",
        "È un modello Samtec CES alto solo 4,6 mm: così la schedina sta vicina alla principale e il case resta basso.")
    d['D1'] = voce("Diodo 1N5819 che alimenta lo XIAO",
        "È una valvola a senso unico per la corrente: la lascia andare dalla scheda allo XIAO, ma non al contrario.",
        "Porta i 5 volt della scheda al piedino 5V dello XIAO, come chiede il costruttore quando lo si alimenta da fuori.\n\n"
        "Se colleghi lo XIAO al computer con il suo cavo USB (per caricargli il programma), il diodo impedisce che il computer provi ad "
        "alimentare tutta la scheda principale.",
        "È uno Schottky: fa cadere poca tensione (circa 0,3 volt), quindi allo XIAO arrivano quasi 5 volt pieni.")
    d['R1'] = voce("Resistenza 10 kΩ sul filo CS1",
        "Tiene «a riposo» il filo con cui l'ESP32 chiama il chip U2.",
        "All'accensione, finché l'ESP32 non è pronto, i suoi piedini sono «per aria». Questa resistenza tiene alto il filo CS1, così U2 "
        "non riceve comandi per sbaglio.")
    d['R2'] = voce("Resistenza 10 kΩ sul filo CS2",
        "Tiene «a riposo» il filo con cui l'ESP32 chiama il chip U3.",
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
        "Collega l'uscita RESET di U3 al filo del tasto RESET della scheda principale. Quando l'ESP32 ha finito di scrivere, porta quel "
        "filo a 0 per un attimo: lo Z80 riparte con il programma nuovo.",
        "La resistenza limita la corrente con cui si svuota C10 della scheda principale, così U3 non si sforza.")
    d['RN1'] = voce("Rete di 4 resistenze 10 kΩ",
        "Sono quattro resistenze chiuse in un solo pezzo, con un piedino in comune. Fanno da «molle» che tengono a riposo quattro fili.",
        "Tengono alti /MREQ, /RD, /WR e /IORQ nel breve momento in cui lo Z80 ha lasciato il bus ma il programmatore non li comanda "
        "ancora. Così nessun chip della scheda si attiva per sbaglio, per esempio il 74HCT244 della tastiera.")
    d['JP1'] = voce("Ponticello WP (un filo da tagliare)",
        "È un «interruttore di sicurezza» fatto con un pezzetto di filo.",
        "Collega l'uscita di scrittura di U3 al filo di scrittura della EEPROM. Con il filo saldato il programmatore può scrivere. Se "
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
    d['C5'] = voce("Condensatore elettrolitico 47 µF (basso, 5 mm)",
        "È la riserva di energia dello XIAO: serve quando il Wi-Fi trasmette e chiede tanta corrente tutta in una volta.",
        "Sta dopo il diodo D1, proprio sull'alimentazione dello XIAO. Quando il Wi-Fi trasmette, l'ESP32 chiede picchi di circa 350 "
        "milliampere: C5 li fornisce subito, così la tensione non crolla e l'ESP32 non si riavvia.",
        "Anche lui è alto solo 5 mm e ha un verso: la gamba + va verso il piedino 5V dello XIAO.")
    d['H1'] = voce("Foro di fissaggio M2,5",
        "È un buco per la vite che tiene ferma la schedina.",
        "Con una vite la schedina si fissa a una colonnina del fondo del case. Non è collegato a nessun circuito.")
    d['H2'] = voce("Foro di fissaggio M2,5",
        "È il secondo buco per la vite che tiene ferma la schedina.",
        "Anche questo va su una colonnina del fondo del case. Non è collegato a nessun circuito.")
    return d
