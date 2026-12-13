;;titolo Divisione con resto (sottrazioni ripetute)
;;dati 9000=64 9001=07
;;cosa Divide 9000 per 9001. Scrive il quoziente in 9002 e il resto in 9003. Se provi a dividere per zero scrive EE in entrambe le celle, come segnale di errore.
;;prova Premi «Carica nella RAM». In 9000 c'è 64 (100) e in 9001 c'è 07. | Premi ADDR e scrivi 8 0 0 0. | Tieni premuto RUN finché compare «run», poi lascialo. Vedi PC.801A: finito. | Premi ADDR e scrivi 9 0 0 2. Vedi 9002.0E: il quoziente è 14. | Premi NEXT. Vedi 9003.02: il resto è 2. Infatti 100 = 7 × 14 + 2. | Ora prova a dividere per zero. Premi ADDR, scrivi 9 0 0 1, premi DATA e scrivi 0 0 (vedi 900100.). | Premi ADDR, scrivi 8 0 0 0 e tieni premuto RUN. Vedi PC.8023: il programma è uscito dall'altra parte, quella dell'errore. | Premi ADDR e scrivi 9 0 0 2: vedi 9002.EE. Anche 9003 vale EE.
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
