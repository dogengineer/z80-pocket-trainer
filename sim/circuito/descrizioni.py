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
    d['J1'] = voce("Presa USB-C (predisposta, di solito non montata)",
        "È il posto per una presa USB-C, come quella del telefono. Sulla scheda c'è già tutto il necessario, ma la presa normalmente "
        "non si salda: la corrente arriva dalla batteria della schedina programmatore.",
        "Se la saldi, la scheda principale funziona anche da sola, senza la schedina: basta il caricatore del telefono o una porta USB "
        "del computer. Da qui entrerebbero i 5 volt per tutta la scheda. I fili dei dati USB non sono collegati: la presa serve solo "
        "per l'alimentazione.\n\n"
        "Subito dopo la presa ci sono il fusibile F1, che protegge da guasti, e i condensatori C11 e C12, che tengono la tensione "
        "pulita e stabile. Questi restano montati comunque.",
        "Nell'elenco dei componenti è segnata «non montare» (DNP), ma l'impronta e le resistenze R12 e R13 sui piedini CC1 e CC2 ci "
        "sono: dicono al caricatore «sono un dispositivo, dammi 5 V», senza di loro molti caricatori USB-C non darebbero corrente. "
        "Non usare insieme la presa J1 e la batteria accesa: la batteria è separata dal diodo D2 della schedina, ma è meglio una sola "
        "alimentazione alla volta.")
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
        "foto della scheda è disegnato a parte.\n\n"
        "Piedini usati: D0 SCK, D1 CS1, D4 CS2, D9 MOSI, D10 MISO; D2 legge la tensione della batteria (BAT_ADC, tramite R6 e R7); "
        "D5 «preme» il tasto del chip di ricarica U5 attraverso Q1, per tenere accesa la scheda o spegnerla dalla pagina web. Se per "
        "10 minuti nessuno usa il Wi-Fi, il firmware lo spegne per consumare meno.")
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
    # ------------------------------------------------- batteria, ricarica, accensione
    d['U5'] = voce("IP5306: caricabatterie e «alzatensione»",
        "È il chip che si occupa della batteria: la ricarica quando colleghi il cavo USB-C e, quando sei senza cavo, trasforma i "
        "3,7 volt della batteria nei 5 volt che servono alla scheda. Fa lo stesso lavoro della scheda dentro un power bank.",
        "Dal piedino VIN riceve i 5 volt della presa USB-C J3 e ricarica la pila 18650 collegata a J2 (piedino BAT). Dal piedino VOUT "
        "esce la tensione per la scheda, che passa per l'interruttore J4 e il diodo D2. Funziona anche mentre ricarica: puoi usare la "
        "scheda con il cavo attaccato.",
        "Ricarica fino a 2,1 A con la curva giusta per il litio (prima corrente costante, poi tensione costante a 4,2 V) e protegge "
        "la pila da scarica eccessiva, cortocircuiti e calore. Per alzare la tensione accende e spegne velocissimo (circa 500 mila "
        "volte al secondo) la corrente nella bobina L1. Il tasto KEY: una pressione breve accende l'uscita, due brevi la spengono; se "
        "la scheda consuma meno di 45 mA per 32 secondi l'uscita si spegne da sola, per questo lo XIAO «preme» KEY ogni 20 secondi. "
        "Sotto il chip c'è una piazzola di rame con fori pieni di stagno (vias) che porta via il calore. È montato da JLCPCB.")
    d['L1'] = voce("Bobina 1 µH (il «volano» dell'alzatensione)",
        "È un filo avvolto a spirale che accumula energia per un attimo e poi la restituisce, come un volano.",
        "Lavora insieme a U5: quando U5 chiude il suo interruttore interno la bobina si «carica», quando lo apre la bobina spinge la "
        "corrente verso l'uscita con una tensione più alta. Così dai 3,7 volt della batteria si ottengono 5 volt.",
        "È una bobina schermata Sunlord MWSA0518S da 1 µH, adatta a correnti di alcuni ampere; è il valore indicato dal costruttore "
        "dell'IP5306.")
    d['C6'] = voce("Condensatore 10 µF sull'ingresso USB",
        "È una piccola riserva di energia sui 5 volt che arrivano dal cavo USB-C.",
        "Sta sul piedino VIN di U5 e tiene ferma la tensione di ricarica anche se il cavo è lungo o il caricatore è debole.")
    d['C7'] = voce("Condensatore 10 µF sulla batteria",
        "È una piccola riserva di energia vicino al piedino della batteria.",
        "Sta sul piedino BAT di U5 e assorbe i rapidi sbalzi di corrente dell'alzatensione, così i fili lunghi della batteria non "
        "disturbano.")
    for i, ref in enumerate(['C8', 'C9', 'C10']):
        d[ref] = voce("Condensatore 22 µF sull'uscita 5 V (%d di 3)" % (i + 1),
            "È una riserva di energia sull'uscita a 5 volt. Ce ne sono tre uguali, uno accanto all'altro.",
            "Insieme agli altri due livella i 5 volt che escono da U5: l'alzatensione dà la corrente «a colpetti» e questi "
            "condensatori la rendono continua, così Z80 e display ricevono una tensione pulita.",
            "Tre da 22 µF in parallelo invece di uno grande: insieme hanno una resistenza interna più bassa. Sono ceramici 0805 "
            "montati da JLCPCB.")
    d['C11'] = voce("Condensatore 100 nF sulla misura della batteria",
        "Tiene ferma la tensione che lo XIAO legge per sapere quanto è carica la batteria.",
        "Sta sul filo BAT_ADC, tra R6/R7 e il piedino D2 dello XIAO: toglie i disturbi dell'alzatensione, così il numero letto non "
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
        "secondi tiene accesa l'uscita anche quando la scheda consuma poco; due pressioni veloci (pulsante «Spegni il trainer» nella "
        "pagina web) la spengono.",
        "È un MOSFET canale N piccolo (SOT-23), montato da JLCPCB.")
    d['D2'] = voce("Diodo 1N5819 dopo l'interruttore",
        "È una valvola a senso unico: lascia passare la corrente dalla batteria alla scheda, ma non al contrario.",
        "Porta i 5 volt dell'alzatensione (dopo l'interruttore J4) sui 5 volt della scheda principale. Se un giorno monti la presa "
        "USB-C J1 della principale, impedisce che quei 5 volt tornino indietro dentro U5.",
        "È uno Schottky: fa cadere solo circa 0,3 volt. È a fori passanti, si salda a mano.")
    d['J2'] = voce("Connettore della batteria (BATT)",
        "È la presa dove si attaccano i due fili che vengono dal vano della pila nel case.",
        "Porta alla schedina il + e il − della pila 18650, che sta nel vano stampato nel fondo del case con due mollette.",
        "È un JST PH a 2 poli (passo 2 mm). Attenzione al verso: il filo rosso (+) va sul piedino 1. Usa una 18650 «protetta» (con la "
        "schedina di protezione incorporata).")
    d['J3'] = voce("Connettore dell'USB-C di ricarica (USB IN)",
        "Qui arriva, con due fili, la presa USB-C fissata sul fianco del case. È da lì che si ricarica la batteria.",
        "I 5 volt del caricatore entrano dalla presa sul case, arrivano qui con un cavetto e vanno al piedino VIN di U5.",
        "La presa sul case è una schedina USB-C a 2 poli con le resistenze da 5,1 kΩ già montate, incollata su un supporto del fondo. "
        "Connettore JST PH a 2 poli.")
    d['J4'] = voce("Connettore dell'interruttore (ON/OFF)",
        "Qui si collega, con due fili, l'interruttore di accensione sul fianco del case.",
        "L'interruttore sta tra l'uscita di U5 e il resto della scheda: spento, la scheda non riceve corrente, ma la batteria si "
        "ricarica lo stesso se colleghi il cavo.",
        "Interruttore a bilanciere piccolo (tipo KCD11, foro 13 x 8,7 mm). Connettore JST PH a 2 poli.")
    d['J5'] = voce("Piazzola per un tasto KEY esterno (non montata)",
        "È il posto per un pulsante in più, se un giorno vuoi accendere o spegnere a mano il chip della batteria.",
        "È collegata in parallelo a Q1, sul filo KEY di U5. Normalmente non si monta niente: ci pensa lo XIAO.",
        "Due piedini a passo 2,54 mm. Un pulsante qui fa le stesse cose del tasto di un power bank.")
    d['H1'] = voce("Foro di fissaggio M2,5",
        "È un buco per la vite che tiene ferma la schedina.",
        "Con una vite la schedina si fissa a una colonnina del fondo del case. Non è collegato a nessun circuito.")
    d['H2'] = voce("Foro di fissaggio M2,5",
        "È il secondo buco per la vite che tiene ferma la schedina.",
        "Anche questo va su una colonnina del fondo del case. Non è collegato a nessun circuito.")
    return d


# ---------------------------------------------------------------------------------------------
# Spiegazione dei fili (reti) che si possono toccare nello schema. Per i piedini dello Z80 la
# scheda «Circuito scheda» aggiunge anche la scheda del PINout. Il nome è quello di KiCad
# (~{X} = segnale attivo basso, scritto /X).
def _rete(titolo, testo):
    return (titolo, testo)


def reti_principale():
    d = {}
    for n in range(16):
        d['A%d' % n] = _rete("Bus indirizzi, filo A%d" % n,
            "Uno dei 16 fili con cui lo Z80 dice quale casella di memoria (o quale porta) vuole usare. Insieme formano un numero "
            "da 0000h a FFFFh. Va dallo Z80 alla EEPROM, alla RAM" + (" e al 74HCT139, che con A15 sceglie quale delle due "
                                                                     "memorie risponde" if n == 15 else "") + " e al connettore PROG.")
    for n in range(8):
        d['D%d' % n] = _rete("Bus dati, filo D%d" % n,
            "Uno degli 8 fili che portano il byte vero e proprio: dalla memoria allo Z80 quando legge, dallo Z80 alla memoria "
            "quando scrive. Arriva anche al 74HCT273 (uscite per tastiera e display) e al 74HCT244 (lettura dei tasti).")
    for k, t in {'MREQ': "«Memoria, tocca a te»: lo Z80 lo porta a 0 quando sul bus indirizzi c'è l'indirizzo di una casella di "
                         "memoria. Entra nel 74HCT139 che accende la EEPROM o la RAM.",
                 'IORQ': "«Porta di I/O, tocca a te»: va a 0 con le istruzioni IN e OUT. Entra nel 74HCT139 che sceglie il "
                         "74HCT244 (lettura dei tasti) o il 74HCT273 (righe della tastiera e display).",
                 'RD': "«Voglio leggere»: va a 0 quando lo Z80 aspetta un byte dalla memoria o da una porta.",
                 'WR': "«Sto scrivendo»: va a 0 quando lo Z80 ha messo un byte sul bus dati e vuole che venga salvato.",
                 'RESET': "Il filo del reset già squadrato: quando è a 0 lo Z80 riparte da 0000h e il 74HCT273 si azzera. Viene "
                          "dal circuito R10/C10 e dal tasto RESET, passando per due porte del 74HCT14.",
                 'HALT': "Lo Z80 lo porta a 0 quando ha eseguito l'istruzione HALT ed è fermo. Accende il LED rosso HALT "
                         "(tramite una porta del 74HCT14) ed esce sul connettore DEBUG.",
                 'INT': "Richiesta di interruzione: non usata, R1 la tiene a 1.",
                 'NMI': "Interruzione che non si può ignorare: non usata, R2 la tiene a 1.",
                 'WAIT': "Serve a far aspettare lo Z80 se una memoria è lenta: qui non serve, R3 la tiene a 1.",
                 'BUSREQ': "Richiesta del bus: la usa la schedina programmatore per dire allo Z80 «fermati, adesso il bus lo uso "
                           "io». Normalmente R4 la tiene a 1.",
                 'BUSACK': "Risposta dello Z80 a BUSREQ: quando va a 0 lo Z80 si è staccato dal bus e il programmatore può scrivere "
                           "la EEPROM."}.items():
        d['~{%s}' % k] = _rete("Segnale /%s" % k, t)
    d['~{ROMCS}'] = _rete("Scelta della EEPROM (/ROMCS)", "Esce dal 74HCT139: va a 0 quando lo Z80 usa la memoria (/MREQ = 0) con "
        "A15 = 0, cioè indirizzi da 0000h a 7FFFh. Accende la EEPROM, dove sta il monitor.")
    d['~{RAMCS}'] = _rete("Scelta della RAM (/RAMCS)", "Esce dal 74HCT139: va a 0 quando lo Z80 usa la memoria con A15 = 1, cioè "
        "indirizzi da 8000h a FFFFh. Accende la RAM, dove scrivi i tuoi programmi.")
    d['~{IORD}'] = _rete("Lettura della porta (/IORD)", "Va a 0 con l'istruzione IN: accende il 74HCT244, che mette sul bus dati le "
        "colonne della tastiera (0 = tasto premuto).")
    d['~{IOWR}'] = _rete("Scrittura della porta (/IOWR)", "Va a 0 con l'istruzione OUT: quando torna a 1 il 74HCT273 «fotografa» il bus "
        "dati e tiene il byte sulle sue uscite (righe della tastiera e fili del MAX7219).")
    d['~{ROMWE}'] = _rete("Scrittura della EEPROM (/ROMWE)", "Normalmente R18 lo tiene a 1: la EEPROM non si può scrivere per sbaglio. "
        "Lo porta a 0 solo la schedina programmatore, quando scrive il firmware nuovo.")
    for r in range(5):
        d['ROWQ%d' % r] = _rete("Riga %d dal 74HCT273 (ROWQ%d)" % (r, r), "Uscita Q%d del 74HCT273. Il monitor la porta a 0 per "
            "«accendere» la riga %d di tasti e vedere se uno è premuto; le altre righe restano a 1." % (r, r))
        d['ROW%d' % r] = _rete("Riga %d della tastiera (ROW%d)" % (r, r), "Collega un lato dei 4 tasti della riga %d. Passa dal diodo "
            "D%d, che impedisce a due tasti premuti insieme di mettere in corto due uscite del 74HCT273." % (r, r + 1))
    for c in range(4):
        d['COL%d' % c] = _rete("Colonna %d della tastiera (COL%d)" % (c, c), "Collega l'altro lato dei 5 tasti della colonna %d. "
            "R%d la tiene a 1; se premi un tasto di una riga accesa (a 0) la colonna scende a 0. Il 74HCT244 la porta sul bus dati "
            "come D%d quando lo Z80 fa IN." % (c, c + 5, c))
    d['MAX_DIN'] = _rete("Dati per il MAX7219 (MAX_DIN)", "Uscita Q5 del 74HCT273: il monitor manda al MAX7219 un bit alla volta su "
        "questo filo, 16 bit per ogni comando.")
    d['MAX_CLK'] = _rete("Ritmo per il MAX7219 (MAX_CLK)", "Uscita Q6 del 74HCT273: ogni volta che sale, il MAX7219 prende il bit che "
        "trova su MAX_DIN.")
    d['MAX_LOAD'] = _rete("«Esegui» per il MAX7219 (MAX_LOAD)", "Uscita Q7 del 74HCT273: quando sale, il MAX7219 esegue il comando "
        "appena ricevuto (accendere una cifra, cambiare la luminosità...).")
    for s in ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'DP']:
        d['SEG_' + s] = _rete("Segmento %s dei display" % s, "Va al segmento %s di tutte e 6 le cifre. Il MAX7219 lo accende solo per la "
            "cifra di turno: le cifre si accendono una alla volta, così in fretta che l'occhio le vede tutte accese." %
            ("del punto decimale" if s == 'DP' else s))
    for k in range(6):
        d['DIG%d' % k] = _rete("Cifra %d (DIG%d)" % (k + 1, k), "Il catodo comune della cifra %d: il MAX7219 lo porta a 0 per accendere "
            "quella cifra, poi passa alla successiva (multiplex)." % (k + 1))
    d['ISET'] = _rete("Corrente dei segmenti (ISET)", "R11 (62 kΩ) su questo piedino stabilisce quanta corrente il MAX7219 manda ai "
        "segmenti, cioè la luminosità massima. Il livello vero lo sceglie il firmware.")
    d['XTAL_IN'] = _rete("Quarzo, lato ingresso (XTAL_IN)", "Il quarzo Y1 vibra 4 milioni di volte al secondo e tiene preciso "
        "l'oscillatore. Questo filo entra nell'invertitore del 74HCU04.")
    d['XTAL_OUT'] = _rete("Quarzo, lato uscita (XTAL_OUT)", "L'altro lato del quarzo, collegato all'uscita dell'invertitore attraverso "
        "R17.")
    d['OSC_OUT'] = _rete("Uscita dell'oscillatore (OSC_OUT)", "Un'onda quasi quadra a 4 MHz. Il 74HCT14 la rende perfettamente "
        "quadrata.")
    d['CLK_BUF'] = _rete("Clock squadrato (CLK_BUF)", "L'onda a 4 MHz già pulita dal 74HCT14, prima della resistenza R9.")
    d['CLK'] = _rete("Clock dello Z80 (CLK)", "Il battito della scheda: 4 milioni di colpi al secondo. Ogni istruzione dura qualche "
        "colpo. Esce anche sul connettore DEBUG.")
    d['RST_RC'] = _rete("Reset lento (RST_RC)", "All'accensione C10 si carica piano attraverso R10: per qualche millisecondo questo "
        "filo resta basso. Il tasto RESET lo riporta a 0. Anche il programmatore lo usa per far ripartire lo Z80.")
    d['RST_INV'] = _rete("Reset rovesciato (RST_INV)", "Il reset passato da una porta del 74HCT14: rovesciato e con i fronti netti. "
        "Una seconda porta lo rovescia di nuovo e diventa /RESET.")
    d['HALT_DRV'] = _rete("Comando del LED HALT", "Uscita della porta del 74HCT14 che accende il LED rosso quando lo Z80 è fermo.")
    d['HALT_LED_A'] = _rete("LED HALT", "Tra la resistenza R15 e il LED rosso: R15 limita la corrente del LED.")
    d['PWR_LED_A'] = _rete("LED di accensione", "Tra R14 e il LED verde: è acceso sempre quando la scheda è alimentata.")
    d['VBUS'] = _rete("5 V dalla presa USB-C (VBUS)", "I 5 volt che arriverebbero dalla presa J1, prima del fusibile F1. Con la batteria "
        "la presa non si monta e questo filo resta senza tensione.")
    d['CC1'] = _rete("Piedino CC1 della USB-C", "R12 da 5,1 kΩ verso massa: dice al caricatore che deve dare 5 V.")
    d['CC2'] = _rete("Piedino CC2 della USB-C", "R13 da 5,1 kΩ verso massa: come CC1, per l'altro verso della spina.")
    d['+5V'] = _rete("Alimentazione +5 V", "Il filo che porta i 5 volt a tutti i chip. Arriva dalla schedina programmatore (batteria) "
        "attraverso il connettore PROG, oppure dalla presa USB-C se la monti.")
    d['GND'] = _rete("Massa (GND)", "Il filo a 0 volt, il «pavimento» comune: tutti i simboli di massa sono lo stesso filo.")
    return d


def reti_programmatore():
    d = {}
    for n in range(16):
        d['A%d' % n] = _rete("Bus indirizzi, filo A%d" % n, "Lo stesso filo A%d della scheda principale. Quando il programmatore ha "
            "preso il bus, lo comanda U2 per scegliere la casella della EEPROM." % n)
    for n in range(8):
        d['D%d' % n] = _rete("Bus dati, filo D%d" % n, "Lo stesso filo D%d della scheda principale: da qui U3 manda il byte da scrivere "
            "nella EEPROM e rilegge quello scritto per controllarlo." % n)
    for k in ['MREQ', 'RD', 'WR', 'IORQ']:
        d['~{%s}' % k] = _rete("Segnale /%s" % k, "Lo stesso /%s della scheda principale. Mentre il programmatore scrive lo comanda U3; "
            "il resto del tempo resta libero e RN1 lo tiene a 1." % k)
    d['~{BUSREQ}'] = _rete("Richiesta del bus (/BUSREQ)", "U3 lo porta a 0 per chiedere allo Z80 di staccarsi dal bus.")
    d['~{BUSACK}'] = _rete("Risposta dello Z80 (/BUSACK)", "Lo Z80 lo porta a 0 quando si è staccato: da quel momento il programmatore "
        "può usare indirizzi, dati e comandi.")
    d['~{ROMWE}'] = _rete("Scrittura della EEPROM (/ROMWE)", "Arriva al piedino /WE della EEPROM. Passa dal ponticello JP1: se lo tagli "
        "la EEPROM è protetta.")
    d['WE_OUT'] = _rete("Uscita di scrittura di U3 (WE_OUT)", "Il comando di scrittura prima del ponticello JP1.")
    d['RST_RC'] = _rete("Reset della scheda principale (RST_RC)", "Lo stesso filo del tasto RESET: il programmatore lo abbassa per far "
        "ripartire lo Z80 con il firmware nuovo.")
    d['RST_OUT'] = _rete("Uscita di reset di U3 (RST_OUT)", "Va a RST_RC passando per R5 (330 Ω), che limita la corrente.")
    for k, t in {'SCK': "il ritmo dei bit sul bus SPI", 'MOSI': "i dati dall'ESP32 verso gli espansori", 'CS1': "la scelta di U2 "
                 "(0 = parla con U2)", 'CS2': "la scelta di U3 (0 = parla con U3)"}.items():
        d['%s_3V3' % k] = _rete("%s a 3,3 V" % k, "Esce dallo XIAO: %s. Entra nel traduttore U4." % t)
        d['%s_5V' % k] = _rete("%s a 5 V" % k, "Lo stesso segnale %s, alzato a 5 V da U4, verso i due MCP23S17." % k)
    d['MISO_5V'] = _rete("MISO a 5 V", "Le risposte degli espansori verso l'ESP32, ancora a 5 V.")
    d['MISO_3V3'] = _rete("MISO a 3,3 V", "Le stesse risposte abbassate a 3,3 V da R3 e R4, per non danneggiare l'ESP32.")
    d['5V_XIAO'] = _rete("5 V dello XIAO", "I 5 volt della scheda dopo il diodo D1, con la riserva C5 per i picchi del Wi-Fi.")
    d['+3V3'] = _rete("3,3 V dello XIAO", "La tensione prodotta dal regolatore dentro lo XIAO.")
    d['+5V'] = _rete("Alimentazione +5 V", "I 5 volt comuni alle due schede: arrivano dalla batteria (U5, J4, D2) e vanno alla scheda "
        "principale attraverso il connettore.")
    d['GND'] = _rete("Massa (GND)", "Il filo a 0 volt comune a tutte e due le schede.")
    d['VBUS_IN'] = _rete("5 V del caricatore (VBUS_IN)", "Arrivano dalla presa USB-C sul case, con i cavetti su J3, ed entrano in U5 "
        "per ricaricare la batteria.")
    d['VBAT'] = _rete("Batteria (VBAT)", "Il + della pila 18650: da 3,0 a 4,2 volt a seconda della carica.")
    d['SW_L'] = _rete("Interruttore interno di U5 (SW_L)", "Qui U5 accende e spegne la bobina L1 circa 500 mila volte al secondo per "
        "alzare la tensione.")
    d['VOUT_BAT'] = _rete("5 V della batteria (VOUT_BAT)", "L'uscita a 5 V di U5, prima dell'interruttore.")
    d['VOUT_ON'] = _rete("5 V dopo l'interruttore (VOUT_ON)", "C'è tensione solo con l'interruttore acceso; passa per D2 e diventa +5V.")
    d['BAT_ADC'] = _rete("Misura della batteria (BAT_ADC)", "Metà della tensione della pila (R6/R7): lo XIAO la legge sul piedino D2.")
    d['KEY'] = _rete("Tasto KEY di U5", "Portarlo a 0 è come premere il tasto di un power bank: lo fa Q1, comandato dallo XIAO.")
    d['KEY_CTL'] = _rete("Comando di Q1 (KEY_CTL)", "Esce dal piedino D5 dello XIAO: a 1 Q1 conduce e «preme» KEY.")
    return d
