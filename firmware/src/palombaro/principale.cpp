// Firmware 0.3 del palombaro (sottofasi 4.2–5.6): stati MANUALE, CALIBRAZIONE, HOLD, TRACKING e SAFE, con i controllori.
// 0.3 (5 dicembre): TRACKING con i profili del comando P (5.4), PID su un anello come confronto della cascata (5.2,
// K,U e K,G), tempo di calcolo del ciclo nella riga A (5.6). 0.3.2 (7 dicembre): prefiltro del riferimento in HOLD
// (K,F), contro la sovraelongazione dei gradini. 0.3.3 (7 dicembre): disturbo di prova sul servo (D) per la 5.2.
// 0.3.4 (7 dicembre): filtro α-β sulla quota della telecamera (K,A, sottofase 5.3), spento all'accensione.
// Contratto: docs/protocollo.md (versione 1, più i comandi R e K e la riga C descritti lì). 0.1: sottofase 2.5.
//
// Tutto gira in un solo ciclo periodico da 10 ms (100 Hz), in un task di FreeRTOS: lettura dei messaggi dal Mac,
// lettura del sensore, controllori, regole di sicurezza, un passo della rampa del servo e la telemetria T.
// Cascata (analisi/progetto_controllori.m): ogni 3 cicli l'anello esterno sulla quota sceglie la pressione voluta
// (equilibrio stimato p0 + rho g h_rif, più la correzione del PID o dell'On-Off); a ogni ciclo l'anello interno PI
// muove il servo finché la pressione è quella voluta. Le parti senza Arduino (controllo, supervisore, calibrazione,
// protocollo) hanno i loro test sul Mac: pio test -e protocollo.
#include <Arduino.h>
#include <cmath>
#include <cstdarg>
#include <cstdlib>
#include <cstring>
#include <esp_system.h>
#include <esp_timer.h>

#include "calibrazione.h"
#include "controllo.h"
#include "profilo.h"
#include "protocollo.h"
#include "sensore.h"
#include "siringa.h"
#include "supervisore.h"

namespace {

using supervisore::Stato;

constexpr const char* VERSIONE = "0.3.4";  // 0.3.1 (5 dic): limiti di pressione rispetto alla stanza
constexpr int VERSIONE_PROTOCOLLO = 1;
constexpr uint32_t BAUD = 460800;                 // decisione 1
constexpr uint32_t PERIODO_MS = 10;               // 100 Hz
constexpr int64_t PERIODO_US = PERIODO_MS * 1000;
constexpr uint32_t CICLI_AL_SECONDO = 1000 / PERIODO_MS;
constexpr uint32_t CICLI_ANELLO_ESTERNO = 3;      // 30 ms: circa 33 Hz, la quota arriva a 60 Hz
constexpr float RHO_G = 9782.5f;                  // Pa/m, pendenza della retta di equilibrio (3.1, 3.2)
constexpr long QUOTA_RIF_MIN_DMM = 100;           // 1 cm
constexpr long QUOTA_RIF_MAX_DMM = 1700;          // 17 cm: oltre c'è il menisco della superficie

struct Contatori {
  uint32_t errControllo = 0;
  uint32_t errFormato = 0;
  uint32_t persi = 0;       // salti nei numeri di sequenza di Z e B
  uint32_t letture = 0;     // letture valide del sensore nell'ultimo secondo
  int64_t scartoMaxUs = 0;  // massimo |periodo − 10 ms| nell'ultimo secondo
  uint32_t ritardi = 0;     // cicli arrivati in ritardo di più di un periodo (dall'avvio)
  int64_t calcoloMaxUs = 0;     // 0.3: tempo di calcolo del ciclo più lungo nell'ultimo secondo
  int64_t calcoloSommaUs = 0;   // ... e somma, per la media (carico = media / 10 ms)
  uint32_t cicliMisurati = 0;
};

struct Quota {
  bool ricevuta = false;
  float m = 0.0f;           // metri sopra P1 fermo sul fondo
  uint32_t istanteMs = 0;   // millis() dell'istante a cui si riferisce (arrivo − età)
  long etaMs = 0;
  int vista = 2;            // 0 trovato, 1 buco breve, 2 perso
  float f = 0.0f;           // 0.3.4: quota passata dal filtro α-β, quella che vedono i controllori
};

// Guadagni iniziali dal progetto in simulazione (analisi/progetto_controllori.m, 5 novembre): PI della pressione
// 0,02 °/Pa e 0,4 °/(Pa·s); PID della quota 475 Pa/cm, 11,9 Pa/(cm·s), 400 Pa·s/cm, N = 10. Si cambiano con K.
controllo::Pi pi{0.02f, 0.4f, 0.01f, siringa::DECIMI_MIN / 10.0f, siringa::DECIMI_MAX / 10.0f};
controllo::Pid pid{47500.0f, 1190.0f, 40000.0f, 10.0f, 0.03f, -2000.0f, 2000.0f};
controllo::OnOff onOff{0.005f, 700.0f};
// 0.3.2: prefiltro del riferimento della quota, spento all'accensione (τ = 0, come la 0.3.1); si accende con K,F.
controllo::Prefiltro prefiltro{0.0f, 0.03f};
constexpr float PREFILTRO_TAU_MAX_S = 10.0f;
// 0.3.3: disturbo di prova sul servo (comando D), solo in HOLD; si ferma a ogni cambio di stato.
controllo::Disturbo disturbo;
controllo::AlfaBeta alfaBeta;                     // 0.3.4: spento (α = 1, β = 0) finché non arriva K,A
constexpr long DISTURBO_MAX_DECIMI = 300;      // ±30°, circa ±900 Pa con la pendenza della 4.7
constexpr long DISTURBO_MIN_MS = 100;
constexpr long DISTURBO_MAX_MS = 10000;
// 0.3: PID su un anello (quota → servo). Guadagni iniziali: quelli della cascata divisi per la pendenza della
// tabella comando → pressione (circa 36 Pa/°, 0,16 ml/°); la pendenza vera arriva dalla 4.7 con K,G.
constexpr float PA_PER_GRADO_INIZIALE = 36.0f;
constexpr float PRESSIONE_MIN_PA = 70000.0f;   // K,E e K,S (0.3.1: era 90 kPa, troppo stretto in montagna)
constexpr float PRESSIONE_MAX_PA = 110000.0f;
controllo::UnAnello unAnello{controllo::Pid{47500.0f / PA_PER_GRADO_INIZIALE, 1190.0f / PA_PER_GRADO_INIZIALE,
                                            40000.0f / PA_PER_GRADO_INIZIALE, 10.0f, 0.03f, 0.0f, 0.0f},
                             PA_PER_GRADO_INIZIALE, siringa::DECIMI_MIN / 10.0f, siringa::DECIMI_MAX / 10.0f};
enum class Esterno { PID, ON_OFF, UN_ANELLO };    // anello esterno in HOLD e TRACKING: lo sceglie K,Z, K,O o K,U
Esterno esterno = Esterno::PID;
profilo::Profilo prof{profilo::Tipo::GRADINI, 0.07f, 0.03f, 20000};
uint32_t inizioProfiloMs = 0;
supervisore::Soglie soglie;
supervisore::StimaStanza stanza;   // 0.3.1: pressione della stanza, per i limiti del supervisore
calibrazione::Parametri parCalibrazione;
calibrazione::Stato statoCalibrazione;

Stato stato = Stato::MANUALE;
Contatori cont;
bool sensoreOk = false;
sensore::Lettura ultima{0.0f, 0.0f};
Quota quota;
uint32_t ultimaRigaMacMs = 0;
uint32_t msErroreGrande = 0;
bool p0Noto = false;
float p0 = 0.0f;                  // Pa, pressione di equilibrio con P1 sul fondo
float quotaRif = 0.05f;           // m
float pVoluta = 0.0f;             // Pa, riferimento dell'anello interno (0 in MANUALE e SAFE)
float correzione = 0.0f;          // Pa, uscita dell'anello esterno
uint32_t seqT = 0;
uint32_t seqC = 0;
long ultimaSeqZ = -1;
long ultimaSeqB = -1;
char riga[protocollo::RIGA_MAX + 1];
size_t lunghezzaRiga = 0;
bool rigaTroppoLunga = false;

const char* nomeStato(Stato s) {
  switch (s) {
    case Stato::CALIBRAZIONE: return "CALIBRAZIONE";
    case Stato::HOLD: return "HOLD";
    case Stato::SAFE: return "SAFE";
    case Stato::TRACKING: return "TRACKING";
    default: return "MANUALE";
  }
}

char letteraStato(Stato s) {
  switch (s) {
    case Stato::CALIBRAZIONE: return 'C';
    case Stato::HOLD: return 'H';
    case Stato::SAFE: return 'S';
    case Stato::TRACKING: return 'T';
    default: return 'M';
  }
}

const char* nomeRiavvio() {
  switch (esp_reset_reason()) {
    case ESP_RST_POWERON: return "POWERON";
    case ESP_RST_BROWNOUT: return "BROWNOUT";
    case ESP_RST_SW: return "SW";
    case ESP_RST_PANIC: return "PANIC";
    case ESP_RST_EXT: return "EXT";
    default: return "ALTRO";
  }
}

// Una riga del protocollo: il corpo si scrive come con printf, "$", controllo e "\n" li aggiunge componi().
void invia(const char* formato, ...) {
  char corpo[protocollo::RIGA_MAX];
  va_list argomenti;
  va_start(argomenti, formato);
  vsnprintf(corpo, sizeof(corpo), formato, argomenti);
  va_end(argomenti);
  char buf[protocollo::RIGA_MAX + 2];
  const size_t n = protocollo::componi(buf, sizeof(buf), corpo);
  if (n > 0) Serial.write(reinterpret_cast<const uint8_t*>(buf), n);
}

bool automatico(Stato s) { return s == Stato::CALIBRAZIONE || s == Stato::HOLD || s == Stato::TRACKING; }

// Il PI della pressione muove il servo in CALIBRAZIONE sempre, in HOLD e TRACKING solo con la cascata.
bool piAttivo() { return stato == Stato::CALIBRAZIONE || (automatico(stato) && esterno != Esterno::UN_ANELLO); }

void cambiaStato(Stato nuovo, const char* motivo) {
  if (nuovo == stato) return;
  invia("X,%s,%s,%s", nomeStato(stato), nomeStato(nuovo), motivo);
  stato = nuovo;
  controllo::ferma(disturbo);                     // 0.3.3: un disturbo vale solo nello stato in cui è partito
  siringa::velocita(automatico(nuovo) ? siringa::VELOCITA_CONTROLLO : siringa::VELOCITA_MANUALE);
  if (!automatico(nuovo)) pVoluta = 0.0f;
}

// SAFE (decisioni 3 e 9): stantuffo spinto e P1 a fondo; per sovrapressione invece il servo si ferma dov'è.
void entraInSafe(const char* motivo) {
  cambiaStato(Stato::SAFE, motivo);
  // 10 nov: se il servo non ha mai ricevuto un comando resta spento (decisione 11): prima SAFE lo accendeva
  // direttamente a 146 senza rampa, e collegando l'alimentatore sarebbe scattato da dov'era (SAFE SENSORE all'avvio).
  if (strcmp(motivo, "PRESSIONE") == 0 || !siringa::attivo()) siringa::ferma();
  else siringa::vaiA(siringa::DECIMI_SAFE);
}

bool quotaFresca(uint32_t adessoMs) {
  return quota.ricevuta && quota.vista != 2 && adessoMs - quota.istanteMs <= soglie.quotaMutaMs;
}

void contaSequenza(long seq, long& ultimaSeq) {
  if (ultimaSeq >= 0 && seq > ultimaSeq + 1) cont.persi += static_cast<uint32_t>(seq - ultimaSeq - 1);
  ultimaSeq = seq;
}

void rigaQuota(const protocollo::Messaggio& m) {
  long seq = 0, dmm = 0, eta = 0, vista = 0;
  if (m.n != 4 || !protocollo::intero(m.campi[0], seq) || !protocollo::intero(m.campi[1], dmm) ||
      !protocollo::intero(m.campi[2], eta) || !protocollo::intero(m.campi[3], vista) || eta < 0) {
    cont.errFormato++;
    return;
  }
  contaSequenza(seq, ultimaSeqZ);
  quota.ricevuta = true;
  quota.m = static_cast<float>(dmm) / 10000.0f;
  quota.etaMs = eta;
  const uint32_t istantePrima = quota.istanteMs;
  quota.istanteMs = millis() - static_cast<uint32_t>(eta);
  quota.vista = static_cast<int>(vista);
  // 0.3.4: il filtro α-β avanza solo sui fotogrammi in cui P1 è stato trovato; con un buco riparte da capo.
  if (quota.vista == 0) {
    const float dtS = static_cast<float>(static_cast<int32_t>(quota.istanteMs - istantePrima)) / 1000.0f;
    quota.f = controllo::passo(alfaBeta, quota.m, dtS);
  } else {
    controllo::azzera(alfaBeta);
    quota.f = quota.m;
  }
}

void comandoServo(const protocollo::Messaggio& m) {
  long decimi = 0;
  if (m.n != 1 || !protocollo::intero(m.campi[0], decimi)) {
    cont.errFormato++;
    return;
  }
  if (stato != Stato::MANUALE) {
    invia("NO,S,%s", nomeStato(stato));
  } else if (decimi < siringa::DECIMI_MIN || decimi > siringa::DECIMI_MAX) {
    invia("NO,S,FUORI_LIMITI");
  } else {
    siringa::vaiA(static_cast<int>(decimi));
    invia("OK,S");
  }
}

// Avvio degli anelli: l'integrale del PI parte dalla posizione attuale del servo, così il servo non salta.
void avviaControllo() {
  controllo::azzera(pi, static_cast<float>(siringa::posizione()) / 10.0f);
  controllo::azzera(pid, quota.f);
  controllo::azzera(onOff);
  controllo::azzera(prefiltro, quota.f);           // 0.3.2: il riferimento filtrato parte da dove è P1
  controllo::azzera(unAnello, quota.f, static_cast<float>(siringa::posizione()) / 10.0f, ultima.pressionePa);
  msErroreGrande = 0;
}

void comandoModalita(const protocollo::Messaggio& m) {
  const uint32_t adesso = millis();
  if (m.n != 1) {
    cont.errFormato++;
    return;
  }
  const char* richiesta = m.campi[0];
  if (strcmp(richiesta, "SAFE") == 0) {
    entraInSafe("RICHIESTA");
    invia("OK,M");
  } else if (strcmp(richiesta, "MANUALE") == 0) {
    if (!sensoreOk) { invia("NO,M,SENSORE"); return; }
    siringa::ferma();                             // da qualunque stato: il servo resta dov'è
    cambiaStato(Stato::MANUALE, "RICHIESTA");
    invia("OK,M");
  } else if (strcmp(richiesta, "CALIBRAZIONE") == 0 || strcmp(richiesta, "HOLD") == 0) {
    const bool hold = strcmp(richiesta, "HOLD") == 0;
    if (stato == Stato::SAFE) { invia("NO,M,SAFE"); return; }       // prima MANUALE: decide una persona
    if (!sensoreOk) { invia("NO,M,SENSORE"); return; }
    if (!siringa::attivo()) { invia("NO,M,SERVO_FERMO"); return; }  // il servo deve aver ricevuto S
    if (!quotaFresca(adesso)) { invia("NO,M,QUOTA"); return; }
    if (hold && !p0Noto) { invia("NO,M,EQUILIBRIO"); return; }      // serve CALIBRAZIONE o K,E
    avviaControllo();
    if (!hold) calibrazione::avvia(statoCalibrazione, ultima.pressionePa);
    cambiaStato(hold ? Stato::HOLD : Stato::CALIBRAZIONE, "RICHIESTA");
    invia("OK,M");
  } else if (strcmp(richiesta, "TRACKING") == 0) {
    invia("NO,M,USA_P");                          // 0.3: in TRACKING si entra da HOLD con il comando P
  } else {
    invia("NO,M,NON_DISPONIBILE");
  }
}

void comandoRiferimento(const protocollo::Messaggio& m) {
  long dmm = 0;
  if (m.n != 1 || !protocollo::intero(m.campi[0], dmm)) {
    cont.errFormato++;
  } else if (stato == Stato::TRACKING) {
    invia("NO,R,TRACKING");                       // il riferimento lo dà il profilo; prima M,HOLD
  } else if (dmm < QUOTA_RIF_MIN_DMM || dmm > QUOTA_RIF_MAX_DMM) {
    invia("NO,R,FUORI_LIMITI");
  } else {
    quotaRif = static_cast<float>(dmm) / 10000.0f;
    invia("OK,R");
  }
}

// P,tipo,centro_dmm,ampiezza_dmm,periodo_ms (0.3, sottofase 5.4): solo da HOLD, con la quota fresca; il profilo
// parte subito e alla fine si torna in HOLD da soli (X,TRACKING,HOLD,FINE_PROFILO), con il riferimento al centro.
void comandoProfilo(const protocollo::Messaggio& m) {
  long centro = 0, ampiezza = 0, periodo = 0;
  profilo::Tipo tipo = profilo::Tipo::GRADINI;
  if (m.n != 4 || !protocollo::intero(m.campi[1], centro) || !protocollo::intero(m.campi[2], ampiezza) ||
      !protocollo::intero(m.campi[3], periodo)) {
    cont.errFormato++;
    return;
  }
  if (!profilo::tipoDaNome(m.campi[0], tipo)) { invia("NO,P,SCONOSCIUTO"); return; }
  const profilo::Profilo nuovo{tipo, static_cast<float>(centro) / 10000.0f, static_cast<float>(ampiezza) / 10000.0f,
                               periodo > 0 ? static_cast<uint32_t>(periodo) : 0u};
  if (!profilo::valido(nuovo, QUOTA_RIF_MIN_DMM / 10000.0f, QUOTA_RIF_MAX_DMM / 10000.0f)) {
    invia("NO,P,FUORI_LIMITI");
    return;
  }
  if (stato != Stato::HOLD) { invia("NO,P,%s", nomeStato(stato)); return; }
  if (!quotaFresca(millis())) { invia("NO,P,QUOTA"); return; }
  prof = nuovo;
  inizioProfiloMs = millis();
  quotaRif = profilo::riferimento(prof, 0);
  cambiaStato(Stato::TRACKING, "PROFILO");
  invia("OK,P");
}

// D,gradi_decimi,durata_ms (0.3.3, sottofase 5.2): per la durata si sommano i gradi al comando del servo, dopo il
// controllore. Solo in HOLD; ±30°, fra 0,1 e 10 s. Positivo = più pressione (P1 scende).
void comandoDisturbo(const protocollo::Messaggio& m) {
  long decimi = 0, durata = 0;
  if (m.n != 2 || !protocollo::intero(m.campi[0], decimi) || !protocollo::intero(m.campi[1], durata)) {
    cont.errFormato++;
    return;
  }
  if (labs(decimi) > DISTURBO_MAX_DECIMI || durata < DISTURBO_MIN_MS || durata > DISTURBO_MAX_MS) {
    invia("NO,D,FUORI_LIMITI");
    return;
  }
  if (stato != Stato::HOLD) { invia("NO,D,%s", nomeStato(stato)); return; }
  controllo::avvia(disturbo, static_cast<float>(decimi) / 10.0f, millis(), static_cast<uint32_t>(durata));
  Serial.printf("# disturbo sul servo: %+.1f gradi per %ld ms\n", disturbo.gradi, durata);
  invia("OK,D");
}

// Cambiando anello esterno mentre il controllo è acceso si riparte da dove è il servo, come all'avvio:
// passando dal PID su un anello alla cascata l'integrale del PI sarebbe vecchio.
void scegliEsterno(Esterno nuovo) {
  const bool cambia = nuovo != esterno;
  esterno = nuovo;
  if (cambia && (stato == Stato::HOLD || stato == Stato::TRACKING)) avviaControllo();
}

// K,P,kp,ki (°/Pa, °/(Pa·s)) · K,Z,kp,ki,kd,n (Pa/cm, Pa/(cm·s), Pa·s/cm, 1/s) · K,O,isteresi_mm,ampiezza_Pa
// · K,E,p0_Pa · 0.3: K,U,kp,ki,kd,n (°/cm, °/(cm·s), °·s/cm, 1/s) · K,G,pa_per_grado · 0.3.1: K,S,stanza_Pa
// · 0.3.2: K,F,tau_s (prefiltro del riferimento in HOLD, 0–10 s; 0 = spento)
// · 0.3.4: K,A,alfa[,beta] (filtro α-β sulla quota, 0 < α ≤ 1, β ≤ 1; senza β, β = α²/(2 − α); K,A,1,0 = spento).
// Pressioni assolute accettate fra 70 e 110 kPa: dal livello del mare a circa 3000 m (110 kPa è il fondo scala).
// Z, O e U scelgono anche quale anello esterno usare in HOLD e TRACKING.
void comandoGuadagni(const protocollo::Messaggio& m) {
  float v[4] = {0, 0, 0, 0};
  const size_t valori = m.n > 0 ? m.n - 1 : 0;
  bool ok = m.n >= 2 && valori <= 4;
  for (size_t i = 0; ok && i < valori; i++) ok = protocollo::decimale(m.campi[i + 1], v[i]) && v[i] >= 0.0f;
  if (!ok) { invia("NO,K,FUORI_LIMITI"); return; }
  const char anello = m.campi[0][0];
  if (anello == 'P' && valori == 2) {
    pi.kp = v[0]; pi.ki = v[1];
  } else if (anello == 'Z' && valori == 4 && v[3] > 0.0f) {
    pid.kp = v[0] * 100.0f; pid.ki = v[1] * 100.0f; pid.kd = v[2] * 100.0f; pid.n = v[3];
    scegliEsterno(Esterno::PID);
  } else if (anello == 'O' && valori == 2 && v[0] > 0.0f) {
    onOff.isteresi = v[0] / 1000.0f; onOff.ampiezza = v[1];
    scegliEsterno(Esterno::ON_OFF);
  } else if (anello == 'U' && valori == 4 && v[3] > 0.0f) {
    unAnello.pid.kp = v[0] * 100.0f; unAnello.pid.ki = v[1] * 100.0f; unAnello.pid.kd = v[2] * 100.0f;
    unAnello.pid.n = v[3];
    scegliEsterno(Esterno::UN_ANELLO);
  } else if (anello == 'G' && valori == 1 && v[0] >= 5.0f && v[0] <= 500.0f) {
    unAnello.paPerGrado = v[0];
  } else if (anello == 'E' && valori == 1 && v[0] >= PRESSIONE_MIN_PA && v[0] <= PRESSIONE_MAX_PA) {
    p0 = v[0]; p0Noto = true;
  } else if (anello == 'S' && valori == 1 && v[0] >= PRESSIONE_MIN_PA && v[0] <= PRESSIONE_MAX_PA) {
    supervisore::impostaStanza(stanza, v[0]);
    Serial.printf("# stanza = %ld Pa (da K,S)\n", lroundf(stanza.pressionePa));
  } else if (anello == 'A' && (valori == 1 || valori == 2) && v[0] > 0.0f && v[0] <= 1.0f &&
             (valori == 1 || v[1] <= 1.0f)) {
    alfaBeta.alfa = v[0];
    alfaBeta.beta = valori == 2 ? v[1] : v[0] * v[0] / (2.0f - v[0]);  // Benedict–Bordner
    controllo::azzera(alfaBeta);
    Serial.printf("# filtro alfa-beta sulla quota: alfa = %.3f, beta = %.4f\n", alfaBeta.alfa, alfaBeta.beta);
  } else if (anello == 'F' && valori == 1 && v[0] <= PREFILTRO_TAU_MAX_S) {
    prefiltro.tau = v[0];
    Serial.printf("# prefiltro del riferimento: tau = %.2f s\n", prefiltro.tau);
  } else {
    invia("NO,K,FUORI_LIMITI");
    return;
  }
  invia("OK,K");
}

void gestisci(const protocollo::Messaggio& m) {
  long seq = 0;
  ultimaRigaMacMs = millis();
  if (strcmp(m.tipo, "Z") == 0) {
    rigaQuota(m);
  } else if (strcmp(m.tipo, "B") == 0) {
    if (m.n == 1 && protocollo::intero(m.campi[0], seq)) contaSequenza(seq, ultimaSeqB); else cont.errFormato++;
  } else if (strcmp(m.tipo, "S") == 0) {
    comandoServo(m);
  } else if (strcmp(m.tipo, "M") == 0) {
    comandoModalita(m);
  } else if (strcmp(m.tipo, "R") == 0) {
    comandoRiferimento(m);
  } else if (strcmp(m.tipo, "K") == 0) {
    comandoGuadagni(m);
  } else if (strcmp(m.tipo, "E") == 0) {
    entraInSafe("EMERGENZA");
    invia("OK,E");
  } else if (strcmp(m.tipo, "V") == 0) {
    invia("V,%s,%d", VERSIONE, VERSIONE_PROTOCOLLO);
  } else if (strcmp(m.tipo, "P") == 0) {
    comandoProfilo(m);
  } else if (strcmp(m.tipo, "D") == 0) {
    comandoDisturbo(m);
  } else {
    invia("NO,%s,SCONOSCIUTO", m.tipo);
  }
}

void analizzaRiga() {
  protocollo::Messaggio m;
  switch (protocollo::analizza(riga, m)) {
    case protocollo::Esito::OK: gestisci(m); break;
    case protocollo::Esito::CONTROLLO: cont.errControllo++; break;
    case protocollo::Esito::FORMATO: cont.errFormato++; break;
    case protocollo::Esito::NON_PROTOCOLLO: break;  // testo per le persone o rumore: non si interpreta
  }
}

// Legge senza bloccare tutto quello che è arrivato; ogni riga completa si analizza subito.
void leggiSeriale() {
  while (Serial.available() > 0) {
    const char c = static_cast<char>(Serial.read());
    if (c == '\r') continue;
    if (c != '\n') {
      if (lunghezzaRiga < protocollo::RIGA_MAX) riga[lunghezzaRiga++] = c; else rigaTroppoLunga = true;
      continue;
    }
    riga[lunghezzaRiga] = '\0';
    if (rigaTroppoLunga) cont.errFormato++; else if (lunghezzaRiga > 0) analizzaRiga();
    lunghezzaRiga = 0;
    rigaTroppoLunga = false;
  }
}

void leggiSensore() {
  if (!sensoreOk) return;
  if (!sensore::leggi(ultima)) {
    sensoreOk = false;
    return;                                       // il supervisore porta in SAFE (SENSORE)
  }
  cont.letture++;
  if (!stanza.nota()) {
    supervisore::aggiungiLettura(stanza, ultima.pressionePa);
    if (stanza.nota()) Serial.printf("# stanza = %ld Pa (misurata)\n", lroundf(stanza.pressionePa));
  }
}

// pid_p, pid_i, pid_d in Pa con la cascata (con l'On-Off: la correzione e due zeri), in gradi con il PID su un anello.
void rigaC(uint32_t tMs, float proporzionale, float integrale, float derivata) {
  invia("C,%lu,%lu,%ld,%ld,%ld,%.1f,%.1f,%.1f,%ld", static_cast<unsigned long>(seqC++),
        static_cast<unsigned long>(tMs), lroundf(quota.m * 10000.0f), quota.etaMs, lroundf(quotaRif * 10000.0f),
        proporzionale, integrale, derivata, lroundf(pVoluta));
}

// Un passo dell'anello esterno (30 ms) in HOLD e TRACKING.
// 0.3.2: in HOLD il PID, l'On-Off e il feedforward vedono il riferimento passato dal prefiltro (K,F); in TRACKING il
// profilo va com'è (l'onda non deve arrivare in ritardo) e il prefiltro lo segue, così tornando in HOLD riparte
// dall'ultimo punto del profilo. La riga C scrive il riferimento chiesto (non filtrato): le metriche misurano i gradini
// su quello.
void anelloEsterno(uint32_t tMs) {
  float rif = quotaRif;
  if (stato == Stato::HOLD) {
    rif = controllo::passo(prefiltro, quotaRif);
  } else {
    controllo::azzera(prefiltro, quotaRif);
  }
  const float errore = quota.f - rif;             // 0.3.4: i controllori vedono la quota filtrata
  const float pEquilibrio = p0 + RHO_G * rif;
  switch (esterno) {
    case Esterno::ON_OFF:
      correzione = controllo::passo(onOff, rif, quota.f);
      pVoluta = pEquilibrio + correzione;
      rigaC(tMs, correzione, 0.0f, 0.0f);
      break;
    case Esterno::PID:
      correzione = controllo::passo(pid, rif, quota.f);
      pVoluta = pEquilibrio + correzione;
      rigaC(tMs, pid.kp * errore, pid.integrale, pid.derivata);
      break;
    case Esterno::UN_ANELLO: {
      const float angolo = controllo::passo(unAnello, rif, quota.f, pEquilibrio);
      siringa::vaiA(static_cast<int>(lroundf((angolo + controllo::valore(disturbo, tMs)) * 10.0f)));
      pVoluta = 0.0f;                             // nessuna pressione voluta: il servo lo comanda la quota
      rigaC(tMs, unAnello.pid.kp * errore, unAnello.pid.integrale, unAnello.pid.derivata);
      break;
    }
  }
  // Il supervisore resta sulla quota vera, non filtrata: il filtro non deve ritardare il fail-safe.
  msErroreGrande = supervisore::aggiornaErroreGrande(msErroreGrande, quota.m - rif, PERIODO_MS * CICLI_ANELLO_ESTERNO,
                                                     soglie);
}

// I controllori: CALIBRAZIONE e HOLD scelgono la pressione voluta; il PI la insegue muovendo il servo.
void controlla(uint32_t numero, uint32_t tMs) {
  const bool fresca = quotaFresca(tMs);
  if (stato == Stato::CALIBRAZIONE) {
    pVoluta = calibrazione::passo(statoCalibrazione, parCalibrazione, PERIODO_MS, fresca, quota.m);
    if (statoCalibrazione.fase == calibrazione::Fase::FATTA) {
      p0 = statoCalibrazione.p0;
      p0Noto = true;
      Serial.printf("# calibrazione fatta: p0 = %ld Pa\n", lroundf(p0));
      avviaControllo();
      cambiaStato(Stato::HOLD, "CALIBRATO");
    } else if (statoCalibrazione.fase == calibrazione::Fase::FALLITA) {
      entraInSafe("CALIBRAZIONE");
      return;
    } else if (statoCalibrazione.fase == calibrazione::Fase::PARTENZA_BASSA) {
      Serial.println("# calibrazione annullata: P1 staccato subito, ripartire con la pressione poco sopra la soglia");
      entraInSafe("PARTENZA_BASSA");
      return;
    }
  }
  if (stato == Stato::TRACKING) {
    const uint32_t trascorsi = tMs - inizioProfiloMs;
    quotaRif = profilo::riferimento(prof, trascorsi);
    if (trascorsi >= profilo::durataMs(prof)) cambiaStato(Stato::HOLD, "FINE_PROFILO");
  }
  if ((stato == Stato::HOLD || stato == Stato::TRACKING) && numero % CICLI_ANELLO_ESTERNO == 0) anelloEsterno(tMs);
  if (piAttivo()) {
    const float u = controllo::passo(pi, pVoluta - ultima.pressionePa);
    siringa::vaiA(static_cast<int>(lroundf((u + controllo::valore(disturbo, tMs)) * 10.0f)));
  }
}

void sorveglia(uint32_t tMs) {
  supervisore::Ingressi in;
  in.stato = stato;
  in.msDaRigaMac = tMs - ultimaRigaMacMs;
  in.msDaQuota = quota.ricevuta ? tMs - quota.istanteMs : 0xFFFFFFFFu;
  in.vista = quota.vista;
  in.pressionePa = ultima.pressionePa;
  in.sensoreOk = sensoreOk;
  in.pressioneStanzaPa = stanza.pressionePa;
  in.msErroreGrande = msErroreGrande;
  const char* motivo = supervisore::motivoSafe(in, soglie);
  if (motivo != nullptr) entraInSafe(motivo);
}

// Una volta al secondo: salute del sensore (identità e misura continua), riconnessione, riga A.
void ognisecondo(uint32_t tMs) {
  if (sensoreOk && !sensore::sano()) {
    sensoreOk = false;
  } else if (!sensoreOk && sensore::avvia()) {
    sensoreOk = true;  // si resta in SAFE: decide una persona, con M
  }
  const long calcoloMedioUs = cont.cicliMisurati > 0 ? static_cast<long>(cont.calcoloSommaUs / cont.cicliMisurati) : 0;
  invia("A,%lu,%ld,%lu,%lu,%lu,%lu,%s,%ld,%lu,%u,%ld,%ld", static_cast<unsigned long>(tMs),
        lroundf(ultima.temperaturaC * 100.0f), static_cast<unsigned long>(cont.letture),
        static_cast<unsigned long>(cont.errControllo), static_cast<unsigned long>(cont.errFormato),
        static_cast<unsigned long>(cont.persi), nomeRiavvio(), static_cast<long>(cont.scartoMaxUs),
        static_cast<unsigned long>(cont.ritardi), sensoreOk ? sensore::indirizzo() : 0,
        static_cast<long>(cont.calcoloMaxUs), calcoloMedioUs);
  cont.letture = 0;
  cont.scartoMaxUs = 0;
  cont.calcoloMaxUs = 0;
  cont.calcoloSommaUs = 0;
  cont.cicliMisurati = 0;
}

void ciclo(uint32_t numero, int64_t scartoUs) {
  if (scartoUs > cont.scartoMaxUs) cont.scartoMaxUs = scartoUs;
  leggiSeriale();
  leggiSensore();
  const uint32_t tMs = millis();
  controlla(numero, tMs);
  sorveglia(tMs);
  siringa::passo();
  const bool aut = piAttivo();
  invia("T,%lu,%lu,%ld,%d,%c,%ld,%.1f,%.1f,%ld", static_cast<unsigned long>(seqT++), static_cast<unsigned long>(tMs),
        sensoreOk ? lroundf(ultima.pressionePa) : 0L, siringa::posizione(), letteraStato(stato),
        lroundf(pVoluta), aut ? pi.kp * (pVoluta - ultima.pressionePa) : 0.0f, aut ? pi.integrale : 0.0f,
        lroundf(ultima.temperaturaC * 100.0f));
  if (numero % CICLI_AL_SECONDO == 0) ognisecondo(tMs);
}

void taskPeriodico(void*) {
  TickType_t risveglio = xTaskGetTickCount();
  int64_t precedente = esp_timer_get_time();
  for (uint32_t numero = 1;; numero++) {
    vTaskDelayUntil(&risveglio, pdMS_TO_TICKS(PERIODO_MS));
    const int64_t adesso = esp_timer_get_time();
    const int64_t periodo = adesso - precedente;
    precedente = adesso;
    // il primo «periodo» va dalla nascita del task al primo risveglio: non è un periodo vero
    if (numero > 1 && periodo > 2 * PERIODO_US) cont.ritardi++;
    ciclo(numero, numero == 1 ? 0 : llabs(periodo - PERIODO_US));
    // 0.3 (5.6): tempo di calcolo del ciclo, dal risveglio alla fine (righe T e C comprese, nel buffer della seriale)
    const int64_t calcolo = esp_timer_get_time() - adesso;
    if (calcolo > cont.calcoloMaxUs) cont.calcoloMaxUs = calcolo;
    cont.calcoloSommaUs += calcolo;
    cont.cicliMisurati++;
  }
}

}  // namespace

void setup() {
  Serial.setRxBufferSize(1024);
  Serial.setTxBufferSize(4096);
  Serial.begin(BAUD);
  siringa::avvia();  // nessun impulso finché il Mac non manda S, M o E (decisione 11)
  sensoreOk = sensore::avvia();
  Serial.printf("# palombaro %s, protocollo %d, riavvio: %s, sensore %s\n", VERSIONE, VERSIONE_PROTOCOLLO,
                nomeRiavvio(), sensoreOk ? "presente" : "ASSENTE");
  invia("V,%s,%d", VERSIONE, VERSIONE_PROTOCOLLO);
  invia("X,AVVIO,MANUALE,AVVIO");
  if (!sensoreOk) entraInSafe("SENSORE");
  xTaskCreatePinnedToCore(taskPeriodico, "ciclo100Hz", 8192, nullptr, 5, nullptr, 1);
}

void loop() { vTaskDelay(portMAX_DELAY); }  // tutto il lavoro è nel task periodico
