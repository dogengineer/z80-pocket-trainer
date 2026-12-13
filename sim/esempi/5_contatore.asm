;;titolo Contatore esadecimale e decimale
;;dati
;;cosa Conta da solo, cinque volte al secondo. Le prime 4 cifre mostrano il conteggio in esadecimale, le ultime 2 lo stesso numero in decimale (da 00 a 99, poi ricomincia). Si ferma quando premi un tasto qualsiasi.
;;prova Premi «Carica nella RAM». Vedi 8000.21. | Premi ADDR e scrivi 8 0 0 0. | Tieni premuto RUN finché compare «run», poi lascialo. Vedi 000000 e i numeri cominciano a salire, cinque al secondo. | Guarda le prime 4 cifre (esadecimale) e le ultime 2 (decimale). Dopo 1 secondo vedi 000505. Dopo 2 secondi vedi 000A10: 0A esadecimale è 10 decimale. | Aspetta ancora: quando a sinistra arriva 0010, a destra c'è 16. | Premi un tasto qualsiasi, per esempio 5. Il programma si ferma e vedi PC.8024: sei di nuovo nel monitor.
;;mate Lo stesso numero si può scrivere in basi diverse: 0010 esadecimale = 16 decimale, 0064 = 100. Per le due cifre decimali si usa un trucco dello Z80, il BCD (Binary Coded Decimal): ogni mezzo byte tiene una cifra da 0 a 9. Dopo una somma, l'istruzione DAA "aggiusta" il risultato. 09 + 1 darebbe 0A, ma DAA lo corregge in 10, che sul display si legge proprio "10".
;;pratica Qui il programma usa i servizi del monitor: piccole routine già nella EEPROM, a indirizzi fissi. CALL 0040h mostra HL e A sul display, CALL 0043h aspetta, CALL 0049h guarda se c'è un tasto premuto. Così non devi riscrivere ogni volta il codice per il MAX7219. L'attesa di 0,2 secondi è divisa in 20 pause da 10 ms con DJNZ, e dopo ogni pausa il programma guarda la tastiera: così si accorge subito anche di un tocco breve. In passo-passo una CALL al monitor viene eseguita tutta in un passo.
MOSTRA:  equ 0x0040         ; servizio del monitor: display = HL (4 cifre) e A (2 cifre)
PAUSA:   equ 0x0043         ; servizio: aspetta A x 10 ms
TASTO:   equ 0x0046         ; servizio: aspetta un tasto premuto e lasciato
LEGGI:   equ 0x0049         ; servizio: A = tasto premuto ora, oppure FF
         org 0x8000
         ld hl,0            ; HL = contatore esadecimale
         ld c,0             ; C = contatore decimale (BCD)
ciclo:   ld a,c             ; A = contatore decimale
         call MOSTRA        ; display: HL a sinistra, A a destra
         ld b,20            ; B = 20 giri da 10 ms = 0,2 secondi
attesa:  ld a,1             ; 1 x 10 ms
         call PAUSA
         call LEGGI         ; c'è un tasto premuto?
         cp 0xFF            ; FF vuol dire "nessuno"
         jr nz,esci         ; un tasto: esco
         djnz attesa        ; B = B - 1, e se non è zero aspetto ancora
         inc hl             ; +1 al contatore esadecimale
         ld a,c
         add a,1            ; +1 al contatore decimale...
         daa                ; ...e DAA lo corregge in decimale (09+1 -> 10)
         ld c,a
         jr ciclo           ; e ricomincio
esci:    call TASTO         ; aspetto che il tasto venga lasciato
         rst 0x38           ; torno al monitor
