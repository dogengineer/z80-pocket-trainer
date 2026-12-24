// =====================================================================
//  rete.h - rete Wi-Fi, password e protezioni della pagina
// =====================================================================
//  Rete: se hai scritto quella di casa ci si collega; se non c'e', o se cade per piu' di 20 s,
//  l'ESP32 crea la rete del trainer. Poi ogni 2 minuti, se nessuno la sta usando, riprova con
//  quella di casa. Tutto senza fermare loop(): la scheda e la pagina continuano a funzionare.
//
//  Protezioni: un sito qualunque aperto nel browser puo' provare a mandare richieste a questa
//  pagina di nascosto. Qui si rispondono solo le richieste scritte con l'indirizzo della schedina
//  e, per quelle che cambiano qualcosa, solo quelle partite dalla sua pagina.
// =====================================================================

const uint32_t RETE_PERSA_MS = 20000;               // casa non risponde da tanto: rete del trainer
const uint32_t RIPROVA_CASA_MS = 2UL * 60 * 1000;   // ogni quanto si cerca di nuovo casa
const uint32_t PROVA_CASA_MS = 15000;               // quanto dura un tentativo

// ----------------------------- PASSWORD ------------------------------
// Quella di fabbrica e' PASSWORD_TRAINER; se la cambi dalla pagina, la tua resta nella memoria dell'ESP32.
Preferences memoria;
char passwordTrainer[64];
bool passwordCambiata = false;

void leggiPassword() {
  memoria.begin("trainer", false);
  passwordCambiata = memoria.getString("password", passwordTrainer, sizeof passwordTrainer) >= 8;
  memoria.end();
  if (!passwordCambiata) snprintf(passwordTrainer, sizeof passwordTrainer, "%s", PASSWORD_TRAINER);
}
// il Wi-Fi vuole da 8 a 63 caratteri; niente accenti, che alcuni telefoni scrivono in modo diverso
bool passwordValida(const char *p) {
  size_t n = strlen(p);
  if (n < 8 || n > 63) return false;
  for (; *p; p++) if (*p < 0x20 || *p > 0x7E) return false;
  return true;
}
bool salvaPassword(const char *p) {                 // vale dalla prossima accensione
  if (!passwordValida(p)) return false;
  memoria.begin("trainer", false);
  bool ok = memoria.putString("password", p) == strlen(p);
  memoria.end();
  if (ok) passwordCambiata = true;
  return ok;
}
// Password dimenticata: col cavo USB, dal monitor seriale di Arduino, si scrive «password»
void ascoltaSeriale() {
  static char riga[16]; static uint8_t n = 0;
  while (Serial.available() > 0) {
    char c = Serial.read();
    if (c != '\r' && c != '\n') { if (n < sizeof riga - 1) riga[n++] = c; continue; }
    riga[n] = 0; n = 0;
    if (strcmp(riga, "password") != 0) continue;
    memoria.begin("trainer", false); memoria.remove("password"); memoria.end();
    Serial.println("Rimessa la password di fabbrica: spegni e riaccendi il trainer");
  }
}

// ----------------------------- RETE ----------------------------------
enum Rete { IN_CASA, NEL_TRAINER, PROVO_CASA };
Rete rete = NEL_TRAINER;
uint32_t reteDa = 0;                                // IN_CASA: ultima volta che c'era; altrimenti da quando sono cosi'

bool inCasa() { return WiFi.status() == WL_CONNECTED; }
void nomeZ80() { MDNS.end(); MDNS.begin("z80"); }   // http://z80.local
void creaRete() {
  WiFi.mode(WIFI_AP);
  WiFi.softAP(RETE_TRAINER, passwordTrainer);
  rete = NEL_TRAINER; reteDa = millis(); nomeZ80();
}
void entraInCasa() { rete = IN_CASA; reteDa = millis(); nomeZ80(); }
void reteInizio() {
  leggiPassword();
  if (strlen(RETE_CASA) > 0) {
    WiFi.mode(WIFI_STA);
    WiFi.begin(RETE_CASA, PASSWORD_CASA);
    for (int i = 0; i < 30 && !inCasa(); i++) delay(500);
    if (inCasa()) { entraInCasa(); return; }
  }
  creaRete();
}
// da chiamare in loop(); true se la rete e' appena cambiata (e quindi si e' appena cominciato ad aspettare qualcuno)
bool reteGiro(bool occupata) {
  if (strlen(RETE_CASA) == 0) return false;
  uint32_t ora = millis();
  if (rete == IN_CASA) {
    if (inCasa()) reteDa = ora;                     // finche' cade per poco si ricollega da solo
    else if (ora - reteDa > RETE_PERSA_MS) { Serial.println("Rete di casa persa: creo quella del trainer"); creaRete(); return true; }
  } else if (rete == NEL_TRAINER) {
    if (occupata || WiFi.softAPgetStationNum() > 0) reteDa = ora;     // cercare casa disturba chi e' collegato
    else if (ora - reteDa > RIPROVA_CASA_MS) { WiFi.mode(WIFI_AP_STA); WiFi.begin(RETE_CASA, PASSWORD_CASA); rete = PROVO_CASA; reteDa = ora; }
  } else if (inCasa()) {
    Serial.println("Ritrovata la rete di casa");
    WiFi.softAPdisconnect(true); WiFi.mode(WIFI_STA); entraInCasa(); return true;
  } else if (WiFi.softAPgetStationNum() > 0 || ora - reteDa > PROVA_CASA_MS) {   // niente da fare, o e' arrivato qualcuno
    WiFi.disconnect(false); WiFi.mode(WIFI_AP); rete = NEL_TRAINER; reteDa = ora;
  }
  return false;
}

// ----------------------------- PROTEZIONI ----------------------------
// L'indirizzo scritto nel browser dev'essere un numero (192.168.4.1) o z80.local. Un sito malevolo puo' far puntare
// il proprio nome alla schedina per farsi passare per la sua pagina, ma non puo' togliersi il nome.
bool hostAmmesso(const char *host) {
  char h[32]; size_t n = strcspn(host, ":");
  if (n == 0 || n >= sizeof h) return false;
  memcpy(h, host, n); h[n] = 0;
  if (h[n - 1] == '.') h[--n] = 0;                  // «z80.local.»
  if (strcasecmp(h, "z80.local") == 0 || strcasecmp(h, "z80") == 0) return true;
  int a, b, c, d; char resto;
  return strspn(h, "0123456789.") == n && sscanf(h, "%d.%d.%d.%d%c", &a, &b, &c, &d, &resto) == 4;
}
