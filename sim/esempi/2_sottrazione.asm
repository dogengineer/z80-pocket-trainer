;;titolo Sottrazione e numeri negativi
;;dati 9000=05 9001=07
;;cosa Calcola 9000 − 9001 e mette il risultato in 9002. Se il secondo numero è più grande del primo, il risultato è "negativo": in 9003 scrive 01 per dire che c'è stato un prestito. Alla fine mostra il risultato sul display in decimale, con il meno se serve, e aspetta un tasto.
;;passo ADDR 8000 ~ 8000.3A ~ Premi ADDR, poi scrivi 8 0 0 0. ~ ADDR vuol dire «adesso ti dico un indirizzo», cioè il numero di una cella di memoria. 8000 è la prima cella della RAM: lì comincia il programma. Il display mostra l'indirizzo e, dopo il punto, il byte che c'è dentro: 3A, il primo byte del programma. ~ 1. Il monitor, il programma che sta nella EEPROM, controlla la tastiera di continuo, una riga di tasti alla volta. | 2. Quando trova un tasto premuto, capisce quale è dalla sua riga e dalla sua colonna. | 3. Ogni cifra che premi entra da destra e spinge le altre a sinistra: 0008, 0080, 0800, 8000. | 4. Poi il monitor legge la cella 8000: lo Z80 mette 8000 sul bus indirizzi e risponde la RAM, perché il bit più alto dell'indirizzo (A15) è 1. La RAM mette 3A sul bus dati. | 5. Infine il monitor manda le 6 cifre al MAX7219, il chip che accende il display.
;;passo RUN ~ __=_-2 ~ Tieni premuto RUN finché sul display compare «run», poi lascialo. ~ Il programma calcola 9000 − 9001, cioè 05 − 07, scrive il risultato in memoria e lo mostra in decimale: 5 − 7 = −2. ~ Il monitor conta per quanto tempo RUN resta premuto: dopo 1 secondo scrive «run» e aspetta che lo lasci. Poi ricarica nei registri dello Z80 i valori salvati (lo stack pointer SP parte da FE00) e salta a 8000. LD A,(9001) → A = 07; LD B,A → B = 07; LD A,(9000) → A = 05; SUB B → A = 05 − 07. In binario 0000 0101 − 0000 0111 chiede un prestito oltre il bit 7: C = 1 e A = 1111 1110 = FE. Poi LD (9002),A; LD A,0; ADC A,0 → A = 01; LD (9003),A. CALL 003D chiama RISULTATO, un servizio del monitor: divide il numero in decine di migliaia, migliaia, centinaia, decine e unità, e accende le cifre senza gli zeri davanti. Davanti mette il segno =. Poi CALL 0046 aspetta un tasto.
;;passo - ~ PC.8023 ~ Premi un tasto qualsiasi, per esempio 1. ~ Il programma teneva fermo il risultato sul display finché non premevi un tasto. Adesso finisce e torni al monitor, che mostra dove si è fermato: 8023. ~ Il servizio TASTO (0046h) aspetta che premi un tasto e lo lasci. L'ultimo byte, FF, è RST 38: lo Z80 salva sullo stack l'indirizzo successivo e salta a 0038, dentro il monitor. Il monitor riprende quell'indirizzo, toglie 1 (così vedi dov'era l'FF), salva tutti i registri in FF00-FF3F e mostra il PC.
;;passo ADDR 9002 ~ 9002.FE ~ Premi ADDR e scrivi 9 0 0 2. ~ 5 − 7 = −2, ma un byte non ha il segno meno. Lo Z80 conta «all'indietro» oltre lo zero: 00 − 1 = FF, 00 − 2 = FE. È il complemento a due: −2 si scrive 256 − 2 = 254 = FE. ~ Il monitor legge FE dalla SRAM. FE = 1111 1110: il bit 7 è 1, e nei numeri con segno vuol dire «negativo» (infatti SUB aveva acceso anche il flag S). Per sapere quale negativo è, inverti i bit (0000 0001) e aggiungi 1: 0000 0010 = 2. Quindi FE = −2.
;;passo NEXT ~ 9003.01 ~ Premi NEXT. ~ 01 = c'è stato un prestito (flag C acceso): il secondo numero era più grande, quindi FE va letto come numero negativo. ~ 9003 = 01 è il flag C dopo SUB, salvato con ADC A,0: c'è stato il prestito.
;;passo ADDR 9000 ~ 9000.** ~ Ora proviamo 30 − 12. Premi ADDR e scrivi 9 0 0 0. ~ Torni sul primo numero. ~ Lettura della cella 9000: 05.
;;passo DATA 30 ~ 900030. ~ Premi DATA e scrivi 3 0. ~ 30 esadecimale = 48. ~ Scrittura nella SRAM: 30 = 0011 0000 nella cella 9000.
;;passo NEXT 12 ~ 900112. ~ Premi NEXT e scrivi 1 2. ~ 12 esadecimale = 18. ~ Indirizzo +1 e scrittura di 12 = 0001 0010 nella cella 9001.
;;passo ADDR 8000 ~ 8000.3A ~ Premi ADDR e scrivi 8 0 0 0. ~ Di nuovo all'inizio del programma. ~ Il programma è ancora in RAM, da 8000 a 8012.
;;passo RUN ~ __=_30 ~ Tieni premuto RUN finché sul display compare «run», poi lascialo. ~ Stesso programma, numeri nuovi. In decimale 48 − 18 = 30. ~ Il monitor conta per quanto tempo RUN resta premuto: dopo 1 secondo scrive «run» e aspetta che lo lasci. Poi ricarica nei registri dello Z80 i valori salvati (lo stack pointer SP parte da FE00) e salta a 8000. SUB B: 0011 0000 − 0001 0010 = 0001 1110 = 1E. Non serve nessun prestito oltre il bit 7: C = 0, e anche S = 0 (positivo). CALL 003D chiama RISULTATO, un servizio del monitor: divide il numero in decine di migliaia, migliaia, centinaia, decine e unità, e accende le cifre senza gli zeri davanti. Davanti mette il segno =. Poi CALL 0046 aspetta un tasto.
;;passo - ~ PC.8023 ~ Premi un tasto qualsiasi, per esempio 1. ~ Il programma teneva fermo il risultato sul display finché non premevi un tasto. Adesso finisce e torni al monitor, che mostra dove si è fermato: 8023. ~ Il servizio TASTO (0046h) aspetta che premi un tasto e lo lasci. L'ultimo byte, FF, è RST 38: lo Z80 salva sullo stack l'indirizzo successivo e salta a 0038, dentro il monitor. Il monitor riprende quell'indirizzo, toglie 1 (così vedi dov'era l'FF), salva tutti i registri in FF00-FF3F e mostra il PC.
;;passo ADDR 9002 ~ 9002.1E ~ Premi ADDR e scrivi 9 0 0 2. ~ 30 − 12 = 1E, in decimale 48 − 18 = 30 (1×16 + 14). ~ Lettura dalla SRAM: 1E.
;;passo NEXT ~ 9003.00 ~ Premi NEXT. ~ 00: nessun prestito, il risultato è positivo. Esempio finito! ~ 9003 = 00: ADC A,0 ha aggiunto C = 0.
;;mate Per esempio, 5 − 7 = −2. Ma un byte non ha il segno meno! Lo Z80 conta "girando la ruota" all'indietro: 00 − 1 = FF, 00 − 2 = FE. È il complemento a 2: FE si legge come −2 se decidi che i numeri da 80 a FF sono negativi (da −128 a −1). Per trovare il valore: 256 − 254 = 2 (FE vale 254), quindi −2. La spia C (qui vuol dire "prestito") si accende quando il secondo numero è più grande del primo.
;;pratica Con lo stesso byte puoi intendere due cose: da 0 a 255 (senza segno) oppure da −128 a +127 (con segno). È il programma a deciderlo; la CPU fa sempre la stessa operazione. Il flag C serve per i numeri senza segno, il flag S (bit 7) dice se il risultato "con segno" è negativo.
RISULTATO: equ 0x003D       ; servizio: scrive HL sul display in decimale (A dice di che tipo è il numero)
TASTO:   equ 0x0046         ; servizio: aspetta un tasto premuto e lasciato
         org 0x8000
         ld a,(0x9001)      ; A = secondo numero (quello da togliere)
         ld b,a             ; lo metto in B
         ld a,(0x9000)      ; A = primo numero
         sub b              ; A = A - B. Se B era più grande, il flag C diventa 1 (prestito)
         ld (0x9002),a      ; scrivo il risultato nella cella 9002
         ld a,0             ; A = 0. LD non cambia i flag: il prestito C resta com'era
         adc a,0            ; A = 00 oppure 01 secondo il prestito
         ld (0x9003),a      ; scrivo il prestito nella cella 9003
         ld b,a             ; metto da parte il prestito in B
         ld a,0             ; A = 0
         sub b              ; A = 0 - prestito: resta 00, oppure diventa FF
         ld h,a             ; H = 00 oppure FF: è la metà alta del risultato, e FF vuol dire «sotto zero»
         ld a,(0x9002)      ; A = risultato
         ld l,a             ; L = risultato: è la metà bassa
         ld a,1             ; A = 1: dico a RISULTATO che il numero può essere sotto zero
         call RISULTATO     ; mostro il risultato sul display in decimale
         call TASTO         ; aspetto un tasto, così il risultato resta sul display
         rst 0x38           ; torno al monitor
