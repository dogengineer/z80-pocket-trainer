;;titolo Divisione con resto (sottrazioni ripetute)
;;dati 9000=64 9001=07
;;cosa Divide 9000 per 9001. Scrive il quoziente in 9002 e il resto in 9003. Se provi a dividere per zero scrive EE in entrambe le celle, come segnale di errore.
;;passo ADDR 8000 ~ 8000.3A ~ Premi ADDR, poi scrivi 8 0 0 0. ~ ADDR dice al monitor che stai per scrivere un indirizzo. 8000 è la prima cella della RAM, dove il pulsante ha messo il programma: il display mostra l'indirizzo e, dopo il punto, il byte che contiene (3A, la prima istruzione).
;;passo RUN ~ PC.801A ~ Tieni premuto RUN finché sul display compare «run», poi lascialo. ~ Il programma toglie 07 da 64 finché ci sta, contando le volte, e torna al monitor sul byte FF in 801A.
;;passo ADDR 9002 ~ 9002.0E ~ Premi ADDR e scrivi 9 0 0 2. ~ Il quoziente: 0E = 14. Il 7 «ci sta» 14 volte nel 100.
;;passo NEXT ~ 9003.02 ~ Premi NEXT. ~ Il resto: 02. Infatti 7 × 14 + 2 = 100.
;;passo ADDR 9001 ~ 9001.07 ~ Ora proviamo a dividere per zero. Premi ADDR e scrivi 9 0 0 1. ~ In 9001 c'è il divisore, 07.
;;passo DATA 00 ~ 900100. ~ Premi DATA e scrivi 0 0. ~ Togliere 0 non fa mai scendere il numero: senza un controllo il ciclo non finirebbe più.
;;passo ADDR 8000 ~ 8000.3A ~ Premi ADDR e scrivi 8 0 0 0.  ~ Di nuovo all'inizio.
;;passo RUN ~ PC.8023 ~ Tieni premuto RUN finché sul display compare «run», poi lascialo. ~ Il PC ora è 8023, non 801A: il programma ha visto lo zero (OR A accende il flag Z) ed è saltato alla parte «errore».
;;passo ADDR 9002 ~ 9002.EE ~ Premi ADDR e scrivi 9 0 0 2. ~ EE è il segnale d'errore scelto da noi: anche 9003 vale EE. Esempio finito!
;;mate Dividere vuol dire "quante volte ci sta?". Il programma toglie 7 da 100 finché può: 100, 93, 86 … 9, 2. Ogni sottrazione è un +1 al quoziente. Quando restano meno di 7 (qui 2), quello è il resto. CP B confronta A con B senza cambiare A: il flag C si accende se A < B, ed è il segnale per fermarsi. Dividere per zero non finirebbe mai (togliere 0 non fa scendere il numero), per questo il programma lo controlla prima.
;;pratica Anche qui lo Z80 non ha un'istruzione per dividere. Questa versione è lenta con numeri grandi e divisori piccoli (100 / 1 = 100 giri), ma è esatta. Le routine "vere" lavorano bit per bit, come la divisione in colonna in binario.
         org 0x8000
         ld a,(0x9001)      ; A = divisore
         or a               ; è zero?
         jr z,errore        ; sì: non si può dividere
         ld b,a             ; B = divisore
         ld a,(0x9000)      ; A = dividendo
         ld c,0             ; C = quoziente, parte da zero
ciclo:   cp b               ; confronto A con B: se A < B si accende C
         jr c,fine          ; A < B: non ci sta più, ho finito
         sub b              ; tolgo il divisore
         inc c              ; e conto una volta in più
         jr ciclo           ; e riprovo
fine:    ld (0x9003),a      ; quello che resta in A è il resto
         ld a,c
         ld (0x9002),a      ; il quoziente
         rst 0x38           ; torno al monitor
errore:  ld a,0xEE          ; EE = errore (divisione per zero)
         ld (0x9002),a
         ld (0x9003),a
         rst 0x38
