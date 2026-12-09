"""Test del modello del supervisore (analisi/supervisore.py, 5.7): le proprietà valgono e i controlli scattano.

Uso: .venv/bin/python -m unittest tests/test_supervisore_modello.py
"""
import sys
import unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "analisi"))
import supervisore as S  # noqa: E402


class Proprieta(unittest.TestCase):
    def test_firmware_e_tracking_rispettano_tutte_le_proprieta(self):
        for tracking in (False, True):
            with self.subTest(tracking=tracking):
                self.assertTrue(all(ok for _, ok, _ in S.verifica(tracking)))

    def test_una_uscita_da_safe_verso_hold_viene_scoperta(self):
        originali = S.transizioni
        guasta = lambda t: originali(t) + [S.Transizione("errore di progetto", "SAFE", "HOLD")]  # noqa: E731
        with mock.patch.object(S, "transizioni", guasta):
            esiti = dict((nome[:2], ok) for nome, ok, _ in S.verifica(False))
        self.assertFalse(esiti["P4"])
        self.assertFalse(esiti["P5"])   # HOLD raggiunto senza p0 noto e senza servo

    def test_hold_senza_controllo_di_p0_viene_scoperto(self):
        originali = S.transizioni
        def senza_p0(t):
            return [S.Transizione(x.nome, x.da, x.a, tuple(c for c in x.richiede if c[0] != "p0"), x.imposta, x.tipo)
                    for x in originali(t)]
        with mock.patch.object(S, "transizioni", senza_p0):
            esiti = dict((nome[:2], ok) for nome, ok, _ in S.verifica(False))
        self.assertFalse(esiti["P5"])


class GuardieDelFirmware(unittest.TestCase):
    """Le guardie del modello sono quelle del firmware 0.3.4 (principale.cpp), né più strette né più larghe."""

    def trova(self, nome):
        return next(t for t in S.transizioni(True) if t.nome == nome)

    def test_profilo_da_hold_controlla_solo_la_quota_fresca(self):
        # comandoProfilo: stato HOLD e quotaFresca, nient'altro
        self.assertEqual(self.trova("P (profilo) da HOLD").richiede, (("quota", True),))

    def test_servo_in_manuale_non_controlla_il_sensore(self):
        # comandoServo: solo lo stato MANUALE
        self.assertEqual(self.trova("S in MANUALE (servo acceso)").richiede, ())

    def test_il_modello_predefinito_e_il_firmware_con_tracking(self):
        with mock.patch("builtins.print") as stampa:
            S.main([])
        self.assertIn("0.3.4", stampa.call_args_list[0].args[0])


class ReteDisegnata(unittest.TestCase):
    """La rete di Petri esplicita (quella disegnata) è la stessa rete del modello verificato."""

    def gioca(self, rete, iniziale):
        """Grafo di raggiungibilità col gioco dei gettoni: una transizione scatta se ha un gettone in ogni posto
        d'ingresso; toglie un gettone da ogni ingresso e ne mette uno in ogni uscita."""
        visti, coda = {iniziale}, [iniziale]
        while coda:
            m = coda.pop()
            for _, pre, post in rete:
                if pre <= m:
                    dopo = (m - pre) | post
                    if dopo not in visti:
                        visti.add(dopo)
                        coda.append(dopo)
        return visti

    def test_il_gioco_dei_gettoni_raggiunge_le_stesse_marcature_del_modello(self):
        for tracking in (False, True):
            with self.subTest(tracking=tracking):
                stati = S.stati_di(tracking)
                attese = {frozenset(k for k, v in S.posti(m, stati).items() if v)
                          for m in S.raggiungibili(S.INIZIALE, S.transizioni(tracking))}
                iniziale = frozenset(k for k, v in S.posti(S.INIZIALE, stati).items() if v)
                self.assertEqual(self.gioca(S.rete_petri(tracking), iniziale), attese)

    def test_il_disegno_ha_tutti_i_posti_e_le_transizioni(self):
        rete, testo = S.rete_petri(True), S.dot_della_rete(True)
        self.assertTrue(testo.startswith("digraph"))
        for posto in S.stati_di(True) + [n for coppia in S.NOMI_CONDIZIONI.values() for n in coppia]:
            self.assertIn(f'"{posto}"', testo)
        self.assertEqual(testo.count("shape=box"), len(rete))


if __name__ == "__main__":
    unittest.main()
