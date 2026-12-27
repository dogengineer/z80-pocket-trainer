;;titolo Contatore esadecimale e decimale
;;dati
;;cosa Conta da solo, cinque volte al secondo. Le prime 4 cifre mostrano il conteggio in esadecimale, le ultime 2 lo stesso numero in decimale (da 00 a 99, poi ricomincia). Si ferma quando premi un tasto qualsiasi.
;;passo ADDR 8000 ~ 8000.21 ~ Premi ADDR, poi scrivi 8 0 0 0. ~ ADDR vuol dire «adesso ti dico un indirizzo», cioè il numero di una cella di memoria. 8000 è la prima cella della RAM: lì comincia il programma. Il display mostra l'indirizzo e, dopo il punto, il byte che c'è dentro: 21, il primo byte del programma. ~ 1. Il monitor, il programma che sta nella EEPROM, controlla la tastiera di continuo, una riga di tasti alla volta. | 2. Quando trova un tasto premuto, capisce quale è dalla sua riga e dalla sua colonna. | 3. Ogni cifra che premi entra da destra e spinge le altre a sinistra: 0008, 0080, 0800, 8000. | 4. Poi il monitor legge la cella 8000: lo Z80 mette 8000 sul bus indirizzi e risponde la RAM, perché il bit più alto dell'indirizzo (A15) è 1. La RAM mette 21 sul bus dati. | 5. Infine il monitor manda le 6 cifre al MAX7219, il chip che accende il display.
;;passo RUN ~ 000*** ~ Tieni premuto RUN finché sul display compare «run», poi lascialo. Consiglio: per vederlo contare a velocità vera scegli «4 MHz, velocità reale» nella modalità didattica. A mano servono circa 120 istruzioni per arrivare a 1. ~ Il programma parte e scrive lui sul display, con l'aiuto di un servizio del monitor, MOSTRA (in 0040h). Le prime 4 cifre sono il registro HL e contano in esadecimale; le ultime 2 sono il registro C e contano in decimale. ~ 1. Il monitor aspetta che lasci RUN, prepara i registri e salta a 8000. | 2. LD HL,0 e LD C,0 mettono a zero i due contatori. | 3. LD A,C copia C in A, perché il servizio MOSTRA vuole le ultime 2 cifre in A. | 4. CALL 0040h mette da parte nello stack l'indirizzo a cui tornare e salta al servizio MOSTRA, nella EEPROM. | 5. Il servizio trasforma HL e A in 6 cifre, le manda al MAX7219 e con RET torna al programma. | 6. Il MAX7219 tiene acceso il display da solo, anche mentre lo Z80 fa altro.
;;passo - ~ 000A10 ~ Guarda il display e aspetta che a sinistra compaia 000A. ~ 000A in esadecimale e 10 in decimale sono lo stesso numero: dieci. In esadecimale, dopo 9 vengono A, B, C, D, E, F. ~ 1. Ogni giro aspetta 0,2 secondi: 20 volte PAUSA da 10 ms, e dopo ognuna LEGGI guarda se hai premuto un tasto. | 2. Poi INC HL aggiunge 1 al contatore esadecimale. | 3. Per il contatore decimale il programma fa LD A,C, poi ADD A,1, poi DAA. | 4. Al decimo giro HL passa da 0009 a 000A. | 5. Anche il registro A diventa 09 + 1 = 0A, ma la cifra A in decimale non esiste. DAA se ne accorge (la cifra di destra ha superato 9), aggiunge 6 e ottiene 0A + 06 = 10. | 6. LD C,A rimette il risultato in C.
;;passo - ~ 001016 ~ Aspetta ancora che a sinistra compaia 0010. ~ 0010 in esadecimale vale 1 × 16 + 0 = 16. A destra c'è 16 perché DAA tiene il secondo contatore in decimale. ~ 1. Al sedicesimo giro HL passa da 000F a 0010: in esadecimale il riporto alla cifra di sinistra arriva dopo F, cioè a 16. | 2. C passa da 15 a 16: qui DAA non deve correggere nulla, perché 5 + 1 = 6 è già una cifra decimale.
;;passo - ~ PC.8024 ~ Premi un tasto qualsiasi, per esempio 5. ~ Il programma si accorge del tasto, aspetta che lo lasci ed esegue il byte FF: sei di nuovo nel monitor. Esempio finito! ~ 1. LEGGI (0049h) guarda la tastiera e torna con il codice del tasto in A, oppure con FF se nessun tasto è premuto. | 2. CP FF confronta A con FF: se sono uguali accende il flag Z. | 3. Hai premuto un tasto, quindi A non è FF e Z = 0: JR NZ salta a «esci». | 4. TASTO (0046h) aspetta che lasci il tasto. | 5. Il byte FF in 8024 (RST 38) riporta lo Z80 al monitor.
;;mate Lo stesso numero si può scrivere in basi diverse: 0010 in esadecimale = 16 in decimale, 0064 = 100. Per le due cifre decimali lo Z80 ha un trucco, il BCD (decimale codificato in binario): ogni metà del byte tiene una cifra da 0 a 9. Dopo una somma, l'istruzione DAA «aggiusta» il risultato: 09 + 1 darebbe 0A, ma DAA lo corregge in 10, che sul display si legge proprio 10.
;;pratica Qui il programma usa i servizi del monitor: piccole routine già nella EEPROM, a indirizzi fissi. CALL 0040h mostra sul display i registri HL e il registro A, CALL 0043h aspetta, CALL 0049h guarda se c'è un tasto premuto. Così non devi riscrivere ogni volta il codice per il MAX7219. L'attesa di 0,2 secondi è divisa in 20 pause da 10 ms con DJNZ, e dopo ogni pausa il programma guarda la tastiera: così si accorge subito anche di un tocco breve. In passo-passo una CALL al monitor viene eseguita tutta in un passo.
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
         cp 0xFF            ; FF vuol dire "nessun tasto": se A = FF si accende il flag Z
         jr nz,esci         ; un tasto: esco
         djnz attesa        ; B = B - 1, e se non è zero aspetto ancora
         inc hl             ; +1 al contatore esadecimale
         ld a,c
         add a,1            ; +1 al contatore decimale
         daa                ; DAA corregge A in decimale (09+1 -> 10)
         ld c,a
         jr ciclo           ; ricomincio
esci:    call TASTO         ; aspetto che il tasto venga lasciato
         rst 0x38           ; torno al monitor
