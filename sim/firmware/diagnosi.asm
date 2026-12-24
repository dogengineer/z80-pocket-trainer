; ===========================================================================
; diagnosi.asm - programmi di prova che il tab Debug dell'emulatore manda alla
; scheda. Stanno in RAM da 8000h; il contenuto di prima viene salvato e rimesso.
; Assemblare e copiare in sim/emulatore/ponte.js:  python3 crea_diagnosi.py
; ===========================================================================
MOSTRA: equ 0x0040
TASTO:  equ 0x0046
SEGM:   equ 0x004C
RIS:    equ 0x81F0              ; appunti del programma
DA:     equ 0x8200              ; RAM provata: da 8200h a FBFFh
FINO:   equ 0xFC

        org 0x8000

; --- 1) prova dello Z80 a velocita' piena ----------------------------------
; Risultati nei registri:  BC = celle di RAM sbagliate,  IX = la prima,
;                          IY = somma dei byte della EEPROM,  HL = firma dei conti
veloce: ld bc,0x0000            ; lunghezza del monitor: la scrive l'emulatore
        ld hl,0
        ld ix,0
v_somma: ld e,(hl)
        ld d,0
        add ix,de
        inc hl
        dec bc
        ld a,b
        or c
        jr nz,v_somma
        ld (RIS),ix

        ld hl,DA                ; ogni cella: contrario, rilettura, valore di prima, rilettura
        ld ix,0
v_cella: ld a,(hl)
        ld e,a
        cpl
        ld (hl),a
        ld d,a
        ld a,(hl)
        ld (hl),e
        cp d
        jr nz,v_male
        ld a,(hl)
        cp e
        jr z,v_bene
v_male: ld a,b
        or c
        jr nz,v_gia
        push hl
        pop ix
v_gia:  inc bc
v_bene: inc hl
        ld a,h
        cp FINO
        jr nz,v_cella
        ld (RIS+2),bc
        ld (RIS+4),ix

        ld hl,0                 ; conti: ogni risultato, con i suoi flag, entra nella firma HL
        ld a,0x37
        ld b,0x5A
        add a,b
        call mischia
        adc a,0x91
        call mischia
        sub 0x23
        call mischia
        sbc a,b
        call mischia
        and 0x7E
        call mischia
        xor 0xC3
        call mischia
        or 0x10
        call mischia
        ld a,0x19
        add a,0x28
        daa
        call mischia
        rlca
        call mischia
        rra
        call mischia
        ld c,0x96
        sla c
        ld a,c
        call mischia
        srl c
        rr b
        ld a,b
        call mischia
        bit 3,c
        call mischia
        set 6,c
        res 1,c
        ld a,c
        neg
        call mischia
        ld b,13                 ; 13 x 11 con DJNZ
        xor a
v_per:  add a,11
        djnz v_per
        call mischia
        push hl                 ; 16 bit e scambi
        ld hl,0x1234
        ld de,0x0FCC
        or a
        adc hl,de
        sbc hl,de
        ex de,hl
        ex af,af'
        exx
        ld hl,0x55AA
        ld a,l
        exx
        ex af,af'
        ex af,af'
        add a,d
        pop hl
        call mischia
        push hl                 ; copia di un blocco e confronto
        ld hl,veloce
        ld de,RIS-16
        ld bc,8
        ldir
        ld hl,RIS-16
        ld de,veloce
        ld b,8
        ld c,0
v_conf: ld a,(de)
        cp (hl)
        jr z,v_ug
        inc c
v_ug:   inc hl
        inc de
        djnz v_conf
        ld a,c
        pop hl
        call mischia

        ld bc,(RIS+2)
        ld ix,(RIS+4)
        ld iy,(RIS)
        ld de,0
        xor a
v_fine: rst 0x38

mischia: push af                ; HL = HL x 3 + AF (senza i bit 3 e 5 di F, che cambiano da Z80 a Z80)
        push af
        pop de
        ld a,e
        and 0xD7
        ld e,a
        push hl
        add hl,hl
        ex (sp),hl
        add hl,de
        pop de
        add hl,de
        pop af
        ret
veloce_fine:

; --- 2) display: tutti i segmenti, poi 123456. Un tasto passa avanti -------
schermo: ld hl,s_tutti
        call SEGM
        call TASTO
        ld hl,s_cifre
        call SEGM
        call TASTO
s_fine: rst 0x38
s_tutti: defb 0xFF,0xFF,0xFF,0xFF,0xFF,0xFF
s_cifre: defb 0x30,0x6D,0x79,0x33,0x5B,0x5F
schermo_fine:

; --- 3) tastiera: mostra il codice di ogni tasto, fino al RESET ------------
tasti:  xor a
t_ancora: ld hl,0
        call MOSTRA
        call TASTO
        jr t_ancora
tasti_fine:
