;;titolo Leggere i tasti
;;dati
;;cosa Aspetta che premi un tasto e mostra il suo codice nelle ultime 2 cifre; le prime 4 contano quanti tasti hai premuto. ADDR fa uscire dal programma.
;;passo ADDR 8000 ~ 8000.21 ~ Premi ADDR, poi scrivi 8 0 0 0. ~ ADDR dice al monitor che stai per scrivere un indirizzo. 8000 è la prima cella della RAM, dove il pulsante ha messo il programma: il display mostra l'indirizzo e, dopo il punto, il byte che contiene (21, la prima istruzione).
;;passo RUN ~ 000000 ~ Tieni premuto RUN finché sul display compare «run», poi lascialo. ~ Il programma mostra 0000 (tasti premuti finora) e 00, poi aspetta un tasto con il servizio 0046h.
;;passo 5 ~ 000105 ~ Premi 5. ~ 0001 = un tasto premuto, 05 = il suo codice. Per i tasti 0-F il codice è il valore della cifra.
;;passo F ~ 00020F ~ Premi F. ~ Due tasti; F ha codice 0F = 15.
;;passo DATA ~ 000311 ~ Premi DATA. ~ I tasti funzione hanno i codici dopo F: ADDR 10, DATA 11, NEXT 12, RUN 13. Il programma li conta come gli altri.
;;passo ADDR ~ PC.8014 ~ Premi ADDR. ~ Con CP 16 il programma confronta il codice con 16 (10h): se è ADDR esce con FF e torni al monitor. Esempio finito!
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
