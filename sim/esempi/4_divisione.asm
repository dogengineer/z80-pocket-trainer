;;titolo Divisione con resto (sottrazioni ripetute)
;;dati 9000=64 9001=07
;;cosa Divide 9000 per 9001. Scrive il quoziente in 9002 e il resto in 9003. Se provi a dividere per zero scrive EE in entrambe le celle, come segnale di errore. Alla fine mostra il risultato sul display in decimale, con la virgola, e aspetta un tasto.
;;passo ADDR 8000 ~ 8000.3A ~ Premi ADDR, poi scrivi 8 0 0 0. ~ ADDR vuol dire «adesso ti dico un indirizzo», cioè il numero di una cella di memoria. 8000 è la prima cella della RAM: lì comincia il programma. Il display mostra l'indirizzo e, dopo il punto, il byte che c'è dentro: 3A, il primo byte del programma. ~ 1. Il monitor, il programma che sta nella EEPROM, controlla la tastiera di continuo, una riga di tasti alla volta. | 2. Quando trova un tasto premuto, capisce quale è dalla sua riga e dalla sua colonna. | 3. Ogni cifra che premi entra da destra e spinge le altre a sinistra: 0008, 0080, 0800, 8000. | 4. Poi il monitor legge la cella 8000: lo Z80 mette 8000 sul bus indirizzi e risponde la RAM, perché il bit più alto dell'indirizzo (A15) è 1. La RAM mette 3A sul bus dati. | 5. Infine il monitor manda le 6 cifre al MAX7219, il chip che accende il display.
;;passo RUN ~ =14.285 ~ Tieni premuto RUN finché sul display compare «run», poi lascialo. ~ Il programma toglie 07 da 64 finché ci sta, contando le volte. Poi mostra il risultato in decimale, con la virgola: 100 : 7 = 14,28571428… La virgola è il punto accanto alla cifra. Il numero non sta tutto sul display: lo leggi per intero mentre scorre, poi resta fermo l'inizio. ~ Il monitor conta per quanto tempo RUN resta premuto: dopo 1 secondo scrive «run» e aspetta che lo lasci. Poi ricarica nei registri dello Z80 i valori salvati (lo stack pointer SP parte da FE00) e salta a 8000. LD A,(9001) → A = 07; OR A: A non è zero, quindi Z = 0 e JR Z non salta. LD B,A → B = 07; LD A,(9000) → A = 64; LD C,0. Nel ciclo CP B calcola A − B ma non salva il risultato, cambia solo i flag: se A < B il prestito accende C. Finché A ≥ 7 il programma fa SUB B e INC C. Dopo 14 giri A = 02: CP B accende C e JR C salta a «fine». LD (9003),A salva il resto; LD A,C e LD (9002),A salvano il quoziente. CALL 003D chiama RISULTATO, un servizio del monitor. Trova le cifre dopo la virgola come a scuola: moltiplica il resto per 10 e guarda quante volte ci sta il divisore, poi ripete con il nuovo resto, al massimo 8 volte. Davanti mette il segno =. Il numero è lungo, quindi lo fa scorrere. Poi CALL 0046 aspetta un tasto.
;;passo - ~ PC.802A ~ Premi un tasto qualsiasi, per esempio 1. ~ Il programma teneva fermo il risultato sul display finché non premevi un tasto. Adesso finisce e torni al monitor, che mostra dove si è fermato: 802A. ~ Il servizio TASTO (0046h) aspetta che premi un tasto e lo lasci. L'ultimo byte, FF, è RST 38: lo Z80 salva sullo stack l'indirizzo successivo e salta a 0038, dentro il monitor. Il monitor riprende quell'indirizzo, toglie 1 (così vedi dov'era l'FF), salva tutti i registri in FF00-FF3F e mostra il PC.
;;passo ADDR 9002 ~ 9002.0E ~ Premi ADDR e scrivi 9 0 0 2. ~ Il quoziente: 0E = 14. Il 7 «ci sta» 14 volte nel 100. ~ In 9002 c'è il contatore C: 0E = 0000 1110 = 14.
;;passo NEXT ~ 9003.02 ~ Premi NEXT. ~ Il resto: 02. Infatti 7 × 14 + 2 = 100. ~ Il resto, 02, è quello che è rimasto in A quando il 7 non ci stava più.
;;passo ADDR 9001 ~ 9001.07 ~ Ora proviamo a dividere per zero. Premi ADDR e scrivi 9 0 0 1. ~ In 9001 c'è il divisore, 07. ~ Lettura della cella 9001: 07.
;;passo DATA 00 ~ 900100. ~ Premi DATA e scrivi 0 0. ~ Togliere 0 non fa mai scendere il numero: senza un controllo il ciclo non finirebbe più. ~ Scrittura nella SRAM: 00 nella cella 9001.
;;passo ADDR 8000 ~ 8000.3A ~ Premi ADDR e scrivi 8 0 0 0.  ~ Di nuovo all'inizio. ~ Il programma è ancora in RAM.
;;passo RUN ~ PC.8033 ~ Tieni premuto RUN finché sul display compare «run», poi lascialo. ~ Stavolta non c'è nessun risultato da mostrare, e il display dice subito PC 8033. Il programma ha visto lo zero (OR A accende il flag Z) ed è saltato alla parte «errore». ~ Il monitor conta per quanto tempo RUN resta premuto: dopo 1 secondo scrive «run» e aspetta che lo lasci. Poi ricarica nei registri dello Z80 i valori salvati (lo stack pointer SP parte da FE00) e salta a 8000. LD A,(9001) → A = 00. OR A calcola A OR A = 00 e accende il flag Z (risultato zero). JR Z salta avanti di 37 byte (25h), a «errore» in 802B. Lì LD A,EE e due LD scrivono EE in 9002 e 9003. L'FF è in 8033. L'ultimo byte, FF, è RST 38: lo Z80 salva sullo stack l'indirizzo successivo e salta a 0038, dentro il monitor. Il monitor riprende quell'indirizzo, toglie 1 (così vedi dov'era l'FF), salva tutti i registri in FF00-FF3F e mostra il PC.
;;passo ADDR 9002 ~ 9002.EE ~ Premi ADDR e scrivi 9 0 0 2. ~ EE è il segnale d'errore scelto da noi: anche 9003 vale EE. Esempio finito! ~ Lettura dalla SRAM: EE. È solo un valore scelto da noi per segnalare l'errore.
;;mate Dividere vuol dire "quante volte ci sta?". Per esempio, con 100 : 7 il programma toglie 7 finché può: 100, 93, 86 … 9, 2. Ogni sottrazione è un +1 al quoziente. Quando restano meno di 7 (qui 2), quello è il resto. CP B confronta il registro A con il registro B senza cambiarli: la spia C si accende se il numero nel registro A è più piccolo, ed è il segnale per fermarsi. Dividere per zero non finirebbe mai (togliere 0 non fa scendere il numero), per questo il programma lo controlla prima.
;;pratica Anche qui lo Z80 non ha un'istruzione per dividere. Questa versione è lenta con numeri grandi e divisori piccoli (100 / 1 = 100 giri), ma è esatta. Le routine "vere" lavorano bit per bit, come la divisione in colonna in binario.
RISULTATO: equ 0x003D       ; servizio: scrive HL sul display in decimale (A dice di che tipo è il numero)
TASTO:   equ 0x0046         ; servizio: aspetta un tasto premuto e lasciato
         org 0x8000
         ld a,(0x9001)      ; A = divisore
         or a               ; il divisore è zero? (OR A accende il flag Z se A = 0)
         jr z,errore        ; se è zero non si può dividere: salto a «errore»
         ld b,a             ; B = divisore
         ld a,(0x9000)      ; A = dividendo
         ld c,0             ; C = quoziente, parte da zero
ciclo:   cp b               ; confronto A con B: se A < B si accende il flag C
         jr c,fine          ; A < B: non ci sta più, ho finito
         sub b              ; tolgo il divisore
         inc c              ; conto una volta in più
         jr ciclo           ; riprovo
fine:    ld (0x9003),a      ; quello che resta in A è il resto: lo scrivo in 9003
         ld a,c
         ld (0x9002),a      ; scrivo il quoziente in 9002
         ld l,a             ; L = quoziente: è la parte prima della virgola
         ld h,0             ; H = 0: così HL è lo stesso numero, ma a 16 bit
         ld a,(0x9003)      ; A = resto
         ld d,a             ; D = resto: serve per le cifre dopo la virgola
         ld e,b             ; E = divisore
         ld a,2             ; A = 2: dico a RISULTATO che è un numero con la virgola
         call RISULTATO     ; mostro il risultato sul display in decimale
         call TASTO         ; aspetto un tasto, così il risultato resta sul display
         rst 0x38           ; torno al monitor
errore:  ld a,0xEE          ; EE = errore (divisione per zero)
         ld (0x9002),a
         ld (0x9003),a
         rst 0x38
