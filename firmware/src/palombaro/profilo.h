#pragma once
// Profili di riferimento per lo stato TRACKING (firmware 0.3, sottofase 5.4; docs/protocollo.md, comando P).
// Funzioni pure, senza Arduino, provate sul Mac (pio test). Stessi profili di analisi/tracking_5_4.m.
//
// GRADINI: quattro livelli lunghi un periodo ciascuno, centro − ampiezza, centro, centro + ampiezza, centro.
// ONDA:    centro + ampiezza · sin(2π t / periodo), per tre periodi.
// Tutti e due finiscono al centro: il ritorno automatico in HOLD a fine profilo non dà salti al riferimento.
#include <cstdint>

namespace profilo {

enum class Tipo { GRADINI, ONDA };

struct Profilo {
  Tipo tipo;
  float centroM;
  float ampiezzaM;
  uint32_t periodoMs;
};

constexpr uint32_t LIVELLI_GRADINI = 4;
constexpr uint32_t PERIODI_ONDA = 3;
constexpr uint32_t PERIODO_MIN_MS = 2000;
constexpr uint32_t PERIODO_MAX_MS = 120000;

bool tipoDaNome(const char* nome, Tipo& tipo);

// Tutto il profilo dentro [minM, maxM], ampiezza non negativa, periodo fra PERIODO_MIN_MS e PERIODO_MAX_MS.
bool valido(const Profilo& p, float minM, float maxM);

uint32_t durataMs(const Profilo& p);

// Quota voluta dopo msDallInizio; finito il profilo resta al centro.
float riferimento(const Profilo& p, uint32_t msDallInizio);

}  // namespace profilo
