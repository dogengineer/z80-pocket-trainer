# Prima accensione

La prima scheda è un prototipo: conviene accenderla **un pezzo alla volta**, così se c'è un errore si trova subito e non si rovina
niente. Servono un tester (multimetro) e un caricatore USB-C. Aiutano molto, ma non sono obbligatori: un **alimentatore da banco** con limite di
corrente, una resistenza da **47 ohm, 1 watt** (meglio 2) e un **oscilloscopio**. Calcola due ore con calma.

Comincia con le schede **come arrivano da JLCPCB**: i passi 1 e 2 sulla schedina si fanno prima di saldare i pezzi che mancano.
Sulla principale salda prima i tuoi (resistenze, condensatori, diodi, LED, quarzo, J2, J3).

L'ordine è: schedina da sola, scheda principale senza Z80 e memorie, integrati, e **per ultima la batteria**.

Regole valide per tutti i passi:

- **Togli sempre corrente** (interruttore spento e cavo USB-C staccato) prima di inserire o togliere un pezzo.
- Se senti odore di bruciato, un chip scotta o i 5 volt mancano, stacca tutto e fermati a quel passo.
- **Niente batteria** fino al passo 6.
- Con la schedina non montare **mai** J1 e F1 sulla scheda principale.

## 1. Controlli senza corrente

Le due schede **separate**, zoccoli vuoti, display non inseriti, batteria fuori. Sulla schedina il ponticello **JP2 ancora aperto**.

1. Guarda le saldature con una lente: niente ponti di stagno tra piedini vicini.
2. Tester sul simbolo del **cicalino** (continuità). Non deve suonare tra:

| Dove | Puntale rosso | Puntale nero |
| --- | --- | --- |
| 5 volt della scheda principale | zoccolo di U1, piedino 11 | zoccolo di U1, piedino 29 |
| Uscita dell'IP5306 (schedina) | J4, piedino 1 | J3, piedino 3 |
| Batteria (schedina) | J2, piedino 1 (+) | J2, piedino 2 (−) |
| Ingresso USB (schedina) | J3, piedino 1 (+) | J3, piedino 3 (−) |

   Un bip breve che smette subito è normale: sono i condensatori che si caricano. Un suono continuo è un corto: cercalo prima di andare avanti.
3. Controlla il verso dei diodi: la fascetta va dalla parte segnata sulla serigrafia.
4. Controlla il modulino USB-C: deve avere **due** resistenze segnate 512 (5,1k). Con il cavetto staccato da J3, collega il caricatore e misura
   sulla spina: +5 volt sul filo che andrà al piedino **1**, massa sul piedino **3**, niente sul 2.

## 2. La schedina da sola

Ancora **staccata dalla principale** e con JP2 aperto. Il puntale nero va sul piedino 3 di J3 (massa).

**Con l'alimentatore da banco** (il modo più sicuro):

1. Regola l'alimentatore a **3,8 volt** con limite **0,3 A**. Collegalo a J2 al posto della batteria: + sul piedino 1, − sul 2.
2. Chiudi J4 (interruttore su acceso). Collega la resistenza da 47 ohm tra il **piedino 2 di J4** e la massa: assorbe circa 0,1 A e tiene
   sveglio il chip. Scalda: non toccarla.
3. Misura sul piedino 2 di J4: circa **5,1 volt**. Se è 0, tocca tra loro i due fori di **J5** per mezzo secondo (è il tasto ACCENDI).
4. Con l'oscilloscopio, se lo hai, guarda il piedino 8 di U5: picchi **sotto 5,5 volt** e ondulazione **sotto 150 mV**.

**Con la USB-C**:

5. Stacca l'alimentatore da J2. Collega il caricatore a J3: si accende il LED di ricarica e su J3 leggi circa 5 volt.
   Senza batteria qualche IP5306 non dà i 5 volt in uscita, oppure li dà a singhiozzo: se J3 è a posto e niente scalda, non è un guasto.
   Se hai solo il caricatore, in questo caso prova l'uscita più avanti, con la batteria.
6. Con l'oscilloscopio guarda il piedino 1 di U5 mentre infili il cavo, più volte: non deve superare **5,5 volt**.
7. Tocca U5 e L1: al massimo tiepidi.

Adesso, a corrente staccata, salda il ponticello **JP2** e gli altri pezzi della schedina
([ordine di montaggio](programmatore/README.md#montaggio)).

## 3. Lo XIAO

1. **Prima di saldarlo** collegalo al computer con il suo cavo e carica il programma
   (vedi [programmatore/README.md](programmatore/README.md#firmware-dellesp32)). Una volta saldato, la resistenza R10 può disturbare il primo caricamento;
   gli aggiornamenti si fanno poi a trainer **acceso**.
2. Con il telefono cerca la rete **Z80-Trainer** e apri `http://192.168.4.1`: se vedi la pagina, lo XIAO funziona. Stacca il cavo e saldalo.

## 4. Le due schede insieme, senza Z80 e memorie

1. Accorcia i piedini saldati che sporgono tra le due schede e metti in mezzo un **foglio isolante**: R18 della principale sta sopra il piedino 27 di U3.
2. Unisci le schede, accendi e misura sul piedino 11 dello zoccolo di U1 (nero sul 29): tra **4,5 e 5,2 volt**.
3. Controlla che i 5 volt arrivino a tutti gli zoccoli, nel piedino giusto:

| Zoccolo | + (5 volt) | − (massa) |
| --- | --- | --- |
| U1 Z80 | 11 | 29 |
| U2 EEPROM, U3 RAM | 28 | 14 |
| U4, U9 | 14 | 7 |
| U5 | 16 | 8 |
| U6, U7 | 20 | 10 |
| U8 MAX7219 | 19 | 4 e 9 |

4. Senza corrente inserisci solo **U9 e U4** (clock e reset) e riaccendi. Sul piedino 6 dello zoccolo di U1 il tester trova circa 2,5 volt: è la media
   tra 0 e 5, vuol dire che il clock oscilla. L'oscilloscopio mostra **4 MHz**.
5. Sul piedino 26 dello zoccolo di U1 (il reset) trovi quasi 5 volt, e 0 mentre tieni premuto RESET. Con l'oscilloscopio lo vedi salire **40-100 ms** dopo i 5 volt.

## 5. Gli altri integrati, a gruppi

A ogni riga: togli corrente, inserisci i chip con la **tacca come sulla serigrafia**, ridai corrente, rimisura i 5 volt sul piedino 11 di U1
e tocca i chip nuovi. Se i 5 volt scendono sotto 4,5 o un chip scotta, l'ultimo pezzo inserito è girato o guasto.

| Ordine | Inserisci | Che cosa controllare |
| --- | --- | --- |
| 1 | U5, U2 (EEPROM), U3 (RAM) e U1 (Z80) | dalla pagina dello XIAO scrivi `sim/firmware/monitor.bin`: alla fine deve dire che è tutto uguale. Leggi anche «un byte ogni … us»: sotto 100 va bene, il limite del chip è 150 |
| 2 | nessuno | dall'emulatore collega la scheda, apri il tab **Debug** e premi **Diagnosi**: Z80, EEPROM, linee e RAM devono andare bene. Display e tastiera per ora no: mancano i loro chip |
| 3 | U6, U8 e i sei display | sul display compare la scritta iniziale |
| 4 | U7 | i tasti rispondono. Rifai la **Diagnosi** completa: adesso deve andare bene tutto |

Come si collega l'emulatore è scritto in [programmatore/COLLEGAMENTO.md](programmatore/COLLEGAMENTO.md).

## 6. La batteria

Fallo **con il cavo USB-C staccato** e l'interruttore spento.

Usa solo una 18650 **protetta** che accetti una ricarica di almeno **2,1 A** (per esempio la Samsung INR18650-30Q; non la Panasonic
NCR18650B, che si ferma a 1,6 A).

1. Stacca il cavetto da J2 e metti la cella nel vano, con il **+ verso il segno + inciso nel fondo** (davanti, dalla parte dell'interruttore).
2. Misura sulla spina del cavetto: puntale rosso sul filo che andrà al **+ di J2**, nero sull'altro. Devi leggere **tra +3 e +4,2 volt**.
   Se il numero ha il segno meno, i fili sono invertiti: nei cavetti già pronti i colori non sono sempre gli stessi. Scambiali.
3. Solo adesso infila la spina in J2. (Q2 protegge la schedina se sbagli, ma solo a caricatore staccato: con il caricatore può scaldarsi molto. La misura resta la sicurezza vera.)
4. Accendi con l'interruttore. Se non parte, premi **ACCENDI** per mezzo secondo. Non dare due colpi rapidi (è il comando della torcia)
   e non tenerlo premuto più di 2 secondi (spegne).
5. Durante la prima ricarica resta vicino e tocca ogni tanto la cella e U5: tiepidi va bene, bollenti no.

## 7. Le misure da annotare

Con la batteria, i display accesi e l'emulatore collegato (Wi-Fi attivo), misura i 5 volt sul piedino 11 di U1 in tre momenti:

| Quando | Deve essere | Il tuo valore |
| --- | --- | --- |
| solo batteria | 4,6 volt o più | |
| cavo USB-C **inserito**, batteria in ricarica | **sopra 4,5 volt** | |
| appena **stacchi** il cavo USB-C | sopra 4,5 volt, senza spegnersi | |

La seconda è la più importante: durante la ricarica l'IP5306 passa in uscita la tensione della USB, che può essere più bassa dei suoi 5 volt.
**Finché non hai letto più di 4,5 volt con il cavo inserito, scrivi la EEPROM solo a cavo staccato.**

Poi prova due cose:

- **Spegnimento dalla pagina**: con l'interruttore acceso premi «Spegni il trainer». I 5 volt devono andare a 0. Riaccendi con ACCENDI.
- **Scrittura della EEPROM con il cavo inserito**, solo se la seconda misura è sopra 4,5 volt: alla fine deve dire che è tutto uguale.

Scrivi i valori: servono per decidere se cambiare qualcosa nelle prossime schede.
