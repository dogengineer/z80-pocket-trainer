// Prova di rete.h senza ESP32: il Wi-Fi e il tempo sono finti.
#include "mock.h"
#include <map>
bool inCrit = false; double now_us = 0, critLast = -1;
const int WIFI_OFF = 0, WIFI_STA = 1, WIFI_AP = 2, WIFI_AP_STA = 3, WL_CONNECTED = 3;
bool casaAccesa = true; int telefoni = 0;           // il mondo fuori
struct { int m = 0; double da = 0; bool cerca = false; std::string pw;
  void mode(int x) { m = x; if (!(x & 1)) cerca = false; } int getMode() { return m; }
  void begin(const char *, const char *) { cerca = true; da = now_us; }
  int status() { return casaAccesa && cerca && now_us - da > 3e6 ? WL_CONNECTED : 0; }   // 3 s per collegarsi
  void softAP(const char *, const char *p) { pw = p; } void softAPdisconnect(bool) {} void disconnect(bool) { cerca = false; }
  int softAPgetStationNum() { return m & 2 ? telefoni : 0; } } WiFi;
struct { void begin(const char *) {} void end() {} } MDNS;
struct { std::string arrivo; int available() { return arrivo.size(); } int read() { int c = arrivo[0]; arrivo.erase(0, 1); return c; } void println(const char *) {} } Serial;
struct Preferences { static std::map<std::string, std::string> v; void begin(const char *, bool) {} void end() {} void remove(const char *k) { v.erase(k); }
  size_t getString(const char *k, char *p, size_t n) { if (!v.count(k)) return 0; snprintf(p, n, "%s", v[k].c_str()); return v[k].size() + 1; }
  size_t putString(const char *k, const char *p) { v[k] = p; return strlen(p); } };
std::map<std::string, std::string> Preferences::v;
const char *RETE_CASA = "casa", *PASSWORD_CASA = "x", *RETE_TRAINER = "Z80-Trainer", *PASSWORD_TRAINER = "z80trainer";
#include "../programmatore_eeprom/rete.h"
int falliti = 0;
void ok(bool c, const char *t) { printf("  %s %s\n", c ? "OK  " : "NO  ", t); if (!c) falliti++; }
void passa(double s, bool occupata = false) { for (double f = now_us + s * 1e6; now_us < f; now_us += 50e3) reteGiro(occupata); }
int main() {
  puts("Rete di casa e rete del trainer");
  reteInizio(); ok(rete == IN_CASA && WiFi.m == WIFI_STA, "all'accensione si collega a casa");
  casaAccesa = false; passa(10); casaAccesa = true; passa(1); ok(rete == IN_CASA, "casa cade per 10 s: resta li'");
  casaAccesa = false; passa(25); ok(rete == NEL_TRAINER && WiFi.m == WIFI_AP, "casa cade per 25 s: crea la rete del trainer");
  passa(125); ok(rete == PROVO_CASA && WiFi.m == WIFI_AP_STA, "dopo 2 minuti cerca di nuovo casa, tenendo accesa la sua");
  passa(20); ok(rete == NEL_TRAINER && WiFi.m == WIFI_AP, "casa non c'e' ancora: torna alla sua");
  telefoni = 1; casaAccesa = true; passa(300); ok(rete == NEL_TRAINER, "un telefono la sta usando: non la tocca");
  telefoni = 0; passa(130, true); ok(rete == NEL_TRAINER, "l'emulatore e' collegato: non la tocca");
  passa(130); ok(rete == IN_CASA && WiFi.m == WIFI_STA, "libera, e casa e' tornata: ci rientra");
  casaAccesa = false; passa(25); passa(121); telefoni = 1; passa(1); ok(rete == NEL_TRAINER, "arriva un telefono mentre cerca casa: smette"); telefoni = 0;
  now_us = 4294960.0 * 1000; reteDa = millis(); passa(30); ok(rete == NEL_TRAINER, "i millisecondi ripartono da zero dopo 49 giorni: niente scherzi");
  casaAccesa = false; reteInizio(); ok(rete == NEL_TRAINER, "accesa senza la rete di casa: crea la sua");
  RETE_CASA = ""; reteInizio(); passa(600); ok(rete == NEL_TRAINER && WiFi.m == WIFI_AP, "senza rete di casa scritta: sempre la sua");
  puts("Password");
  ok(WiFi.pw == "z80trainer" && !passwordCambiata, "di fabbrica");
  ok(!salvaPassword("corta") && !salvaPassword("perch\xC3\xA9 no no") && !salvaPassword(std::string(64, 'a').c_str()), "corta, con accenti o di 64 caratteri: rifiutata");
  ok(salvaPassword("la mia password"), "nuova: salvata"); reteInizio(); ok(WiFi.pw == "la mia password" && passwordCambiata, "alla riaccensione vale quella nuova");
  ok(salvaPassword(std::string(63, 'a').c_str()), "63 caratteri"); reteInizio(); ok(WiFi.pw.size() == 63, "tutti e 63 conservati");
  Serial.arrivo = "passwor\nuna riga lunghissima che non c'entra\npassword\r\n"; ascoltaSeriale(); reteInizio(); ok(WiFi.pw == "z80trainer" && !passwordCambiata, "«password» dal cavo USB: torna quella di fabbrica");
  puts("Indirizzi ammessi");
  for (const char *h : {"192.168.4.1", "192.168.1.40:80", "z80.local", "Z80.LOCAL.", "z80"}) ok(hostAmmesso(h), h);
  for (const char *h : {"", "un-altro-sito.it", "z80.local.sito.it", "192.168.4.1.sito.it", "1.2.3", "1.2.3.4.5", "un-nome-lunghissimo-di-un-altro-sito-ancora.it"}) ok(!hostAmmesso(h), h[0] ? h : "(vuoto)");
  puts(falliti ? "Verifiche NON riuscite" : "Tutte le verifiche riuscite."); return falliti ? 1 : 0;
}
