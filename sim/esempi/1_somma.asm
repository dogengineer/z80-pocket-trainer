;;titolo Somma di due numeri
;;dati 9000=25 9001=17
;;cosa Somma i due numeri scritti nelle celle 9000 e 9001 e mette il risultato in 9002. Se la somma è più grande di FF (255), in 9003 scrive 01: è il "riporto", come quando in colonna scrivi "riporto 1".
;;prova Premi «Carica nella RAM». Il programma va da 8000 e i numeri da sommare in 9000 (25) e 9001 (17). Il display mostra 8000.3A: la cella 8000 contiene 3A, il primo byte del programma. | Premi ADDR e scrivi 8 0 0 0. Vedi 8000.3A: il programma partirà da qui. | Tieni premuto RUN: dopo un secondo compare «run». Lascia RUN. | Vedi PC.8012: il programma è finito sul byte FF in 8012 e il monitor ha ripreso il controllo. | Premi ADDR e scrivi 9 0 0 2. Vedi 9002.3C: 25 + 17 = 3C. | Premi NEXT. Vedi 9003.00: nessun riporto. | Ora cambia i numeri. Premi ADDR e scrivi 9 0 0 0 (vedi 9000.25). Premi DATA e scrivi F 0 (vedi 9000F0.). Premi NEXT e scrivi 2 0 (vedi 900120.). | Premi ADDR, scrivi 8 0 0 0 e tieni premuto RUN finché compare «run». Lascialo. | Premi ADDR e scrivi 9 0 0 2: vedi 9002.10. Premi NEXT: vedi 9003.01. Il risultato è 0110, cioè F0 + 20 con il riporto.
;;mate 25 + 17 in esadecimale fa 3C. In decimale è 37 + 23 = 60, e 3C vale 3×16 + 12 = 60. Il registro A ha 8 bit, quindi può contenere da 00 a FF (da 0 a 255). F0 + 20 = 110 in esadecimale, cioè 240 + 32 = 272: non sta in 8 bit. In A resta 10 (gli 8 bit bassi) e il nono bit va nel flag C (Carry, riporto). ADC A,0 somma ad A quel riporto: così recuperiamo il "1" che non ci stava.
;;pratica Lo Z80 sa fare solo somme di 8 bit alla volta. Per i numeri più grandi si sommano prima i byte bassi e poi quelli alti con ADC, che aggiunge il riporto. È lo stesso metodo della somma in colonna, solo con "cifre" da 0 a 255.
         org 0x8000
         ld a,(0x9000)      ; A = primo numero, letto dalla cella 9000
         ld b,a             ; lo copio in B per tenerlo da parte
         ld a,(0x9001)      ; A = secondo numero, dalla cella 9001
         add a,b            ; A = A + B. Se il risultato supera FF il flag C diventa 1
         ld (0x9002),a      ; scrivo il risultato (8 bit bassi) nella cella 9002
         ld a,0             ; A = 0. LD non cambia i flag: il riporto C resta com'era
         adc a,0            ; A = 0 + 0 + C: diventa 00 oppure 01
         ld (0x9003),a      ; scrivo il riporto nella cella 9003
         rst 0x38           ; byte FF: torno al monitor, che mostra i registri
