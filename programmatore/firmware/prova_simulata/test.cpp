#include "mock.h"
#include <random>
bool inCrit=false; double now_us=0; double critLast=-1; SPIClass SPI;
#include "core.inc"
// ---------------- modello hardware ----------------
struct MCP{uint8_t reg[0x16]; int st=0; uint8_t op,addr; bool rd;
  void reset(){memset(reg,0,sizeof reg); reg[0]=reg[1]=0xFF;}};
MCP U2m,U3m; int csI=1,csC=1;
bool wpFilo=true; double maxGapCrit=0, maxGapLoad=0;
// EEPROM
uint8_t mem[32768]; bool sdp=false; int pageBase=-1; uint8_t pbuf[64]; bool pvalid[64]; double lastLoad=-1, writeEnd=-1;
int sdpSeqIdx=0; uint8_t lastWritten=0; uint16_t lastWAddr=0; bool togglemode=false;
struct Hist{uint16_t a; uint8_t v;}; std::vector<Hist> loads;
bool prevWE=true; uint16_t latA=0;
bool zBusAck=false; bool resetPressed=false; bool acceso=true; double resetDa=-1,resetA=-1; int impulsiReset=0; bool resetPrima=true; int busConflicts=0, glitchWE=0;
uint8_t gpioB_in(){ // valore letto su porta B di U3
  uint8_t v=0xFF; if(zBusAck) v&=~(1<<4); return v;}
uint16_t busAddr(){ // dipende da U2 iodir/olat
  uint16_t a=0; if(U2m.reg[0]==0 && U2m.reg[1]==0) a=U2m.reg[0x14]|(U2m.reg[0x15]<<8); else a=0xFFFF; return a;}
bool pinOut(MCP&m,int port,int bit){return !(m.reg[port]&(1<<bit));}
bool lvl(MCP&m,int port,int bit){ // livello sul filo (pull-up se ingresso)
  if(pinOut(m,port,bit)) return m.reg[0x14+port]&(1<<bit); return true;}
void commitPage(){ if(pageBase<0)return; for(int i=0;i<64;i++) if(pvalid[i]) mem[pageBase+i]=pbuf[i]; writeEnd=now_us+5000; pageBase=-1; memset(pvalid,0,64);}
void tick(){ // controlla timeout di page load
  if(pageBase>=0 && lastLoad>=0 && now_us-lastLoad>150){ commitPage(); }
}
void evalBus(){
  tick();
  if(resetDa>=0) resetPressed = now_us>=resetDa && now_us<resetA;
  bool rst=lvl(U3m,1,5); if(!rst && resetPrima) impulsiReset++; resetPrima=rst;
  bool busreq=lvl(U3m,1,3);
  zBusAck = !busreq && !resetPressed;
  bool mreq=lvl(U3m,1,0), rd=lvl(U3m,1,1), we=wpFilo?lvl(U3m,1,6):true;
  uint16_t a=busAddr();
  bool ce = !mreq && a!=0xFFFF && !(a&0x8000);
  // conflitto: MCP pilota bus mentre lo Z80 non ha lasciato
  if(!zBusAck && (U2m.reg[0]!=0xFF || U3m.reg[0]!=0xFF)) busConflicts++;
  if(!ce && !we && prevWE) glitchWE++;
  if(ce && prevWE && !we){ latA=a; }
  if(ce && !prevWE && we){ // fronte di salita: carica il byte
    uint8_t d=U3m.reg[0x14]; if(U3m.reg[0]!=0) d=0xFF; // dati non pilotati
    if(inCrit){ if(critLast>=0 && now_us-critLast>maxGapCrit) maxGapCrit=now_us-critLast; critLast=now_us; }
    if(writeEnd>now_us){ /* ignorato durante tWC */ }
    else {
      // SDP
      static const uint16_t sa[6]={0x5555,0x2AAA,0x5555,0x5555,0x2AAA,0x5555}; static const uint8_t sv[6]={0xAA,0x55,0x80,0xAA,0x55,0x20};
      if(sa[sdpSeqIdx]==latA && sv[sdpSeqIdx]==d){ sdpSeqIdx++; if(sdpSeqIdx==6){ sdp=false; sdpSeqIdx=0; pageBase=-1; memset(pvalid,0,64); writeEnd=now_us+10000; lastLoad=-1; prevWE=we; return;} }
      else sdpSeqIdx=(sa[0]==latA&&sv[0]==d)?1:0;
      if(sdp){ /* protetta: carico ignorato ma avvia tWC fittizio */ lastLoad=now_us; }
      else {
        if(pageBase>=0 && (latA&~63)!=pageBase) { commitPage(); }
        if(writeEnd>now_us){} else {
        if(pageBase<0) pageBase=latA&~63;
        pbuf[latA&63]=d; pvalid[latA&63]=true; lastLoad=now_us; lastWritten=d; lastWAddr=latA; }
      }
    }
  }
  prevWE=we;
}
uint8_t readData(){ // valore su D0-D7 letto da U3 porta A
  tick();
  bool mreq=lvl(U3m,1,0), rd=lvl(U3m,1,1); uint16_t a=busAddr();
  bool ce=!mreq && a!=0xFFFF && !(a&0x8000);
  if(ce && !rd){
    if(writeEnd>now_us || pageBase>=0){ // scrittura interna in corso: D7 invertito
      if(pageBase>=0){ // ancora in caricamento: se letto, la pagina parte
        commitPage(); }
      return (uint8_t)((~lastWritten)&0x80) | 0x15;
    }
    return mem[a];
  }
  return 0xFF;
}
uint8_t spiXfer(uint8_t v){
  now_us+=2.6; // ~1 byte a 4 MHz + overhead
  if(!acceso) return 0;                        // senza 5 V gli MCP23S17 non rispondono
  MCP* m = !csI? &U2m : !csC? &U3m : nullptr;
  if(!m) return 0;
  uint8_t ret=0;
  if(m->st==0){ m->op=v; m->rd=v&1; m->st=1; }
  else if(m->st==1){ m->addr=v; m->st=2; }
  else {
    if(m->rd){ if(m==&U3m && m->addr==0x12){ ret=readData(); } else if(m==&U3m && m->addr==0x13) ret=gpioB_in(); else ret=m->reg[m->addr]; }
    else { if(m->addr<0x16) m->reg[m->addr]=v; if(m->addr==0x14) m->reg[0x12]=v; if(m->addr==0x15) m->reg[0x13]=v; }
    m->addr++; evalBus();
  }
  return ret;
}
void digitalWrite(int pin,int v){ now_us+=0.2;
  if(pin==P_CS_IND){ csI=v; if(v) U2m.st=0; }
  if(pin==P_CS_CTL){ csC=v; if(v) U3m.st=0; }
  evalBus(); }
// ---------------- prove ----------------
int run(const char*name, int len, bool sdpOn, bool filo, bool preload, unsigned seed){
  std::mt19937 r(seed); U2m.reset(); U3m.reset(); now_us=0; sdp=sdpOn; wpFilo=filo; pageBase=-1; writeEnd=-1; lastLoad=-1; busConflicts=0; glitchWE=0; maxGapCrit=0; sdpSeqIdx=0; prevWE=true;
  for(int i=0;i<32768;i++) mem[i]=preload? r():0xFF;
  tuttoIngresso();
  lunghezza=len; for(int i=0;i<len;i++) buf[i]=r();
  if(preload) for(int i=0;i<len;i+=3) buf[i]=mem[i];
  double t0=now_us;
  String e=programma();
  int bad=0; for(int i=0;i<len;i++) if(mem[i]!=buf[i]) bad++;
  bool released = U2m.reg[0]==0xFF && U2m.reg[1]==0xFF && U3m.reg[0]==0xFF && (U3m.reg[1]==0xFF);
  printf("%-28s esito=\"%s\" byte_sbagliati=%d conflitti=%d WEspuri=%d maxgap=%.0fus bus_rilasciato=%d tempo=%.1fs\n",name,e.c_str(),bad,busConflicts,glitchWE,maxGapCrit,released,(now_us-t0)/1e6);
  return bad;
}
int falliti=0;
void ok(bool c,const char*t){ printf("  %s %s\n",c?"OK  ":"NO  ",t); if(!c) falliti++; }
void azzera(){ U2m.reset(); U3m.reset(); tuttoIngresso(); impulsiReset=0; resetPrima=true; wpFilo=true; sdp=false; pageBase=-1; writeEnd=-1; lastLoad=-1; sdpSeqIdx=0; prevWE=true; }
bool libero(){ return U2m.reg[0]==0xFF && U2m.reg[1]==0xFF && U3m.reg[0]==0xFF && U3m.reg[1]==0xFF; }
int main(){
  run("monitor 4 KB",4096,false,true,false,1);
  run("EEPROM piena 32 KB",32768,false,true,false,2);
  run("lunghezza dispari 1000",1000,false,true,false,3);
  run("SDP attiva",2048,true,true,false,4);
  run("solo alcune pagine cambiano",8192,false,true,true,5);
  run("filo WP tagliato",512,false,false,false,6);
  resetPressed=true; run("RESET tenuto premuto",512,false,true,false,7); resetPressed=false;
  // trainer spento, con l'ESP32 acceso dal suo cavo USB
  azzera(); lunghezza=512; acceso=false; String e=programma(); acceso=true;
  ok(e.find("acceso")!=std::string::npos && e.find("WP")==std::string::npos, ("trainer spento: "+e).c_str());
  // RESET premuto a meta' di una pagina (e tenuto 200 ms): si ferma subito e non da' la colpa al filo WP
  for(double quando: {500.0, 1500.0, 40000.0}){
    azzera(); for(int i=0;i<4096;i++){ buf[i]=i*7+3; mem[i]=0xFF; } lunghezza=4096; resetDa=now_us+quando; resetA=resetDa+200000; double t0=now_us;
    e=programma(); double ms=(now_us-t0)/1000; resetDa=-1; resetPressed=false;
    ok(e.startsWith("scrittura interrotta") && libero() && ms<quando/1000+120, (e+" (dopo "+String(std::to_string((int)ms))+" ms)").c_str());
  }
  // l'ESP32 si riavvia: con il bus in mano (RESET allo Z80, bus reso), con il bus libero e a trainer spento (niente)
  azzera(); prendiBus(); scriviByte(0x10,0x55); olatB=iodirB=0xFF; bool r=busRimastoPreso();
  ok(r && impulsiReset==1 && libero(), "riavvio con il bus preso: un RESET allo Z80 e il bus e' libero");
  azzera(); r=busRimastoPreso(); ok(!r && impulsiReset==0 && libero(), "riavvio con il bus libero: lo Z80 non se ne accorge");
  azzera(); acceso=false; r=busRimastoPreso(); acceso=true; ok(!r && impulsiReset==0, "avvio a trainer spento: niente");
  return falliti?1:0;
}
