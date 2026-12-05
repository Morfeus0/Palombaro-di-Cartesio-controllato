#pragma once
// Regole di sicurezza del firmware 0.2 (stanza misurata dalla 0.3.1) (sottofase 4.2; docs/protocollo.md sezione 6, decisioni 9 e 10).
// Funzioni pure, senza Arduino, provate sul Mac (pio test). L'ESP32 decide da solo di andare in SAFE;
// da SAFE si esce solo con un comando M di una persona.
#include <cstdint>

namespace supervisore {

enum class Stato { MANUALE, CALIBRAZIONE, HOLD, SAFE, TRACKING };  // TRACKING: 0.3 (5.4)

struct Soglie {
  // 10 nov sera (Gabriele: «sii più chill»): l'avvio del video ferma il Mac fino a 1,15 s e la telecamera fino a 1,9 s;
  // in una pausa il PI della pressione tiene l'ultima pressione voluta e P1 deriva piano (costante di tempo circa 3 s)
  uint32_t macMutoMs = 2000;        // nessuna riga valida dal Mac (né Z né B); era 500 ms
  uint32_t quotaMutaMs = 2500;      // nessuna quota nuova (telecamera ferma); 9 nov: 300 ms (pause di 184 e 256 ms);
                                    // 10 nov: una pausa di oltre 300 ms in HOLD; poi 600 ms, sopra macMutoMs: la quota
                                    // si conta dal fotogramma (qualche ms prima dell'arrivo), quindi con soglie uguali
                                    // un Mac fermo risultava sempre TELECAMERA_MUTA e MAC_MUTO non compariva (decisione)
  // erroreMaxM ed erroreLungoMs: decisione di Gabriele del 9 novembre (6 cm per più di 5 s)
  // Decisione 9: non più di +5 kPa sopra la stanza. 5 dic (Platania, circa 750 m, stanza a 93,7 kPa): il limite
  // è rispetto alla stanza misurata, perché il banco deve funzionare a qualsiasi quota. Il numero fisso di Roma
  // (101,5 + 5 kPa) resta solo finché la stanza non è nota, nei primi 0,6 s dopo l'accensione.
  float sovrapressioneMaxPa = 5000.0f;
  float pressioneMaxPa = 106500.0f;
  // Sotto la stanza la siringa toglie al massimo circa 4 kPa: una lettura molto più bassa è un guasto del sensore
  // (1 nov: chip riavviato, 85,51 kPa), da fermare qui ora che il controllo del sensore accetta anche la montagna.
  float sottopressioneMaxPa = 6000.0f;
  float erroreMaxM = 0.06f;         // errore di quota «grande» (proposta, piano 4.2)
  uint32_t erroreLungoMs = 5000;    // ... per più di 5 s
};

struct Ingressi {
  Stato stato = Stato::MANUALE;
  uint32_t msDaRigaMac = 0;
  uint32_t msDaQuota = 0;
  int vista = 0;                    // 0 trovato, 1 buco breve, 2 perso (riga Z)
  float pressionePa = 0.0f;
  bool sensoreOk = true;
  float pressioneStanzaPa = 0.0f;   // 0: non ancora misurata
  uint32_t msErroreGrande = 0;      // da quanto l'errore di quota supera erroreMaxM
};

// Pressione della stanza: media delle prime letture dopo l'accensione, oppure il valore scritto con K,S.
// Si misura col circuito aperto o fermo da poco (la siringa non si muove finché il Mac non manda S, M o E):
// se l'ESP32 si riavvia col circuito in pressione, la stanza esce più alta; la riga «# stanza» la mostra.
constexpr uint32_t STANZA_SCARTATE = 10;    // le prime letture dopo l'avvio del chip
constexpr uint32_t STANZA_CAMPIONI = 50;    // 0,5 s a 100 Hz

struct StimaStanza {
  uint32_t letture = 0;
  float somma = 0.0f;
  float pressionePa = 0.0f;
  bool nota() const { return pressionePa > 0.0f; }
};

void aggiungiLettura(StimaStanza& st, float pressionePa);
void impostaStanza(StimaStanza& st, float pressionePa);

// Il motivo per andare in SAFE (come nella riga X), oppure nullptr se va tutto bene.
// In MANUALE contano solo pressione e sensore; negli stati automatici anche Mac, telecamera, P1 ed errore.
const char* motivoSafe(const Ingressi& in, const Soglie& s);

// Aggiorna il tempo passato con l'errore di quota sopra la soglia; torna a zero appena l'errore è piccolo.
uint32_t aggiornaErroreGrande(uint32_t msPrima, float erroreM, uint32_t dtMs, const Soglie& s);

}  // namespace supervisore
