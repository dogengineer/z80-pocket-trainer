;;titolo Contatore esadecimale e decimale
;;dati
;;cosa Conta da solo, cinque volte al secondo. Le prime 4 cifre mostrano il conteggio in esadecimale, le ultime 2 lo stesso numero in decimale (da 00 a 99, poi ricomincia). Si ferma quando premi un tasto qualsiasi.
;;passo ADDR 8000 ~ 8000.21 ~ Premi ADDR, poi scrivi 8 0 0 0. ~ ADDR dice al monitor che stai per scrivere un indirizzo. 8000 è la prima cella della RAM, dove il pulsante ha messo il programma: il display mostra l'indirizzo e, dopo il punto, il byte che contiene (21, la prima istruzione). ~ Il monitor scandisce la tastiera ogni pochi millisecondi. Scrive sulla porta 74HCT273 un byte con un solo bit a 0, una riga di tasti alla volta, e legge dal 74HCT244 le 4 colonne: un tasto premuto collega la sua riga alla sua colonna e porta a 0 un bit. Da riga e colonna ricava il codice (ADDR = 10h). Ogni cifra che scrivi entra da destra e l'indirizzo scorre di 4 bit a sinistra: 0008, 0080, 0800, 8000. Poi lo Z80 mette 8000 sul bus indirizzi: A15 = 1 seleziona la SRAM, che risponde con 21 sul bus dati. Infine il monitor manda le 6 cifre al MAX7219 un bit alla volta (bit 5 = DIN, bit 6 = CLK della porta) e chiude con LOAD (bit 7).
;;passo RUN ~ 000*** ~ Tieni premuto RUN finché sul display compare «run», poi lascialo. Consiglio: per questo esempio spegni la «Modalità didattica», oppure togli «Mostra le fasi» e scegli 20 passi al secondo: per contare fino a 1 il programma esegue circa 120 istruzioni. ~ Il programma parte e scrive lui sul display, usando il servizio del monitor in 0040h. Le prime 4 cifre sono HL (esadecimale), le ultime 2 sono C (decimale). ~ Il monitor conta per quanto tempo RUN resta premuto: dopo 1 secondo scrive «run» e aspetta che lo lasci. Poi ricarica nei registri dello Z80 i valori salvati (lo stack pointer SP parte da FE00) e salta a 8000. LD HL,0 e LD C,0 azzerano i contatori. CALL 0040h salva sullo stack l'indirizzo di ritorno e salta al servizio del monitor, in EEPROM. Il servizio trasforma HL e A in 6 cifre e le manda al MAX7219, poi RET torna al programma. Il MAX7219 tiene acceso il display da solo, accendendo le cifre a turno molto velocemente (multiplexing), anche mentre lo Z80 fa altro.
;;passo - ~ 000A10 ~ Guarda il display e aspetta che a sinistra compaia 000A. ~ 000A in esadecimale e 10 in decimale sono lo stesso numero: dieci. In esadecimale dopo 9 vengono A, B, C, D, E, F. ~ Ogni giro fa 20 volte: PAUSA di 10 ms, poi LEGGI per guardare la tastiera. In tutto 0,2 secondi. Poi INC HL (+1 esadecimale) e, per C, ADD A,1 seguito da DAA. Al decimo giro HL = 000A, mentre C: 09 + 1 = 0A. DAA vede che il mezzo byte basso supera 9, aggiunge 6 e ottiene 0A + 06 = 10.
;;passo - ~ 001016 ~ Aspetta ancora che a sinistra compaia 0010. ~ 0010 esadecimale = 1×16 + 0 = 16. A destra c'è 16 perché DAA, dopo ogni +1, corregge il byte in decimale: 09 + 1 diventa 10 e non 0A. ~ Al sedicesimo giro HL passa da 000F a 0010: in esadecimale il riporto alla cifra successiva arriva a 16. C invece passa da 15 a 16: qui DAA non corregge nulla, perché 5 + 1 = 6 non supera 9.
;;passo - ~ PC.8024 ~ Premi un tasto qualsiasi, per esempio 5. ~ Il programma guarda la tastiera ogni 10 ms. Trovato un tasto, aspetta che lo lasci ed esegue FF: sei di nuovo nel monitor. Esempio finito! ~ LEGGI (0049h) scandisce le 5 righe della tastiera e torna con il codice del tasto, oppure FF se nessun tasto è premuto. CP FF accende Z se A = FF. Con un tasto Z = 0, e JR NZ salta a «esci». TASTO (0046h) aspetta che lo lasci, poi l'FF in 8024 (RST 38) torna al monitor.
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
