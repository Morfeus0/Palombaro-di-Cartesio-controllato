// Test delle regole di sicurezza del firmware 0.2 (sottofase 4.2, docs/protocollo.md sezione 6): sul Mac, senza scheda.
// Uso (dalla cartella firmware): pio test -e protocollo
#include <cstring>

#include <unity.h>

#include "palombaro/supervisore.h"

using namespace supervisore;

void setUp() {}
void tearDown() {}

Ingressi tuttoBene(Stato s) {
  Ingressi in;
  in.stato = s;
  in.msDaRigaMac = 20;
  in.msDaQuota = 17;
  in.vista = 0;
  in.pressionePa = 102000.0f;
  in.sensoreOk = true;
  in.msErroreGrande = 0;
  return in;
}

void assertMotivo(const char* atteso, const char* motivo) {
  if (atteso == nullptr) {
    TEST_ASSERT_NULL(motivo);
  } else {
    TEST_ASSERT_NOT_NULL(motivo);
    TEST_ASSERT_EQUAL_STRING(atteso, motivo);
  }
}

void test_tutto_bene_nessun_motivo() {
  const Soglie s;
  assertMotivo(nullptr, motivoSafe(tuttoBene(Stato::HOLD), s));
  assertMotivo(nullptr, motivoSafe(tuttoBene(Stato::MANUALE), s));
}

void test_mac_muto_conta_solo_negli_stati_automatici() {
  const Soglie s;
  Ingressi in = tuttoBene(Stato::HOLD);
  in.msDaRigaMac = 1150;                            // 10 nov: ponte fermo 1,15 s all'avvio del video (decisione: 2 s)
  assertMotivo(nullptr, motivoSafe(in, s));
  in.msDaRigaMac = 2001;
  assertMotivo("MAC_MUTO", motivoSafe(in, s));
  in.stato = Stato::MANUALE;
  assertMotivo(nullptr, motivoSafe(in, s));        // in MANUALE il servo resta dov'è
}

void test_telecamera_muta_e_p1_perso() {
  const Soglie s;
  Ingressi in = tuttoBene(Stato::CALIBRAZIONE);
  in.msDaQuota = 184;                               // 5 nov: avvio della registrazione video
  assertMotivo(nullptr, motivoSafe(in, s));
  in.msDaQuota = 256;                               // 1 nov: Mac fermo
  assertMotivo(nullptr, motivoSafe(in, s));
  in.msDaQuota = 400;                               // 10 nov: pausa di oltre 300 ms in HOLD
  assertMotivo(nullptr, motivoSafe(in, s));
  in.msDaQuota = 1900;                              // 10 nov: pausa più lunga della telecamera (decisione: 2,5 s)
  assertMotivo(nullptr, motivoSafe(in, s));
  in.msDaQuota = 2501;
  assertMotivo("TELECAMERA_MUTA", motivoSafe(in, s));
  // 10 nov, prova «e»: con il Mac fermo si fermano anche le quote, contate dal fotogramma (qualche ms prima):
  // deve vincere MAC_MUTO, non TELECAMERA_MUTA
  in = tuttoBene(Stato::HOLD);
  in.msDaRigaMac = 2001;
  in.msDaQuota = 2020;
  assertMotivo("MAC_MUTO", motivoSafe(in, s));
  in = tuttoBene(Stato::HOLD);
  in.vista = 2;
  assertMotivo("PERSO", motivoSafe(in, s));
  in.vista = 1;                                     // buco breve: il riconoscimento tiene l'ultima posizione
  assertMotivo(nullptr, motivoSafe(in, s));
}

void test_pressione_e_sensore_valgono_anche_in_manuale() {
  const Soglie s;
  Ingressi in = tuttoBene(Stato::MANUALE);
  in.pressionePa = 106600.0f;
  assertMotivo("PRESSIONE", motivoSafe(in, s));
  in = tuttoBene(Stato::MANUALE);
  in.sensoreOk = false;
  assertMotivo("SENSORE", motivoSafe(in, s));
}

// 5 dic, Platania (circa 750 m): stanza a 93,66 kPa. Il limite di sovrapressione (decisione 9, +5 kPa) è rispetto
// alla stanza misurata, non un numero fisso pensato per Roma: il banco deve funzionare a qualsiasi quota.
void test_pressione_relativa_alla_stanza() {
  const Soglie s;
  Ingressi in = tuttoBene(Stato::HOLD);
  in.pressioneStanzaPa = 93660.0f;
  in.pressionePa = 98600.0f;                        // +4,94 kPa
  assertMotivo(nullptr, motivoSafe(in, s));
  in.pressionePa = 98700.0f;                        // +5,04 kPa: col limite fisso di Roma (106,5) non scatterebbe
  assertMotivo("PRESSIONE", motivoSafe(in, s));
  in.pressioneStanzaPa = 101500.0f;                 // a Roma resta come prima
  in.pressionePa = 106400.0f;
  assertMotivo(nullptr, motivoSafe(in, s));
  in.pressionePa = 106600.0f;
  assertMotivo("PRESSIONE", motivoSafe(in, s));
}

void test_senza_stanza_vale_il_limite_fisso() {
  // Nei primi 0,6 s dopo l'accensione la stanza non è ancora misurata: resta il limite fisso di prima.
  const Soglie s;
  Ingressi in = tuttoBene(Stato::MANUALE);
  in.pressioneStanzaPa = 0.0f;
  in.pressionePa = 106400.0f;
  assertMotivo(nullptr, motivoSafe(in, s));
  in.pressionePa = 106600.0f;
  assertMotivo("PRESSIONE", motivoSafe(in, s));
}

void test_lettura_molto_sotto_la_stanza_e_sensore() {
  // 1 nov: chip riavviato, 85,51 kPa. Il limite assoluto del sensore ora è largo (si va anche in montagna):
  // una lettura così, molto sotto la stanza, la ferma il supervisore. La siringa toglie al massimo circa 4 kPa.
  const Soglie s;
  Ingressi in = tuttoBene(Stato::MANUALE);
  in.pressioneStanzaPa = 93660.0f;
  in.pressionePa = 85510.0f;
  assertMotivo("SENSORE", motivoSafe(in, s));
  in.pressionePa = 88000.0f;                        // −5,66 kPa: ancora credibile
  assertMotivo(nullptr, motivoSafe(in, s));
  in.pressioneStanzaPa = 101500.0f;
  in.pressionePa = 85510.0f;
  assertMotivo("SENSORE", motivoSafe(in, s));
}

void test_stima_della_stanza() {
  // Media di STANZA_CAMPIONI letture dopo averne scartate STANZA_SCARTATE (le prime dopo l'avvio del chip).
  StimaStanza st;
  for (uint32_t i = 0; i < STANZA_SCARTATE; i++) aggiungiLettura(st, 85510.0f);   // valori di avvio, scartati
  TEST_ASSERT_FALSE(st.nota());
  for (uint32_t i = 0; i < STANZA_CAMPIONI - 1; i++) aggiungiLettura(st, i % 2 ? 93665.0f : 93655.0f);
  TEST_ASSERT_FALSE(st.nota());
  aggiungiLettura(st, 93660.0f);
  TEST_ASSERT_TRUE(st.nota());
  TEST_ASSERT_FLOAT_WITHIN(1.0f, 93660.0f, st.pressionePa);
  aggiungiLettura(st, 99000.0f);                    // dopo: la stanza non cambia più da sola
  TEST_ASSERT_FLOAT_WITHIN(1.0f, 93660.0f, st.pressionePa);
  impostaStanza(st, 101500.0f);                     // comando K,S: la scrive una persona
  TEST_ASSERT_TRUE(st.nota());
  TEST_ASSERT_FLOAT_WITHIN(1e-3f, 101500.0f, st.pressionePa);
}

void test_in_safe_nessun_nuovo_motivo() {
  const Soglie s;
  Ingressi in = tuttoBene(Stato::SAFE);
  in.msDaRigaMac = 10000;
  in.pressionePa = 107000.0f;
  assertMotivo(nullptr, motivoSafe(in, s));        // già in SAFE: niente da fare
}

void test_errore_grande_troppo_a_lungo() {
  const Soglie s;
  uint32_t ms = 0;
  for (int i = 0; i < 499; i++) ms = aggiornaErroreGrande(ms, 0.07f, 10, s);   // 4,99 s con 7 cm di errore
  Ingressi in = tuttoBene(Stato::HOLD);
  in.msErroreGrande = ms;
  assertMotivo(nullptr, motivoSafe(in, s));
  ms = aggiornaErroreGrande(ms, 0.07f, 20, s);
  in.msErroreGrande = ms;
  assertMotivo("ERRORE", motivoSafe(in, s));
  TEST_ASSERT_EQUAL_UINT32(0, aggiornaErroreGrande(ms, 0.02f, 10, s));        // l'errore torna piccolo: si riparte
}

int main() {
  UNITY_BEGIN();
  RUN_TEST(test_tutto_bene_nessun_motivo);
  RUN_TEST(test_mac_muto_conta_solo_negli_stati_automatici);
  RUN_TEST(test_telecamera_muta_e_p1_perso);
  RUN_TEST(test_pressione_e_sensore_valgono_anche_in_manuale);
  RUN_TEST(test_pressione_relativa_alla_stanza);
  RUN_TEST(test_senza_stanza_vale_il_limite_fisso);
  RUN_TEST(test_lettura_molto_sotto_la_stanza_e_sensore);
  RUN_TEST(test_stima_della_stanza);
  RUN_TEST(test_in_safe_nessun_nuovo_motivo);
  RUN_TEST(test_errore_grande_troppo_a_lungo);
  return UNITY_END();
}
