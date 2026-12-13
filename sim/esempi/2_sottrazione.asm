;;titolo Sottrazione e numeri negativi
;;dati 9000=05 9001=07
;;cosa Calcola 9000 − 9001 e mette il risultato in 9002. Se il secondo numero è più grande del primo, il risultato è "negativo": in 9003 scrive 01 per dire che c'è stato un prestito.
;;prova Il pulsante mette 05 in 9000 e 07 in 9001. ADDR 8000, RUN tenuto premuto. Poi ADDR 9002: leggi FE, e in 9003 c'è 01. Prova anche 30 − 12: il risultato è 1E e 9003 vale 00.
;;mate 5 − 7 = −2. Ma un byte non ha il segno meno! Lo Z80 conta "girando la ruota" all'indietro: 00 − 1 = FF, 00 − 2 = FE. È il complemento a 2: FE si legge come −2 se decidi che i numeri da 80 a FF sono negativi (da −128 a −1). Per trovare il valore: 100 − FE = 02, quindi −2. Il flag C (qui vuol dire "prestito") si accende quando il secondo numero è più grande del primo.
;;pratica Con lo stesso byte puoi intendere due cose: da 0 a 255 (senza segno) oppure da −128 a +127 (con segno). È il programma a deciderlo; la CPU fa sempre la stessa operazione. Il flag C serve per i numeri senza segno, il flag S (bit 7) dice se il risultato "con segno" è negativo.
         org 0x8000
         ld a,(0x9001)      ; A = secondo numero (quello da togliere)
         ld b,a             ; lo metto in B
         ld a,(0x9000)      ; A = primo numero
         sub b              ; A = A - B. Se B era più grande, C = 1 (prestito)
         ld (0x9002),a      ; scrivo il risultato nella cella 9002
         ld a,0             ; A = 0, i flag restano
         adc a,0            ; A = 00 oppure 01 secondo il prestito
         ld (0x9003),a      ; scrivo il prestito nella cella 9003
         rst 0x38           ; torno al monitor
