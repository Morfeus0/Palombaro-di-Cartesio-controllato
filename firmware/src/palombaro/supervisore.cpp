#include "supervisore.h"

namespace supervisore {

const char* motivoSafe(const Ingressi& in, const Soglie& s) {
  if (in.stato == Stato::SAFE) return nullptr;
  if (!in.sensoreOk) return "SENSORE";
  const bool stanzaNota = in.pressioneStanzaPa > 0.0f;
  const float massima = stanzaNota ? in.pressioneStanzaPa + s.sovrapressioneMaxPa : s.pressioneMaxPa;
  if (in.pressionePa > massima) return "PRESSIONE";
  if (stanzaNota && in.pressionePa < in.pressioneStanzaPa - s.sottopressioneMaxPa) return "SENSORE";
  if (in.stato == Stato::MANUALE) return nullptr;
  if (in.msDaRigaMac > s.macMutoMs) return "MAC_MUTO";
  if (in.msDaQuota > s.quotaMutaMs) return "TELECAMERA_MUTA";
  if (in.vista == 2) return "PERSO";
  if (in.msErroreGrande > s.erroreLungoMs) return "ERRORE";
  return nullptr;
}

uint32_t aggiornaErroreGrande(uint32_t msPrima, float erroreM, uint32_t dtMs, const Soglie& s) {
  const float assoluto = erroreM < 0.0f ? -erroreM : erroreM;
  return assoluto > s.erroreMaxM ? msPrima + dtMs : 0;
}

void aggiungiLettura(StimaStanza& st, float pressionePa) {
  if (st.nota()) return;
  st.letture++;
  if (st.letture <= STANZA_SCARTATE) return;
  st.somma += pressionePa;
  if (st.letture == STANZA_SCARTATE + STANZA_CAMPIONI) st.pressionePa = st.somma / STANZA_CAMPIONI;
}

void impostaStanza(StimaStanza& st, float pressionePa) { st.pressionePa = pressionePa; }

}  // namespace supervisore
