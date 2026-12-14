;;titolo Leggere i tasti
;;dati
;;cosa Aspetta che premi un tasto e mostra il suo codice nelle ultime 2 cifre; le prime 4 contano quanti tasti hai premuto. ADDR fa uscire dal programma.
;;passo ADDR 8000 ~ 8000.21 ~ Premi ADDR, poi scrivi 8 0 0 0. ~ ADDR vuol dire «adesso ti dico un indirizzo», cioè il numero di una cella di memoria. 8000 è la prima cella della RAM: lì comincia il programma. Il display mostra l'indirizzo e, dopo il punto, il byte che c'è dentro: 21, il primo byte del programma. ~ 1. Il monitor, il programma che sta nella EEPROM, controlla la tastiera di continuo, una riga di tasti alla volta. | 2. Quando trova un tasto premuto, capisce quale è dalla sua riga e dalla sua colonna. | 3. Ogni cifra che premi entra da destra e spinge le altre a sinistra: 0008, 0080, 0800, 8000. | 4. Poi il monitor legge la cella 8000: lo Z80 mette 8000 sul bus indirizzi e risponde la RAM, perché il bit più alto dell'indirizzo (A15) è 1. La RAM mette 21 sul bus dati. | 5. Infine il monitor manda le 6 cifre al MAX7219, il chip che accende il display.
;;passo RUN ~ 000000 ~ Tieni premuto RUN finché sul display compare «run», poi lascialo. ~ Il programma mostra 0000 (i tasti premuti finora) e 00, poi aspetta che premi un tasto. ~ 1. Il monitor aspetta che lasci RUN, prepara i registri e salta a 8000. | 2. LD HL,0 azzera il contatore dei tasti. | 3. XOR A azzera A: un numero in XOR con se stesso dà sempre 0, ed è il modo più corto (1 byte) per farlo. | 4. CALL 0040h (MOSTRA) scrive 0000 00 sul display. | 5. CALL 0046h (TASTO) guarda la tastiera finché trova un tasto, aspetta che lo lasci e torna con il codice del tasto in A.
;;passo 5 ~ 000105 ~ Premi 5. ~ 0001 vuol dire «un tasto premuto», 05 è il suo codice. Per i tasti da 0 a F il codice è proprio la cifra scritta sul tasto. ~ 1. Il tasto 5 è nella riga 1, colonna 1 (si conta da 0): codice = riga × 4 + colonna = 1 × 4 + 1 = 5. | 2. CP 16 confronta il codice con 16: 5 − 16 non fa zero, quindi Z = 0 e JR Z non salta. | 3. INC HL porta il contatore a 0001. | 4. CALL 0040h mostra HL e A: 0001 05.
;;passo F ~ 00020F ~ Premi F. ~ Due tasti premuti. F ha codice 0F, cioè 15. ~ F è nella riga 3, colonna 3: 3 × 4 + 3 = 15, che in esadecimale è 0F.
;;passo DATA ~ 000311 ~ Premi DATA. ~ Anche i tasti gialli hanno un codice, dopo F: ADDR 10, DATA 11, NEXT 12, RUN 13 (in esadecimale). Il programma li conta come gli altri. ~ DATA è nella riga 4 (quella dei tasti gialli), colonna 1: 4 × 4 + 1 = 17, che in esadecimale è 11.
;;passo ADDR ~ PC.8014 ~ Premi ADDR. ~ Il programma confronta ogni codice con 16 (10 in esadecimale), il codice di ADDR: se è ADDR esce e torni al monitor. Esempio finito! ~ 1. ADDR è nella riga 4, colonna 0: 4 × 4 + 0 = 16, cioè 10 in esadecimale. | 2. CP 16 fa 16 − 16 = 0: il flag Z si accende. | 3. JR Z salta a «esci». | 4. Il byte FF in 8014 riporta lo Z80 al monitor.
;;mate I tasti sono una griglia di 5 righe × 4 colonne. Il codice è riga × 4 + colonna, contando da 0: il tasto 6 è riga 1, colonna 2, quindi 1 × 4 + 2 = 6. DATA è riga 4, colonna 1: 4 × 4 + 1 = 17, cioè 11 in esadecimale. Per i tasti da 0 a F il codice coincide con il numero scritto sul tasto: non è un caso, la tastiera è stata cablata apposta.
;;pratica Dietro la CALL 0046h c'è la scansione della tastiera: il monitor manda a 0 una riga alla volta (OUT sul 74HCT273) e legge le colonne (IN dal 74HCT244). Poi aspetta 10 ms perché il contatto smetta di "rimbalzare", e aspetta che il tasto venga lasciato. CP 16 confronta il codice con 16 (ADDR): se sono uguali si accende il flag Z e JR Z salta all'uscita.
MOSTRA:  equ 0x0040         ; servizio: display = HL e A
TASTO:   equ 0x0046         ; servizio: aspetta un tasto, A = codice
         org 0x8000
         ld hl,0            ; HL = quanti tasti sono stati premuti
         xor a              ; A = 0 (XOR A con se stesso fa sempre 0)
         call MOSTRA        ; display 000000
ciclo:   call TASTO         ; aspetto un tasto: A = codice 0-19
         cp 16              ; è ADDR (codice 16)?
         jr z,esci          ; se è ADDR, esco
         inc hl             ; un tasto in più
         call MOSTRA        ; display: conteggio (HL) e codice (A)
         jr ciclo           ; aspetto il prossimo
esci:    rst 0x38           ; torno al monitor
