;;titolo Leggere i tasti
;;dati
;;cosa Aspetta che premi un tasto e mostra il suo codice nelle ultime 2 cifre; le prime 4 contano quanti tasti hai premuto. ADDR fa uscire dal programma.
;;prova Premi «Carica nella RAM». Vedi 8000.21. | Premi ADDR e scrivi 8 0 0 0. | Tieni premuto RUN finché compare «run», poi lascialo. Vedi 000000: il programma aspetta un tasto. | Premi 5. Vedi 000105: 0001 = un tasto premuto finora, 05 = il suo codice. | Premi F. Vedi 00020F: due tasti, codice 0F. | Premi DATA. Vedi 000311: DATA ha codice 11 (esadecimale, cioè 17). | Prova anche NEXT (12) e RUN (13). | Premi ADDR (codice 10): il programma finisce e vedi il PC, PC.8014.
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
         jr z,esci          ; sì: esco
         inc hl             ; un tasto in più
         call MOSTRA        ; display: conteggio e codice
         jr ciclo           ; aspetto il prossimo
esci:    rst 0x38           ; torno al monitor
