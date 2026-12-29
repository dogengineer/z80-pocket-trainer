// assembler.js - assemblatore Z80 per la scheda «Firmware» dell'emulatore.
// Sintassi di z80asm: etichette con i due punti, ; commenti, equ, org, defb/db,
// defw/dw, defs/ds, defm, numeri 0x1F, 1Fh, 0b101, %101, 'A', $ = indirizzo attuale.
// La tabella degli opcode e' stata ricavata dal disassemblatore z80dasm e
// controllata con z80asm (sim/firmware/monitor.bin rifatto identico).
// Uso: Z80Asm.assembla(testo) -> {bin, righe, etichette, errori, avvisi}
(function (radice) {
  const TAB = {"nop":[0],"ld bc,nn":[1,"nn"],"ld (bc),a":[2],"inc bc":[3],"inc b":[4],"dec b":[5],"ld b,n":[6,"n"],"rlca":[7],"ex af,af'":[8],"add hl,bc":[9],"ld a,(bc)":[10],"dec bc":[11],"inc c":[12],"dec c":[13],"ld c,n":[14,"n"],"rrca":[15],"djnz e":[16,"e"],"ld de,nn":[17,"nn"],"ld (de),a":[18],"inc de":[19],"inc d":[20],"dec d":[21],"ld d,n":[22,"n"],"rla":[23],"jr e":[24,"e"],"add hl,de":[25],"ld a,(de)":[26],"dec de":[27],"inc e":[28],"dec e":[29],"ld e,n":[30,"n"],"rra":[31],"jr nz,e":[32,"e"],"ld hl,nn":[33,"nn"],"ld (nn),hl":[34,"nn"],"inc hl":[35],"inc h":[36],"dec h":[37],"ld h,n":[38,"n"],"daa":[39],"jr z,e":[40,"e"],"add hl,hl":[41],"ld hl,(nn)":[42,"nn"],"dec hl":[43],"inc l":[44],"dec l":[45],"ld l,n":[46,"n"],"cpl":[47],"jr nc,e":[48,"e"],"ld sp,nn":[49,"nn"],"ld (nn),a":[50,"nn"],"inc sp":[51],"inc (hl)":[52],"dec (hl)":[53],"ld (hl),n":[54,"n"],"scf":[55],"jr c,e":[56,"e"],"add hl,sp":[57],"ld a,(nn)":[58,"nn"],"dec sp":[59],"inc a":[60],"dec a":[61],"ld a,n":[62,"n"],"ccf":[63],"ld b,b":[64],"ld b,c":[65],"ld b,d":[66],"ld b,e":[67],"ld b,h":[68],"ld b,l":[69],"ld b,(hl)":[70],"ld b,a":[71],"ld c,b":[72],"ld c,c":[73],"ld c,d":[74],"ld c,e":[75],"ld c,h":[76],"ld c,l":[77],"ld c,(hl)":[78],"ld c,a":[79],"ld d,b":[80],"ld d,c":[81],"ld d,d":[82],"ld d,e":[83],"ld d,h":[84],"ld d,l":[85],"ld d,(hl)":[86],"ld d,a":[87],"ld e,b":[88],"ld e,c":[89],"ld e,d":[90],"ld e,e":[91],"ld e,h":[92],"ld e,l":[93],"ld e,(hl)":[94],"ld e,a":[95],"ld h,b":[96],"ld h,c":[97],"ld h,d":[98],"ld h,e":[99],"ld h,h":[100],"ld h,l":[101],"ld h,(hl)":[102],"ld h,a":[103],"ld l,b":[104],"ld l,c":[105],"ld l,d":[106],"ld l,e":[107],"ld l,h":[108],"ld l,l":[109],"ld l,(hl)":[110],"ld l,a":[111],"ld (hl),b":[112],"ld (hl),c":[113],"ld (hl),d":[114],"ld (hl),e":[115],"ld (hl),h":[116],"ld (hl),l":[117],"halt":[118],"ld (hl),a":[119],"ld a,b":[120],"ld a,c":[121],"ld a,d":[122],"ld a,e":[123],"ld a,h":[124],"ld a,l":[125],"ld a,(hl)":[126],"ld a,a":[127],"add a,b":[128],"add a,c":[129],"add a,d":[130],"add a,e":[131],"add a,h":[132],"add a,l":[133],"add a,(hl)":[134],"add a,a":[135],"adc a,b":[136],"adc a,c":[137],"adc a,d":[138],"adc a,e":[139],"adc a,h":[140],"adc a,l":[141],"adc a,(hl)":[142],"adc a,a":[143],"sub b":[144],"sub c":[145],"sub d":[146],"sub e":[147],"sub h":[148],"sub l":[149],"sub (hl)":[150],"sub a":[151],"sbc a,b":[152],"sbc a,c":[153],"sbc a,d":[154],"sbc a,e":[155],"sbc a,h":[156],"sbc a,l":[157],"sbc a,(hl)":[158],"sbc a,a":[159],"and b":[160],"and c":[161],"and d":[162],"and e":[163],"and h":[164],"and l":[165],"and (hl)":[166],"and a":[167],"xor b":[168],"xor c":[169],"xor d":[170],"xor e":[171],"xor h":[172],"xor l":[173],"xor (hl)":[174],"xor a":[175],"or b":[176],"or c":[177],"or d":[178],"or e":[179],"or h":[180],"or l":[181],"or (hl)":[182],"or a":[183],"cp b":[184],"cp c":[185],"cp d":[186],"cp e":[187],"cp h":[188],"cp l":[189],"cp (hl)":[190],"cp a":[191],"ret nz":[192],"pop bc":[193],"jp nz,nn":[194,"nn"],"jp nn":[195,"nn"],"call nz,nn":[196,"nn"],"push bc":[197],"add a,n":[198,"n"],"rst 0":[199],"ret z":[200],"ret":[201],"jp z,nn":[202,"nn"],"call z,nn":[204,"nn"],"call nn":[205,"nn"],"adc a,n":[206,"n"],"rst 8":[207],"ret nc":[208],"pop de":[209],"jp nc,nn":[210,"nn"],"out (n),a":[211,"n"],"call nc,nn":[212,"nn"],"push de":[213],"sub n":[214,"n"],"rst 10h":[215],"ret c":[216],"exx":[217],"jp c,nn":[218,"nn"],"in a,(n)":[219,"n"],"call c,nn":[220,"nn"],"sbc a,n":[222,"n"],"rst 18h":[223],"ret po":[224],"pop hl":[225],"jp po,nn":[226,"nn"],"ex (sp),hl":[227],"call po,nn":[228,"nn"],"push hl":[229],"and n":[230,"n"],"rst 20h":[231],"ret pe":[232],"jp (hl)":[233],"jp pe,nn":[234,"nn"],"ex de,hl":[235],"call pe,nn":[236,"nn"],"xor n":[238,"n"],"rst 28h":[239],"ret p":[240],"pop af":[241],"jp p,nn":[242,"nn"],"di":[243],"call p,nn":[244,"nn"],"push af":[245],"or n":[246,"n"],"rst 30h":[247],"ret m":[248],"ld sp,hl":[249],"jp m,nn":[250,"nn"],"ei":[251],"call m,nn":[252,"nn"],"cp n":[254,"n"],"rst 38h":[255],"rlc b":[203,0],"rlc c":[203,1],"rlc d":[203,2],"rlc e":[203,3],"rlc h":[203,4],"rlc l":[203,5],"rlc (hl)":[203,6],"rlc a":[203,7],"rrc b":[203,8],"rrc c":[203,9],"rrc d":[203,10],"rrc e":[203,11],"rrc h":[203,12],"rrc l":[203,13],"rrc (hl)":[203,14],"rrc a":[203,15],"rl b":[203,16],"rl c":[203,17],"rl d":[203,18],"rl e":[203,19],"rl h":[203,20],"rl l":[203,21],"rl (hl)":[203,22],"rl a":[203,23],"rr b":[203,24],"rr c":[203,25],"rr d":[203,26],"rr e":[203,27],"rr h":[203,28],"rr l":[203,29],"rr (hl)":[203,30],"rr a":[203,31],"sla b":[203,32],"sla c":[203,33],"sla d":[203,34],"sla e":[203,35],"sla h":[203,36],"sla l":[203,37],"sla (hl)":[203,38],"sla a":[203,39],"sra b":[203,40],"sra c":[203,41],"sra d":[203,42],"sra e":[203,43],"sra h":[203,44],"sra l":[203,45],"sra (hl)":[203,46],"sra a":[203,47],"srl b":[203,56],"srl c":[203,57],"srl d":[203,58],"srl e":[203,59],"srl h":[203,60],"srl l":[203,61],"srl (hl)":[203,62],"srl a":[203,63],"bit 0,b":[203,64],"bit 0,c":[203,65],"bit 0,d":[203,66],"bit 0,e":[203,67],"bit 0,h":[203,68],"bit 0,l":[203,69],"bit 0,(hl)":[203,70],"bit 0,a":[203,71],"bit 1,b":[203,72],"bit 1,c":[203,73],"bit 1,d":[203,74],"bit 1,e":[203,75],"bit 1,h":[203,76],"bit 1,l":[203,77],"bit 1,(hl)":[203,78],"bit 1,a":[203,79],"bit 2,b":[203,80],"bit 2,c":[203,81],"bit 2,d":[203,82],"bit 2,e":[203,83],"bit 2,h":[203,84],"bit 2,l":[203,85],"bit 2,(hl)":[203,86],"bit 2,a":[203,87],"bit 3,b":[203,88],"bit 3,c":[203,89],"bit 3,d":[203,90],"bit 3,e":[203,91],"bit 3,h":[203,92],"bit 3,l":[203,93],"bit 3,(hl)":[203,94],"bit 3,a":[203,95],"bit 4,b":[203,96],"bit 4,c":[203,97],"bit 4,d":[203,98],"bit 4,e":[203,99],"bit 4,h":[203,100],"bit 4,l":[203,101],"bit 4,(hl)":[203,102],"bit 4,a":[203,103],"bit 5,b":[203,104],"bit 5,c":[203,105],"bit 5,d":[203,106],"bit 5,e":[203,107],"bit 5,h":[203,108],"bit 5,l":[203,109],"bit 5,(hl)":[203,110],"bit 5,a":[203,111],"bit 6,b":[203,112],"bit 6,c":[203,113],"bit 6,d":[203,114],"bit 6,e":[203,115],"bit 6,h":[203,116],"bit 6,l":[203,117],"bit 6,(hl)":[203,118],"bit 6,a":[203,119],"bit 7,b":[203,120],"bit 7,c":[203,121],"bit 7,d":[203,122],"bit 7,e":[203,123],"bit 7,h":[203,124],"bit 7,l":[203,125],"bit 7,(hl)":[203,126],"bit 7,a":[203,127],"res 0,b":[203,128],"res 0,c":[203,129],"res 0,d":[203,130],"res 0,e":[203,131],"res 0,h":[203,132],"res 0,l":[203,133],"res 0,(hl)":[203,134],"res 0,a":[203,135],"res 1,b":[203,136],"res 1,c":[203,137],"res 1,d":[203,138],"res 1,e":[203,139],"res 1,h":[203,140],"res 1,l":[203,141],"res 1,(hl)":[203,142],"res 1,a":[203,143],"res 2,b":[203,144],"res 2,c":[203,145],"res 2,d":[203,146],"res 2,e":[203,147],"res 2,h":[203,148],"res 2,l":[203,149],"res 2,(hl)":[203,150],"res 2,a":[203,151],"res 3,b":[203,152],"res 3,c":[203,153],"res 3,d":[203,154],"res 3,e":[203,155],"res 3,h":[203,156],"res 3,l":[203,157],"res 3,(hl)":[203,158],"res 3,a":[203,159],"res 4,b":[203,160],"res 4,c":[203,161],"res 4,d":[203,162],"res 4,e":[203,163],"res 4,h":[203,164],"res 4,l":[203,165],"res 4,(hl)":[203,166],"res 4,a":[203,167],"res 5,b":[203,168],"res 5,c":[203,169],"res 5,d":[203,170],"res 5,e":[203,171],"res 5,h":[203,172],"res 5,l":[203,173],"res 5,(hl)":[203,174],"res 5,a":[203,175],"res 6,b":[203,176],"res 6,c":[203,177],"res 6,d":[203,178],"res 6,e":[203,179],"res 6,h":[203,180],"res 6,l":[203,181],"res 6,(hl)":[203,182],"res 6,a":[203,183],"res 7,b":[203,184],"res 7,c":[203,185],"res 7,d":[203,186],"res 7,e":[203,187],"res 7,h":[203,188],"res 7,l":[203,189],"res 7,(hl)":[203,190],"res 7,a":[203,191],"set 0,b":[203,192],"set 0,c":[203,193],"set 0,d":[203,194],"set 0,e":[203,195],"set 0,h":[203,196],"set 0,l":[203,197],"set 0,(hl)":[203,198],"set 0,a":[203,199],"set 1,b":[203,200],"set 1,c":[203,201],"set 1,d":[203,202],"set 1,e":[203,203],"set 1,h":[203,204],"set 1,l":[203,205],"set 1,(hl)":[203,206],"set 1,a":[203,207],"set 2,b":[203,208],"set 2,c":[203,209],"set 2,d":[203,210],"set 2,e":[203,211],"set 2,h":[203,212],"set 2,l":[203,213],"set 2,(hl)":[203,214],"set 2,a":[203,215],"set 3,b":[203,216],"set 3,c":[203,217],"set 3,d":[203,218],"set 3,e":[203,219],"set 3,h":[203,220],"set 3,l":[203,221],"set 3,(hl)":[203,222],"set 3,a":[203,223],"set 4,b":[203,224],"set 4,c":[203,225],"set 4,d":[203,226],"set 4,e":[203,227],"set 4,h":[203,228],"set 4,l":[203,229],"set 4,(hl)":[203,230],"set 4,a":[203,231],"set 5,b":[203,232],"set 5,c":[203,233],"set 5,d":[203,234],"set 5,e":[203,235],"set 5,h":[203,236],"set 5,l":[203,237],"set 5,(hl)":[203,238],"set 5,a":[203,239],"set 6,b":[203,240],"set 6,c":[203,241],"set 6,d":[203,242],"set 6,e":[203,243],"set 6,h":[203,244],"set 6,l":[203,245],"set 6,(hl)":[203,246],"set 6,a":[203,247],"set 7,b":[203,248],"set 7,c":[203,249],"set 7,d":[203,250],"set 7,e":[203,251],"set 7,h":[203,252],"set 7,l":[203,253],"set 7,(hl)":[203,254],"set 7,a":[203,255],"in b,(c)":[237,64],"out (c),b":[237,65],"sbc hl,bc":[237,66],"ld (nn),bc":[237,67,"nn"],"neg":[237,68],"retn":[237,69],"im 0":[237,70],"ld i,a":[237,71],"in c,(c)":[237,72],"out (c),c":[237,73],"adc hl,bc":[237,74],"ld bc,(nn)":[237,75,"nn"],"reti":[237,77],"ld r,a":[237,79],"in d,(c)":[237,80],"out (c),d":[237,81],"sbc hl,de":[237,82],"ld (nn),de":[237,83,"nn"],"im 1":[237,86],"ld a,i":[237,87],"in e,(c)":[237,88],"out (c),e":[237,89],"adc hl,de":[237,90],"ld de,(nn)":[237,91,"nn"],"im 2":[237,94],"ld a,r":[237,95],"in h,(c)":[237,96],"out (c),h":[237,97],"sbc hl,hl":[237,98],"rrd":[237,103],"in l,(c)":[237,104],"out (c),l":[237,105],"adc hl,hl":[237,106],"rld":[237,111],"sbc hl,sp":[237,114],"ld (nn),sp":[237,115,"nn"],"in f,(c)":[237,112],"out (c),0":[237,113],"in a,(c)":[237,120],"out (c),a":[237,121],"adc hl,sp":[237,122],"ld sp,(nn)":[237,123,"nn"],"ldi":[237,160],"cpi":[237,161],"ini":[237,162],"outi":[237,163],"ldd":[237,168],"cpd":[237,169],"ind":[237,170],"outd":[237,171],"ldir":[237,176],"cpir":[237,177],"inir":[237,178],"otir":[237,179],"lddr":[237,184],"cpdr":[237,185],"indr":[237,186],"otdr":[237,187],"add ix,bc":[221,9],"add ix,de":[221,25],"ld ix,nn":[221,33,"nn"],"ld (nn),ix":[221,34,"nn"],"inc ix":[221,35],"add ix,ix":[221,41],"ld ix,(nn)":[221,42,"nn"],"dec ix":[221,43],"inc (ix+d)":[221,52,"d"],"dec (ix+d)":[221,53,"d"],"ld (ix+d),n":[221,54,"d","n"],"add ix,sp":[221,57],"ld b,(ix+d)":[221,70,"d"],"ld c,(ix+d)":[221,78,"d"],"ld d,(ix+d)":[221,86,"d"],"ld e,(ix+d)":[221,94,"d"],"ld h,(ix+d)":[221,102,"d"],"ld l,(ix+d)":[221,110,"d"],"ld (ix+d),b":[221,112,"d"],"ld (ix+d),c":[221,113,"d"],"ld (ix+d),d":[221,114,"d"],"ld (ix+d),e":[221,115,"d"],"ld (ix+d),h":[221,116,"d"],"ld (ix+d),l":[221,117,"d"],"ld (ix+d),a":[221,119,"d"],"ld a,(ix+d)":[221,126,"d"],"add a,(ix+d)":[221,134,"d"],"adc a,(ix+d)":[221,142,"d"],"sub (ix+d)":[221,150,"d"],"sbc a,(ix+d)":[221,158,"d"],"and (ix+d)":[221,166,"d"],"xor (ix+d)":[221,174,"d"],"or (ix+d)":[221,182,"d"],"cp (ix+d)":[221,190,"d"],"pop ix":[221,225],"ex (sp),ix":[221,227],"push ix":[221,229],"jp (ix)":[221,233],"ld sp,ix":[221,249],"rlc (ix+d)":[221,203,"d",6],"rrc (ix+d)":[221,203,"d",14],"rl (ix+d)":[221,203,"d",22],"rr (ix+d)":[221,203,"d",30],"sla (ix+d)":[221,203,"d",38],"sra (ix+d)":[221,203,"d",46],"sli (ix+d)":[221,203,"d",54],"srl (ix+d)":[221,203,"d",62],"bit 0,(ix+d)":[221,203,"d",70],"bit 1,(ix+d)":[221,203,"d",78],"bit 2,(ix+d)":[221,203,"d",86],"bit 3,(ix+d)":[221,203,"d",94],"bit 4,(ix+d)":[221,203,"d",102],"bit 5,(ix+d)":[221,203,"d",110],"bit 6,(ix+d)":[221,203,"d",118],"bit 7,(ix+d)":[221,203,"d",126],"res 0,(ix+d)":[221,203,"d",134],"res 1,(ix+d)":[221,203,"d",142],"res 2,(ix+d)":[221,203,"d",150],"res 3,(ix+d)":[221,203,"d",158],"res 4,(ix+d)":[221,203,"d",166],"res 5,(ix+d)":[221,203,"d",174],"res 6,(ix+d)":[221,203,"d",182],"res 7,(ix+d)":[221,203,"d",190],"set 0,(ix+d)":[221,203,"d",198],"set 1,(ix+d)":[221,203,"d",206],"set 2,(ix+d)":[221,203,"d",214],"set 3,(ix+d)":[221,203,"d",222],"set 4,(ix+d)":[221,203,"d",230],"set 5,(ix+d)":[221,203,"d",238],"set 6,(ix+d)":[221,203,"d",246],"set 7,(ix+d)":[221,203,"d",254],"add iy,bc":[253,9],"add iy,de":[253,25],"ld iy,nn":[253,33,"nn"],"ld (nn),iy":[253,34,"nn"],"inc iy":[253,35],"add iy,iy":[253,41],"ld iy,(nn)":[253,42,"nn"],"dec iy":[253,43],"inc (iy+d)":[253,52,"d"],"dec (iy+d)":[253,53,"d"],"ld (iy+d),n":[253,54,"d","n"],"add iy,sp":[253,57],"ld b,(iy+d)":[253,70,"d"],"ld c,(iy+d)":[253,78,"d"],"ld d,(iy+d)":[253,86,"d"],"ld e,(iy+d)":[253,94,"d"],"ld h,(iy+d)":[253,102,"d"],"ld l,(iy+d)":[253,110,"d"],"ld (iy+d),b":[253,112,"d"],"ld (iy+d),c":[253,113,"d"],"ld (iy+d),d":[253,114,"d"],"ld (iy+d),e":[253,115,"d"],"ld (iy+d),h":[253,116,"d"],"ld (iy+d),l":[253,117,"d"],"ld (iy+d),a":[253,119,"d"],"ld a,(iy+d)":[253,126,"d"],"add a,(iy+d)":[253,134,"d"],"adc a,(iy+d)":[253,142,"d"],"sub (iy+d)":[253,150,"d"],"sbc a,(iy+d)":[253,158,"d"],"and (iy+d)":[253,166,"d"],"xor (iy+d)":[253,174,"d"],"or (iy+d)":[253,182,"d"],"cp (iy+d)":[253,190,"d"],"pop iy":[253,225],"ex (sp),iy":[253,227],"push iy":[253,229],"jp (iy)":[253,233],"ld sp,iy":[253,249],"rlc (iy+d)":[253,203,"d",6],"rrc (iy+d)":[253,203,"d",14],"rl (iy+d)":[253,203,"d",22],"rr (iy+d)":[253,203,"d",30],"sla (iy+d)":[253,203,"d",38],"sra (iy+d)":[253,203,"d",46],"sli (iy+d)":[253,203,"d",54],"srl (iy+d)":[253,203,"d",62],"bit 0,(iy+d)":[253,203,"d",70],"bit 1,(iy+d)":[253,203,"d",78],"bit 2,(iy+d)":[253,203,"d",86],"bit 3,(iy+d)":[253,203,"d",94],"bit 4,(iy+d)":[253,203,"d",102],"bit 5,(iy+d)":[253,203,"d",110],"bit 6,(iy+d)":[253,203,"d",118],"bit 7,(iy+d)":[253,203,"d",126],"res 0,(iy+d)":[253,203,"d",134],"res 1,(iy+d)":[253,203,"d",142],"res 2,(iy+d)":[253,203,"d",150],"res 3,(iy+d)":[253,203,"d",158],"res 4,(iy+d)":[253,203,"d",166],"res 5,(iy+d)":[253,203,"d",174],"res 6,(iy+d)":[253,203,"d",182],"res 7,(iy+d)":[253,203,"d",190],"set 0,(iy+d)":[253,203,"d",198],"set 1,(iy+d)":[253,203,"d",206],"set 2,(iy+d)":[253,203,"d",214],"set 3,(iy+d)":[253,203,"d",222],"set 4,(iy+d)":[253,203,"d",230],"set 5,(iy+d)":[253,203,"d",238],"set 6,(iy+d)":[253,203,"d",246],"set 7,(iy+d)":[253,203,"d",254]};
  const REG = new Set(["a","b","c","d","e","h","l","f","i","r","af","af'","bc","de","hl","sp","ix","iy","ixh","ixl","iyh","iyl","nz","z","nc","po","pe","p","m","(hl)","(bc)","(de)","(sp)","(ix)","(iy)","(c)"]);
  const DIRETTIVE = new Set(["org","equ","defb","db","defw","dw","defs","ds","defm","end"]);

  // divide gli operandi sulle virgole fuori da parentesi e virgolette
  function dividi(s) {
    const out = []; let cur = "", liv = 0, q = null;
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (q) { cur += ch; if (ch === q) q = null; continue; }
      if ((ch === "'" || ch === '"') && !(ch === "'" && /af$/i.test(cur.trim()))) { q = ch; cur += ch; continue; }
      if (ch === "(") liv++; if (ch === ")") liv--;
      if (ch === "," && liv === 0) { out.push(cur.trim()); cur = ""; continue; }
      cur += ch;
    }
    if (cur.trim() !== "" || out.length) out.push(cur.trim());
    return out;
  }
  // toglie il commento senza toccare un ; dentro le virgolette
  function senzaCommento(r) {
    let q = null;
    for (let i = 0; i < r.length; i++) {
      const ch = r[i];
      if (q) { if (ch === q) q = null; continue; }
      if (ch === "'" && /af$/i.test(r.slice(0, i))) continue;
      if (ch === "'" || ch === '"') { q = ch; continue; }
      if (ch === ";") return r.slice(0, i);
    }
    return r;
  }

  // valutatore di espressioni: + - * / % & | ^ << >> ~ ( )
  function valuta(expr, simboli, pc, mancanti) {
    let i = 0; const s = expr;
    const spazi = () => { while (i < s.length && /\s/.test(s[i])) i++; };
    function prim() {
      spazi();
      const ch = s[i];
      if (ch === "(") { i++; const v = or(); spazi(); if (s[i] !== ")") throw "manca una parentesi chiusa"; i++; return v; }
      if (ch === "-") { i++; return -prim(); }
      if (ch === "+") { i++; return prim(); }
      if (ch === "~") { i++; return ~prim(); }
      if (ch === "'" || ch === '"') { const j = s.indexOf(ch, i + 1); if (j < 0) throw "manca la virgoletta di chiusura"; const t = s.slice(i + 1, j); i = j + 1; if (t.length !== 1) throw `tra virgolette ci va un solo carattere: ${s}`; return t.charCodeAt(0); }
      let m;
      const resto = s.slice(i);
      if ((m = /^0x([0-9a-f]+)/i.exec(resto))) { i += m[0].length; return parseInt(m[1], 16); }
      if ((m = /^0b([01]+)/i.exec(resto)) || (m = /^%([01]+)/.exec(resto))) { i += m[0].length; return parseInt(m[1], 2); }
      if ((m = /^\$([0-9a-f]+)/i.exec(resto))) { i += m[0].length; return parseInt(m[1], 16); }
      if (resto[0] === "$") { i++; return pc; }
      if ((m = /^([0-9][0-9a-f]*)h\b/i.exec(resto))) { i += m[0].length; return parseInt(m[1], 16); }
      if ((m = /^([0-9]+)b\b/i.exec(resto))) { i += m[0].length; return parseInt(m[1], 2); }
      if ((m = /^[0-9]+/.exec(resto))) { i += m[0].length; return parseInt(m[0], 10); }
      if ((m = /^[A-Za-z_.][A-Za-z0-9_.]*/.exec(resto))) {
        i += m[0].length;
        if (m[0] in simboli) return simboli[m[0]];
        if (mancanti) { mancanti.push(m[0]); return 0; }
        throw `l'etichetta «${m[0]}» non esiste`;
      }
      if (!resto.trim()) throw s.trim() ? `dopo «${s.trim()}» manca un numero o un nome` : "manca un numero o un nome";
      throw `non capisco «${resto.trim()}»`;
    }
    function bin(liv) {
      const OPS = [["|"], ["^"], ["&"], ["<<", ">>"], ["+", "-"], ["*", "/", "%"]];
      if (liv >= OPS.length) return prim();
      let v = bin(liv + 1);
      for (;;) {
        spazi();
        const op = OPS[liv].find(o => s.startsWith(o, i));
        if (!op) return v;
        i += op.length;
        const w = bin(liv + 1);
        if ((op === "/" || op === "%") && w === 0) { if (mancanti && mancanti.length) return 0; throw `divisione per zero in «${s.trim()}»`; }
        v = op === "|" ? v | w : op === "^" ? v ^ w : op === "&" ? v & w : op === "<<" ? v << w : op === ">>" ? v >> w :
            op === "+" ? v + w : op === "-" ? v - w : op === "*" ? v * w : op === "/" ? Math.trunc(v / w) : v % w;
      }
    }
    const or = () => bin(0);
    const v = or(); spazi();
    if (i < s.length) throw `non capisco «${s.slice(i)}»`;
    return v;
  }

  // «(3)» e' un indirizzo, «(3)+(4)» e' un numero: conta se la prima parentesi si chiude proprio in fondo
  function tuttoTraParentesi(o) {
    if (o[0] !== "(") return false;
    let liv = 0, q = null;
    for (let i = 0; i < o.length; i++) {
      const ch = o[i];
      if (q) { if (ch === q) q = null; continue; }
      if (ch === "'" || ch === '"') q = ch;
      else if (ch === "(") liv++;
      else if (ch === ")" && --liv === 0) return i === o.length - 1;
    }
    return false;
  }
  // forme possibili di un operando, per cercare nella tabella. La forma «e» (salto relativo) vale solo per
  // JR e DJNZ: altrove si confonderebbe con il registro E
  function forme(o, salto) {
    const l = o.toLowerCase().replace(/\s+/g, "");
    if (REG.has(l)) return [{k: l}];
    let m;
    if ((m = /^\((ix|iy)([+-].*)\)$/i.exec(o.replace(/\s+/g, "")))) return [{k: `(${m[1].toLowerCase()}+d)`, e: m[2][0] === "-" ? `-(${m[2].slice(1)})` : m[2].slice(1), t: "d"}];
    if (tuttoTraParentesi(o.trim())) { const e = o.trim().slice(1, -1); return [{k: "(nn)", e, t: "nn"}, {k: "(n)", e, t: "n"}]; }
    return [{k: "n", e: o, t: "n"}, {k: "nn", e: o, t: "nn"}, ...(salto ? [{k: "e", e: o, t: "e"}] : [])];
  }
  const LETTERALE = {rst: v => v < 16 ? String(v) : v.toString(16) + "h", im: v => String(v), bit: v => String(v), set: v => String(v), res: v => String(v)};

  // la A si puo' scrivere o no: «sub a,b» vale «sub b», «add b» vale «add a,b»
  const SENZA_A = new Set(["sub","and","or","xor","cp"]);

  function trova(mn, ops, simboli, pc) {
    if (SENZA_A.has(mn) && ops.length === 2 && ops[0].toLowerCase() === "a") ops = ops.slice(1);
    else if (mn === "add" && ops.length === 1) ops = ["a", ...ops];
    const opz = ops.map((o, j) => {
      if (j === 0 && LETTERALE[mn]) { const v = valuta(o, simboli, pc); return [{k: LETTERALE[mn](v)}]; }
      if (mn === "out" && j === 1 && o === "0") return [{k: "0"}, ...forme(o)];
      return forme(o, mn === "jr" || mn === "djnz");
    });
    const comb = [[]];
    for (const f of opz) { const nuove = []; for (const c of comb) for (const x of f) nuove.push([...c, x]); comb.splice(0, comb.length, ...nuove); }
    for (const c of comb) {
      const chiave = mn + (c.length ? " " + c.map(x => x.k).join(",") : "");
      if (TAB[chiave]) return {enc: TAB[chiave], val: c.filter(x => x.t)};
    }
    return null;
  }
  const nomina = (e, v) => /^(0x[0-9a-f]+|\d+|[0-9a-f]+h|\$[0-9a-f]+)$/i.test(e.trim()) ? `il numero ${e.trim()}${/^\d+$/.test(e.trim()) ? "" : " (" + v + ")"}` : `${e.trim()} = ${v}`;
  const lung = enc => enc.reduce((n, x) => n + (x === "nn" ? 2 : 1), 0);

  function assembla(testo) {
    const righe = testo.replace(/\r/g, "").split("\n"), errori = [], avvisi = [];
    const simboli = Object.create(null), info = [];
    // passaggio 1: indirizzi ed etichette
    // il passaggio 2 si ripete finche' i nomi non cambiano piu': un equ puo' usare un nome definito piu' in basso
    for (let passo = 1, giro = 0; ;) {
      let cambia = null; if (passo === 2) avvisi.length = 0;
      const primaDi2 = errori.length;
      let pc = 0; const bin = new Map();
      righe.forEach((riga, n) => {
        const err = msg => { if (passo === 2 || /etichetta.*gi/.test(msg) || /istruzione/.test(msg)) errori.push({riga: n + 1, msg}); };
        const avvisa = (se, msg) => { if (se && passo === 2) avvisi.push({riga: n + 1, msg}); };
        let r = senzaCommento(riga), et = null, m;
        if ((m = /^\s*([A-Za-z_.][A-Za-z0-9_.]*):/.exec(r))) { et = m[1]; r = r.slice(m[0].length); }
        const corpo = r.trim();
        const inizio = pc;
        const mn0 = corpo.split(/\s+/, 1)[0], mn = mn0.toLowerCase(), args = corpo.slice(mn0.length).trim();   // gli spazi dentro le virgolette restano come sono
        if (et && passo === 1 && mn !== "equ") { if (et in simboli) err(`l'etichetta «${et}» è già usata`); simboli[et] = pc; }
        else if (et && passo === 2 && mn !== "equ" && !primaDi2 && simboli[et] !== pc) { simboli[et] = pc; cambia = {riga: n + 1, et}; }
        if (!corpo) { if (passo === 2) info[n] = {ind: inizio, byte: []}; return; }
        try {
          const byte = [], tipi = [];   // tipi: da dove viene ogni byte. "c" comando, "n" "nn" "d" "e" operando, "t" testo; con «:» in fondo se e' scritto con un nome
          const metti = (tipo, e, ...v) => { const nome = tipo !== "t" && /(^|[^\w$])[A-Za-z_.]/.test(String(e).replace(/(["']).*?\1/g, "")); for (const b of v) { byte.push(b); tipi.push(tipo + (nome ? ":" : "")); } };
          if (!args && /^(def[bwsm]|d[bws])$/.test(mn)) throw `dopo «${mn}» manca un numero o un nome`;   // z80asm qui dà errore: senza, la riga non farebbe niente e nessuno lo direbbe
          const strano = (args.match(/(["'])(.*?)\1/g) || []).join("").match(/[^\x00-\x7F]/u);
          avvisa(strano, `«${strano}» non è un carattere ASCII: ne resta un byte solo, che non è una lettera del display`);
          if (mn === "equ") {
            if (!et) throw "equ vuole un nome davanti, per esempio «PORTA: equ 0»";
            const v = valuta(args, simboli, pc, passo === 1 ? [] : null);
            if (passo === 1 && et in simboli && simboli[et] !== v) err(`l'etichetta «${et}» è già usata`);
            if (passo === 2 && simboli[et] !== v) cambia = {riga: n + 1, et};
            simboli[et] = v;
          } else if (mn === "org") { pc = valuta(args, simboli, pc) & 0xFFFF; }
          else if (mn === "defb" || mn === "db" || mn === "defm") {
            for (const a of dividi(args)) {
              if (a.length > 3 && "\"'".includes(a[0]) && a.indexOf(a[0], 1) === a.length - 1) { for (const ch of a.slice(1, -1)) metti("t", "", ch.charCodeAt(0) & 0xFF); continue; }
              const v = valuta(a, simboli, pc, passo === 1 ? [] : null);
              if (passo === 2 && (v < -128 || v > 255)) throw `${nomina(a, v)} non sta in un byte (0-255)`;
              metti(/^(["']).*\1$/.test(a) ? "t" : "n", a, v & 0xFF);
            }
          } else if (mn === "defw" || mn === "dw") {
            for (const a of dividi(args)) { const v = valuta(a, simboli, pc, passo === 1 ? [] : null); avvisa(v < -32768 || v > 65535, `${nomina(a, v)} non sta in 16 bit (0-65535): restano solo i 16 bit bassi, ${v & 0xFFFF}`); metti("nn", a, v & 0xFF, (v >> 8) & 0xFF); }
          } else if (mn === "defs" || mn === "ds") {
            const [q, f] = dividi(args);
            const nq = valuta(q, simboli, pc), vf = f === undefined ? 0 : valuta(f, simboli, pc, passo === 1 ? [] : null);
            if (nq < 0) throw "defs con un numero negativo: il codice prima è già oltre quell'indirizzo";
            if (nq > 65536) throw "defs più grande di tutta la memoria (65536 byte)";
            avvisa(vf < -128 || vf > 255, `${nomina(f || "0", vf)} non sta in un byte (0-255): restano solo gli 8 bit bassi, ${vf & 0xFF}`);
            for (let k = 0; k < nq; k++) metti("n", f || "0", vf & 0xFF);
          } else if (mn === "end") { /* niente */ }
          else {
            const ops = args.trim() ? dividi(args) : [];
            const t = trova(mn, ops, simboli, pc);
            if (!t) throw DIRETTIVE.has(mn) ? `direttiva scritta male: ${corpo}` : TUTTI.has(mn) ? `«${corpo}»: lo Z80 ha l'istruzione ${mn.toUpperCase()}, ma non con questi operandi` : `«${mn}» non è un'istruzione dello Z80`;
            const L = lung(t.enc);
            if (passo === 1) { pc += L; info[n] = {ind: inizio, L}; return; }
            let k = 0;
            for (const x of t.enc) {
              if (typeof x === "number") { metti("c", "", x); continue; }
              const op = t.val[k++], v = valuta(op.e, simboli, inizio);
              if (x === "n") { if (v < -128 || v > 255) throw `${nomina(op.e, v)} non sta in un byte (0-255)`; metti("n", op.e, v & 0xFF); }
              else if (x === "nn") { if (v < -32768 || v > 65535) throw `${op.e} non sta in 16 bit`; metti("nn", op.e, v & 0xFF, (v >> 8) & 0xFF); }
              else if (x === "d") { if (v < -128 || v > 127) throw `lo spostamento ${v} deve stare tra -128 e +127`; metti("d", op.e, v & 0xFF); }
              else if (x === "e") { const dd = v - (inizio + L); if (dd < -128 || dd > 127) throw `il salto relativo arriva solo a 128 byte: qui servono ${dd}. Usa JP al posto di JR`; metti("e", op.e, dd & 0xFF); }
            }
          }
          if (passo === 2) {
            avvisa(byte.some((b, j) => bin.has((inizio + j) & 0xFFFF)), `questi byte vanno sopra altri già scritti in ${(inizio & 0xFFFF).toString(16).toUpperCase().padStart(4, "0")}h: controlla gli ORG`);
            byte.forEach((b, j) => bin.set((inizio + j) & 0xFFFF, b)); info[n] = {ind: inizio, byte, tipi}; }
          pc += byte.length;
        } catch (e) { err(typeof e === "string" ? e : String(e.message || e)); if (passo === 1) pc += 0; }
      });
      if (passo === 1) { passo = 2; continue; }
      if (cambia && !primaDi2) {
        if (++giro < 20) { errori.length = 0; continue; }
        errori.push({riga: cambia.riga, msg: `il valore di «${cambia.et}» non si riesce a calcolare: dipende da se stesso`});
      }
      {
        let max = -1; for (const a of bin.keys()) if (a > max) max = a;
        const out = new Uint8Array(max + 1).fill(0);
        for (const [a, b] of bin) out[a] = b;
        const visti = new Set(); const err = errori.filter(e => { const k = e.riga + e.msg; if (visti.has(k)) return false; visti.add(k); return true; });
        return {bin: out, righe: info, etichette: simboli, errori: err.sort((a, b) => a.riga - b.riga), avvisi};
      }
    }
  }
  const TUTTI = new Set(Object.keys(TAB).map(k => k.split(" ")[0]));
  const api = {assembla, valuta, TAB, REG, dividi, senzaCommento};
  if (typeof module !== "undefined") module.exports = api; else radice.Z80Asm = api;
})(typeof window !== "undefined" ? window : globalThis);
