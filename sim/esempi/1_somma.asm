;;titolo Somma di due numeri
;;dati 9000=25 9001=17
;;cosa Somma i due numeri scritti nelle celle 9000 e 9001 e mette il risultato in 9002. Se la somma è più grande di FF (255), in 9003 scrive 01: è il "riporto", come quando in colonna scrivi "riporto 1".
;;prova Il pulsante «Carica nella RAM» mette già 25 in 9000 e 17 in 9001. Sul display: ADDR 8000, poi RUN tenuto premuto 1 secondo. Quando compare PC.8012 il programma è finito: premi ADDR 9002 e leggi 3C. Poi prova a cambiare i numeri con ADDR 9000, DATA e due cifre, e ripeti. Con F0 + 20 vedrai 9002 = 10 e 9003 = 01.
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
