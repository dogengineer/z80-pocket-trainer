;;titolo Somma di due numeri
;;dati 9000=25 9001=17
;;cosa Somma i due numeri scritti nelle celle 9000 e 9001 e mette il risultato in 9002. Se la somma è più grande di FF (255), in 9003 scrive 01: è il "riporto", come quando in colonna scrivi "riporto 1".
;;passo ADDR 8000 ~ 8000.3A ~ Premi ADDR, poi scrivi 8 0 0 0. ~ ADDR dice al monitor che stai per scrivere un indirizzo. 8000 è la prima cella della RAM, dove il pulsante ha messo il programma: il display mostra l'indirizzo e, dopo il punto, il byte che contiene (3A, la prima istruzione).
;;passo RUN ~ PC.8012 ~ Tieni premuto RUN finché sul display compare «run», poi lascialo. ~ RUN tenuto premuto esegue tutto il programma alla velocità vera: 9 istruzioni in pochi milionesimi di secondo. L'ultima, FF (RST 38), restituisce il controllo al monitor, che mostra dov'era arrivato il PC (Program Counter): 8012.
;;passo ADDR 9002 ~ 9002.3C ~ Premi ADDR e scrivi 9 0 0 2. ~ Vai a leggere la cella 9002, dove il programma ha scritto il risultato: 3C. In esadecimale 25 + 17 = 3C; in decimale 37 + 23 = 60, e infatti 3×16 + 12 = 60.
;;passo NEXT ~ 9003.00 ~ Premi NEXT. ~ NEXT passa alla cella successiva. In 9003 il programma scrive il riporto: 00, perché 3C sta comodamente in un byte (massimo FF = 255).
;;passo ADDR 9000 ~ 9000.** ~ Ora cambiamo i numeri. Premi ADDR e scrivi 9 0 0 0. ~ La cella 9000 contiene il primo numero, 25.
;;passo DATA F0 ~ 9000F0. ~ Premi DATA e scrivi F 0. ~ DATA vuol dire «adesso scrivo il contenuto della cella». Il punto si sposta a destra per dirti che stai modificando il byte. F0 = 240.
;;passo NEXT 20 ~ 900120. ~ Premi NEXT e scrivi 2 0. ~ Passi a 9001 restando in scrittura: il secondo numero diventa 20 (cioè 32).
;;passo ADDR 8000 ~ 8000.3A ~ Premi ADDR e scrivi 8 0 0 0. ~ Torni all'inizio del programma per eseguirlo di nuovo.
;;passo RUN ~ PC.8012 ~ Tieni premuto RUN finché sul display compare «run», poi lascialo. ~ Il programma è lo stesso, cambiano solo i dati in 9000 e 9001.
;;passo ADDR 9002 ~ 9002.10 ~ Premi ADDR e scrivi 9 0 0 2. ~ F0 + 20 = 110 esadecimale (240 + 32 = 272): servono 9 bit, ma A ne ha 8. In 9002 restano gli 8 bit bassi, 10; il nono bit è finito nel flag C (Carry).
;;passo NEXT ~ 9003.01 ~ Premi NEXT. ~ Ecco il riporto recuperato con ADC A,0: 01. Letti insieme, 01 e 10 fanno 0110 = 272. È la somma in colonna con il «riporto 1». Esempio finito!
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
