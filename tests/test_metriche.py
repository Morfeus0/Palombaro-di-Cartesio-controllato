"""Test di pc/metriche.py (storia E3, 6.2): metriche dei criteri finali su dati sintetici a 100 Hz.

Uso: .venv/bin/python -m unittest tests/test_metriche.py
"""
import math
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "pc"))
import metriche as M  # noqa: E402
from analisi_f4 import Campione  # noqa: E402

DT = 0.01


def campioni(tratti, stato="H"):
    """tratti: lista di (durata_s, quota_rif_m, funzione t_locale → errore_m)."""
    out, t = [], 0.0
    for durata, rif, errore in tratti:
        for k in range(int(round(durata / DT))):
            tl = k * DT
            out.append(Campione(t=t, p=95000.0, u=91.0, stato=stato, quota=rif + errore(tl), p_rif=95000.0,
                                quota_rif=rif))
            t += DT
    return out


def zero(_):
    return 0.0


class Regime(unittest.TestCase):
    def test_rms_per_ogni_quota_dopo_l_assestamento(self):
        # tre quote da 40 s; nei primi 10 s un errore grande che non deve contare, poi rumore di 3 mm
        def errore(tl):
            return 0.03 if tl < M.ASSESTAMENTO_S else 0.003 * math.sin(2 * math.pi * tl)
        c = campioni([(40, 0.04, errore), (40, 0.07, errore), (40, 0.10, errore)])
        r = M.regime(c)
        self.assertEqual([round(x.quota_rif, 3) for x in r], [0.04, 0.07, 0.10])
        for x in r:
            self.assertAlmostEqual(x.rms, 0.003 / math.sqrt(2), places=4)
            self.assertTrue(x.superato)

    def test_rms_troppo_grande(self):
        c = campioni([(40, 0.07, lambda tl: 0.008)])
        self.assertFalse(M.regime(c)[0].superato)

    def test_tratti_corti_non_contano(self):
        self.assertEqual(M.regime(campioni([(15, 0.07, zero)])), [])


class Disturbi(unittest.TestCase):
    def test_colpetto_recuperato(self):
        # a 20 s un colpetto porta P1 3 cm sotto; l'errore si chiude in circa 4 s
        def errore(tl):
            if tl < 20:
                return 0.0
            return -0.03 * math.exp(-(tl - 20) / 1.0)
        d = M.disturbi(campioni([(60, 0.07, errore)]))
        self.assertEqual(len(d), 1)
        self.assertAlmostEqual(d[0].inizio, 20.0, delta=0.05)
        self.assertAlmostEqual(d[0].picco, 0.03, delta=0.001)
        self.assertAlmostEqual(d[0].recupero, math.log(0.03 / M.FASCIA_M), delta=0.1)   # circa 1,8 s
        self.assertTrue(d[0].superato)

    def test_disturbo_non_recuperato(self):
        d = M.disturbi(campioni([(60, 0.07, lambda tl: 0.0 if tl < 20 else -0.02)]))
        self.assertEqual(len(d), 1)
        self.assertIsNone(d[0].recupero)
        self.assertFalse(d[0].superato)

    def test_uscita_troncata_dal_cambio_di_quota_non_conta(self):
        # 10 nov, M4: a 5 cm P1 non si era ancora assestato quando la quota voluta è passata a 10 cm
        c = campioni([(14, 0.05, lambda tl: 0.0 if tl < 11 else 0.02), (30, 0.10, zero)])
        self.assertEqual(M.disturbi(c), [])

    def test_ciclo_dell_on_off_non_e_un_disturbo(self):
        # On-Off: ciclo limite di ±2 cm ogni 10 s; un colpetto di 5 cm che torna nel ciclo in 3 s
        def errore(tl):
            ciclo = 0.02 * math.sin(2 * math.pi * tl / 10)
            return ciclo - (0.05 * math.exp(-(tl - 40) / 1.0) if tl >= 40 else 0.0)
        r = M.riassunto(campioni([(90, 0.07, errore)]))
        self.assertIsNotNone(r["ciclo"])
        self.assertEqual(len(r["disturbi"]), 1)
        self.assertTrue(r["disturbi"][0].superato)

    def test_il_gradino_non_e_un_disturbo(self):
        # il transitorio dopo un cambio di quota si misura con i gradini, non qui
        c = campioni([(30, 0.04, zero), (30, 0.09, lambda tl: -0.05 * math.exp(-tl / 2))])
        self.assertEqual(M.disturbi(c), [])


class Inseguimento(unittest.TestCase):
    def test_errore_in_tracking(self):
        c = campioni([(30, 0.07, lambda tl: 0.004)], stato="T")
        r = M.inseguimento(c)
        self.assertAlmostEqual(r.rms, 0.004, places=6)
        self.assertAlmostEqual(r.errore_max, 0.004, places=6)
        self.assertAlmostEqual(r.durata, 30.0, delta=0.02)

    def test_senza_tracking(self):
        self.assertIsNone(M.inseguimento(campioni([(30, 0.07, zero)])))


class Gradini(unittest.TestCase):
    def test_gradino_di_5_cm_anche_in_tracking(self):
        def salita(tl):
            return -0.05 * math.exp(-tl / 1.5)
        for stato in ("H", "T"):
            with self.subTest(stato=stato):
                g = M.gradini(campioni([(30, 0.04, zero), (30, 0.09, salita)], stato=stato))
                self.assertEqual(len(g), 1)
                self.assertAlmostEqual(g[0].ampiezza, 0.05, places=6)
                self.assertTrue(g[0].superato)


class Tabella(unittest.TestCase):
    def test_riga_della_tabella(self):
        c = campioni([(40, 0.07, zero)])
        riga = M.riga_tabella("prova.csv", M.riassunto(c))
        self.assertTrue(riga.startswith("| prova.csv |"))
        self.assertIn("0,0 mm", riga)


if __name__ == "__main__":
    unittest.main()
